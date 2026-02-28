// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useMemo, useState } from 'react'
import { KanbanCard } from './KanbanCard'
import { PostDetailModal } from './PostDetailModal'
import { statusAccentColors, cn, cardBase } from '@/lib/utils'
import type { PostWithRelations, PostStatus } from '@/lib/types'

interface KanbanViewProps {
  posts: PostWithRelations[]
  onPostsChange: () => void
}

const STATUSES: PostStatus[] = ['Planned', 'Drafting', 'Review', 'Approved', 'Scheduled', 'Posted']

const statusDescriptions: Record<PostStatus, string> = {
  Planned: 'Topics scheduled for creation',
  Drafting: 'Content being written',
  Review: 'Awaiting feedback/approval',
  Approved: 'Ready to be scheduled',
  Scheduled: 'Queued for publishing',
  Posted: 'Published on LinkedIn',
}

export function KanbanView({ posts, onPostsChange }: KanbanViewProps) {
  const [selectedPost, setSelectedPost] = useState<PostWithRelations | null>(null)

  // Group posts by status
  const postsByStatus = useMemo(() => {
    const grouped: Record<PostStatus, PostWithRelations[]> = {
      Planned: [],
      Drafting: [],
      Review: [],
      Approved: [],
      Scheduled: [],
      Posted: [],
    }

    posts.forEach((post) => {
      if (grouped[post.status]) {
        grouped[post.status].push(post)
      }
    })

    // Sort each column by post_date
    Object.keys(grouped).forEach((status) => {
      grouped[status as PostStatus].sort(
        (a, b) => new Date(b.post_date).getTime() - new Date(a.post_date).getTime()
      )
    })

    return grouped
  }, [posts])

  return (
    <div className="overflow-x-auto pb-4">
      <div className="inline-flex gap-4 min-w-full">
        {STATUSES.map((status) => {
          const statusPosts = postsByStatus[status]
          const count = statusPosts.length

          return (
            <div
              key={status}
              className="flex-shrink-0 w-72 flex flex-col"
            >
              {/* Column Header */}
              <div className={cn(cardBase, 'p-3 mb-3')}>
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: statusAccentColors[status] }}
                  />
                  <h3 className="text-sm font-semibold text-gray-900">{status}</h3>
                  <span className="ml-auto text-xs font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                    {count}
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-1 ml-5">
                  {statusDescriptions[status]}
                </p>
              </div>

              {/* Column Content */}
              <div className="flex-1 space-y-3 min-h-[200px]">
                {statusPosts.length === 0 ? (
                  <div className="flex items-center justify-center h-24 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50">
                    <p className="text-xs text-gray-400">No posts</p>
                  </div>
                ) : (
                  statusPosts.map((post) => (
                    <KanbanCard
                      key={post.id}
                      post={post}
                      onClick={setSelectedPost}
                    />
                  ))
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Post Detail Modal */}
      <PostDetailModal
        post={selectedPost}
        isOpen={!!selectedPost}
        onClose={() => setSelectedPost(null)}
        onDeleted={() => {
          setSelectedPost(null)
          onPostsChange()
        }}
      />
    </div>
  )
}
