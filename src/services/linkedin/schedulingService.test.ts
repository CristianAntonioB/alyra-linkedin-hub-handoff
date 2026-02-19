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

describe('ensureFreshSession + invokeLinkedInAction', () => {
  it('passes current session token explicitly in headers', async () => {
    const deleteResult = { success: true, linkedInDeleted: true }
    invokeMock.mockResolvedValue({
      data: { success: true, result: deleteResult },
      error: null,
    })

    const { deletePostFromLinkedIn } = await loadModule()
    await deletePostFromLinkedIn('post-1')

    expect(invokeMock.mock.calls[0][1]).toMatchObject({
      headers: { Authorization: 'Bearer tok' },
    })
  })

  it('proactively refreshes when cached session is expired and passes new token', async () => {
    const pastExpiry = Math.floor(Date.now() / 1000) - 60 // 60 s ago
    getSessionMock.mockResolvedValue({
      data: { session: { access_token: 'old', expires_at: pastExpiry } },
      error: null,
    })

    const deleteResult = { success: true, linkedInDeleted: true }
    invokeMock.mockResolvedValue({
      data: { success: true, result: deleteResult },
      error: null,
    })

    const { deletePostFromLinkedIn } = await loadModule()
    const result = await deletePostFromLinkedIn('post-1')

    expect(result.success).toBe(true)
    expect(refreshSessionMock).toHaveBeenCalledOnce()
    expect(invokeMock).toHaveBeenCalledTimes(1)
    // Must use the refreshed token, not the stale one
    expect(invokeMock.mock.calls[0][1]).toMatchObject({
      headers: { Authorization: 'Bearer tok2' },
    })
  })

  it('returns error when no session and refresh fails', async () => {
    getSessionMock.mockResolvedValue({ data: { session: null }, error: null })
    refreshSessionMock.mockResolvedValue({
      data: { session: null },
      error: { message: 'No session' },
    })

    const { deletePostFromLinkedIn } = await loadModule()
    const result = await deletePostFromLinkedIn('post-1')

    expect(result.success).toBe(false)
    expect(result.error).toBe('Session expired. Please sign in again.')
    expect(invokeMock).not.toHaveBeenCalled()
  })

  it('returns error when refresh succeeds but returns null session', async () => {
    getSessionMock.mockResolvedValue({ data: { session: null }, error: null })
    refreshSessionMock.mockResolvedValue({
      data: { session: null },
      error: null,
    })

    const { deletePostFromLinkedIn } = await loadModule()
    const result = await deletePostFromLinkedIn('post-1')

    expect(result.success).toBe(false)
    expect(result.error).toBe('Session expired. Please sign in again.')
    expect(invokeMock).not.toHaveBeenCalled()
  })

  it('retries with explicit refreshed token when edge function returns 401', async () => {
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

    // The retry must pass the refreshed token explicitly in headers
    const retryCall = invokeMock.mock.calls[1]
    expect(retryCall[1]).toMatchObject({
      headers: { Authorization: 'Bearer tok2' },
    })
  })

  it('returns session-expired error when reactive refresh also fails', async () => {
    invokeMock.mockResolvedValue({
      data: null,
      error: {
        message: 'Edge Function returned a non-2xx status code',
        context: { status: 401 },
      },
    })
    refreshSessionMock
      // First call: proactive check passes (session is valid)
      // Second call: reactive refresh after 401 fails
      .mockResolvedValueOnce({ data: { session: { access_token: 'tok2' } }, error: null })
      .mockResolvedValueOnce({ data: { session: null }, error: { message: 'Refresh token expired' } })

    // Return an expired session so proactive refresh triggers first
    getSessionMock.mockResolvedValue({
      data: { session: { access_token: 'old', expires_at: Math.floor(Date.now() / 1000) - 60 } },
      error: null,
    })

    const { deletePostFromLinkedIn } = await loadModule()
    const result = await deletePostFromLinkedIn('post-1')

    expect(result.success).toBe(false)
    expect(result.error).toBe('Session expired. Please sign in again.')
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
