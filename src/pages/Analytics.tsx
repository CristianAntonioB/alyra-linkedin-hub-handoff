// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { lazy, Suspense, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { format, subDays } from 'date-fns'
import {
  Eye,
  Users,
  Heart,
  MessageCircle,
  Share2,
  MousePointerClick,
  RefreshCw,
  Loader2,
  Download,
} from 'lucide-react'
import { PageContainer } from '@/components/layout/PageContainer'
import {
  AnalyticsMetricCard,
  DateRangePicker,
  TopPostsTable,
  LinkedInConnectCard,
  ContentMixCard,
  type DateRange,
} from '@/components/analytics'
import {
  useAnalytics,
  usePillarAnalytics,
  useGrowthStageAnalytics,
  useAggregatedHistory,
} from '@/hooks/useAnalytics'
import { useAnalyticsSync } from '@/hooks/useAnalyticsSync'
import { useLinkedInConnection } from '@/hooks/useLinkedInConnection'
import { LINKEDIN_BENCHMARKS } from '@/lib/utils'
import type { AnalyticsFilters, ReactionsBreakdown } from '@/lib/types'

const EngagementChart = lazy(() =>
  import('@/components/analytics/EngagementChart').then((module) => ({ default: module.EngagementChart }))
)
const PillarPerformance = lazy(() =>
  import('@/components/analytics/PillarPerformance').then((module) => ({ default: module.PillarPerformance }))
)
const GrowthStageBreakdown = lazy(() =>
  import('@/components/analytics/GrowthStageBreakdown').then((module) => ({ default: module.GrowthStageBreakdown }))
)
const ReactionBreakdown = lazy(() =>
  import('@/components/analytics/ReactionBreakdown').then((module) => ({ default: module.ReactionBreakdown }))
)

function ChartLoadingFallback() {
  return <div className="h-64 animate-pulse rounded-xl border border-gray-200 bg-white" />
}

export function Analytics() {
  const [searchParams, setSearchParams] = useSearchParams()

  // Date range from URL or default to last 30 days
  const [dateRange, setDateRange] = useState<DateRange>(() => {
    const from = searchParams.get('from')
    const to = searchParams.get('to')
    return {
      from: from ? new Date(from) : subDays(new Date(), 30),
      to: to ? new Date(to) : new Date(),
    }
  })

  // Update URL when date range changes
  const handleDateRangeChange = (range: DateRange) => {
    setDateRange(range)
    const newParams = new URLSearchParams(searchParams)
    newParams.set('from', format(range.from, 'yyyy-MM-dd'))
    newParams.set('to', format(range.to, 'yyyy-MM-dd'))
    setSearchParams(newParams)
  }

  // Build filters from date range
  const filters: AnalyticsFilters = useMemo(
    () => ({
      dateFrom: format(dateRange.from, 'yyyy-MM-dd'),
      dateTo: format(dateRange.to, 'yyyy-MM-dd'),
    }),
    [dateRange]
  )

  // Fetch data
  const { aggregatedStats, postAnalytics, isLoading } = useAnalytics(filters)
  const { pillarStats, isLoading: pillarLoading } = usePillarAnalytics(filters)
  const { stageStats, isLoading: stageLoading } = useGrowthStageAnalytics(filters)
  const { chartData, isLoading: chartLoading } = useAggregatedHistory(
    filters.dateFrom || undefined,
    filters.dateTo || undefined
  )

  // Sync state
  const { isSyncing, triggerSync, canSync, lastSync } = useAnalyticsSync()
  const { isConnected } = useLinkedInConnection()
  const hasAnalyticsData = useMemo(
    () => postAnalytics.length > 0 || chartData.length > 0 || pillarStats.length > 0 || stageStats.length > 0,
    [chartData, pillarStats, postAnalytics, stageStats]
  )

  // Aggregate reactions breakdown from all posts
  const aggregatedReactions = useMemo((): ReactionsBreakdown => {
    const result: ReactionsBreakdown = {
      like: 0,
      celebrate: 0,
      support: 0,
      love: 0,
      insightful: 0,
      funny: 0,
    }

    for (const post of postAnalytics) {
      if (post.analytics?.reactions_breakdown) {
        const breakdown = post.analytics.reactions_breakdown
        result.like = (result.like || 0) + (breakdown.like || 0)
        result.celebrate = (result.celebrate || 0) + (breakdown.celebrate || 0)
        result.support = (result.support || 0) + (breakdown.support || 0)
        result.love = (result.love || 0) + (breakdown.love || 0)
        result.insightful = (result.insightful || 0) + (breakdown.insightful || 0)
        result.funny = (result.funny || 0) + (breakdown.funny || 0)
      }
    }

    return result
  }, [postAnalytics])

  const postCount = aggregatedStats?.postCount || 0

  const handleExportCSV = () => {
    const headers = ['Post Topic','Post Date','Impressions','Reach','Reactions','Comments','Reposts','Clicks','Engagement Rate (%)']
    const rows = postAnalytics.map((p) => [
      `"${(p.topic ?? '').replace(/"/g, '""')}"`,
      p.post_date ?? '',
      p.analytics?.impressions ?? 0,
      p.analytics?.reach ?? 0,
      p.analytics?.reactions_total ?? 0,
      p.analytics?.comments_count ?? 0,
      p.analytics?.reposts_count ?? 0,
      p.analytics?.clicks_total ?? 0,
      p.analytics?.engagement_rate != null ? p.analytics.engagement_rate.toFixed(2) : '',
    ])
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `alyra-analytics-${format(dateRange.from, 'yyyy-MM-dd')}-to-${format(dateRange.to, 'yyyy-MM-dd')}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <PageContainer
      title="Analytics"
      subtitle="Track your LinkedIn content performance"
      actions={
        <div className="flex items-center gap-3">
          {postAnalytics.length > 0 && (
            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
          )}
          {lastSync && (
            <span className="text-xs text-gray-500">
              Last synced {format(lastSync, 'MMM d, h:mm a')}
            </span>
          )}
          <button
            type="button"
            onClick={triggerSync}
            disabled={!canSync || isSyncing}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSyncing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Syncing...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4" />
                Sync Analytics
              </>
            )}
          </button>
          <DateRangePicker value={dateRange} onChange={handleDateRangeChange} />
        </div>
      }
    >
      <div className="space-y-6">
        {/* LinkedIn Connection Card - show if not connected */}
        {!isConnected && (
          <LinkedInConnectCard />
        )}

        {/* Metrics Summary Row */}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          <AnalyticsMetricCard
            title="Impressions"
            value={aggregatedStats?.totalImpressions || 0}
            icon={Eye}
            format="compact"
            benchmark={postCount > 0 ? LINKEDIN_BENCHMARKS.avgImpressionsPerPost * postCount : undefined}
            benchmarkLabel="LinkedIn avg"
          />
          <AnalyticsMetricCard
            title="Reach"
            value={aggregatedStats?.totalReach || 0}
            icon={Users}
            format="compact"
          />
          <AnalyticsMetricCard
            title="Reactions"
            value={aggregatedStats?.totalReactions || 0}
            icon={Heart}
            format="compact"
            benchmark={postCount > 0 ? LINKEDIN_BENCHMARKS.avgReactionsPerPost * postCount : undefined}
            benchmarkLabel="LinkedIn avg"
          />
          <AnalyticsMetricCard
            title="Comments"
            value={aggregatedStats?.totalComments || 0}
            icon={MessageCircle}
            format="number"
            benchmark={postCount > 0 ? LINKEDIN_BENCHMARKS.avgCommentsPerPost * postCount : undefined}
            benchmarkLabel="LinkedIn avg"
          />
          <AnalyticsMetricCard
            title="Reposts"
            value={aggregatedStats?.totalReposts || 0}
            icon={Share2}
            format="number"
            benchmark={postCount > 0 ? LINKEDIN_BENCHMARKS.avgRepostsPerPost * postCount : undefined}
            benchmarkLabel="LinkedIn avg"
          />
          <AnalyticsMetricCard
            title="Avg. Engagement"
            value={aggregatedStats?.avgEngagementRate || 0}
            icon={MousePointerClick}
            format="percent"
            benchmark={LINKEDIN_BENCHMARKS.avgEngagementRate}
            benchmarkLabel="LinkedIn avg"
          />
        </div>

        {isConnected || hasAnalyticsData ? (
          <Suspense
            fallback={(
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <ChartLoadingFallback />
                <ChartLoadingFallback />
              </div>
            )}
          >
            {/* Charts Row 1 */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <EngagementChart
                data={chartData}
                isLoading={chartLoading}
                className="lg:col-span-2"
              />
              <ReactionBreakdown
                data={aggregatedReactions}
                isLoading={isLoading}
              />
            </div>

            {/* Charts Row 2 */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <PillarPerformance
                data={pillarStats}
                metric="impressions"
                isLoading={pillarLoading}
              />
              <GrowthStageBreakdown
                data={stageStats}
                metric="impressions"
                isLoading={stageLoading}
              />
            </div>
          </Suspense>
        ) : (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-10 text-center">
            <h3 className="text-lg font-medium text-gray-900">No analytics visualizations yet</h3>
            <p className="mt-2 text-sm text-gray-600">
              Connect LinkedIn and publish a post to unlock performance charts.
            </p>
          </div>
        )}

        {/* Content Mix */}
        <ContentMixCard
          pillarStats={pillarStats}
          isLoading={pillarLoading}
        />

        {/* Top Posts Table */}
        <TopPostsTable
          posts={postAnalytics}
          limit={10}
          isLoading={isLoading}
        />
      </div>
    </PageContainer>
  )
}
