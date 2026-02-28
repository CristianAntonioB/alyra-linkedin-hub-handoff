// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useEffect } from 'react'
import { X, Edit3, FileText, Image, Link2, File, Download, ExternalLink, Copy, Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatDate } from '@/lib/utils'
import { getKBFileUrl } from '@/services/knowledgeBase'
import type { KnowledgeBaseItem, KBItemType } from '@/lib/types'

interface KBItemViewerProps {
  item: KnowledgeBaseItem
  onClose: () => void
  onEdit: () => void
}

const typeBadgeConfig: Record<KBItemType, { label: string; className: string; icon: typeof FileText }> = {
  text: { label: 'Text', className: 'bg-blue-100 text-blue-700', icon: FileText },
  file: { label: 'File', className: 'bg-gray-100 text-gray-700', icon: File },
  image: { label: 'Image', className: 'bg-green-100 text-green-700', icon: Image },
  link: { label: 'Link', className: 'bg-purple-100 text-purple-700', icon: Link2 },
}

export function KBItemViewer({ item, onClose, onEdit }: KBItemViewerProps) {
  const [fileUrl, setFileUrl] = useState<string | null>(null)
  const [fileUrlLoading, setFileUrlLoading] = useState(false)
  const [copied, setCopied] = useState(false)

  const badgeConfig = typeBadgeConfig[item.item_type]
  const BadgeIcon = badgeConfig.icon

  // Lock body scroll while modal is open
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  // Fetch signed URL for files/images
  useEffect(() => {
    if (!item.file_path) return

    let cancelled = false
    setFileUrlLoading(true)

    getKBFileUrl(item.file_path)
      .then((url) => {
        if (!cancelled) setFileUrl(url)
      })
      .catch(() => {
        // Silently fail — the download button will simply not work
      })
      .finally(() => {
        if (!cancelled) setFileUrlLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [item.file_path])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Dialog */}
      <div className="relative bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col mx-4">
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex-1 min-w-0 pr-4">
            <h2 className="text-lg font-medium text-gray-900 break-words">{item.title}</h2>
            <div className="flex items-center gap-3 mt-2">
              <span
                className={cn(
                  'inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full',
                  badgeConfig.className
                )}
              >
                <BadgeIcon className="h-3 w-3" />
                {badgeConfig.label}
              </span>
              <span className="text-xs text-gray-400">{formatDate(item.created_at)}</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
          {/* Tags */}
          {item.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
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

          {/* Description */}
          {item.description && (
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-1">Description</h3>
              <p className="text-sm text-gray-600">{item.description}</p>
            </div>
          )}

          {/* Image preview */}
          {item.item_type === 'image' && fileUrl && (
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2">Preview</h3>
              <div className="rounded-lg overflow-hidden border border-gray-200 bg-gray-50">
                <img
                  src={fileUrl}
                  alt={item.title}
                  className="max-w-full max-h-96 mx-auto object-contain"
                />
              </div>
            </div>
          )}

          {/* Image loading state */}
          {item.item_type === 'image' && fileUrlLoading && (
            <div className="h-48 bg-gray-50 rounded-lg flex items-center justify-center border border-gray-200">
              <div className="h-6 w-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
            </div>
          )}

          {/* File download area */}
          {item.item_type === 'file' && item.file_name && (
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2">Attached File</h3>
              <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
                <File className="h-5 w-5 text-gray-400 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-700 truncate">{item.file_name}</p>
                  {item.file_size && (
                    <p className="text-xs text-gray-400">
                      {(item.file_size / 1024).toFixed(1)} KB
                    </p>
                  )}
                </div>
                {fileUrl && (
                  <a
                    href={fileUrl}
                    download={item.file_name}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 text-sm font-medium text-primary-700 bg-primary-50 rounded-lg hover:bg-primary-100 transition-colors inline-flex items-center gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Link display */}
          {item.item_type === 'link' && item.content_text && (
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2">URL</h3>
              <a
                href={item.content_text}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm text-primary-600 hover:text-primary-700 underline break-all"
              >
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                {item.content_text}
              </a>
            </div>
          )}

          {/* Content text for text and file/image types */}
          {item.content_text && item.item_type !== 'link' && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium text-gray-700">Content</h3>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(item.content_text!).then(() => {
                      setCopied(true)
                      setTimeout(() => setCopied(false), 2000)
                    })
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-gray-600 bg-white border border-gray-200 rounded-md hover:bg-gray-50 transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3 text-green-600" />
                      <span className="text-green-600">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Copy
                    </>
                  )}
                </button>
              </div>
              <div className="rounded-lg bg-gray-50 border border-gray-200 p-4">
                <pre className="text-sm text-gray-700 whitespace-pre-wrap font-sans leading-relaxed">
                  {item.content_text}
                </pre>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100">
          <button
            type="button"
            onClick={onEdit}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 inline-flex items-center gap-1.5"
          >
            <Edit3 className="h-4 w-4" />
            Edit
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
