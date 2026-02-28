// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { Link } from 'react-router-dom'
import { Calendar } from 'lucide-react'
import { PageContainer } from '@/components/layout/PageContainer'
import { PostCard } from '@/components/posts/PostCard'
import { useNext7DaysPosts } from '@/hooks/usePosts'
import { getWeekRangeString, getDayOfWeek, cn, cardBase } from '@/lib/utils'
import { parseISO, format } from 'date-fns'

export function NextSevenDays() {
  const { posts, loading } = useNext7DaysPosts()

  // Group posts by date
  const postsByDate = posts.reduce((acc, post) => {
    const date = post.post_date
    if (!acc[date]) {
      acc[date] = []
    }
    acc[date].push(post)
    return acc
  }, {} as Record<string, typeof posts>)

  // Sort dates
  const sortedDates = Object.keys(postsByDate).sort()

  return (
    <PageContainer
      title="Next 7 Days"
      subtitle={getWeekRangeString()}
      actions={
        <Link
          to="/calendar"
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors duration-200"
        >
          <Calendar className="h-4 w-4" />
          View All Posts
        </Link>
      }
    >
      {loading ? (
        <div className="space-y-6">
          {[1, 2].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="h-5 bg-gray-100 rounded-lg w-40 mb-3" />
              <div className={cn(cardBase, 'p-4')}>
                <div className="h-4 bg-gray-100 rounded-lg w-3/4 mb-2" />
                <div className="h-3 bg-gray-100 rounded-lg w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : sortedDates.length === 0 ? (
        <div className={cn(cardBase, 'p-12 text-center')}>
          <Calendar className="h-14 w-14 text-gray-200 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No posts scheduled</h3>
          <p className="text-gray-500 mb-4">
            You don't have any posts scheduled for the next 7 days.
          </p>
          <Link
            to="/posts/new"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors duration-200"
          >
            Create your first post
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          {sortedDates.map((date) => (
            <div key={date}>
              <h3 className="text-lg font-medium text-gray-900 mb-3 flex items-center gap-2">
                <span className="text-primary-600 font-bold">{getDayOfWeek(date)}</span>
                <span className="text-gray-300">•</span>
                <span className="text-gray-600">{format(parseISO(date), 'MMMM d, yyyy')}</span>
                <span className="ml-2 text-xs bg-primary-50 text-primary-700 rounded-full px-2 py-0.5">
                  {postsByDate[date].length}
                </span>
              </h3>
              <div className="space-y-3">
                {postsByDate[date].map((post) => (
                  <PostCard key={post.id} post={post} showAtRiskWarning />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </PageContainer>
  )
}
