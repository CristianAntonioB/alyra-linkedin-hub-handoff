// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  FileText, Image, Link2, File, Edit3, Trash2, MoreVertical,
  Star, Copy, Check, PenTool, ExternalLink,
} from 'lucide-react'
import { cn, formatDate, cardBase } from '@/lib/utils'
import { getKBFileUrl } from '@/services/knowledgeBase'
import type { KnowledgeBaseItem, KBItemType } from '@/lib/types'

interface KBItemCardProps {
  item: KnowledgeBaseItem
  isFavorite: boolean
  onView: (item: KnowledgeBaseItem) => void
  onEdit: (item: KnowledgeBaseItem) => void
  onDelete: (item: KnowledgeBaseItem) => void
  onToggleFavorite: (itemId: string) => void
}

const typeBadgeConfig: Record<KBItemType, { label: string; className: string; icon: typeof FileText }> = {
  text: {
    label: 'Text',
    className: 'bg-blue-100 text-blue-700',
    icon: FileText,
  },
  file: {
    label: 'File',
    className: 'bg-gray-100 text-gray-700',
    icon: File,
  },
  image: {
    label: 'Image',
    className: 'bg-green-100 text-green-700',
    icon: Image,
  },
  link: {
    label: 'Link',
    className: 'bg-purple-100 text-purple-700',
    icon: Link2,
  },
}

/** Map common MIME types to friendly sub-labels */
function getFileSubLabel(mimeType: string | null): string | null {
  if (!mimeType) return null
  if (mimeType === 'application/pdf') return 'PDF'
  if (mimeType.includes('word') || mimeType.includes('document')) return 'DOCX'
  if (mimeType.includes('spreadsheet') || mimeType.includes('excel')) return 'XLS'
  if (mimeType.includes('presentation') || mimeType.includes('powerpoint')) return 'PPT'
  if (mimeType.startsWith('text/plain')) return 'TXT'
  if (mimeType.startsWith('text/csv')) return 'CSV'
  return null
}

/** Extract domain from a URL string */
function extractDomain(url: string): string | null {
  try {
    return new URL(url).hostname.replace('www.', '')
  } catch {
    return null
  }
}

export function KBItemCard({ item, isFavorite, onView, onEdit, onDelete, onToggleFavorite }: KBItemCardProps) {
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const badgeConfig = typeBadgeConfig[item.item_type]
  const BadgeIcon = badgeConfig.icon
  const fileSubLabel = item.item_type === 'file' ? getFileSubLabel(item.file_mime_type) : null

  // Load image thumbnail
  useEffect(() => {
    if (item.item_type !== 'image' || !item.file_path) return
    let cancelled = false
    getKBFileUrl(item.file_path).then((url) => {
      if (!cancelled) setThumbnailUrl(url)
    }).catch(() => {})
    return () => { cancelled = true }
  }, [item.item_type, item.file_path])

  // Close menu on outside click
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
      className={cn(cardBase, 'cursor-pointer p-4 flex flex-col gap-3 group')}
    >
      {/* Header: badge + star + actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              'inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full',
              badgeConfig.className
            )}
          >
            <BadgeIcon className="h-3 w-3" />
            {badgeConfig.label}
          </span>
          {fileSubLabel && (
            <span className="text-[10px] font-medium text-gray-500 bg-gray-50 border border-gray-200 px-1.5 py-0.5 rounded">
              {fileSubLabel}
            </span>
          )}
        </div>

        <div className="flex items-center gap-0.5">
          {/* Star toggle */}
          <button
            onClick={(e) => {
              e.stopPropagation()
              onToggleFavorite(item.id)
            }}
            className={cn(
              'p-1 rounded-lg transition-colors',
              isFavorite
                ? 'text-amber-500 hover:text-amber-600'
                : 'text-gray-300 hover:text-amber-400 opacity-0 group-hover:opacity-100'
            )}
            title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          >
            <Star className={cn('h-4 w-4', isFavorite && 'fill-current')} />
          </button>

          {/* Actions dropdown */}
          <div ref={menuRef} className="relative">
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
      </div>

      {/* Thumbnail area for images */}
      {item.item_type === 'image' && item.file_path && (
        <div className="h-32 bg-gray-50 rounded-lg flex items-center justify-center border border-gray-100 overflow-hidden">
          {thumbnailUrl ? (
            <img
              src={thumbnailUrl}
              alt={item.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <Image className="h-10 w-10 text-gray-300 animate-pulse" />
          )}
        </div>
      )}

      {/* Title */}
      <h3 className="text-sm font-medium text-gray-900 line-clamp-2">{item.title}</h3>

      {/* Description */}
      {item.description && (
        <p className="text-xs text-gray-500 line-clamp-2">{item.description}</p>
      )}

      {/* Content preview for text items (when no description shown, or as extra context) */}
      {item.content_text && item.item_type !== 'link' && (
        <p className="text-xs text-gray-400 line-clamp-2 italic">
          {item.content_text}
        </p>
      )}

      {/* Link URL preview */}
      {item.item_type === 'link' && item.content_text && (
        <div className="flex items-center gap-1.5 text-xs text-purple-600">
          <ExternalLink className="h-3 w-3 shrink-0" />
          <span className="truncate">{extractDomain(item.content_text) || item.content_text}</span>
        </div>
      )}

      {/* Tags */}
      {item.tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {item.tags.map((tag) => (
            <span
              key={tag}
              className="bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded-full"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Footer: date + copied indicator */}
      <div className="mt-auto pt-2 border-t border-gray-50 flex items-center justify-between">
        <p className="text-xs text-gray-400">{formatDate(item.created_at)}</p>
        {copied && (
          <span className="text-xs text-green-600 flex items-center gap-1">
            <Check className="h-3 w-3" />
            Copied
          </span>
        )}
      </div>
    </div>
  )
}
