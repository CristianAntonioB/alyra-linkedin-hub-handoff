// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { Link } from 'react-router-dom'
import { BarChart3, ArrowRight } from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
  Cell,
} from 'recharts'
import { useAnalytics } from '@/hooks/useAnalytics'
import { cn, cardBase, truncate, LINKEDIN_BENCHMARKS } from '@/lib/utils'

const BENCHMARK = LINKEDIN_BENCHMARKS.avgEngagementRate * 100 // 2.0%

export function PerformanceSnapshot() {
  const { postAnalytics, isLoading } = useAnalytics({})

  // Take the 10 most recent posted items with analytics
  const chartData = postAnalytics
    .filter((p) => p.analytics?.engagement_rate != null)
    .slice(0, 10)
    .reverse() // oldest first for left-to-right reading
    .map((p) => ({
      name: truncate(p.topic, 15),
      rate: Number(((p.analytics!.engagement_rate ?? 0) * 100).toFixed(2)),
      postId: p.id,
    }))

  if (isLoading) {
    return (
      <div className={cn(cardBase, 'p-6')}>
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="h-5 w-5 text-primary-600" />
          <h3 className="text-lg font-semibold tracking-tight text-gray-900">Performance</h3>
        </div>
        <div className="animate-pulse space-y-3">
          <div className="h-[160px] bg-gray-50 rounded-lg" />
          <div className="h-3 bg-gray-100 rounded w-1/3" />
        </div>
      </div>
    )
  }

  if (chartData.length === 0) {
    return (
      <div className={cn(cardBase, 'p-6')}>
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="h-5 w-5 text-primary-600" />
          <h3 className="text-lg font-semibold tracking-tight text-gray-900">Performance</h3>
        </div>
        <p className="text-sm text-gray-400 py-8 text-center">
          No posted content with analytics yet
        </p>
        <Link
          to="/analytics"
          className="flex items-center gap-1 text-sm text-primary-600 font-medium hover:text-primary-700"
        >
          View full analytics
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    )
  }

  return (
    <div className={cn(cardBase, 'p-6')}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-primary-600" />
          <h3 className="text-lg font-semibold tracking-tight text-gray-900">Performance</h3>
        </div>
        <span className="text-[10px] text-gray-400 uppercase tracking-wide">
          Last {chartData.length} posts
        </span>
      </div>

      <ResponsiveContainer width="100%" height={160}>
        <BarChart data={chartData} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
          <XAxis
            dataKey="name"
            tick={false}
            axisLine={{ stroke: '#e5e7eb' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 10, fill: '#9ca3af' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `${v}%`}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.[0]) return null
              const d = payload[0].payload
              return (
                <div className="bg-gray-900 text-white text-xs rounded-lg px-3 py-2 shadow-lg">
                  <p className="font-medium">{d.name}</p>
                  <p className="text-gray-300 mt-0.5">{d.rate}% engagement</p>
                </div>
              )
            }}
          />
          <ReferenceLine
            y={BENCHMARK}
            stroke="#f59e0b"
            strokeDasharray="4 4"
            strokeWidth={1.5}
            label={{
              value: `${BENCHMARK}% avg`,
              position: 'right',
              fill: '#f59e0b',
              fontSize: 10,
            }}
          />
          <defs>
            <linearGradient id="barGreen" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22c55e" />
              <stop offset="100%" stopColor="#16a34a" />
            </linearGradient>
            <linearGradient id="barGray" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e5e7eb" />
              <stop offset="100%" stopColor="#d1d5db" />
            </linearGradient>
          </defs>
          <Bar dataKey="rate" radius={[6, 6, 0, 0]} maxBarSize={32}>
            {chartData.map((entry, index) => (
              <Cell
                key={index}
                fill={entry.rate >= BENCHMARK ? 'url(#barGreen)' : 'url(#barGray)'}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      <Link
        to="/analytics"
        className="mt-3 flex items-center gap-1 text-sm text-primary-600 font-medium hover:text-primary-700 group"
      >
        View full analytics
        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
      </Link>
    </div>
  )
}
