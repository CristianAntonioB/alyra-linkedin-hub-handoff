// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Clock, Image } from 'lucide-react'
import { isToday, addDays, subDays, format } from 'date-fns'
import { StatusBadge } from '@/components/posts/StatusBadge'
import { PillarBadge } from '@/components/posts/PillarBadge'
import { formatTime, statusAccentColors, truncate, cn, cardBase } from '@/lib/utils'
import type { PostWithRelations } from '@/lib/types'

interface DayCalendarViewProps {
  posts: PostWithRelations[]
  selectedDate: Date
  onDateChange: (date: Date) => void
}

// Generate time slots from 6 AM to 10 PM
const TIME_SLOTS = Array.from({ length: 17 }, (_, i) => i + 6) // 6-22

function getHourFromTime(timeStr: string | null): number | null {
  if (!timeStr) return null
  const parts = timeStr.split(':')
  return parseInt(parts[0], 10)
}

export function DayCalendarView({
  posts,
  selectedDate,
  onDateChange,
}: DayCalendarViewProps) {
  const dateKey = format(selectedDate, 'yyyy-MM-dd')
  const isCurrentDay = isToday(selectedDate)

  // Filter posts for selected date
  const dayPosts = useMemo(() => {
    return posts.filter((post) => post.post_date === dateKey)
  }, [posts, dateKey])

  // Separate scheduled and unscheduled posts
  const { scheduledPosts, unscheduledPosts } = useMemo(() => {
    const scheduled: Record<number, PostWithRelations[]> = {}
    const unscheduled: PostWithRelations[] = []

    dayPosts.forEach((post) => {
      const hour = getHourFromTime(post.scheduled_time)
      if (hour !== null && hour >= 6 && hour <= 22) {
        if (!scheduled[hour]) {
          scheduled[hour] = []
        }
        scheduled[hour].push(post)
      } else {
        unscheduled.push(post)
      }
    })

    return { scheduledPosts: scheduled, unscheduledPosts: unscheduled }
  }, [dayPosts])

  const handlePrevDay = () => onDateChange(subDays(selectedDate, 1))
  const handleNextDay = () => onDateChange(addDays(selectedDate, 1))
  const handleToday = () => onDateChange(new Date())

  return (
    <div className={cn(cardBase, 'overflow-hidden')}>
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
        <div className="flex items-center gap-4">
          <h2 className="text-lg font-semibold text-gray-900">
            {format(selectedDate, 'EEEE, MMMM d, yyyy')}
          </h2>
          {isCurrentDay && (
            <span className="px-2 py-0.5 text-xs font-medium bg-primary-100 text-primary-700 rounded-full">
              Today
            </span>
          )}
          {!isCurrentDay && (
            <button
              onClick={handleToday}
              className="px-3 py-1 text-sm font-medium text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
            >
              Today
            </button>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={handlePrevDay}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            onClick={handleNextDay}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Unscheduled Posts Section */}
      {unscheduledPosts.length > 0 && (
        <div className="px-6 py-4 bg-amber-50 border-b border-amber-100">
          <div className="flex items-center gap-2 mb-3">
            <Clock className="h-4 w-4 text-amber-600" />
            <h3 className="text-sm font-medium text-amber-800">
              Unscheduled ({unscheduledPosts.length})
            </h3>
          </div>
          <div className="space-y-2">
            {unscheduledPosts.map((post) => (
              <DayPostCard key={post.id} post={post} />
            ))}
          </div>
        </div>
      )}

      {/* Time Slots */}
      <div className="divide-y divide-gray-100">
        {TIME_SLOTS.map((hour) => {
          const hourPosts = scheduledPosts[hour] || []
          const timeLabel = format(new Date().setHours(hour, 0, 0, 0), 'h a')

          return (
            <div key={hour} className="flex min-h-[60px]">
              {/* Time Label */}
              <div className="w-20 flex-shrink-0 px-4 py-2 text-xs text-gray-400 text-right border-r border-gray-100">
                {timeLabel}
              </div>

              {/* Posts */}
              <div className="flex-1 px-4 py-2">
                {hourPosts.length > 0 ? (
                  <div className="space-y-2">
                    {hourPosts.map((post) => (
                      <DayPostCard key={post.id} post={post} />
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          )
        })}
      </div>

      {/* Empty State */}
      {dayPosts.length === 0 && (
        <div className="px-6 py-12 text-center">
          <p className="text-gray-500">No posts scheduled for this day</p>
        </div>
      )}
    </div>
  )
}

// Post card for day view
function DayPostCard({ post }: { post: PostWithRelations }) {
  return (
    <Link
      to={`/posts/${post.id}`}
      className="flex items-start gap-3 p-3 bg-white rounded-lg border border-gray-100 hover:border-gray-200 hover:shadow-sm transition-all duration-150"
    >
      <div
        className="w-1 h-full min-h-[40px] rounded-full flex-shrink-0"
        style={{ backgroundColor: statusAccentColors[post.status] }}
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <StatusBadge status={post.status} size="sm" />
          {post.content_pillar && (
            <PillarBadge name={post.content_pillar.name} />
          )}
          {post.image_path && (
            <span title="Image attached" className="flex-shrink-0">
              <Image className="h-3.5 w-3.5 text-sky-500" />
            </span>
          )}
          {post.scheduled_time && (
            <span className="text-xs text-gray-400">
              {formatTime(post.scheduled_time)}
            </span>
          )}
        </div>
        <p className="text-sm font-medium text-gray-900">{post.topic}</p>
        {post.hook && (
          <p className="text-xs text-gray-500 mt-0.5">{truncate(post.hook, 80)}</p>
        )}
      </div>
    </Link>
  )
}
