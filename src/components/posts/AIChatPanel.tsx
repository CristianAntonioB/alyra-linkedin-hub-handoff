/**
 * AI Chat Panel (Phase 28)
 *
 * Conversational AI writing partner that replaces the button-based
 * AIAssistantPanel. Users converse with AI to develop their posts
 * iteratively. Quick-action buttons inject pre-formed requests
 * into the chat. AI responses with [DRAFT], [HOOK], [CTA] markers
 * show "Apply to editor" buttons.
 */

import { useState, useRef, useEffect, useCallback } from 'react'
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
  X,
  Loader2,
} from 'lucide-react'
import { useAIChat } from '@/hooks/useAIChat'
import { extractApplicableContent } from '@/services/ai/chatService'
import { useAIConfig } from '@/hooks/useAI'
import { KBItemPicker } from './KBItemPicker'
import type { CTAType, PostFrameworkSection } from '@/lib/types'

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
  disabled?: boolean
  postId?: string
  existingSessionId?: string | null
  frameworkName?: string
  frameworkStructure?: PostFrameworkSection[]
}

// ============================================
// Quick Actions
// ============================================

const QUICK_ACTIONS = [
  { id: 'hooks', label: 'Suggest hooks', icon: Type, prompt: 'Please suggest 5 attention-grabbing hooks for my topic.' },
  { id: 'write', label: 'Write post', icon: FileText, prompt: 'Please write a full LinkedIn post draft for my topic.' },
  { id: 'refine', label: 'Refine', icon: RefreshCw, prompt: 'Please refine and improve my current post content.' },
  { id: 'ctas', label: 'Suggest CTAs', icon: MousePointerClick, prompt: 'Please suggest 3 compelling calls-to-action for my post.' },
  { id: 'angle', label: 'New angle', icon: Zap, prompt: 'Suggest a different angle or perspective for this topic.' },
]

// ============================================
// Chat Message Bubble
// ============================================

function ChatBubble({
  role,
  content,
  onInsertHook,
  onInsertContent,
  onInsertFullPost,
}: {
  role: 'user' | 'assistant'
  content: string
  onInsertHook: (hook: string) => void
  onInsertContent: (content: string) => void
  onInsertFullPost: (hook: string, body: string) => void
}) {
  const isAssistant = role === 'assistant'
  const extracted = isAssistant ? extractApplicableContent(content) : null

  // Remove markers from display text
  const displayContent = isAssistant
    ? content
        .replace(/\[DRAFT\]\s*[\s\S]*?\s*\[\/DRAFT\]/g, '')
        .replace(/^\[HOOK\]\s*.+$/gm, '')
        .replace(/^\[CTA\]\s*.+$/gm, '')
        .trim()
    : content

  return (
    <div className={`flex ${isAssistant ? 'justify-start' : 'justify-end'} mb-3`}>
      <div
        className={`max-w-[90%] rounded-xl px-3.5 py-2.5 text-sm whitespace-pre-wrap ${
          isAssistant
            ? 'bg-gray-100 text-gray-900'
            : 'bg-amber-500 text-white'
        }`}
      >
        {displayContent && <div>{displayContent}</div>}

        {/* Extracted drafts */}
        {extracted && extracted.drafts.length > 0 && (
          <div className="mt-2 space-y-2">
            {extracted.drafts.map((draft, i) => {
              const lines = draft.split('\n').filter(l => l.trim())
              const hook = lines[0] || ''
              const body = lines.slice(1).join('\n').trim()
              return (
                <div key={i} className="bg-white rounded-lg p-2.5 border border-amber-200">
                  <p className="text-xs text-amber-700 font-medium mb-1">Draft {extracted.drafts.length > 1 ? i + 1 : ''}</p>
                  <p className="text-gray-800 text-xs line-clamp-4">{draft.substring(0, 200)}...</p>
                  <button
                    type="button"
                    onClick={() => onInsertFullPost(hook, body)}
                    className="mt-1.5 text-xs font-medium text-amber-600 hover:text-amber-800"
                  >
                    Apply to editor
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
                  onClick={() => onInsertHook(hook)}
                  className="text-xs font-medium text-blue-600 hover:text-blue-800 whitespace-nowrap"
                >
                  Use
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
                  onClick={() => onInsertContent(cta)}
                  className="text-xs font-medium text-green-600 hover:text-green-800 whitespace-nowrap"
                >
                  Use
                </button>
              </div>
            ))}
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
  disabled = false,
  postId,
  existingSessionId,
  frameworkName,
  frameworkStructure,
}: AIChatPanelProps) {
  const { isConfigured, loading: configLoading } = useAIConfig()
  const {
    messages,
    isLoading,
    error,
    selectedKBItems,
    setSelectedKBItems,
    sendMessage,
    clearChat,
    clearError,
  } = useAIChat(postId, existingSessionId)

  const [inputValue, setInputValue] = useState('')
  const [showKBPicker, setShowKBPicker] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading])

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

  // Quick action handler
  const handleQuickAction = useCallback(async (prompt: string) => {
    if (isLoading || disabled) return
    await sendMessage(prompt, undefined, getContext())
  }, [isLoading, disabled, sendMessage, getContext])

  // Keyboard handler
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }, [handleSend])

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

  return (
    <div className="bg-gray-50 rounded-xl flex flex-col h-[600px]">
      {/* Header */}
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
            onClick={clearChat}
            className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded-lg transition-colors"
            title="Clear chat"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* KB Picker (collapsible) */}
      {showKBPicker && (
        <div className="px-3 py-2 border-b border-gray-200 bg-white">
          <KBItemPicker
            selectedItems={selectedKBItems}
            onSelectionChange={setSelectedKBItems}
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

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-3 py-3">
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
              onInsertHook={onInsertHook}
              onInsertContent={onInsertContent}
              onInsertFullPost={onInsertFullPost}
            />
          ))}

        {isLoading && (
          <div className="flex justify-start mb-3">
            <div className="bg-gray-100 rounded-xl px-4 py-3">
              <Loader2 className="h-4 w-4 text-amber-500 animate-spin" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick Actions */}
      <div className="px-3 pb-2">
        <div className="flex flex-wrap gap-1.5">
          {QUICK_ACTIONS.map(action => (
            <button
              key={action.id}
              type="button"
              onClick={() => handleQuickAction(action.prompt)}
              disabled={isLoading || disabled}
              className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-amber-50 hover:border-amber-200 hover:text-amber-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <action.icon className="h-3 w-3" />
              {action.label}
            </button>
          ))}
        </div>
      </div>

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
    </div>
  )
}
