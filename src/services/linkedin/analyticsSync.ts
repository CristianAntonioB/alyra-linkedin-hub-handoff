/**
 * Analytics Sync Service
 *
 * LinkedIn analytics syncing is executed server-side by the `linkedin-actions`
 * edge function to avoid exposing OAuth tokens in the browser.
 */

import { supabase } from '@/lib/supabase'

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
 */
export async function syncAllPostAnalytics(): Promise<SyncResult> {
  const { data, error } = await supabase.functions.invoke<SyncActionResponse>('linkedin-actions', {
    body: {
      action: 'sync_analytics',
    },
  })

  if (error) {
    return {
      success: false,
      postsProcessed: 0,
      postsUpdated: 0,
      errors: [error.message],
    }
  }

  if (!data?.success || !data.result) {
    return {
      success: false,
      postsProcessed: 0,
      postsUpdated: 0,
      errors: [data?.error || 'Failed to sync analytics'],
    }
  }

  return data.result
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
    .single()

  return data?.completed_at ? new Date(data.completed_at) : null
}
