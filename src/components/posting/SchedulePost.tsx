/**
 * Schedule Post Component (Phase 5)
 *
 * Configure auto-scheduling for a post to LinkedIn.
 */

import { useState } from 'react'
import { Calendar, Clock, ToggleLeft, ToggleRight, AlertCircle } from 'lucide-react'
import { format, parseISO, isBefore, addMinutes } from 'date-fns'

interface SchedulePostProps {
  postDate: string
  scheduledTime: string | null
  autoScheduleEnabled: boolean
  hasLinkedInContent: boolean
  onDateChange: (date: string) => void
  onTimeChange: (time: string) => void
  onAutoScheduleChange: (enabled: boolean) => void
}

export function SchedulePost({
  postDate,
  scheduledTime,
  autoScheduleEnabled,
  hasLinkedInContent,
  onDateChange,
  onTimeChange,
  onAutoScheduleChange,
}: SchedulePostProps) {
  const [showWarning, setShowWarning] = useState(false)

  // Check if the scheduled time is in the past
  const isScheduledInPast = () => {
    if (!postDate || !scheduledTime) return false
    const scheduledDateTime = new Date(`${postDate}T${scheduledTime}`)
    return isBefore(scheduledDateTime, addMinutes(new Date(), -5))
  }

  const handleAutoScheduleToggle = () => {
    if (!autoScheduleEnabled && !hasLinkedInContent) {
      setShowWarning(true)
      setTimeout(() => setShowWarning(false), 3000)
      return
    }
    onAutoScheduleChange(!autoScheduleEnabled)
  }

  return (
    <div className="space-y-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
      <div className="flex items-center justify-between">
        <h3 className="font-medium text-gray-900">LinkedIn Scheduling</h3>
        <button
          type="button"
          onClick={handleAutoScheduleToggle}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors ${
            autoScheduleEnabled
              ? 'bg-primary text-white'
              : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
          }`}
        >
          {autoScheduleEnabled ? (
            <>
              <ToggleRight className="h-4 w-4" />
              <span className="text-sm">Auto-post enabled</span>
            </>
          ) : (
            <>
              <ToggleLeft className="h-4 w-4" />
              <span className="text-sm">Auto-post disabled</span>
            </>
          )}
        </button>
      </div>

      {showWarning && (
        <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-sm">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          <span>Add LinkedIn content before enabling auto-post</span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        {/* Date picker */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            <Calendar className="h-4 w-4 inline mr-1.5" />
            Post Date
          </label>
          <input
            type="date"
            value={postDate}
            onChange={e => onDateChange(e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>

        {/* Time picker */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            <Clock className="h-4 w-4 inline mr-1.5" />
            Post Time
          </label>
          <input
            type="time"
            value={scheduledTime || '09:00'}
            onChange={e => onTimeChange(e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>
      </div>

      {/* Status messages */}
      {autoScheduleEnabled && (
        <div className="space-y-2">
          {isScheduledInPast() ? (
            <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-sm">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              <span>
                Scheduled time is in the past. The post will be published on the next sync.
              </span>
            </div>
          ) : (
            <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-green-800 text-sm">
              This post will be automatically published to LinkedIn on{' '}
              <strong>
                {format(parseISO(postDate), 'MMMM d, yyyy')} at {scheduledTime || '09:00'}
              </strong>
            </div>
          )}
        </div>
      )}

      {!autoScheduleEnabled && (
        <p className="text-sm text-gray-500">
          Enable auto-post to automatically publish this content to LinkedIn at the scheduled time.
        </p>
      )}
    </div>
  )
}
