/**
 * Analytics Sync Service
 *
 * Orchestrates syncing analytics data from LinkedIn to Supabase.
 */

import { supabase } from '@/lib/supabase'
import type { PostAnalytics, SyncLog } from '@/lib/types'
import { LinkedInApiClient, mapReactionsBreakdown } from './linkedinApi'

export interface SyncResult {
  success: boolean
  postsProcessed: number
  postsUpdated: number
  errors: string[]
}

/**
 * Sync analytics for all Posted posts
 */
export async function syncAllPostAnalytics(
  client: LinkedInApiClient,
  profileId: string
): Promise<SyncResult> {
  const result: SyncResult = {
    success: false,
    postsProcessed: 0,
    postsUpdated: 0,
    errors: [],
  }

  // Create sync log entry
  const { data: syncLog, error: logError } = await supabase
    .from('sync_logs')
    .insert({
      profile_id: profileId,
      sync_type: 'full',
      status: 'running',
    })
    .select()
    .single()

  if (logError) {
    result.errors.push(`Failed to create sync log: ${logError.message}`)
    return result
  }

  try {
    // Fetch all Posted posts with LinkedIn URNs
    const { data: posts, error: postsError } = await supabase
      .from('posts')
      .select('id, linkedin_post_urn')
      .eq('status', 'Posted')
      .not('linkedin_post_urn', 'is', null)

    if (postsError) {
      throw new Error(`Failed to fetch posts: ${postsError.message}`)
    }

    if (!posts || posts.length === 0) {
      result.success = true
      await updateSyncLog(syncLog.id, 'completed', 0)
      return result
    }

    result.postsProcessed = posts.length

    // Fetch analytics from LinkedIn
    const urns = posts.map(p => p.linkedin_post_urn!).filter(Boolean)
    const analyticsMap = await client.getBatchPostAnalytics(urns)

    // Update analytics in database
    for (const post of posts) {
      if (!post.linkedin_post_urn) continue

      const analytics = analyticsMap.get(post.linkedin_post_urn)
      if (!analytics) continue

      try {
        await upsertPostAnalytics(post.id, post.linkedin_post_urn, analytics)
        result.postsUpdated++
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error'
        result.errors.push(`Post ${post.id}: ${message}`)
      }
    }

    result.success = result.errors.length === 0
    await updateSyncLog(syncLog.id, result.success ? 'completed' : 'failed', result.postsUpdated)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    result.errors.push(message)
    await updateSyncLog(syncLog.id, 'failed', result.postsUpdated, message)
  }

  return result
}

/**
 * Sync analytics for a single post
 */
export async function syncSinglePostAnalytics(
  client: LinkedInApiClient,
  postId: string,
  linkedinUrn: string
): Promise<PostAnalytics | null> {
  const analytics = await client.getPostAnalytics(linkedinUrn)
  if (!analytics) return null

  return upsertPostAnalytics(postId, linkedinUrn, analytics)
}

/**
 * Upsert post analytics to database
 */
async function upsertPostAnalytics(
  postId: string,
  linkedinUrn: string,
  analytics: {
    impressionCount: number
    uniqueImpressionsCount: number
    shareCount: number
    likeCount: number
    commentCount: number
    clickCount: number
    engagement: number
    reactionsByType?: Record<string, number>
  }
): Promise<PostAnalytics> {
  const reactionsBreakdown = mapReactionsBreakdown(analytics.reactionsByType)
  const reactionsTotal =
    (reactionsBreakdown.like || 0) +
    (reactionsBreakdown.celebrate || 0) +
    (reactionsBreakdown.support || 0) +
    (reactionsBreakdown.love || 0) +
    (reactionsBreakdown.insightful || 0) +
    (reactionsBreakdown.funny || 0)

  const analyticsData = {
    post_id: postId,
    linkedin_post_urn: linkedinUrn,
    impressions: analytics.impressionCount,
    reach: analytics.uniqueImpressionsCount,
    reactions_total: reactionsTotal || analytics.likeCount,
    comments_count: analytics.commentCount,
    reposts_count: analytics.shareCount,
    clicks_total: analytics.clickCount,
    reactions_breakdown: reactionsBreakdown,
    engagement_rate: analytics.engagement,
    synced_at: new Date().toISOString(),
    sync_source: 'linkedin_api' as const,
  }

  const { data, error } = await supabase
    .from('post_analytics')
    .upsert(analyticsData, { onConflict: 'post_id' })
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to upsert analytics: ${error.message}`)
  }

  // Also create a daily snapshot
  await createDailySnapshot(postId, analyticsData)

  return data as PostAnalytics
}

/**
 * Create a daily snapshot for trend tracking
 */
async function createDailySnapshot(
  postId: string,
  analytics: {
    impressions: number
    reach: number
    reactions_total: number
    comments_count: number
    reposts_count: number
    engagement_rate: number
  }
): Promise<void> {
  const today = new Date().toISOString().split('T')[0]

  await supabase.from('analytics_history').upsert(
    {
      post_id: postId,
      snapshot_date: today,
      impressions: analytics.impressions,
      reach: analytics.reach,
      reactions_total: analytics.reactions_total,
      comments_count: analytics.comments_count,
      reposts_count: analytics.reposts_count,
      engagement_rate: analytics.engagement_rate,
    },
    { onConflict: 'post_id,snapshot_date' }
  )
}

/**
 * Update sync log status
 */
async function updateSyncLog(
  logId: string,
  status: SyncLog['status'],
  postsSynced: number,
  errorMessage?: string
): Promise<void> {
  await supabase
    .from('sync_logs')
    .update({
      status,
      posts_synced: postsSynced,
      error_message: errorMessage || null,
      completed_at: new Date().toISOString(),
    })
    .eq('id', logId)
}

/**
 * Get the last sync time for a profile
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
