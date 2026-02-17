import { useState, useRef, useCallback, useEffect } from 'react'

interface HoverTooltipProps {
  text: string
  maxLength: number
  children: React.ReactNode
}

export function HoverTooltip({ text, maxLength, children }: HoverTooltipProps) {
  const [visible, setVisible] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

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

  if (text.length <= maxLength) {
    return <>{children}</>
  }

  return (
    <span
      className="relative"
      onMouseEnter={show}
      onMouseLeave={hide}
      onMouseDown={hide}
    >
      {children}
      {visible && (
        <span
          role="tooltip"
          className="absolute left-0 top-full mt-1 z-40 max-w-sm
                     bg-gray-900 text-white text-xs rounded-lg px-3 py-2
                     shadow-lg leading-relaxed whitespace-pre-line
                     pointer-events-none animate-fade-in"
        >
          {text}
        </span>
      )}
    </span>
  )
}
