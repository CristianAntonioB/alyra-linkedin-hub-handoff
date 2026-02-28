// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useEffect, useCallback } from 'react'
import { BarChart3, Eye, Heart, MessageCircle, Repeat2, MousePointerClick, RefreshCw, Loader2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { getPerformanceTier, performanceTierConfig } from '@/lib/utils'
import type { PostAnalytics } from '@/lib/types'
import { syncAllPostAnalytics } from '@/services/linkedin/analyticsSync'

interface PostAnalyticsCardProps {
  postId: string
  status: string
}

export function PostAnalyticsCard({ postId, status }: PostAnalyticsCardProps) {
  const [analytics, setAnalytics] = useState<PostAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchAnalytics = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const { data, error: fetchError } = await supabase
        .from('post_analytics')
        .select('*')
        .eq('post_id', postId)
        .maybeSingle()

      if (fetchError) throw fetchError
      setAnalytics(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load analytics')
    } finally {
      setLoading(false)
    }
  }, [postId])

  useEffect(() => {
    if (status === 'Posted' || status === 'Scheduled') {
      fetchAnalytics()
    } else {
      setLoading(false)
    }
  }, [fetchAnalytics, status])

  const handleSync = async () => {
    setSyncing(true)
    try {
      await syncAllPostAnalytics()
      await fetchAnalytics()
    } catch (err) {
      console.error('Sync failed:', err)
    } finally {
      setSyncing(false)
    }
  }

  if (status !== 'Posted' && status !== 'Scheduled') {
    return null
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex items-center gap-2 text-gray-400">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span className="text-sm">Loading analytics...</span>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <p className="text-sm text-red-600">{error}</p>
        <button
          onClick={fetchAnalytics}
          className="mt-2 text-sm text-primary-600 hover:text-primary-700"
        >
          Retry
        </button>
      </div>
    )
  }

  if (!analytics) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-medium text-gray-900 flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-gray-400" />
            Performance
          </h3>
          {status === 'Posted' && (
            <button
              onClick={handleSync}
              disabled={syncing}
              className="flex items-center gap-1.5 text-sm text-primary-600 hover:text-primary-700 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Syncing...' : 'Sync'}
            </button>
          )}
        </div>
        <p className="text-sm text-gray-500">No analytics yet. Sync to fetch latest data from LinkedIn.</p>
      </div>
    )
  }

  const tier = analytics.engagement_rate != null
    ? getPerformanceTier(analytics.engagement_rate)
    : null
  const tierConfig = tier ? performanceTierConfig[tier] : null

  const metrics = [
    { label: 'Impressions', value: analytics.impressions, icon: Eye },
    { label: 'Reactions', value: analytics.reactions_total, icon: Heart },
    { label: 'Comments', value: analytics.comments_count, icon: MessageCircle },
    { label: 'Reposts', value: analytics.reposts_count, icon: Repeat2 },
    { label: 'Clicks', value: analytics.clicks_total, icon: MousePointerClick },
  ]

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-medium text-gray-900 flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-gray-400" />
          Performance
        </h3>
        <div className="flex items-center gap-3">
          {tierConfig && (
            <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${tierConfig.color} ${tierConfig.bg}`}>
              {tierConfig.label}
            </span>
          )}
          <button
            onClick={handleSync}
            disabled={syncing}
            className="flex items-center gap-1.5 text-sm text-primary-600 hover:text-primary-700 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing...' : 'Sync latest'}
          </button>
        </div>
      </div>

      {/* Engagement Rate */}
      {analytics.engagement_rate != null && (
        <div className="mb-4 p-3 bg-gray-50 rounded-lg text-center">
          <p className="text-2xl font-bold text-gray-900">
            {(analytics.engagement_rate * 100).toFixed(2)}%
          </p>
          <p className="text-xs text-gray-500">Engagement Rate</p>
        </div>
      )}

      {/* Metrics Grid */}
      <div className="grid grid-cols-3 gap-3">
        {metrics.map(({ label, value, icon: Icon }) => (
          <div key={label} className="text-center p-2">
            <Icon className="h-4 w-4 text-gray-400 mx-auto mb-1" />
            <p className="text-lg font-semibold text-gray-900">{value.toLocaleString()}</p>
            <p className="text-xs text-gray-500">{label}</p>
          </div>
        ))}
      </div>

      {/* Synced timestamp */}
      <p className="mt-4 text-xs text-gray-400 text-right">
        Last synced: {new Date(analytics.synced_at).toLocaleDateString(undefined, {
          month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
        })}
      </p>
    </div>
  )
}
