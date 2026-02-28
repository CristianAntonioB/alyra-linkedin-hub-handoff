// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { Link } from 'react-router-dom'
import { Image } from 'lucide-react'
import { statusAccentColors, formatTime, truncate } from '@/lib/utils'
import type { PostWithRelations } from '@/lib/types'

interface MiniPostCardProps {
  post: PostWithRelations
  showTime?: boolean
}

export function MiniPostCard({ post, showTime = false }: MiniPostCardProps) {
  return (
    <Link
      to={`/posts/${post.id}`}
      className="group flex items-center gap-2 p-1.5 rounded-lg hover:bg-gray-50 transition-colors duration-150"
      title={post.topic}
    >
      <div
        className="w-1 h-5 rounded-full flex-shrink-0"
        style={{ backgroundColor: statusAccentColors[post.status] }}
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1">
          <p className="text-xs font-medium text-gray-700 truncate group-hover:text-primary-600 transition-colors">
            {truncate(post.topic, 30)}
          </p>
          {post.image_path && (
            <span title="Image attached" className="flex-shrink-0">
              <Image className="h-3 w-3 text-sky-500" />
            </span>
          )}
        </div>
        {showTime && post.scheduled_time && (
          <p className="text-[10px] text-gray-400">
            {formatTime(post.scheduled_time)}
          </p>
        )}
      </div>
    </Link>
  )
}
