// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Suggestion Card Component (Phase 5)
 *
 * Displays a repurpose suggestion with actions.
 */

import { format } from 'date-fns'
import {
  Image,
  Video,
  MessageSquare,
  Mail,
  FileText,
  TrendingUp,
  Check,
  X,
  ExternalLink,
  RotateCcw,
} from 'lucide-react'
import type { RepurposeSuggestionWithPost, RepurposeFormat, RepurposeStatus } from '@/lib/types'

interface SuggestionCardProps {
  suggestion: RepurposeSuggestionWithPost
  onAccept?: () => void
  onDismiss?: () => void
  onRevert?: () => void
  onComplete?: () => void
}

const formatIcons: Record<RepurposeFormat, typeof Image> = {
  carousel: Image,
  video_script: Video,
  thread: MessageSquare,
  newsletter: Mail,
  blog: FileText,
}

const formatLabels: Record<RepurposeFormat, string> = {
  carousel: 'Carousel',
  video_script: 'Video Script',
  thread: 'Thread',
  newsletter: 'Newsletter',
  blog: 'Blog Post',
}

const formatColors: Record<RepurposeFormat, string> = {
  carousel: 'bg-purple-100 text-purple-700',
  video_script: 'bg-red-100 text-red-700',
  thread: 'bg-blue-100 text-blue-700',
  newsletter: 'bg-green-100 text-green-700',
  blog: 'bg-orange-100 text-orange-700',
}

const statusColors: Record<RepurposeStatus, string> = {
  pending: 'bg-gray-100 text-gray-600',
  accepted: 'bg-blue-100 text-blue-700',
  dismissed: 'bg-gray-100 text-gray-400',
  completed: 'bg-green-100 text-green-700',
}

export function SuggestionCard({
  suggestion,
  onAccept,
  onDismiss,
  onRevert,
  onComplete,
}: SuggestionCardProps) {
  const FormatIcon = formatIcons[suggestion.suggested_format]
  const post = suggestion.source_post

  return (
    <div className="p-4 bg-white rounded-lg border border-gray-200 hover:shadow-md transition-shadow">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-3">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${formatColors[suggestion.suggested_format]}`}>
            <FormatIcon className="h-5 w-5" />
          </div>
          <div>
            <h4 className="font-medium text-gray-900">
              {formatLabels[suggestion.suggested_format]}
            </h4>
            <span className={`text-xs px-2 py-0.5 rounded-full ${statusColors[suggestion.status]}`}>
              {suggestion.status.charAt(0).toUpperCase() + suggestion.status.slice(1)}
            </span>
          </div>
        </div>

        {/* Actions */}
        {suggestion.status === 'pending' && (
          <div className="flex items-center gap-1">
            {onAccept && (
              <button
                onClick={onAccept}
                className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                title="Accept"
              >
                <Check className="h-4 w-4" />
              </button>
            )}
            {onDismiss && (
              <button
                onClick={onDismiss}
                className="p-1.5 text-gray-400 hover:bg-gray-100 rounded-lg transition-colors"
                title="Dismiss"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        )}

        {suggestion.status === 'accepted' && (
          <div className="flex items-center gap-1">
            {onRevert && (
              <button
                onClick={onRevert}
                className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                title="Revert to Pending"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
            {onComplete && (
              <button
                onClick={onComplete}
                className="px-3 py-1 text-sm bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
              >
                Mark Complete
              </button>
            )}
          </div>
        )}
      </div>

      {/* Source post info */}
      {post && (
        <div className="mb-3 p-3 bg-gray-50 rounded-lg">
          <p className="text-sm font-medium text-gray-700 mb-1">{post.topic}</p>
          {post.hook && (
            <p className="text-xs text-gray-500 italic truncate">&ldquo;{post.hook}&rdquo;</p>
          )}
          {post.analytics && (
            <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
              <span className="flex items-center gap-1">
                <TrendingUp className="h-3 w-3" />
                {post.analytics.impressions?.toLocaleString() || 0} impressions
              </span>
              <span>
                {((post.analytics.engagement_rate || 0) * 100).toFixed(1)}% engagement
              </span>
            </div>
          )}
        </div>
      )}

      {/* Suggested angle */}
      {suggestion.suggested_angle && (
        <p className="text-sm text-gray-600 mb-2">{suggestion.suggested_angle}</p>
      )}

      {/* Result post link */}
      {suggestion.result_post && (
        <a
          href={`/posts/${suggestion.result_post.id}`}
          className="flex items-center gap-1 text-sm text-primary hover:underline"
        >
          <ExternalLink className="h-3 w-3" />
          View created post
        </a>
      )}

      {/* Footer */}
      <p className="text-xs text-gray-400 mt-2">
        Created {format(new Date(suggestion.created_at), 'MMM d, yyyy')}
      </p>
    </div>
  )
}
