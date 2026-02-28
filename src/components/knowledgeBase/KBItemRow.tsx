// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  FileText, Image, Link2, File, Edit3, Trash2, MoreVertical,
  Star, Copy, Check, PenTool, ExternalLink,
} from 'lucide-react'
import { cn, formatDate } from '@/lib/utils'
import type { KnowledgeBaseItem, KBItemType } from '@/lib/types'

interface KBItemRowProps {
  item: KnowledgeBaseItem
  isFavorite: boolean
  onView: (item: KnowledgeBaseItem) => void
  onEdit: (item: KnowledgeBaseItem) => void
  onDelete: (item: KnowledgeBaseItem) => void
  onToggleFavorite: (itemId: string) => void
}

const typeIconMap: Record<KBItemType, typeof FileText> = {
  text: FileText,
  file: File,
  image: Image,
  link: Link2,
}

const typeColorMap: Record<KBItemType, string> = {
  text: 'text-blue-600',
  file: 'text-gray-600',
  image: 'text-green-600',
  link: 'text-purple-600',
}

function extractDomain(url: string): string | null {
  try {
    return new URL(url).hostname.replace('www.', '')
  } catch {
    return null
  }
}

export function KBItemRow({ item, isFavorite, onView, onEdit, onDelete, onToggleFavorite }: KBItemRowProps) {
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const TypeIcon = typeIconMap[item.item_type]

  useEffect(() => {
    if (!menuOpen) return
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [menuOpen])

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation()
    setMenuOpen(false)
    const text = item.content_text || item.description || item.title
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  const handleUseInPost = (e: React.MouseEvent) => {
    e.stopPropagation()
    setMenuOpen(false)
    navigate(`/content-tools?kbItemId=${item.id}`)
  }

  return (
    <div
      onClick={() => onView(item)}
      className="flex items-center gap-3 px-4 py-3 bg-white border border-gray-200 rounded-lg hover:border-primary/30 hover:shadow-sm cursor-pointer transition-all group"
    >
      {/* Star */}
      <button
        onClick={(e) => {
          e.stopPropagation()
          onToggleFavorite(item.id)
        }}
        className={cn(
          'shrink-0 p-0.5 rounded transition-colors',
          isFavorite
            ? 'text-amber-500 hover:text-amber-600'
            : 'text-gray-300 hover:text-amber-400 opacity-0 group-hover:opacity-100'
        )}
      >
        <Star className={cn('h-3.5 w-3.5', isFavorite && 'fill-current')} />
      </button>

      {/* Type icon */}
      <TypeIcon className={cn('h-4 w-4 shrink-0', typeColorMap[item.item_type])} />

      {/* Title + meta */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-medium text-gray-900 truncate">{item.title}</h3>
          {item.item_type === 'link' && item.content_text && (
            <span className="text-xs text-purple-500 flex items-center gap-1 shrink-0">
              <ExternalLink className="h-3 w-3" />
              {extractDomain(item.content_text)}
            </span>
          )}
        </div>
        {item.description && (
          <p className="text-xs text-gray-500 truncate">{item.description}</p>
        )}
      </div>

      {/* Tags (show max 2) */}
      {item.tags.length > 0 && (
        <div className="hidden lg:flex items-center gap-1 shrink-0">
          {item.tags.slice(0, 2).map((tag) => (
            <span key={tag} className="bg-gray-100 text-gray-500 text-[11px] px-1.5 py-0.5 rounded-full">
              {tag}
            </span>
          ))}
          {item.tags.length > 2 && (
            <span className="text-[11px] text-gray-400">+{item.tags.length - 2}</span>
          )}
        </div>
      )}

      {/* Date */}
      <span className="text-xs text-gray-400 shrink-0 hidden sm:block">{formatDate(item.created_at)}</span>

      {/* Copied indicator */}
      {copied && (
        <span className="text-xs text-green-600 flex items-center gap-0.5 shrink-0">
          <Check className="h-3 w-3" />
        </span>
      )}

      {/* Actions */}
      <div ref={menuRef} className="relative shrink-0">
        <button
          onClick={(e) => {
            e.stopPropagation()
            setMenuOpen((prev) => !prev)
          }}
          className="p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <MoreVertical className="h-4 w-4" />
        </button>

        {menuOpen && (
          <div className="absolute right-0 top-full mt-1 w-40 bg-white rounded-lg border border-gray-200 shadow-lg z-10 py-1">
            <button
              onClick={(e) => {
                e.stopPropagation()
                setMenuOpen(false)
                onEdit(item)
              }}
              className="flex items-center gap-2 w-full px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit
            </button>
            {item.content_text && (
              <button
                onClick={handleCopy}
                className="flex items-center gap-2 w-full px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied!' : 'Copy text'}
              </button>
            )}
            <button
              onClick={handleUseInPost}
              className="flex items-center gap-2 w-full px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
            >
              <PenTool className="h-3.5 w-3.5" />
              Use in Post
            </button>
            <hr className="my-1 border-gray-100" />
            <button
              onClick={(e) => {
                e.stopPropagation()
                setMenuOpen(false)
                onDelete(item)
              }}
              className="flex items-center gap-2 w-full px-3 py-1.5 text-sm text-red-600 hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
