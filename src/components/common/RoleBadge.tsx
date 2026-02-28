// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import type { CustomRole } from '@/lib/types'

interface RoleBadgeProps {
  role: CustomRole | null
  size?: 'xs' | 'sm'
}

const FALLBACK_COLOR = 'bg-gray-100 text-gray-700 border-gray-300'

const sizeClasses = {
  xs: 'px-1.5 py-0.5 text-xs',
  sm: 'px-2 py-1 text-sm',
}

export function RoleBadge({ role, size = 'xs' }: RoleBadgeProps) {
  const label = role?.name ?? 'Member'
  const color = role?.color ?? FALLBACK_COLOR
  const sizeClass = sizeClasses[size]

  return (
    <span
      className={`inline-flex items-center rounded-md border font-medium ${color} ${sizeClass}`}
    >
      {label}
    </span>
  )
}
