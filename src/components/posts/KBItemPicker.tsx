// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Knowledge Base Item Picker
 *
 * Compact inline dropdown for selecting KB items to provide
 * as context to the AI Assistant panel. Shows a searchable,
 * scrollable list with checkboxes and type icons.
 */

import { useState } from 'react'
import { BookOpen, FileText, Image, File, Link2, Search, ChevronDown, ChevronUp, Sparkles } from 'lucide-react'
import type { KnowledgeBaseItem, KBItemType } from '@/lib/types'

interface KBItemPickerProps {
  selectedItems: KnowledgeBaseItem[]
  onSelectionChange: (items: KnowledgeBaseItem[]) => void
  items: KnowledgeBaseItem[]
  loading: boolean
  compact?: boolean
}

function getTypeIcon(itemType: KBItemType) {
  switch (itemType) {
    case 'text':
      return <FileText className="h-3.5 w-3.5 text-gray-400 shrink-0" />
    case 'image':
      return <Image className="h-3.5 w-3.5 text-gray-400 shrink-0" />
    case 'file':
      return <File className="h-3.5 w-3.5 text-gray-400 shrink-0" />
    case 'link':
      return <Link2 className="h-3.5 w-3.5 text-gray-400 shrink-0" />
    default:
      return <FileText className="h-3.5 w-3.5 text-gray-400 shrink-0" />
  }
}

export function KBItemPicker({ selectedItems, onSelectionChange, items, loading, compact }: KBItemPickerProps) {
  const [open, setOpen] = useState(compact === true)
  const [search, setSearch] = useState('')
  const [swipeOnly, setSwipeOnly] = useState(false)

  const selectedIds = new Set(selectedItems.map(i => i.id))

  const filteredItems = (() => {
    let result = items
    if (swipeOnly) {
      result = result.filter(item => item.is_swipe_file)
    }
    if (search.trim()) {
      result = result.filter(item =>
        item.title.toLowerCase().includes(search.toLowerCase())
      )
    }
    return result
  })()

  const toggleItem = (item: KnowledgeBaseItem) => {
    if (selectedIds.has(item.id)) {
      onSelectionChange(selectedItems.filter(i => i.id !== item.id))
    } else {
      onSelectionChange([...selectedItems, item])
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors w-full"
      >
        <BookOpen className="h-3.5 w-3.5" />
        <span className="flex-1 text-left">Select context</span>
        {selectedItems.length > 0 && (
          <span className="px-1.5 py-0.5 text-xs font-medium bg-amber-100 text-amber-700 rounded">
            {selectedItems.length}
          </span>
        )}
        {open ? (
          <ChevronUp className="h-3.5 w-3.5 text-gray-400" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5 text-gray-400" />
        )}
      </button>

      {open && (
        <div className="mt-2 bg-white rounded-lg border border-gray-200 overflow-hidden">
          {/* Search + swipe filter */}
          <div className="p-2 border-b border-gray-100 space-y-1.5">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search items..."
                className="w-full pl-7 pr-2 py-1.5 text-xs border border-gray-200 rounded-md focus:ring-1 focus:ring-amber-300 focus:border-amber-300"
              />
            </div>
            <button
              type="button"
              onClick={() => setSwipeOnly(!swipeOnly)}
              className={`flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md transition-colors ${
                swipeOnly
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-gray-50 text-gray-500 hover:bg-gray-100'
              }`}
            >
              <Sparkles className="h-3 w-3" />
              Swipe file only
            </button>
          </div>

          {/* Item list */}
          <div className="max-h-48 overflow-y-auto">
            {loading ? (
              <div className="p-3 space-y-2">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-6 bg-gray-200 rounded animate-pulse" />
                ))}
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="p-3 text-xs text-gray-400 text-center">
                {search.trim() ? 'No items match your search' : 'No knowledge base items yet'}
              </div>
            ) : (
              filteredItems.map(item => (
                <label
                  key={item.id}
                  className="flex items-center gap-2 px-3 py-2 hover:bg-gray-50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selectedIds.has(item.id)}
                    onChange={() => toggleItem(item)}
                    className="h-3.5 w-3.5 rounded border-gray-300 text-amber-500 focus:ring-amber-300"
                  />
                  {getTypeIcon(item.item_type)}
                  <span className="text-xs text-gray-700 truncate" title={item.title}>{item.title}</span>
                </label>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
