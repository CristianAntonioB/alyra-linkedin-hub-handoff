/**
 * AI Assistant Hook (Phase 27)
 *
 * Custom hook managing all AI generation state for the post creation form.
 * Provides methods for generating hooks, content, CTAs, refining content,
 * and extracting URL context — all with knowledge base integration.
 */

import { useState, useCallback } from 'react'
import { useAuth } from './useAuth'
import { useAIConfig } from './useAI'
import {
  generateHooks,
  generateCTAs,
  generateContentWithContext,
  extractURLContext,
  checkAIQuota,
} from '@/services/ai'
import type { KnowledgeBaseItem } from '@/lib/types'

// ============================================
// Types
// ============================================

export type AIAssistantAction =
  | 'idle'
  | 'generating_hooks'
  | 'generating_content'
  | 'generating_ctas'
  | 'extracting_url'
  | 'refining'

export interface AIAssistantState {
  action: AIAssistantAction
  hookResults: string[]
  ctaResults: string[]
  contentResult: string | null
  urlContext: string | null
  urlContextLoading: boolean
  selectedKBItems: KnowledgeBaseItem[]
  error: string | null
}

export interface AIAssistantContext {
  topic: string
  pillarName: string
  postTypeName: string
  ctaType: string
  draftLink: string
  existingHook: string
  existingContent: string
}

// ============================================
// Initial State
// ============================================

const initialState: AIAssistantState = {
  action: 'idle',
  hookResults: [],
  ctaResults: [],
  contentResult: null,
  urlContext: null,
  urlContextLoading: false,
  selectedKBItems: [],
  error: null,
}

// ============================================
// Helper
// ============================================

function buildKBContext(items: KnowledgeBaseItem[]): string | undefined {
  if (items.length === 0) return undefined
  const combined = items
    .map((item) => item.content_text || '')
    .filter(Boolean)
    .join('\n\n---\n\n')
  if (!combined) return undefined
  return combined.substring(0, 4000)
}

// ============================================
// Hook
// ============================================

export function useAIAssistant() {
  const { profile, canUseAIGeneration } = useAuth()
  const { isConfigured, loading: configLoading } = useAIConfig()

  const [state, setState] = useState<AIAssistantState>(initialState)

  const canUseAI = isConfigured && canUseAIGeneration && !!profile?.id

  // ------------------------------------------
  // Generate hook options
  // ------------------------------------------
  const generateHookOptions = useCallback(
    async (ctx: AIAssistantContext) => {
      if (!canUseAI || !profile?.id) return

      setState((prev) => ({ ...prev, action: 'generating_hooks', error: null }))

      try {
        const quota = await checkAIQuota(profile.id)
        if (!quota.withinQuota) {
          setState((prev) => ({
            ...prev,
            action: 'idle',
            error: 'Monthly AI generation quota exceeded.',
          }))
          return
        }

        const kbContext = buildKBContext(state.selectedKBItems)
        const result = await generateHooks(
          profile.id,
          ctx.topic,
          ctx.pillarName,
          5,
          kbContext
        )

        setState((prev) => ({
          ...prev,
          action: 'idle',
          hookResults: result?.items ?? [],
        }))
      } catch (err) {
        setState((prev) => ({
          ...prev,
          action: 'idle',
          error: err instanceof Error ? err.message : 'Failed to generate hooks',
        }))
      }
    },
    [canUseAI, profile?.id, state.selectedKBItems]
  )

  // ------------------------------------------
  // Generate post content
  // ------------------------------------------
  const generatePostContent = useCallback(
    async (ctx: AIAssistantContext) => {
      if (!canUseAI || !profile?.id) return

      setState((prev) => ({ ...prev, action: 'generating_content', error: null }))

      try {
        const quota = await checkAIQuota(profile.id)
        if (!quota.withinQuota) {
          setState((prev) => ({
            ...prev,
            action: 'idle',
            error: 'Monthly AI generation quota exceeded.',
          }))
          return
        }

        const kbContext = buildKBContext(state.selectedKBItems)
        const result = await generateContentWithContext(profile.id, {
          topic: ctx.topic,
          pillar: ctx.pillarName,
          postType: ctx.postTypeName,
          kbContext,
        })

        setState((prev) => ({
          ...prev,
          action: 'idle',
          contentResult: result?.content ?? null,
        }))
      } catch (err) {
        setState((prev) => ({
          ...prev,
          action: 'idle',
          error: err instanceof Error ? err.message : 'Failed to generate content',
        }))
      }
    },
    [canUseAI, profile?.id, state.selectedKBItems]
  )

  // ------------------------------------------
  // Generate CTA options
  // ------------------------------------------
  const generateCTAOptions = useCallback(
    async (ctx: AIAssistantContext) => {
      if (!canUseAI || !profile?.id) return

      setState((prev) => ({ ...prev, action: 'generating_ctas', error: null }))

      try {
        const quota = await checkAIQuota(profile.id)
        if (!quota.withinQuota) {
          setState((prev) => ({
            ...prev,
            action: 'idle',
            error: 'Monthly AI generation quota exceeded.',
          }))
          return
        }

        const kbContext = buildKBContext(state.selectedKBItems)
        const result = await generateCTAs(
          profile.id,
          ctx.topic,
          ctx.ctaType,
          3,
          kbContext
        )

        setState((prev) => ({
          ...prev,
          action: 'idle',
          ctaResults: result?.items ?? [],
        }))
      } catch (err) {
        setState((prev) => ({
          ...prev,
          action: 'idle',
          error: err instanceof Error ? err.message : 'Failed to generate CTAs',
        }))
      }
    },
    [canUseAI, profile?.id, state.selectedKBItems]
  )

  // ------------------------------------------
  // Refine existing content
  // ------------------------------------------
  const refineContent = useCallback(
    async (ctx: AIAssistantContext) => {
      if (!canUseAI || !profile?.id) return
      if (!ctx.existingContent) {
        setState((prev) => ({
          ...prev,
          error: 'No existing content to refine.',
        }))
        return
      }

      setState((prev) => ({ ...prev, action: 'refining', error: null }))

      try {
        const quota = await checkAIQuota(profile.id)
        if (!quota.withinQuota) {
          setState((prev) => ({
            ...prev,
            action: 'idle',
            error: 'Monthly AI generation quota exceeded.',
          }))
          return
        }

        const kbContext = buildKBContext(state.selectedKBItems)
        const result = await generateContentWithContext(profile.id, {
          topic: ctx.topic,
          pillar: ctx.pillarName,
          postType: ctx.postTypeName,
          kbContext,
          existingContent: ctx.existingContent,
        })

        setState((prev) => ({
          ...prev,
          action: 'idle',
          contentResult: result?.content ?? null,
        }))
      } catch (err) {
        setState((prev) => ({
          ...prev,
          action: 'idle',
          error: err instanceof Error ? err.message : 'Failed to refine content',
        }))
      }
    },
    [canUseAI, profile?.id, state.selectedKBItems]
  )

  // ------------------------------------------
  // Extract draft link context
  // ------------------------------------------
  const extractDraftLinkContext = useCallback(
    async (url: string) => {
      if (!canUseAI || !profile?.id) return

      setState((prev) => ({
        ...prev,
        action: 'extracting_url',
        urlContextLoading: true,
        error: null,
      }))

      try {
        const quota = await checkAIQuota(profile.id)
        if (!quota.withinQuota) {
          setState((prev) => ({
            ...prev,
            action: 'idle',
            urlContextLoading: false,
            error: 'Monthly AI generation quota exceeded.',
          }))
          return
        }

        const result = await extractURLContext(profile.id, url)

        setState((prev) => ({
          ...prev,
          action: 'idle',
          urlContext: result?.content ?? null,
          urlContextLoading: false,
        }))
      } catch (err) {
        setState((prev) => ({
          ...prev,
          action: 'idle',
          urlContextLoading: false,
          error: err instanceof Error ? err.message : 'Failed to extract URL context',
        }))
      }
    },
    [canUseAI, profile?.id]
  )

  // ------------------------------------------
  // Knowledge base item selection
  // ------------------------------------------
  const setSelectedKBItems = useCallback((items: KnowledgeBaseItem[]) => {
    setState((prev) => ({ ...prev, selectedKBItems: items }))
  }, [])

  // ------------------------------------------
  // Reset / clear
  // ------------------------------------------
  const clearResults = useCallback(() => {
    setState(initialState)
  }, [])

  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }))
  }, [])

  return {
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
  }
}
