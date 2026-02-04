import { cn, cardBase } from '@/lib/utils'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

interface AnalyticsMetricCardProps {
  title: string
  value: number
  previousValue?: number
  icon: LucideIcon
  format?: 'number' | 'percent' | 'compact'
  className?: string
}

export function AnalyticsMetricCard({
  title,
  value,
  previousValue,
  icon: Icon,
  format = 'number',
  className,
}: AnalyticsMetricCardProps) {
  // Format the value based on type
  const formatValue = (val: number): string => {
    if (format === 'percent') {
      return `${(val * 100).toFixed(2)}%`
    }
    if (format === 'compact') {
      if (val >= 1000000) return `${(val / 1000000).toFixed(1)}M`
      if (val >= 1000) return `${(val / 1000).toFixed(1)}K`
      return val.toLocaleString()
    }
    return val.toLocaleString()
  }

  // Calculate trend
  const trend = previousValue !== undefined ? getTrend(value, previousValue) : null
  const percentChange =
    previousValue !== undefined && previousValue > 0
      ? ((value - previousValue) / previousValue) * 100
      : null

  return (
    <div className={cn('p-5', cardBase, className)}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="mt-1 text-2xl font-semibold text-gray-900">{formatValue(value)}</p>

          {trend && percentChange !== null && (
            <div className="mt-2 flex items-center gap-1">
              {trend === 'up' && (
                <>
                  <TrendingUp className="h-4 w-4 text-green-500" />
                  <span className="text-sm font-medium text-green-600">
                    +{percentChange.toFixed(1)}%
                  </span>
                </>
              )}
              {trend === 'down' && (
                <>
                  <TrendingDown className="h-4 w-4 text-red-500" />
                  <span className="text-sm font-medium text-red-600">
                    {percentChange.toFixed(1)}%
                  </span>
                </>
              )}
              {trend === 'neutral' && (
                <>
                  <Minus className="h-4 w-4 text-gray-400" />
                  <span className="text-sm font-medium text-gray-500">0%</span>
                </>
              )}
              <span className="text-xs text-gray-400">vs previous</span>
            </div>
          )}
        </div>

        <div className="rounded-xl bg-primary-100 p-3">
          <Icon className="h-5 w-5 text-primary-600" />
        </div>
      </div>
    </div>
  )
}

function getTrend(current: number, previous: number): 'up' | 'down' | 'neutral' {
  if (current > previous) return 'up'
  if (current < previous) return 'down'
  return 'neutral'
}
