// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useMemo } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isToday,
  addMonths,
  subMonths,
  format,
} from 'date-fns'
import { MiniPostCard } from './MiniPostCard'
import { cn, cardBase } from '@/lib/utils'
import type { PostWithRelations } from '@/lib/types'

interface MonthCalendarViewProps {
  posts: PostWithRelations[]
  selectedDate: Date
  onDateChange: (date: Date) => void
  onViewDay: (date: Date) => void
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MAX_VISIBLE_POSTS = 3

export function MonthCalendarView({
  posts,
  selectedDate,
  onDateChange,
  onViewDay,
}: MonthCalendarViewProps) {
  // Calculate calendar grid days
  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(selectedDate)
    const monthEnd = endOfMonth(selectedDate)
    const calendarStart = startOfWeek(monthStart)
    const calendarEnd = endOfWeek(monthEnd)
    return eachDayOfInterval({ start: calendarStart, end: calendarEnd })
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

  const handlePrevMonth = () => onDateChange(subMonths(selectedDate, 1))
  const handleNextMonth = () => onDateChange(addMonths(selectedDate, 1))
  const handleToday = () => onDateChange(new Date())

  return (
    <div className={cn(cardBase, 'overflow-hidden')}>
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
        <div className="flex items-center gap-4">
          <h2 className="text-lg font-semibold text-gray-900">
            {format(selectedDate, 'MMMM yyyy')}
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
            onClick={handlePrevMonth}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            onClick={handleNextMonth}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Weekday Headers */}
      <div className="grid grid-cols-7 border-b border-gray-100">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="px-2 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7">
        {calendarDays.map((day, index) => {
          const dateKey = format(day, 'yyyy-MM-dd')
          const dayPosts = postsByDate[dateKey] || []
          const isCurrentMonth = isSameMonth(day, selectedDate)
          const isCurrentDay = isToday(day)
          const visiblePosts = dayPosts.slice(0, MAX_VISIBLE_POSTS)
          const remainingCount = dayPosts.length - MAX_VISIBLE_POSTS

          return (
            <div
              key={index}
              className={`
                min-h-[120px] border-b border-r border-gray-100 p-2
                ${!isCurrentMonth ? 'bg-gray-50' : 'bg-white'}
                ${index % 7 === 6 ? 'border-r-0' : ''}
              `}
            >
              {/* Day Number + Capacity Badge */}
              <div className="flex items-center justify-between mb-1">
                <button
                  onClick={() => onViewDay(day)}
                  className={`
                    w-7 h-7 flex items-center justify-center text-sm font-medium rounded-full transition-colors
                    ${isCurrentDay
                      ? 'bg-primary-600 text-white'
                      : isCurrentMonth
                      ? 'text-gray-900 hover:bg-gray-100'
                      : 'text-gray-400 hover:bg-gray-100'
                    }
                  `}
                >
                  {format(day, 'd')}
                </button>
                {dayPosts.length > 0 && (
                  <span
                    className={`
                      text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none
                      ${dayPosts.length <= 2
                        ? 'bg-green-100 text-green-700'
                        : dayPosts.length === 3
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-red-100 text-red-700'
                      }
                    `}
                    title={`${dayPosts.length} post${dayPosts.length !== 1 ? 's' : ''} scheduled`}
                  >
                    {dayPosts.length}
                  </span>
                )}
              </div>

              {/* Posts */}
              <div className="space-y-0.5">
                {visiblePosts.map((post) => (
                  <MiniPostCard key={post.id} post={post} showTime />
                ))}
                {remainingCount > 0 && (
                  <button
                    onClick={() => onViewDay(day)}
                    className="w-full text-left px-1.5 py-1 text-xs text-gray-500 hover:text-primary-600 hover:bg-gray-50 rounded transition-colors"
                  >
                    +{remainingCount} more
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
