/**
 * AI Chat Hook (Phase 28)
 *
 * Manages the conversational AI writing session state.
 * Handles session creation/loading, message state, sending messages
 * to the edge function, and quota checking.
 */

import { useState, useCallback, useEffect, useRef } from 'react'
import { useAuth } from './useAuth'
import { useAIConfig } from './useAI'
import {
  sendChatMessage as sendChatMessageService,
  loadChatHistory,
  saveChatMessage,
  deleteChatMessage,
  type ChatContext,
} from '@/services/ai/chatService'
import { getVoiceProfile } from '@/services/ai/voiceService'
import { checkAIQuota } from '@/services/ai'
import type { AIChatMessage, KnowledgeBaseItem, PostFrameworkSection, VoiceProfileData } from '@/lib/types'

// ============================================
// Types
// ============================================

export interface UseAIChatReturn {
  messages: AIChatMessage[]
  isLoading: boolean
  error: string | null
  sessionId: string
  selectedKBItems: KnowledgeBaseItem[]
  setSelectedKBItems: (items: KnowledgeBaseItem[]) => void
  sendMessage: (content: string, quickAction?: string, context?: {
    topic?: string
    pillarName?: string
    postTypeName?: string
    ctaType?: string
    frameworkName?: string
    frameworkStructure?: PostFrameworkSection[]
    existingHook?: string
    existingContent?: string
  }) => Promise<void>
  deleteMessage: (messageId: string) => void
  clearChat: () => void
  clearError: () => void
}

// ============================================
// Hook
// ============================================

export function useAIChat(postId?: string, existingSessionId?: string | null): UseAIChatReturn {
  const { profile } = useAuth()
  const { isConfigured } = useAIConfig()

  const [messages, setMessages] = useState<AIChatMessage[]>([])
  const messagesRef = useRef<AIChatMessage[]>([])
  messagesRef.current = messages
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedKBItems, setSelectedKBItems] = useState<KnowledgeBaseItem[]>([])
  const [voiceProfile, setVoiceProfile] = useState<VoiceProfileData | null>(null)

  // Generate a stable session ID — either from existing post or new
  const sessionIdRef = useRef<string>(
    existingSessionId || crypto.randomUUID()
  )
  const sessionId = sessionIdRef.current

  // Load existing chat history if we have a session ID from a post
  useEffect(() => {
    if (existingSessionId) {
      sessionIdRef.current = existingSessionId
      loadChatHistory(existingSessionId).then(history => {
        if (history.length > 0) setMessages(history)
      })
    }
  }, [existingSessionId])

  // Load voice profile on mount
  useEffect(() => {
    if (profile?.id) {
      getVoiceProfile(profile.id).then(vp => {
        if (vp) setVoiceProfile(vp.voice_data)
      })
    }
  }, [profile?.id])

  // ------------------------------------------
  // Send a message
  // ------------------------------------------
  const sendMessage = useCallback(
    async (
      content: string,
      quickAction?: string,
      context?: {
        topic?: string
        pillarName?: string
        postTypeName?: string
        ctaType?: string
        frameworkName?: string
        frameworkStructure?: PostFrameworkSection[]
        existingHook?: string
        existingContent?: string
      }
    ) => {
      if (!profile?.id || !isConfigured) {
        setError('AI is not configured. Please set up your AI provider in Settings.')
        return
      }

      // Check quota first
      try {
        const quota = await checkAIQuota(profile.id)
        if (!quota.withinQuota) {
          setError('Monthly AI generation quota exceeded.')
          return
        }
      } catch {
        setError('Failed to check AI quota.')
        return
      }

      // Save user message to DB
      const userMsg = await saveChatMessage(
        profile.id,
        sessionId,
        postId || null,
        'user',
        content,
        quickAction ? { quickActionId: quickAction } : undefined
      )

      if (userMsg) {
        setMessages(prev => [...prev, userMsg])
      }

      setIsLoading(true)
      setError(null)

      try {
        // Build the full messages array for the API
        const allMessages = [
          ...messagesRef.current.map(m => ({ role: m.role, content: m.content })),
          { role: 'user' as const, content },
        ]

        // Build context from whatever the caller provides
        const chatContext: ChatContext = {
          topic: context?.topic || '',
          pillarName: context?.pillarName || '',
          postTypeName: context?.postTypeName || '',
          ctaType: context?.ctaType || '',
          frameworkName: context?.frameworkName,
          frameworkStructure: context?.frameworkStructure,
          kbItems: selectedKBItems.length > 0 ? selectedKBItems : undefined,
          voiceProfile,
          existingHook: context?.existingHook,
          existingContent: context?.existingContent,
        }

        const result = await sendChatMessageService(
          profile.id,
          sessionId,
          postId || null,
          allMessages,
          chatContext
        )

        // Save assistant message to DB (carry quickActionId so ChatBubble knows expected format)
        const assistantMsg = await saveChatMessage(
          profile.id,
          sessionId,
          postId || null,
          'assistant',
          result.content,
          quickAction ? { quickActionId: quickAction } : undefined
        )

        if (assistantMsg) {
          setMessages(prev => [...prev, assistantMsg])
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to get AI response')
      } finally {
        setIsLoading(false)
      }
    },
    [profile?.id, isConfigured, sessionId, postId, selectedKBItems, voiceProfile]
  )

  // ------------------------------------------
  // Delete individual message(s)
  // ------------------------------------------
  const deleteMessage = useCallback((messageId: string) => {
    setMessages(prev => {
      const idx = prev.findIndex(m => m.id === messageId)
      if (idx === -1) return prev

      const msg = prev[idx]
      const idsToRemove = [msg.id]

      // If deleting a user message, also remove the next assistant response
      if (msg.role === 'user' && idx + 1 < prev.length && prev[idx + 1].role === 'assistant') {
        idsToRemove.push(prev[idx + 1].id)
      }

      // Fire-and-forget DB deletes
      idsToRemove.forEach(id => deleteChatMessage(id))

      return prev.filter(m => !idsToRemove.includes(m.id))
    })
  }, [])

  // ------------------------------------------
  // Clear / Reset
  // ------------------------------------------
  const clearChat = useCallback(() => {
    setMessages([])
    sessionIdRef.current = crypto.randomUUID()
  }, [])

  const clearError = useCallback(() => {
    setError(null)
  }, [])

  return {
    messages,
    isLoading,
    error,
    sessionId,
    selectedKBItems,
    setSelectedKBItems,
    sendMessage,
    deleteMessage,
    clearChat,
    clearError,
  }
}

// Re-export for convenience
export { linkChatSessionToPost, buildSystemContext, extractApplicableContent } from '@/services/ai/chatService'
