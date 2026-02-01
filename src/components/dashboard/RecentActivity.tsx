import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { StatusBadge } from '@/components/posts/StatusBadge'
import { getRelativeTime, truncate } from '@/lib/utils'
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
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Recent Activity</h3>
        <div className="animate-pulse space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-12 bg-gray-100 rounded" />
          ))}
        </div>
      </div>
    )
  }

  if (recentPosts.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Recent Activity</h3>
        <p className="text-sm text-gray-500">No recent activity</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <h3 className="text-lg font-medium text-gray-900 mb-4">Recent Activity</h3>
      <div className="space-y-3">
        {recentPosts.map((post) => (
          <Link
            key={post.id}
            to={`/posts/${post.id}`}
            className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50"
          >
            <div className="flex-1 min-w-0 mr-4">
              <p className="text-sm font-medium text-gray-900 truncate">
                {truncate(post.topic, 40)}
              </p>
              <p className="text-xs text-gray-500">
                {getRelativeTime(post.updated_at)}
              </p>
            </div>
            <StatusBadge status={post.status} size="sm" />
          </Link>
        ))}
      </div>
    </div>
  )
}
