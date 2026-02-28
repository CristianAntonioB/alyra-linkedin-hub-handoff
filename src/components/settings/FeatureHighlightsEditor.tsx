// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import type { FeatureHighlight } from '@/lib/types'
import { IconPicker } from './IconPicker'
import { Plus, Trash2, ChevronUp, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

interface FeatureHighlightsEditorProps {
  highlights: FeatureHighlight[]
  onChange: (highlights: FeatureHighlight[]) => void
}

export function FeatureHighlightsEditor({ highlights, onChange }: FeatureHighlightsEditorProps) {
  const canAdd = highlights.length < 4
  const canRemove = highlights.length > 2

  const updateItem = (index: number, field: keyof FeatureHighlight, value: string) => {
    const updated = [...highlights]
    updated[index] = { ...updated[index], [field]: value }
    onChange(updated)
  }

  const addItem = () => {
    if (!canAdd) return
    onChange([...highlights, { icon: 'Sparkles', title: '', description: '' }])
  }

  const removeItem = (index: number) => {
    if (!canRemove) return
    onChange(highlights.filter((_, i) => i !== index))
  }

  const moveItem = (from: number, to: number) => {
    if (to < 0 || to >= highlights.length) return
    const updated = [...highlights]
    const [moved] = updated.splice(from, 1)
    updated.splice(to, 0, moved)
    onChange(updated)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-gray-700">
          Feature Highlights
        </label>
        <span className="text-xs text-gray-400">{highlights.length}/4 cards</span>
      </div>

      {highlights.map((item, index) => (
        <div key={index} className="flex items-start gap-2 p-3 border border-gray-200 rounded-lg bg-gray-50/50">
          {/* Reorder buttons */}
          <div className="flex flex-col gap-0.5 pt-0.5">
            <button
              type="button"
              onClick={() => moveItem(index, index - 1)}
              disabled={index === 0}
              className="p-0.5 text-gray-400 hover:text-gray-600 disabled:opacity-30 transition-colors"
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => moveItem(index, index + 1)}
              disabled={index === highlights.length - 1}
              className="p-0.5 text-gray-400 hover:text-gray-600 disabled:opacity-30 transition-colors"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Icon picker */}
          <IconPicker value={item.icon} onChange={(v) => updateItem(index, 'icon', v)} />

          {/* Title + Description */}
          <div className="flex-1 space-y-1.5">
            <input
              type="text"
              value={item.title}
              onChange={(e) => updateItem(index, 'title', e.target.value)}
              placeholder="Feature title"
              maxLength={50}
              className="w-full px-2 py-1 border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
            <input
              type="text"
              value={item.description}
              onChange={(e) => updateItem(index, 'description', e.target.value)}
              placeholder="Short description"
              maxLength={80}
              className="w-full px-2 py-1 border border-gray-200 rounded text-sm text-gray-600 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>

          {/* Delete */}
          <button
            type="button"
            onClick={() => removeItem(index)}
            disabled={!canRemove}
            className={cn(
              'p-1.5 rounded transition-colors mt-0.5',
              canRemove
                ? 'text-red-400 hover:text-red-600 hover:bg-red-50'
                : 'text-gray-300 cursor-not-allowed'
            )}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ))}

      {canAdd && (
        <button
          type="button"
          onClick={addItem}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-primary-600 bg-primary-50 border border-primary-200 rounded-lg hover:bg-primary-100 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Feature Card
        </button>
      )}
    </div>
  )
}
