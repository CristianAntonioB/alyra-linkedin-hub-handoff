/**
 * LinkedIn OAuth 2.0 Authentication Helpers
 *
 * Handles the OAuth flow for connecting LinkedIn accounts.
 * Requires VITE_LINKEDIN_CLIENT_ID and VITE_LINKEDIN_REDIRECT_URI env vars.
 */

const LINKEDIN_AUTH_URL = 'https://www.linkedin.com/oauth/v2/authorization'
const LINKEDIN_TOKEN_URL = 'https://www.linkedin.com/oauth/v2/accessToken'

// Required scopes for reading post analytics
const REQUIRED_SCOPES = [
  'r_member_social',  // Read member posts and social data
  'openid',           // OpenID Connect
  'profile',          // Basic profile info
]

export interface TokenResponse {
  access_token: string
  expires_in: number // seconds until expiration
  refresh_token?: string
  scope: string
}

export interface LinkedInProfile {
  sub: string // LinkedIn member ID
  name: string
  email?: string
  picture?: string
}

/**
 * Generate the LinkedIn OAuth authorization URL
 */
export function getAuthorizationUrl(state: string): string {
  const clientId = import.meta.env.VITE_LINKEDIN_CLIENT_ID
  const redirectUri = import.meta.env.VITE_LINKEDIN_REDIRECT_URI

  if (!clientId || !redirectUri) {
    throw new Error('LinkedIn OAuth configuration missing. Set VITE_LINKEDIN_CLIENT_ID and VITE_LINKEDIN_REDIRECT_URI.')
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
 * Exchange authorization code for access tokens
 * Note: This should ideally be done server-side to protect client_secret
 */
export async function exchangeCodeForTokens(code: string): Promise<TokenResponse> {
  const clientId = import.meta.env.VITE_LINKEDIN_CLIENT_ID
  const clientSecret = import.meta.env.VITE_LINKEDIN_CLIENT_SECRET
  const redirectUri = import.meta.env.VITE_LINKEDIN_REDIRECT_URI

  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error('LinkedIn OAuth configuration missing.')
  }

  const params = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri,
  })

  const response = await fetch(LINKEDIN_TOKEN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to exchange code for tokens: ${error}`)
  }

  return response.json()
}

/**
 * Refresh an expired access token
 */
export async function refreshAccessToken(refreshToken: string): Promise<TokenResponse> {
  const clientId = import.meta.env.VITE_LINKEDIN_CLIENT_ID
  const clientSecret = import.meta.env.VITE_LINKEDIN_CLIENT_SECRET

  if (!clientId || !clientSecret) {
    throw new Error('LinkedIn OAuth configuration missing.')
  }

  const params = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
    client_id: clientId,
    client_secret: clientSecret,
  })

  const response = await fetch(LINKEDIN_TOKEN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to refresh token: ${error}`)
  }

  return response.json()
}

/**
 * Get the LinkedIn member profile using OpenID Connect
 */
export async function getMemberProfile(accessToken: string): Promise<LinkedInProfile> {
  const response = await fetch('https://api.linkedin.com/v2/userinfo', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to get member profile: ${error}`)
  }

  return response.json()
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
 */
export function isOAuthConfigured(): boolean {
  return !!(import.meta.env.VITE_LINKEDIN_CLIENT_ID && import.meta.env.VITE_LINKEDIN_REDIRECT_URI)
}
