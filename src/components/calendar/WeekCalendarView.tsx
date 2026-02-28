// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useMemo } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import {
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isToday,
  addWeeks,
  subWeeks,
  format,
} from 'date-fns'
import { MiniPostCard } from './MiniPostCard'
import { cn, cardBase } from '@/lib/utils'
import type { PostWithRelations } from '@/lib/types'

interface WeekCalendarViewProps {
  posts: PostWithRelations[]
  selectedDate: Date
  onDateChange: (date: Date) => void
}

export function WeekCalendarView({
  posts,
  selectedDate,
  onDateChange,
}: WeekCalendarViewProps) {
  // Calculate week days
  const weekDays = useMemo(() => {
    const weekStart = startOfWeek(selectedDate)
    const weekEnd = endOfWeek(selectedDate)
    return eachDayOfInterval({ start: weekStart, end: weekEnd })
  }, [selectedDate])

  // Group posts by date
  const postsByDate = useMemo(() => {
    const grouped: Record<string, PostWithRelations[]> = {}
    posts.forEach((post) => {
      const dateKey = post.post_date
      if (!grouped[dateKey]) {
        grouped[dateKey] = []
      }
      grouped[dateKey].push(post)
    })
    return grouped
  }, [posts])

  const handlePrevWeek = () => onDateChange(subWeeks(selectedDate, 1))
  const handleNextWeek = () => onDateChange(addWeeks(selectedDate, 1))
  const handleToday = () => onDateChange(new Date())

  const weekStart = startOfWeek(selectedDate)
  const weekEnd = endOfWeek(selectedDate)

  return (
    <div className={cn(cardBase, 'overflow-hidden')}>
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
        <div className="flex items-center gap-4">
          <h2 className="text-lg font-semibold text-gray-900">
            {format(weekStart, 'MMM d')} - {format(weekEnd, 'MMM d, yyyy')}
          </h2>
          <button
            onClick={handleToday}
            className="px-3 py-1 text-sm font-medium text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
          >
            Today
          </button>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={handlePrevWeek}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            onClick={handleNextWeek}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Week Grid */}
      <div className="grid grid-cols-7 divide-x divide-gray-100">
        {weekDays.map((day) => {
          const dateKey = format(day, 'yyyy-MM-dd')
          const dayPosts = postsByDate[dateKey] || []
          const isCurrentDay = isToday(day)

          return (
            <div
              key={dateKey}
              className={`min-h-[400px] ${isCurrentDay ? 'bg-primary-50/30' : ''}`}
            >
              {/* Day Header */}
              <div
                className={`
                  sticky top-0 px-3 py-3 border-b border-gray-100 text-center
                  ${isCurrentDay ? 'bg-primary-50' : 'bg-gray-50'}
                `}
              >
                <p className="text-xs font-medium text-gray-500 uppercase">
                  {format(day, 'EEE')}
                </p>
                <p
                  className={`
                    mt-1 w-8 h-8 mx-auto flex items-center justify-center text-sm font-semibold rounded-full
                    ${isCurrentDay ? 'bg-primary-600 text-white' : 'text-gray-900'}
                  `}
                >
                  {format(day, 'd')}
                </p>
              </div>

              {/* Posts */}
              <div className="p-2 space-y-1">
                {dayPosts.length === 0 ? (
                  <p className="text-xs text-gray-400 text-center py-4">No posts</p>
                ) : (
                  dayPosts.map((post) => (
                    <MiniPostCard key={post.id} post={post} showTime />
                  ))
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
