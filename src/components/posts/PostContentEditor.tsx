// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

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

import { useState, useEffect } from 'react'
import { Edit3, Eye, Hash, TrendingUp, Plus, BarChart3, Sparkles, Type, ImageIcon, X, Loader2, AlertTriangle } from 'lucide-react'
import { RichTextEditor } from '@/components/common/RichTextEditor'
import { calculateLinkedInCharCount } from '@/lib/linkedinCharCount'
import { PostPreview } from '@/components/posts/PostPreview'
import { ContentQualityPanel } from '@/components/posts/ContentQualityPanel'
import { AIChatPanel } from '@/components/posts/AIChatPanel'
import { FrameworkGuide } from '@/components/posts/FrameworkGuide'
import { FileUploadZone } from '@/components/knowledgeBase/FileUploadZone'
import { HookTemplateGallery } from '@/components/posts/HookTemplateGallery'
import {
  useHashtagSuggestions,
  useHashtagAnalysis,
  useAIHashtagSuggestions,
  appendHashtagsToContent,
} from '@/hooks/useHashtags'
import { useContentQuality } from '@/hooks/useContentQuality'
import { useAIChat } from '@/hooks/useAIChat'
import { useAuth } from '@/hooks/useAuth'
import type { CTAType, PostFramework, HookTemplate, KnowledgeBaseItem } from '@/lib/types'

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
  onSessionIdChange?: (sessionId: string) => void
  imagePreviewUrl?: string | null
  imagePreviewFailed?: boolean
  onImageSelect?: (file: File) => void
  onImageRemove?: () => void
  uploadingImage?: boolean
  onKBItemsChange?: (items: KnowledgeBaseItem[]) => void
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
  onSessionIdChange,
  imagePreviewUrl,
  imagePreviewFailed,
  onImageSelect,
  onImageRemove,
  uploadingImage,
  onKBItemsChange,
}: PostContentEditorProps) {
  const { canUseAIGeneration } = useAuth()
  const [mode, setMode] = useState<'edit' | 'preview'>('edit')
  const [showHashtagPanel, setShowHashtagPanel] = useState(false)
  const [showQualityPanel, setShowQualityPanel] = useState(false)
  const [showAIPanel, setShowAIPanel] = useState(false)
  const [showHookGallery, setShowHookGallery] = useState(false)
  const [pendingAIPrompt, setPendingAIPrompt] = useState<string | null>(null)

  // Content quality analysis
  const qualityScore = useContentQuality({
    hook,
    content,
    ctaType,
    hasImage: !!imagePreviewUrl,
    selectedFramework,
  })

  // Full content for analysis
  const fullContent = `${hook}\n\n${content}`

  // Hashtag analysis and suggestions
  const hashtagAnalysis = useHashtagAnalysis(fullContent)
  const { suggestions, loading: suggestionsLoading } = useHashtagSuggestions(fullContent, 8)

  // AI-powered hashtag suggestions
  const {
    aiSuggestions,
    loading: aiHashtagsLoading,
    error: aiHashtagsError,
    generate: generateAIHashtags,
    isAIAvailable,
  } = useAIHashtagSuggestions()

  // AI Chat state — lifted here so it persists across tab switches
  const aiChat = useAIChat(postId, existingSessionId)

  // Bubble the session ID up to the parent (PostForm) so it can link it on save
  useEffect(() => {
    onSessionIdChange?.(aiChat.sessionId)
  }, [aiChat.sessionId, onSessionIdChange])

  // Bubble selected KB items up to the parent (PostForm) for remix context
  useEffect(() => {
    onKBItemsChange?.(aiChat.selectedKBItems)
  }, [aiChat.selectedKBItems, onKBItemsChange])

  // Insert hashtag at end of content (with smart separation)
  const insertHashtag = (tag: string) => {
    onContentChange(appendHashtagsToContent(content, [tag]))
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
        <div className="flex items-center gap-1 bg-gray-100/60 rounded-lg p-0.5 shadow-sm border border-gray-200/50">
          <button
            type="button"
            onClick={() => setMode('edit')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-150 ${
              mode === 'edit'
                ? 'bg-white text-gray-900 shadow-sm ring-1 ring-primary-200/50'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Edit3 className="h-4 w-4" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => setMode('preview')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-150 ${
              mode === 'preview'
                ? 'bg-white text-gray-900 shadow-sm ring-1 ring-primary-200/50'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Eye className="h-4 w-4" />
            Preview
          </button>
        </div>

        {/* Panel Toggles */}
        <div className="flex items-center gap-2">
          {canUseAIGeneration && (
            <button
              type="button"
              onClick={() => {
                setShowAIPanel(!showAIPanel)
                if (!showAIPanel) {
                  setShowQualityPanel(false)
                  setShowHashtagPanel(false)
                }
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-all duration-150 ${
                showAIPanel
                  ? 'bg-gray-900 text-white shadow-sm'
                  : 'bg-transparent text-gray-500 hover:bg-gray-50 hover:text-gray-700'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              AI Chat
              {!showAIPanel && aiChat.messages.length > 0 && (
                <span className="ml-1 w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setShowQualityPanel(!showQualityPanel)
              if (!showQualityPanel) {
                setShowHashtagPanel(false)
                setShowAIPanel(false)
              }
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-all duration-150 ${
              showQualityPanel
                ? 'bg-gray-900 text-white shadow-sm'
                : 'bg-transparent text-gray-500 hover:bg-gray-50 hover:text-gray-700'
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            Quality
            {qualityScore.wordCount > 0 && (
              <span
                className={`ml-1 px-1.5 py-0.5 rounded text-xs ${
                  qualityScore.overall >= 0.7
                    ? 'bg-green-500/20 text-green-700'
                    : qualityScore.overall >= 0.4
                      ? 'bg-amber-500/20 text-amber-700'
                      : 'bg-gray-500/15 text-gray-600'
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
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-all duration-150 ${
              showHashtagPanel
                ? 'bg-gray-900 text-white shadow-sm'
                : 'bg-transparent text-gray-500 hover:bg-gray-50 hover:text-gray-700'
            }`}
          >
            <Hash className="h-4 w-4" />
            Hashtags
            {hashtagAnalysis.count > 0 && (
              <span
                className={`ml-1 px-1.5 py-0.5 rounded text-xs ${
                  hashtagAnalysis.isWithinRecommended
                    ? 'bg-green-500/20 text-green-700'
                    : hashtagAnalysis.isAboveRecommended
                      ? 'bg-orange-500/20 text-orange-700'
                      : 'bg-gray-500/15 text-gray-600'
                }`}
              >
                {hashtagAnalysis.count}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Editor/Preview */}
        <div className={(showHashtagPanel || showQualityPanel || showAIPanel) ? 'lg:col-span-2' : 'lg:col-span-3'}>
          {mode === 'edit' ? (
            <div className="space-y-4">
              {/* Hook Editor */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-gray-600">
                    Hook (First Line)
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowHookGallery(true)}
                    className="flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-gray-400 bg-transparent border border-gray-200 rounded hover:bg-gray-50 hover:border-gray-300 hover:text-gray-600 transition-all"
                  >
                    <Type className="h-3 w-3" />
                    Hook Templates
                  </button>
                </div>
                <RichTextEditor
                  showLabel={false}
                  value={hook}
                  onChange={onHookChange}
                  disabled={disabled}
                  rows={2}
                  placeholder="The attention-grabbing first line of your post..."
                  externalCharCount={calculateLinkedInCharCount(content)}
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
                expandable
                externalCharCount={calculateLinkedInCharCount(hook)}
              />

              {/* Image Upload */}
              {onImageSelect && (
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5">
                    <span className="flex items-center gap-1.5">
                      <ImageIcon className="h-4 w-4" />
                      Post Image
                    </span>
                  </label>
                  <p className="mb-2 text-xs text-blue-600 bg-blue-50/60 border border-blue-100 rounded-md px-2.5 py-1.5">
                    Images will be published to LinkedIn with your post. Supported formats: JPG, PNG, GIF (max 5MB).
                  </p>
                  {imagePreviewUrl ? (
                    <div className="relative rounded-lg overflow-hidden border border-gray-200">
                      <img
                        src={imagePreviewUrl}
                        alt="Post image preview"
                        className="w-full max-h-64 object-cover"
                      />
                      {uploadingImage && (
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                          <div className="h-6 w-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        </div>
                      )}
                      {onImageRemove && (
                        <button
                          type="button"
                          onClick={onImageRemove}
                          className="absolute top-2 right-2 p-1.5 bg-black/60 hover:bg-black/80 text-white rounded-full transition-colors"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ) : imagePreviewFailed ? (
                    <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                      <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-amber-800">Image attached but preview unavailable</p>
                        <p className="text-xs text-amber-700 mt-1">
                          The stored image cannot be previewed. You can remove it and re-upload if needed.
                        </p>
                        {onImageRemove && (
                          <button
                            type="button"
                            onClick={onImageRemove}
                            className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 bg-white border border-red-200 rounded-lg hover:bg-red-50"
                          >
                            <X className="h-3.5 w-3.5" />
                            Remove Image
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <FileUploadZone
                      onFileSelect={onImageSelect}
                      accept="image/jpeg,image/png,image/gif"
                      maxSizeMB={5}
                      disabled={disabled}
                      hint="JPG, PNG, GIF"
                    />
                  )}
                </div>
              )}
            </div>
          ) : (
            <PostPreview
              hook={hook}
              content={content}
              topic={topic}
              authorName={authorName}
              authorTitle={authorTitle}
              authorAvatar={authorAvatar}
              imageUrl={imagePreviewUrl || undefined}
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
            <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 border border-gray-100 sticky top-4 shadow-card">
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp className="h-3.5 w-3.5 text-gray-400" />
                <h4 className="text-xs font-semibold text-gray-900 uppercase tracking-wide">Suggested Hashtags</h4>
              </div>

              {/* Current Hashtags */}
              {hashtagAnalysis.hashtags.length > 0 && (
                <div className="mb-4">
                  <p className="text-xs text-gray-500 mb-2">Currently used:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {hashtagAnalysis.hashtags.map(tag => (
                      <span
                        key={tag}
                        className="inline-flex items-center px-2 py-0.5 text-xs bg-blue-50 text-blue-600 rounded-md border border-blue-100"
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
                        className="w-full flex items-center justify-between px-3 py-1.5 text-left text-sm bg-white/70 border border-gray-200 rounded-lg hover:border-gray-300 hover:bg-gray-50 transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed group"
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

              {/* AI-Powered Suggestions */}
              {isAIAvailable && canUseAIGeneration && (
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs text-gray-500 flex items-center gap-1">
                      <Sparkles className="h-3 w-3 text-amber-500" />
                      AI suggestions
                    </p>
                    <button
                      type="button"
                      onClick={() => generateAIHashtags({
                        hook,
                        content,
                        topic: topic ?? undefined,
                        pillarName: pillarName ?? undefined,
                      })}
                      disabled={disabled || aiHashtagsLoading || (!hook.trim() && !content.trim())}
                      className="flex items-center gap-1 text-xs font-medium text-amber-600 hover:text-amber-800 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {aiHashtagsLoading && <Loader2 className="h-3 w-3 animate-spin" />}
                      {aiHashtagsLoading ? 'Generating...' : aiSuggestions.length > 0 ? 'Regenerate' : 'Generate'}
                    </button>
                  </div>

                  {aiHashtagsLoading && (
                    <div className="space-y-2">
                      {[1, 2, 3].map(i => (
                        <div key={i} className="h-8 bg-amber-50 rounded-md animate-pulse" />
                      ))}
                    </div>
                  )}

                  {aiHashtagsError && (
                    <p className="text-xs text-red-500 mb-2">{aiHashtagsError}</p>
                  )}

                  {!aiHashtagsLoading && aiSuggestions.length > 0 && (
                    <div className="space-y-1.5">
                      {aiSuggestions
                        .filter(tag => !hashtagAnalysis.hashtags.includes(tag.toLowerCase()))
                        .map(tag => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => insertHashtag(tag)}
                            disabled={disabled}
                            className="w-full flex items-center justify-between px-3 py-1.5 text-left text-sm bg-white/70 border border-gray-200 rounded-lg hover:border-gray-300 hover:bg-gray-50 transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed group"
                          >
                            <span className="text-gray-700 group-hover:text-amber-700">
                              #{tag}
                            </span>
                            <Plus className="h-3.5 w-3.5 text-gray-400 group-hover:text-amber-600" />
                          </button>
                        ))}
                    </div>
                  )}

                  {!aiHashtagsLoading && aiSuggestions.length === 0 && !aiHashtagsError && (
                    <p className="text-xs text-gray-400 italic">
                      Click Generate to get AI-powered hashtag suggestions based on your post content.
                    </p>
                  )}
                </div>
              )}

              {/* Tips */}
              <div className="mt-4 pt-4 border-t border-gray-100">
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
              onInsertContent={(insertedText) => {
                const trimmed = insertedText.trim()
                if (!trimmed) return
                const newContent = content.trim()
                  ? `${content.trim()}\n\n${trimmed}`
                  : trimmed
                onContentChange(newContent)
              }}
              onInsertFullPost={(newHook, newBody) => {
                onHookChange(newHook)
                onContentChange(newBody)
              }}
              onInsertHashtags={(hashtags) => {
                onContentChange(appendHashtagsToContent(content, hashtags))
              }}
              disabled={disabled}
              frameworkName={selectedFramework?.name}
              frameworkStructure={selectedFramework?.structure}
              qualityIssues={qualityScore.issues}
              qualityOverall={qualityScore.overall}
              externalPrompt={pendingAIPrompt}
              onExternalPromptConsumed={() => setPendingAIPrompt(null)}
              chatState={aiChat}
            />
          </div>
        )}
      </div>

      {/* Hook Template Gallery Modal (Phase 28) */}
      <HookTemplateGallery
        isOpen={showHookGallery}
        onClose={() => setShowHookGallery(false)}
        onSelectTemplate={(template: HookTemplate) => {
          const varList = template.variables.length > 0
            ? `\nVariables to fill: ${template.variables.join(', ')}`
            : ''
          setPendingAIPrompt(
            `Fill in this hook template for my topic "${topic || 'my post'}":\n\nTemplate: "${template.template_text}"${varList}\n\nGenerate 3 topic-specific variations. Mark each with [HOOK].`
          )
          setShowAIPanel(true)
          setShowQualityPanel(false)
          setShowHashtagPanel(false)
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
