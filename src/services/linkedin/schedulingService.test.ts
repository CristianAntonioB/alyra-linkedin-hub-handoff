import { beforeEach, describe, expect, it, vi } from 'vitest'

const { invokeMock, fromMock, getSessionMock, refreshSessionMock } = vi.hoisted(() => ({
  invokeMock: vi.fn(),
  fromMock: vi.fn(),
  getSessionMock: vi.fn().mockResolvedValue({ data: { session: { access_token: 'tok' } }, error: null }),
  refreshSessionMock: vi.fn().mockResolvedValue({ data: { session: { access_token: 'tok2' } }, error: null }),
}))

vi.mock('@/lib/supabase', () => ({
  supabase: {
    functions: {
      invoke: invokeMock,
    },
    from: fromMock,
    auth: {
      getSession: getSessionMock,
      refreshSession: refreshSessionMock,
    },
  },
}))

async function loadModule() {
  return import('./schedulingService')
}

beforeEach(() => {
  invokeMock.mockReset()
  fromMock.mockReset()
  getSessionMock.mockReset().mockResolvedValue({ data: { session: { access_token: 'tok' } }, error: null })
  refreshSessionMock.mockReset().mockResolvedValue({ data: { session: { access_token: 'tok2' } }, error: null })
})

describe('processScheduledPosts', () => {
  it('returns success payload when edge function succeeds', async () => {
    const result = {
      processed: 2,
      succeeded: 2,
      failed: 0,
      results: [
        { postId: 'post-1', success: true, linkedInUrn: 'urn:li:share:1' },
        { postId: 'post-2', success: true, linkedInUrn: 'urn:li:share:2' },
      ],
    }
    invokeMock.mockResolvedValue({
      data: { success: true, result },
      error: null,
    })

    const { processScheduledPosts } = await loadModule()
    await expect(processScheduledPosts()).resolves.toEqual(result)
  })

  it('normalizes edge-function errors into a failed result', async () => {
    invokeMock.mockResolvedValue({
      data: null,
      error: { message: 'network timeout' },
    })

    const { processScheduledPosts } = await loadModule()
    await expect(processScheduledPosts()).resolves.toEqual({
      processed: 0,
      succeeded: 0,
      failed: 1,
      results: [
        {
          postId: 'unknown',
          success: false,
          error: 'network timeout',
        },
      ],
    })
  })
})

describe('publishPostNow', () => {
  it('returns the specific post result from edge function', async () => {
    const postResult = {
      postId: 'post-1',
      success: true,
      linkedInUrn: 'urn:li:share:1',
    }
    invokeMock.mockResolvedValue({
      data: {
        success: true,
        result: postResult,
      },
      error: null,
    })

    const { publishPostNow } = await loadModule()
    await expect(publishPostNow('post-1')).resolves.toEqual(postResult)
  })

  it('returns a failed result when edge function reports an error', async () => {
    invokeMock.mockResolvedValue({
      data: {
        success: false,
        error: 'Post not found',
      },
      error: null,
    })

    const { publishPostNow } = await loadModule()
    await expect(publishPostNow('post-1')).resolves.toEqual({
      postId: 'post-1',
      success: false,
      error: 'Post not found',
    })
  })
})

describe('auto-schedule toggles', () => {
  it('enables auto-scheduling and marks the post Scheduled', async () => {
    const eqMock = vi.fn().mockResolvedValue({ error: null })
    const updateMock = vi.fn().mockReturnValue({ eq: eqMock })
    fromMock.mockReturnValue({ update: updateMock })

    const { enableAutoSchedule } = await loadModule()
    await expect(enableAutoSchedule('post-1')).resolves.toBe(true)

    expect(fromMock).toHaveBeenCalledWith('posts')
    expect(updateMock).toHaveBeenCalledWith({
      auto_schedule_enabled: true,
      status: 'Scheduled',
    })
    expect(eqMock).toHaveBeenCalledWith('id', 'post-1')
  })

  it('returns false when disabling auto-schedule fails', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const eqMock = vi.fn().mockResolvedValue({ error: { message: 'write failed' } })
    const updateMock = vi.fn().mockReturnValue({ eq: eqMock })
    fromMock.mockReturnValue({ update: updateMock })

    const { disableAutoSchedule } = await loadModule()
    await expect(disableAutoSchedule('post-1')).resolves.toBe(false)

    expect(consoleSpy).toHaveBeenCalled()
    consoleSpy.mockRestore()
  })
})
