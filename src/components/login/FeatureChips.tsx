// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { CURATED_ICONS } from '@/lib/iconMap'
import type { FeatureHighlight } from '@/lib/types'

interface FeatureChipsProps {
  highlights: FeatureHighlight[]
}

export function FeatureChips({ highlights }: FeatureChipsProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {highlights.map((feature, i) => {
        const Icon = CURATED_ICONS[feature.icon]
        return (
          <div
            key={i}
            className="flex items-center gap-2 bg-white/[0.08] backdrop-blur-sm rounded-lg px-3 py-1.5"
          >
            {Icon && <Icon className="w-3.5 h-3.5 text-white/70" />}
            <span className="text-white/80 text-xs font-medium">{feature.title}</span>
          </div>
        )
      })}
    </div>
  )
}
