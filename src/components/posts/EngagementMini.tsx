import { ThumbsUp, MessageCircle, Repeat2 } from 'lucide-react'
import type { PostAnalytics } from '@/lib/types'

interface EngagementMiniProps {
  analytics: PostAnalytics
}

function formatCount(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`
  return String(n)
}

export function EngagementMini({ analytics }: EngagementMiniProps) {
  const { reactions_total, comments_count, reposts_count } = analytics

  if (reactions_total === 0 && comments_count === 0 && reposts_count === 0) {
    return <span className="text-xs text-gray-400">No engagement</span>
  }

  return (
    <div className="flex items-center gap-3 text-xs text-gray-500">
      <span className="inline-flex items-center gap-1" title="Reactions">
        <ThumbsUp className="h-3 w-3" />
        {formatCount(reactions_total)}
      </span>
      <span className="inline-flex items-center gap-1" title="Comments">
        <MessageCircle className="h-3 w-3" />
        {formatCount(comments_count)}
      </span>
      <span className="inline-flex items-center gap-1" title="Reposts">
        <Repeat2 className="h-3 w-3" />
        {formatCount(reposts_count)}
      </span>
    </div>
  )
}
