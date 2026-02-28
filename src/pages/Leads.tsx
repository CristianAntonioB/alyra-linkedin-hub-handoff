// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Leads Page (Phase 5)
 *
 * Pipeline view for managing conversations and leads.
 */

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Users, TrendingUp, Trophy, XCircle, ChevronRight } from 'lucide-react'
import { PageContainer } from '@/components/layout/PageContainer'
import { LeadPipeline, LeadForm, type LeadFormData } from '@/components/leads'
import { useConversations, useConversationStats, createConversation } from '@/hooks/useLeads'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/utils'
import type { ConversationStage, ConversationWithDetails } from '@/lib/types'

export function Leads() {
  const navigate = useNavigate()
  const { profile } = useAuth()
  const { conversations, loading, refetch } = useConversations()
  const { stats } = useConversationStats()

  const [showForm, setShowForm] = useState(false)
  const [defaultStage, setDefaultStage] = useState<ConversationStage>('new')
  const [stageFilter, setStageFilter] = useState<'all' | 'active' | 'won' | 'lost' | null>(null)

  const handleAddClick = (stage: ConversationStage) => {
    setDefaultStage(stage)
    setShowForm(true)
  }

  const handleCardClick = (conversation: ConversationWithDetails) => {
    navigate(`/leads/${conversation.id}`)
  }

  const handleFormSubmit = async (data: LeadFormData) => {
    if (!profile?.id) return

    await createConversation({
      profile_id: profile.id,
      ...data,
    })

    setShowForm(false)
    refetch()
  }

  // Map stageFilter to visible pipeline stages
  const visibleStages: ConversationStage[] | null =
    stageFilter === 'active' ? ['new', 'engaged', 'qualified', 'proposal']
    : stageFilter === 'won' ? ['closed_won']
    : stageFilter === 'lost' ? ['closed_lost']
    : null

  return (
    <PageContainer
      title="Lead Pipeline"
      subtitle="Track conversations and manage your sales pipeline"
      actions={
        <button
          onClick={() => handleAddClick('new')}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Lead
        </button>
      }
    >
      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {/* Total Leads */}
        <div
          onClick={() => setStageFilter(prev => prev === 'all' ? null : 'all')}
          role="button"
          tabIndex={0}
          className={cn(
            'group relative bg-white rounded-xl border shadow-card p-4 cursor-pointer overflow-hidden',
            'transition-all duration-200 hover:shadow-card-hover hover:scale-[1.02]',
            stageFilter === 'all'
              ? 'border-blue-300 ring-2 ring-blue-200 shadow-[0_0_20px_rgba(59,130,246,0.10)]'
              : 'border-gray-200/80 hover:border-blue-200'
          )}
        >
          <div className={cn(
            'absolute top-0 left-0 right-0 h-1 rounded-t-xl transition-opacity',
            stageFilter === 'all'
              ? 'bg-blue-400 opacity-100'
              : 'bg-blue-300 opacity-0 group-hover:opacity-100'
          )} />
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-100">
              <Users className="h-5 w-5 text-blue-600" />
            </div>
            <div className="flex-1">
              <p className="text-2xl font-semibold text-gray-900">{stats.total}</p>
              <p className="text-sm text-gray-500">Total Leads</p>
            </div>
            <ChevronRight className="h-4 w-4 text-gray-300 transition-all duration-200 group-hover:text-blue-500 group-hover:translate-x-0.5" />
          </div>
        </div>

        {/* Active Pipeline */}
        <div
          onClick={() => setStageFilter(prev => prev === 'active' ? null : 'active')}
          role="button"
          tabIndex={0}
          className={cn(
            'group relative bg-white rounded-xl border shadow-card p-4 cursor-pointer overflow-hidden',
            'transition-all duration-200 hover:shadow-card-hover hover:scale-[1.02]',
            stageFilter === 'active'
              ? 'border-purple-300 ring-2 ring-purple-200 shadow-[0_0_20px_rgba(168,85,247,0.10)]'
              : 'border-gray-200/80 hover:border-purple-200'
          )}
        >
          <div className={cn(
            'absolute top-0 left-0 right-0 h-1 rounded-t-xl transition-opacity',
            stageFilter === 'active'
              ? 'bg-purple-400 opacity-100'
              : 'bg-purple-300 opacity-0 group-hover:opacity-100'
          )} />
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-purple-100">
              <TrendingUp className="h-5 w-5 text-purple-600" />
            </div>
            <div className="flex-1">
              <p className="text-2xl font-semibold text-gray-900">{stats.new + stats.engaged + stats.qualified + stats.proposal}</p>
              <p className="text-sm text-gray-500">Active Pipeline</p>
            </div>
            <ChevronRight className="h-4 w-4 text-gray-300 transition-all duration-200 group-hover:text-purple-500 group-hover:translate-x-0.5" />
          </div>
        </div>

        {/* Closed Won */}
        <div
          onClick={() => setStageFilter(prev => prev === 'won' ? null : 'won')}
          role="button"
          tabIndex={0}
          className={cn(
            'group relative bg-white rounded-xl border shadow-card p-4 cursor-pointer overflow-hidden',
            'transition-all duration-200 hover:shadow-card-hover hover:scale-[1.02]',
            stageFilter === 'won'
              ? 'border-green-300 ring-2 ring-green-200 shadow-[0_0_20px_rgba(34,197,94,0.10)]'
              : 'border-gray-200/80 hover:border-green-200'
          )}
        >
          <div className={cn(
            'absolute top-0 left-0 right-0 h-1 rounded-t-xl transition-opacity',
            stageFilter === 'won'
              ? 'bg-green-400 opacity-100'
              : 'bg-green-300 opacity-0 group-hover:opacity-100'
          )} />
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-green-100">
              <Trophy className="h-5 w-5 text-green-600" />
            </div>
            <div className="flex-1">
              <p className="text-2xl font-semibold text-gray-900">{stats.closed_won}</p>
              <p className="text-sm text-gray-500">Closed Won</p>
            </div>
            <ChevronRight className="h-4 w-4 text-gray-300 transition-all duration-200 group-hover:text-green-500 group-hover:translate-x-0.5" />
          </div>
        </div>

        {/* Closed Lost */}
        <div
          onClick={() => setStageFilter(prev => prev === 'lost' ? null : 'lost')}
          role="button"
          tabIndex={0}
          className={cn(
            'group relative bg-white rounded-xl border shadow-card p-4 cursor-pointer overflow-hidden',
            'transition-all duration-200 hover:shadow-card-hover hover:scale-[1.02]',
            stageFilter === 'lost'
              ? 'border-gray-400 ring-2 ring-gray-300 shadow-[0_0_20px_rgba(156,163,175,0.10)]'
              : 'border-gray-200/80 hover:border-gray-300'
          )}
        >
          <div className={cn(
            'absolute top-0 left-0 right-0 h-1 rounded-t-xl transition-opacity',
            stageFilter === 'lost'
              ? 'bg-gray-400 opacity-100'
              : 'bg-gray-300 opacity-0 group-hover:opacity-100'
          )} />
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-gray-100">
              <XCircle className="h-5 w-5 text-gray-500" />
            </div>
            <div className="flex-1">
              <p className="text-2xl font-semibold text-gray-900">{stats.closed_lost}</p>
              <p className="text-sm text-gray-500">Closed Lost</p>
            </div>
            <ChevronRight className="h-4 w-4 text-gray-300 transition-all duration-200 group-hover:text-gray-500 group-hover:translate-x-0.5" />
          </div>
        </div>
      </div>

      {/* Pipeline */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : conversations.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-xl border border-gray-200">
          <Users className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No leads yet</h3>
          <p className="text-gray-500 mb-4">
            Start tracking conversations from your LinkedIn posts
          </p>
          <button
            onClick={() => handleAddClick('new')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Your First Lead
          </button>
        </div>
      ) : (
        <LeadPipeline
          conversations={conversations}
          visibleStages={visibleStages}
          onCardClick={handleCardClick}
          onAddClick={handleAddClick}
        />
      )}

      {/* Form Modal */}
      {showForm && (
        <LeadForm
          defaultStage={defaultStage}
          onSubmit={handleFormSubmit}
          onCancel={() => setShowForm(false)}
        />
      )}
    </PageContainer>
  )
}
