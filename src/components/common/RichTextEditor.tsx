// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Rich Text Editor (Phase 4)
 *
 * Enhanced textarea with:
 * - Real-time character counter with color states
 * - Emoji picker (emojis count as 2 chars on LinkedIn) - lazy loaded
 * - Unicode bold/italic formatting (renders on LinkedIn)
 * - Bullet and numbered list toolbar with toggle support
 */

import { useState, useRef, useCallback, useEffect, lazy, Suspense } from 'react'
import { createPortal } from 'react-dom'
import type { EmojiClickData, Theme } from 'emoji-picker-react'
import { Smile, Bold, Italic, List, ListOrdered, AlertCircle, Loader2, Maximize2, Minimize2 } from 'lucide-react'
import {
  toUnicodeBold,
  fromUnicodeBold,
  isUnicodeBold,
  toUnicodeItalic,
  fromUnicodeItalic,
  isUnicodeItalic,
} from '@/lib/unicodeFormatting'

// Lazy load emoji picker to reduce initial bundle size (~300KB)
const EmojiPicker = lazy(() => import('emoji-picker-react'))

interface RichTextEditorProps {
  value: string
  onChange: (value: string) => void
  maxLength?: number
  placeholder?: string
  disabled?: boolean
  rows?: number
  id?: string
  name?: string
  label?: string
  showLabel?: boolean
  expandable?: boolean
  /** Chars consumed by other fields (for combined LinkedIn limit display) */
  externalCharCount?: number
}

import { LINKEDIN_MAX_CHARS, calculateLinkedInCharCount } from '@/lib/linkedinCharCount'

const ORANGE_THRESHOLD = 2800
const RED_THRESHOLD = 2950

export function RichTextEditor({
  value,
  onChange,
  maxLength = LINKEDIN_MAX_CHARS,
  placeholder = 'Write your content...',
  disabled = false,
  rows = 8,
  id,
  name,
  label,
  showLabel = true,
  expandable = false,
  externalCharCount = 0,
}: RichTextEditorProps) {
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const expandedTextareaRef = useRef<HTMLTextAreaElement>(null)
  const activeTextareaRef = isExpanded ? expandedTextareaRef : textareaRef

  // Close expanded modal on Escape
  useEffect(() => {
    if (!isExpanded) return
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsExpanded(false)
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [isExpanded])

  // Auto-focus expanded textarea
  useEffect(() => {
    if (isExpanded && expandedTextareaRef.current) {
      expandedTextareaRef.current.focus()
      const len = expandedTextareaRef.current.value.length
      expandedTextareaRef.current.setSelectionRange(len, len)
    }
  }, [isExpanded])

  // Calculate character count with LinkedIn emoji rules
  const charCount = calculateLinkedInCharCount(value)
  // Combined total includes other fields + 2 for "\n\n" separator when both have content
  const separatorChars = (externalCharCount > 0 && charCount > 0) ? 2 : 0
  const combinedCount = charCount + externalCharCount + separatorChars
  const isOverLimit = combinedCount > maxLength

  // Get character count color based on thresholds
  const getCharCountColor = () => {
    if (combinedCount > RED_THRESHOLD || isOverLimit) return 'text-red-600'
    if (combinedCount > ORANGE_THRESHOLD) return 'text-orange-500'
    return 'text-gray-400'
  }

  // Get border color based on state
  const getBorderColor = () => {
    if (isOverLimit) return 'border-red-300 focus:border-red-500 focus:ring-red-500/20'
    return 'border-gray-200 focus:border-accent-400 focus:ring-accent-500/20'
  }

  // Insert text at cursor position
  const insertAtCursor = useCallback(
    (textToInsert: string) => {
      const textarea = activeTextareaRef.current
      if (!textarea) return

      const start = textarea.selectionStart
      const end = textarea.selectionEnd
      const newValue = value.substring(0, start) + textToInsert + value.substring(end)

      onChange(newValue)

      // Restore cursor position after the inserted text
      requestAnimationFrame(() => {
        textarea.focus()
        const newPos = start + textToInsert.length
        textarea.setSelectionRange(newPos, newPos)
      })
    },
    [value, onChange, activeTextareaRef]
  )

  // Handle emoji selection
  const handleEmojiClick = (emojiData: EmojiClickData) => {
    insertAtCursor(emojiData.emoji)
    setShowEmojiPicker(false)
  }

  // Apply Unicode bold or italic formatting to selected text (with toggle)
  const applyUnicodeFormatting = useCallback(
    (format: 'bold' | 'italic') => {
      const textarea = activeTextareaRef.current
      if (!textarea) return

      const start = textarea.selectionStart
      const end = textarea.selectionEnd
      const selectedText = value.substring(start, end)

      if (!selectedText) return // Nothing selected — do nothing

      let converted: string
      if (format === 'bold') {
        converted = isUnicodeBold(selectedText)
          ? fromUnicodeBold(selectedText)
          : toUnicodeBold(selectedText)
      } else {
        converted = isUnicodeItalic(selectedText)
          ? fromUnicodeItalic(selectedText)
          : toUnicodeItalic(selectedText)
      }

      const newValue = value.substring(0, start) + converted + value.substring(end)
      onChange(newValue)

      requestAnimationFrame(() => {
        textarea.focus()
        textarea.setSelectionRange(start, start + converted.length)
      })
    },
    [value, onChange, activeTextareaRef]
  )

  // Toggle bullet or numbered list on selected lines
  const toggleListFormatting = useCallback(
    (type: 'bullet' | 'numbered') => {
      const textarea = activeTextareaRef.current
      if (!textarea) return

      const start = textarea.selectionStart
      const end = textarea.selectionEnd

      // Find the full lines covered by the selection
      const beforeSelection = value.substring(0, start)
      const firstLineStart = beforeSelection.lastIndexOf('\n') + 1
      const afterSelection = value.substring(end)
      const nextNewline = afterSelection.indexOf('\n')
      const lastLineEnd = nextNewline === -1 ? value.length : end + nextNewline

      const selectedBlock = value.substring(firstLineStart, lastLineEnd)
      const lines = selectedBlock.split('\n')

      const bulletRegex = /^• /
      const numberedRegex = /^\d+\.\s/
      const checkRegex = type === 'bullet' ? bulletRegex : numberedRegex
      const allHaveMarker = lines.every(
        line => line.trim() === '' || checkRegex.test(line)
      )

      let newLines: string[]
      if (allHaveMarker) {
        // Toggle off — remove markers
        newLines = lines.map(line => {
          if (type === 'bullet') return line.replace(/^• /, '')
          return line.replace(/^\d+\.\s/, '')
        })
      } else {
        // Toggle on — add markers (replace existing opposite-type markers too)
        newLines = lines.map((line, i) => {
          if (line.trim() === '') return line
          const cleaned = line.replace(/^(?:• |\d+\.\s)/, '')
          if (type === 'bullet') return `• ${cleaned}`
          return `${i + 1}. ${cleaned}`
        })
      }

      const newBlock = newLines.join('\n')
      const newValue =
        value.substring(0, firstLineStart) + newBlock + value.substring(lastLineEnd)
      onChange(newValue)

      requestAnimationFrame(() => {
        textarea.focus()
        textarea.setSelectionRange(firstLineStart, firstLineStart + newBlock.length)
      })
    },
    [value, onChange, activeTextareaRef]
  )

  // Keyboard shortcuts for bold/italic
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'b') {
        e.preventDefault()
        applyUnicodeFormatting('bold')
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'i') {
        e.preventDefault()
        applyUnicodeFormatting('italic')
      }
    },
    [applyUnicodeFormatting]
  )

  // Toolbar button — uses onMouseDown + preventDefault to keep textarea focused
  const ToolbarButton = ({
    onAction,
    title,
    children,
    active = false,
  }: {
    onAction: () => void
    title: string
    children: React.ReactNode
    active?: boolean
  }) => (
    <button
      type="button"
      onMouseDown={e => {
        e.preventDefault() // Prevent stealing focus from textarea
        onAction()
      }}
      title={title}
      disabled={disabled}
      className={`p-1.5 rounded-md transition-all duration-150 ${
        active
          ? 'bg-primary-50 text-primary-600 ring-1 ring-primary-200 shadow-sm'
          : 'text-gray-400 hover:bg-gray-100 hover:text-gray-700'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      {children}
    </button>
  )

  return (
    <div className="space-y-1">
      {/* Label */}
      {showLabel && label && (
        <label htmlFor={id} className="block text-xs font-medium text-gray-600">
          {label}
        </label>
      )}

      {/* Toolbar */}
      <div className="flex items-center gap-0.5 p-1.5 bg-gray-50/50 border border-gray-200 border-b-0 rounded-t-lg">
        {/* Text formatting */}
        <ToolbarButton onAction={() => applyUnicodeFormatting('bold')} title="Bold (Ctrl+B)">
          <Bold className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton onAction={() => applyUnicodeFormatting('italic')} title="Italic (Ctrl+I)">
          <Italic className="h-4 w-4" />
        </ToolbarButton>

        <div className="w-px h-4 bg-gray-200 mx-0.5" />

        {/* List formatting */}
        <ToolbarButton onAction={() => toggleListFormatting('bullet')} title="Bullet list">
          <List className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton onAction={() => toggleListFormatting('numbered')} title="Numbered list">
          <ListOrdered className="h-4 w-4" />
        </ToolbarButton>

        <div className="w-px h-4 bg-gray-200 mx-0.5" />

        {/* Emoji picker */}
        <div className="relative">
          <ToolbarButton
            onAction={() => setShowEmojiPicker(!showEmojiPicker)}
            title="Insert emoji"
            active={showEmojiPicker}
          >
            <Smile className="h-4 w-4" />
          </ToolbarButton>

          {showEmojiPicker && (
            <>
              {/* Backdrop to close picker */}
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowEmojiPicker(false)}
              />
              {/* Emoji picker - lazy loaded */}
              <div className="absolute left-0 top-full mt-1 z-50">
                <Suspense
                  fallback={
                    <div className="w-[320px] h-[400px] bg-white border border-gray-200 rounded-lg flex items-center justify-center">
                      <Loader2 className="h-6 w-6 text-gray-400 animate-spin" />
                    </div>
                  }
                >
                  <EmojiPicker
                    onEmojiClick={handleEmojiClick}
                    theme={'light' as Theme}
                    width={320}
                    height={400}
                    searchPlaceHolder="Search emoji..."
                    previewConfig={{ showPreview: false }}
                  />
                </Suspense>
              </div>
            </>
          )}
        </div>

        {/* Expand toggle */}
        {expandable && (
          <>
            <div className="w-px h-4 bg-gray-200 mx-0.5" />
            <ToolbarButton
              onAction={() => setIsExpanded(!isExpanded)}
              title={isExpanded ? 'Exit fullscreen (Esc)' : 'Fullscreen editor'}
            >
              {isExpanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </ToolbarButton>
          </>
        )}

        {/* Spacer */}
        <div className="flex-1" />

        {/* Character count */}
        <div className={`text-[11px] px-2 font-medium tabular-nums ${getCharCountColor()}`}>
          {combinedCount.toLocaleString()} / {maxLength.toLocaleString()}
        </div>
      </div>

      {/* Textarea */}
      <textarea
        ref={textareaRef}
        id={id}
        name={name}
        value={value}
        onChange={e => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        disabled={disabled}
        rows={rows}
        className={`w-full px-3 py-2.5 bg-white border rounded-b-lg text-sm leading-relaxed shadow-sm focus:ring-2 transition-all duration-150 resize-y ${getBorderColor()} ${
          disabled ? 'bg-gray-50 cursor-not-allowed' : ''
        }`}
        style={{ borderTopLeftRadius: 0, borderTopRightRadius: 0 }}
      />

      {/* Warning message */}
      {isOverLimit && (
        <div className="flex items-center gap-1 text-red-600 text-sm">
          <AlertCircle className="h-4 w-4" />
          <span>Content exceeds LinkedIn's {maxLength.toLocaleString()} character limit</span>
        </div>
      )}

      {/* Emoji note */}
      {combinedCount > 0 && (
        <p className="text-xs text-gray-400">
          Note: Emojis count as 2 characters on LinkedIn
        </p>
      )}

      {/* Fullscreen modal */}
      {isExpanded && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setIsExpanded(false)}
          />
          <div
            className="relative bg-white rounded-xl shadow-xl w-full max-w-4xl h-[85vh] flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
              <span className="text-sm font-medium text-gray-900">{label || 'Post Content'}</span>
              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                <Minimize2 className="h-3 w-3" />
                Close
              </button>
            </div>

            {/* Toolbar */}
            <div className="flex items-center gap-0.5 p-1.5 bg-gray-50/50 border-b border-gray-200">
              <ToolbarButton onAction={() => applyUnicodeFormatting('bold')} title="Bold (Ctrl+B)">
                <Bold className="h-4 w-4" />
              </ToolbarButton>
              <ToolbarButton onAction={() => applyUnicodeFormatting('italic')} title="Italic (Ctrl+I)">
                <Italic className="h-4 w-4" />
              </ToolbarButton>
              <div className="w-px h-4 bg-gray-200 mx-0.5" />
              <ToolbarButton onAction={() => toggleListFormatting('bullet')} title="Bullet list">
                <List className="h-4 w-4" />
              </ToolbarButton>
              <ToolbarButton onAction={() => toggleListFormatting('numbered')} title="Numbered list">
                <ListOrdered className="h-4 w-4" />
              </ToolbarButton>
              <div className="w-px h-4 bg-gray-200 mx-0.5" />
              <div className="relative">
                <ToolbarButton
                  onAction={() => setShowEmojiPicker(!showEmojiPicker)}
                  title="Insert emoji"
                  active={showEmojiPicker}
                >
                  <Smile className="h-4 w-4" />
                </ToolbarButton>
                {showEmojiPicker && (
                  <>
                    <div className="fixed inset-0 z-[60]" onClick={() => setShowEmojiPicker(false)} />
                    <div className="absolute left-0 top-full mt-1 z-[70]">
                      <Suspense
                        fallback={
                          <div className="w-[320px] h-[400px] bg-white border border-gray-200 rounded-lg flex items-center justify-center">
                            <Loader2 className="h-6 w-6 text-gray-400 animate-spin" />
                          </div>
                        }
                      >
                        <EmojiPicker
                          onEmojiClick={handleEmojiClick}
                          theme={'light' as Theme}
                          width={320}
                          height={400}
                          searchPlaceHolder="Search emoji..."
                          previewConfig={{ showPreview: false }}
                        />
                      </Suspense>
                    </div>
                  </>
                )}
              </div>
              <div className="flex-1" />
              <div className={`text-[11px] px-2 font-medium tabular-nums ${getCharCountColor()}`}>
                {combinedCount.toLocaleString()} / {maxLength.toLocaleString()}
              </div>
            </div>

            {/* Expanded textarea */}
            <textarea
              ref={expandedTextareaRef}
              value={value}
              onChange={e => onChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              disabled={disabled}
              className="flex-1 w-full px-4 py-3 text-sm leading-relaxed bg-white border-none outline-none resize-none focus:ring-0"
            />

            {/* Footer */}
            <div className="px-4 py-2 border-t border-gray-100">
              {isOverLimit ? (
                <div className="flex items-center gap-1 text-red-600 text-sm">
                  <AlertCircle className="h-4 w-4" />
                  <span>Content exceeds LinkedIn&apos;s {maxLength.toLocaleString()} character limit</span>
                </div>
              ) : (
                <p className="text-xs text-gray-400">
                  Press Esc or click Close to exit fullscreen
                </p>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
