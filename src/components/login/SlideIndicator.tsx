// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { cn } from '@/lib/utils'

interface SlideIndicatorProps {
  totalSlides: number
  activeIndex: number
  onSelect: (index: number) => void
  isPaused: boolean
}

export function SlideIndicator({ totalSlides, activeIndex, onSelect, isPaused }: SlideIndicatorProps) {
  return (
    <div className="flex items-center gap-1.5">
      {Array.from({ length: totalSlides }).map((_, i) => (
        <button
          key={i}
          onClick={() => onSelect(i)}
          aria-label={`Go to slide ${i + 1}`}
          className={cn(
            'h-1.5 rounded-full transition-all duration-300 relative overflow-hidden',
            i === activeIndex ? 'w-6 bg-white/40' : 'w-1.5 bg-white/20 hover:bg-white/30',
          )}
        >
          {i === activeIndex && (
            <div
              className={cn(
                'absolute inset-0 rounded-full bg-white/90 origin-left',
                !isPaused && 'animate-progress-fill',
              )}
              style={isPaused ? { transform: 'scaleX(0.5)' } : undefined}
            />
          )}
        </button>
      ))}
    </div>
  )
}
