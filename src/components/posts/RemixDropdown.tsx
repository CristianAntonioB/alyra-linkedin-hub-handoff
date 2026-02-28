// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useRef, useEffect } from 'react'
import { Lightbulb, Mic, ArrowLeftRight, Microscope, Zap } from 'lucide-react'
import { REMIX_MODES, type RemixMode } from '@/services/ai/remixService'

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Lightbulb,
  Mic,
  ArrowLeftRight,
  Microscope,
  Zap,
}

interface RemixDropdownProps {
  isOpen: boolean
  onClose: () => void
  onSelect: (mode: RemixMode) => void
}

export default function RemixDropdown({ isOpen, onClose, onSelect }: RemixDropdownProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isOpen) return

    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose()
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div
      ref={ref}
      className="absolute right-0 top-full mt-1 z-50 w-72 bg-white rounded-xl shadow-lg border border-gray-200 py-1"
    >
      <div className="px-3 py-2 border-b border-gray-100">
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">
          Choose remix style
        </p>
      </div>
      {REMIX_MODES.map((mode) => {
        const Icon = ICON_MAP[mode.icon]
        return (
          <button
            key={mode.id}
            type="button"
            onClick={() => {
              onSelect(mode.id)
              onClose()
            }}
            className="w-full flex items-start gap-3 px-3 py-2.5 text-left hover:bg-gray-50 transition-colors duration-150"
          >
            {Icon && (
              <div className="flex-shrink-0 mt-0.5 h-7 w-7 rounded-lg bg-accent-50 flex items-center justify-center">
                <Icon className="h-4 w-4 text-accent-600" />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-medium text-gray-900">{mode.label}</p>
              <p className="text-xs text-gray-500">{mode.description}</p>
            </div>
          </button>
        )
      })}
    </div>
  )
}
