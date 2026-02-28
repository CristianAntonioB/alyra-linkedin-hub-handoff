// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useMemo } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'
import { cn, cardBase, pillarColors } from '@/lib/utils'
import type { PillarAnalytics } from '@/lib/types'

interface PillarPerformanceProps {
  data: PillarAnalytics[]
  metric?: 'impressions' | 'reactions' | 'engagement_rate'
  title?: string
  className?: string
  isLoading?: boolean
}

// Pillar color mapping
const getPillarColor = (pillarName: string): string => {
  const colors: Record<string, string> = {
    'Thought Leadership': '#8b5cf6', // purple
    'Technical Insight': '#3b82f6', // blue
    'Founder Story': '#f97316', // orange
    'Partnership': '#22c55e', // green
  }
  return colors[pillarName] || pillarColors[pillarName as keyof typeof pillarColors] || '#6b7280'
}

export function PillarPerformance({
  data,
  metric = 'impressions',
  title = 'Performance by Content Pillar',
  className,
  isLoading,
}: PillarPerformanceProps) {
  const chartData = useMemo(() => {
    return data.map((item) => ({
      name: item.pillar.name,
      value:
        metric === 'engagement_rate'
          ? item.engagement_rate * 100 // Convert to percentage
          : item[metric],
      posts: item.post_count,
      color: getPillarColor(item.pillar.name),
    }))
  }, [data, metric])

  const metricLabel = {
    impressions: 'Impressions',
    reactions: 'Reactions',
    engagement_rate: 'Engagement Rate (%)',
  }[metric]

  if (isLoading) {
    return (
      <div className={cn('p-6', cardBase, className)}>
        <div className="h-5 w-48 animate-pulse rounded bg-gray-100" />
        <div className="mt-4 h-64 animate-pulse rounded-lg bg-gray-50" />
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <div className={cn('p-6', cardBase, className)}>
        <h3 className="text-lg font-medium text-gray-900">{title}</h3>
        <div className="mt-4 flex h-64 items-center justify-center">
          <p className="text-sm text-gray-500">No data available</p>
        </div>
      </div>
    )
  }

  return (
    <div className={cn('p-6', cardBase, className)}>
      <h3 className="mb-4 text-lg font-medium text-gray-900">{title}</h3>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} layout="vertical" margin={{ left: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={true} vertical={false} />
            <XAxis
              type="number"
              tick={{ fontSize: 12, fill: '#6b7280' }}
              tickLine={{ stroke: '#e5e7eb' }}
              axisLine={{ stroke: '#e5e7eb' }}
              tickFormatter={(value) => {
                if (metric === 'engagement_rate') return `${value.toFixed(1)}%`
                if (value >= 1000) return `${(value / 1000).toFixed(0)}K`
                return value
              }}
            />
            <YAxis
              type="category"
              dataKey="name"
              tick={{ fontSize: 12, fill: '#374151' }}
              tickLine={false}
              axisLine={false}
              width={120}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'white',
                border: '1px solid #e5e7eb',
                borderRadius: '12px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                padding: '12px',
              }}
              formatter={(value) => [
                metric === 'engagement_rate'
                  ? `${(value as number).toFixed(2)}%`
                  : (value as number).toLocaleString(),
                metricLabel,
              ]}
              labelFormatter={(label) => label}
            />
            <Bar dataKey="value" radius={[0, 4, 4, 0]}>
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap gap-4">
        {chartData.map((item) => (
          <div key={item.name} className="flex items-center gap-2">
            <div
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: item.color }}
            />
            <span className="text-xs text-gray-600">
              {item.name} ({item.posts} posts)
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
