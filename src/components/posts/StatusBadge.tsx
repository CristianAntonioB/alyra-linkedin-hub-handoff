import { cn, statusAccentColors } from '@/lib/utils'
import type { PostStatus } from '@/lib/types'

const statusBgColors: Record<PostStatus, string> = {
  Planned: 'bg-gray-50 text-gray-700',
  Drafting: 'bg-blue-50 text-blue-700',
  Review: 'bg-yellow-50 text-yellow-800',
  Approved: 'bg-green-50 text-green-700',
  Scheduled: 'bg-purple-50 text-purple-700',
  Posted: 'bg-indigo-50 text-indigo-700',
}

interface StatusBadgeProps {
  status: PostStatus
  size?: 'sm' | 'md'
}

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full font-medium',
        statusBgColors[status],
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-sm'
      )}
    >
      <span
        className="inline-block w-2 h-2 rounded-full mr-1.5"
        style={{ backgroundColor: statusAccentColors[status] }}
      />
      {status}
    </span>
  )
}
