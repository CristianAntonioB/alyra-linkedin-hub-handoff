/**
 * LinkedIn Post Preview Component (Phase 5)
 *
 * Features:
 * - LinkedIn-style mockup (desktop and mobile views)
 * - Render Markdown formatting, emojis, hashtags
 * - Character count visualization
 * - Toggle between desktop/mobile views
 */

import { useState, useMemo } from 'react'
import { Monitor, Smartphone, Hash, AlertTriangle, CheckCircle } from 'lucide-react'
import { useHashtagAnalysis } from '@/hooks/useHashtags'

interface PostPreviewProps {
  content: string
  hook?: string
  topic?: string
  authorName?: string
  authorTitle?: string
  authorAvatar?: string
  imageUrl?: string
  maxLength?: number
}

const LINKEDIN_MAX_CHARS = 3000

// Calculate LinkedIn-aware character count (emojis count as 2)
function calculateLinkedInCharCount(text: string): number {
  let count = 0
  for (const char of text) {
    const codePoint = char.codePointAt(0) || 0
    const isEmoji =
      codePoint > 0x1f000 ||
      (codePoint >= 0x2600 && codePoint <= 0x27bf) ||
      (codePoint >= 0x1f300 && codePoint <= 0x1f9ff)
    count += isEmoji ? 2 : 1
  }
  return count
}

// Convert markdown-like formatting to HTML for preview
function formatContent(text: string): string {
  if (!text) return ''

  const formatted = text
    // Escape HTML first
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    // Bold: **text** or __text__
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/__(.*?)__/g, '<strong>$1</strong>')
    // Italic: *text* or _text_
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/_(.*?)_/g, '<em>$1</em>')
    // Hashtags: make them blue and clickable-looking
    .replace(
      /#([a-zA-Z][a-zA-Z0-9_]*)/g,
      '<span class="text-blue-600 hover:underline cursor-pointer">#$1</span>'
    )
    // Line breaks
    .replace(/\n/g, '<br />')

  return formatted
}

export function PostPreview({
  content,
  hook,
  topic,
  authorName = 'Your Name',
  authorTitle = 'Your Title • 1st',
  authorAvatar,
  imageUrl,
  maxLength = LINKEDIN_MAX_CHARS,
}: PostPreviewProps) {
  const [viewMode, setViewMode] = useState<'desktop' | 'mobile'>('desktop')

  // Combine hook and content for full post
  const fullContent = useMemo(() => {
    if (hook && content) {
      return `${hook}\n\n${content}`
    }
    return hook || content || ''
  }, [hook, content])

  // Character analysis
  const charCount = useMemo(() => calculateLinkedInCharCount(fullContent), [fullContent])
  const isOverLimit = charCount > maxLength
  const charPercentage = Math.min((charCount / maxLength) * 100, 100)

  // Hashtag analysis
  const hashtagAnalysis = useHashtagAnalysis(fullContent)

  // Format content for display
  const formattedContent = useMemo(() => formatContent(fullContent), [fullContent])

  // Determine if content is truncated (LinkedIn shows "...see more" after ~210 chars in feed)
  const TRUNCATE_LENGTH = 210
  const isTruncated = fullContent.length > TRUNCATE_LENGTH
  const truncatedContent = useMemo(() => {
    if (!isTruncated) return formattedContent
    const truncated = fullContent.substring(0, TRUNCATE_LENGTH)
    return formatContent(truncated) + '...'
  }, [fullContent, isTruncated, formattedContent])

  const [showFullContent, setShowFullContent] = useState(false)

  return (
    <div className="space-y-4">
      {/* View Mode Toggle */}
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Preview</h3>
        <div className="flex items-center gap-1 bg-gray-100/70 rounded-lg p-0.5">
          <button
            type="button"
            onClick={() => setViewMode('desktop')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-150 ${
              viewMode === 'desktop'
                ? 'bg-white text-gray-900 shadow-sm ring-1 ring-black/5'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Monitor className="h-4 w-4" />
            Desktop
          </button>
          <button
            type="button"
            onClick={() => setViewMode('mobile')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-150 ${
              viewMode === 'mobile'
                ? 'bg-white text-gray-900 shadow-sm ring-1 ring-black/5'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Smartphone className="h-4 w-4" />
            Mobile
          </button>
        </div>
      </div>

      {/* LinkedIn Post Mockup */}
      <div
        className={`bg-white border border-gray-200/80 rounded-xl shadow-card overflow-hidden transition-all ${
          viewMode === 'mobile' ? 'max-w-[375px] mx-auto' : 'max-w-[555px]'
        }`}
      >
        {/* Post Header */}
        <div className="p-4 pb-3">
          <div className="flex items-start gap-3">
            {/* Avatar */}
            <div className="flex-shrink-0">
              {authorAvatar ? (
                <img
                  src={authorAvatar}
                  alt={authorName}
                  className="w-12 h-12 rounded-full object-cover"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-semibold text-lg">
                  {authorName.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            {/* Author Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1">
                <span className="font-semibold text-gray-900 text-sm hover:text-blue-600 hover:underline cursor-pointer">
                  {authorName}
                </span>
              </div>
              <p className="text-xs text-gray-500 truncate">{authorTitle}</p>
              <p className="text-xs text-gray-400 flex items-center gap-1">
                <span>Just now</span>
                <span>•</span>
                <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 16 16">
                  <path d="M8 0a8 8 0 1 0 8 8A8 8 0 0 0 8 0zm0 14.5A6.5 6.5 0 1 1 14.5 8 6.51 6.51 0 0 1 8 14.5z" />
                  <path d="M8 3.5A4.5 4.5 0 1 0 12.5 8 4.51 4.51 0 0 0 8 3.5zm0 7.5a3 3 0 1 1 3-3 3 3 0 0 1-3 3z" />
                </svg>
              </p>
            </div>
          </div>
        </div>

        {/* Post Content */}
        <div className="px-4 pb-3">
          {topic && (
            <p className="text-base font-semibold text-gray-900 mb-2">
              {topic}
            </p>
          )}
          {fullContent ? (
            <>
              <div
                className="text-sm text-gray-900 leading-relaxed whitespace-pre-wrap"
                dangerouslySetInnerHTML={{
                  __html: showFullContent ? formattedContent : truncatedContent,
                }}
              />
              {isTruncated && !showFullContent && (
                <button
                  type="button"
                  onClick={() => setShowFullContent(true)}
                  className="text-sm text-gray-500 hover:text-blue-600 hover:underline mt-1"
                >
                  ...see more
                </button>
              )}
              {isTruncated && showFullContent && (
                <button
                  type="button"
                  onClick={() => setShowFullContent(false)}
                  className="text-sm text-gray-500 hover:text-blue-600 hover:underline mt-1 block"
                >
                  show less
                </button>
              )}
            </>
          ) : (
            <p className="text-sm text-gray-400 italic">No content to preview</p>
          )}
        </div>

        {/* Post Image */}
        {imageUrl && (
          <div className="w-full">
            <img
              src={imageUrl}
              alt="Post attachment"
              className="w-full object-cover"
            />
          </div>
        )}

        {/* Engagement Bar (static mockup) */}
        <div className="px-4 py-2 border-t border-gray-100/80">
          <div className="flex items-center justify-between text-xs text-gray-500">
            <div className="flex items-center gap-1">
              <div className="flex -space-x-1">
                <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-blue-500 text-white text-[10px]">
                  👍
                </span>
                <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-red-500 text-white text-[10px]">
                  ❤️
                </span>
              </div>
              <span>0</span>
            </div>
            <span>0 comments • 0 reposts</span>
          </div>
        </div>

        {/* Action Buttons (static mockup) */}
        <div className="px-2 py-1 border-t border-gray-100/80">
          <div className="flex items-center justify-around">
            {['Like', 'Comment', 'Repost', 'Send'].map(action => (
              <button
                key={action}
                type="button"
                className="flex-1 flex items-center justify-center gap-1 py-2.5 text-sm font-semibold text-gray-500 hover:bg-gray-50 rounded-lg transition-colors"
                disabled
              >
                {action}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-2 gap-4">
        {/* Character Count */}
        <div className="bg-white/80 backdrop-blur-sm rounded-lg p-3 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-gray-600">Characters</span>
            <span
              className={`text-xs font-medium ${
                isOverLimit
                  ? 'text-red-600'
                  : charPercentage > 90
                    ? 'text-orange-500'
                    : 'text-gray-600'
              }`}
            >
              {charCount.toLocaleString()} / {maxLength.toLocaleString()}
            </span>
          </div>
          <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all ${
                isOverLimit
                  ? 'bg-red-500'
                  : charPercentage > 90
                    ? 'bg-orange-500'
                    : charPercentage > 70
                      ? 'bg-yellow-500'
                      : 'bg-green-500'
              }`}
              style={{ width: `${Math.min(charPercentage, 100)}%` }}
            />
          </div>
          {isOverLimit && (
            <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
              <AlertTriangle className="h-3 w-3" />
              Exceeds limit by {(charCount - maxLength).toLocaleString()} characters
            </p>
          )}
        </div>

        {/* Hashtag Count */}
        <div className="bg-white/80 backdrop-blur-sm rounded-lg p-3 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-gray-600 flex items-center gap-1">
              <Hash className="h-3 w-3" />
              Hashtags
            </span>
            <span
              className={`text-xs font-medium ${
                hashtagAnalysis.isWithinRecommended
                  ? 'text-green-600'
                  : hashtagAnalysis.isAboveRecommended
                    ? 'text-orange-500'
                    : 'text-gray-600'
              }`}
            >
              {hashtagAnalysis.count} / {hashtagAnalysis.recommendedMin}-
              {hashtagAnalysis.recommendedMax}
            </span>
          </div>
          <div className="flex flex-wrap gap-1">
            {hashtagAnalysis.hashtags.length > 0 ? (
              hashtagAnalysis.hashtags.slice(0, 5).map(tag => (
                <span
                  key={tag}
                  className="inline-flex items-center px-2 py-0.5 text-xs bg-blue-50 text-blue-600 rounded border border-blue-100"
                >
                  #{tag}
                </span>
              ))
            ) : (
              <span className="text-xs text-gray-400">No hashtags detected</span>
            )}
            {hashtagAnalysis.hashtags.length > 5 && (
              <span className="text-xs text-gray-500">
                +{hashtagAnalysis.hashtags.length - 5} more
              </span>
            )}
          </div>
          {hashtagAnalysis.isWithinRecommended && (
            <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
              <CheckCircle className="h-3 w-3" />
              Optimal hashtag count
            </p>
          )}
          {hashtagAnalysis.isBelowRecommended && hashtagAnalysis.count > 0 && (
            <p className="text-xs text-gray-500 mt-1">
              Consider adding {hashtagAnalysis.recommendedMin - hashtagAnalysis.count} more
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
