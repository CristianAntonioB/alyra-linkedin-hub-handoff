// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { ArrowRight, TrendingUp, TrendingDown } from 'lucide-react'
import { useCountUp } from '@/hooks/useCountUp'
import type { LucideIcon } from 'lucide-react'

interface StatsCardTrend {
  value: number
  isPositive: boolean
}

interface StatsCardProps {
  title: string
  value: number
  icon: LucideIcon
  href: string
  variant?: 'default' | 'warning' | 'success' | 'danger'
  trend?: StatsCardTrend | null
}

const variantStyles = {
  default: {
    cardGradient: 'from-primary-500/5 to-primary-600/10',
    iconBg: 'bg-gradient-to-br from-primary-500 to-primary-700',
    iconColor: 'text-white',
    valueColor: 'text-gray-900',
    stripColor: 'bg-gradient-to-r from-primary-500 to-primary-700',
    hoverGlow: 'hover:shadow-glow-brand',
  },
  warning: {
    cardGradient: 'from-amber-500/5 to-amber-600/10',
    iconBg: 'bg-gradient-to-br from-amber-400 to-amber-600',
    iconColor: 'text-white',
    valueColor: 'text-amber-900',
    stripColor: 'bg-gradient-to-r from-amber-400 to-amber-600',
    hoverGlow: 'hover:shadow-[0_0_20px_rgba(245,158,11,0.15)]',
  },
  success: {
    cardGradient: 'from-green-500/5 to-green-600/10',
    iconBg: 'bg-gradient-to-br from-green-400 to-green-600',
    iconColor: 'text-white',
    valueColor: 'text-green-900',
    stripColor: 'bg-gradient-to-r from-green-400 to-green-600',
    hoverGlow: 'hover:shadow-[0_0_20px_rgba(34,197,94,0.15)]',
  },
  danger: {
    cardGradient: 'from-rose-500/5 to-rose-600/10',
    iconBg: 'bg-gradient-to-br from-rose-400 to-rose-600',
    iconColor: 'text-white',
    valueColor: 'text-rose-900',
    stripColor: 'bg-gradient-to-r from-rose-400 to-rose-600',
    hoverGlow: 'hover:shadow-[0_0_20px_rgba(244,63,94,0.15)]',
  },
}

export function StatsCard({ title, value, icon: Icon, href, variant = 'default', trend }: StatsCardProps) {
  const styles = variantStyles[variant]
  const animatedValue = useCountUp(value)

  return (
    <Link
      to={href}
      className={cn(
        'group block relative p-6 bg-white/80 backdrop-blur-sm rounded-xl border border-white/60',
        'shadow-card transition-all duration-300 hover:shadow-card-hover hover:scale-[1.02]',
        styles.hoverGlow,
        'overflow-hidden'
      )}
    >
      {/* Gradient top strip */}
      <div className={cn('absolute top-0 left-0 right-0 h-1 rounded-t-xl', styles.stripColor)} />

      {/* Subtle background gradient wash */}
      <div className={cn('absolute inset-0 rounded-xl bg-gradient-to-br opacity-50 pointer-events-none', styles.cardGradient)} />

      <div className="relative flex items-center gap-4">
        <div className={cn('rounded-xl p-3 shadow-sm', styles.iconBg)}>
          <Icon className={cn('h-6 w-6', styles.iconColor)} />
        </div>
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <div className="flex items-center gap-2">
            <p className={cn('text-3xl font-bold font-serif tabular-nums', styles.valueColor)}>{animatedValue}</p>
            {trend && trend.value !== 0 && (
              <span
                className={cn(
                  'inline-flex items-center gap-0.5 text-xs font-medium px-1.5 py-0.5 rounded-full',
                  trend.isPositive
                    ? 'bg-green-50 text-green-700'
                    : 'bg-red-50 text-red-700'
                )}
              >
                {trend.isPositive ? (
                  <TrendingUp className="h-3 w-3" />
                ) : (
                  <TrendingDown className="h-3 w-3" />
                )}
                {Math.abs(trend.value)}%
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="relative mt-4 flex items-center gap-1 text-sm text-primary-600 font-medium">
        View details
        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1.5" />
      </div>
    </Link>
  )
}
