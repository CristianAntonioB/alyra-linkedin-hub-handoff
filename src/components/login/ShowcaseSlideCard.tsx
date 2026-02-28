// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { cn } from '@/lib/utils'
import { CURATED_ICONS } from '@/lib/iconMap'
import { Sparkles } from 'lucide-react'
import type { ShowcaseSlide } from './loginShowcaseData'

interface ShowcaseSlideCardProps {
  slide: ShowcaseSlide
}

export function ShowcaseSlideCard({ slide }: ShowcaseSlideCardProps) {
  const Icon = CURATED_ICONS[slide.icon]

  return (
    <div
      className={cn(
        'rounded-2xl p-8 border',
        'bg-white/[0.07] backdrop-blur-md border-white/[0.10]',
        slide.category === 'ai' && 'shadow-[0_0_40px_rgba(255,255,255,0.06)]',
      )}
    >
      {slide.badge && (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-white/[0.12] text-white/90 mb-4 animate-pulse-glow">
          <Sparkles className="w-3 h-3" />
          {slide.badge}
        </span>
      )}

      <div className="w-12 h-12 rounded-xl bg-white/[0.10] flex items-center justify-center mb-5">
        {Icon && <Icon className="w-6 h-6 text-white" />}
      </div>

      <p className="text-white/50 text-xs font-medium uppercase tracking-wider mb-2">
        {slide.title}
      </p>

      <h2 className="text-2xl xl:text-3xl font-serif text-white leading-tight mb-3">
        {slide.headline}
      </h2>

      <p className="text-white/60 text-sm leading-relaxed max-w-md">
        {slide.description}
      </p>
    </div>
  )
}
