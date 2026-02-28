// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Framework Picker (Phase 28)
 *
 * Modal component for selecting a post framework (AIDA, PAS, Story, etc.).
 * Shows framework cards grouped by category with descriptions and effectiveness notes.
 */

import { useState } from 'react'
import { X, Layers, Check } from 'lucide-react'
import { usePostFrameworks } from '@/hooks/usePostFrameworks'
import type { PostFramework } from '@/lib/types'

interface FrameworkPickerProps {
  isOpen: boolean
  onClose: () => void
  onSelect: (framework: PostFramework | null) => void
  selectedFrameworkId?: string | null
}

const CATEGORIES = [
  { key: 'all', label: 'All' },
  { key: 'persuasion', label: 'Persuasion' },
  { key: 'storytelling', label: 'Storytelling' },
  { key: 'educational', label: 'Educational' },
  { key: 'engagement', label: 'Engagement' },
  { key: 'authority', label: 'Authority' },
]

export function FrameworkPicker({ isOpen, onClose, onSelect, selectedFrameworkId }: FrameworkPickerProps) {
  const { frameworks, loading } = usePostFrameworks()
  const [activeCategory, setActiveCategory] = useState('all')

  if (!isOpen) return null

  const filtered = activeCategory === 'all'
    ? frameworks
    : frameworks.filter(f => f.category === activeCategory)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-amber-500" />
            <h2 className="text-lg font-semibold text-gray-900">Post Framework</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Category Tabs */}
        <div className="px-6 py-3 border-b border-gray-100">
          <div className="flex gap-2 flex-wrap">
            {CATEGORIES.map(cat => (
              <button
                key={cat.key}
                type="button"
                onClick={() => setActiveCategory(cat.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                  activeCategory === cat.key
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Framework Grid */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-24 bg-gray-100 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {/* None option */}
              <button
                type="button"
                onClick={() => {
                  onSelect(null)
                  onClose()
                }}
                className={`w-full text-left p-4 rounded-xl border-2 transition-colors ${
                  !selectedFrameworkId
                    ? 'border-amber-300 bg-amber-50'
                    : 'border-gray-200 hover:border-gray-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900 text-sm">No Framework</p>
                    <p className="text-xs text-gray-500 mt-0.5">Write freely without a structured template</p>
                  </div>
                  {!selectedFrameworkId && <Check className="h-4 w-4 text-amber-600" />}
                </div>
              </button>

              {filtered.map(framework => {
                const isSelected = selectedFrameworkId === framework.id
                const sectionNames = framework.structure.map(s => s.section).join(' → ')

                return (
                  <button
                    key={framework.id}
                    type="button"
                    onClick={() => {
                      onSelect(framework)
                      onClose()
                    }}
                    className={`w-full text-left p-4 rounded-xl border-2 transition-colors ${
                      isSelected
                        ? 'border-amber-300 bg-amber-50'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-gray-900 text-sm">{framework.name}</p>
                          <span className="px-1.5 py-0.5 text-[10px] font-medium bg-gray-100 text-gray-500 rounded capitalize">
                            {framework.category}
                          </span>
                        </div>
                        <p className="text-xs text-gray-600 mt-0.5">{framework.description}</p>
                        <p className="text-[11px] text-amber-600 mt-1.5 font-medium">{sectionNames}</p>
                        {framework.effectiveness && (
                          <p className="text-[11px] text-gray-400 mt-1 italic">{framework.effectiveness}</p>
                        )}
                      </div>
                      {isSelected && <Check className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />}
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
