// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useRef, useEffect } from 'react'
import { Calendar } from 'lucide-react'
import { cn } from '@/lib/utils'
import { CURATED_ICONS } from '@/lib/iconMap'

interface IconPickerProps {
  value: string
  onChange: (iconName: string) => void
}

export function IconPicker({ value, onChange }: IconPickerProps) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const CurrentIcon = CURATED_ICONS[value] ?? Calendar

  useEffect(() => {
    if (!open) return
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open])

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={cn(
          'flex items-center justify-center w-9 h-9 rounded-lg border transition-colors',
          open
            ? 'border-primary-400 bg-primary-50'
            : 'border-gray-200 bg-white hover:border-primary-300 hover:bg-primary-50/50'
        )}
      >
        <CurrentIcon className="w-4 h-4 text-gray-700" />
      </button>

      {open && (
        <div className="absolute z-20 mt-1 p-2 bg-white border border-gray-200 rounded-lg shadow-lg grid grid-cols-6 gap-1 w-56">
          {Object.entries(CURATED_ICONS).map(([name, Icon]) => (
            <button
              key={name}
              type="button"
              onClick={() => { onChange(name); setOpen(false) }}
              title={name}
              className={cn(
                'p-2 rounded-md transition-colors',
                value === name
                  ? 'bg-primary-100 ring-1 ring-primary-400'
                  : 'hover:bg-gray-100'
              )}
            >
              <Icon className="w-4 h-4 text-gray-700" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
