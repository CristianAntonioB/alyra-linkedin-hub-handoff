// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Tavily Web Research Usage Hook (Phase 41)
 *
 * Fetches the org-wide monthly Tavily search count.
 * The Tavily free tier allows 1,000 searches/month per API key,
 * and the key is shared across all users.
 */

import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from './useAuth'

const TAVILY_FREE_TIER_LIMIT = 1_000

export interface TavilyUsageStatus {
  used: number
  limit: number
  usedPercent: number
}

export function useTavilyUsage(refreshIntervalMs?: number): {
  tavilyUsage: TavilyUsageStatus | null
  loading: boolean
  refetch: () => Promise<void>
} {
  const { user } = useAuth()
  const [tavilyUsage, setTavilyUsage] = useState<TavilyUsageStatus | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchUsage = useCallback(async () => {
    if (!user?.id) {
      setLoading(false)
      return
    }

    try {
      const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
        .toISOString()
        .split('T')[0]

      const { data, error } = await supabase
        .from('tavily_usage')
        .select('search_count')
        .eq('period_start', monthStart)

      if (error) throw error

      const totalUsed = (data ?? []).reduce(
        (sum, row) => sum + (row.search_count ?? 0),
        0,
      )

      setTavilyUsage({
        used: totalUsed,
        limit: TAVILY_FREE_TIER_LIMIT,
        usedPercent: Math.round((totalUsed / TAVILY_FREE_TIER_LIMIT) * 100),
      })
    } catch (err) {
      console.error('Tavily usage fetch error:', err)
    } finally {
      setLoading(false)
    }
  }, [user?.id])

  useEffect(() => {
    fetchUsage()
  }, [fetchUsage])

  useEffect(() => {
    if (!refreshIntervalMs || refreshIntervalMs <= 0) return
    const interval = setInterval(fetchUsage, refreshIntervalMs)
    return () => clearInterval(interval)
  }, [refreshIntervalMs, fetchUsage])

  return { tavilyUsage, loading, refetch: fetchUsage }
}
