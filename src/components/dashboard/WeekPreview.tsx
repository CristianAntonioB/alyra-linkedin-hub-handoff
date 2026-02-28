// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { addDays, format, startOfDay, isSameDay } from 'date-fns'
import { CalendarDays } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { cn, cardBase } from '@/lib/utils'
import type { PostStatus } from '@/lib/types'

const statusDotColors: Record<PostStatus, string> = {
  Planned: 'bg-gray-400',
  Drafting: 'bg-blue-400',
  Review: 'bg-amber-400',
  Approved: 'bg-green-500',
  Scheduled: 'bg-purple-500',
  Posted: 'bg-indigo-500',
}

interface DayData {
  date: Date
  dateStr: string
  posts: { status: PostStatus }[]
}

export function WeekPreview() {
  const navigate = useNavigate()
  const [days, setDays] = useState<DayData[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchWeek = async () => {
      const today = startOfDay(new Date())
      const endDate = addDays(today, 6)
      const todayStr = format(today, 'yyyy-MM-dd')
      const endStr = format(endDate, 'yyyy-MM-dd')

      const { data } = await supabase
        .from('posts')
        .select('post_date, status')
        .gte('post_date', todayStr)
        .lte('post_date', endStr)
        .order('post_date', { ascending: true })

      const weekDays: DayData[] = Array.from({ length: 7 }, (_, i) => {
        const date = addDays(today, i)
        const dateStr = format(date, 'yyyy-MM-dd')
        return {
          date,
          dateStr,
          posts: (data ?? [])
            .filter((p) => p.post_date === dateStr)
            .map((p) => ({ status: p.status as PostStatus })),
        }
      })

      setDays(weekDays)
      setLoading(false)
    }

    fetchWeek()
  }, [])

  const handleDayClick = (dateStr: string) => {
    navigate(`/calendar?date=${dateStr}&view=day`)
  }

  if (loading) {
    return (
      <div className={cn(cardBase, 'p-6')}>
        <div className="flex items-center gap-2 mb-4">
          <CalendarDays className="h-5 w-5 text-primary-600" />
          <h3 className="text-lg font-semibold tracking-tight text-gray-900">Week Ahead</h3>
        </div>
        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="h-3 bg-gray-100 rounded mb-2 w-8 mx-auto" />
              <div className="h-16 bg-gray-50 rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  const today = startOfDay(new Date())

  return (
    <div className={cn(cardBase, 'p-6')}>
      <div className="flex items-center gap-2 mb-4">
        <CalendarDays className="h-5 w-5 text-primary-600" />
        <h3 className="text-lg font-semibold tracking-tight text-gray-900">Week Ahead</h3>
      </div>
      <div className="grid grid-cols-7 gap-2">
        {days.map((day) => {
          const isToday = isSameDay(day.date, today)
          return (
            <button
              key={day.dateStr}
              onClick={() => handleDayClick(day.dateStr)}
              className={cn(
                'flex flex-col items-center rounded-xl py-2.5 px-1.5 transition-all duration-200',
                'cursor-pointer',
                isToday
                  ? 'bg-gradient-brand text-white shadow-glow-brand animate-scale-in'
                  : day.posts.length > 0
                    ? 'bg-white/80 border border-primary-100/50 hover:border-primary-200 hover:scale-[1.05] active:scale-[0.97]'
                    : 'bg-gray-50/80 hover:bg-white/60 hover:border-gray-300 border border-transparent'
              )}
            >
              <span className={cn(
                'text-[10px] font-semibold uppercase tracking-wider',
                isToday ? 'text-white/80' : 'text-gray-400'
              )}>
                {format(day.date, 'EEE')}
              </span>
              <span className={cn(
                'text-sm font-bold mt-0.5',
                isToday ? 'text-white' : 'text-gray-700'
              )}>
                {format(day.date, 'd')}
              </span>
              <div className="mt-2 min-h-[20px] flex flex-wrap gap-1.5 justify-center">
                {day.posts.length === 0 ? (
                  <span className={cn('text-[10px]', isToday ? 'text-white/40' : 'text-gray-300')}>—</span>
                ) : (
                  day.posts.map((p, i) => (
                    <span
                      key={i}
                      className={cn(
                        'w-2.5 h-2.5 rounded-full ring-2',
                        isToday ? 'ring-white/30' : 'ring-white',
                        statusDotColors[p.status]
                      )}
                      title={p.status}
                    />
                  ))
                )}
              </div>
              {day.posts.length > 0 && (
                <span className={cn('text-[10px] mt-1', isToday ? 'text-white/70' : 'text-gray-500')}>
                  {day.posts.length}
                </span>
              )}
            </button>
          )
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1">
        {(['Approved', 'Review', 'Planned'] as PostStatus[]).map((status) => (
          <div key={status} className="flex items-center gap-1">
            <span className={cn('w-2 h-2 rounded-full', statusDotColors[status])} />
            <span className="text-[10px] text-gray-400">{status}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
