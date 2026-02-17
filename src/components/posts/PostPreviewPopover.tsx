import { useState, useRef, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { StatusBadge } from './StatusBadge'
import { PillarBadge } from './PillarBadge'
import { useClickOutside } from '@/hooks/useClickOutside'
import { truncate } from '@/lib/utils'
import type { PostWithRelations } from '@/lib/types'

interface PostPreviewPopoverProps {
  post: PostWithRelations
  children: React.ReactNode
}

export function PostPreviewPopover({ post, children }: PostPreviewPopoverProps) {
  const [isOpen, setIsOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setIsOpen(false), [])
  useClickOutside(ref, close)

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          setIsOpen(!isOpen)
        }}
        className="text-left hover:text-primary-700 transition-colors"
      >
        {children}
      </button>

      {isOpen && (
        <div
          className="absolute left-0 top-full mt-2 z-30 w-80 bg-white rounded-xl shadow-lg border border-gray-200 p-4"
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
            <p className="mt-2 text-xs text-gray-500 leading-relaxed border-t border-gray-100 pt-2">
              {truncate(post.content_body, 200)}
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
      )}
    </div>
  )
}
