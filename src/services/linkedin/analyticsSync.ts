/**
 * Analytics Sync Service
 *
 * LinkedIn analytics syncing is executed server-side by the `linkedin-actions`
 * edge function to avoid exposing OAuth tokens in the browser.
 * Phase 22: Wrapped with retry logic for resilience.
 */

import { supabase } from '@/lib/supabase'
import { withRetry } from '@/lib/retry'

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
    // Ensure session is fresh before calling the edge function
    const { error: sessionError } = await supabase.auth.getSession()
    if (sessionError) throw new Error('Session expired. Please sign in again.')

    const { data, error } = await supabase.functions.invoke<SyncActionResponse>('linkedin-actions', {
      body: {
        action: 'sync_analytics',
      },
    })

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
