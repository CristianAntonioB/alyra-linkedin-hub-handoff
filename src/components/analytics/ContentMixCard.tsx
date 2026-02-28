// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useMemo } from 'react'
import { cn, cardBase, pillarColors } from '@/lib/utils'
import { AlertTriangle } from 'lucide-react'
import type { PillarAnalytics } from '@/lib/types'

interface ContentMixCardProps {
  pillarStats: PillarAnalytics[]
  isLoading?: boolean
  className?: string
}

const BAR_COLORS = [
  'bg-purple-500',
  'bg-blue-500',
  'bg-orange-500',
  'bg-green-500',
  'bg-pink-500',
  'bg-cyan-500',
]

export function ContentMixCard({ pillarStats, isLoading, className }: ContentMixCardProps) {
  const { items, totalPosts, dominantPillar } = useMemo(() => {
    const total = pillarStats.reduce((sum, s) => sum + s.post_count, 0)

    const mapped = pillarStats.map((stat, i) => ({
      name: stat.pillar.name,
      postCount: stat.post_count,
      percentage: total > 0 ? (stat.post_count / total) * 100 : 0,
      engagementRate: stat.engagement_rate,
      color: BAR_COLORS[i % BAR_COLORS.length],
      pillarBg: pillarColors[stat.pillar.name] || 'bg-gray-100 text-gray-700',
    }))

    const dominant = mapped.find((m) => m.percentage > 50)

    return { items: mapped, totalPosts: total, dominantPillar: dominant }
  }, [pillarStats])

  if (isLoading) {
    return (
      <div className={cn('p-6', cardBase, className)}>
        <div className="h-5 w-40 animate-pulse rounded bg-gray-100" />
        <div className="mt-4 h-6 animate-pulse rounded-full bg-gray-50" />
        <div className="mt-4 space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-10 animate-pulse rounded bg-gray-50" />
          ))}
        </div>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className={cn('p-6', cardBase, className)}>
        <h3 className="text-lg font-medium text-gray-900">Content Mix</h3>
        <div className="mt-4 flex h-32 items-center justify-center">
          <p className="text-sm text-gray-500">No pillar data available</p>
        </div>
      </div>
    )
  }

  return (
    <div className={cn('p-6', cardBase, className)}>
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-gray-900">Content Mix</h3>
        <span className="text-sm text-gray-500">{totalPosts} posts</span>
      </div>

      {/* Stacked horizontal bar */}
      <div className="mt-4 flex h-6 overflow-hidden rounded-full bg-gray-100">
        {items.map((item) => (
          <div
            key={item.name}
            className={cn('transition-all duration-300', item.color)}
            style={{ width: `${item.percentage}%` }}
            title={`${item.name}: ${item.percentage.toFixed(1)}%`}
          />
        ))}
      </div>

      {/* Dominant pillar warning */}
      {dominantPillar && (
        <div className="mt-3 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2">
          <AlertTriangle className="h-4 w-4 flex-shrink-0 text-amber-500" />
          <p className="text-xs text-amber-700">
            <strong>{dominantPillar.name}</strong> makes up {dominantPillar.percentage.toFixed(0)}% of
            your content. Consider diversifying for broader reach.
          </p>
        </div>
      )}

      {/* Pillar breakdown */}
      <div className="mt-4 space-y-2">
        {items.map((item) => (
          <div
            key={item.name}
            className="flex items-center justify-between rounded-lg px-3 py-2 hover:bg-gray-50"
          >
            <div className="flex items-center gap-3">
              <div className={cn('h-3 w-3 rounded-full', item.color)} />
              <span className="text-sm font-medium text-gray-900">{item.name}</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-500">
                {item.postCount} post{item.postCount !== 1 ? 's' : ''}
              </span>
              <span className="w-12 text-right text-sm font-medium text-gray-700">
                {item.percentage.toFixed(0)}%
              </span>
              <span className="w-16 text-right text-xs text-gray-500">
                {(item.engagementRate * 100).toFixed(2)}% eng
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
