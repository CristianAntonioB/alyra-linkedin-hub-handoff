// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Lead Form Component (Phase 5)
 *
 * Form for creating and editing conversations/leads.
 */

import { useState, useEffect } from 'react'
import { X, Loader2 } from 'lucide-react'
import { usePosts } from '@/hooks/usePosts'
import type {
  Conversation,
  ConversationStage,
  ConversationSource,
} from '@/lib/types'

interface LeadFormProps {
  conversation?: Conversation | null
  defaultStage?: ConversationStage
  onSubmit: (data: LeadFormData) => Promise<void>
  onCancel: () => void
}

export interface LeadFormData {
  contact_name: string
  contact_linkedin_url: string | null
  contact_company: string | null
  source_post_id: string | null
  source_type: ConversationSource | null
  stage: ConversationStage
  notes: string | null
  next_action: string | null
  next_action_date: string | null
}

const sourceTypes: { value: ConversationSource; label: string }[] = [
  { value: 'dm', label: 'Direct Message' },
  { value: 'comment', label: 'Post Comment' },
  { value: 'external', label: 'External Referral' },
  { value: 'referral', label: 'Internal Referral' },
]

const stageOptions: { value: ConversationStage; label: string }[] = [
  { value: 'new', label: 'New' },
  { value: 'engaged', label: 'Engaged' },
  { value: 'qualified', label: 'Qualified' },
  { value: 'proposal', label: 'Proposal' },
  { value: 'closed_won', label: 'Closed Won' },
  { value: 'closed_lost', label: 'Closed Lost' },
]

export function LeadForm({ conversation, defaultStage, onSubmit, onCancel }: LeadFormProps) {
  const [formData, setFormData] = useState<LeadFormData>({
    contact_name: '',
    contact_linkedin_url: null,
    contact_company: null,
    source_post_id: null,
    source_type: null,
    stage: defaultStage || 'new',
    notes: null,
    next_action: null,
    next_action_date: null,
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Load posts for source selection
  const { posts } = usePosts({ status: 'Posted' })

  // Populate form with existing conversation data
  useEffect(() => {
    if (conversation) {
      setFormData({
        contact_name: conversation.contact_name,
        contact_linkedin_url: conversation.contact_linkedin_url,
        contact_company: conversation.contact_company,
        source_post_id: conversation.source_post_id,
        source_type: conversation.source_type,
        stage: conversation.stage,
        notes: conversation.notes,
        next_action: conversation.next_action,
        next_action_date: conversation.next_action_date,
      })
    }
  }, [conversation])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!formData.contact_name.trim()) {
      setError('Contact name is required')
      return
    }

    setSaving(true)
    try {
      await onSubmit(formData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value || null,
    }))
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-xl max-w-lg w-full mx-4 max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900">
            {conversation ? 'Edit Lead' : 'Add New Lead'}
          </h3>
          <button
            onClick={onCancel}
            className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
          <div className="p-6 space-y-4">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                {error}
              </div>
            )}

            {/* Contact name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Contact Name *
              </label>
              <input
                type="text"
                name="contact_name"
                value={formData.contact_name}
                onChange={handleChange}
                placeholder="John Smith"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            {/* Company */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Company
              </label>
              <input
                type="text"
                name="contact_company"
                value={formData.contact_company || ''}
                onChange={handleChange}
                placeholder="Acme Insurance"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            {/* LinkedIn URL */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                LinkedIn Profile URL
              </label>
              <input
                type="url"
                name="contact_linkedin_url"
                value={formData.contact_linkedin_url || ''}
                onChange={handleChange}
                placeholder="https://linkedin.com/in/johnsmith"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            {/* Source */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Source Type
                </label>
                <select
                  name="source_type"
                  value={formData.source_type || ''}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="">Select source...</option>
                  {sourceTypes.map(type => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Stage
                </label>
                <select
                  name="stage"
                  value={formData.stage}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  {stageOptions.map(stage => (
                    <option key={stage.value} value={stage.value}>
                      {stage.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Source Post */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Source Post
              </label>
              <select
                name="source_post_id"
                value={formData.source_post_id || ''}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="">Select post...</option>
                {posts.map(post => (
                  <option key={post.id} value={post.id}>
                    {post.topic}
                  </option>
                ))}
              </select>
            </div>

            {/* Next Action */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Next Action
                </label>
                <input
                  type="text"
                  name="next_action"
                  value={formData.next_action || ''}
                  onChange={handleChange}
                  placeholder="Follow up call"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Action Date
                </label>
                <input
                  type="date"
                  name="next_action_date"
                  value={formData.next_action_date || ''}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Notes
              </label>
              <textarea
                name="notes"
                value={formData.notes || ''}
                onChange={handleChange}
                rows={3}
                placeholder="Add any relevant notes..."
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 px-6 py-4 bg-gray-50 border-t border-gray-100">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-gray-700 hover:text-gray-900 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {conversation ? 'Save Changes' : 'Add Lead'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
