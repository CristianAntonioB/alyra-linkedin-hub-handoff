import { useState, useRef, useEffect } from 'react'
import { FileText, Image, Link2, File, Edit3, Trash2, MoreVertical } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatDate } from '@/lib/utils'
import type { KnowledgeBaseItem, KBItemType } from '@/lib/types'

interface KBItemCardProps {
  item: KnowledgeBaseItem
  onView: (item: KnowledgeBaseItem) => void
  onEdit: (item: KnowledgeBaseItem) => void
  onDelete: (item: KnowledgeBaseItem) => void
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

export function KBItemCard({ item, onView, onEdit, onDelete }: KBItemCardProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const badgeConfig = typeBadgeConfig[item.item_type]
  const BadgeIcon = badgeConfig.icon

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

  return (
    <div
      onClick={() => onView(item)}
      className="bg-white rounded-xl border border-gray-100 shadow-card hover:shadow-card-hover transition-shadow cursor-pointer p-4 flex flex-col gap-3"
    >
      {/* Header: badge + actions */}
      <div className="flex items-center justify-between">
        <span
          className={cn(
            'inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full',
            badgeConfig.className
          )}
        >
          <BadgeIcon className="h-3 w-3" />
          {badgeConfig.label}
        </span>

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
            <div className="absolute right-0 top-full mt-1 w-32 bg-white rounded-lg border border-gray-200 shadow-lg z-10 py-1">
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

      {/* Thumbnail area for images */}
      {item.item_type === 'image' && item.file_path && (
        <div className="h-32 bg-gray-50 rounded-lg flex items-center justify-center border border-gray-100">
          <Image className="h-10 w-10 text-gray-300" />
        </div>
      )}

      {/* Title */}
      <h3 className="text-sm font-medium text-gray-900 line-clamp-2">{item.title}</h3>

      {/* Description */}
      {item.description && (
        <p className="text-xs text-gray-500 line-clamp-2">{item.description}</p>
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

      {/* Footer: date */}
      <div className="mt-auto pt-2 border-t border-gray-50">
        <p className="text-xs text-gray-400">{formatDate(item.created_at)}</p>
      </div>
    </div>
  )
}
