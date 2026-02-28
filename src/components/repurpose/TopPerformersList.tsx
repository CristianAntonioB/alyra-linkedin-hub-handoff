// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Top Performers List Component (Phase 5)
 *
 * Displays top performing posts with their analytics.
 */

import { TrendingUp, Eye, Heart, MessageSquare, Repeat } from 'lucide-react'
import type { PostWithAnalytics } from '@/lib/types'

interface TopPerformersListProps {
  posts: PostWithAnalytics[]
  onSelectPost?: (post: PostWithAnalytics) => void
}

export function TopPerformersList({ posts, onSelectPost }: TopPerformersListProps) {
  if (posts.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <TrendingUp className="h-12 w-12 mx-auto mb-3 text-gray-300" />
        <p>No top performers found yet.</p>
        <p className="text-sm mt-1">
          Posts need at least 500 impressions and 2% engagement to qualify.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {posts.map((post, index) => (
        <div
          key={post.id}
          onClick={() => onSelectPost?.(post)}
          className={`p-4 bg-white rounded-lg border border-gray-200 hover:shadow-md transition-shadow ${
            onSelectPost ? 'cursor-pointer' : ''
          }`}
        >
          <div className="flex items-start gap-4">
            {/* Rank */}
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="text-sm font-bold text-primary">#{index + 1}</span>
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <h4 className="font-medium text-gray-900 truncate">{post.topic}</h4>
              {post.hook && (
                <p className="text-sm text-gray-500 italic truncate mt-0.5">
                  &ldquo;{post.hook}&rdquo;
                </p>
              )}

              {/* Analytics */}
              {post.analytics && (
                <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                  <span className="flex items-center gap-1">
                    <Eye className="h-3 w-3" />
                    {post.analytics.impressions?.toLocaleString() || 0}
                  </span>
                  <span className="flex items-center gap-1">
                    <Heart className="h-3 w-3" />
                    {post.analytics.reactions_total || 0}
                  </span>
                  <span className="flex items-center gap-1">
                    <MessageSquare className="h-3 w-3" />
                    {post.analytics.comments_count || 0}
                  </span>
                  <span className="flex items-center gap-1">
                    <Repeat className="h-3 w-3" />
                    {post.analytics.reposts_count || 0}
                  </span>
                </div>
              )}

              {/* Pillar and type badges */}
              <div className="flex items-center gap-2 mt-2">
                {post.content_pillar && (
                  <span className="px-2 py-0.5 text-xs rounded-full bg-purple-100 text-purple-700">
                    {post.content_pillar.name}
                  </span>
                )}
                {post.post_type && (
                  <span className="px-2 py-0.5 text-xs rounded-full bg-blue-100 text-blue-700">
                    {post.post_type.name}
                  </span>
                )}
              </div>
            </div>

            {/* Engagement rate */}
            {post.analytics && (
              <div className="flex-shrink-0 text-right">
                <div className="text-lg font-semibold text-green-600">
                  {((post.analytics.engagement_rate || 0) * 100).toFixed(1)}%
                </div>
                <div className="text-xs text-gray-400">engagement</div>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
