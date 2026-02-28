// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useCallback, useEffect, type KeyboardEvent, type FormEvent } from 'react'
import { X, FileText, File, Image, Link2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/hooks/useAuth'
import { createKBItem, updateKBItem, uploadKBFile } from '@/services/knowledgeBase'
import { FileUploadZone } from './FileUploadZone'
import type { KnowledgeBaseItem, KBItemType } from '@/lib/types'

interface KBItemEditorProps {
  item?: KnowledgeBaseItem | null
  onSave: () => void
  onClose: () => void
}

const typeOptions: { type: KBItemType; label: string; icon: typeof FileText }[] = [
  { type: 'text', label: 'Text', icon: FileText },
  { type: 'file', label: 'File', icon: File },
  { type: 'image', label: 'Image', icon: Image },
  { type: 'link', label: 'Link', icon: Link2 },
]

export function KBItemEditor({ item, onSave, onClose }: KBItemEditorProps) {
  const { profile } = useAuth()

  const isEditing = Boolean(item)

  const [itemType, setItemType] = useState<KBItemType>(item?.item_type ?? 'text')
  const [title, setTitle] = useState(item?.title ?? '')
  const [description, setDescription] = useState(item?.description ?? '')
  const [contentText, setContentText] = useState(item?.content_text ?? '')
  const [url, setUrl] = useState(
    item?.item_type === 'link' ? (item?.content_text ?? '') : ''
  )
  const [tags, setTags] = useState<string[]>(item?.tags ?? [])
  const [tagInput, setTagInput] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [extractionStatus, setExtractionStatus] = useState<'idle' | 'extracting' | 'success' | 'error'>('idle')
  const [extractionMessage, setExtractionMessage] = useState<string | null>(null)

  // Lock body scroll while modal is open
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  const handleTagKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        const value = tagInput.trim().toLowerCase()
        if (value && !tags.includes(value)) {
          setTags((prev) => [...prev, value])
        }
        setTagInput('')
      }
    },
    [tagInput, tags]
  )

  const removeTag = useCallback((tagToRemove: string) => {
    setTags((prev) => prev.filter((t) => t !== tagToRemove))
  }, [])

  // Reset extraction state when item type changes
  useEffect(() => {
    setExtractionStatus('idle')
    setExtractionMessage(null)
  }, [itemType])

  const handleFileSelect = useCallback(
    async (file: File) => {
      setSelectedFile(file)

      // Only attempt extraction for 'file' type (not 'image')
      if (itemType !== 'file') return

      const { canExtractText, extractTextFromFile } = await import('@/lib/fileTextExtract')

      if (!canExtractText(file)) return

      setExtractionStatus('extracting')
      setExtractionMessage(null)

      try {
        const result = await extractTextFromFile(file)

        if (!result.text) {
          setExtractionStatus('error')
          setExtractionMessage('No text content found in this file')
          return
        }

        setContentText(result.text)
        setExtractionStatus('success')

        if (result.truncated) {
          setExtractionMessage(
            `Extracted ${result.charCount.toLocaleString()} characters (truncated to ${result.text.length.toLocaleString()})`
          )
        } else {
          setExtractionMessage(
            `Extracted ${result.charCount.toLocaleString()} characters`
          )
        }
      } catch (err) {
        setExtractionStatus('error')
        setExtractionMessage(
          err instanceof Error ? err.message : 'Failed to extract text from file'
        )
      }
    },
    [itemType]
  )

  const handleSubmit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault()
      if (!title.trim()) {
        setError('Title is required')
        return
      }
      if (!profile?.id) {
        setError('User profile not available')
        return
      }

      setSaving(true)
      setError(null)

      try {
        let filePath = item?.file_path ?? null
        let fileName = item?.file_name ?? null
        let fileSize = item?.file_size ?? null
        let fileMimeType = item?.file_mime_type ?? null

        // Upload file if a new one was selected
        if (selectedFile && (itemType === 'file' || itemType === 'image')) {
          filePath = await uploadKBFile(selectedFile, profile.id)
          fileName = selectedFile.name
          fileSize = selectedFile.size
          fileMimeType = selectedFile.type
        }

        // Build the content_text value depending on type
        let finalContentText: string | null = null
        if (itemType === 'link') {
          finalContentText = url.trim() || null
        } else {
          finalContentText = contentText.trim() || null
        }

        if (isEditing && item) {
          await updateKBItem(item.id, {
            title: title.trim(),
            description: description.trim() || null,
            content_text: finalContentText,
            item_type: itemType,
            file_path: filePath,
            file_name: fileName,
            file_size: fileSize,
            file_mime_type: fileMimeType,
            tags,
          })
        } else {
          await createKBItem({
            title: title.trim(),
            description: description.trim() || null,
            content_text: finalContentText,
            item_type: itemType,
            file_path: filePath,
            file_name: fileName,
            file_size: fileSize,
            file_mime_type: fileMimeType,
            tags,
            is_swipe_file: false,
            source_url: null,
            source_author: null,
            inspiration_notes: null,
            created_by: profile.id,
          })
        }

        onSave()
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to save item'
        setError(message)
      } finally {
        setSaving(false)
      }
    },
    [
      title,
      description,
      contentText,
      url,
      itemType,
      tags,
      selectedFile,
      profile?.id,
      isEditing,
      item,
      onSave,
    ]
  )

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Dialog */}
      <div className="relative bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col mx-4">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-medium text-gray-900">
            {isEditing ? 'Edit Item' : 'Add to Knowledge Base'}
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
          {/* Item type selector */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Type</label>
            <div className="flex gap-2">
              {typeOptions.map((opt) => {
                const Icon = opt.icon
                const isActive = itemType === opt.type
                return (
                  <button
                    key={opt.type}
                    type="button"
                    onClick={() => setItemType(opt.type)}
                    className={cn(
                      'flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg border transition-colors',
                      isActive
                        ? 'bg-primary-50 text-primary-700 border-primary-300'
                        : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {opt.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Title */}
          <div>
            <label htmlFor="kb-title" className="block text-sm font-medium text-gray-700 mb-1">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              id="kb-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter a descriptive title"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent-500 focus:border-accent-500 text-sm"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label htmlFor="kb-description" className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              id="kb-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief description (optional)"
              rows={2}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent-500 focus:border-accent-500 text-sm resize-none"
            />
          </div>

          {/* Content Text (for all types — used as AI context) */}
          {itemType !== 'link' && (
            <div>
              <label htmlFor="kb-content" className="block text-sm font-medium text-gray-700 mb-1">
                Content Text
              </label>
              <textarea
                id="kb-content"
                value={contentText}
                onChange={(e) => setContentText(e.target.value)}
                placeholder="Paste text content here..."
                rows={5}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent-500 focus:border-accent-500 text-sm resize-none"
              />
              <p className="mt-1 text-xs text-gray-400">
                {itemType === 'file'
                  ? 'Auto-extracted from file. Edit as needed \u2014 this text is used as context for AI generation.'
                  : 'This text will be used as context for AI content generation'}
              </p>
            </div>
          )}

          {/* URL input (for link type) */}
          {itemType === 'link' && (
            <div>
              <label htmlFor="kb-url" className="block text-sm font-medium text-gray-700 mb-1">
                URL
              </label>
              <input
                id="kb-url"
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com/article"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent-500 focus:border-accent-500 text-sm"
              />
            </div>
          )}

          {/* File upload (for file/image types) */}
          {(itemType === 'file' || itemType === 'image') && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {itemType === 'image' ? 'Image' : 'File'}
              </label>
              <FileUploadZone
                onFileSelect={handleFileSelect}
                accept={itemType === 'image' ? 'image/*' : undefined}
                currentFileName={item?.file_name}
                disabled={saving}
                hint={itemType === 'file' ? 'PDF, DOCX, TXT auto-extracted' : undefined}
              />

              {/* Extraction status indicator */}
              {itemType === 'file' && extractionStatus !== 'idle' && (
                <div className={cn(
                  'flex items-center gap-2 rounded-lg px-3 py-2 text-sm mt-2',
                  extractionStatus === 'extracting' && 'bg-blue-50 text-blue-700',
                  extractionStatus === 'success' && 'bg-green-50 text-green-700',
                  extractionStatus === 'error' && 'bg-amber-50 text-amber-700',
                )}>
                  {extractionStatus === 'extracting' && (
                    <>
                      <span className="h-4 w-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin shrink-0" />
                      Extracting text from file...
                    </>
                  )}
                  {extractionStatus === 'success' && (
                    <>
                      <FileText className="h-4 w-4 shrink-0" />
                      {extractionMessage}
                    </>
                  )}
                  {extractionStatus === 'error' && (
                    <>
                      <FileText className="h-4 w-4 shrink-0" />
                      {extractionMessage}
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Tags */}
          <div>
            <label htmlFor="kb-tags" className="block text-sm font-medium text-gray-700 mb-1">
              Tags
            </label>
            <div className="flex flex-wrap items-center gap-1.5 p-2 border border-gray-300 rounded-lg focus-within:ring-2 focus-within:ring-accent-500 focus-within:border-accent-500 min-h-[38px]">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 bg-primary-100 text-primary-700 text-xs font-medium px-2 py-0.5 rounded-full"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() => removeTag(tag)}
                    className="text-primary-500 hover:text-primary-800"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              <input
                id="kb-tags"
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleTagKeyDown}
                placeholder={tags.length === 0 ? 'Type and press Enter to add tags' : ''}
                className="flex-1 min-w-[120px] text-sm outline-none border-none focus:ring-0 p-0"
              />
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            onClick={handleSubmit}
            disabled={saving || !title.trim()}
            className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-2"
          >
            {saving && (
              <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            )}
            {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Item'}
          </button>
        </div>
      </div>
    </div>
  )
}
