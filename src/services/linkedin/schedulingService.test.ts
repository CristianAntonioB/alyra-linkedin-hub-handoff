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

describe('invokeLinkedInAction JWT refresh', () => {
  it('retries after refreshing session when edge function returns 401', async () => {
    const deleteResult = { success: true, linkedInDeleted: true }

    invokeMock
      .mockResolvedValueOnce({
        data: null,
        error: {
          message: 'Edge Function returned a non-2xx status code',
          context: { status: 401 },
        },
      })
      .mockResolvedValueOnce({
        data: { success: true, result: deleteResult },
        error: null,
      })

    const { deletePostFromLinkedIn } = await loadModule()
    const result = await deletePostFromLinkedIn('post-1')

    expect(result.success).toBe(true)
    expect(result.linkedInDeleted).toBe(true)
    expect(refreshSessionMock).toHaveBeenCalledOnce()
    expect(invokeMock).toHaveBeenCalledTimes(2)
  })

  it('returns session-expired error when refresh also fails', async () => {
    invokeMock.mockResolvedValue({
      data: null,
      error: {
        message: 'Edge Function returned a non-2xx status code',
        context: { status: 401 },
      },
    })
    refreshSessionMock.mockResolvedValue({
      data: { session: null },
      error: { message: 'Refresh token expired' },
    })

    const { deletePostFromLinkedIn } = await loadModule()
    const result = await deletePostFromLinkedIn('post-1')

    expect(result.success).toBe(false)
    expect(result.error).toBe('Session expired. Please sign in again.')
    expect(invokeMock).toHaveBeenCalledTimes(1)
  })
})

describe('auto-schedule toggles', () => {
  it('enables auto-scheduling without mutating status directly', async () => {
    const eqMock = vi.fn().mockResolvedValue({ error: null })
    const updateMock = vi.fn().mockReturnValue({ eq: eqMock })
    fromMock.mockReturnValue({ update: updateMock })

    const { enableAutoSchedule } = await loadModule()
    await expect(enableAutoSchedule('post-1')).resolves.toBe(true)

    expect(fromMock).toHaveBeenCalledWith('posts')
    expect(updateMock).toHaveBeenCalledWith({
      auto_schedule_enabled: true,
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
