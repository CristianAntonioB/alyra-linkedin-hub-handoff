// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import type {
  AnalyticsFilters,
  AggregatedAnalytics,
  PostWithAnalytics,
  PillarAnalytics,
  GrowthStageAnalytics,
  AnalyticsHistoryEntry,
  ContentPillar,
  GrowthLoopStage,
} from '@/lib/types'

interface UseAnalyticsReturn {
  aggregatedStats: AggregatedAnalytics | null
  postAnalytics: PostWithAnalytics[]
  isLoading: boolean
  error: string | null
  refetch: () => Promise<void>
}

// Simple in-memory cache for analytics queries (30-second TTL)
const CACHE_TTL_MS = 30_000
const analyticsCache = new Map<string, { data: PostWithAnalytics[]; timestamp: number }>()

function getCacheKey(filters: AnalyticsFilters): string {
  return `${filters.dateFrom ?? ''}_${filters.dateTo ?? ''}_${filters.contentPillarId ?? ''}_${filters.growthLoopStage ?? ''}_${filters.postTypeId ?? ''}`
}

/**
 * Main hook for fetching analytics data
 */
export function useAnalytics(filters: AnalyticsFilters): UseAnalyticsReturn {
  const [postAnalytics, setPostAnalytics] = useState<PostWithAnalytics[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const forceRefreshRef = useRef(false)
  const cacheKey = getCacheKey(filters)

  const fetchAnalytics = useCallback(async () => {

    // Check cache (skip if this is a manual refresh)
    if (!forceRefreshRef.current) {
      const cached = analyticsCache.get(cacheKey)
      if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
        setPostAnalytics(cached.data)
        setIsLoading(false)
        return
      }
    }
    forceRefreshRef.current = false

    setIsLoading(true)
    setError(null)

    try {
      // Build the query for posts with analytics
      let query = supabase
        .from('posts')
        .select(`
          *,
          content_pillar:content_pillars(*),
          post_type:post_types(*),
          growth_loop:growth_loop_stages(*),
          owner:profiles!posts_owner_id_fkey(*),
          analytics:post_analytics(*)
        `)
        .eq('status', 'Posted')
        .order('post_date', { ascending: false })

      // Apply filters
      if (filters.dateFrom) {
        query = query.gte('post_date', filters.dateFrom)
      }
      if (filters.dateTo) {
        query = query.lte('post_date', filters.dateTo)
      }
      if (filters.contentPillarId) {
        query = query.eq('content_pillar_id', filters.contentPillarId)
      }
      if (filters.growthLoopStage) {
        query = query.eq('growth_loop_stage', filters.growthLoopStage)
      }
      if (filters.postTypeId) {
        query = query.eq('post_type_id', filters.postTypeId)
      }

      const { data, error: fetchError } = await query

      if (fetchError) {
        throw fetchError
      }

      // Transform the data - analytics comes as an array, we need the first item
      const posts = (data || []).map(post => ({
        ...post,
        analytics: Array.isArray(post.analytics) ? post.analytics[0] : post.analytics,
      })) as PostWithAnalytics[]

      // Store in cache
      analyticsCache.set(cacheKey, { data: posts, timestamp: Date.now() })

      setPostAnalytics(posts)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch analytics'
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }, [cacheKey, filters.dateFrom, filters.dateTo, filters.contentPillarId, filters.growthLoopStage, filters.postTypeId])

  useEffect(() => {
    fetchAnalytics()
  }, [fetchAnalytics])

  // Manual refresh bypasses cache
  const manualRefetch = useCallback(async () => {
    forceRefreshRef.current = true
    await fetchAnalytics()
  }, [fetchAnalytics])

  // Calculate aggregated stats from the fetched data
  const aggregatedStats = useMemo((): AggregatedAnalytics | null => {
    if (postAnalytics.length === 0) return null

    const stats = postAnalytics.reduce(
      (acc, post) => {
        const a = post.analytics
        if (a) {
          acc.totalImpressions += a.impressions || 0
          acc.totalReach += a.reach || 0
          acc.totalReactions += a.reactions_total || 0
          acc.totalComments += a.comments_count || 0
          acc.totalReposts += a.reposts_count || 0
          acc.totalClicks += a.clicks_total || 0
          acc.postCount += 1
        }
        return acc
      },
      {
        totalImpressions: 0,
        totalReach: 0,
        totalReactions: 0,
        totalComments: 0,
        totalReposts: 0,
        totalClicks: 0,
        avgEngagementRate: 0,
        postCount: 0,
      }
    )

    // Calculate average engagement rate (LinkedIn counts clicks as engagement)
    if (stats.totalImpressions > 0) {
      const totalEngagements = stats.totalReactions + stats.totalComments + stats.totalReposts + stats.totalClicks
      stats.avgEngagementRate = totalEngagements / stats.totalImpressions
    }

    return stats
  }, [postAnalytics])

  return {
    aggregatedStats,
    postAnalytics,
    isLoading,
    error,
    refetch: manualRefetch,
  }
}

/**
 * Hook for fetching analytics aggregated by content pillar
 */
export function usePillarAnalytics(filters: AnalyticsFilters): {
  pillarStats: PillarAnalytics[]
  isLoading: boolean
  error: string | null
} {
  const { postAnalytics, isLoading, error } = useAnalytics(filters)

  const pillarStats = useMemo((): PillarAnalytics[] => {
    const pillarMap = new Map<number, PillarAnalytics>()

    for (const post of postAnalytics) {
      if (!post.content_pillar || !post.analytics) continue

      const pillarId = post.content_pillar.id
      const existing = pillarMap.get(pillarId)

      if (existing) {
        existing.impressions += post.analytics.impressions || 0
        existing.reactions += post.analytics.reactions_total || 0
        existing.comments += post.analytics.comments_count || 0
        existing.post_count += 1
      } else {
        pillarMap.set(pillarId, {
          pillar: post.content_pillar as ContentPillar,
          impressions: post.analytics.impressions || 0,
          reactions: post.analytics.reactions_total || 0,
          comments: post.analytics.comments_count || 0,
          engagement_rate: 0,
          post_count: 1,
        })
      }
    }

    // Calculate engagement rates
    const stats = Array.from(pillarMap.values())
    for (const stat of stats) {
      if (stat.impressions > 0) {
        stat.engagement_rate = (stat.reactions + stat.comments) / stat.impressions
      }
    }

    return stats.sort((a, b) => b.impressions - a.impressions)
  }, [postAnalytics])

  return { pillarStats, isLoading, error }
}

/**
 * Hook for fetching analytics aggregated by growth loop stage
 */
export function useGrowthStageAnalytics(filters: AnalyticsFilters): {
  stageStats: GrowthStageAnalytics[]
  isLoading: boolean
  error: string | null
} {
  const { postAnalytics, isLoading, error } = useAnalytics(filters)

  const stageStats = useMemo((): GrowthStageAnalytics[] => {
    const stageMap = new Map<number, GrowthStageAnalytics>()

    for (const post of postAnalytics) {
      if (!post.growth_loop || !post.analytics) continue

      const stageNum = post.growth_loop.stage_number
      const existing = stageMap.get(stageNum)

      if (existing) {
        existing.impressions += post.analytics.impressions || 0
        existing.reactions += post.analytics.reactions_total || 0
        existing.comments += post.analytics.comments_count || 0
        existing.post_count += 1
      } else {
        stageMap.set(stageNum, {
          stage: post.growth_loop as GrowthLoopStage,
          impressions: post.analytics.impressions || 0,
          reactions: post.analytics.reactions_total || 0,
          comments: post.analytics.comments_count || 0,
          engagement_rate: 0,
          post_count: 1,
        })
      }
    }

    // Calculate engagement rates
    const stats = Array.from(stageMap.values())
    for (const stat of stats) {
      if (stat.impressions > 0) {
        stat.engagement_rate = (stat.reactions + stat.comments) / stat.impressions
      }
    }

    return stats.sort((a, b) => a.stage.stage_number - b.stage.stage_number)
  }, [postAnalytics])

  return { stageStats, isLoading, error }
}

/**
 * Hook for fetching analytics history (trend data)
 */
export function useAnalyticsHistory(
  postId?: string,
  dateFrom?: string,
  dateTo?: string
): {
  history: AnalyticsHistoryEntry[]
  isLoading: boolean
  error: string | null
} {
  const [history, setHistory] = useState<AnalyticsHistoryEntry[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchHistory = async () => {
      setIsLoading(true)
      setError(null)

      try {
        let query = supabase
          .from('analytics_history')
          .select('*')
          .order('snapshot_date', { ascending: true })

        if (postId) {
          query = query.eq('post_id', postId)
        }
        if (dateFrom) {
          query = query.gte('snapshot_date', dateFrom)
        }
        if (dateTo) {
          query = query.lte('snapshot_date', dateTo)
        }

        const { data, error: fetchError } = await query

        if (fetchError) {
          throw fetchError
        }

        setHistory((data || []) as AnalyticsHistoryEntry[])
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to fetch history'
        setError(message)
      } finally {
        setIsLoading(false)
      }
    }

    fetchHistory()
  }, [postId, dateFrom, dateTo])

  return { history, isLoading, error }
}

/**
 * Hook for aggregated history data (for charts)
 */
export function useAggregatedHistory(
  dateFrom?: string,
  dateTo?: string
): {
  chartData: Array<{
    date: string
    impressions: number
    reactions: number
    comments: number
  }>
  isLoading: boolean
  error: string | null
} {
  const { history, isLoading, error } = useAnalyticsHistory(undefined, dateFrom, dateTo)

  const chartData = useMemo(() => {
    // Group by date and sum metrics
    const dateMap = new Map<string, { impressions: number; reactions: number; comments: number }>()

    for (const entry of history) {
      const existing = dateMap.get(entry.snapshot_date)
      if (existing) {
        existing.impressions += entry.impressions || 0
        existing.reactions += entry.reactions_total || 0
        existing.comments += entry.comments_count || 0
      } else {
        dateMap.set(entry.snapshot_date, {
          impressions: entry.impressions || 0,
          reactions: entry.reactions_total || 0,
          comments: entry.comments_count || 0,
        })
      }
    }

    return Array.from(dateMap.entries())
      .map(([date, stats]) => ({ date, ...stats }))
      .sort((a, b) => a.date.localeCompare(b.date))
  }, [history])

  return { chartData, isLoading, error }
}
