// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useRef, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { format, subDays, startOfMonth, endOfMonth, subMonths } from 'date-fns'
import { Calendar, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

export type DateRange = {
  from: Date
  to: Date
}

export type PresetRange = {
  label: string
  getValue: () => DateRange
}

const defaultPresets: PresetRange[] = [
  {
    label: 'Last 7 days',
    getValue: () => ({
      from: subDays(new Date(), 7),
      to: new Date(),
    }),
  },
  {
    label: 'Last 30 days',
    getValue: () => ({
      from: subDays(new Date(), 30),
      to: new Date(),
    }),
  },
  {
    label: 'Last 90 days',
    getValue: () => ({
      from: subDays(new Date(), 90),
      to: new Date(),
    }),
  },
  {
    label: 'This month',
    getValue: () => ({
      from: startOfMonth(new Date()),
      to: endOfMonth(new Date()),
    }),
  },
  {
    label: 'Last month',
    getValue: () => ({
      from: startOfMonth(subMonths(new Date(), 1)),
      to: endOfMonth(subMonths(new Date(), 1)),
    }),
  },
  {
    label: 'All time',
    getValue: () => ({
      from: new Date('2020-01-01'),
      to: new Date(),
    }),
  },
]

interface DateRangePickerProps {
  value: DateRange
  onChange: (range: DateRange) => void
  presets?: PresetRange[]
  className?: string
}

export function DateRangePicker({
  value,
  onChange,
  presets = defaultPresets,
  className,
}: DateRangePickerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [selectedPreset, setSelectedPreset] = useState<string>('Last 30 days')
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [dropdownPos, setDropdownPos] = useState({ top: 0, right: 0 })

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return
    const rect = triggerRef.current.getBoundingClientRect()
    setDropdownPos({
      top: rect.bottom + 8,
      right: window.innerWidth - rect.right,
    })
  }, [])

  useEffect(() => {
    if (!isOpen) return
    updatePosition()

    window.addEventListener('scroll', updatePosition, true)
    window.addEventListener('resize', updatePosition)
    return () => {
      window.removeEventListener('scroll', updatePosition, true)
      window.removeEventListener('resize', updatePosition)
    }
  }, [isOpen, updatePosition])

  const handlePresetSelect = (preset: PresetRange) => {
    setSelectedPreset(preset.label)
    onChange(preset.getValue())
    setIsOpen(false)
  }

  const formatRange = (range: DateRange) => {
    if (selectedPreset !== 'Custom') {
      return selectedPreset
    }
    return `${format(range.from, 'MMM d, yyyy')} - ${format(range.to, 'MMM d, yyyy')}`
  }

  return (
    <div className={cn('relative', className)}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
      >
        <Calendar className="h-4 w-4 text-gray-400" />
        <span>{formatRange(value)}</span>
        <ChevronDown className={cn('h-4 w-4 text-gray-400 transition-transform', isOpen && 'rotate-180')} />
      </button>

      {isOpen && createPortal(
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />

          {/* Dropdown */}
          <div
            className="fixed z-50 w-64 rounded-xl border border-gray-200 bg-white shadow-xl"
            style={{ top: dropdownPos.top, right: dropdownPos.right }}
          >
            <div className="p-2">
              {presets.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => handlePresetSelect(preset)}
                  className={cn(
                    'w-full rounded-lg px-3 py-2 text-left text-sm transition-colors',
                    selectedPreset === preset.label
                      ? 'bg-primary-50 text-primary-700 font-medium'
                      : 'text-gray-700 hover:bg-gray-50'
                  )}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Custom date inputs */}
            <div className="border-t border-gray-100 p-3">
              <p className="mb-2 text-xs font-medium text-gray-500">Custom range</p>
              <div className="flex flex-col gap-2">
                <input
                  type="date"
                  value={format(value.from, 'yyyy-MM-dd')}
                  onChange={(e) => {
                    const newFrom = new Date(e.target.value)
                    if (!isNaN(newFrom.getTime())) {
                      setSelectedPreset('Custom')
                      onChange({ ...value, from: newFrom })
                    }
                  }}
                  className="w-full rounded-lg border border-gray-200 px-2 py-1.5 text-xs focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                />
                <input
                  type="date"
                  value={format(value.to, 'yyyy-MM-dd')}
                  onChange={(e) => {
                    const newTo = new Date(e.target.value)
                    if (!isNaN(newTo.getTime())) {
                      setSelectedPreset('Custom')
                      onChange({ ...value, to: newTo })
                    }
                  }}
                  className="w-full rounded-lg border border-gray-200 px-2 py-1.5 text-xs focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                />
              </div>
            </div>
          </div>
        </>,
        document.body
      )}
    </div>
  )
}
