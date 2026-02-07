/**
 * Scheduled Publisher Edge Function
 *
 * This function is triggered by Supabase pg_cron to automatically publish
 * scheduled posts to LinkedIn when their scheduled time arrives.
 *
 * Setup: Use Supabase dashboard to create a cron job that calls this function
 * every 5 minutes using pg_net.
 */

import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { getCorsHeaders, handleCorsPreflightOrReject } from '../_shared/cors.ts'
import { createErrorResponse } from '../_shared/errors.ts'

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
  post_date: string
  scheduled_time: string | null
}

interface PublishResult {
  postId: string
  success: boolean
  linkedInUrn?: string
  error?: string
}

type SupabaseEdgeClient = ReturnType<typeof createClient>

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

async function createLinkedInPost(
  accessToken: string,
  memberId: string,
  text: string
): Promise<string> {
  const authorUrn = `urn:li:person:${memberId}`
  const payload = {
    author: authorUrn,
    lifecycleState: 'PUBLISHED',
    specificContent: {
      'com.linkedin.ugc.ShareContent': {
        shareCommentary: { text },
        shareMediaCategory: 'NONE',
      },
    },
    visibility: {
      'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC',
    },
  }

  const response = await fetch('https://api.linkedin.com/v2/ugcPosts', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      'X-Restli-Protocol-Version': '2.0.0',
      'LinkedIn-Version': '202401',
    },
    body: JSON.stringify(payload),
  })

  const payloadBody = await response.json().catch(async () => ({ raw: await response.text() }))
  if (!response.ok) {
    throw new Error(`Failed to publish LinkedIn post: ${JSON.stringify(payloadBody)}`)
  }

  const idFromBody = (payloadBody as { id?: string }).id
  const idFromHeader = response.headers.get('x-restli-id')
  const linkedInUrn = idFromBody || idFromHeader

  if (!linkedInUrn) {
    throw new Error('LinkedIn response did not include a post URN.')
  }

  return linkedInUrn
}

async function publishPost(
  post: ScheduledPost,
  connection: LinkedInConnectionRow,
  supabaseAdmin: SupabaseEdgeClient
): Promise<PublishResult> {
  if (!post.linkedin_post_content) {
    return {
      postId: post.id,
      success: false,
      error: 'Post has no LinkedIn content',
    }
  }

  try {
    const linkedInUrn = await createLinkedInPost(
      connection.access_token,
      connection.linkedin_member_id,
      post.linkedin_post_content
    )

    // Update post with LinkedIn URN and status
    const { error: updateError } = await supabaseAdmin
      .from('posts')
      .update({
        linkedin_post_urn: linkedInUrn,
        posted_at: new Date().toISOString(),
        status: 'Posted',
        post_failure_reason: null,
        auto_schedule_enabled: false,
      })
      .eq('id', post.id)

    if (updateError) {
      throw new Error(updateError.message)
    }

    // Log status history
    const { error: historyError } = await supabaseAdmin
      .from('status_history')
      .insert({
        post_id: post.id,
        previous_status: post.status,
        new_status: 'Posted',
        notes: `Auto-published to LinkedIn: ${linkedInUrn}`,
      })

    if (historyError) {
      console.error('Failed to log status history:', historyError.message)
    }

    return {
      postId: post.id,
      success: true,
      linkedInUrn,
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown publish error'

    // Update post with failure reason
    await supabaseAdmin
      .from('posts')
      .update({ post_failure_reason: message })
      .eq('id', post.id)

    return {
      postId: post.id,
      success: false,
      error: message,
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
      .select('id, owner_id, status, linkedin_post_content, post_date, scheduled_time')
      .eq('status', 'Scheduled')
      .eq('auto_schedule_enabled', true)
      .not('linkedin_post_content', 'is', null)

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
      const scheduledAt = new Date(`${post.post_date}T${scheduledTime}`)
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
