// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useMemo } from 'react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'
import { format, parseISO } from 'date-fns'
import { cn, cardBase } from '@/lib/utils'

interface ChartDataPoint {
  date: string
  impressions: number
  reactions: number
  comments: number
}

interface EngagementChartProps {
  data: ChartDataPoint[]
  title?: string
  className?: string
  isLoading?: boolean
}

export function EngagementChart({
  data,
  title = 'Engagement Over Time',
  className,
  isLoading,
}: EngagementChartProps) {
  const chartData = useMemo(
    () =>
      data.map((d) => ({
        ...d,
        dateLabel: format(parseISO(d.date), 'MMM d'),
      })),
    [data]
  )

  if (isLoading) {
    return (
      <div className={cn('p-6', cardBase, className)}>
        <div className="h-5 w-48 animate-pulse rounded bg-gray-100" />
        <div className="mt-4 h-80 animate-pulse rounded-lg bg-gray-50" />
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <div className={cn('p-6', cardBase, className)}>
        <h3 className="text-lg font-medium text-gray-900">{title}</h3>
        <div className="mt-4 flex h-80 items-center justify-center">
          <p className="text-sm text-gray-500">No data available for selected period</p>
        </div>
      </div>
    )
  }

  return (
    <div className={cn('p-6', cardBase, className)}>
      <h3 className="mb-4 text-lg font-medium text-gray-900">{title}</h3>
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="impressionsGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="reactionsGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="commentsGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis
              dataKey="dateLabel"
              tick={{ fontSize: 12, fill: '#6b7280' }}
              tickLine={{ stroke: '#e5e7eb' }}
              axisLine={{ stroke: '#e5e7eb' }}
            />
            <YAxis
              tick={{ fontSize: 12, fill: '#6b7280' }}
              tickLine={{ stroke: '#e5e7eb' }}
              axisLine={{ stroke: '#e5e7eb' }}
              tickFormatter={(value) => {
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
              labelStyle={{ fontWeight: 500, marginBottom: '8px' }}
              formatter={(value, name) => [
                typeof value === 'number' ? value.toLocaleString() : String(value),
                String(name).charAt(0).toUpperCase() + String(name).slice(1),
              ]}
            />
            <Legend
              wrapperStyle={{ paddingTop: '16px' }}
              iconType="circle"
              iconSize={8}
            />
            <Area
              type="monotone"
              dataKey="impressions"
              stroke="#3b82f6"
              strokeWidth={2}
              fill="url(#impressionsGradient)"
              name="Impressions"
            />
            <Area
              type="monotone"
              dataKey="reactions"
              stroke="#06b6d4"
              strokeWidth={2}
              fill="url(#reactionsGradient)"
              name="Reactions"
            />
            <Area
              type="monotone"
              dataKey="comments"
              stroke="#8b5cf6"
              strokeWidth={2}
              fill="url(#commentsGradient)"
              name="Comments"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
