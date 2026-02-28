// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Framework Guide (Phase 28)
 *
 * Collapsible panel shown in the editor when a framework is selected.
 * Displays each section with its placeholder and guidance.
 */

import { useState } from 'react'
import { Layers, ChevronDown, ChevronUp, Info } from 'lucide-react'
import type { PostFramework } from '@/lib/types'

interface FrameworkGuideProps {
  framework: PostFramework
  onClear: () => void
}

export function FrameworkGuide({ framework, onClear }: FrameworkGuideProps) {
  const [isExpanded, setIsExpanded] = useState(true)

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-xl">
      {/* Header */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => setIsExpanded(!isExpanded)}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setIsExpanded(!isExpanded) } }}
        className="w-full flex items-center justify-between px-4 py-2.5 cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-amber-600" />
          <span className="text-sm font-medium text-amber-800">{framework.name}</span>
          <span className="text-xs text-amber-600">{framework.description}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={e => {
              e.stopPropagation()
              onClear()
            }}
            className="text-xs text-amber-500 hover:text-amber-700 underline"
          >
            Clear
          </button>
          {isExpanded ? (
            <ChevronUp className="h-4 w-4 text-amber-500" />
          ) : (
            <ChevronDown className="h-4 w-4 text-amber-500" />
          )}
        </div>
      </div>

      {/* Sections */}
      {isExpanded && (
        <div className="px-4 pb-3 space-y-2">
          {framework.structure.map((section, index) => (
            <div key={index} className="bg-white rounded-lg p-3 border border-amber-100">
              <div className="flex items-center gap-2 mb-1">
                <span className="w-5 h-5 flex items-center justify-center bg-amber-100 text-amber-700 rounded text-[10px] font-bold">
                  {index + 1}
                </span>
                <span className="text-xs font-semibold text-gray-800">{section.section}</span>
              </div>
              <p className="text-[11px] text-gray-500 ml-7">{section.placeholder}</p>
              <div className="flex items-start gap-1 ml-7 mt-1">
                <Info className="h-3 w-3 text-amber-400 mt-0.5 flex-shrink-0" />
                <p className="text-[10px] text-amber-600">{section.guidance}</p>
              </div>
            </div>
          ))}

          {framework.effectiveness && (
            <p className="text-[10px] text-gray-400 italic px-1 pt-1">
              Why it works: {framework.effectiveness}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
