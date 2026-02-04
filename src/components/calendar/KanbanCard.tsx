import { Link } from 'react-router-dom'
import { Calendar, User, AlertTriangle } from 'lucide-react'
import { PillarBadge } from '@/components/posts/PillarBadge'
import { formatDate, isAtRisk, truncate, statusAccentColors } from '@/lib/utils'
import type { PostWithRelations } from '@/lib/types'

interface KanbanCardProps {
  post: PostWithRelations
}

export function KanbanCard({ post }: KanbanCardProps) {
  const atRisk = isAtRisk(post.post_date, post.status)

  return (
    <Link
      to={`/posts/${post.id}`}
      className="block bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 hover:border-gray-200 group"
    >
      <div className="flex">
        <div
          className="w-1 rounded-l-xl flex-shrink-0"
          style={{ backgroundColor: statusAccentColors[post.status] }}
        />
        <div className="flex-1 p-3">
          {/* Top row: Pillar badge + At Risk warning */}
          <div className="flex items-center gap-2 mb-2">
            {post.content_pillar && (
              <PillarBadge name={post.content_pillar.name} />
            )}
            {atRisk && (
              <span className="inline-flex items-center gap-1 text-xs text-amber-600 font-medium ml-auto">
                <AlertTriangle className="h-3 w-3" />
                AT RISK
              </span>
            )}
          </div>

          {/* Topic */}
          <h4 className="text-sm font-medium text-gray-900 group-hover:text-primary-600 transition-colors mb-2">
            {truncate(post.topic, 60)}
          </h4>

          {/* Hook preview */}
          {post.hook && (
            <p className="text-xs text-gray-500 mb-3 line-clamp-2">
              {truncate(post.hook, 80)}
            </p>
          )}

          {/* Footer: Date + Owner */}
          <div className="flex items-center gap-3 text-xs text-gray-400">
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {formatDate(post.post_date)}
            </span>
            {post.owner && (
              <span className="flex items-center gap-1">
                <User className="h-3 w-3" />
                {post.owner.name.split(' ')[0]}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  )
}
