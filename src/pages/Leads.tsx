/**
 * Leads Page (Phase 5)
 *
 * Pipeline view for managing conversations and leads.
 */

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Users, TrendingUp, Trophy, XCircle } from 'lucide-react'
import { PageContainer } from '@/components/layout/PageContainer'
import { LeadPipeline, LeadForm, type LeadFormData } from '@/components/leads'
import { useConversations, useConversationStats, createConversation } from '@/hooks/useLeads'
import { useAuth } from '@/hooks/useAuth'
import type { ConversationStage, ConversationWithDetails } from '@/lib/types'

export function Leads() {
  const navigate = useNavigate()
  const { profile } = useAuth()
  const { conversations, loading, refetch } = useConversations()
  const { stats } = useConversationStats()

  const [showForm, setShowForm] = useState(false)
  const [defaultStage, setDefaultStage] = useState<ConversationStage>('new')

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

  // Stats cards
  const statCards = [
    {
      label: 'Total Leads',
      value: stats.total,
      icon: Users,
      color: 'bg-blue-500',
    },
    {
      label: 'Active Pipeline',
      value: stats.new + stats.engaged + stats.qualified + stats.proposal,
      icon: TrendingUp,
      color: 'bg-purple-500',
    },
    {
      label: 'Closed Won',
      value: stats.closed_won,
      icon: Trophy,
      color: 'bg-green-500',
    },
    {
      label: 'Closed Lost',
      value: stats.closed_lost,
      icon: XCircle,
      color: 'bg-gray-400',
    },
  ]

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
        {statCards.map(stat => (
          <div
            key={stat.label}
            className="bg-white rounded-xl border border-gray-100 shadow-card p-4"
          >
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${stat.color}`}>
                <stat.icon className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-2xl font-semibold text-gray-900">{stat.value}</p>
                <p className="text-sm text-gray-500">{stat.label}</p>
              </div>
            </div>
          </div>
        ))}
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
