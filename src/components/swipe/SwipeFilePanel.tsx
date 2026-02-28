// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Swipe File Panel (Phase 28)
 *
 * Displays knowledge base items tagged as swipe file inspiration.
 * Shows source author, URL, and inspiration notes alongside the content.
 * Used as a sidebar panel on the KnowledgeBase page.
 */

import { useState, useMemo } from 'react'
import { Sparkles, ExternalLink, Search, User, StickyNote } from 'lucide-react'
import type { KnowledgeBaseItem } from '@/lib/types'

interface SwipeFilePanelProps {
  items: KnowledgeBaseItem[]
  loading: boolean
  onViewItem: (item: KnowledgeBaseItem) => void
}

export function SwipeFilePanel({ items, loading, onViewItem }: SwipeFilePanelProps) {
  const [search, setSearch] = useState('')

  const swipeItems = useMemo(() => {
    let result = items.filter(i => i.is_swipe_file)

    if (search.trim()) {
      const q = search.toLowerCase()
      result = result.filter(i =>
        i.title.toLowerCase().includes(q) ||
        i.source_author?.toLowerCase().includes(q) ||
        i.inspiration_notes?.toLowerCase().includes(q)
      )
    }

    return result
  }, [items, search])

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-28 bg-gray-100 rounded-xl animate-pulse" />
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search swipe file..."
          className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-300 focus:border-amber-300"
        />
      </div>

      {/* Items */}
      {swipeItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="h-12 w-12 rounded-full bg-amber-50 flex items-center justify-center mb-3">
            <Sparkles className="h-6 w-6 text-amber-400" />
          </div>
          <p className="text-sm font-medium text-gray-900 mb-1">No swipe file items</p>
          <p className="text-xs text-gray-500 max-w-xs">
            {search.trim()
              ? 'No items match your search.'
              : 'Mark knowledge base items as "swipe file" to collect writing inspiration here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {swipeItems.map(item => (
            <button
              key={item.id}
              onClick={() => onViewItem(item)}
              className="w-full text-left p-4 rounded-xl border border-gray-200 bg-white hover:border-amber-300 hover:bg-amber-50/30 transition-colors group"
            >
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <h4 className="text-sm font-medium text-gray-900 group-hover:text-amber-800 line-clamp-1">
                  {item.title}
                </h4>
                <Sparkles className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
              </div>

              {item.source_author && (
                <div className="flex items-center gap-1.5 mb-1">
                  <User className="h-3 w-3 text-gray-400" />
                  <span className="text-xs text-gray-500">{item.source_author}</span>
                </div>
              )}

              {item.source_url && (
                <div className="flex items-center gap-1.5 mb-1">
                  <ExternalLink className="h-3 w-3 text-gray-400" />
                  <span className="text-xs text-blue-500 truncate">{item.source_url}</span>
                </div>
              )}

              {item.inspiration_notes && (
                <div className="flex items-start gap-1.5 mt-2">
                  <StickyNote className="h-3 w-3 text-amber-400 mt-0.5 shrink-0" />
                  <p className="text-xs text-gray-600 line-clamp-2">{item.inspiration_notes}</p>
                </div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
