// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Lead Pipeline Component (Phase 5)
 *
 * Kanban-style view of conversations organized by stage.
 */

import { useMemo } from 'react'
import { Plus } from 'lucide-react'
import { LeadCard } from './LeadCard'
import type { ConversationWithDetails, ConversationStage } from '@/lib/types'

interface LeadPipelineProps {
  conversations: ConversationWithDetails[]
  visibleStages?: ConversationStage[] | null
  onCardClick?: (conversation: ConversationWithDetails) => void
  onAddClick?: (stage: ConversationStage) => void
}

const stages: { key: ConversationStage; label: string; color: string }[] = [
  { key: 'new', label: 'New', color: 'bg-blue-500' },
  { key: 'engaged', label: 'Engaged', color: 'bg-purple-500' },
  { key: 'qualified', label: 'Qualified', color: 'bg-amber-500' },
  { key: 'proposal', label: 'Proposal', color: 'bg-orange-500' },
  { key: 'closed_won', label: 'Won', color: 'bg-green-500' },
  { key: 'closed_lost', label: 'Lost', color: 'bg-gray-400' },
]

export function LeadPipeline({ conversations, visibleStages, onCardClick, onAddClick }: LeadPipelineProps) {
  // Group conversations by stage
  const groupedConversations = useMemo(() => {
    const groups: Record<ConversationStage, ConversationWithDetails[]> = {
      new: [],
      engaged: [],
      qualified: [],
      proposal: [],
      closed_won: [],
      closed_lost: [],
    }

    conversations.forEach(conv => {
      groups[conv.stage].push(conv)
    })

    return groups
  }, [conversations])

  const filteredStages = visibleStages
    ? stages.filter(s => visibleStages.includes(s.key))
    : stages

  return (
    <div className="flex gap-4 overflow-x-auto pb-4 -mx-6 px-6">
      {filteredStages.map(stage => (
        <div
          key={stage.key}
          className="flex-shrink-0 w-72 bg-gray-50 rounded-xl border border-gray-200"
        >
          {/* Column header */}
          <div className="p-3 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${stage.color}`} />
                <h3 className="font-medium text-gray-900">{stage.label}</h3>
                <span className="px-2 py-0.5 text-xs font-medium bg-gray-200 text-gray-600 rounded-full">
                  {groupedConversations[stage.key].length}
                </span>
              </div>
              {onAddClick && stage.key !== 'closed_won' && stage.key !== 'closed_lost' && (
                <button
                  onClick={() => onAddClick(stage.key)}
                  className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded transition-colors"
                >
                  <Plus className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Column content */}
          <div className="p-2 space-y-2 max-h-[calc(100vh-280px)] overflow-y-auto">
            {groupedConversations[stage.key].length === 0 ? (
              <div className="p-4 text-center text-sm text-gray-400">
                No leads in this stage
              </div>
            ) : (
              groupedConversations[stage.key].map(conv => (
                <LeadCard
                  key={conv.id}
                  conversation={conv}
                  onClick={() => onCardClick?.(conv)}
                />
              ))
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
