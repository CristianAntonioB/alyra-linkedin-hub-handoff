// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { Calendar, AlertTriangle, CheckCircle, Image } from 'lucide-react'
import { PillarBadge } from '@/components/posts/PillarBadge'
import { UserAvatar } from '@/components/common/UserAvatar'
import { RoleBadge } from '@/components/common/RoleBadge'
import { formatDate, isAtRisk, truncate, statusAccentColors, cn, cardBase } from '@/lib/utils'
import type { PostWithRelations } from '@/lib/types'

interface KanbanCardProps {
  post: PostWithRelations
  onClick?: (post: PostWithRelations) => void
}

export function KanbanCard({ post, onClick }: KanbanCardProps) {
  const atRisk = isAtRisk(post.post_date, post.status)
  const isApproved = ['Approved', 'Scheduled', 'Posted'].includes(post.status)

  const handleClick = () => {
    onClick?.(post)
  }

  return (
    <div
      onClick={handleClick}
      className={cn(cardBase, 'block group cursor-pointer')}
    >
      <div className="flex">
        <div
          className="w-1 rounded-l-xl flex-shrink-0"
          style={{ backgroundColor: statusAccentColors[post.status] }}
        />
        <div className="flex-1 p-3">
          {/* Top row: Pillar badge + At Risk warning */}
          <div className="flex items-center gap-2 mb-2">
            {post.content_pillar && (
              <PillarBadge name={post.content_pillar.name} />
            )}
            {atRisk && (
              <span className="inline-flex items-center gap-1 text-xs text-amber-600 font-medium ml-auto">
                <AlertTriangle className="h-3 w-3" />
                AT RISK
              </span>
            )}
          </div>

          {/* Topic */}
          <div className="flex items-center gap-1.5 mb-2">
            <h4 className="text-sm font-medium text-gray-900 group-hover:text-primary-600 transition-colors">
              {truncate(post.topic, 60)}
            </h4>
            {post.image_path && (
              <span title="Image attached" className="flex-shrink-0">
                <Image className="h-3.5 w-3.5 text-sky-500" />
              </span>
            )}
          </div>

          {/* Hook preview */}
          {post.hook && (
            <p className="text-xs text-gray-500 mb-3 line-clamp-2">
              {truncate(post.hook, 80)}
            </p>
          )}

          {/* Footer: Date */}
          <div className="mb-2">
            <span className="flex items-center gap-1 text-xs text-gray-400">
              <Calendar className="h-3 w-3" />
              {formatDate(post.post_date)}
            </span>
          </div>

          {/* Owner Section */}
          <div className="mb-2">
            {post.owner ? (
              <div className="flex items-center gap-2">
                <UserAvatar profile={post.owner} size="sm" />
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  <span className="text-xs font-medium text-gray-700 truncate">
                    {post.owner.name}
                  </span>
                  <RoleBadge role={post.owner.role} size="xs" />
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-amber-600">
                <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                <span className="text-xs font-medium">No owner assigned</span>
              </div>
            )}
          </div>

          {/* Approver Section - Only show for approved posts */}
          {isApproved && post.approver && (
            <div className="flex items-center gap-1.5 pt-2 border-t border-gray-100">
              <CheckCircle className="h-3 w-3 text-green-600 flex-shrink-0" />
              <UserAvatar profile={post.approver} size="xs" />
              <span className="text-xs text-gray-500 truncate">
                Approved by {post.approver.name}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
