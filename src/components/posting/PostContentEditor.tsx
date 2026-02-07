/**
 * Post Content Editor (Phase 5 + Phase 4 enhancements)
 *
 * Full content editor for LinkedIn posts with:
 * - Rich text editing (emoji picker, markdown toolbar)
 * - Character count with LinkedIn emoji rules
 * - Preview mode with markdown rendering
 */

import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { RichTextEditor } from '@/components/common/RichTextEditor'

interface PostContentEditorProps {
  value: string
  onChange: (value: string) => void
  maxLength?: number
  placeholder?: string
  disabled?: boolean
}

const LINKEDIN_MAX_CHARS = 3000

// Simple markdown to styled text for preview
function renderMarkdownPreview(text: string): React.ReactNode {
  // Split by newlines and process each line
  const lines = text.split('\n')

  return lines.map((line, lineIndex) => {
    // Process inline formatting
    const processed: React.ReactNode[] = []
    let remaining = line
    let keyIndex = 0

    // Bold: **text**
    while (remaining.includes('**')) {
      const start = remaining.indexOf('**')
      const end = remaining.indexOf('**', start + 2)
      if (end === -1) break

      if (start > 0) {
        processed.push(remaining.substring(0, start))
      }
      processed.push(
        <strong key={`b-${lineIndex}-${keyIndex++}`}>
          {remaining.substring(start + 2, end)}
        </strong>
      )
      remaining = remaining.substring(end + 2)
    }

    // Italic: _text_
    const tempProcessed: React.ReactNode[] = []
    for (const part of processed.length ? processed : [remaining]) {
      if (typeof part !== 'string') {
        tempProcessed.push(part)
        continue
      }

      let str = part
      while (str.includes('_')) {
        const start = str.indexOf('_')
        const end = str.indexOf('_', start + 1)
        if (end === -1) break

        if (start > 0) {
          tempProcessed.push(str.substring(0, start))
        }
        tempProcessed.push(
          <em key={`i-${lineIndex}-${keyIndex++}`}>{str.substring(start + 1, end)}</em>
        )
        str = str.substring(end + 1)
      }
      if (str) {
        tempProcessed.push(str)
      }
    }

    const finalContent = tempProcessed.length ? tempProcessed : (processed.length ? processed : [remaining])

    return (
      <span key={lineIndex}>
        {finalContent}
        {lineIndex < lines.length - 1 && <br />}
      </span>
    )
  })
}

export function PostContentEditor({
  value,
  onChange,
  maxLength = LINKEDIN_MAX_CHARS,
  placeholder = 'Write your LinkedIn post content...',
  disabled = false,
}: PostContentEditorProps) {
  const [showPreview, setShowPreview] = useState(false)

  return (
    <div className="space-y-2">
      {/* Header with preview toggle */}
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-gray-700">
          LinkedIn Content
        </label>
        <button
          type="button"
          onClick={() => setShowPreview(!showPreview)}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors"
        >
          {showPreview ? (
            <>
              <EyeOff className="h-4 w-4" />
              <span>Edit</span>
            </>
          ) : (
            <>
              <Eye className="h-4 w-4" />
              <span>Preview</span>
            </>
          )}
        </button>
      </div>

      {/* Editor or Preview */}
      {showPreview ? (
        <div className="min-h-[200px] p-4 bg-white border border-gray-200 rounded-lg">
          {/* LinkedIn-style preview with markdown rendering */}
          <div className="prose prose-sm max-w-none">
            {value ? (
              <div className="whitespace-pre-wrap text-gray-900">
                {renderMarkdownPreview(value)}
              </div>
            ) : (
              <p className="text-gray-400 italic">No content to preview</p>
            )}
          </div>
        </div>
      ) : (
        <RichTextEditor
          value={value}
          onChange={onChange}
          maxLength={maxLength}
          placeholder={placeholder}
          disabled={disabled}
          rows={10}
          showLabel={false}
        />
      )}
    </div>
  )
}
