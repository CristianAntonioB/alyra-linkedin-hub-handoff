// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { getCorsHeaders, handleCorsPreflightOrReject } from '../_shared/cors.ts'
import { createErrorResponse } from '../_shared/errors.ts'
import { checkRateLimit, createRateLimitResponse, RATE_LIMITS } from '../_shared/rateLimit.ts'

type AuthAction = 'exchange_code' | 'refresh_token' | 'disconnect' | 'set_team_connection' | 'get_team_connection' | 'check_token_health'

interface LinkedInTokenResponse {
  access_token: string
  expires_in: number
  refresh_token?: string
  scope?: string
}

interface LinkedInProfile {
  sub: string
}

interface LinkedInConnectionSafe {
  id: string
  profile_id: string
  linkedin_member_id: string
  token_expires_at: string
  scopes: string[]
  is_active: boolean
  is_team_connection: boolean
  created_at: string
  updated_at: string
}

interface LinkedInConnectionAuthRow {
  id: string
  profile_id: string
  refresh_token: string | null
  scopes: string[] | null
  is_team_connection: boolean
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

// Keep edge-function client permissive because Deno check resolves esm.sh generics
// without repository DB type context, which causes false-positive "never" inferences.
type SupabaseAdminClient = any

async function getRequesterPermissions(
  profileId: string,
  supabaseAdmin: SupabaseAdminClient
): Promise<Record<string, boolean>> {
  const { data } = await supabaseAdmin
    .from('profiles')
    .select('role:custom_roles(permissions)')
    .eq('id', profileId)
    .maybeSingle()

  return (data?.role?.permissions ?? {}) as Record<string, boolean>
}

function canManageTeamConnections(perms: Record<string, boolean>): boolean {
  return perms.can_access_settings === true || perms.can_publish_linkedin === true
}

async function getLinkedInConfig(supabaseAdmin?: SupabaseAdminClient) {
  // Try database-stored credentials first
  if (supabaseAdmin) {
    const { data } = await supabaseAdmin
      .from('linkedin_app_config')
      .select('client_id, client_secret_encrypted, redirect_uri')
      .limit(1)
      .maybeSingle()

    if (data?.client_id && data?.client_secret_encrypted && data?.redirect_uri) {
      return {
        clientId: data.client_id,
        clientSecret: data.client_secret_encrypted,
        redirectUri: data.redirect_uri,
      }
    }
  }

  // Fall back to environment variables
  const clientId = Deno.env.get('LINKEDIN_CLIENT_ID')
  const clientSecret = Deno.env.get('LINKEDIN_CLIENT_SECRET')
  const redirectUri = Deno.env.get('LINKEDIN_REDIRECT_URI')

  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error('LinkedIn OAuth server configuration is incomplete. Configure credentials in Settings or set environment variables.')
  }

  return { clientId, clientSecret, redirectUri }
}

async function exchangeCode(code: string, supabaseAdmin?: SupabaseAdminClient): Promise<LinkedInTokenResponse> {
  const { clientId, clientSecret, redirectUri } = await getLinkedInConfig(supabaseAdmin)

  const params = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri,
  })

  const response = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  })

  const payload = await response.json().catch(async () => ({ error: await response.text() }))
  if (!response.ok) {
    throw new Error(`LinkedIn token exchange failed: ${JSON.stringify(payload)}`)
  }

  return payload as LinkedInTokenResponse
}

async function refreshToken(refreshTokenValue: string, supabaseAdmin?: SupabaseAdminClient): Promise<LinkedInTokenResponse> {
  const { clientId, clientSecret } = await getLinkedInConfig(supabaseAdmin)

  const params = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshTokenValue,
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

  const payload = await response.json().catch(async () => ({ error: await response.text() }))
  if (!response.ok) {
    throw new Error(`LinkedIn token refresh failed: ${JSON.stringify(payload)}`)
  }

  return payload as LinkedInTokenResponse
}

async function fetchLinkedInProfile(accessToken: string): Promise<LinkedInProfile> {
  const response = await fetch('https://api.linkedin.com/v2/userinfo', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  })

  const payload = await response.json().catch(async () => ({ error: await response.text() }))
  if (!response.ok) {
    throw new Error(`Failed to load LinkedIn profile: ${JSON.stringify(payload)}`)
  }

  return payload as LinkedInProfile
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

    const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: {
          Authorization: authHeader,
        },
      },
    })

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey)

    const { data: userData, error: userError } = await supabaseUser.auth.getUser()
    if (userError || !userData.user) {
      return jsonResponse(401, { success: false, error: 'Unauthorized request.' }, corsHeaders)
    }

    const profileId = userData.user.id
    const requesterPerms = await getRequesterPermissions(profileId, supabaseAdmin)

    // Rate limiting
    const rateLimitResult = checkRateLimit(profileId, RATE_LIMITS['linkedin-auth'])
    if (!rateLimitResult.allowed) {
      return createRateLimitResponse(rateLimitResult.resetAt, corsHeaders)
    }

    const body = await req.json().catch(() => ({}))
    const action = body.action as AuthAction | undefined

    if (!action) {
      return jsonResponse(400, { success: false, error: 'Missing action.' }, corsHeaders)
    }

    if (action === 'exchange_code') {
      const code = typeof body.code === 'string' ? body.code : ''
      const isTeamConnection = body.isTeamConnection === true

      if (!code) {
        return jsonResponse(400, { success: false, error: 'Missing authorization code.' }, corsHeaders)
      }
      if (isTeamConnection && !canManageTeamConnections(requesterPerms)) {
        return jsonResponse(403, { success: false, error: 'Only admins/founders can manage team connections.' }, corsHeaders)
      }

      const tokens = await exchangeCode(code, supabaseAdmin)
      const linkedInProfile = await fetchLinkedInProfile(tokens.access_token)

      const expiresAt = new Date(Date.now() + tokens.expires_in * 1000).toISOString()
      const scopes = typeof tokens.scope === 'string'
        ? tokens.scope.split(' ').filter(Boolean)
        : []

      // For team connections, first deactivate any existing team connection
      if (isTeamConnection) {
        await supabaseAdmin
          .from('linkedin_connections')
          .update({ is_active: false, updated_at: new Date().toISOString() })
          .eq('is_team_connection', true)
          .eq('is_active', true)
      }

      const connectionData = {
        profile_id: profileId,
        linkedin_member_id: linkedInProfile.sub,
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token ?? null,
        token_expires_at: expiresAt,
        scopes,
        is_active: true,
        is_team_connection: isTeamConnection,
        updated_at: new Date().toISOString(),
      }

      // Use different upsert strategy for team vs personal connections
      const { data: connection, error: upsertError } = isTeamConnection
        ? await supabaseAdmin
            .from('linkedin_connections')
            .insert(connectionData)
            .select('id, profile_id, linkedin_member_id, token_expires_at, scopes, is_active, is_team_connection, created_at, updated_at')
            .single()
        : await supabaseAdmin
            .from('linkedin_connections')
            .upsert(connectionData, { onConflict: 'profile_id' })
            .select('id, profile_id, linkedin_member_id, token_expires_at, scopes, is_active, is_team_connection, created_at, updated_at')
            .single()

      if (upsertError || !connection) {
        return jsonResponse(500, {
          success: false,
          error: upsertError?.message || 'Failed to store LinkedIn connection.',
        }, corsHeaders)
      }

      return jsonResponse(200, {
        success: true,
        connection: connection as LinkedInConnectionSafe,
      }, corsHeaders)
    }

    if (action === 'refresh_token') {
      const connectionId = typeof body.connectionId === 'string' ? body.connectionId : null
      let existingConnection: LinkedInConnectionAuthRow | null = null

      if (connectionId) {
        const { data: targetConnection, error: targetError } = await supabaseAdmin
          .from('linkedin_connections')
          .select('id, profile_id, refresh_token, scopes, is_team_connection')
          .eq('id', connectionId)
          .maybeSingle()

        if (targetError || !targetConnection) {
          return jsonResponse(404, { success: false, error: 'No active LinkedIn connection found.' }, corsHeaders)
        }

        if (targetConnection.is_team_connection) {
          if (!canManageTeamConnections(requesterPerms)) {
            return jsonResponse(403, { success: false, error: 'Only admins/founders can refresh team connections.' }, corsHeaders)
          }
        } else if (targetConnection.profile_id !== profileId) {
          return jsonResponse(403, { success: false, error: 'Access denied for this connection.' }, corsHeaders)
        }

        existingConnection = targetConnection as LinkedInConnectionAuthRow
      } else {
        const { data: ownConnection, error: ownError } = await supabaseAdmin
          .from('linkedin_connections')
          .select('id, profile_id, refresh_token, scopes, is_team_connection')
          .eq('profile_id', profileId)
          .eq('is_active', true)
          .single()

        if (ownError || !ownConnection) {
          return jsonResponse(404, { success: false, error: 'No active LinkedIn connection found.' }, corsHeaders)
        }

        existingConnection = ownConnection as LinkedInConnectionAuthRow
      }

      if (!existingConnection) {
        return jsonResponse(404, { success: false, error: 'No active LinkedIn connection found.' }, corsHeaders)
      }

      if (!existingConnection.refresh_token) {
        return jsonResponse(400, { success: false, error: 'No refresh token available. Please reconnect LinkedIn.' }, corsHeaders)
      }

      const tokens = await refreshToken(existingConnection.refresh_token, supabaseAdmin)
      const expiresAt = new Date(Date.now() + tokens.expires_in * 1000).toISOString()
      const scopes = typeof tokens.scope === 'string'
        ? tokens.scope.split(' ').filter(Boolean)
        : (existingConnection.scopes || [])

      const { data: updatedConnection, error: updateError } = await supabaseAdmin
        .from('linkedin_connections')
        .update({
          access_token: tokens.access_token,
          refresh_token: tokens.refresh_token ?? existingConnection.refresh_token,
          token_expires_at: expiresAt,
          scopes,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existingConnection.id)
        .select('id, profile_id, linkedin_member_id, token_expires_at, scopes, is_active, is_team_connection, created_at, updated_at')
        .single()

      if (updateError || !updatedConnection) {
        return jsonResponse(500, { success: false, error: updateError?.message || 'Failed to update token.' }, corsHeaders)
      }

      return jsonResponse(200, {
        success: true,
        connection: updatedConnection as LinkedInConnectionSafe,
      }, corsHeaders)
    }

    if (action === 'disconnect') {
      const connectionId = typeof body.connectionId === 'string' ? body.connectionId : null

      // If connectionId provided, disconnect that specific connection
      if (connectionId) {
        const { data: targetConnection, error: targetError } = await supabaseAdmin
          .from('linkedin_connections')
          .select('id, profile_id, is_team_connection')
          .eq('id', connectionId)
          .maybeSingle()

        if (targetError || !targetConnection) {
          return jsonResponse(404, { success: false, error: 'Connection not found.' }, corsHeaders)
        }

        if (targetConnection.is_team_connection) {
          if (!canManageTeamConnections(requesterPerms)) {
            return jsonResponse(403, { success: false, error: 'Only admins/founders can disconnect team connections.' }, corsHeaders)
          }
        } else if (targetConnection.profile_id !== profileId) {
          return jsonResponse(403, { success: false, error: 'Access denied for this connection.' }, corsHeaders)
        }

        const { error: deleteError } = await supabaseAdmin
          .from('linkedin_connections')
          .delete()
          .eq('id', connectionId)

        if (deleteError) {
          return jsonResponse(500, { success: false, error: deleteError.message }, corsHeaders)
        }

        return jsonResponse(200, { success: true }, corsHeaders)
      }

      const { error: deleteError } = await supabaseAdmin
        .from('linkedin_connections')
        .delete()
        .eq('profile_id', profileId)
        .eq('is_team_connection', false)

      if (deleteError) {
        return jsonResponse(500, { success: false, error: deleteError.message }, corsHeaders)
      }

      return jsonResponse(200, { success: true }, corsHeaders)
    }

    if (action === 'get_team_connection') {
      const { data: teamConnection, error: teamError } = await supabaseAdmin
        .from('linkedin_connections')
        .select('id, profile_id, linkedin_member_id, token_expires_at, scopes, is_active, is_team_connection, created_at, updated_at')
        .eq('is_team_connection', true)
        .eq('is_active', true)
        .maybeSingle()

      if (teamError) {
        return jsonResponse(500, { success: false, error: teamError.message }, corsHeaders)
      }

      return jsonResponse(200, {
        success: true,
        connection: teamConnection as LinkedInConnectionSafe | null,
      }, corsHeaders)
    }

    if (action === 'set_team_connection') {
      if (!canManageTeamConnections(requesterPerms)) {
        return jsonResponse(403, { success: false, error: 'Only admins/founders can manage team connections.' }, corsHeaders)
      }

      const connectionId = typeof body.connectionId === 'string' ? body.connectionId : null
      const isTeamConnection = body.isTeamConnection === true

      if (!connectionId) {
        return jsonResponse(400, { success: false, error: 'Missing connectionId.' }, corsHeaders)
      }

      // Verify the user owns this connection
      const { data: existingConnection, error: fetchError } = await supabaseAdmin
        .from('linkedin_connections')
        .select('id, profile_id')
        .eq('id', connectionId)
        .eq('profile_id', profileId)
        .single()

      if (fetchError || !existingConnection) {
        return jsonResponse(404, { success: false, error: 'Connection not found or access denied.' }, corsHeaders)
      }

      // If setting as team connection, deactivate any existing team connection
      if (isTeamConnection) {
        await supabaseAdmin
          .from('linkedin_connections')
          .update({ is_team_connection: false, updated_at: new Date().toISOString() })
          .eq('is_team_connection', true)
          .neq('id', connectionId)
      }

      const { data: updatedConnection, error: updateError } = await supabaseAdmin
        .from('linkedin_connections')
        .update({
          is_team_connection: isTeamConnection,
          updated_at: new Date().toISOString(),
        })
        .eq('id', connectionId)
        .select('id, profile_id, linkedin_member_id, token_expires_at, scopes, is_active, is_team_connection, created_at, updated_at')
        .single()

      if (updateError || !updatedConnection) {
        return jsonResponse(500, { success: false, error: updateError?.message || 'Failed to update connection.' }, corsHeaders)
      }

      return jsonResponse(200, {
        success: true,
        connection: updatedConnection as LinkedInConnectionSafe,
      }, corsHeaders)
    }

    if (action === 'check_token_health') {
      // Phase 22: Lightweight token validation
      const { data: conn, error: connErr } = await supabaseAdmin
        .from('linkedin_connections')
        .select('id, access_token, token_expires_at, is_active')
        .eq('profile_id', profileId)
        .eq('is_active', true)
        .eq('is_team_connection', false)
        .maybeSingle()

      if (connErr || !conn) {
        return jsonResponse(200, { success: true, healthy: false, reason: 'missing_connection' }, corsHeaders)
      }

      // Check if token is already expired
      const expiresAt = new Date(conn.token_expires_at)
      if (Date.now() > expiresAt.getTime()) {
        // Mark as inactive
        await supabaseAdmin
          .from('linkedin_connections')
          .update({ is_active: false, updated_at: new Date().toISOString() })
          .eq('id', conn.id)
        return jsonResponse(200, { success: true, healthy: false, reason: 'expired' }, corsHeaders)
      }

      // Lightweight API call to validate token
      try {
        const response = await fetch('https://api.linkedin.com/v2/userinfo', {
          headers: { Authorization: `Bearer ${conn.access_token}` },
        })
        if (response.ok) {
          return jsonResponse(200, { success: true, healthy: true, reason: 'ok' }, corsHeaders)
        }
        // Token is invalid — mark connection as inactive
        await supabaseAdmin
          .from('linkedin_connections')
          .update({ is_active: false, updated_at: new Date().toISOString() })
          .eq('id', conn.id)
        return jsonResponse(200, { success: true, healthy: false, reason: 'invalid_token' }, corsHeaders)
      } catch {
        // Network error — don't mark as invalid, just report unhealthy
        return jsonResponse(200, { success: true, healthy: false, reason: 'network_error' }, corsHeaders)
      }
    }

    return jsonResponse(400, { success: false, error: `Unsupported action: ${action}` }, corsHeaders)
  } catch (error) {
    return createErrorResponse(500, error, corsHeaders)
  }
})
