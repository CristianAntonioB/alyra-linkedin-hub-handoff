// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Hook Library Component (Phase 5)
 *
 * Browse and search proven hooks from the database.
 */

import { useState } from 'react'
import { Search, Copy, Check, Sparkles, TrendingUp } from 'lucide-react'
import { useHookTemplates, useHookCategories, incrementHookUsage } from '@/hooks/useAI'
import type { HookTemplate } from '@/lib/types'

interface HookLibraryProps {
  onSelect?: (hook: string) => void
}

const categoryLabels: Record<string, string> = {
  contrarian: 'Contrarian',
  creative: 'Creative',
  story: 'Story',
  statistic: 'Statistic',
  question: 'Question',
  success: 'Success',
  viral: 'Viral',
  vulnerability: 'Vulnerability',
  bold_claim: 'Bold Claim',
  list: 'List',
  confession: 'Confession',
  prediction: 'Prediction',
  challenge: 'Challenge',
  curiosity: 'Curiosity',
}

const categoryColors: Record<string, string> = {
  contrarian: 'bg-red-100 text-red-700',
  creative: 'bg-fuchsia-100 text-fuchsia-700',
  story: 'bg-blue-100 text-blue-700',
  statistic: 'bg-green-100 text-green-700',
  question: 'bg-purple-100 text-purple-700',
  success: 'bg-emerald-100 text-emerald-700',
  viral: 'bg-rose-100 text-rose-700',
  vulnerability: 'bg-violet-100 text-violet-700',
  bold_claim: 'bg-orange-100 text-orange-700',
  list: 'bg-teal-100 text-teal-700',
  confession: 'bg-pink-100 text-pink-700',
  prediction: 'bg-indigo-100 text-indigo-700',
  challenge: 'bg-amber-100 text-amber-700',
  curiosity: 'bg-cyan-100 text-cyan-700',
}

export function HookLibrary({ onSelect }: HookLibraryProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const { templates, loading } = useHookTemplates({
    category: selectedCategory,
    isActive: true,
  })
  const { categories } = useHookCategories()

  // Filter by search query
  const filteredTemplates = templates.filter(
    t =>
      t.template_text.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.example_usage?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleCopy = async (template: HookTemplate) => {
    await navigator.clipboard.writeText(template.template_text)
    setCopiedId(template.id)
    await incrementHookUsage(template.id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleSelect = async (template: HookTemplate) => {
    if (onSelect) {
      onSelect(template.template_text)
      await incrementHookUsage(template.id)
    }
  }

  return (
    <div className="space-y-4">
      {/* Search and filter */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search hooks..."
            className="w-full pl-10 pr-4 py-2.5 bg-white/80 backdrop-blur-sm border border-white/60 rounded-xl shadow-sm focus:ring-2 focus:ring-primary/20 focus:border-primary focus:shadow-glow-brand transition-all duration-200"
          />
        </div>
      </div>

      {/* Category filters */}
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => setSelectedCategory(null)}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${
            selectedCategory === null
              ? 'bg-gradient-brand text-white shadow-sm'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          All
        </button>
        {categories.map(category => (
          <button
            key={category}
            onClick={() => setSelectedCategory(category)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${
              selectedCategory === category
                ? 'bg-gradient-brand text-white shadow-sm'
                : `${categoryColors[category] || 'bg-gray-100 text-gray-600'} hover:opacity-80`
            }`}
          >
            {categoryLabels[category] || category}
          </button>
        ))}
      </div>

      {/* Templates list */}
      {loading ? (
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
        </div>
      ) : filteredTemplates.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <Sparkles className="h-8 w-8 mx-auto mb-2 text-gray-300" />
          <p>No hooks found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTemplates.map(template => (
            <HookCard
              key={template.id}
              template={template}
              copied={copiedId === template.id}
              onCopy={() => handleCopy(template)}
              onSelect={onSelect ? () => handleSelect(template) : undefined}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function HookCard({
  template,
  copied,
  onCopy,
  onSelect,
}: {
  template: HookTemplate
  copied: boolean
  onCopy: () => void
  onSelect?: () => void
}) {
  const cat = template.category.toLowerCase()
  return (
    <div className="p-4 bg-white/80 backdrop-blur-sm rounded-xl border border-white/60 shadow-card hover:shadow-card-hover hover:border-gray-200/80 transition-all duration-300">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          {/* Category badge */}
          <span
            className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium mb-2 ${
              categoryColors[cat] || 'bg-gray-100 text-gray-600'
            }`}
          >
            {categoryLabels[cat] || template.category}
          </span>

          {/* Template text */}
          <p className="text-gray-900 font-medium mb-1">{template.template_text}</p>

          {/* Example */}
          {template.example_usage && (
            <p className="text-sm text-gray-500 italic">&ldquo;{template.example_usage}&rdquo;</p>
          )}

          {/* Usage stats */}
          <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
            <span className="flex items-center gap-1">
              <TrendingUp className="h-3 w-3" />
              Used {template.times_used} times
            </span>
            {template.performance_score && (
              <span>Score: {(template.performance_score * 100).toFixed(0)}%</span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={onCopy}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            title="Copy to clipboard"
          >
            {copied ? (
              <Check className="h-4 w-4 text-green-500" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
          </button>
          {onSelect && (
            <button
              onClick={onSelect}
              className="px-3 py-1.5 text-sm font-medium text-white bg-gradient-brand rounded-lg shadow-sm hover:shadow-glow-brand hover:opacity-90 transition-all duration-200"
            >
              Use
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
