import { StatusBadge } from './StatusBadge'
import { getRelativeTime } from '@/lib/utils'
import type { StatusHistoryEntry, PostStatus } from '@/lib/types'

interface StatusHistoryProps {
  history: StatusHistoryEntry[]
}

export function StatusHistory({ history }: StatusHistoryProps) {
  if (history.length === 0) {
    return (
      <p className="text-sm text-gray-500">No status changes yet</p>
    )
  }

  return (
    <div className="space-y-3">
      {history.map((entry) => (
        <div key={entry.id} className="flex items-start gap-3">
          <div className="mt-0.5">
            <StatusBadge status={entry.new_status as PostStatus} size="sm" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-gray-600">
              {entry.previous_status && (
                <>
                  <span className="text-gray-400">{entry.previous_status}</span>
                  <span className="mx-1 text-gray-400">→</span>
                </>
              )}
              <span className="font-medium">{entry.new_status}</span>
            </p>
            <p className="text-xs text-gray-400">
              {getRelativeTime(entry.changed_at)}
              {entry.changed_by_profile && (
                <> by {entry.changed_by_profile.name}</>
              )}
            </p>
            {entry.notes && (
              <p className="mt-1 text-xs text-gray-500 italic">
                "{entry.notes}"
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
