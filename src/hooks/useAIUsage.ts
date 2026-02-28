// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * AI Usage Metrics Hook (Phase 8 + Phase 22 Quota + Phase 40 Live Tracker)
 *
 * Tracks AI generation usage, costs, and provides aggregated statistics.
 * Phase 22: Adds quota enforcement — checkQuota() reads monthly limit from config.
 * Phase 40: Adds auto-refresh interval, lastUpdatedAt, cost budget, per-action cost.
 */

import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from './useAuth'
import type { AIUsageMetric } from '@/lib/types'

// Re-export AIUsageMetric as AIUsageRecord for backwards compatibility
export type AIUsageRecord = AIUsageMetric

export interface AIUsageSummary {
  totalGenerations: number
  totalInputTokens: number
  totalOutputTokens: number
  totalCostCents: number
  byAction: Record<string, { count: number; tokens: number; costCents: number }>
}

export interface AIQuotaStatus {
  withinQuota: boolean
  usedPercent: number
  remaining: number
  used: number
  limit: number
  costBudgetCents: number | null
  isCustomQuota?: boolean
  isCustomBudget?: boolean
}

export interface UseAIUsageReturn {
  usage: AIUsageRecord[]
  summary: AIUsageSummary | null
  quota: AIQuotaStatus | null
  loading: boolean
  error: string | null
  lastUpdatedAt: Date | null
  refetch: () => Promise<void>
  checkQuota: () => Promise<AIQuotaStatus | null>
}

const defaultSummary: AIUsageSummary = {
  totalGenerations: 0,
  totalInputTokens: 0,
  totalOutputTokens: 0,
  totalCostCents: 0,
  byAction: {},
}

export function useAIUsage(
  startDate?: Date,
  endDate?: Date,
  refreshIntervalMs?: number,
  profileFilter?: string | null // undefined = current user, null = all users (org-wide), string = specific user UUID
): UseAIUsageReturn {
  const { user, canViewAIMetrics } = useAuth()
  const [usage, setUsage] = useState<AIUsageRecord[]>([])
  const [summary, setSummary] = useState<AIUsageSummary | null>(null)
  const [quota, setQuota] = useState<AIQuotaStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null)

  /**
   * Check the current month's usage against the configured quota.
   * Returns { withinQuota, usedPercent, remaining, used, limit, costBudgetCents }.
   */
  const checkQuota = useCallback(async (): Promise<AIQuotaStatus | null> => {
    if (!user?.id) return null

    // Skip quota for org-wide view (quota is per-user)
    if (profileFilter === null) {
      setQuota(null)
      return null
    }

    try {
      const targetId = profileFilter ?? user.id

      // Use get_user_effective_quota RPC for per-user overrides + org fallback
      const { data: effectiveQuota } = await supabase
        .rpc('get_user_effective_quota', { p_profile_id: targetId })

      const eqRow = Array.isArray(effectiveQuota) ? effectiveQuota[0] : effectiveQuota
      const limit = eqRow?.monthly_ai_quota ?? 100
      const costBudgetCents = eqRow?.monthly_cost_budget_cents ?? null
      const isCustomQuota = eqRow?.is_custom_quota ?? false
      const isCustomBudget = eqRow?.is_custom_budget ?? false

      const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
        .toISOString()
        .split('T')[0]
      const { data: quotaUsage, error: countErr } = await supabase
        .from('ai_quota_usage')
        .select('usage_count')
        .eq('profile_id', targetId)
        .eq('period_start', monthStart)
        .maybeSingle()

      if (countErr) throw new Error(countErr.message)

      const used = quotaUsage?.usage_count ?? 0
      const remaining = Math.max(0, limit - used)
      const usedPercent = limit > 0 ? Math.round((used / limit) * 100) : 0
      const withinQuota = used < limit

      const status: AIQuotaStatus = {
        withinQuota, usedPercent, remaining, used, limit,
        costBudgetCents, isCustomQuota, isCustomBudget,
      }
      setQuota(status)
      return status
    } catch (err) {
      console.error('Quota check failed:', err)
      return null
    }
  }, [user?.id, profileFilter])

  const fetchUsage = useCallback(async () => {
    if (!user?.id || !canViewAIMetrics) {
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      // Default to current month if no dates provided
      const start = startDate || new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      const end = endDate || new Date()

      // Fetch usage records — conditionally filter by profile
      let query = supabase
        .from('ai_usage_metrics')
        .select('*')
        .gte('created_at', start.toISOString())
        .lte('created_at', end.toISOString())
        .order('created_at', { ascending: false })
        .limit(1000)

      if (profileFilter === undefined) {
        // Default: current user only
        query = query.eq('profile_id', user.id)
      } else if (profileFilter !== null) {
        // Specific user UUID
        query = query.eq('profile_id', profileFilter)
      }
      // profileFilter === null → no filter, org-wide (RLS enforces access)

      const response = await query

      if (response.error) {
        throw new Error(response.error.message)
      }

      const records = response.data as unknown as AIUsageRecord[]
      setUsage(records ?? [])

      // Calculate summary
      if (records && records.length > 0) {
        const byAction: Record<string, { count: number; tokens: number; costCents: number }> = {}

        const summaryData = records.reduce(
          (acc, record) => {
            acc.totalGenerations += 1
            acc.totalInputTokens += record.input_tokens
            acc.totalOutputTokens += record.output_tokens
            acc.totalCostCents += record.estimated_cost_cents

            if (!byAction[record.action]) {
              byAction[record.action] = { count: 0, tokens: 0, costCents: 0 }
            }
            byAction[record.action].count += 1
            byAction[record.action].tokens += record.input_tokens + record.output_tokens
            byAction[record.action].costCents += record.estimated_cost_cents

            return acc
          },
          { ...defaultSummary }
        )

        summaryData.byAction = byAction
        setSummary(summaryData)
      } else {
        setSummary(defaultSummary)
      }

      // Also refresh quota status
      await checkQuota()
      setLastUpdatedAt(new Date())
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch AI usage'
      setError(message)
      console.error('AI usage fetch error:', err)
    } finally {
      setLoading(false)
    }
  }, [user?.id, canViewAIMetrics, startDate, endDate, profileFilter, checkQuota])

  useEffect(() => {
    fetchUsage()
  }, [fetchUsage])

  // Auto-refresh interval
  useEffect(() => {
    if (!refreshIntervalMs || refreshIntervalMs <= 0) return

    const interval = setInterval(() => {
      fetchUsage()
    }, refreshIntervalMs)

    return () => clearInterval(interval)
  }, [refreshIntervalMs, fetchUsage])

  return {
    usage,
    summary,
    quota,
    loading,
    error,
    lastUpdatedAt,
    refetch: fetchUsage,
    checkQuota,
  }
}

/**
 * Format cost in cents to display string
 */
export function formatCost(cents: number): string {
  if (cents === 0) return '$0.00'
  if (cents < 1) return '< $0.01'
  return `$${(cents / 100).toFixed(2)}`
}

/**
 * Format token count for display
 */
export function formatTokens(tokens: number): string {
  if (tokens < 1000) return tokens.toString()
  if (tokens < 1000000) return `${(tokens / 1000).toFixed(1)}K`
  return `${(tokens / 1000000).toFixed(2)}M`
}
