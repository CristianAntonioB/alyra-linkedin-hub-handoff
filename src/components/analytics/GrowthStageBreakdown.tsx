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
} from 'recharts'
import { cn, cardBase } from '@/lib/utils'
import type { GrowthStageAnalytics } from '@/lib/types'

interface GrowthStageBreakdownProps {
  data: GrowthStageAnalytics[]
  metric?: 'impressions' | 'reactions' | 'engagement_rate'
  title?: string
  className?: string
  isLoading?: boolean
}

// Stage colors - gradient from blue to purple
const STAGE_COLORS = [
  '#3b82f6', // 1
  '#4f7df5', // 2
  '#6378f4', // 3
  '#7773f3', // 4
  '#8b6ef2', // 5
  '#9f69f1', // 6
  '#b364f0', // 7
  '#c75fef', // 8
  '#db5aee', // 9
  '#ef55ed', // 10
]

export function GrowthStageBreakdown({
  data,
  metric = 'impressions',
  title = 'Performance by Growth Stage',
  className,
  isLoading,
}: GrowthStageBreakdownProps) {
  const chartData = useMemo(() => {
    return data.map((item) => ({
      name: `Stage ${item.stage.stage_number}`,
      fullName: item.stage.stage_name,
      value:
        metric === 'engagement_rate'
          ? item.engagement_rate * 100 // Convert to percentage
          : item[metric],
      posts: item.post_count,
      color: STAGE_COLORS[(item.stage.stage_number - 1) % STAGE_COLORS.length],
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
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 11, fill: '#6b7280' }}
              tickLine={{ stroke: '#e5e7eb' }}
              axisLine={{ stroke: '#e5e7eb' }}
            />
            <YAxis
              tick={{ fontSize: 12, fill: '#6b7280' }}
              tickLine={{ stroke: '#e5e7eb' }}
              axisLine={{ stroke: '#e5e7eb' }}
              tickFormatter={(value) => {
                if (metric === 'engagement_rate') return `${value.toFixed(1)}%`
                if (value >= 1000) return `${(value / 1000).toFixed(0)}K`
                return value
              }}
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
              labelFormatter={(_, payload) => {
                const item = payload?.[0]?.payload
                return item ? `${item.name}: ${item.fullName}` : ''
              }}
            />
            <Bar
              dataKey="value"
              radius={[4, 4, 0, 0]}
              fill="#3b82f6"
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Stage legend */}
      <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
        {data.slice(0, 6).map((item) => (
          <div key={item.stage.stage_number} className="flex items-center gap-2">
            <span className="font-medium text-gray-600">
              S{item.stage.stage_number}:
            </span>
            <span className="text-gray-500 truncate">{item.stage.stage_name}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
