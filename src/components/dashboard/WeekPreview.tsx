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
          <h3 className="text-lg font-medium text-gray-900">Week Ahead</h3>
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
        <h3 className="text-lg font-medium text-gray-900">Week Ahead</h3>
      </div>
      <div className="grid grid-cols-7 gap-2">
        {days.map((day) => {
          const isToday = isSameDay(day.date, today)
          return (
            <button
              key={day.dateStr}
              onClick={() => handleDayClick(day.dateStr)}
              className={cn(
                'flex flex-col items-center rounded-lg py-2 px-1 transition-colors duration-150',
                'hover:bg-primary-50 cursor-pointer',
                isToday
                  ? 'bg-primary-50 ring-1 ring-primary-200'
                  : 'bg-gray-50'
              )}
            >
              <span className={cn(
                'text-[10px] font-medium uppercase tracking-wide',
                isToday ? 'text-primary-700' : 'text-gray-400'
              )}>
                {format(day.date, 'EEE')}
              </span>
              <span className={cn(
                'text-sm font-semibold mt-0.5',
                isToday ? 'text-primary-700' : 'text-gray-700'
              )}>
                {format(day.date, 'd')}
              </span>
              <div className="mt-2 min-h-[20px] flex flex-wrap gap-1 justify-center">
                {day.posts.length === 0 ? (
                  <span className="text-[10px] text-gray-300">—</span>
                ) : (
                  day.posts.map((p, i) => (
                    <span
                      key={i}
                      className={cn('w-2 h-2 rounded-full', statusDotColors[p.status])}
                      title={p.status}
                    />
                  ))
                )}
              </div>
              {day.posts.length > 0 && (
                <span className="text-[10px] text-gray-500 mt-1">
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
