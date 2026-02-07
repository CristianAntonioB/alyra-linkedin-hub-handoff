/**
 * Rich Text Editor (Phase 4)
 *
 * Enhanced textarea with:
 * - Real-time character counter with color states
 * - Emoji picker (emojis count as 2 chars on LinkedIn) - lazy loaded
 * - Markdown toolbar (bold, italic, bullets, numbers)
 */

import { useState, useRef, useCallback, lazy, Suspense } from 'react'
import type { EmojiClickData, Theme } from 'emoji-picker-react'
import { Smile, Bold, Italic, List, ListOrdered, AlertCircle, Loader2 } from 'lucide-react'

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
}

const LINKEDIN_MAX_CHARS = 3000
const ORANGE_THRESHOLD = 2800
const RED_THRESHOLD = 2950

// Calculate LinkedIn-aware character count (emojis count as 2)
function calculateLinkedInCharCount(text: string): number {
  let count = 0
  for (const char of text) {
    // Check if character is an emoji (uses more than one code unit or is in emoji ranges)
    const codePoint = char.codePointAt(0) || 0
    const isEmoji =
      codePoint > 0x1f000 || // Emoji ranges
      (codePoint >= 0x2600 && codePoint <= 0x27bf) || // Misc symbols
      (codePoint >= 0x1f300 && codePoint <= 0x1f9ff) // Extended emojis
    count += isEmoji ? 2 : 1
  }
  return count
}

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
}: RichTextEditorProps) {
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Calculate character count with LinkedIn emoji rules
  const charCount = calculateLinkedInCharCount(value)
  const isOverLimit = charCount > maxLength

  // Get character count color based on thresholds
  const getCharCountColor = () => {
    if (charCount > RED_THRESHOLD || isOverLimit) return 'text-red-600'
    if (charCount > ORANGE_THRESHOLD) return 'text-orange-500'
    return 'text-gray-400'
  }

  // Get border color based on state
  const getBorderColor = () => {
    if (isOverLimit) return 'border-red-300 focus:border-red-500 focus:ring-red-500/20'
    return 'border-gray-300 focus:border-accent-500 focus:ring-accent-500/20'
  }

  // Insert text at cursor position
  const insertAtCursor = useCallback(
    (textToInsert: string) => {
      const textarea = textareaRef.current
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
    [value, onChange]
  )

  // Handle emoji selection
  const handleEmojiClick = (emojiData: EmojiClickData) => {
    insertAtCursor(emojiData.emoji)
    setShowEmojiPicker(false)
  }

  // Wrap selected text with markdown syntax
  const wrapSelection = useCallback(
    (prefix: string, suffix: string = prefix) => {
      const textarea = textareaRef.current
      if (!textarea) return

      const start = textarea.selectionStart
      const end = textarea.selectionEnd
      const selectedText = value.substring(start, end)

      if (selectedText) {
        // Wrap selected text
        const wrappedText = `${prefix}${selectedText}${suffix}`
        const newValue = value.substring(0, start) + wrappedText + value.substring(end)
        onChange(newValue)

        // Select the wrapped text (including markers)
        requestAnimationFrame(() => {
          textarea.focus()
          textarea.setSelectionRange(start, start + wrappedText.length)
        })
      } else {
        // Insert markers and place cursor between them
        const newValue = value.substring(0, start) + prefix + suffix + value.substring(end)
        onChange(newValue)

        requestAnimationFrame(() => {
          textarea.focus()
          const newPos = start + prefix.length
          textarea.setSelectionRange(newPos, newPos)
        })
      }
    },
    [value, onChange]
  )

  // Insert list item at current line
  const insertListItem = useCallback(
    (marker: string) => {
      const textarea = textareaRef.current
      if (!textarea) return

      const start = textarea.selectionStart
      const beforeCursor = value.substring(0, start)

      // Find the start of the current line
      const lastNewline = beforeCursor.lastIndexOf('\n')
      const lineStart = lastNewline + 1

      // Insert marker at the beginning of the current line
      const newValue =
        value.substring(0, lineStart) + marker + ' ' + value.substring(lineStart)

      onChange(newValue)

      requestAnimationFrame(() => {
        textarea.focus()
        const newPos = start + marker.length + 1
        textarea.setSelectionRange(newPos, newPos)
      })
    },
    [value, onChange]
  )

  // Toolbar button component
  const ToolbarButton = ({
    onClick,
    title,
    children,
    active = false,
  }: {
    onClick: () => void
    title: string
    children: React.ReactNode
    active?: boolean
  }) => (
    <button
      type="button"
      onClick={onClick}
      title={title}
      disabled={disabled}
      className={`p-1.5 rounded transition-colors ${
        active
          ? 'bg-accent-100 text-accent-700'
          : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      {children}
    </button>
  )

  return (
    <div className="space-y-1">
      {/* Label */}
      {showLabel && label && (
        <label htmlFor={id} className="block text-sm font-medium text-gray-700">
          {label}
        </label>
      )}

      {/* Toolbar */}
      <div className="flex items-center gap-1 p-1 bg-gray-50 border border-gray-300 border-b-0 rounded-t-lg">
        {/* Markdown formatting */}
        <ToolbarButton onClick={() => wrapSelection('**')} title="Bold (Ctrl+B)">
          <Bold className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton onClick={() => wrapSelection('_')} title="Italic (Ctrl+I)">
          <Italic className="h-4 w-4" />
        </ToolbarButton>

        <div className="w-px h-5 bg-gray-300 mx-1" />

        {/* List formatting */}
        <ToolbarButton onClick={() => insertListItem('•')} title="Bullet list">
          <List className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton onClick={() => insertListItem('1.')} title="Numbered list">
          <ListOrdered className="h-4 w-4" />
        </ToolbarButton>

        <div className="w-px h-5 bg-gray-300 mx-1" />

        {/* Emoji picker */}
        <div className="relative">
          <ToolbarButton
            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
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

        {/* Spacer */}
        <div className="flex-1" />

        {/* Character count */}
        <div className={`text-xs px-2 ${getCharCountColor()}`}>
          {charCount.toLocaleString()} / {maxLength.toLocaleString()}
        </div>
      </div>

      {/* Textarea */}
      <textarea
        ref={textareaRef}
        id={id}
        name={name}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        rows={rows}
        className={`w-full px-3 py-2 border rounded-b-lg focus:ring-2 transition-colors resize-y ${getBorderColor()} ${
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
      {charCount > 0 && (
        <p className="text-xs text-gray-400">
          Note: Emojis count as 2 characters on LinkedIn
        </p>
      )}
    </div>
  )
}
