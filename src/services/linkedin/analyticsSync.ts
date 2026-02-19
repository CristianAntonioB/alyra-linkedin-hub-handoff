/**
 * Analytics Sync Service
 *
 * LinkedIn analytics syncing is executed server-side by the `linkedin-actions`
 * edge function to avoid exposing OAuth tokens in the browser.
 * Phase 22: Wrapped with retry logic for resilience.
 */

import { supabase } from '@/lib/supabase'
import { withRetry } from '@/lib/retry'

const EDGE_INVOKE_TIMEOUT_MS = 20000

function isJwtError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const msg = String((error as { message?: string }).message || '')
  if (/Invalid JWT|JWT expired/i.test(msg)) return true
  const ctx = (error as { context?: unknown }).context
  if (ctx && typeof (ctx as Response).status === 'number') {
    return (ctx as Response).status === 401
  }
  return false
}

async function getFreshAccessToken(): Promise<{ accessToken?: string; error?: string }> {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) {
    const { data, error } = await supabase.auth.refreshSession()
    if (error || !data.session) return { error: 'Session expired. Please sign in again.' }
    return { accessToken: data.session.access_token }
  }
  const expiresAt = (session.expires_at ?? 0) * 1000
  if (expiresAt > 0 && expiresAt - 30_000 < Date.now()) {
    const { data, error } = await supabase.auth.refreshSession()
    if (error || !data.session) return { error: 'Session expired. Please sign in again.' }
    return { accessToken: data.session.access_token }
  }
  return { accessToken: session.access_token }
}

export interface SyncResult {
  success: boolean
  postsProcessed: number
  postsUpdated: number
  errors: string[]
}

interface SyncActionResponse {
  success?: boolean
  result?: SyncResult
  error?: string
}

/**
 * Sync analytics for all posted posts owned by the current user.
 * Phase 22: Wrapped with retry (3 attempts, exponential backoff).
 */
export async function syncAllPostAnalytics(): Promise<SyncResult> {
  return withRetry(async () => {
    // Get a fresh token (proactive refresh when stale)
    const pre = await getFreshAccessToken()
    if (pre.error) throw new Error(pre.error)

    const invoke = (token?: string) => {
      const headers = token ? { Authorization: `Bearer ${token}` } : undefined
      return Promise.race([
        supabase.functions.invoke<SyncActionResponse>('linkedin-actions', {
          body: { action: 'sync_analytics' },
          headers,
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('LinkedIn request timed out. Please try again.')), EDGE_INVOKE_TIMEOUT_MS),
        ),
      ])
    }

    let { data, error } = await invoke(pre.accessToken)

    // Reactive 401 fallback: force refresh and pass the new token explicitly
    if (error && isJwtError(error)) {
      const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession()
      if (refreshError || !refreshData.session) {
        throw new Error('Session expired. Please sign in again.')
      }
      const retried = await invoke(refreshData.session.access_token)
      data = retried.data
      error = retried.error
    }

    if (error) {
      const { extractEdgeFunctionError } = await import('@/services/edgeFunctionErrors')
      const msg = await extractEdgeFunctionError(error, 'Failed to sync analytics')
      throw new Error(msg)
    }

    if (!data?.success || !data.result) {
      throw new Error(data?.error || 'Failed to sync analytics')
    }

    return data.result
  }, { maxRetries: 3, backoff: 1000 }).catch((err) => ({
    success: false,
    postsProcessed: 0,
    postsUpdated: 0,
    errors: [err instanceof Error ? err.message : 'Sync failed after retries'],
  }))
}

/**
 * Get the last sync time for a profile from sync logs.
 */
export async function getLastSyncTime(profileId: string): Promise<Date | null> {
  const { data } = await supabase
    .from('sync_logs')
    .select('completed_at')
    .eq('profile_id', profileId)
    .eq('status', 'completed')
    .order('completed_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  return data?.completed_at ? new Date(data.completed_at) : null
}
