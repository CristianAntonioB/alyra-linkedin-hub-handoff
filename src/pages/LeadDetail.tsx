// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Lead Detail Page (Phase 5)
 *
 * View and manage a single conversation with message and call history.
 */

import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { format } from 'date-fns'
import {
  ArrowLeft,
  Building2,
  ExternalLink,
  MessageSquare,
  Phone,
  Plus,
  Calendar,
  Send,
  Loader2,
  Trash2,
} from 'lucide-react'
import { PageContainer } from '@/components/layout/PageContainer'
import { cn, cardBase } from '@/lib/utils'
import { LeadForm, type LeadFormData } from '@/components/leads'
import {
  useConversation,
  updateConversation,
  deleteConversation,
  logMessage,
  logCall,
  moveToStage,
} from '@/hooks/useLeads'
import { useAuth } from '@/hooks/useAuth'
import type { ConversationStage, CallType } from '@/lib/types'

const stageColors: Record<ConversationStage, string> = {
  new: 'bg-blue-100 text-blue-700',
  engaged: 'bg-purple-100 text-purple-700',
  qualified: 'bg-amber-100 text-amber-700',
  proposal: 'bg-orange-100 text-orange-700',
  closed_won: 'bg-green-100 text-green-700',
  closed_lost: 'bg-gray-100 text-gray-500',
}

const stageLabels: Record<ConversationStage, string> = {
  new: 'New',
  engaged: 'Engaged',
  qualified: 'Qualified',
  proposal: 'Proposal',
  closed_won: 'Closed Won',
  closed_lost: 'Closed Lost',
}

export function LeadDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { profile } = useAuth()
  const { conversation, loading, refetch } = useConversation(id)

  const [showEditForm, setShowEditForm] = useState(false)
  const [newMessage, setNewMessage] = useState('')
  const [messageDirection, setMessageDirection] = useState<'inbound' | 'outbound'>('outbound')
  const [sendingMessage, setSendingMessage] = useState(false)
  const [showCallForm, setShowCallForm] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const handleEditSubmit = async (data: LeadFormData) => {
    if (!id) return
    await updateConversation(id, data)
    setShowEditForm(false)
    refetch()
  }

  const handleStageChange = async (stage: ConversationStage) => {
    if (!id) return
    await moveToStage(id, stage)
    refetch()
  }

  const handleSendMessage = async () => {
    if (!id || !newMessage.trim() || !profile?.id) return

    setSendingMessage(true)
    try {
      await logMessage({
        conversation_id: id,
        direction: messageDirection,
        message_text: newMessage.trim(),
        sent_at: new Date().toISOString(),
        logged_by: profile.id,
      })
      setNewMessage('')
      refetch()
    } finally {
      setSendingMessage(false)
    }
  }

  const handleLogCall = async (data: {
    call_type: CallType
    notes: string
    outcome: string
    duration_minutes: number
  }) => {
    if (!id || !profile?.id) return

    await logCall({
      conversation_id: id,
      call_type: data.call_type,
      scheduled_at: null,
      completed_at: new Date().toISOString(),
      duration_minutes: data.duration_minutes,
      outcome: data.outcome,
      notes: data.notes,
      logged_by: profile.id,
    })
    setShowCallForm(false)
    refetch()
  }

  const handleDelete = async () => {
    if (!id || !confirm('Are you sure you want to delete this lead? This cannot be undone.')) return

    setDeleting(true)
    try {
      await deleteConversation(id)
      navigate('/leads')
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <PageContainer title="Loading...">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      </PageContainer>
    )
  }

  if (!conversation) {
    return (
      <PageContainer title="Lead Not Found">
        <div className="text-center py-12">
          <p className="text-gray-500 mb-4">This lead could not be found.</p>
          <Link to="/leads" className="text-primary hover:underline">
            Back to Pipeline
          </Link>
        </div>
      </PageContainer>
    )
  }

  return (
    <PageContainer
      title={conversation.contact_name}
      subtitle={conversation.contact_company || 'No company'}
      actions={
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowEditForm(true)}
            className="px-4 py-2 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Edit
          </button>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      }
    >
      {/* Back link */}
      <Link
        to="/leads"
        className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Pipeline
      </Link>

      <div className="grid grid-cols-3 gap-6">
        {/* Main content */}
        <div className="col-span-2 space-y-6">
          {/* Stage selector */}
          <div className={cn(cardBase, 'p-4')}>
            <h3 className="text-sm font-medium text-gray-700 mb-3">Pipeline Stage</h3>
            <div className="flex gap-2 flex-wrap">
              {(Object.keys(stageLabels) as ConversationStage[]).map(stage => (
                <button
                  key={stage}
                  onClick={() => handleStageChange(stage)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    conversation.stage === stage
                      ? stageColors[stage]
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {stageLabels[stage]}
                </button>
              ))}
            </div>
          </div>

          {/* Messages */}
          <div className={cardBase}>
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
              <h3 className="font-medium text-gray-900 flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                Messages
              </h3>
            </div>

            <div className="p-4 space-y-3 max-h-96 overflow-y-auto">
              {conversation.messages?.length === 0 ? (
                <p className="text-center text-gray-400 py-4">No messages logged yet</p>
              ) : (
                conversation.messages?.map(msg => (
                  <div
                    key={msg.id}
                    className={`p-3 rounded-lg ${
                      msg.direction === 'outbound'
                        ? 'bg-primary/10 ml-8'
                        : 'bg-gray-100 mr-8'
                    }`}
                  >
                    <p className="text-sm text-gray-900">{msg.message_text}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {msg.direction === 'outbound' ? 'Sent' : 'Received'}{' '}
                      {format(new Date(msg.sent_at), 'MMM d, yyyy h:mm a')}
                    </p>
                  </div>
                ))
              )}
            </div>

            {/* New message input */}
            <div className="p-4 border-t border-gray-100">
              <div className="flex gap-2 mb-2">
                <button
                  onClick={() => setMessageDirection('outbound')}
                  className={`px-3 py-1 text-xs rounded-lg ${
                    messageDirection === 'outbound'
                      ? 'bg-primary text-white'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  Sent
                </button>
                <button
                  onClick={() => setMessageDirection('inbound')}
                  className={`px-3 py-1 text-xs rounded-lg ${
                    messageDirection === 'inbound'
                      ? 'bg-primary text-white'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  Received
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={e => setNewMessage(e.target.value)}
                  placeholder="Log a message..."
                  className="flex-1 px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  onKeyDown={e => e.key === 'Enter' && handleSendMessage()}
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!newMessage.trim() || sendingMessage}
                  className="p-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
                >
                  {sendingMessage ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Send className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Calls */}
          <div className={cardBase}>
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
              <h3 className="font-medium text-gray-900 flex items-center gap-2">
                <Phone className="h-4 w-4" />
                Calls
              </h3>
              <button
                onClick={() => setShowCallForm(true)}
                className="flex items-center gap-1 text-sm text-primary hover:text-primary/80"
              >
                <Plus className="h-4 w-4" />
                Log Call
              </button>
            </div>

            <div className="p-4 space-y-3">
              {conversation.calls?.length === 0 ? (
                <p className="text-center text-gray-400 py-4">No calls logged yet</p>
              ) : (
                conversation.calls?.map(call => (
                  <div key={call.id} className="p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-gray-900 capitalize">
                        {call.call_type?.replace('_', ' ') || 'Call'}
                      </span>
                      {call.duration_minutes && (
                        <span className="text-xs text-gray-500">
                          {call.duration_minutes} min
                        </span>
                      )}
                    </div>
                    {call.outcome && (
                      <p className="text-sm text-gray-600 mb-1">{call.outcome}</p>
                    )}
                    {call.notes && (
                      <p className="text-xs text-gray-500">{call.notes}</p>
                    )}
                    <p className="text-xs text-gray-400 mt-1">
                      {call.completed_at
                        ? format(new Date(call.completed_at), 'MMM d, yyyy h:mm a')
                        : 'Not completed'}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Contact info */}
          <div className={cn(cardBase, 'p-4')}>
            <h3 className="font-medium text-gray-900 mb-3">Contact Info</h3>

            <div className="space-y-3">
              {conversation.contact_company && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Building2 className="h-4 w-4 text-gray-400" />
                  {conversation.contact_company}
                </div>
              )}

              {conversation.contact_linkedin_url && (
                <a
                  href={conversation.contact_linkedin_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-sm text-[#0A66C2] hover:underline"
                >
                  <ExternalLink className="h-4 w-4" />
                  LinkedIn Profile
                </a>
              )}

              {conversation.source_type && (
                <div className="text-sm text-gray-500">
                  Source: <span className="capitalize">{conversation.source_type}</span>
                </div>
              )}

              {conversation.source_post && (
                <div className="text-sm text-gray-500">
                  From post: {conversation.source_post.topic}
                </div>
              )}
            </div>
          </div>

          {/* Next action */}
          {conversation.next_action && (
            <div className="bg-amber-50 rounded-xl border border-amber-200 p-4">
              <div className="flex items-center gap-2 text-amber-700 mb-2">
                <Calendar className="h-4 w-4" />
                <span className="font-medium">Next Action</span>
              </div>
              <p className="text-sm text-amber-800">{conversation.next_action}</p>
              {conversation.next_action_date && (
                <p className="text-xs text-amber-600 mt-1">
                  Due: {format(new Date(conversation.next_action_date), 'MMM d, yyyy')}
                </p>
              )}
            </div>
          )}

          {/* Notes */}
          {conversation.notes && (
            <div className={cn(cardBase, 'p-4')}>
              <h3 className="font-medium text-gray-900 mb-2">Notes</h3>
              <p className="text-sm text-gray-600 whitespace-pre-wrap">{conversation.notes}</p>
            </div>
          )}
        </div>
      </div>

      {/* Edit form modal */}
      {showEditForm && (
        <LeadForm
          conversation={conversation}
          onSubmit={handleEditSubmit}
          onCancel={() => setShowEditForm(false)}
        />
      )}

      {/* Call form modal */}
      {showCallForm && (
        <CallFormModal
          onSubmit={handleLogCall}
          onCancel={() => setShowCallForm(false)}
        />
      )}
    </PageContainer>
  )
}

// Simple call form modal
function CallFormModal({
  onSubmit,
  onCancel,
}: {
  onSubmit: (data: { call_type: CallType; notes: string; outcome: string; duration_minutes: number }) => void
  onCancel: () => void
}) {
  const [formData, setFormData] = useState({
    call_type: 'discovery' as CallType,
    notes: '',
    outcome: '',
    duration_minutes: 30,
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full mx-4 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Log Call</h3>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Call Type</label>
            <select
              value={formData.call_type}
              onChange={e => setFormData(prev => ({ ...prev, call_type: e.target.value as CallType }))}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg"
            >
              <option value="discovery">Discovery</option>
              <option value="demo">Demo</option>
              <option value="follow_up">Follow Up</option>
              <option value="co_build">Co-Build</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Duration (minutes)</label>
            <input
              type="number"
              value={formData.duration_minutes}
              onChange={e => setFormData(prev => ({ ...prev, duration_minutes: parseInt(e.target.value) || 0 }))}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Outcome</label>
            <input
              type="text"
              value={formData.outcome}
              onChange={e => setFormData(prev => ({ ...prev, outcome: e.target.value }))}
              placeholder="e.g., Scheduled follow-up demo"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea
              value={formData.notes}
              onChange={e => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              rows={3}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg resize-none"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-gray-700 hover:text-gray-900"
          >
            Cancel
          </button>
          <button
            onClick={() => onSubmit(formData)}
            className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
          >
            Log Call
          </button>
        </div>
      </div>
    </div>
  )
}
