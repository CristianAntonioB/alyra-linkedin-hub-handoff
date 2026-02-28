// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Swipe File Quick Add (Phase 28)
 *
 * Compact form for quickly adding a new swipe file item to the
 * knowledge base. Collects title, content, source author, source URL,
 * and inspiration notes.
 */

import { useState } from 'react'
import { X, Sparkles, Loader2 } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { createKBItem } from '@/services/knowledgeBase'

interface SwipeFileQuickAddProps {
  isOpen: boolean
  onClose: () => void
  onSaved: () => void
}

export function SwipeFileQuickAdd({ isOpen, onClose, onSaved }: SwipeFileQuickAddProps) {
  const { user } = useAuth()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [sourceAuthor, setSourceAuthor] = useState('')
  const [sourceUrl, setSourceUrl] = useState('')
  const [notes, setNotes] = useState('')

  if (!isOpen) return null

  const handleSave = async () => {
    if (!user?.id || !title.trim()) return

    setSaving(true)
    setError(null)

    try {
      await createKBItem({
        title: title.trim(),
        description: content.trim() || null,
        item_type: 'text',
        content_text: content.trim() || null,
        file_path: null,
        file_name: null,
        file_size: null,
        file_mime_type: null,
        tags: ['swipe-file'],
        is_swipe_file: true,
        source_url: sourceUrl.trim() || null,
        source_author: sourceAuthor.trim() || null,
        inspiration_notes: notes.trim() || null,
        created_by: user.id,
      })

      // Reset form
      setTitle('')
      setContent('')
      setSourceAuthor('')
      setSourceUrl('')
      setNotes('')
      onSaved()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg mx-4">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-500" />
            <h2 className="text-lg font-semibold text-gray-900">Add to Swipe File</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <div className="px-6 py-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g., Great hook from Dave Gerhardt"
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-300 focus:border-amber-300"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Content / Post Text</label>
            <textarea
              value={content}
              onChange={e => setContent(e.target.value)}
              rows={4}
              placeholder="Paste the post text or relevant excerpt..."
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-300 focus:border-amber-300 resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Source Author</label>
              <input
                type="text"
                value={sourceAuthor}
                onChange={e => setSourceAuthor(e.target.value)}
                placeholder="Author name"
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-300 focus:border-amber-300"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Source URL</label>
              <input
                type="url"
                value={sourceUrl}
                onChange={e => setSourceUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-300 focus:border-amber-300"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Inspiration Notes</label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={2}
              placeholder="Why this caught your eye, what to learn from it..."
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-300 focus:border-amber-300 resize-none"
            />
          </div>

          {error && (
            <div className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !title.trim()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-amber-500 rounded-lg hover:bg-amber-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Save to Swipe File
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
