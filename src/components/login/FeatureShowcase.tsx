// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useEffect, useCallback } from 'react'
import { cn } from '@/lib/utils'
import { ShowcaseSlideCard } from './ShowcaseSlideCard'
import { SlideIndicator } from './SlideIndicator'
import { SHOWCASE_SLIDES } from './loginShowcaseData'

const SLIDE_DURATION = 6000

export function FeatureShowcase() {
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)

  useEffect(() => {
    if (isPaused) return
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SHOWCASE_SLIDES.length)
    }, SLIDE_DURATION)
    return () => clearInterval(timer)
  }, [isPaused, activeIndex])

  const handleSelect = useCallback((index: number) => {
    setActiveIndex(index)
  }, [])

  return (
    <div
      className="w-full"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="relative min-h-[280px]">
        {SHOWCASE_SLIDES.map((slide, index) => (
          <div
            key={slide.id}
            className={cn(
              'transition-all duration-600 ease-[cubic-bezier(0.16,1,0.3,1)]',
              index === 0 ? 'relative' : 'absolute inset-0',
              index === activeIndex
                ? 'opacity-100 translate-y-0 scale-100'
                : 'opacity-0 translate-y-3 scale-[0.98] pointer-events-none',
            )}
          >
            <ShowcaseSlideCard slide={slide} />
          </div>
        ))}
      </div>

      <div className="mt-6">
        <SlideIndicator
          totalSlides={SHOWCASE_SLIDES.length}
          activeIndex={activeIndex}
          onSelect={handleSelect}
          isPaused={isPaused}
        />
      </div>
    </div>
  )
}
