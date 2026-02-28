// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Voice Profile Hook (Phase 28)
 *
 * Manages the user's writing voice profile — loading, retraining,
 * and exposing the profile data for UI display.
 */

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from './useAuth'
import {
  getVoiceProfile,
  analyzeVoice,
  saveVoiceProfile,
  getEligiblePostCount,
  MIN_POSTS_FOR_ANALYSIS,
} from '@/services/ai/voiceService'
import type { VoiceProfileData } from '@/lib/types'

export function useVoiceProfile() {
  const { profile } = useAuth()

  const [voiceData, setVoiceData] = useState<VoiceProfileData | null>(null)
  const [postsAnalyzed, setPostsAnalyzed] = useState(0)
  const [lastTrainedAt, setLastTrainedAt] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isTraining, setIsTraining] = useState(false)
  const [eligiblePostCount, setEligiblePostCount] = useState<number | null>(null)

  // Load on mount
  useEffect(() => {
    const pid = profile?.id
    if (!pid) {
      setLoading(false)
      return
    }

    async function load(profileId: string) {
      setLoading(true)
      try {
        const [vp, count] = await Promise.all([
          getVoiceProfile(profileId),
          getEligiblePostCount(profileId),
        ])
        if (vp) {
          setVoiceData(vp.voice_data)
          setPostsAnalyzed(vp.posts_analyzed)
          setLastTrainedAt(vp.last_trained_at)
        }
        setEligiblePostCount(count)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load voice profile')
      } finally {
        setLoading(false)
      }
    }

    load(pid)
  }, [profile?.id])

  // Retrain
  const retrain = useCallback(async () => {
    if (!profile?.id) return

    setIsTraining(true)
    setError(null)

    try {
      const newVoiceData = await analyzeVoice(profile.id)
      const count = await getEligiblePostCount(profile.id)

      await saveVoiceProfile(profile.id, newVoiceData, count)

      setVoiceData(newVoiceData)
      setPostsAnalyzed(count)
      setLastTrainedAt(new Date().toISOString())
      setEligiblePostCount(count)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to train voice profile')
    } finally {
      setIsTraining(false)
    }
  }, [profile?.id])

  return {
    voiceData,
    postsAnalyzed,
    lastTrainedAt,
    loading,
    error,
    isTraining,
    retrain,
    eligiblePostCount,
    MIN_POSTS_FOR_ANALYSIS,
  }
}
