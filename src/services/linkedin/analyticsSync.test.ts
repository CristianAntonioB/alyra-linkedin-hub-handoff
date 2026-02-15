import { beforeEach, describe, expect, it, vi } from 'vitest'

const { invokeMock, fromMock, getSessionMock } = vi.hoisted(() => ({
  invokeMock: vi.fn(),
  fromMock: vi.fn(),
  getSessionMock: vi.fn().mockResolvedValue({ data: { session: { access_token: 'tok' } }, error: null }),
}))

vi.mock('@/lib/supabase', () => ({
  supabase: {
    functions: {
      invoke: invokeMock,
    },
    from: fromMock,
    auth: {
      getSession: getSessionMock,
    },
  },
}))

async function loadModule() {
  return import('./analyticsSync')
}

beforeEach(() => {
  invokeMock.mockReset()
  fromMock.mockReset()
  getSessionMock.mockReset().mockResolvedValue({ data: { session: { access_token: 'tok' } }, error: null })
})

describe('syncAllPostAnalytics', () => {
  it('returns the sync result from edge functions', async () => {
    const result = {
      success: true,
      postsProcessed: 8,
      postsUpdated: 7,
      errors: [],
    }
    invokeMock.mockResolvedValue({
      data: {
        success: true,
        result,
      },
      error: null,
    })

    const { syncAllPostAnalytics } = await loadModule()
    await expect(syncAllPostAnalytics()).resolves.toEqual(result)
  })

  it('normalizes invoke errors into a failed sync result', async () => {
    invokeMock.mockResolvedValue({
      data: null,
      error: { message: 'service unavailable' },
    })

    const { syncAllPostAnalytics } = await loadModule()
    await expect(syncAllPostAnalytics()).resolves.toEqual({
      success: false,
      postsProcessed: 0,
      postsUpdated: 0,
      errors: ['service unavailable'],
    })
  })
})

describe('getLastSyncTime', () => {
  it('returns the latest completed sync date when available', async () => {
    const maybeSingleMock = vi.fn().mockResolvedValue({
      data: { completed_at: '2026-02-04T12:34:56.000Z' },
    })
    const limitMock = vi.fn().mockReturnValue({ maybeSingle: maybeSingleMock })
    const orderMock = vi.fn().mockReturnValue({ limit: limitMock })
    const eqStatusMock = vi.fn().mockReturnValue({ order: orderMock })
    const eqProfileMock = vi.fn().mockReturnValue({ eq: eqStatusMock })
    const selectMock = vi.fn().mockReturnValue({ eq: eqProfileMock })
    fromMock.mockReturnValue({ select: selectMock })

    const { getLastSyncTime } = await loadModule()
    const result = await getLastSyncTime('profile-1')

    expect(result).toEqual(new Date('2026-02-04T12:34:56.000Z'))
    expect(fromMock).toHaveBeenCalledWith('sync_logs')
    expect(selectMock).toHaveBeenCalledWith('completed_at')
    expect(eqProfileMock).toHaveBeenCalledWith('profile_id', 'profile-1')
    expect(eqStatusMock).toHaveBeenCalledWith('status', 'completed')
  })

  it('returns null when there is no completed sync', async () => {
    const maybeSingleMock = vi.fn().mockResolvedValue({
      data: null,
    })
    const limitMock = vi.fn().mockReturnValue({ maybeSingle: maybeSingleMock })
    const orderMock = vi.fn().mockReturnValue({ limit: limitMock })
    const eqStatusMock = vi.fn().mockReturnValue({ order: orderMock })
    const eqProfileMock = vi.fn().mockReturnValue({ eq: eqStatusMock })
    const selectMock = vi.fn().mockReturnValue({ eq: eqProfileMock })
    fromMock.mockReturnValue({ select: selectMock })

    const { getLastSyncTime } = await loadModule()
    await expect(getLastSyncTime('profile-1')).resolves.toBeNull()
  })
})
