// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * LinkedIn OAuth 2.0 Authentication Helpers
 *
 * Handles the OAuth flow for connecting LinkedIn accounts.
 * Token exchange and refresh are handled server-side via Supabase Edge Functions.
 */

import { supabase } from '@/lib/supabase'
import { extractEdgeFunctionError } from '@/services/edgeFunctionErrors'
import type { LinkedInConnectionSafe } from '@/lib/types'

const LINKEDIN_AUTH_URL = 'https://www.linkedin.com/oauth/v2/authorization'

function isMaintenanceModeEnabled(): boolean {
  return import.meta.env.VITE_LINKEDIN_MAINTENANCE_MODE === 'true'
}

// Required scopes for posting and authentication.
// NOTE: r_member_social is intentionally omitted — it requires the restricted
// Community Management API product which most LinkedIn apps don't have approved.
// The socialMetadata endpoint used for analytics sync works with w_member_social.
const REQUIRED_SCOPES = [
  'w_member_social',  // Write/create posts on behalf of member
  'openid',           // OpenID Connect
  'profile',          // Basic profile info
]

interface LinkedInAuthResponse {
  success?: boolean
  connection?: LinkedInConnectionSafe
  error?: string
}

export interface TokenHealthResult {
  healthy: boolean
  reason: 'ok' | 'invalid_token' | 'expired' | 'network_error' | 'missing_connection' | 'unknown'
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
  if (isMaintenanceModeEnabled()) {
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
    const msg = await extractEdgeFunctionError(error, 'LinkedIn authorization failed. Please try again.')
    throw new Error(msg)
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
    const msg = await extractEdgeFunctionError(error, 'LinkedIn token refresh failed. Please try again.')
    throw new Error(msg)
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
    const msg = await extractEdgeFunctionError(error, 'Failed to disconnect LinkedIn account.')
    throw new Error(msg)
  }
  if (!data?.success) {
    throw new Error(data?.error || 'Failed to disconnect LinkedIn account.')
  }
}

/**
 * Get the team LinkedIn connection (shared across all users).
 */
export async function getTeamLinkedInConnection(): Promise<LinkedInConnectionSafe | null> {
  const { data, error } = await Promise.race([
    supabase.functions.invoke<LinkedInAuthResponse>('linkedin-auth', {
      body: { action: 'get_team_connection' },
    }),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Team connection check timed out.')), 10_000)
    ),
  ])

  if (error) {
    const msg = await extractEdgeFunctionError(error, 'Failed to fetch team connection.')
    throw new Error(msg)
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
    const msg = await extractEdgeFunctionError(error, 'LinkedIn authorization failed. Please try again.')
    throw new Error(msg)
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
  if (isMaintenanceModeEnabled()) return false
  if (dbConfigured) return true
  return !!(import.meta.env.VITE_LINKEDIN_CLIENT_ID && import.meta.env.VITE_LINKEDIN_REDIRECT_URI)
}

export function isLinkedInMaintenanceMode(): boolean {
  return isMaintenanceModeEnabled()
}

/**
 * Phase 22: Lightweight token health check.
 * Calls the edge function to validate the current token is still valid.
 * Returns structured health details so callers can treat transient errors safely.
 */
export async function checkTokenHealth(): Promise<TokenHealthResult> {
  try {
    const { data, error } = await supabase.functions.invoke<{
      success?: boolean
      healthy?: boolean
      reason?: TokenHealthResult['reason']
      error?: string
    }>('linkedin-auth', {
      body: { action: 'check_token_health' },
    })

    if (error || !data?.success) {
      return { healthy: false, reason: 'network_error' }
    }

    const reason = data.reason || (data.healthy ? 'ok' : 'unknown')
    return {
      healthy: data.healthy ?? false,
      reason,
    }
  } catch {
    return { healthy: false, reason: 'network_error' }
  }
}
