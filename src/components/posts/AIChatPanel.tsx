// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * AI Chat Panel (Phase 28 + Phase 30)
 *
 * Conversational AI writing partner. Quick-action buttons are
 * context-aware — they adapt labels, visibility, and prompts based
 * on form state (topic, hook, content, framework, quality issues).
 *
 * AI responses with [DRAFT], [HOOK], [CTA], [HASHTAG] markers
 * show "Apply to editor" buttons.
 */

import { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import {
  Sparkles,
  Send,
  Trash2,
  Zap,
  FileText,
  Type,
  MousePointerClick,
  RefreshCw,
  ChevronUp,
  BookOpen,
  AlertCircle,
  AlertTriangle,
  X,
  Loader2,
  Hash,
  PenLine,
  Maximize2,
  Minimize2,
  Undo2,
} from 'lucide-react'
import { extractApplicableContent, type ExpectedContentFormat } from '@/services/ai/chatService'
import { useAIConfig } from '@/hooks/useAI'
import { useAuth } from '@/hooks/useAuth'
import { useKnowledgeBase } from '@/hooks/useKnowledgeBase'
import { KBItemPicker } from './KBItemPicker'
import type { UseAIChatReturn } from '@/hooks/useAIChat'
import type { CTAType, PostFrameworkSection, ContentQualityIssue } from '@/lib/types'
import type { LucideIcon } from 'lucide-react'

// ============================================
// Props
// ============================================

interface AIChatPanelProps {
  topic: string
  pillarName: string
  postTypeName: string
  ctaType: CTAType | string
  draftLink: string
  existingHook: string
  existingContent: string
  onInsertHook: (hook: string) => void
  onInsertContent: (content: string) => void
  onInsertFullPost: (hook: string, body: string) => void
  onInsertHashtags?: (hashtags: string[]) => void
  disabled?: boolean
  frameworkName?: string
  frameworkStructure?: PostFrameworkSection[]
  qualityIssues?: ContentQualityIssue[]
  qualitySuggestions?: string[]
  qualityOverall?: number
  externalPrompt?: string | null
  onExternalPromptConsumed?: () => void
  /** Chat state lifted from parent so it persists across tab switches */
  chatState: UseAIChatReturn
}

// ============================================
// Dynamic Quick Actions Builder
// ============================================

interface QuickAction {
  id: string
  label: string
  icon: LucideIcon
  prompt: string
  variant?: 'default' | 'warning'
}

function buildQuickActions(ctx: {
  topic: string
  pillarName: string
  postTypeName: string
  ctaType: CTAType | string
  existingHook: string
  existingContent: string
  frameworkName?: string
  frameworkStructure?: PostFrameworkSection[]
  qualityIssues?: ContentQualityIssue[]
  qualityOverall?: number
}): QuickAction[] {
  const hasContent = ctx.existingContent.trim().length > 0
  const hasHook = ctx.existingHook.trim().length > 0
  const hasTopic = ctx.topic.trim().length > 0
  const wordCount = hasContent ? ctx.existingContent.trim().split(/\s+/).length : 0
  const topicRef = hasTopic ? ` about "${ctx.topic}"` : ''
  const pillarRef = ctx.pillarName ? ` in the "${ctx.pillarName}" content pillar` : ''
  const postTypeRef = ctx.postTypeName ? ` as a ${ctx.postTypeName}-style post` : ''

  let frameworkInstruction = ''
  if (ctx.frameworkName && ctx.frameworkStructure) {
    const steps = ctx.frameworkStructure
      .map(s => `${s.section}: ${s.guidance}`)
      .join(' → ')
    frameworkInstruction = ` using the ${ctx.frameworkName} framework (${steps})`
  }

  const ctaInstruction = ctx.ctaType && ctx.ctaType !== 'None'
    ? ` End with a ${ctx.ctaType}-style call-to-action.`
    : ''

  const actions: QuickAction[] = []

  // 1. HOOKS — "Suggest hooks" or "Improve hook"
  if (hasTopic || hasHook) {
    if (hasHook) {
      actions.push({
        id: 'improve-hook',
        label: 'Improve hook',
        icon: Type,
        prompt: `My current hook is: "${ctx.existingHook}"\n\nPlease suggest 3 improved variations that are stronger and more attention-grabbing${topicRef}. Keep each under 15 words. Mark each with [HOOK].`,
      })
    } else {
      actions.push({
        id: 'hooks',
        label: 'Suggest hooks',
        icon: Type,
        prompt: `Please suggest 5 attention-grabbing hooks for a LinkedIn post${topicRef}${pillarRef}${postTypeRef}. Each should be under 15 words and create curiosity or emotional resonance. Mark each with [HOOK].`,
      })
    }
  }

  // 2. WRITE / REWRITE
  if (hasContent) {
    actions.push({
      id: 'rewrite',
      label: 'Rewrite post',
      icon: FileText,
      prompt: `Please rewrite and significantly improve this LinkedIn post${topicRef}${frameworkInstruction}. Here is my current draft:\n\nHook: ${ctx.existingHook || '(none)'}\nBody: ${ctx.existingContent.substring(0, 1500)}\n\nKeep the core message but make it more compelling, tighter, and engaging.${ctaInstruction} Wrap the result in [DRAFT]...[/DRAFT].`,
    })
  } else if (hasTopic) {
    actions.push({
      id: 'write',
      label: 'Write post',
      icon: FileText,
      prompt: `Please write a full LinkedIn post${topicRef}${pillarRef}${postTypeRef}${frameworkInstruction}. Aim for 150-300 words.${ctaInstruction} Wrap the full post in [DRAFT]...[/DRAFT].`,
    })
  }

  // 3. CONTINUE WRITING — only for short, partial content
  if (hasContent && wordCount < 120) {
    actions.push({
      id: 'continue',
      label: 'Continue writing',
      icon: PenLine,
      prompt: `I've started writing a LinkedIn post${topicRef} but need help finishing it${frameworkInstruction}. Here is what I have so far:\n\nHook: ${ctx.existingHook || '(none)'}\nBody so far: ${ctx.existingContent}\n\nPlease continue from where I left off, maintaining the same tone and style.${ctaInstruction} Wrap the complete post in [DRAFT]...[/DRAFT].`,
    })
  }

  // 4. REFINE — only when content exists
  if (hasContent) {
    actions.push({
      id: 'refine',
      label: 'Refine',
      icon: RefreshCw,
      prompt: `Please refine and improve my current LinkedIn post. Focus on tightening the language, improving flow, and making it more engaging.\n\nHook: ${ctx.existingHook || '(none)'}\nBody: ${ctx.existingContent.substring(0, 1500)}\n\nWrap the refined version in [DRAFT]...[/DRAFT].`,
    })
  }

  // 5. SUGGEST CTAs
  if (hasTopic || hasContent) {
    actions.push({
      id: 'ctas',
      label: 'Suggest CTAs',
      icon: MousePointerClick,
      prompt: `Please suggest 3 compelling calls-to-action for my LinkedIn post${topicRef}.${ctx.ctaType && ctx.ctaType !== 'None' ? ` The selected CTA type is "${ctx.ctaType}", so tailor each suggestion to that style.` : ' Try different styles (question, DM prompt, comment prompt).'} Mark each with [CTA].`,
    })
  }

  // 6. NEW ANGLE
  if (hasTopic) {
    actions.push({
      id: 'angle',
      label: 'New angle',
      icon: Zap,
      prompt: `Suggest a different angle or perspective for a LinkedIn post${topicRef}${pillarRef}. ${hasContent ? `My current approach is:\n"${ctx.existingContent.substring(0, 300)}..."\n\nSuggest something meaningfully different.` : 'Give me 3 unique angles I could take.'}`,
    })
  }

  // 7. FIX QUALITY ISSUES
  const warningIssues = (ctx.qualityIssues || []).filter(i => i.type === 'warning' || i.type === 'info')
  if (hasContent && warningIssues.length > 0 && (ctx.qualityOverall ?? 1) < 0.7) {
    const issueList = warningIssues.map(i => `- ${i.message}`).join('\n')
    actions.push({
      id: 'fix-quality',
      label: 'Fix issues',
      icon: AlertCircle,
      prompt: `My post quality analysis found these issues:\n${issueList}\n\nPlease rewrite my post to address all of these problems while keeping the core message.\n\nCurrent hook: ${ctx.existingHook || '(none)'}\nCurrent body: ${ctx.existingContent.substring(0, 1500)}\n\nWrap the improved version in [DRAFT]...[/DRAFT].`,
      variant: 'warning',
    })
  }

  // 8. SUGGEST HASHTAGS
  if (hasContent) {
    actions.push({
      id: 'hashtags',
      label: 'Suggest hashtags',
      icon: Hash,
      prompt: `Suggest 5 relevant LinkedIn hashtags for this post${topicRef}${pillarRef}. Mix popular (high-reach) hashtags with niche (targeted) ones. The post content is:\n\n${(ctx.existingHook + '\n' + ctx.existingContent).substring(0, 800)}\n\nMark each hashtag on its own line prefixed with [HASHTAG].`,
    })
  }

  return actions
}

// ============================================
// Quick-action ID → expected content format
// ============================================

function actionIdToExpectedFormat(actionId?: string): ExpectedContentFormat {
  if (!actionId) return null
  if (actionId === 'hooks' || actionId === 'improve-hook') return 'hooks'
  if (actionId === 'ctas') return 'ctas'
  if (actionId === 'hashtags') return 'hashtags'
  if (['write', 'rewrite', 'continue', 'refine', 'fix-quality'].includes(actionId)) return 'draft'
  return null
}

// ============================================
// Chat Message Bubble
// ============================================

function ChatBubble({
  role,
  content,
  metadata,
  messageId,
  appliedItems,
  markApplied,
  resetOverwrittenItems,
  onInsertHook,
  onInsertContent,
  onInsertFullPost,
  onInsertHashtags,
  onDelete,
  onExpand,
  isExpanded = false,
}: {
  role: 'user' | 'assistant'
  content: string
  metadata?: Record<string, unknown>
  messageId: string
  appliedItems: Map<string, string>
  markApplied: (key: string, content: string) => void
  resetOverwrittenItems: (draftMessageId: string, draftIndex: number) => void
  onInsertHook: (hook: string) => void
  onInsertContent: (content: string) => void
  onInsertFullPost: (hook: string, body: string) => void
  onInsertHashtags?: (hashtags: string[]) => void
  onDelete?: () => void
  onExpand?: () => void
  isExpanded?: boolean
}) {
  const isAssistant = role === 'assistant'
  const expectedFormat = isAssistant
    ? actionIdToExpectedFormat(metadata?.quickActionId as string | undefined)
    : null
  const extracted = isAssistant ? extractApplicableContent(content, expectedFormat) : null

  // Use the synchronized displayText from extraction (markers stripped + blank lines collapsed)
  const displayContent = isAssistant
    ? (extracted?.displayText ?? content)
    : content

  return (
    <div className={`group flex ${isAssistant ? 'justify-start' : 'justify-end'} mb-3`}>
      <div
        className={`relative max-w-[90%] rounded-xl px-3.5 py-2.5 text-sm whitespace-pre-wrap ${
          isAssistant
            ? 'bg-gray-100 text-gray-900'
            : 'bg-amber-500 text-white'
        }`}
      >
        {/* Action buttons (top-right, appear on hover) */}
        <div className="absolute -top-1.5 -right-1.5 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
          {isAssistant && onExpand && (
            <button
              type="button"
              onClick={onExpand}
              className="p-0.5 rounded-full bg-gray-300 text-gray-600 hover:bg-gray-400 hover:text-gray-800"
              title="Expand message"
            >
              <Maximize2 className="h-3 w-3" />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              className={`p-0.5 rounded-full ${
                isAssistant
                  ? 'bg-gray-300 text-gray-600 hover:bg-gray-400 hover:text-gray-800'
                  : 'bg-amber-600 text-white/80 hover:bg-amber-700 hover:text-white'
              }`}
              title="Delete message"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
        {displayContent && <div>{displayContent}</div>}

        {/* Extracted drafts */}
        {extracted && extracted.drafts.length > 0 && (
          <div className="mt-2 space-y-2">
            {extracted.drafts.map((draft, i) => {
              const draftLines = draft.split('\n')
              const firstNonEmptyIdx = draftLines.findIndex(l => l.trim())
              const hook = firstNonEmptyIdx >= 0 ? draftLines[firstNonEmptyIdx].trim() : ''
              const body = firstNonEmptyIdx >= 0
                ? draftLines.slice(firstNonEmptyIdx + 1).join('\n').trim()
                : ''
              return (
                <div key={i} className="bg-white rounded-lg p-2.5 border border-amber-200">
                  <p className="text-xs text-amber-700 font-medium mb-1">Draft {extracted.drafts.length > 1 ? i + 1 : ''}</p>
                  <p className={`text-gray-800 text-xs whitespace-pre-wrap ${isExpanded ? '' : 'line-clamp-4'}`}>
                    {isExpanded ? draft : `${draft.substring(0, 200)}...`}
                  </p>
                  <button
                    type="button"
                    onClick={() => { onInsertFullPost(hook, body); markApplied(`${messageId}-draft-${i}`, body); resetOverwrittenItems(messageId, i) }}
                    disabled={appliedItems.has(`${messageId}-draft-${i}`)}
                    className={`mt-1.5 text-xs font-medium ${
                      appliedItems.has(`${messageId}-draft-${i}`)
                        ? 'text-green-600 cursor-default'
                        : 'text-amber-600 hover:text-amber-800'
                    }`}
                  >
                    {appliedItems.has(`${messageId}-draft-${i}`) ? 'Applied \u2713' : 'Apply to editor'}
                  </button>
                </div>
              )
            })}
          </div>
        )}

        {/* Extracted hooks */}
        {extracted && extracted.hooks.length > 0 && (
          <div className="mt-2 space-y-1">
            {extracted.hooks.map((hook, i) => (
              <div key={i} className="flex items-start gap-2 bg-white rounded-lg px-2.5 py-1.5 border border-blue-200">
                <span className="text-xs text-gray-700 flex-1">{hook}</span>
                <button
                  type="button"
                  onClick={() => { onInsertHook(hook); markApplied(`${messageId}-hook-${i}`, hook) }}
                  disabled={appliedItems.has(`${messageId}-hook-${i}`)}
                  className={`text-xs font-medium whitespace-nowrap ${
                    appliedItems.has(`${messageId}-hook-${i}`)
                      ? 'text-green-600 cursor-default'
                      : 'text-blue-600 hover:text-blue-800'
                  }`}
                >
                  {appliedItems.has(`${messageId}-hook-${i}`) ? 'Applied \u2713' : 'Use'}
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Extracted CTAs */}
        {extracted && extracted.ctas.length > 0 && (
          <div className="mt-2 space-y-1">
            {extracted.ctas.map((cta, i) => (
              <div key={i} className="flex items-start gap-2 bg-white rounded-lg px-2.5 py-1.5 border border-green-200">
                <span className="text-xs text-gray-700 flex-1">{cta}</span>
                <button
                  type="button"
                  onClick={() => { onInsertContent(cta); markApplied(`${messageId}-cta-${i}`, cta) }}
                  disabled={appliedItems.has(`${messageId}-cta-${i}`)}
                  className={`text-xs font-medium whitespace-nowrap ${
                    appliedItems.has(`${messageId}-cta-${i}`)
                      ? 'text-green-600 cursor-default'
                      : 'text-green-600 hover:text-green-800'
                  }`}
                >
                  {appliedItems.has(`${messageId}-cta-${i}`) ? 'Applied \u2713' : 'Use'}
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Extracted hashtags */}
        {extracted && extracted.hashtags.length > 0 && onInsertHashtags && (
          <div className="mt-2">
            <div className="bg-white rounded-lg px-2.5 py-1.5 border border-purple-200">
              <div className="flex flex-wrap gap-1 mb-1.5">
                {extracted.hashtags.map((tag, i) => (
                  <span key={i} className="text-xs text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded">
                    {tag.startsWith('#') ? tag : `#${tag}`}
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={() => { onInsertHashtags(extracted.hashtags); markApplied(`${messageId}-hashtags`, extracted.hashtags[0] || '') }}
                disabled={appliedItems.has(`${messageId}-hashtags`)}
                className={`text-xs font-medium ${
                  appliedItems.has(`${messageId}-hashtags`)
                    ? 'text-green-600 cursor-default'
                    : 'text-purple-600 hover:text-purple-800'
                }`}
              >
                {appliedItems.has(`${messageId}-hashtags`) ? 'Added \u2713' : 'Add all to post'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ============================================
// Main Component
// ============================================

export function AIChatPanel({
  topic,
  pillarName,
  postTypeName,
  ctaType,
  existingHook,
  existingContent,
  onInsertHook,
  onInsertContent,
  onInsertFullPost,
  onInsertHashtags,
  disabled = false,
  frameworkName,
  frameworkStructure,
  qualityIssues,
  qualityOverall,
  externalPrompt,
  onExternalPromptConsumed,
  chatState,
}: AIChatPanelProps) {
  const { isConfigured, loading: configLoading } = useAIConfig()
  const { canUseAIGeneration } = useAuth()
  const { items: kbItems, loading: kbLoading } = useKnowledgeBase()
  const {
    messages,
    isLoading,
    error,
    selectedKBItems,
    setSelectedKBItems,
    sendMessage,
    deleteMessage,
    clearChat,
    clearError,
    recentlyDeleted,
    undoDelete,
    dismissUndo,
  } = chatState

  const [inputValue, setInputValue] = useState('')
  const [showKBPicker, setShowKBPicker] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const [showClearConfirm, setShowClearConfirm] = useState(false)
  const [expandedMessageId, setExpandedMessageId] = useState<string | null>(null)
  const [appliedItems, setAppliedItems] = useState<Map<string, string>>(new Map())

  const markApplied = useCallback((key: string, content: string) => {
    setAppliedItems(prev => new Map(prev).set(key, content))
  }, [])

  // When a draft replaces the entire editor, reset previously applied hooks/CTAs/hashtags
  // so the user can re-insert them after the overwrite
  const resetOverwrittenItems = useCallback((draftMessageId: string, draftIndex: number) => {
    setAppliedItems(prev => {
      const next = new Map(prev)
      for (const key of prev.keys()) {
        if (key === `${draftMessageId}-draft-${draftIndex}`) continue
        if (key.includes('-hook-') || key.includes('-cta-') || key.includes('-hashtags')) {
          next.delete(key)
        }
      }
      return next
    })
  }, [])

  // Auto-reset applied status when content is removed from the editor
  useEffect(() => {
    if (appliedItems.size === 0) return
    setAppliedItems(prev => {
      let changed = false
      const next = new Map(prev)
      for (const [key, content] of prev) {
        if (key.includes('-hook-')) {
          if (!existingHook.includes(content)) {
            next.delete(key); changed = true
          }
        } else if (key.includes('-cta-')) {
          if (!existingContent.includes(content)) {
            next.delete(key); changed = true
          }
        } else if (key.includes('-hashtags')) {
          if (!existingContent.includes(content)) {
            next.delete(key); changed = true
          }
        }
        // Drafts: reset when body content is cleared/replaced
        else if (key.includes('-draft-')) {
          if (content && !existingContent.includes(content)) {
            next.delete(key); changed = true
          }
        }
      }
      return changed ? next : prev
    })
  }, [existingHook, existingContent, appliedItems])

  const messagesContainerRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Auto-scroll to bottom when new messages arrive (scoped to chat container only)
  useEffect(() => {
    const container = messagesContainerRef.current
    if (container) {
      container.scrollTop = container.scrollHeight
    }
  }, [messages, isLoading])

  // Close expanded message on Escape
  useEffect(() => {
    if (!expandedMessageId) return
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpandedMessageId(null)
    }
    document.addEventListener('keydown', handleEsc)
    return () => document.removeEventListener('keydown', handleEsc)
  }, [expandedMessageId])

  // Auto-resize textarea
  const handleTextareaInput = useCallback(() => {
    const textarea = textareaRef.current
    if (textarea) {
      textarea.style.height = 'auto'
      textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`
    }
  }, [])

  // Build context for each message
  const getContext = useCallback(() => ({
    topic,
    pillarName,
    postTypeName,
    ctaType,
    frameworkName,
    frameworkStructure,
    existingHook,
    existingContent,
  }), [topic, pillarName, postTypeName, ctaType, frameworkName, frameworkStructure, existingHook, existingContent])

  // Send handler
  const handleSend = useCallback(async () => {
    const content = inputValue.trim()
    if (!content || isLoading || disabled) return

    setInputValue('')
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }

    await sendMessage(content, undefined, getContext())
  }, [inputValue, isLoading, disabled, sendMessage, getContext])

  // Quick action handler — passes the action ID so the response knows expected format
  const handleQuickAction = useCallback(async (prompt: string, actionId: string) => {
    if (isLoading || disabled) return
    await sendMessage(prompt, actionId, getContext())
  }, [isLoading, disabled, sendMessage, getContext])

  // External prompt handler (e.g. from Hook Template "AI fill")
  const externalPromptConsumed = useRef(false)
  useEffect(() => {
    if (externalPrompt && !isLoading && !externalPromptConsumed.current) {
      externalPromptConsumed.current = true
      sendMessage(externalPrompt, undefined, getContext()).then(() => {
        onExternalPromptConsumed?.()
      })
    }
    if (!externalPrompt) {
      externalPromptConsumed.current = false
    }
  }, [externalPrompt, isLoading, sendMessage, getContext, onExternalPromptConsumed])

  // Keyboard handler
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }, [handleSend])

  // Build context-aware quick actions
  const quickActions = useMemo(() => buildQuickActions({
    topic,
    pillarName,
    postTypeName,
    ctaType,
    existingHook,
    existingContent,
    frameworkName,
    frameworkStructure,
    qualityIssues,
    qualityOverall,
  }), [topic, pillarName, postTypeName, ctaType, existingHook, existingContent, frameworkName, frameworkStructure, qualityIssues, qualityOverall])

  // Permission check — user lacks AI generation permission
  if (!canUseAIGeneration) {
    return (
      <div className="bg-gray-50 rounded-xl p-4">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="h-4 w-4 text-gray-400" />
          <h4 className="text-sm font-medium text-gray-900">AI Chat</h4>
        </div>
        <p className="text-xs text-gray-500">
          Your role does not include AI generation permissions. Contact an admin to enable this feature.
        </p>
      </div>
    )
  }

  // Not configured state
  if (!configLoading && !isConfigured) {
    return (
      <div className="bg-gray-50 rounded-xl p-4">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="h-4 w-4 text-amber-500" />
          <h4 className="text-sm font-medium text-gray-900">AI Chat</h4>
        </div>
        <p className="text-xs text-gray-500">
          AI is not configured. Please set up your AI provider in Settings to use the chat.
        </p>
      </div>
    )
  }

  // ---- Shared chat body (used in both inline + expanded) ----
  const chatBody = (
    <>
      {/* KB Picker (collapsible) */}
      {showKBPicker && (
        <div className="px-3 py-2 border-b border-gray-200 bg-white">
          <KBItemPicker
            selectedItems={selectedKBItems}
            onSelectionChange={setSelectedKBItems}
            items={kbItems}
            loading={kbLoading}
            compact
          />
          <button
            type="button"
            onClick={() => setShowKBPicker(false)}
            className="mt-1 flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700"
          >
            <ChevronUp className="h-3 w-3" /> Hide
          </button>
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div className="mx-3 mt-2 flex items-start gap-2 bg-red-50 text-red-700 text-xs rounded-lg px-3 py-2">
          <AlertCircle className="h-3.5 w-3.5 mt-0.5 flex-shrink-0" />
          <span className="flex-1">{error}</span>
          <button type="button" onClick={clearError} className="text-red-500 hover:text-red-700">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Undo Banner */}
      {recentlyDeleted && (
        <div className="mx-3 mt-2 flex items-center gap-2 bg-amber-50 text-amber-800 text-xs rounded-lg px-3 py-2 border border-amber-200">
          <Undo2 className="h-3.5 w-3.5 flex-shrink-0" />
          <span className="flex-1">
            {recentlyDeleted.messages.length} message{recentlyDeleted.messages.length !== 1 ? 's' : ''} deleted
          </span>
          <button
            type="button"
            onClick={undoDelete}
            className="font-semibold text-amber-700 hover:text-amber-900 underline underline-offset-2"
          >
            Undo
          </button>
          <button type="button" onClick={dismissUndo} className="text-amber-500 hover:text-amber-700">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Messages */}
      <div ref={messagesContainerRef} className="flex-1 overflow-y-auto px-3 py-3">
        {messages.length === 0 && !isLoading && (
          <div className="text-center text-xs text-gray-400 mt-8">
            <Sparkles className="h-6 w-6 mx-auto mb-2 text-amber-300" />
            <p className="font-medium text-gray-500 mb-1">AI Writing Partner</p>
            <p>Tell me about the post you want to write, or use a quick action below.</p>
          </div>
        )}

        {messages
          .filter(m => m.role !== 'system')
          .map(msg => (
            <ChatBubble
              key={msg.id}
              role={msg.role as 'user' | 'assistant'}
              content={msg.content}
              metadata={msg.metadata}
              messageId={msg.id}
              appliedItems={appliedItems}
              markApplied={markApplied}
              resetOverwrittenItems={resetOverwrittenItems}
              onInsertHook={onInsertHook}
              onInsertContent={onInsertContent}
              onInsertFullPost={onInsertFullPost}
              onInsertHashtags={onInsertHashtags}
              onDelete={() => {
                if (expandedMessageId === msg.id) setExpandedMessageId(null)
                deleteMessage(msg.id)
              }}
              onExpand={msg.role === 'assistant' ? () => setExpandedMessageId(msg.id) : undefined}
              isExpanded={isExpanded}
            />
          ))}

        {isLoading && (
          <div className="flex justify-start mb-3">
            <div className="bg-gray-100 rounded-xl px-4 py-3">
              <Loader2 className="h-4 w-4 text-amber-500 animate-spin" />
            </div>
          </div>
        )}

      </div>

      {/* Quick Actions */}
      {quickActions.length > 0 && (
        <div className="px-3 pb-2">
          <div className="flex flex-wrap gap-1.5">
            {quickActions.map(action => (
              <button
                key={action.id}
                type="button"
                onClick={() => handleQuickAction(action.prompt, action.id)}
                disabled={isLoading || disabled}
                className={`flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                  action.variant === 'warning'
                    ? 'text-amber-700 bg-amber-50 border border-amber-200 hover:bg-amber-100'
                    : 'text-gray-600 bg-white border border-gray-200 hover:bg-amber-50 hover:border-amber-200 hover:text-amber-700'
                }`}
              >
                <action.icon className="h-3 w-3" />
                {action.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="px-3 pb-3">
        <div className="flex items-end gap-2 bg-white border border-gray-200 rounded-xl px-3 py-2 focus-within:border-amber-300 focus-within:ring-1 focus-within:ring-amber-200">
          <textarea
            ref={textareaRef}
            value={inputValue}
            onChange={e => {
              setInputValue(e.target.value)
              handleTextareaInput()
            }}
            onKeyDown={handleKeyDown}
            disabled={disabled || isLoading}
            placeholder="Ask me to write, refine, or suggest..."
            rows={1}
            className="flex-1 text-sm text-gray-900 placeholder-gray-400 bg-transparent border-none outline-none resize-none max-h-[120px]"
          />
          <button
            type="button"
            onClick={handleSend}
            disabled={!inputValue.trim() || isLoading || disabled}
            className="flex-shrink-0 p-1.5 rounded-lg bg-amber-500 text-white hover:bg-amber-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Clear Chat Confirmation Dialog */}
      {showClearConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setShowClearConfirm(false)}
          />
          <div className="relative bg-white rounded-lg shadow-xl max-w-sm w-full mx-4 p-5">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0">
                <AlertTriangle className="h-5 w-5 text-amber-500" />
              </div>
              <div className="flex-1">
                <h3 className="text-sm font-semibold text-gray-900 mb-1">Clear conversation?</h3>
                <p className="text-xs text-gray-600">
                  This will remove all {messages.length} message{messages.length !== 1 ? 's' : ''} from this chat.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="px-3 py-1.5 border border-gray-300 rounded-md text-xs font-medium text-gray-700 bg-white hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  clearChat()
                  setShowClearConfirm(false)
                }}
                className="px-3 py-1.5 rounded-md text-xs font-medium text-white bg-amber-500 hover:bg-amber-600"
              >
                Clear
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Expanded Single Message Modal */}
      {expandedMessageId && (() => {
        const msg = messages.find(m => m.id === expandedMessageId)
        if (!msg || msg.role !== 'assistant') return null

        const expectedFmt = actionIdToExpectedFormat(
          msg.metadata?.quickActionId as string | undefined
        )
        const ext = extractApplicableContent(msg.content, expectedFmt)

        return (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <div
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => setExpandedMessageId(null)}
            />
            <div
              className="relative bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col"
              onClick={e => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200 flex-shrink-0">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-amber-500" />
                  <h4 className="text-sm font-medium text-gray-900">AI Response</h4>
                </div>
                <button
                  type="button"
                  onClick={() => setExpandedMessageId(null)}
                  className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                  title="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Scrollable content */}
              <div className="flex-1 overflow-y-auto px-5 py-4">
                {ext.displayText && (
                  <div className="text-sm text-gray-800 whitespace-pre-wrap leading-relaxed">
                    {ext.displayText}
                  </div>
                )}

                {/* Drafts */}
                {ext.drafts.length > 0 && (
                  <div className="mt-4 space-y-3">
                    {ext.drafts.map((draft, i) => {
                      const draftLines = draft.split('\n')
                      const firstNonEmptyIdx = draftLines.findIndex(l => l.trim())
                      const hook = firstNonEmptyIdx >= 0 ? draftLines[firstNonEmptyIdx].trim() : ''
                      const body = firstNonEmptyIdx >= 0
                        ? draftLines.slice(firstNonEmptyIdx + 1).join('\n').trim()
                        : ''
                      return (
                        <div key={i} className="bg-gray-50 rounded-lg p-4 border border-amber-200">
                          <p className="text-xs text-amber-700 font-medium mb-2">
                            Draft {ext.drafts.length > 1 ? i + 1 : ''}
                          </p>
                          <p className="text-sm text-gray-800 whitespace-pre-wrap leading-relaxed">
                            {draft}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              onInsertFullPost(hook, body)
                              markApplied(`${msg.id}-draft-${i}`, body)
                              resetOverwrittenItems(msg.id, i)
                              setExpandedMessageId(null)
                            }}
                            disabled={appliedItems.has(`${msg.id}-draft-${i}`)}
                            className={`mt-3 text-sm font-medium ${
                              appliedItems.has(`${msg.id}-draft-${i}`)
                                ? 'text-green-600 cursor-default'
                                : 'text-amber-600 hover:text-amber-800'
                            }`}
                          >
                            {appliedItems.has(`${msg.id}-draft-${i}`) ? 'Applied \u2713' : 'Apply to editor'}
                          </button>
                        </div>
                      )
                    })}
                  </div>
                )}

                {/* Hooks */}
                {ext.hooks.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <p className="text-xs text-blue-700 font-medium">Hooks</p>
                    {ext.hooks.map((hook, i) => (
                      <div key={i} className="flex items-start gap-3 bg-gray-50 rounded-lg px-4 py-2.5 border border-blue-200">
                        <span className="text-sm text-gray-800 flex-1">{hook}</span>
                        <button
                          type="button"
                          onClick={() => {
                            onInsertHook(hook)
                            markApplied(`${msg.id}-hook-${i}`, hook)
                            setExpandedMessageId(null)
                          }}
                          disabled={appliedItems.has(`${msg.id}-hook-${i}`)}
                          className={`text-sm font-medium whitespace-nowrap ${
                            appliedItems.has(`${msg.id}-hook-${i}`)
                              ? 'text-green-600 cursor-default'
                              : 'text-blue-600 hover:text-blue-800'
                          }`}
                        >
                          {appliedItems.has(`${msg.id}-hook-${i}`) ? 'Applied \u2713' : 'Use'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* CTAs */}
                {ext.ctas.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <p className="text-xs text-green-700 font-medium">CTAs</p>
                    {ext.ctas.map((cta, i) => (
                      <div key={i} className="flex items-start gap-3 bg-gray-50 rounded-lg px-4 py-2.5 border border-green-200">
                        <span className="text-sm text-gray-800 flex-1">{cta}</span>
                        <button
                          type="button"
                          onClick={() => {
                            onInsertContent(cta)
                            markApplied(`${msg.id}-cta-${i}`, cta)
                            setExpandedMessageId(null)
                          }}
                          disabled={appliedItems.has(`${msg.id}-cta-${i}`)}
                          className={`text-sm font-medium whitespace-nowrap ${
                            appliedItems.has(`${msg.id}-cta-${i}`)
                              ? 'text-green-600 cursor-default'
                              : 'text-green-600 hover:text-green-800'
                          }`}
                        >
                          {appliedItems.has(`${msg.id}-cta-${i}`) ? 'Applied \u2713' : 'Use'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Hashtags */}
                {ext.hashtags.length > 0 && onInsertHashtags && (
                  <div className="mt-4">
                    <p className="text-xs text-purple-700 font-medium mb-2">Hashtags</p>
                    <div className="bg-gray-50 rounded-lg px-4 py-3 border border-purple-200">
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {ext.hashtags.map((tag, i) => (
                          <span key={i} className="text-sm text-purple-700 bg-purple-50 px-2 py-0.5 rounded">
                            {tag.startsWith('#') ? tag : `#${tag}`}
                          </span>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onInsertHashtags(ext.hashtags)
                          markApplied(`${msg.id}-hashtags`, ext.hashtags[0] || '')
                          setExpandedMessageId(null)
                        }}
                        disabled={appliedItems.has(`${msg.id}-hashtags`)}
                        className={`text-sm font-medium ${
                          appliedItems.has(`${msg.id}-hashtags`)
                            ? 'text-green-600 cursor-default'
                            : 'text-purple-600 hover:text-purple-800'
                        }`}
                      >
                        {appliedItems.has(`${msg.id}-hashtags`) ? 'Added \u2713' : 'Add all to post'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )
      })()}
    </>
  )

  // ---- Header (shared between inline + expanded) ----
  const chatHeader = (
    <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
      <div className="flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-amber-500" />
        <h4 className="text-sm font-medium text-gray-900">AI Chat</h4>
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setShowKBPicker(!showKBPicker)}
          className={`p-1.5 rounded-lg transition-colors ${
            showKBPicker || selectedKBItems.length > 0
              ? 'bg-amber-100 text-amber-700'
              : 'text-gray-400 hover:text-gray-600 hover:bg-gray-200'
          }`}
          title="Knowledge base context"
        >
          <BookOpen className="h-3.5 w-3.5" />
          {selectedKBItems.length > 0 && (
            <span className="ml-0.5 text-xs">{selectedKBItems.length}</span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded-lg transition-colors"
          title={isExpanded ? 'Minimize chat' : 'Expand chat'}
        >
          {isExpanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => messages.length > 0 && setShowClearConfirm(true)}
          className={`p-1.5 rounded-lg transition-colors ${
            messages.length > 0
              ? 'text-gray-400 hover:text-gray-600 hover:bg-gray-200'
              : 'text-gray-300 cursor-not-allowed'
          }`}
          title="Clear chat"
          disabled={messages.length === 0}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )

  // ---- Expanded modal overlay ----
  if (isExpanded) {
    return (
      <>
        {/* Inline placeholder while expanded */}
        <div className="bg-gray-50 rounded-xl p-4 sticky top-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-500" />
              <h4 className="text-sm font-medium text-gray-900">AI Chat</h4>
            </div>
            <button
              type="button"
              onClick={() => setIsExpanded(false)}
              className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-amber-700 bg-amber-100 rounded-lg hover:bg-amber-200 transition-colors"
            >
              <Minimize2 className="h-3 w-3" />
              Collapse
            </button>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Chat expanded — {messages.length} message{messages.length !== 1 ? 's' : ''}
          </p>
        </div>

        {/* Full-screen modal */}
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setIsExpanded(false)}
          />
          <div
            className="relative bg-white rounded-xl shadow-xl w-full max-w-3xl h-[85vh] flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            {chatHeader}
            {chatBody}
          </div>
        </div>
      </>
    )
  }

  // ---- Inline panel ----
  return (
    <div className="bg-gray-50 rounded-xl flex flex-col h-[calc(100vh-220px)] min-h-[500px] max-h-[800px] sticky top-4">
      {chatHeader}
      {chatBody}
    </div>
  )
}
