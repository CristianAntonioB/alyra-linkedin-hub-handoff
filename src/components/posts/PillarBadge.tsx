import { cn, pillarColors } from '@/lib/utils'

interface PillarBadgeProps {
  name: string
}

export function PillarBadge({ name }: PillarBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
        pillarColors[name] || 'bg-gray-100 text-gray-700'
      )}
    >
      {name}
    </span>
  )
}
