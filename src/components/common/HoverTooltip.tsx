// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useRef, useCallback, useEffect } from 'react'
import { createPortal } from 'react-dom'

interface HoverTooltipProps {
  text: string
  maxLength: number
  children: React.ReactNode
}

const VIEWPORT_PADDING = 12

export function HoverTooltip({ text, maxLength, children }: HoverTooltipProps) {
  const [visible, setVisible] = useState(false)
  const [coords, setCoords] = useState({ top: 0, left: 0 })
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const triggerRef = useRef<HTMLSpanElement>(null)
  const tooltipRef = useRef<HTMLSpanElement>(null)

  const show = useCallback(() => {
    timerRef.current = setTimeout(() => setVisible(true), 250)
  }, [])

  const hide = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = null
    setVisible(false)
  }, [])

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  // Position the tooltip once it becomes visible
  useEffect(() => {
    if (!visible || !triggerRef.current) return

    const rect = triggerRef.current.getBoundingClientRect()
    let left = rect.left
    const top = rect.bottom + 4

    // After first paint, clamp to viewport if overflowing right
    requestAnimationFrame(() => {
      if (tooltipRef.current) {
        const tw = tooltipRef.current.offsetWidth
        const maxLeft = window.innerWidth - tw - VIEWPORT_PADDING
        if (left > maxLeft) left = Math.max(VIEWPORT_PADDING, maxLeft)
        setCoords({ top, left })
      }
    })

    setCoords({ top, left })
  }, [visible])

  if (text.length <= maxLength) {
    return <>{children}</>
  }

  return (
    <span
      ref={triggerRef}
      onMouseEnter={show}
      onMouseLeave={hide}
      onMouseDown={hide}
    >
      {children}
      {visible &&
        createPortal(
          <span
            ref={tooltipRef}
            role="tooltip"
            className="fixed z-[9999] max-w-sm
                       bg-gray-900 text-white text-xs rounded-lg px-3 py-2
                       shadow-lg leading-relaxed whitespace-pre-line
                       pointer-events-none animate-fade-in"
            style={{ top: coords.top, left: coords.left }}
          >
            {text}
          </span>,
          document.body,
        )}
    </span>
  )
}
