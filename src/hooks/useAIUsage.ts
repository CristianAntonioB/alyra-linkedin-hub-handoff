/**
 * AI Usage Metrics Hook (Phase 8 + Phase 22 Quota)
 *
 * Tracks AI generation usage, costs, and provides aggregated statistics.
 * Phase 22: Adds quota enforcement — checkQuota() reads monthly limit from config.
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
  byAction: Record<string, { count: number; tokens: number }>
}

export interface AIQuotaStatus {
  withinQuota: boolean
  usedPercent: number
  remaining: number
  used: number
  limit: number
}

export interface UseAIUsageReturn {
  usage: AIUsageRecord[]
  summary: AIUsageSummary | null
  quota: AIQuotaStatus | null
  loading: boolean
  error: string | null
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
  endDate?: Date
): UseAIUsageReturn {
  const { user, canViewAIMetrics } = useAuth()
  const [usage, setUsage] = useState<AIUsageRecord[]>([])
  const [summary, setSummary] = useState<AIUsageSummary | null>(null)
  const [quota, setQuota] = useState<AIQuotaStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  /**
   * Check the current month's usage against the configured quota.
   * Returns { withinQuota, usedPercent, remaining, used, limit }.
   */
  const checkQuota = useCallback(async (): Promise<AIQuotaStatus | null> => {
    if (!user?.id) return null

    try {
      // Read monthly quota from ai_generation_config
      const { data: config } = await supabase
        .from('ai_generation_config')
        .select('monthly_ai_quota')
        .eq('profile_id', user.id)
        .single()

      const limit = config?.monthly_ai_quota ?? 100

      // Count this month's generations
      const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      const { count, error: countErr } = await supabase
        .from('ai_usage_metrics')
        .select('id', { count: 'exact', head: true })
        .eq('profile_id', user.id)
        .gte('created_at', monthStart.toISOString())

      if (countErr) throw new Error(countErr.message)

      const used = count ?? 0
      const remaining = Math.max(0, limit - used)
      const usedPercent = limit > 0 ? Math.round((used / limit) * 100) : 0
      const withinQuota = used < limit

      const status: AIQuotaStatus = { withinQuota, usedPercent, remaining, used, limit }
      setQuota(status)
      return status
    } catch (err) {
      console.error('Quota check failed:', err)
      return null
    }
  }, [user?.id])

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

      // Fetch usage records (cast to AIUsageRecord since table is new in Phase 8)
      const response = await supabase
        .from('ai_usage_metrics')
        .select('*')
        .eq('profile_id', user.id)
        .gte('created_at', start.toISOString())
        .lte('created_at', end.toISOString())
        .order('created_at', { ascending: false })
        .limit(100)

      if (response.error) {
        throw new Error(response.error.message)
      }

      const records = response.data as unknown as AIUsageRecord[]
      setUsage(records ?? [])

      // Calculate summary
      if (records && records.length > 0) {
        const byAction: Record<string, { count: number; tokens: number }> = {}

        const summaryData = records.reduce(
          (acc, record) => {
            acc.totalGenerations += 1
            acc.totalInputTokens += record.input_tokens
            acc.totalOutputTokens += record.output_tokens
            acc.totalCostCents += record.estimated_cost_cents

            if (!byAction[record.action]) {
              byAction[record.action] = { count: 0, tokens: 0 }
            }
            byAction[record.action].count += 1
            byAction[record.action].tokens += record.input_tokens + record.output_tokens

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
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch AI usage'
      setError(message)
      console.error('AI usage fetch error:', err)
    } finally {
      setLoading(false)
    }
  }, [user?.id, canViewAIMetrics, startDate, endDate, checkQuota])

  useEffect(() => {
    fetchUsage()
  }, [fetchUsage])

  return {
    usage,
    summary,
    quota,
    loading,
    error,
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
