// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Hook Template Gallery (Phase 28)
 *
 * Modal displaying 50+ hook templates organized by category tabs.
 * Each template shows the formula with [variables] highlighted,
 * example usage, and persuasion principle.
 */

import { useState, useMemo } from 'react'
import { X, Type, Search, Sparkles } from 'lucide-react'
import { useHookTemplates } from '@/hooks/useAI'
import type { HookTemplate } from '@/lib/types'

interface HookTemplateGalleryProps {
  isOpen: boolean
  onClose: () => void
  onSelectTemplate: (template: HookTemplate) => void
  onInsertHook: (hook: string) => void
}

const HOOK_CATEGORIES = [
  { key: 'all', label: 'All' },
  { key: 'Story', label: 'Story' },
  { key: 'Viral', label: 'Viral' },
  { key: 'Creative', label: 'Creative' },
  { key: 'Contrarian', label: 'Contrarian' },
  { key: 'Question', label: 'Question' },
  { key: 'Statistic', label: 'Statistic' },
  { key: 'Success', label: 'Success' },
  { key: 'Vulnerability', label: 'Vulnerability' },
]

function HighlightedFormula({ formula }: { formula: string }) {
  // Highlight [variables] in the formula
  const parts = formula.split(/(\[[^\]]+\])/g)
  return (
    <span>
      {parts.map((part, i) =>
        part.startsWith('[') && part.endsWith(']') ? (
          <span key={i} className="bg-amber-100 text-amber-700 px-0.5 rounded font-medium">
            {part}
          </span>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </span>
  )
}

export function HookTemplateGallery({
  isOpen,
  onClose,
  onSelectTemplate,
  onInsertHook,
}: HookTemplateGalleryProps) {
  const { templates, loading } = useHookTemplates()
  const [activeCategory, setActiveCategory] = useState('all')
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    let result = templates
    if (activeCategory !== 'all') {
      result = result.filter(t => t.category === activeCategory)
    }
    if (search.trim()) {
      const q = search.toLowerCase()
      result = result.filter(
        t =>
          t.template_text.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          (t.example_usage || '').toLowerCase().includes(q)
      )
    }
    // Sort by sort_order if available, then by category
    return result.sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
  }, [templates, activeCategory, search])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <Type className="h-5 w-5 text-amber-500" />
            <h2 className="text-lg font-semibold text-gray-900">Hook Templates</h2>
            <span className="text-xs text-gray-400">{filtered.length} templates</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search + Category Tabs */}
        <div className="px-6 py-3 border-b border-gray-100 space-y-3">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search templates..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-amber-200 focus:border-amber-300 outline-none"
            />
          </div>

          {/* Categories */}
          <div className="flex gap-1.5 flex-wrap">
            {HOOK_CATEGORIES.map(cat => (
              <button
                key={cat.key}
                type="button"
                onClick={() => setActiveCategory(cat.key)}
                className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors ${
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

        {/* Templates List */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-20 bg-gray-100 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center text-sm text-gray-400 py-8">
              No templates found for this filter.
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map(template => (
                <div
                  key={template.id}
                  className="bg-white border border-gray-200 rounded-xl p-4 hover:border-amber-200 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      {/* Category badge */}
                      <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] font-medium bg-gray-100 text-gray-500 rounded mb-1.5">
                        {template.category}
                      </span>

                      {/* Formula */}
                      <p className="text-sm text-gray-900">
                        {template.formula ? (
                          <HighlightedFormula formula={template.formula} />
                        ) : (
                          template.template_text
                        )}
                      </p>

                      {/* Example */}
                      {template.example_usage && (
                        <p className="text-xs text-gray-500 mt-1.5 italic">
                          e.g., &quot;{template.example_usage}&quot;
                        </p>
                      )}

                      {/* Persuasion principle */}
                      {template.persuasion_principle && (
                        <div className="flex items-start gap-1 mt-1.5">
                          <Sparkles className="h-3 w-3 text-amber-400 mt-0.5 flex-shrink-0" />
                          <p className="text-[10px] text-amber-600">{template.persuasion_principle}</p>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col gap-1.5 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => onInsertHook(template.template_text)}
                        className="px-2.5 py-1 text-xs font-medium text-amber-600 bg-amber-50 rounded-lg hover:bg-amber-100 transition-colors"
                      >
                        Use
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectTemplate(template)
                          onClose()
                        }}
                        className="px-2.5 py-1 text-xs font-medium text-gray-500 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                      >
                        AI fill
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
