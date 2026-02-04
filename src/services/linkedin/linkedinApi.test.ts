import { beforeEach, describe, expect, it, vi } from 'vitest'
import { LinkedInApiClient, mapReactionsBreakdown } from './linkedinApi'

beforeEach(() => {
  vi.restoreAllMocks()
})

describe('mapReactionsBreakdown', () => {
  it('maps LinkedIn reaction keys to app-friendly keys', () => {
    expect(
      mapReactionsBreakdown({
        like: 3,
        PRAISE: 2,
        empathy: 1,
        APPRECIATION: 4,
        interest: 5,
        ENTERTAINMENT: 6,
      })
    ).toEqual({
      like: 3,
      celebrate: 2,
      support: 1,
      love: 4,
      insightful: 5,
      funny: 6,
    })
  })

  it('returns an empty object when no reactions are provided', () => {
    expect(mapReactionsBreakdown(undefined)).toEqual({})
  })
})

describe('LinkedInApiClient', () => {
  it('creates posts with the expected payload and auth headers', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: 'urn:li:share:123' }), {
        status: 201,
        headers: {
          'Content-Type': 'application/json',
        },
      })
    )
    vi.stubGlobal('fetch', fetchMock)

    const client = new LinkedInApiClient('access-token', 'member-id')
    const result = await client.createPost({ text: 'Hello LinkedIn!' })

    expect(result).toEqual({ id: 'urn:li:share:123' })
    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('/ugcPosts')
    expect((options.headers as Record<string, string>).Authorization).toBe('Bearer access-token')

    const body = JSON.parse(String(options.body)) as {
      author: string
      specificContent: {
        'com.linkedin.ugc.ShareContent': {
          shareCommentary: {
            text: string
          }
        }
      }
    }
    expect(body.author).toBe('urn:li:person:member-id')
    expect(body.specificContent['com.linkedin.ugc.ShareContent'].shareCommentary.text).toBe('Hello LinkedIn!')
  })

  it('returns null when analytics fetch fails', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response('rate limited', { status: 429 })
    )
    vi.stubGlobal('fetch', fetchMock)
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    const client = new LinkedInApiClient('access-token', 'member-id')
    await expect(client.getPostAnalytics('urn:li:share:123')).resolves.toBeNull()
    expect(consoleSpy).toHaveBeenCalled()
  })
})
