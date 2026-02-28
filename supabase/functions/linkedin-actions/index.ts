// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { getCorsHeaders, handleCorsPreflightOrReject } from '../_shared/cors.ts'
import { createErrorResponse, sanitizeErrorMessage } from '../_shared/errors.ts'
import { checkRateLimit, createRateLimitResponse, RATE_LIMITS } from '../_shared/rateLimit.ts'
import { createLinkedInPost, tryUploadPostImage, verifyLinkedInPost, type CreatePostResult } from '../_shared/linkedinMedia.ts'
import { toUTCDate } from '../_shared/timezone.ts'

type Action = 'sync_analytics' | 'publish_now' | 'process_scheduled' | 'delete_post'

interface LinkedInConnectionRow {
  id: string
  profile_id: string
  linkedin_member_id: string
  access_token: string
  refresh_token: string | null
  token_expires_at: string
  is_active: boolean
}

interface SocialMetadata {
  totalShareStatistics?: {
    shareCount?: number
    clickCount?: number
    commentCount?: number
    likeCount?: number
    impressionCount?: number
  }
  reactionSummaries?: Array<{
    reactionType: string
    count: number
  }>
}

interface SyncResult {
  success: boolean
  postsProcessed: number
  postsUpdated: number
  errors: string[]
}

interface ScheduledPostResult {
  postId: string
  success: boolean
  linkedInUrn?: string
  error?: string
  imageIncluded?: boolean
  imageError?: string
  statusTransitioned?: boolean
  verificationWarning?: string
}

interface ProcessScheduledPostsResult {
  processed: number
  succeeded: number
  failed: number
  results: ScheduledPostResult[]
}

// Deno resolves the Supabase client from esm.sh at check time, where DB generics
// are unknown in this repository context. Keep this client permissive for edge checks.
type SupabaseEdgeClient = any

function jsonResponse(status: number, body: Record<string, unknown>, corsHeaders: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  })
}

function isTokenExpired(expiresAt: string): boolean {
  const expiryMs = new Date(expiresAt).getTime()
  const bufferMs = 5 * 60 * 1000
  return Number.isNaN(expiryMs) || Date.now() > (expiryMs - bufferMs)
}

function getLinkedInConfig() {
  const clientId = Deno.env.get('LINKEDIN_CLIENT_ID')
  const clientSecret = Deno.env.get('LINKEDIN_CLIENT_SECRET')
  const redirectUri = Deno.env.get('LINKEDIN_REDIRECT_URI')

  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error('LinkedIn OAuth server configuration is incomplete.')
  }

  return { clientId, clientSecret }
}

async function refreshLinkedInToken(
  connection: LinkedInConnectionRow,
  supabaseAdmin: SupabaseEdgeClient
): Promise<LinkedInConnectionRow> {
  if (!connection.refresh_token) {
    throw new Error('LinkedIn token expired and no refresh token exists. Please reconnect.')
  }

  const { clientId, clientSecret } = getLinkedInConfig()
  const params = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: connection.refresh_token,
    client_id: clientId,
    client_secret: clientSecret,
  })

  const response = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  })

  const tokenPayload = await response.json().catch(async () => ({ error: await response.text() }))
  if (!response.ok) {
    throw new Error(`Failed to refresh LinkedIn token: ${JSON.stringify(tokenPayload)}`)
  }

  const accessToken = (tokenPayload as { access_token: string }).access_token
  const expiresIn = (tokenPayload as { expires_in: number }).expires_in
  const refreshToken = (tokenPayload as { refresh_token?: string }).refresh_token ?? connection.refresh_token
  const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString()

  const { data: updatedConnection, error } = await supabaseAdmin
    .from('linkedin_connections')
    .update({
      access_token: accessToken,
      refresh_token: refreshToken,
      token_expires_at: expiresAt,
      updated_at: new Date().toISOString(),
    })
    .eq('id', connection.id)
    .select('id, profile_id, linkedin_member_id, access_token, refresh_token, token_expires_at, is_active')
    .single()

  if (error || !updatedConnection) {
    throw new Error(error?.message || 'Failed to persist refreshed LinkedIn token.')
  }

  return updatedConnection as LinkedInConnectionRow
}

async function getTeamConnection(
  supabaseAdmin: SupabaseEdgeClient
): Promise<LinkedInConnectionRow | null> {
  const { data: connection, error } = await supabaseAdmin
    .from('linkedin_connections')
    .select('id, profile_id, linkedin_member_id, access_token, refresh_token, token_expires_at, is_active')
    .eq('is_team_connection', true)
    .eq('is_active', true)
    .maybeSingle()

  if (error || !connection) {
    return null
  }

  return connection as LinkedInConnectionRow
}

async function ensureConnection(
  profileId: string,
  supabaseAdmin: SupabaseEdgeClient
): Promise<LinkedInConnectionRow> {
  // First try to get user's personal connection
  const { data: personalConnection } = await supabaseAdmin
    .from('linkedin_connections')
    .select('id, profile_id, linkedin_member_id, access_token, refresh_token, token_expires_at, is_active')
    .eq('profile_id', profileId)
    .eq('is_active', true)
    .eq('is_team_connection', false)
    .maybeSingle()

  let connection: LinkedInConnectionRow | null = personalConnection as LinkedInConnectionRow | null

  // If no personal connection, try to get team connection
  if (!connection) {
    connection = await getTeamConnection(supabaseAdmin)
  }

  if (!connection) {
    throw new Error('No active LinkedIn connection found. Please connect a team LinkedIn account in Settings.')
  }

  if (!isTokenExpired(connection.token_expires_at)) {
    return connection
  }

  return refreshLinkedInToken(connection, supabaseAdmin)
}

function mapReactionsBreakdown(reactionsByType: Record<string, number>): Record<string, number> {
  return {
    like: reactionsByType.like || reactionsByType.LIKE || 0,
    celebrate: reactionsByType.praise || reactionsByType.PRAISE || 0,
    support: reactionsByType.empathy || reactionsByType.EMPATHY || 0,
    love: reactionsByType.appreciation || reactionsByType.APPRECIATION || 0,
    insightful: reactionsByType.interest || reactionsByType.INTEREST || 0,
    funny: reactionsByType.entertainment || reactionsByType.ENTERTAINMENT || 0,
  }
}

async function getSocialMetadata(accessToken: string, postUrn: string): Promise<SocialMetadata> {
  const encodedUrn = encodeURIComponent(postUrn)
  const response = await fetch(`https://api.linkedin.com/rest/socialMetadata/${encodedUrn}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'X-Restli-Protocol-Version': '2.0.0',
      'LinkedIn-Version': '202601',
    },
  })

  const payload = await response.json().catch(async () => ({ error: await response.text() }))
  if (!response.ok) {
    throw new Error(`Failed to fetch social metadata: ${JSON.stringify(payload)}`)
  }

  return payload as SocialMetadata
}

async function publishSinglePost(
  profileId: string,
  post: { id: string; status: string; linkedin_post_content: string | null; hook?: string | null; content_body?: string | null; image_path?: string | null },
  connection: LinkedInConnectionRow,
  supabaseAdmin: SupabaseEdgeClient
): Promise<ScheduledPostResult> {
  // Defensive re-composition: if hook/content_body are available, re-compose
  // to ensure linkedin_post_content matches the current source of truth
  let contentToPublish = post.linkedin_post_content
  if (post.hook || post.content_body) {
    const recomposed = [post.hook, post.content_body].filter(Boolean).join('\n\n')
    if (recomposed && recomposed !== contentToPublish) {
      console.warn(`[publishSinglePost] linkedin_post_content mismatch for post ${post.id}. Stored: ${contentToPublish?.length ?? 0} chars, Recomposed: ${recomposed.length} chars. Using recomposed.`)
      contentToPublish = recomposed
      await supabaseAdmin
        .from('posts')
        .update({ linkedin_post_content: recomposed })
        .eq('id', post.id)
    }
  }

  if (!contentToPublish) {
    return {
      postId: post.id,
      success: false,
      error: 'Post has no LinkedIn content',
    }
  }

  try {
    const imageResult = await tryUploadPostImage(
      supabaseAdmin,
      connection.access_token,
      connection.linkedin_member_id,
      post.image_path ?? null
    )

    const publishResult: CreatePostResult = await createLinkedInPost(
      connection.access_token,
      connection.linkedin_member_id,
      contentToPublish,
      imageResult.imageUrn
    )
    const linkedInUrn = publishResult.linkedInUrn

    // Verify the post content was stored in full by LinkedIn
    const verification = await verifyLinkedInPost(
      connection.access_token,
      linkedInUrn,
      contentToPublish,
      publishResult.escapedCommentaryLength
    )

    // HARD FAILURE: if LinkedIn truncated the post, treat as a publish failure
    if (verification.truncated) {
      await supabaseAdmin
        .from('posts')
        .update({
          linkedin_post_urn: null,
          posted_at: null,
          post_failure_reason: verification.error,
        })
        .eq('id', post.id)
        .eq('owner_id', profileId)

      return {
        postId: post.id,
        success: false,
        error: verification.error,
      }
    }

    const imageNote = imageResult.imageError
      ? ` (image upload failed: ${imageResult.imageError})`
      : ''
    const transitionNotes = `Published to LinkedIn: ${linkedInUrn}${imageNote}`

    const { error: updateError } = await supabaseAdmin
      .from('posts')
      .update({
        linkedin_post_urn: linkedInUrn,
        posted_at: new Date().toISOString(),
        post_failure_reason: null,
      })
      .eq('id', post.id)
      .eq('owner_id', profileId)

    if (updateError) {
      throw new Error(updateError.message)
    }

    // Attempt status transition — non-fatal if it fails since LinkedIn publish and URN are already saved
    let statusTransitioned = true
    try {
      const { error: transitionError } = await supabaseAdmin.rpc('transition_post_status', {
        p_post_id: post.id,
        p_new_status: 'Posted',
        p_notes: transitionNotes,
      })

      if (transitionError) {
        console.error(`[publishSinglePost] Status transition failed for post ${post.id}: ${transitionError.message}`)
        statusTransitioned = false
      }
    } catch (transitionErr) {
      console.error(`[publishSinglePost] Status transition threw for post ${post.id}:`, transitionErr)
      statusTransitioned = false
    }

    return {
      postId: post.id,
      success: true,
      linkedInUrn,
      statusTransitioned,
      imageIncluded: post.image_path ? !!imageResult.imageUrn : undefined,
      imageError: imageResult.imageError || undefined,
      verificationWarning: verification.warning,
    }
  } catch (error) {
    const safeMessage = sanitizeErrorMessage(error)

    await supabaseAdmin
      .from('posts')
      .update({
        post_failure_reason: safeMessage,
      })
      .eq('id', post.id)
      .eq('owner_id', profileId)

    return {
      postId: post.id,
      success: false,
      error: safeMessage,
    }
  }
}

async function syncAnalytics(
  profileId: string,
  connection: LinkedInConnectionRow,
  supabaseAdmin: SupabaseEdgeClient
): Promise<SyncResult> {
  const result: SyncResult = {
    success: false,
    postsProcessed: 0,
    postsUpdated: 0,
    errors: [],
  }

  const { data: syncLog, error: syncLogError } = await supabaseAdmin
    .from('sync_logs')
    .insert({
      profile_id: profileId,
      sync_type: 'full',
      status: 'running',
    })
    .select('id')
    .single()

  if (syncLogError || !syncLog) {
    return {
      ...result,
      errors: [syncLogError?.message || 'Failed to create sync log entry'],
    }
  }

  const finishSync = async (status: 'completed' | 'failed', postsSynced: number, errorMessage?: string) => {
    await supabaseAdmin
      .from('sync_logs')
      .update({
        status,
        posts_synced: postsSynced,
        error_message: errorMessage || null,
        completed_at: new Date().toISOString(),
      })
      .eq('id', syncLog.id)
  }

  try {
    const { data: posts, error: postsError } = await supabaseAdmin
      .from('posts')
      .select('id, linkedin_post_urn')
      .eq('owner_id', profileId)
      .eq('status', 'Posted')
      .not('linkedin_post_urn', 'is', null)

    if (postsError) {
      throw new Error(postsError.message)
    }

    if (!posts || posts.length === 0) {
      result.success = true
      await finishSync('completed', 0)
      return result
    }

    result.postsProcessed = posts.length

    for (const post of posts) {
      if (!post.linkedin_post_urn) continue

      try {
        const metadata = await getSocialMetadata(connection.access_token, post.linkedin_post_urn)
        const stats = metadata.totalShareStatistics || {}
        const reactionsByType: Record<string, number> = {}

        for (const reaction of metadata.reactionSummaries || []) {
          reactionsByType[reaction.reactionType.toLowerCase()] = reaction.count
        }

        const reactionsBreakdown = mapReactionsBreakdown(reactionsByType)
        const reactionsTotal = Object.values(reactionsBreakdown).reduce((acc, value) => acc + (value || 0), 0)
        const impressions = stats.impressionCount || 0
        const commentsCount = stats.commentCount || 0
        const repostsCount = stats.shareCount || 0
        const clicksTotal = stats.clickCount || 0
        const engagementRate = impressions === 0
          ? 0
          : (reactionsTotal + commentsCount + repostsCount + clicksTotal) / impressions

        const analyticsData = {
          post_id: post.id,
          linkedin_post_urn: post.linkedin_post_urn,
          impressions,
          reach: impressions,
          reactions_total: reactionsTotal || (stats.likeCount || 0),
          comments_count: commentsCount,
          reposts_count: repostsCount,
          clicks_total: clicksTotal,
          reactions_breakdown: reactionsBreakdown,
          engagement_rate: engagementRate,
          synced_at: new Date().toISOString(),
          sync_source: 'linkedin_api',
        }

        const { error: analyticsError } = await supabaseAdmin
          .from('post_analytics')
          .upsert(analyticsData, { onConflict: 'post_id' })

        if (analyticsError) {
          throw new Error(analyticsError.message)
        }

        const snapshotDate = new Date().toISOString().split('T')[0]
        const { error: historyError } = await supabaseAdmin
          .from('analytics_history')
          .upsert(
            {
              post_id: post.id,
              snapshot_date: snapshotDate,
              impressions: analyticsData.impressions,
              reach: analyticsData.reach,
              reactions_total: analyticsData.reactions_total,
              comments_count: analyticsData.comments_count,
              reposts_count: analyticsData.reposts_count,
              engagement_rate: analyticsData.engagement_rate,
            },
            { onConflict: 'post_id,snapshot_date' }
          )

        if (historyError) {
          throw new Error(historyError.message)
        }

        result.postsUpdated += 1
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to sync post analytics'
        result.errors.push(`Post ${post.id}: ${message}`)
      }
    }

    result.success = result.errors.length === 0
    await finishSync(result.success ? 'completed' : 'failed', result.postsUpdated, result.errors[0])
    return result
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Analytics sync failed'
    result.errors.push(message)
    await finishSync('failed', result.postsUpdated, message)
    return result
  }
}

interface DeletePostResult {
  success: boolean
  error?: string
}

async function deleteLinkedInPost(
  accessToken: string,
  postUrn: string
): Promise<DeletePostResult> {
  const encodedUrn = encodeURIComponent(postUrn)
  const response = await fetch(`https://api.linkedin.com/rest/posts/${encodedUrn}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'LinkedIn-Version': '202601',
      'X-Restli-Protocol-Version': '2.0.0',
    },
  })

  // 404 means the post is already gone — treat as success
  if (response.status === 404) {
    return { success: true }
  }

  if (!response.ok) {
    const errorBody = await response.text().catch(() => 'unknown error')
    return {
      success: false,
      error: `LinkedIn delete failed (${response.status}): ${errorBody}`,
    }
  }

  return { success: true }
}

serve(async (req) => {
  // Handle CORS preflight and origin validation
  const corsCheck = handleCorsPreflightOrReject(req)
  if (corsCheck) return corsCheck

  const origin = req.headers.get('Origin')
  const corsHeaders = getCorsHeaders(origin)

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    const authHeader = req.headers.get('Authorization')

    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      return jsonResponse(500, { success: false, error: 'Supabase environment is missing server credentials.' }, corsHeaders)
    }
    if (!authHeader) {
      return jsonResponse(401, { success: false, error: 'Missing authorization header.' }, corsHeaders)
    }

    const supabaseUser: SupabaseEdgeClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: {
          Authorization: authHeader,
        },
      },
    })
    const supabaseAdmin: SupabaseEdgeClient = createClient(supabaseUrl, serviceRoleKey)

    const { data: userData, error: userError } = await supabaseUser.auth.getUser()
    if (userError || !userData.user) {
      return jsonResponse(401, { success: false, error: 'Unauthorized request.' }, corsHeaders)
    }

    const profileId = userData.user.id

    // Check if user has publish/schedule permissions via their role
    const { data: callerProfile } = await supabaseAdmin
      .from('profiles')
      .select('role:custom_roles(permissions)')
      .eq('id', profileId)
      .single()
    const rolePerms = (callerProfile?.role?.permissions ?? {}) as Record<string, boolean>
    const isPrivileged = rolePerms.can_publish_linkedin === true
      || rolePerms.can_schedule_linkedin === true

    // Rate limiting
    const rateLimitResult = checkRateLimit(profileId, RATE_LIMITS['linkedin-actions'])
    if (!rateLimitResult.allowed) {
      return createRateLimitResponse(rateLimitResult.resetAt, corsHeaders)
    }

    const body = await req.json().catch(() => ({}))
    const action = body.action as Action | undefined

    if (!action) {
      return jsonResponse(400, { success: false, error: 'Missing action.' }, corsHeaders)
    }

    let connection = await ensureConnection(profileId, supabaseAdmin)

    if (action === 'sync_analytics') {
      const result = await syncAnalytics(profileId, connection, supabaseAdmin)
      return jsonResponse(200, { success: result.success, result }, corsHeaders)
    }

    if (action === 'publish_now') {
      const postId = typeof body.postId === 'string' ? body.postId : ''
      if (!postId) {
        return jsonResponse(400, { success: false, error: 'Missing postId.' }, corsHeaders)
      }

      let publishQuery = supabaseAdmin
        .from('posts')
        .select('id, owner_id, status, linkedin_post_content, hook, content_body, image_path, linkedin_post_urn')
        .eq('id', postId)
      if (!isPrivileged) {
        publishQuery = publishQuery.eq('owner_id', profileId)
      }
      const { data: post, error: postError } = await publishQuery.single()

      if (postError || !post) {
        return jsonResponse(404, { success: false, error: 'Post not found or access denied.' }, corsHeaders)
      }

      // Duplicate-publish guard: if already on LinkedIn, just fix the status
      if (post.linkedin_post_urn) {
        let statusTransitioned = true
        try {
          const { error: transitionError } = await supabaseAdmin.rpc('transition_post_status', {
            p_post_id: post.id,
            p_new_status: 'Posted',
            p_notes: `Status recovered: post already published as ${post.linkedin_post_urn}`,
          })
          if (transitionError) {
            console.error(`[publish_now] Recovery transition failed for post ${post.id}: ${transitionError.message}`)
            statusTransitioned = false
          }
        } catch (err) {
          console.error(`[publish_now] Recovery transition threw for post ${post.id}:`, err)
          statusTransitioned = false
        }
        const result: ScheduledPostResult = {
          postId: post.id,
          success: true,
          linkedInUrn: post.linkedin_post_urn,
          statusTransitioned,
        }
        return jsonResponse(200, { success: true, result }, corsHeaders)
      }

      if (isTokenExpired(connection.token_expires_at)) {
        connection = await refreshLinkedInToken(connection, supabaseAdmin)
      }

      const result = await publishSinglePost(post.owner_id, post, connection, supabaseAdmin)
      return jsonResponse(result.success ? 200 : 400, { success: result.success, result, error: result.error }, corsHeaders)
    }

    if (action === 'process_scheduled') {
      if (isTokenExpired(connection.token_expires_at)) {
        connection = await refreshLinkedInToken(connection, supabaseAdmin)
      }

      const { data: posts, error: postsError } = await supabaseAdmin
        .from('posts')
        .select('id, owner_id, status, linkedin_post_content, hook, content_body, post_date, scheduled_time, timezone, image_path')
        .eq('owner_id', profileId)
        .eq('status', 'Scheduled')
        .eq('auto_schedule_enabled', true)
        .not('linkedin_post_content', 'is', null)
        .is('linkedin_post_urn', null)

      if (postsError) {
        return jsonResponse(500, { success: false, error: postsError.message }, corsHeaders)
      }

      const now = new Date()
      const readyPosts = (posts || []).filter((post: {
        id: string
        status: string
        linkedin_post_content: string | null
        post_date: string
        scheduled_time: string | null
        timezone: string | null
      }) => {
        if (!post.post_date) return false
        const scheduledTime = post.scheduled_time || '09:00:00'
        const scheduledAt = toUTCDate(post.post_date, scheduledTime, post.timezone || 'America/New_York')
        return scheduledAt.getTime() <= now.getTime()
      })

      const result: ProcessScheduledPostsResult = {
        processed: 0,
        succeeded: 0,
        failed: 0,
        results: [],
      }

      for (const post of readyPosts) {
        result.processed += 1
        const publishResult = await publishSinglePost(profileId, post, connection, supabaseAdmin)
        result.results.push(publishResult)
        if (publishResult.success) {
          result.succeeded += 1
        } else {
          result.failed += 1
        }
      }

      return jsonResponse(200, { success: true, result }, corsHeaders)
    }

    if (action === 'delete_post') {
      const postId = typeof body.postId === 'string' ? body.postId : ''
      if (!postId) {
        return jsonResponse(400, { success: false, error: 'Missing postId.' }, corsHeaders)
      }

      let deleteQuery = supabaseAdmin
        .from('posts')
        .select('id, owner_id, linkedin_post_urn, status')
        .eq('id', postId)
      if (!isPrivileged) {
        deleteQuery = deleteQuery.eq('owner_id', profileId)
      }
      const { data: post, error: postError } = await deleteQuery.single()

      if (postError || !post) {
        return jsonResponse(404, { success: false, error: 'Post not found or access denied.' }, corsHeaders)
      }

      if (!post.linkedin_post_urn) {
        return jsonResponse(400, { success: false, error: 'Post has no LinkedIn URN.' }, corsHeaders)
      }

      if (isTokenExpired(connection.token_expires_at)) {
        connection = await refreshLinkedInToken(connection, supabaseAdmin)
      }

      const deleteResult = await deleteLinkedInPost(connection.access_token, post.linkedin_post_urn)

      // Log status history regardless of outcome
      await supabaseAdmin.from('status_history').insert({
        post_id: post.id,
        previous_status: post.status,
        new_status: post.status,
        notes: deleteResult.success
          ? `Deleted from LinkedIn: ${post.linkedin_post_urn}`
          : `LinkedIn delete attempted but failed: ${deleteResult.error}`,
      })

      // Clear the URN on success so the post is no longer linked
      if (deleteResult.success) {
        await supabaseAdmin
          .from('posts')
          .update({ linkedin_post_urn: null })
          .eq('id', post.id)
      }

      return jsonResponse(200, {
        success: true,
        result: {
          linkedInDeleted: deleteResult.success,
          error: deleteResult.error || undefined,
        },
      }, corsHeaders)
    }

    return jsonResponse(400, { success: false, error: `Unsupported action: ${action}` }, corsHeaders)
  } catch (error) {
    return createErrorResponse(500, error, corsHeaders)
  }
})
