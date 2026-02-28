// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useRef, useCallback } from 'react'
import { ChevronDown, Loader2 } from 'lucide-react'
import { StatusBadge } from './StatusBadge'
import { useClickOutside } from '@/hooks/useClickOutside'
import { statusTransitions, statusAccentColors } from '@/lib/utils'
import { updatePostStatus } from '@/hooks/useStatusUpdate'
import { useAuth } from '@/hooks/useAuth'
import type { PostWithRelations, PostStatus } from '@/lib/types'

interface InlineStatusEditorProps {
  post: PostWithRelations
  onStatusChanged: () => void
}

export function InlineStatusEditor({ post, onStatusChanged }: InlineStatusEditorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const { canApprovePost, canManagePublishingStatus } = useAuth()
  const close = useCallback(() => setIsOpen(false), [])
  useClickOutside(ref, close)

  const validTransitions = statusTransitions[post.status]
  const allowedTransitions = validTransitions.filter((status) => {
    if (status === 'Approved' && !canApprovePost) return false
    if (status === 'Scheduled' && !canManagePublishingStatus) return false
    if (status === 'Posted' && !canManagePublishingStatus) return false
    return true
  })

  const handleSelect = async (newStatus: PostStatus) => {
    setLoading(true)
    close()
    try {
      await updatePostStatus({
        postId: post.id,
        currentStatus: post.status,
        newStatus,
        userId: '',
      })
      onStatusChanged()
    } catch (err) {
      console.error('Inline status change failed:', err)
    } finally {
      setLoading(false)
    }
  }

  // No valid transitions (e.g. Posted) — render static badge
  if (allowedTransitions.length === 0) {
    return <StatusBadge status={post.status} size="sm" />
  }

  return (
    <div ref={ref} className="relative" onMouseLeave={close}>
      <button
        onClick={(e) => {
          e.stopPropagation()
          setIsOpen(!isOpen)
        }}
        disabled={loading}
        className="inline-flex items-center gap-1 rounded-full transition-all duration-200 hover:ring-2 hover:ring-gray-200 disabled:opacity-60"
      >
        {loading ? (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium text-gray-500">
            <Loader2 className="h-3 w-3 animate-spin" />
            Updating...
          </span>
        ) : (
          <>
            <StatusBadge status={post.status} size="sm" />
            <ChevronDown className="h-3 w-3 text-gray-400 -ml-1 mr-0.5" />
          </>
        )}
      </button>

      {isOpen && (
        <div className="absolute left-0 top-full z-30 pt-1">
          <div
            className="w-40 bg-white rounded-lg shadow-lg border border-gray-200 py-1"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="px-3 py-1 text-[10px] font-medium text-gray-400 uppercase tracking-wider">
              Move to
            </p>
            {allowedTransitions.map((status) => (
              <button
                key={status}
                onClick={() => handleSelect(status)}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-sm hover:bg-gray-50"
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: statusAccentColors[status] }}
                />
                {status}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
