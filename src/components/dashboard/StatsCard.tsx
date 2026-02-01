import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'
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
      bg: 'bg-white',
      iconBg: 'bg-primary-100',
      iconColor: 'text-primary-600',
      valueColor: 'text-gray-900',
    },
    warning: {
      bg: 'bg-amber-50',
      iconBg: 'bg-amber-100',
      iconColor: 'text-amber-600',
      valueColor: 'text-amber-900',
    },
    success: {
      bg: 'bg-green-50',
      iconBg: 'bg-green-100',
      iconColor: 'text-green-600',
      valueColor: 'text-green-900',
    },
  }

  const styles = variantStyles[variant]

  return (
    <Link
      to={href}
      className={cn(
        'block rounded-lg border border-gray-200 p-6 hover:shadow-md transition-shadow',
        styles.bg
      )}
    >
      <div className="flex items-center gap-4">
        <div className={cn('rounded-lg p-3', styles.iconBg)}>
          <Icon className={cn('h-6 w-6', styles.iconColor)} />
        </div>
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className={cn('text-3xl font-semibold', styles.valueColor)}>{value}</p>
        </div>
      </div>
      <div className="mt-4 text-sm text-primary-600 font-medium">
        View details →
      </div>
    </Link>
  )
}
