// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { Link } from 'react-router-dom'
import { Calendar, User, ExternalLink, AlertTriangle } from 'lucide-react'
import { StatusBadge } from './StatusBadge'
import { PillarBadge } from './PillarBadge'
import { formatDateWithDay, isAtRisk, truncate, cardBase, statusAccentColors } from '@/lib/utils'
import type { PostWithRelations } from '@/lib/types'

interface PostCardProps {
  post: PostWithRelations
  showAtRiskWarning?: boolean
}

export function PostCard({ post, showAtRiskWarning = true }: PostCardProps) {
  const atRisk = showAtRiskWarning && isAtRisk(post.post_date, post.status)

  return (
    <Link
      to={`/posts/${post.id}`}
      className={`block ${cardBase}`}
    >
      <div className="flex">
        {/* Status-colored left border */}
        <div
          className="w-1 rounded-l-xl flex-shrink-0"
          style={{ backgroundColor: statusAccentColors[post.status] }}
        />
        <div className="flex-1 p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <StatusBadge status={post.status} size="sm" />
                {post.content_pillar && (
                  <PillarBadge name={post.content_pillar.name} />
                )}
                {atRisk && (
                  <span className="inline-flex items-center gap-1 text-xs text-amber-600 font-medium">
                    <AlertTriangle className="h-3 w-3" />
                    AT RISK
                  </span>
                )}
              </div>

              <h3 className="text-base font-medium text-gray-900 mb-1">
                {post.topic}
              </h3>

              {post.hook && (
                <p className="text-sm text-gray-500 mb-3">
                  {truncate(post.hook, 100)}
                </p>
              )}

              <div className="flex items-center gap-4 text-xs text-gray-400">
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  {formatDateWithDay(post.post_date)}
                </span>
                {post.owner && (
                  <span className="flex items-center gap-1">
                    <User className="h-3.5 w-3.5" />
                    {post.owner.name}
                  </span>
                )}
                {post.growth_loop && (
                  <span>Stage {post.growth_loop.stage_number}</span>
                )}
              </div>
            </div>

            {post.draft_link && (
              <a
                href={post.draft_link}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="p-2 text-gray-400 hover:text-primary-600 rounded-lg hover:bg-gray-50 transition-colors duration-200"
                title="View inspiration"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>
      </div>
    </Link>
  )
}
