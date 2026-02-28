// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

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
    <div className="space-y-2">
      {history.map((entry) => (
        <div key={entry.id} className="bg-gray-50 rounded-lg p-2.5">
          <div className="flex items-center gap-2">
            {entry.previous_status && (
              <>
                <StatusBadge status={entry.previous_status as PostStatus} size="sm" />
                <span className="text-gray-300">→</span>
              </>
            )}
            <StatusBadge status={entry.new_status as PostStatus} size="sm" />
          </div>
          <p className="text-xs text-gray-400 mt-1">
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
      ))}
    </div>
  )
}
