import { Link } from 'react-router-dom'
import { cn, cardBase } from '@/lib/utils'
import { ArrowRight } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

interface StatsCardProps {
  title: string
  value: number
  icon: LucideIcon
  href: string
  variant?: 'default' | 'warning' | 'success'
}

export function StatsCard({ title, value, icon: Icon, href, variant = 'default' }: StatsCardProps) {
  const variantStyles = {
    default: {
      iconBg: 'bg-primary-100',
      iconColor: 'text-primary-600',
      valueColor: 'text-gray-900',
      stripColor: 'bg-primary-600',
    },
    warning: {
      iconBg: 'bg-amber-100',
      iconColor: 'text-amber-600',
      valueColor: 'text-amber-900',
      stripColor: 'bg-amber-500',
    },
    success: {
      iconBg: 'bg-green-100',
      iconColor: 'text-green-600',
      valueColor: 'text-green-900',
      stripColor: 'bg-green-500',
    },
  }

  const styles = variantStyles[variant]

  return (
    <Link
      to={href}
      className={cn('group block relative p-6', cardBase)}
    >
      <div className={`absolute top-0 left-0 right-0 h-0.75 rounded-t-xl ${styles.stripColor}`} />
      <div className="flex items-center gap-4">
        <div className={cn('rounded-xl p-3', styles.iconBg)}>
          <Icon className={cn('h-6 w-6', styles.iconColor)} />
        </div>
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className={cn('text-3xl font-semibold', styles.valueColor)}>{value}</p>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-1 text-sm text-primary-600 font-medium">
        View details
        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
      </div>
    </Link>
  )
}
