/**
 * LinkedIn OAuth 2.0 Authentication Helpers
 *
 * Handles the OAuth flow for connecting LinkedIn accounts.
 * Token exchange and refresh are handled server-side via Supabase Edge Functions.
 */

import { supabase } from '@/lib/supabase'
import type { LinkedInConnectionSafe } from '@/lib/types'

const LINKEDIN_AUTH_URL = 'https://www.linkedin.com/oauth/v2/authorization'
const LINKEDIN_MAINTENANCE_MODE = import.meta.env.VITE_LINKEDIN_MAINTENANCE_MODE === 'true'

// Required scopes for reading and writing posts
const REQUIRED_SCOPES = [
  'r_member_social',  // Read member posts and social data
  'w_member_social',  // Write/create posts on behalf of member (Phase 5)
  'openid',           // OpenID Connect
  'profile',          // Basic profile info
]

interface LinkedInAuthResponse {
  success?: boolean
  connection?: LinkedInConnectionSafe
  error?: string
}

/**
 * Generate the LinkedIn OAuth authorization URL.
 * Accepts optional overrides for clientId/redirectUri (from DB config).
 * Falls back to env vars if not provided.
 */
export function getAuthorizationUrl(
  state: string,
  overrides?: { clientId?: string; redirectUri?: string }
): string {
  if (LINKEDIN_MAINTENANCE_MODE) {
    throw new Error('LinkedIn integration is temporarily in maintenance mode.')
  }

  const clientId = overrides?.clientId || import.meta.env.VITE_LINKEDIN_CLIENT_ID
  const redirectUri = overrides?.redirectUri || import.meta.env.VITE_LINKEDIN_REDIRECT_URI

  if (!clientId || !redirectUri) {
    throw new Error('LinkedIn OAuth configuration missing. Configure credentials in Settings or set VITE_LINKEDIN_CLIENT_ID and VITE_LINKEDIN_REDIRECT_URI.')
  }

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: redirectUri,
    state,
    scope: REQUIRED_SCOPES.join(' '),
  })

  return `${LINKEDIN_AUTH_URL}?${params.toString()}`
}

/**
 * Exchange authorization code for tokens server-side.
 */
export async function exchangeCodeForTokens(code: string): Promise<LinkedInConnectionSafe> {
  const { data, error } = await supabase.functions.invoke<LinkedInAuthResponse>('linkedin-auth', {
    body: {
      action: 'exchange_code',
      code,
    },
  })

  if (error) {
    throw new Error(`Failed to exchange authorization code: ${error.message}`)
  }
  if (!data?.success || !data.connection) {
    throw new Error(data?.error || 'LinkedIn authorization failed.')
  }

  return data.connection
}

/**
 * Refresh an expired access token server-side.
 */
export async function refreshAccessToken(): Promise<LinkedInConnectionSafe> {
  const { data, error } = await supabase.functions.invoke<LinkedInAuthResponse>('linkedin-auth', {
    body: {
      action: 'refresh_token',
    },
  })

  if (error) {
    throw new Error(`Failed to refresh token: ${error.message}`)
  }
  if (!data?.success || !data.connection) {
    throw new Error(data?.error || 'LinkedIn token refresh failed.')
  }

  return data.connection
}

/**
 * Disconnect LinkedIn account server-side.
 */
export async function disconnectLinkedInConnection(connectionId?: string): Promise<void> {
  const { data, error } = await supabase.functions.invoke<LinkedInAuthResponse>('linkedin-auth', {
    body: {
      action: 'disconnect',
      connectionId,
    },
  })

  if (error) {
    throw new Error(`Failed to disconnect LinkedIn account: ${error.message}`)
  }
  if (!data?.success) {
    throw new Error(data?.error || 'Failed to disconnect LinkedIn account.')
  }
}

/**
 * Get the team LinkedIn connection (shared across all users).
 */
export async function getTeamLinkedInConnection(): Promise<LinkedInConnectionSafe | null> {
  const { data, error } = await supabase.functions.invoke<LinkedInAuthResponse>('linkedin-auth', {
    body: {
      action: 'get_team_connection',
    },
  })

  if (error) {
    throw new Error(`Failed to fetch team connection: ${error.message}`)
  }

  return data?.connection ?? null
}

/**
 * Exchange authorization code for tokens (for team connection).
 */
export async function exchangeCodeForTeamTokens(code: string): Promise<LinkedInConnectionSafe> {
  const { data, error } = await supabase.functions.invoke<LinkedInAuthResponse>('linkedin-auth', {
    body: {
      action: 'exchange_code',
      code,
      isTeamConnection: true,
    },
  })

  if (error) {
    throw new Error(`Failed to exchange authorization code: ${error.message}`)
  }
  if (!data?.success || !data.connection) {
    throw new Error(data?.error || 'LinkedIn authorization failed.')
  }

  return data.connection
}

/**
 * Generate a random state string for CSRF protection
 */
export function generateState(): string {
  const array = new Uint8Array(32)
  crypto.getRandomValues(array)
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('')
}

/**
 * Calculate token expiration date
 */
export function calculateExpiresAt(expiresIn: number): Date {
  return new Date(Date.now() + expiresIn * 1000)
}

/**
 * Check if a token is expired (with 5 minute buffer)
 */
export function isTokenExpired(expiresAt: Date | string): boolean {
  const expiry = typeof expiresAt === 'string' ? new Date(expiresAt) : expiresAt
  const buffer = 5 * 60 * 1000 // 5 minutes
  return Date.now() > expiry.getTime() - buffer
}

/**
 * Check whether the required LinkedIn OAuth env vars are configured.
 * Returns false when the app is running without credentials (e.g. during development/demo).
 * Pass `dbConfigured` to also consider DB-stored credentials.
 */
export function isOAuthConfigured(dbConfigured?: boolean): boolean {
  if (LINKEDIN_MAINTENANCE_MODE) return false
  if (dbConfigured) return true
  return !!(import.meta.env.VITE_LINKEDIN_CLIENT_ID && import.meta.env.VITE_LINKEDIN_REDIRECT_URI)
}

export function isLinkedInMaintenanceMode(): boolean {
  return LINKEDIN_MAINTENANCE_MODE
}

/**
 * Phase 22: Lightweight token health check.
 * Calls the edge function to validate the current token is still valid.
 * Returns true if token is healthy, false if invalid/expired.
 */
export async function checkTokenHealth(): Promise<boolean> {
  try {
    const { data, error } = await supabase.functions.invoke<{
      success?: boolean
      healthy?: boolean
      error?: string
    }>('linkedin-auth', {
      body: { action: 'check_token_health' },
    })

    if (error || !data?.success) return false
    return data.healthy ?? false
  } catch {
    return false
  }
}
