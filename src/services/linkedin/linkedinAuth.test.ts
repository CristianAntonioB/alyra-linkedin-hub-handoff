import { beforeEach, describe, expect, it, vi } from 'vitest'

const { invokeMock } = vi.hoisted(() => ({
  invokeMock: vi.fn(),
}))

vi.mock('@/lib/supabase', () => ({
  supabase: {
    functions: {
      invoke: invokeMock,
    },
  },
}))

const sampleConnection = {
  id: 'connection-1',
  profile_id: 'profile-1',
  linkedin_member_id: 'member-1',
  token_expires_at: '2026-02-05T00:00:00.000Z',
  scopes: ['r_member_social'],
  is_active: true,
  created_at: '2026-02-04T00:00:00.000Z',
  updated_at: '2026-02-04T00:00:00.000Z',
}

async function loadModule() {
  return import('./linkedinAuth')
}

beforeEach(() => {
  invokeMock.mockReset()
  vi.resetModules()
  vi.unstubAllEnvs()
})

describe('getAuthorizationUrl', () => {
  it('builds a LinkedIn OAuth URL with required query params', async () => {
    vi.stubEnv('VITE_LINKEDIN_CLIENT_ID', 'client-id')
    vi.stubEnv('VITE_LINKEDIN_REDIRECT_URI', 'https://app.example.com/auth/linkedin/callback')

    const { getAuthorizationUrl } = await loadModule()
    const url = new URL(getAuthorizationUrl('csrf-state'))

    expect(url.origin + url.pathname).toBe('https://www.linkedin.com/oauth/v2/authorization')
    expect(url.searchParams.get('response_type')).toBe('code')
    expect(url.searchParams.get('client_id')).toBe('client-id')
    expect(url.searchParams.get('redirect_uri')).toBe('https://app.example.com/auth/linkedin/callback')
    expect(url.searchParams.get('state')).toBe('csrf-state')
    expect(url.searchParams.get('scope')).toContain('r_member_social')
    expect(url.searchParams.get('scope')).toContain('w_member_social')
  })

  it('throws when OAuth client env vars are missing', async () => {
    const { getAuthorizationUrl } = await loadModule()
    expect(() => getAuthorizationUrl('state')).toThrow(/configuration missing/i)
  })

  it('throws when maintenance mode is enabled', async () => {
    vi.stubEnv('VITE_LINKEDIN_MAINTENANCE_MODE', 'true')
    vi.stubEnv('VITE_LINKEDIN_CLIENT_ID', 'client-id')
    vi.stubEnv('VITE_LINKEDIN_REDIRECT_URI', 'https://app.example.com/auth/linkedin/callback')

    const { getAuthorizationUrl } = await loadModule()
    expect(() => getAuthorizationUrl('state')).toThrow(/maintenance mode/i)
  })
})

describe('edge-function auth actions', () => {
  it('exchanges OAuth code and returns a safe connection payload', async () => {
    invokeMock.mockResolvedValue({
      data: {
        success: true,
        connection: sampleConnection,
      },
      error: null,
    })

    const { exchangeCodeForTokens } = await loadModule()
    const response = await exchangeCodeForTokens('oauth-code')

    expect(response).toEqual(sampleConnection)
    expect(invokeMock).toHaveBeenCalledWith('linkedin-auth', {
      body: {
        action: 'exchange_code',
        code: 'oauth-code',
      },
    })
  })

  it('throws with the edge-function error when token exchange fails', async () => {
    invokeMock.mockResolvedValue({
      data: null,
      error: { message: 'bad request' },
    })

    const { exchangeCodeForTokens } = await loadModule()
    await expect(exchangeCodeForTokens('oauth-code')).rejects.toThrow(
      'Failed to exchange authorization code: bad request'
    )
  })

  it('refreshes an access token via the auth edge function', async () => {
    invokeMock.mockResolvedValue({
      data: {
        success: true,
        connection: sampleConnection,
      },
      error: null,
    })

    const { refreshAccessToken } = await loadModule()
    const response = await refreshAccessToken()

    expect(response).toEqual(sampleConnection)
    expect(invokeMock).toHaveBeenCalledWith('linkedin-auth', {
      body: {
        action: 'refresh_token',
      },
    })
  })
})

describe('token helpers', () => {
  it('treats tokens expiring within 5 minutes as expired', async () => {
    const now = Date.now()
    vi.useFakeTimers()
    vi.setSystemTime(now)

    const { isTokenExpired } = await loadModule()
    expect(isTokenExpired(new Date(now + 4 * 60 * 1000))).toBe(true)
    expect(isTokenExpired(new Date(now + 10 * 60 * 1000))).toBe(false)

    vi.useRealTimers()
  })

  it('generates a 64-char hex state token for CSRF protection', async () => {
    const { generateState } = await loadModule()
    const state = generateState()

    expect(state).toMatch(/^[a-f0-9]{64}$/)
  })
})
