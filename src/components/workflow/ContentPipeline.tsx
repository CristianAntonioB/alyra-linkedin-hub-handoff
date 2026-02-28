// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Content Pipeline Component (Phase 8)
 *
 * Kanban-style board showing posts organized by status.
 */

import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, User, Clock } from 'lucide-react'
import { usePosts } from '@/hooks/usePosts'
import { statusColors, formatDate, truncate } from '@/lib/utils'
import type { PostStatus, PostWithRelations } from '@/lib/types'
import { differenceInDays } from 'date-fns'

const PIPELINE_STATUSES: PostStatus[] = [
  'Planned',
  'Drafting',
  'Review',
  'Approved',
  'Scheduled',
  'Posted',
]

interface PipelineColumnProps {
  status: PostStatus
  posts: PostWithRelations[]
  count: number
}

function PipelineColumn({ status, posts, count }: PipelineColumnProps) {
  const colorClass = statusColors[status]

  return (
    <div className="flex-1 min-w-[200px] max-w-[280px]">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={`px-2 py-1 text-xs font-medium rounded-full ${colorClass}`}>
            {status}
          </span>
          <span className="text-sm text-gray-500">{count}</span>
        </div>
      </div>
      <div className="space-y-2 min-h-[200px] bg-gray-50 rounded-lg p-2">
        {posts.length === 0 ? (
          <div className="text-center py-8 text-sm text-gray-400">
            No posts
          </div>
        ) : (
          posts.map(post => (
            <PipelineCard key={post.id} post={post} />
          ))
        )}
      </div>
    </div>
  )
}

interface PipelineCardProps {
  post: PostWithRelations
}

function PipelineCard({ post }: PipelineCardProps) {
  const daysInStage = useMemo(() => {
    if (!post.updated_at) return 0
    return differenceInDays(new Date(), new Date(post.updated_at))
  }, [post.updated_at])

  const isStale = daysInStage > 3 && !['Scheduled', 'Posted'].includes(post.status)

  return (
    <Link
      to={`/posts/${post.id}`}
      className={`block p-3 bg-white rounded-lg border shadow-sm hover:shadow-md transition-shadow ${
        isStale ? 'border-yellow-300' : 'border-gray-100'
      }`}
    >
      <div className="font-medium text-gray-900 text-sm mb-2">
        {truncate(post.topic, 50)}
      </div>

      <div className="flex items-center gap-3 text-xs text-gray-500">
        {post.post_date && (
          <div className="flex items-center gap-1">
            <CalendarDays className="h-3 w-3" />
            {formatDate(post.post_date)}
          </div>
        )}

        {post.owner && (
          <div className="flex items-center gap-1">
            <User className="h-3 w-3" />
            {post.owner.name?.split(' ')[0] || 'Unknown'}
          </div>
        )}
      </div>

      {isStale && (
        <div className="flex items-center gap-1 mt-2 text-xs text-yellow-600">
          <Clock className="h-3 w-3" />
          {daysInStage}d in this stage
        </div>
      )}
    </Link>
  )
}

interface ContentPipelineProps {
  maxPerColumn?: number
}

export function ContentPipeline({ maxPerColumn = 10 }: ContentPipelineProps) {
  const { posts, loading, error } = usePosts()

  const postsByStatus = useMemo(() => {
    const grouped: Record<PostStatus, PostWithRelations[]> = {
      Planned: [],
      Drafting: [],
      Review: [],
      Approved: [],
      Scheduled: [],
      Posted: [],
    }

    for (const post of posts) {
      const status = post.status as PostStatus
      if (grouped[status]) {
        grouped[status].push(post)
      }
    }

    // Sort each group by date and limit
    for (const status of PIPELINE_STATUSES) {
      grouped[status] = grouped[status]
        .sort((a, b) => {
          const dateA = a.post_date ? new Date(a.post_date).getTime() : 0
          const dateB = b.post_date ? new Date(b.post_date).getTime() : 0
          return dateA - dateB
        })
        .slice(0, maxPerColumn)
    }

    return grouped
  }, [posts, maxPerColumn])

  const statusCounts = useMemo(() => {
    const counts: Record<PostStatus, number> = {
      Planned: 0,
      Drafting: 0,
      Review: 0,
      Approved: 0,
      Scheduled: 0,
      Posted: 0,
    }

    for (const post of posts) {
      const status = post.status as PostStatus
      if (counts[status] !== undefined) {
        counts[status]++
      }
    }

    return counts
  }, [posts])

  if (loading) {
    return (
      <div className="flex gap-4 overflow-x-auto pb-4">
        {PIPELINE_STATUSES.map(status => (
          <div key={status} className="flex-1 min-w-[200px] max-w-[280px]">
            <div className="mb-3 h-6 bg-gray-200 rounded animate-pulse w-24" />
            <div className="min-h-[200px] bg-gray-100 rounded-lg animate-pulse" />
          </div>
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-8 text-red-500">
        Failed to load posts: {error}
      </div>
    )
  }

  return (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {PIPELINE_STATUSES.map(status => (
        <PipelineColumn
          key={status}
          status={status}
          posts={postsByStatus[status]}
          count={statusCounts[status]}
        />
      ))}
    </div>
  )
}
