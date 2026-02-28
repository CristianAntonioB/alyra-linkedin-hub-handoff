// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { cn } from '@/lib/utils'

const FLOATING_SHAPES = [
  { size: 160, top: '-5%', left: '70%', delay: '0s', duration: '9s', opacity: 0.04, rounded: true },
  { size: 96, top: '60%', left: '-8%', delay: '2s', duration: '11s', opacity: 0.06, rounded: true },
  { size: 64, top: '30%', left: '85%', delay: '4s', duration: '7s', opacity: 0.05, rounded: false },
  { size: 120, top: '80%', left: '50%', delay: '1s', duration: '10s', opacity: 0.03, rounded: true },
  { size: 48, top: '15%', left: '20%', delay: '3s', duration: '8s', opacity: 0.07, rounded: false },
]

export function AmbientBackground() {
  return (
    <>
      {FLOATING_SHAPES.map((shape, i) => (
        <div
          key={i}
          className={cn(
            'absolute bg-white pointer-events-none',
            shape.rounded ? 'rounded-full' : 'rounded-2xl',
          )}
          style={{
            width: shape.size,
            height: shape.size,
            top: shape.top,
            left: shape.left,
            opacity: shape.opacity,
            animation: `float ${shape.duration} ease-in-out infinite`,
            animationDelay: shape.delay,
          }}
        />
      ))}
    </>
  )
}
