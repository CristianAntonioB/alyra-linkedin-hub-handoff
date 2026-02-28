// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Scheduled Publisher Edge Function
 *
 * This function is triggered by Supabase pg_cron to automatically publish
 * scheduled posts to LinkedIn when their scheduled time arrives.
 *
 * Setup: Use Supabase dashboard to create a cron job that calls this function
 * every 5 minutes using pg_net. The caller must provide both:
 * - Authorization: Bearer <service_role_jwt>
 * - X-Internal-Signature: <SCHEDULED_PUBLISHER_SIGNATURE>
 */

import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { getCorsHeaders, handleCorsPreflightOrReject } from '../_shared/cors.ts'
import { createErrorResponse, sanitizeErrorMessage } from '../_shared/errors.ts'
import { createLinkedInPost, tryUploadPostImage, verifyLinkedInPost, type CreatePostResult } from '../_shared/linkedinMedia.ts'
import { toUTCDate } from '../_shared/timezone.ts'

interface LinkedInConnectionRow {
  id: string
  profile_id: string
  linkedin_member_id: string
  access_token: string
  refresh_token: string | null
  token_expires_at: string
  is_active: boolean
}

interface ScheduledPost {
  id: string
  owner_id: string
  status: string
  linkedin_post_content: string | null
  hook: string | null
  content_body: string | null
  post_date: string
  scheduled_time: string | null
  timezone: string | null
  image_path: string | null
}

interface PublishResult {
  postId: string
  success: boolean
  linkedInUrn?: string
  error?: string
  imageIncluded?: boolean
  imageError?: string
  statusTransitioned?: boolean
  verificationWarning?: string
}

// Keep edge-function client permissive because Deno check resolves esm.sh generics
// without repository DB type context, which causes false-positive "never" inferences.
type SupabaseEdgeClient = any

interface ScheduledPublisherJwtPayload {
  role?: string
  app_metadata?: {
    role?: string
  }
}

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

function decodeBase64Url(input: string): string {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/')
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4)
  return atob(padded)
}

function parseJwtPayload(authHeader: string | null): ScheduledPublisherJwtPayload | null {
  if (!authHeader) return null
  const token = authHeader.replace(/^Bearer\s+/i, '').trim()
  const parts = token.split('.')
  if (parts.length < 2) return null

  try {
    return JSON.parse(decodeBase64Url(parts[1])) as ScheduledPublisherJwtPayload
  } catch {
    return null
  }
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}

function authorizeScheduledPublisherRequest(req: Request): { ok: true } | { ok: false; status: number; error: string } {
  const authHeader = req.headers.get('Authorization')
  if (!authHeader) {
    return { ok: false, status: 401, error: 'Missing authorization header.' }
  }

  const payload = parseJwtPayload(authHeader)
  const jwtRole =
    (typeof payload?.role === 'string' ? payload.role : null)
    ?? (typeof payload?.app_metadata?.role === 'string' ? payload.app_metadata.role : null)

  const allowedRoles = new Set(
    ['service_role', ...(Deno.env.get('SCHEDULED_PUBLISHER_ALLOWED_ROLES') || '')
      .split(',')
      .map((role) => role.trim())
      .filter(Boolean)]
  )

  if (!jwtRole || !allowedRoles.has(jwtRole)) {
    return { ok: false, status: 403, error: 'Unauthorized role for scheduled publisher execution.' }
  }

  const expectedSignature = Deno.env.get('SCHEDULED_PUBLISHER_SIGNATURE')
  if (!expectedSignature) {
    return { ok: false, status: 500, error: 'SCHEDULED_PUBLISHER_SIGNATURE is not configured.' }
  }

  const signatureHeader = req.headers.get('X-Internal-Signature')
  if (!signatureHeader || !timingSafeEqual(signatureHeader.trim(), expectedSignature.trim())) {
    return { ok: false, status: 403, error: 'Invalid internal signature.' }
  }

  return { ok: true }
}

async function getLinkedInConfig(supabaseAdmin?: SupabaseEdgeClient) {
  // Try database-stored credentials first
  if (supabaseAdmin) {
    const { data } = await supabaseAdmin
      .from('linkedin_app_config')
      .select('client_id, client_secret_encrypted')
      .limit(1)
      .maybeSingle()

    if (data?.client_id && data?.client_secret_encrypted) {
      return {
        clientId: data.client_id,
        clientSecret: data.client_secret_encrypted,
      }
    }
  }

  // Fall back to environment variables
  const clientId = Deno.env.get('LINKEDIN_CLIENT_ID')
  const clientSecret = Deno.env.get('LINKEDIN_CLIENT_SECRET')

  if (!clientId || !clientSecret) {
    throw new Error('LinkedIn OAuth server configuration is incomplete. Configure credentials in Settings or set environment variables.')
  }

  return { clientId, clientSecret }
}

async function refreshLinkedInToken(
  connection: LinkedInConnectionRow,
  supabaseAdmin: SupabaseEdgeClient
): Promise<LinkedInConnectionRow> {
  if (!connection.refresh_token) {
    throw new Error('LinkedIn token expired and no refresh token exists.')
  }

  const { clientId, clientSecret } = await getLinkedInConfig(supabaseAdmin)
  const params = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: connection.refresh_token,
    client_id: clientId,
    client_secret: clientSecret,
  })

  const response = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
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

async function getTeamConnection(supabaseAdmin: SupabaseEdgeClient): Promise<LinkedInConnectionRow | null> {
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

async function publishPost(
  post: ScheduledPost,
  connection: LinkedInConnectionRow,
  supabaseAdmin: SupabaseEdgeClient
): Promise<PublishResult> {
  // Defensive re-composition: if hook/content_body are available, re-compose
  // to ensure linkedin_post_content matches the current source of truth
  let contentToPublish = post.linkedin_post_content
  if (post.hook || post.content_body) {
    const recomposed = [post.hook, post.content_body].filter(Boolean).join('\n\n')
    if (recomposed && recomposed !== contentToPublish) {
      console.warn(`[publishPost] linkedin_post_content mismatch for post ${post.id}. Stored: ${contentToPublish?.length ?? 0} chars, Recomposed: ${recomposed.length} chars. Using recomposed.`)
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
      post.image_path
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
          auto_schedule_enabled: false,
        })
        .eq('id', post.id)

      // Log to status_history so the user can see what happened in the UI
      await supabaseAdmin.from('status_history').insert({
        post_id: post.id,
        previous_status: 'Scheduled',
        new_status: 'Scheduled',
        notes: `Auto-publish FAILED: ${verification.error}`,
      })

      return {
        postId: post.id,
        success: false,
        error: verification.error,
      }
    }

    const imageNote = imageResult.imageError
      ? ` (image upload failed: ${imageResult.imageError})`
      : ''
    const transitionNotes = `Auto-published to LinkedIn: ${linkedInUrn}${imageNote}`

    // Persist publish metadata before status transition to avoid duplicate auto-publish attempts.
    const { error: updateError } = await supabaseAdmin
      .from('posts')
      .update({
        linkedin_post_urn: linkedInUrn,
        posted_at: new Date().toISOString(),
        post_failure_reason: null,
        auto_schedule_enabled: false,
      })
      .eq('id', post.id)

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
        console.error(`[publishPost] Status transition failed for post ${post.id}: ${transitionError.message}`)
        statusTransitioned = false
      }
    } catch (transitionErr) {
      console.error(`[publishPost] Status transition threw for post ${post.id}:`, transitionErr)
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

    // Update post with failure reason and disable auto-schedule to prevent duplicate publishing
    await supabaseAdmin
      .from('posts')
      .update({ post_failure_reason: safeMessage, auto_schedule_enabled: false })
      .eq('id', post.id)

    return {
      postId: post.id,
      success: false,
      error: safeMessage,
    }
  }
}

serve(async (req) => {
  // Handle CORS preflight and origin validation
  const corsCheck = handleCorsPreflightOrReject(req)
  if (corsCheck) return corsCheck

  const origin = req.headers.get('Origin')
  const corsHeaders = getCorsHeaders(origin)

  try {
    const authz = authorizeScheduledPublisherRequest(req)
    if (!authz.ok) {
      return jsonResponse(authz.status, { success: false, error: authz.error }, corsHeaders)
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse(500, { success: false, error: 'Supabase environment is missing server credentials.' }, corsHeaders)
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey)

    // Get team connection
    let teamConnection = await getTeamConnection(supabaseAdmin)
    if (!teamConnection) {
      return jsonResponse(200, {
        success: true,
        message: 'No team LinkedIn connection configured.',
        processed: 0,
        results: [],
      }, corsHeaders)
    }

    // Refresh token if expired
    if (isTokenExpired(teamConnection.token_expires_at)) {
      try {
        teamConnection = await refreshLinkedInToken(teamConnection, supabaseAdmin)
      } catch (refreshError) {
        return jsonResponse(200, {
          success: false,
          error: refreshError instanceof Error ? refreshError.message : 'Failed to refresh token',
          processed: 0,
          results: [],
        }, corsHeaders)
      }
    }

    // Find all posts ready to publish
    const { data: scheduledPosts, error: postsError } = await supabaseAdmin
      .from('posts')
      .select('id, owner_id, status, linkedin_post_content, hook, content_body, post_date, scheduled_time, timezone, image_path')
      .eq('status', 'Scheduled')
      .eq('auto_schedule_enabled', true)
      .not('linkedin_post_content', 'is', null)
      .is('linkedin_post_urn', null)

    if (postsError) {
      return jsonResponse(500, { success: false, error: postsError.message }, corsHeaders)
    }

    if (!scheduledPosts || scheduledPosts.length === 0) {
      return jsonResponse(200, {
        success: true,
        message: 'No posts ready for publishing.',
        processed: 0,
        results: [],
      }, corsHeaders)
    }

    // Filter for posts whose scheduled time has passed
    const now = new Date()
    const readyPosts = (scheduledPosts as ScheduledPost[]).filter((post) => {
      if (!post.post_date) return false
      const scheduledTime = post.scheduled_time || '09:00:00'
      const scheduledAt = toUTCDate(post.post_date, scheduledTime, post.timezone || 'America/New_York')
      return scheduledAt.getTime() <= now.getTime()
    })

    if (readyPosts.length === 0) {
      return jsonResponse(200, {
        success: true,
        message: 'No posts due for publishing yet.',
        processed: 0,
        results: [],
      }, corsHeaders)
    }

    // Publish each ready post
    const results: PublishResult[] = []
    for (const post of readyPosts) {
      const result = await publishPost(post, teamConnection, supabaseAdmin)
      results.push(result)

      // Small delay between posts to avoid rate limiting
      if (results.length < readyPosts.length) {
        await new Promise((resolve) => setTimeout(resolve, 500))
      }
    }

    const succeeded = results.filter((r) => r.success).length
    const failed = results.filter((r) => !r.success).length

    return jsonResponse(200, {
      success: true,
      processed: results.length,
      succeeded,
      failed,
      results,
    }, corsHeaders)
  } catch (error) {
    return createErrorResponse(500, error, corsHeaders)
  }
})
