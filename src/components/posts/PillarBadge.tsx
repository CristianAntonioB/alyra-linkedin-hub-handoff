// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { cn, pillarColors } from '@/lib/utils'

const pillarDotColors: Record<string, string> = {
  'Thought Leadership': '#9333ea',
  'Technical Insight': '#3b82f6',
  'Founder Story': '#f97316',
  'Partnership': '#22c55e',
}

interface PillarBadgeProps {
  name: string
}

export function PillarBadge({ name }: PillarBadgeProps) {
  const dotColor = pillarDotColors[name] || '#6b7280'

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
        pillarColors[name] || 'bg-gray-50 text-gray-700'
      )}
    >
      <span
        className="inline-block w-2 h-2 rounded-full mr-1.5"
        style={{ backgroundColor: dotColor }}
      />
      {name}
    </span>
  )
}
