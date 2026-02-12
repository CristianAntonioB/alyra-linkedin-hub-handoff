/**
 * Post Content Editor (Phase 5 + Phase 28)
 *
 * Combined editor with:
 * - Edit/Preview mode toggle
 * - RichTextEditor for editing
 * - LinkedIn-style PostPreview
 * - Hashtag suggestions panel
 * - AI Chat panel (Phase 28 — replaces AI Assist)
 * - Framework guide (Phase 28)
 * - Hook template gallery (Phase 28)
 */

import { useState } from 'react'
import { Edit3, Eye, Hash, TrendingUp, Plus, BarChart3, Sparkles, Type } from 'lucide-react'
import { RichTextEditor } from '@/components/common/RichTextEditor'
import { PostPreview } from '@/components/posts/PostPreview'
import { ContentQualityPanel } from '@/components/posts/ContentQualityPanel'
import { AIChatPanel } from '@/components/posts/AIChatPanel'
import { FrameworkGuide } from '@/components/posts/FrameworkGuide'
import { HookTemplateGallery } from '@/components/posts/HookTemplateGallery'
import {
  useHashtagSuggestions,
  useHashtagAnalysis,
  formatHashtagForInsertion,
} from '@/hooks/useHashtags'
import { useContentQuality } from '@/hooks/useContentQuality'
import type { CTAType, PostFramework } from '@/lib/types'

interface PostContentEditorProps {
  hook: string
  onHookChange: (value: string) => void
  content: string
  onContentChange: (value: string) => void
  ctaType?: CTAType
  authorName?: string
  authorTitle?: string
  authorAvatar?: string
  disabled?: boolean
  topic?: string
  pillarName?: string
  postTypeName?: string
  draftLink?: string
  postId?: string
  existingSessionId?: string | null
  selectedFramework?: PostFramework | null
  onClearFramework?: () => void
}

export function PostContentEditor({
  hook,
  onHookChange,
  content,
  onContentChange,
  ctaType,
  authorName,
  authorTitle,
  authorAvatar,
  disabled = false,
  topic,
  pillarName,
  postTypeName,
  draftLink,
  postId,
  existingSessionId,
  selectedFramework,
  onClearFramework,
}: PostContentEditorProps) {
  const [mode, setMode] = useState<'edit' | 'preview'>('edit')
  const [showHashtagPanel, setShowHashtagPanel] = useState(false)
  const [showQualityPanel, setShowQualityPanel] = useState(false)
  const [showAIPanel, setShowAIPanel] = useState(false)
  const [showHookGallery, setShowHookGallery] = useState(false)

  // Content quality analysis
  const qualityScore = useContentQuality(hook, content, ctaType)

  // Full content for analysis
  const fullContent = `${hook}\n\n${content}`

  // Hashtag analysis and suggestions
  const hashtagAnalysis = useHashtagAnalysis(fullContent)
  const { suggestions, loading: suggestionsLoading } = useHashtagSuggestions(fullContent, 8)

  // Insert hashtag at end of content
  const insertHashtag = (tag: string) => {
    const formattedTag = formatHashtagForInsertion(tag)
    const newContent = content.trim()
      ? `${content.trim()} ${formattedTag}`
      : formattedTag
    onContentChange(newContent)
  }

  return (
    <div className="space-y-4">
      {/* Framework Guide (Phase 28) */}
      {selectedFramework && onClearFramework && (
        <FrameworkGuide
          framework={selectedFramework}
          onClear={onClearFramework}
        />
      )}

      {/* Mode Toggle */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 bg-gray-100 rounded-lg p-1">
          <button
            type="button"
            onClick={() => setMode('edit')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              mode === 'edit'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Edit3 className="h-4 w-4" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => setMode('preview')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              mode === 'preview'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Eye className="h-4 w-4" />
            Preview
          </button>
        </div>

        {/* Panel Toggles */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setShowAIPanel(!showAIPanel)
              if (!showAIPanel) {
                setShowQualityPanel(false)
                setShowHashtagPanel(false)
              }
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              showAIPanel
                ? 'bg-amber-100 text-amber-700'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            AI Chat
          </button>
          <button
            type="button"
            onClick={() => {
              setShowQualityPanel(!showQualityPanel)
              if (!showQualityPanel) {
                setShowHashtagPanel(false)
                setShowAIPanel(false)
              }
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              showQualityPanel
                ? 'bg-purple-100 text-purple-700'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            Quality
            {qualityScore.wordCount > 0 && (
              <span
                className={`ml-1 px-1.5 py-0.5 rounded text-xs ${
                  qualityScore.overall >= 0.7
                    ? 'bg-green-100 text-green-700'
                    : qualityScore.overall >= 0.4
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-gray-200 text-gray-600'
                }`}
              >
                {Math.round(qualityScore.overall * 100)}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setShowHashtagPanel(!showHashtagPanel)
              if (!showHashtagPanel) {
                setShowQualityPanel(false)
                setShowAIPanel(false)
              }
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              showHashtagPanel
                ? 'bg-blue-100 text-blue-700'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            <Hash className="h-4 w-4" />
            Hashtags
            {hashtagAnalysis.count > 0 && (
              <span
                className={`ml-1 px-1.5 py-0.5 rounded text-xs ${
                  hashtagAnalysis.isWithinRecommended
                    ? 'bg-green-100 text-green-700'
                    : hashtagAnalysis.isAboveRecommended
                      ? 'bg-orange-100 text-orange-700'
                      : 'bg-gray-200 text-gray-600'
                }`}
              >
                {hashtagAnalysis.count}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Editor/Preview */}
        <div className={(showHashtagPanel || showQualityPanel || showAIPanel) ? 'lg:col-span-2' : 'lg:col-span-3'}>
          {mode === 'edit' ? (
            <div className="space-y-4">
              {/* Hook Editor */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-sm font-medium text-gray-700">
                    Hook (First Line)
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowHookGallery(true)}
                    className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-gray-500 bg-gray-50 rounded-lg hover:bg-amber-50 hover:text-amber-700 transition-colors"
                  >
                    <Type className="h-3 w-3" />
                    Hook Templates
                  </button>
                </div>
                <textarea
                  value={hook}
                  onChange={e => onHookChange(e.target.value)}
                  disabled={disabled}
                  rows={2}
                  placeholder="The attention-grabbing first line of your post..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent-500 focus:border-accent-500 disabled:bg-gray-50 disabled:cursor-not-allowed"
                />
              </div>

              {/* Content Editor */}
              <RichTextEditor
                label="Post Content"
                value={content}
                onChange={onContentChange}
                disabled={disabled}
                rows={10}
                placeholder="Write the full content of your LinkedIn post here..."
              />
            </div>
          ) : (
            <PostPreview
              hook={hook}
              content={content}
              topic={topic}
              authorName={authorName}
              authorTitle={authorTitle}
              authorAvatar={authorAvatar}
            />
          )}
        </div>

        {/* Quality Panel */}
        {showQualityPanel && (
          <div className="lg:col-span-1">
            <ContentQualityPanel score={qualityScore} />
          </div>
        )}

        {/* Hashtag Panel */}
        {showHashtagPanel && (
          <div className="lg:col-span-1">
            <div className="bg-gray-50 rounded-xl p-4 sticky top-4">
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp className="h-4 w-4 text-gray-500" />
                <h4 className="text-sm font-medium text-gray-900">Suggested Hashtags</h4>
              </div>

              {/* Current Hashtags */}
              {hashtagAnalysis.hashtags.length > 0 && (
                <div className="mb-4">
                  <p className="text-xs text-gray-500 mb-2">Currently used:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {hashtagAnalysis.hashtags.map(tag => (
                      <span
                        key={tag}
                        className="inline-flex items-center px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded-md"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                  <p
                    className={`text-xs mt-2 ${
                      hashtagAnalysis.isWithinRecommended
                        ? 'text-green-600'
                        : hashtagAnalysis.isAboveRecommended
                          ? 'text-orange-600'
                          : 'text-gray-500'
                    }`}
                  >
                    {hashtagAnalysis.isWithinRecommended
                      ? 'Optimal range (3-5 hashtags)'
                      : hashtagAnalysis.isAboveRecommended
                        ? 'Consider removing some hashtags'
                        : `Add ${hashtagAnalysis.recommendedMin - hashtagAnalysis.count} more for better reach`}
                  </p>
                </div>
              )}

              {/* Suggestions */}
              <div>
                <p className="text-xs text-gray-500 mb-2">
                  {hashtagAnalysis.hashtags.length > 0 ? 'Add more:' : 'Popular from your posts:'}
                </p>

                {suggestionsLoading ? (
                  <div className="space-y-2">
                    {[1, 2, 3].map(i => (
                      <div key={i} className="h-8 bg-gray-200 rounded-md animate-pulse" />
                    ))}
                  </div>
                ) : suggestions.length > 0 ? (
                  <div className="space-y-1.5">
                    {suggestions.map(suggestion => (
                      <button
                        key={suggestion.tag}
                        type="button"
                        onClick={() => insertHashtag(suggestion.tag)}
                        disabled={disabled}
                        className="w-full flex items-center justify-between px-3 py-2 text-left text-sm bg-white border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed group"
                      >
                        <span className="text-gray-700 group-hover:text-blue-700">
                          #{suggestion.tag}
                        </span>
                        <span className="flex items-center gap-2">
                          <span className="text-xs text-gray-400">
                            {suggestion.count}x
                          </span>
                          <Plus className="h-3.5 w-3.5 text-gray-400 group-hover:text-blue-600" />
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-400 italic">
                    No suggestions available. Start creating posts with hashtags to build your library.
                  </p>
                )}
              </div>

              {/* Tips */}
              <div className="mt-4 pt-4 border-t border-gray-200">
                <p className="text-xs text-gray-500">
                  <strong>Tip:</strong> LinkedIn recommends 3-5 hashtags per post for optimal reach.
                  Mix popular and niche hashtags.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* AI Chat Panel (Phase 28 — replaces AI Assist) */}
        {showAIPanel && (
          <div className="lg:col-span-1">
            <AIChatPanel
              topic={topic ?? ''}
              pillarName={pillarName ?? ''}
              postTypeName={postTypeName ?? ''}
              ctaType={ctaType ?? 'Question'}
              draftLink={draftLink ?? ''}
              existingHook={hook}
              existingContent={content}
              onInsertHook={onHookChange}
              onInsertContent={onContentChange}
              onInsertFullPost={(newHook, newBody) => {
                onHookChange(newHook)
                onContentChange(newBody)
              }}
              disabled={disabled}
              postId={postId}
              existingSessionId={existingSessionId}
              frameworkName={selectedFramework?.name}
              frameworkStructure={selectedFramework?.structure}
            />
          </div>
        )}
      </div>

      {/* Hook Template Gallery Modal (Phase 28) */}
      <HookTemplateGallery
        isOpen={showHookGallery}
        onClose={() => setShowHookGallery(false)}
        onSelectTemplate={() => {
          // TODO: Could send template to AI chat for topic-specific generation
          setShowHookGallery(false)
        }}
        onInsertHook={(hookText) => {
          onHookChange(hookText)
          setShowHookGallery(false)
        }}
      />
    </div>
  )
}
