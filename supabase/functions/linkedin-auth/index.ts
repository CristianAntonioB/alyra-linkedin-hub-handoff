import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

type AuthAction = 'exchange_code' | 'refresh_token' | 'disconnect'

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
  created_at: string
  updated_at: string
}

function jsonResponse(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  })
}

function getLinkedInConfig() {
  const clientId = Deno.env.get('LINKEDIN_CLIENT_ID')
  const clientSecret = Deno.env.get('LINKEDIN_CLIENT_SECRET')
  const redirectUri = Deno.env.get('LINKEDIN_REDIRECT_URI')

  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error('LinkedIn OAuth server configuration is incomplete.')
  }

  return { clientId, clientSecret, redirectUri }
}

async function exchangeCode(code: string): Promise<LinkedInTokenResponse> {
  const { clientId, clientSecret, redirectUri } = getLinkedInConfig()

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

async function refreshToken(refreshTokenValue: string): Promise<LinkedInTokenResponse> {
  const { clientId, clientSecret } = getLinkedInConfig()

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
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    const authHeader = req.headers.get('Authorization')

    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      return jsonResponse(500, { success: false, error: 'Supabase environment is missing server credentials.' })
    }
    if (!authHeader) {
      return jsonResponse(401, { success: false, error: 'Missing authorization header.' })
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
      return jsonResponse(401, { success: false, error: 'Unauthorized request.' })
    }

    const body = await req.json().catch(() => ({}))
    const action = body.action as AuthAction | undefined
    const profileId = userData.user.id

    if (!action) {
      return jsonResponse(400, { success: false, error: 'Missing action.' })
    }

    if (action === 'exchange_code') {
      const code = typeof body.code === 'string' ? body.code : ''
      if (!code) {
        return jsonResponse(400, { success: false, error: 'Missing authorization code.' })
      }

      const tokens = await exchangeCode(code)
      const linkedInProfile = await fetchLinkedInProfile(tokens.access_token)

      const expiresAt = new Date(Date.now() + tokens.expires_in * 1000).toISOString()
      const scopes = typeof tokens.scope === 'string'
        ? tokens.scope.split(' ').filter(Boolean)
        : []

      const { data: connection, error: upsertError } = await supabaseAdmin
        .from('linkedin_connections')
        .upsert(
          {
            profile_id: profileId,
            linkedin_member_id: linkedInProfile.sub,
            access_token: tokens.access_token,
            refresh_token: tokens.refresh_token ?? null,
            token_expires_at: expiresAt,
            scopes,
            is_active: true,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'profile_id' }
        )
        .select('id, profile_id, linkedin_member_id, token_expires_at, scopes, is_active, created_at, updated_at')
        .single()

      if (upsertError || !connection) {
        return jsonResponse(500, {
          success: false,
          error: upsertError?.message || 'Failed to store LinkedIn connection.',
        })
      }

      return jsonResponse(200, {
        success: true,
        connection: connection as LinkedInConnectionSafe,
      })
    }

    if (action === 'refresh_token') {
      const { data: existingConnection, error: connectionError } = await supabaseAdmin
        .from('linkedin_connections')
        .select('id, profile_id, refresh_token, scopes')
        .eq('profile_id', profileId)
        .eq('is_active', true)
        .single()

      if (connectionError || !existingConnection) {
        return jsonResponse(404, { success: false, error: 'No active LinkedIn connection found.' })
      }

      if (!existingConnection.refresh_token) {
        return jsonResponse(400, { success: false, error: 'No refresh token available. Please reconnect LinkedIn.' })
      }

      const tokens = await refreshToken(existingConnection.refresh_token)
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
        .select('id, profile_id, linkedin_member_id, token_expires_at, scopes, is_active, created_at, updated_at')
        .single()

      if (updateError || !updatedConnection) {
        return jsonResponse(500, { success: false, error: updateError?.message || 'Failed to update token.' })
      }

      return jsonResponse(200, {
        success: true,
        connection: updatedConnection as LinkedInConnectionSafe,
      })
    }

    if (action === 'disconnect') {
      const { error: deleteError } = await supabaseAdmin
        .from('linkedin_connections')
        .delete()
        .eq('profile_id', profileId)

      if (deleteError) {
        return jsonResponse(500, { success: false, error: deleteError.message })
      }

      return jsonResponse(200, { success: true })
    }

    return jsonResponse(400, { success: false, error: `Unsupported action: ${action}` })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unhandled server error.'
    return jsonResponse(500, { success: false, error: message })
  }
})
