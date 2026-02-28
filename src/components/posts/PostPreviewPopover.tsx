// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useRef, useCallback, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { StatusBadge } from './StatusBadge'
import { PillarBadge } from './PillarBadge'
import { useClickOutside } from '@/hooks/useClickOutside'
import type { PostWithRelations } from '@/lib/types'

interface PostPreviewPopoverProps {
  post: PostWithRelations
  children: React.ReactNode
}

export function PostPreviewPopover({ post, children }: PostPreviewPopoverProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [coords, setCoords] = useState({ top: 0, left: 0, openAbove: false })
  const triggerRef = useRef<HTMLButtonElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setIsOpen(false), [])
  useClickOutside(popoverRef, close)

  useEffect(() => {
    if (isOpen && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect()
      const popoverHeight = 300 // approximate max height
      const spaceBelow = window.innerHeight - rect.bottom
      const openAbove = spaceBelow < popoverHeight && rect.top > popoverHeight

      setCoords({
        top: openAbove ? rect.top : rect.bottom + 8,
        left: rect.left,
        openAbove,
      })
    }
  }, [isOpen])

  const popoverContent = isOpen && (
    <div
      ref={popoverRef}
      className="fixed z-[9999] w-96 bg-white rounded-xl shadow-lg border border-gray-200 p-4"
      style={{
        top: coords.openAbove ? undefined : coords.top,
        bottom: coords.openAbove ? window.innerHeight - coords.top + 8 : undefined,
        left: coords.left,
        maxHeight: '80vh',
        overflowY: 'auto',
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Topic */}
      <h4 className="text-sm font-semibold text-gray-900 leading-snug">
        {post.topic}
      </h4>

      {/* Hook */}
      {post.hook && (
        <p className="mt-1.5 text-sm text-gray-600 leading-relaxed">
          {post.hook}
        </p>
      )}

      {/* Content body preview */}
      {post.content_body && (
        <p className="mt-2 text-xs text-gray-500 leading-relaxed border-t border-gray-100 pt-2 max-h-40 overflow-y-auto whitespace-pre-line">
          {post.content_body}
        </p>
      )}

      {/* Meta row */}
      <div className="mt-3 flex items-center flex-wrap gap-2 border-t border-gray-100 pt-3">
        <StatusBadge status={post.status} size="sm" />
        {post.content_pillar && <PillarBadge name={post.content_pillar.name} />}
        {post.owner && (
          <span className="text-xs text-gray-500">{post.owner.name}</span>
        )}
      </div>

      {/* Open link */}
      <Link
        to={`/posts/${post.id}`}
        className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary-600 hover:text-primary-700"
        onClick={close}
      >
        Open
        <ArrowRight className="h-3 w-3" />
      </Link>
    </div>
  )

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          setIsOpen(!isOpen)
        }}
        className="text-left hover:text-primary-700 transition-colors"
      >
        {children}
      </button>
      {popoverContent && createPortal(popoverContent, document.body)}
    </>
  )
}
