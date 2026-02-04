/**
 * Post Content Editor (Phase 5)
 *
 * Full content editor for LinkedIn posts with character count and preview.
 */

import { useState } from 'react'
import { Eye, EyeOff, AlertCircle } from 'lucide-react'

interface PostContentEditorProps {
  value: string
  onChange: (value: string) => void
  maxLength?: number
  placeholder?: string
  disabled?: boolean
}

const LINKEDIN_MAX_CHARS = 3000

export function PostContentEditor({
  value,
  onChange,
  maxLength = LINKEDIN_MAX_CHARS,
  placeholder = 'Write your LinkedIn post content...',
  disabled = false,
}: PostContentEditorProps) {
  const [showPreview, setShowPreview] = useState(false)
  const charCount = value.length
  const isOverLimit = charCount > maxLength
  const charPercentage = Math.min((charCount / maxLength) * 100, 100)

  // Determine character count color
  const getCharCountColor = () => {
    if (isOverLimit) return 'text-red-600'
    if (charPercentage > 90) return 'text-amber-600'
    if (charPercentage > 75) return 'text-amber-500'
    return 'text-gray-500'
  }

  return (
    <div className="space-y-2">
      {/* Header with toggle */}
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
          {/* LinkedIn-style preview */}
          <div className="prose prose-sm max-w-none">
            {value ? (
              <div className="whitespace-pre-wrap text-gray-900">{value}</div>
            ) : (
              <p className="text-gray-400 italic">No content to preview</p>
            )}
          </div>
        </div>
      ) : (
        <textarea
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          rows={10}
          className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors resize-y ${
            isOverLimit
              ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20'
              : 'border-gray-200'
          } ${disabled ? 'bg-gray-50 cursor-not-allowed' : ''}`}
        />
      )}

      {/* Character count and warnings */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {isOverLimit && (
            <div className="flex items-center gap-1 text-red-600 text-sm">
              <AlertCircle className="h-4 w-4" />
              <span>Content exceeds LinkedIn limit</span>
            </div>
          )}
        </div>
        <div className={`text-sm ${getCharCountColor()}`}>
          {charCount.toLocaleString()} / {maxLength.toLocaleString()}
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1 bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full transition-all ${
            isOverLimit
              ? 'bg-red-500'
              : charPercentage > 90
                ? 'bg-amber-500'
                : 'bg-primary'
          }`}
          style={{ width: `${charPercentage}%` }}
        />
      </div>
    </div>
  )
}
