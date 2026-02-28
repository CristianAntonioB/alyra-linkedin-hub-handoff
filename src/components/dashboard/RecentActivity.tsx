// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { StatusBadge } from '@/components/posts/StatusBadge'
import { cn, getRelativeTime, truncate, cardBase, statusAccentColors } from '@/lib/utils'
import type { PostStatus } from '@/lib/types'

interface RecentPost {
  id: string
  topic: string
  status: PostStatus
  updated_at: string
}

export function RecentActivity() {
  const [recentPosts, setRecentPosts] = useState<RecentPost[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchRecent = async () => {
      const { data } = await supabase
        .from('posts')
        .select('id, topic, status, updated_at')
        .order('updated_at', { ascending: false })
        .limit(5)

      if (data) {
        setRecentPosts(data as RecentPost[])
      }
      setLoading(false)
    }

    fetchRecent()
  }, [])

  if (loading) {
    return (
      <div className={cn(cardBase, 'p-6')}>
        <h3 className="text-lg font-semibold tracking-tight text-gray-900 mb-4">Recent Activity</h3>
        <div className="animate-pulse space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-gray-200 flex-shrink-0" />
              <div className="flex-1">
                <div className="h-3.5 bg-gray-100 rounded-lg w-3/4" />
                <div className="h-2.5 bg-gray-100 rounded-lg w-1/3 mt-1.5" />
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (recentPosts.length === 0) {
    return (
      <div className={cn(cardBase, 'p-6')}>
        <h3 className="text-lg font-semibold tracking-tight text-gray-900 mb-4">Recent Activity</h3>
        <p className="text-sm text-gray-500">No recent activity</p>
      </div>
    )
  }

  return (
    <div className={cn(cardBase, 'p-6')}>
      <h3 className="text-lg font-semibold tracking-tight text-gray-900 mb-4">Recent Activity</h3>
      <div className="relative">
        <div className="absolute left-1.5 top-0 bottom-0 w-0.5 bg-gradient-to-b from-primary-300 via-primary-100 to-transparent" />
        <div className="space-y-4">
          {recentPosts.map((post, index) => (
            <Link
              key={post.id}
              to={`/posts/${post.id}`}
              className={cn(
                'relative flex items-start gap-3 hover:bg-primary-50/50 rounded-lg p-2 -mx-2',
                'transition-all duration-200',
                'animate-stagger-fade-in'
              )}
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div
                className={cn(
                  'relative z-10 mt-1.5 w-3 h-3 rounded-full flex-shrink-0 ring-4 ring-white',
                  index === 0 && 'ring-primary-100'
                )}
                style={{ backgroundColor: statusAccentColors[post.status] }}
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {truncate(post.topic, 40)}
                </p>
                <p className="text-xs text-gray-400">
                  {getRelativeTime(post.updated_at)}
                </p>
              </div>
              <StatusBadge status={post.status} size="sm" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
