// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useMemo } from 'react'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts'
import { cn, cardBase } from '@/lib/utils'
import type { ReactionsBreakdown } from '@/lib/types'

interface ReactionBreakdownProps {
  data: ReactionsBreakdown
  title?: string
  className?: string
  isLoading?: boolean
}

// Reaction colors matching LinkedIn's colors
const REACTION_COLORS: Record<string, string> = {
  like: '#0a66c2', // LinkedIn blue
  celebrate: '#44712e', // Green
  support: '#7a3db5', // Purple
  love: '#df704d', // Red/orange
  insightful: '#e9a31b', // Yellow
  funny: '#44c4a1', // Teal
}

const REACTION_LABELS: Record<string, string> = {
  like: 'Like',
  celebrate: 'Celebrate',
  support: 'Support',
  love: 'Love',
  insightful: 'Insightful',
  funny: 'Funny',
}

export function ReactionBreakdown({
  data,
  title = 'Reaction Types',
  className,
  isLoading,
}: ReactionBreakdownProps) {
  const chartData = useMemo(() => {
    const entries = Object.entries(data)
      .filter(([, value]) => value && value > 0)
      .map(([key, value]) => ({
        name: REACTION_LABELS[key] || key,
        value: value || 0,
        color: REACTION_COLORS[key] || '#6b7280',
      }))
      .sort((a, b) => b.value - a.value)

    return entries
  }, [data])

  const total = useMemo(
    () => chartData.reduce((sum, item) => sum + item.value, 0),
    [chartData]
  )

  if (isLoading) {
    return (
      <div className={cn('p-6', cardBase, className)}>
        <div className="h-5 w-32 animate-pulse rounded bg-gray-100" />
        <div className="mt-4 flex h-64 items-center justify-center">
          <div className="h-40 w-40 animate-pulse rounded-full bg-gray-50" />
        </div>
      </div>
    )
  }

  if (chartData.length === 0) {
    return (
      <div className={cn('p-6', cardBase, className)}>
        <h3 className="text-lg font-medium text-gray-900">{title}</h3>
        <div className="mt-4 flex h-64 items-center justify-center">
          <p className="text-sm text-gray-500">No reaction data available</p>
        </div>
      </div>
    )
  }

  return (
    <div className={cn('p-6', cardBase, className)}>
      <h3 className="mb-4 text-lg font-medium text-gray-900">{title}</h3>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius={50}
              outerRadius={80}
              paddingAngle={2}
              dataKey="value"
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: 'white',
                border: '1px solid #e5e7eb',
                borderRadius: '12px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                padding: '12px',
              }}
              formatter={(value, name) => [
                `${(value as number).toLocaleString()} (${(((value as number) / total) * 100).toFixed(1)}%)`,
                String(name),
              ]}
            />
            <Legend
              layout="vertical"
              align="right"
              verticalAlign="middle"
              iconType="circle"
              iconSize={10}
              formatter={(value) => (
                <span className="text-sm text-gray-600">{value}</span>
              )}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Total */}
      <div className="mt-4 text-center">
        <p className="text-sm text-gray-500">Total Reactions</p>
        <p className="text-2xl font-semibold text-gray-900">{total.toLocaleString()}</p>
      </div>
    </div>
  )
}
