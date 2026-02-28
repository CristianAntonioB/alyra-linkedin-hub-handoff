// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useMemo, useState } from 'react'
import { format, parseISO, isToday, isTomorrow, addDays, startOfDay } from 'date-fns'
import { PostCard } from '@/components/posts/PostCard'
import { getDayOfWeek, cn, cardBase } from '@/lib/utils'
import type { PostWithRelations } from '@/lib/types'

interface AgendaViewProps {
  posts: PostWithRelations[]
}

type DateRange = '7days' | '14days' | '30days' | 'all'

const DATE_RANGES: { id: DateRange; label: string }[] = [
  { id: '7days', label: 'Next 7 Days' },
  { id: '14days', label: 'Next 2 Weeks' },
  { id: '30days', label: 'Next 30 Days' },
  { id: 'all', label: 'All Posts' },
]

export function AgendaView({ posts }: AgendaViewProps) {
  const [dateRange, setDateRange] = useState<DateRange>('14days')

  // Filter posts by date range
  const filteredPosts = useMemo(() => {
    if (dateRange === 'all') return posts

    const today = startOfDay(new Date())
    const rangeMap: Record<DateRange, number> = {
      '7days': 7,
      '14days': 14,
      '30days': 30,
      all: Infinity,
    }
    const endDate = addDays(today, rangeMap[dateRange])

    return posts.filter((post) => {
      const postDate = parseISO(post.post_date)
      return postDate >= today && postDate <= endDate
    })
  }, [posts, dateRange])

  // Group posts by date
  const postsByDate = useMemo(() => {
    const grouped: Record<string, PostWithRelations[]> = {}
    filteredPosts.forEach((post) => {
      const dateKey = post.post_date
      if (!grouped[dateKey]) {
        grouped[dateKey] = []
      }
      grouped[dateKey].push(post)
    })
    return grouped
  }, [filteredPosts])

  // Sort dates
  const sortedDates = Object.keys(postsByDate).sort().reverse()

  const getDateLabel = (dateStr: string) => {
    const date = parseISO(dateStr)
    if (isToday(date)) return 'Today'
    if (isTomorrow(date)) return 'Tomorrow'
    return getDayOfWeek(dateStr)
  }

  return (
    <div className="space-y-6">
      {/* Date Range Selector */}
      <div className={cn(cardBase, 'p-4')}>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium text-gray-700">Show:</span>
          {DATE_RANGES.map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setDateRange(id)}
              className={`
                px-3 py-1.5 text-sm font-medium rounded-lg transition-colors
                ${dateRange === id
                  ? 'bg-primary-100 text-primary-700'
                  : 'text-gray-600 hover:bg-gray-100'
                }
              `}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Posts by Date */}
      {sortedDates.length === 0 ? (
        <div className={cn(cardBase, 'p-12 text-center')}>
          <p className="text-gray-500">No posts found in this date range</p>
        </div>
      ) : (
        sortedDates.map((date) => {
          const datePosts = postsByDate[date]
          const dateObj = parseISO(date)
          const isTodayDate = isToday(dateObj)

          return (
            <div key={date}>
              {/* Date Header */}
              <div className="flex items-center gap-3 mb-3">
                <div
                  className={`
                    flex items-center gap-2 px-3 py-1.5 rounded-lg
                    ${isTodayDate ? 'bg-primary-100' : 'bg-gray-100'}
                  `}
                >
                  <span
                    className={`text-sm font-semibold ${
                      isTodayDate ? 'text-primary-700' : 'text-gray-700'
                    }`}
                  >
                    {getDateLabel(date)}
                  </span>
                  <span className="text-sm text-gray-500">
                    {format(dateObj, 'MMM d, yyyy')}
                  </span>
                </div>
                <span className="text-sm text-gray-400">
                  {datePosts.length} {datePosts.length === 1 ? 'post' : 'posts'}
                </span>
              </div>

              {/* Posts */}
              <div className="space-y-3">
                {datePosts.map((post) => (
                  <PostCard key={post.id} post={post} />
                ))}
              </div>
            </div>
          )
        })
      )}
    </div>
  )
}
