// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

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

const statusDarkBgColors: Record<PostStatus, string> = {
  Planned: 'bg-white/20 text-white',
  Drafting: 'bg-blue-400/30 text-blue-100',
  Review: 'bg-yellow-400/30 text-yellow-100',
  Approved: 'bg-green-400/30 text-green-100',
  Scheduled: 'bg-purple-400/30 text-purple-100',
  Posted: 'bg-indigo-400/30 text-indigo-100',
}

interface StatusBadgeProps {
  status: PostStatus
  size?: 'sm' | 'md'
  variant?: 'light' | 'dark'
}

export function StatusBadge({ status, size = 'md', variant = 'light' }: StatusBadgeProps) {
  const colorMap = variant === 'dark' ? statusDarkBgColors : statusBgColors
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full font-medium',
        colorMap[status],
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
