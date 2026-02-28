// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Remix Generation Hook
 *
 * Manages the full remix flow: URL extraction → mode selection → content generation.
 * Loads voice profile automatically and supports KB context injection.
 */

import { useState, useCallback, useEffect } from 'react'
import { useAuth } from './useAuth'
import { useAIConfig } from './useAI'
import { extractURLContext } from '@/services/ai/aiService'
import { generateRemixContent, type RemixMode } from '@/services/ai/remixService'
import { getVoiceProfile, formatVoiceForPrompt } from '@/services/ai/voiceService'
import { checkAIQuota } from '@/services/ai'
import type { VoiceProfileData } from '@/lib/types'

export interface RemixResult {
  hook: string
  body: string
}

export interface UseRemixGenerationReturn {
  urlContext: string | null
  urlLoading: boolean
  remixLoading: boolean
  error: string | null
  hasVoiceProfile: boolean
  isConfigured: boolean
  configLoading: boolean
  extractUrl: (url: string) => Promise<void>
  generateRemix: (mode: RemixMode, opts?: { topic?: string; kbContext?: string }) => Promise<RemixResult | null>
  clearError: () => void
  clearUrlContext: () => void
}

export function useRemixGeneration(): UseRemixGenerationReturn {
  const { profile } = useAuth()
  const { isConfigured, loading: configLoading } = useAIConfig()

  const [urlContext, setUrlContext] = useState<string | null>(null)
  const [urlLoading, setUrlLoading] = useState(false)
  const [remixLoading, setRemixLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [voiceProfile, setVoiceProfile] = useState<VoiceProfileData | null>(null)

  // Load voice profile on mount
  useEffect(() => {
    if (profile?.id) {
      getVoiceProfile(profile.id).then(vp => {
        if (vp) setVoiceProfile(vp.voice_data)
      })
    }
  }, [profile?.id])

  const clearError = useCallback(() => setError(null), [])
  const clearUrlContext = useCallback(() => setUrlContext(null), [])

  const extractUrl = useCallback(async (url: string) => {
    if (!profile?.id) {
      setError('Not authenticated')
      return
    }
    if (!isConfigured) {
      setError('AI is not configured. Please set up your AI provider in Settings.')
      return
    }

    setUrlLoading(true)
    setError(null)

    try {
      const result = await extractURLContext(url)
      if (result) {
        setUrlContext(result.content)
      } else {
        setError('AI is not configured. Please set up your AI provider in Settings.')
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch URL content'
      setError(
        message.includes('URL extraction failed')
          ? 'Could not fetch content from this URL. If it requires login, try pasting the post text into the topic field.'
          : message
      )
    } finally {
      setUrlLoading(false)
    }
  }, [profile?.id, isConfigured])

  const generateRemix = useCallback(async (
    mode: RemixMode,
    opts?: { topic?: string; kbContext?: string }
  ): Promise<RemixResult | null> => {
    if (!profile?.id || !urlContext) return null

    setRemixLoading(true)
    setError(null)

    try {
      const quota = await checkAIQuota(profile.id)
      if (!quota.withinQuota) {
        setError('Monthly AI generation quota exceeded.')
        return null
      }

      const voiceContext = voiceProfile
        ? formatVoiceForPrompt(voiceProfile)
        : undefined

      const result = await generateRemixContent({
        urlContext,
        remixMode: mode,
        topic: opts?.topic,
        voiceContext,
        kbContext: opts?.kbContext,
      })

      // Split into hook (first line) and body (rest)
      const lines = result.content.split('\n')
      const hook = lines[0]?.trim() || ''
      const body = lines.slice(1).join('\n').trim()

      return { hook, body }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Remix generation failed'
      setError(message)
      return null
    } finally {
      setRemixLoading(false)
    }
  }, [profile?.id, urlContext, voiceProfile])

  return {
    urlContext,
    urlLoading,
    remixLoading,
    error,
    hasVoiceProfile: !!voiceProfile,
    isConfigured,
    configLoading,
    extractUrl,
    generateRemix,
    clearError,
    clearUrlContext,
  }
}
