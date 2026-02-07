/**
 * AI Assistant Panel
 *
 * Side panel for AI-powered content generation in the post editor.
 * Follows the same toggle/layout pattern as Quality and Hashtag panels.
 * Uses useAIAssistant() for generation logic and useKnowledgeBase()
 * for context selection.
 */

import { useState } from 'react'
import {
  Sparkles,
  Wand2,
  RefreshCw,
  Link2,
  Loader2,
  AlertCircle,
  X,
  Check,
  ChevronDown,
  ChevronUp,
  Plus,
  Settings,
} from 'lucide-react'
import { useAIAssistant } from '@/hooks/useAIAssistant'
import { useAIUsage } from '@/hooks/useAIUsage'
import { AIQuotaMeter } from '@/components/content/AIQuotaMeter'
import { KBItemPicker } from '@/components/posts/KBItemPicker'

interface AIAssistantPanelProps {
  topic: string
  pillarName: string
  postTypeName: string
  ctaType: string
  draftLink: string
  existingHook: string
  existingContent: string
  onInsertHook: (hook: string) => void
  onInsertContent: (content: string) => void
  onInsertFullPost: (hook: string, body: string) => void
  disabled?: boolean
}

export function AIAssistantPanel({
  topic,
  pillarName,
  postTypeName,
  ctaType,
  draftLink,
  existingHook,
  existingContent,
  onInsertHook,
  onInsertContent,
  onInsertFullPost,
  disabled = false,
}: AIAssistantPanelProps) {
  const [kbExpanded, setKbExpanded] = useState(true)

  const {
    state,
    isConfigured,
    configLoading,
    canUseAI,
    generateHookOptions,
    generatePostContent,
    generateCTAOptions,
    refineContent,
    extractDraftLinkContext,
    setSelectedKBItems,
    clearResults,
    clearError,
  } = useAIAssistant()

  const { quota } = useAIUsage()

  // Build the context object from props for generation calls
  const buildContext = () => ({
    topic,
    pillarName,
    postTypeName,
    ctaType,
    draftLink,
    existingHook,
    existingContent,
    urlContext: state.urlContext,
    selectedKBItems: state.selectedKBItems,
  })

  const isGenerating = state.action !== 'idle'
  const hasTopic = topic.trim().length > 0
  const hasContent = existingContent.trim().length > 0

  // Handle applying generated content — split first line as hook, rest as body
  const handleApplyContent = () => {
    if (!state.contentResult) return
    const lines = state.contentResult.split('\n')
    const hook = lines[0] || ''
    const body = lines.slice(1).join('\n').trimStart()
    onInsertFullPost(hook, body)
  }

  return (
    <div className="bg-gray-50 rounded-xl p-4 sticky top-4">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <Sparkles className="h-4 w-4 text-amber-500" />
        <h4 className="text-sm font-semibold text-gray-900">AI Assistant</h4>
      </div>

      {/* Loading config state */}
      {configLoading && (
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Checking configuration...
        </div>
      )}

      {/* Not configured state */}
      {!configLoading && !isConfigured && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-medium text-amber-800">AI not configured</p>
              <p className="text-xs text-amber-600 mt-1">
                Set up your AI provider in{' '}
                <a href="/settings" className="underline hover:text-amber-700 inline-flex items-center gap-0.5">
                  <Settings className="h-3 w-3" />
                  Settings
                </a>
                {' '}to enable AI content generation.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main panel content — only when configured */}
      {!configLoading && isConfigured && (
        <>
          {/* Quota indicator */}
          {quota && (
            <div className="mb-3">
              <AIQuotaMeter quota={quota} />
            </div>
          )}

          {/* Knowledge Base Context Section */}
          <div className="border-t border-gray-200 pt-3 mt-3">
            <button
              type="button"
              onClick={() => setKbExpanded(!kbExpanded)}
              className="flex items-center gap-1.5 text-xs font-medium text-gray-600 mb-2 w-full"
            >
              {kbExpanded ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
              Knowledge Base Context
            </button>

            {kbExpanded && (
              <div className="space-y-2">
                <KBItemPicker
                  selectedItems={state.selectedKBItems}
                  onSelectionChange={setSelectedKBItems}
                />

                {/* Selected items pills */}
                {state.selectedKBItems.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {state.selectedKBItems.map(item => (
                      <span
                        key={item.id}
                        className="inline-flex items-center gap-1 px-2 py-0.5 text-xs bg-amber-50 text-amber-700 rounded-md border border-amber-200"
                      >
                        <span className="truncate max-w-[120px]">{item.title}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedKBItems(
                              state.selectedKBItems.filter(i => i.id !== item.id)
                            )
                          }
                          className="hover:text-amber-900"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* URL Context Section */}
          {draftLink.trim() && (
            <div className="border-t border-gray-200 pt-3 mt-3">
              <p className="text-xs font-medium text-gray-600 mb-2">Link Context</p>

              {!state.urlContext && !state.urlContextLoading && (
                <button
                  type="button"
                  onClick={() => extractDraftLinkContext(draftLink)}
                  disabled={disabled || isGenerating}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  Analyze Link
                </button>
              )}

              {state.urlContextLoading && (
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Analyzing...
                </div>
              )}

              {state.urlContext && !state.urlContextLoading && (
                <div className="bg-white rounded-lg border border-gray-200 p-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-1.5 min-w-0">
                      <Check className="h-3.5 w-3.5 text-green-500 mt-0.5 shrink-0" />
                      <p className="text-xs text-gray-600 line-clamp-3">{state.urlContext}</p>
                    </div>
                    <button
                      type="button"
                      onClick={clearResults}
                      className="text-xs text-gray-400 hover:text-gray-600 shrink-0"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="border-t border-gray-200 pt-3 mt-3 space-y-2">
            {/* Generate Hooks */}
            <button
              type="button"
              onClick={() => generateHookOptions(buildContext())}
              disabled={disabled || !canUseAI || !hasTopic || isGenerating}
              title={!hasTopic ? 'Enter a topic first' : undefined}
              className={`w-full flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                disabled || !canUseAI || !hasTopic || isGenerating
                  ? 'opacity-50 cursor-not-allowed bg-amber-100 text-amber-700'
                  : 'bg-amber-500 text-white hover:bg-amber-600'
              }`}
            >
              {state.action === 'generating_hooks' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Wand2 className="h-4 w-4" />
              )}
              Generate Hooks
            </button>

            {/* Generate Post */}
            <button
              type="button"
              onClick={() => generatePostContent(buildContext())}
              disabled={disabled || !canUseAI || !hasTopic || isGenerating}
              title={!hasTopic ? 'Enter a topic first' : undefined}
              className={`w-full flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                disabled || !canUseAI || !hasTopic || isGenerating
                  ? 'opacity-50 cursor-not-allowed bg-amber-100 text-amber-700'
                  : 'bg-amber-500 text-white hover:bg-amber-600'
              }`}
            >
              {state.action === 'generating_content' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              Generate Post
            </button>

            {/* Refine Content */}
            <button
              type="button"
              onClick={() => refineContent(buildContext())}
              disabled={disabled || !canUseAI || !hasContent || isGenerating}
              title={!hasContent ? 'Write some content first' : undefined}
              className={`w-full flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                disabled || !canUseAI || !hasContent || isGenerating
                  ? 'opacity-50 cursor-not-allowed border border-gray-200 bg-white text-gray-400'
                  : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              {state.action === 'refining' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Refine Content
            </button>

            {/* Generate CTAs */}
            <button
              type="button"
              onClick={() => generateCTAOptions(buildContext())}
              disabled={disabled || !canUseAI || !hasTopic || isGenerating}
              title={!hasTopic ? 'Enter a topic first' : undefined}
              className={`w-full flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                disabled || !canUseAI || !hasTopic || isGenerating
                  ? 'opacity-50 cursor-not-allowed border border-gray-200 bg-white text-gray-400'
                  : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              {state.action === 'generating_ctas' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Generate CTAs
            </button>
          </div>

          {/* Results Section */}
          {(state.hookResults.length > 0 || state.contentResult !== null || state.ctaResults.length > 0) && (
            <div className="border-t border-gray-200 pt-3 mt-3 space-y-3">
              {/* Hook Results */}
              {state.hookResults.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-gray-600 mb-2">Generated Hooks</p>
                  <div className="space-y-1.5">
                    {state.hookResults.map((hook, index) => (
                      <div
                        key={index}
                        className="flex items-start justify-between gap-2 p-2 bg-white rounded-lg border border-gray-200 hover:border-amber-300"
                      >
                        <p className="text-sm text-gray-700 flex-1">{hook}</p>
                        <button
                          type="button"
                          onClick={() => onInsertHook(hook)}
                          disabled={disabled}
                          className="shrink-0 px-2 py-1 text-xs font-medium text-amber-700 bg-amber-50 rounded hover:bg-amber-100 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Use
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Content Result */}
              {state.contentResult !== null && (
                <div>
                  <p className="text-xs font-medium text-gray-600 mb-2">Generated Content</p>
                  <div className="max-h-48 overflow-y-auto p-3 bg-white rounded-lg border border-gray-200 text-sm text-gray-700 whitespace-pre-wrap">
                    {state.contentResult}
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyContent}
                    disabled={disabled}
                    className="w-full mt-2 px-3 py-1.5 text-sm font-medium text-white bg-amber-500 rounded-lg hover:bg-amber-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Apply
                  </button>
                </div>
              )}

              {/* CTA Results */}
              {state.ctaResults.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-gray-600 mb-2">Generated CTAs</p>
                  <div className="space-y-1.5">
                    {state.ctaResults.map((cta, index) => (
                      <div
                        key={index}
                        className="flex items-start justify-between gap-2 p-2 bg-white rounded-lg border border-gray-200 hover:border-amber-300"
                      >
                        <p className="text-sm text-gray-700 flex-1">{cta}</p>
                        <button
                          type="button"
                          onClick={() => onInsertContent(
                            existingContent.trim()
                              ? `${existingContent.trim()}\n\n${cta}`
                              : cta
                          )}
                          disabled={disabled}
                          className="shrink-0 px-2 py-1 text-xs font-medium text-amber-700 bg-amber-50 rounded hover:bg-amber-100 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Use
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Error Banner */}
          {state.error && (
            <div className="mt-3 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-xs flex items-start justify-between gap-2">
              <span>{state.error}</span>
              <button
                type="button"
                onClick={clearError}
                className="shrink-0 hover:text-red-900"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Footer Tip */}
          <div className="mt-4 pt-3 border-t border-gray-200">
            <p className="text-xs text-gray-400">
              Tip: Fill in Topic and select KB items for richer results
            </p>
          </div>
        </>
      )}
    </div>
  )
}
