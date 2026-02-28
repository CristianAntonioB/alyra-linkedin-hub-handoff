// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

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

export interface RecentlyDeleted {
  messages: AIChatMessage[]
  /** Present only for "clear all" — lets us restore the old session */
  sessionId?: string
  /** Indexes where individual messages were spliced from (for positional restore) */
  indexes?: number[]
}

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
  recentlyDeleted: RecentlyDeleted | null
  undoDelete: () => void
  dismissUndo: () => void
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
  const [recentlyDeleted, setRecentlyDeleted] = useState<RecentlyDeleted | null>(null)
  const undoTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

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

      // Set loading immediately to prevent rapid-fire clicks from queuing
      setIsLoading(true)
      setError(null)

      // Check quota first
      try {
        const quota = await checkAIQuota(profile.id)
        if (!quota.withinQuota) {
          setError('Monthly AI generation quota exceeded.')
          setIsLoading(false)
          return
        }
      } catch {
        setError('Failed to check AI quota.')
        setIsLoading(false)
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
  // Undo helpers
  // ------------------------------------------

  /** Commit any pending undo (fire DB deletes for individual message delete) */
  const commitPendingUndo = useCallback(() => {
    if (undoTimeoutRef.current) {
      clearTimeout(undoTimeoutRef.current)
      undoTimeoutRef.current = null
    }
    setRecentlyDeleted(prev => {
      if (prev && !prev.sessionId) {
        // Individual delete — now actually remove from DB
        prev.messages.forEach(m => deleteChatMessage(m.id))
      }
      return null
    })
  }, [])

  const dismissUndo = useCallback(() => {
    commitPendingUndo()
  }, [commitPendingUndo])

  const undoDelete = useCallback(() => {
    if (undoTimeoutRef.current) {
      clearTimeout(undoTimeoutRef.current)
      undoTimeoutRef.current = null
    }
    setRecentlyDeleted(prev => {
      if (!prev) return null

      if (prev.sessionId) {
        // "Clear all" undo — restore messages + old session ID
        setMessages(prev.messages)
        sessionIdRef.current = prev.sessionId
      } else if (prev.indexes) {
        // Individual delete undo — splice back at original positions
        setMessages(current => {
          const restored = [...current]
          prev.indexes!.forEach((idx, i) => {
            restored.splice(idx + i, 0, prev.messages[i])
          })
          return restored
        })
      }
      return null
    })
  }, [])

  // Clean up timeout on unmount
  useEffect(() => {
    return () => {
      if (undoTimeoutRef.current) clearTimeout(undoTimeoutRef.current)
    }
  }, [])

  // ------------------------------------------
  // Delete individual message(s)
  // ------------------------------------------
  const deleteMessage = useCallback((messageId: string) => {
    // Commit any previous pending undo first
    commitPendingUndo()

    setMessages(prev => {
      const idx = prev.findIndex(m => m.id === messageId)
      if (idx === -1) return prev

      const msg = prev[idx]
      const removedMessages: AIChatMessage[] = [msg]
      const removedIndexes: number[] = [idx]

      // If deleting a user message, also remove the next assistant response
      if (msg.role === 'user' && idx + 1 < prev.length && prev[idx + 1].role === 'assistant') {
        removedMessages.push(prev[idx + 1])
        removedIndexes.push(idx + 1)
      }

      // Store for undo — defer DB delete until timeout expires
      const timeoutId = setTimeout(() => {
        removedMessages.forEach(m => deleteChatMessage(m.id))
        setRecentlyDeleted(null)
        undoTimeoutRef.current = null
      }, 10_000)
      undoTimeoutRef.current = timeoutId

      setRecentlyDeleted({ messages: removedMessages, indexes: removedIndexes })

      return prev.filter(m => !removedMessages.some(rm => rm.id === m.id))
    })
  }, [commitPendingUndo])

  // ------------------------------------------
  // Clear / Reset
  // ------------------------------------------
  const clearChat = useCallback(() => {
    // Commit any previous pending undo first
    commitPendingUndo()

    const currentMessages = messagesRef.current
    if (currentMessages.length === 0) return

    const oldSessionId = sessionIdRef.current

    setMessages([])
    sessionIdRef.current = crypto.randomUUID()

    // Store for undo (no DB delete needed — records stay but session ID changed)
    const timeoutId = setTimeout(() => {
      setRecentlyDeleted(null)
      undoTimeoutRef.current = null
    }, 10_000)
    undoTimeoutRef.current = timeoutId

    setRecentlyDeleted({ messages: currentMessages, sessionId: oldSessionId })
  }, [commitPendingUndo])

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
    recentlyDeleted,
    undoDelete,
    dismissUndo,
  }
}

// Re-export for convenience
export { linkChatSessionToPost, buildSystemContext, extractApplicableContent } from '@/services/ai/chatService'
