// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useRef, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { Clock, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
const MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]
const ITEM_HEIGHT = 30
const VISIBLE_COUNT = 7
const CONTAINER_HEIGHT = ITEM_HEIGHT * VISIBLE_COUNT

function parse24to12(time: string): { hour12: number; minute: number; ampm: 'AM' | 'PM' } {
  const [h, m] = time.split(':').map(Number)
  const hour24 = isNaN(h) ? 9 : h
  const minute = isNaN(m) ? 0 : m
  return { hour12: hour24 % 12 || 12, minute, ampm: hour24 >= 12 ? 'PM' : 'AM' }
}

function to24(hour12: number, minute: number, ampm: 'AM' | 'PM'): string {
  let h = hour12 % 12
  if (ampm === 'PM') h += 12
  return `${String(h).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

interface ScrollTimePickerProps {
  value: string
  onChange: (time: string) => void
  className?: string
  id?: string
  disabled?: boolean
}

export function ScrollTimePicker({ value, onChange, className, id, disabled }: ScrollTimePickerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [position, setPosition] = useState({ top: 0, left: 0 })
  const triggerRef = useRef<HTMLButtonElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)
  const hoursRef = useRef<HTMLDivElement>(null)
  const minutesRef = useRef<HTMLDivElement>(null)

  const { hour12, minute, ampm } = parse24to12(value)
  const displayText = `${String(hour12).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${ampm}`

  // Click-outside: close if click is outside both trigger and popover
  useEffect(() => {
    if (!isOpen) return
    function handleMouseDown(e: MouseEvent) {
      const target = e.target as Node
      if (triggerRef.current?.contains(target)) return
      if (popoverRef.current?.contains(target)) return
      setIsOpen(false)
    }
    document.addEventListener('mousedown', handleMouseDown)
    return () => document.removeEventListener('mousedown', handleMouseDown)
  }, [isOpen])

  // Position the portal popover below the trigger
  useEffect(() => {
    if (!isOpen || !triggerRef.current) return
    const rect = triggerRef.current.getBoundingClientRect()
    setPosition({ top: rect.bottom + 4, left: rect.left })
  }, [isOpen])

  // Auto-scroll to selected values when popover opens
  useEffect(() => {
    if (!isOpen) return
    requestAnimationFrame(() => {
      if (hoursRef.current) {
        const idx = HOURS.indexOf(hour12)
        hoursRef.current.scrollTo({ top: Math.max(0, idx * ITEM_HEIGHT), behavior: 'instant' as ScrollBehavior })
      }
      if (minutesRef.current) {
        const idx = MINUTES.indexOf(minute)
        minutesRef.current.scrollTo({ top: Math.max(0, idx * ITEM_HEIGHT), behavior: 'instant' as ScrollBehavior })
      }
    })
  }, [isOpen, hour12, minute])

  const handleHourSelect = useCallback((h: number) => {
    onChange(to24(h, minute, ampm))
  }, [minute, ampm, onChange])

  const handleMinuteSelect = useCallback((m: number) => {
    onChange(to24(hour12, m, ampm))
  }, [hour12, ampm, onChange])

  const handleAmpmSelect = useCallback((period: 'AM' | 'PM') => {
    onChange(to24(hour12, minute, period))
  }, [hour12, minute, onChange])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setIsOpen(false)
      triggerRef.current?.focus()
    }
  }, [])

  return (
    <div className={cn('relative', className)}>
      <button
        ref={triggerRef}
        type="button"
        id={id}
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        className={cn(
          'w-full px-3 py-2.5 bg-white border border-gray-200 rounded-lg text-sm shadow-sm',
          'flex items-center gap-2 text-left',
          'hover:border-gray-300 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400',
          'transition-all duration-150',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
      >
        <Clock className="h-4 w-4 text-gray-400 shrink-0" />
        <span className="flex-1 text-gray-900">{displayText}</span>
        <ChevronDown className={cn('h-4 w-4 text-gray-400 transition-transform', isOpen && 'rotate-180')} />
      </button>

      {isOpen && createPortal(
        <div
          ref={popoverRef}
          className="fixed z-[9999] bg-white rounded-xl border border-gray-200 shadow-card-elevated animate-scale-in"
          style={{ top: position.top, left: position.left }}
          onKeyDown={handleKeyDown}
        >
          <div className="flex p-2 gap-1">
            {/* Hours column */}
            <div
              ref={hoursRef}
              role="listbox"
              aria-label="Hours"
              className="overflow-y-auto w-14 [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:bg-gray-300 [&::-webkit-scrollbar-thumb]:rounded-full"
              style={{ height: CONTAINER_HEIGHT, scrollbarWidth: 'thin' }}
            >

              {HOURS.map((h) => (
                <button
                  key={h}
                  type="button"
                  role="option"
                  aria-selected={h === hour12}
                  onClick={() => handleHourSelect(h)}
                  className={cn(
                    'w-full text-center text-sm rounded-md transition-colors duration-100',
                    h === hour12
                      ? 'bg-primary-500 text-white font-semibold'
                      : 'text-gray-600 hover:bg-gray-100'
                  )}
                  style={{ height: ITEM_HEIGHT, lineHeight: `${ITEM_HEIGHT}px` }}
                >
                  {String(h).padStart(2, '0')}
                </button>
              ))}

            </div>

            <div className="w-px bg-gray-200 my-2" />

            {/* Minutes column */}
            <div
              ref={minutesRef}
              role="listbox"
              aria-label="Minutes"
              className="overflow-y-auto w-14 [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:bg-gray-300 [&::-webkit-scrollbar-thumb]:rounded-full"
              style={{ height: CONTAINER_HEIGHT, scrollbarWidth: 'thin' }}
            >

              {MINUTES.map((m) => (
                <button
                  key={m}
                  type="button"
                  role="option"
                  aria-selected={m === minute}
                  onClick={() => handleMinuteSelect(m)}
                  className={cn(
                    'w-full text-center text-sm rounded-md transition-colors duration-100',
                    m === minute
                      ? 'bg-primary-500 text-white font-semibold'
                      : 'text-gray-600 hover:bg-gray-100'
                  )}
                  style={{ height: ITEM_HEIGHT, lineHeight: `${ITEM_HEIGHT}px` }}
                >
                  {String(m).padStart(2, '0')}
                </button>
              ))}

            </div>

            <div className="w-px bg-gray-200 my-2" />

            {/* AM/PM column */}
            <div
              role="listbox"
              aria-label="AM or PM"
              className="flex flex-col justify-center gap-1 px-1"
            >
              {(['AM', 'PM'] as const).map((period) => (
                <button
                  key={period}
                  type="button"
                  role="option"
                  aria-selected={period === ampm}
                  onClick={() => handleAmpmSelect(period)}
                  className={cn(
                    'px-3 py-1.5 text-sm rounded-lg transition-colors duration-100',
                    period === ampm
                      ? 'bg-primary-500 text-white font-semibold'
                      : 'text-gray-600 hover:bg-gray-100'
                  )}
                >
                  {period}
                </button>
              ))}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
