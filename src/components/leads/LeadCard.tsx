// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Lead Card Component (Phase 5)
 *
 * Displays a conversation/lead in a compact card format for the pipeline.
 */

import { formatDistanceToNow } from 'date-fns'
import { Building2, MessageSquare, Phone, Calendar, ExternalLink } from 'lucide-react'
import type { ConversationWithDetails, ConversationStage } from '@/lib/types'

interface LeadCardProps {
  conversation: ConversationWithDetails
  onClick?: () => void
}

const stageColors: Record<ConversationStage, { bg: string; text: string; border: string }> = {
  new: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  engaged: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
  qualified: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  proposal: { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200' },
  closed_won: { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200' },
  closed_lost: { bg: 'bg-gray-50', text: 'text-gray-500', border: 'border-gray-200' },
}

const stageLabels: Record<ConversationStage, string> = {
  new: 'New',
  engaged: 'Engaged',
  qualified: 'Qualified',
  proposal: 'Proposal',
  closed_won: 'Won',
  closed_lost: 'Lost',
}

export function LeadCard({ conversation, onClick }: LeadCardProps) {
  const colors = stageColors[conversation.stage]
  const messageCount = conversation.messages?.length || 0
  const callCount = conversation.calls?.length || 0

  return (
    <div
      onClick={onClick}
      className={`p-4 bg-white rounded-lg border ${colors.border} hover:shadow-md transition-shadow cursor-pointer`}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1 min-w-0">
          <h4 className="font-medium text-gray-900 truncate">{conversation.contact_name}</h4>
          {conversation.contact_company && (
            <p className="text-sm text-gray-500 flex items-center gap-1 truncate">
              <Building2 className="h-3 w-3 flex-shrink-0" />
              {conversation.contact_company}
            </p>
          )}
        </div>
        {conversation.contact_linkedin_url && (
          <a
            href={conversation.contact_linkedin_url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={e => e.stopPropagation()}
            className="p-1 text-gray-400 hover:text-[#0A66C2] transition-colors"
          >
            <ExternalLink className="h-4 w-4" />
          </a>
        )}
      </div>

      {/* Source post */}
      {conversation.source_post && (
        <p className="text-xs text-gray-500 mb-2 truncate">
          From: {conversation.source_post.topic}
        </p>
      )}

      {/* Activity indicators */}
      <div className="flex items-center gap-3 text-xs text-gray-500 mb-2">
        {messageCount > 0 && (
          <span className="flex items-center gap-1">
            <MessageSquare className="h-3 w-3" />
            {messageCount}
          </span>
        )}
        {callCount > 0 && (
          <span className="flex items-center gap-1">
            <Phone className="h-3 w-3" />
            {callCount}
          </span>
        )}
      </div>

      {/* Next action */}
      {conversation.next_action && (
        <div className="flex items-center gap-1 text-xs text-amber-600 mb-2">
          <Calendar className="h-3 w-3" />
          <span className="truncate">{conversation.next_action}</span>
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-2 border-t border-gray-100">
        <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${colors.bg} ${colors.text}`}>
          {stageLabels[conversation.stage]}
        </span>
        <span className="text-xs text-gray-400">
          {formatDistanceToNow(new Date(conversation.updated_at), { addSuffix: true })}
        </span>
      </div>
    </div>
  )
}
