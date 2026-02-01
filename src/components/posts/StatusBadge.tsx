import { cn, statusColors } from '@/lib/utils'
import type { PostStatus } from '@/lib/types'

interface StatusBadgeProps {
  status: PostStatus
  size?: 'sm' | 'md'
}

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border font-medium',
        statusColors[status],
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-sm'
      )}
    >
      {status}
    </span>
  )
}
