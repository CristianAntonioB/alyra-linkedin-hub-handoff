// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useMemo } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { KnowledgeBaseItem } from '@/lib/types'

interface KBTagFilterProps {
  items: KnowledgeBaseItem[]
  selectedTags: string[]
  onTagsChange: (tags: string[]) => void
}

export function KBTagFilter({ items, selectedTags, onTagsChange }: KBTagFilterProps) {
  const uniqueTags = useMemo(() => {
    const tagSet = new Set<string>()
    for (const item of items) {
      for (const tag of item.tags) {
        tagSet.add(tag)
      }
    }
    return Array.from(tagSet).sort()
  }, [items])

  if (uniqueTags.length === 0) return null

  const toggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      onTagsChange(selectedTags.filter((t) => t !== tag))
    } else {
      onTagsChange([...selectedTags, tag])
    }
  }

  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1">
      {uniqueTags.map((tag) => {
        const isActive = selectedTags.includes(tag)
        return (
          <button
            key={tag}
            onClick={() => toggleTag(tag)}
            className={cn(
              'shrink-0 text-xs font-medium px-2.5 py-1 rounded-full transition-colors',
              isActive
                ? 'bg-primary-100 text-primary-700'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            )}
          >
            {tag}
          </button>
        )
      })}

      {selectedTags.length > 0 && (
        <button
          onClick={() => onTagsChange([])}
          className="shrink-0 inline-flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-gray-700 px-2 py-1 transition-colors"
        >
          <X className="h-3 w-3" />
          Clear
        </button>
      )}
    </div>
  )
}
