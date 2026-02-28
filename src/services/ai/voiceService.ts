// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Voice Profile Service (Phase 28)
 *
 * Analyzes a user's past LinkedIn posts to extract their writing voice profile.
 * The profile is stored in the voice_profiles table and injected into AI prompts
 * so generated content matches the user's authentic style.
 */

import { supabase } from '@/lib/supabase'
import { withRetry } from '@/lib/retry'
import { invokeEdgeFunctionWithAuth } from '@/lib/freshToken'
import type { VoiceProfile, VoiceProfileData } from '@/lib/types'

export const MIN_POSTS_FOR_ANALYSIS = 5

// ============================================
// Fetch Voice Profile
// ============================================

export async function getVoiceProfile(profileId: string): Promise<VoiceProfile | null> {
  const { data, error } = await supabase
    .from('voice_profiles')
    .select('*')
    .eq('profile_id', profileId)
    .maybeSingle()

  if (error || !data) return null
  return data as VoiceProfile
}

// ============================================
// Count Eligible Posts for Voice Analysis
// ============================================

export async function getEligiblePostCount(profileId: string): Promise<number> {
  const { data: posts, error } = await supabase
    .from('posts')
    .select('content_body')
    .eq('owner_id', profileId)
    .not('content_body', 'is', null)
    .in('status', ['Posted', 'Approved', 'Scheduled', 'Review', 'Drafting'])
    .order('created_at', { ascending: false })
    .limit(30)

  if (error) return 0

  return (posts || []).filter(
    (p: { content_body: string | null }) => p.content_body && p.content_body.trim().length > 20
  ).length
}

// ============================================
// Analyze Voice from Past Posts
// ============================================

export async function analyzeVoice(profileId: string): Promise<VoiceProfileData> {
  // Fetch the user's most recent posts that have content_body
  const { data: posts, error } = await supabase
    .from('posts')
    .select('hook, content_body')
    .eq('owner_id', profileId)
    .not('content_body', 'is', null)
    .in('status', ['Posted', 'Approved', 'Scheduled', 'Review', 'Drafting'])
    .order('created_at', { ascending: false })
    .limit(30)

  if (error) {
    throw new Error(`Failed to fetch posts for voice analysis: ${error.message}`)
  }

  const postsWithContent = (posts || []).filter(
    (p: { hook: string | null; content_body: string | null }) => p.content_body && p.content_body.trim().length > 20
  )

  if (postsWithContent.length < MIN_POSTS_FOR_ANALYSIS) {
    throw new Error(`Not enough posts for voice analysis. You need at least ${MIN_POSTS_FOR_ANALYSIS} posts with content. Currently: ${postsWithContent.length}.`)
  }

  // Call the edge function to analyze voice
  const result = await withRetry(async () => {
    const { data, error: fnError } = await invokeEdgeFunctionWithAuth('ai-generate', {
      body: {
        action: 'analyze_voice',
        posts: postsWithContent.map((p: { hook: string | null; content_body: string | null }) => ({
          hook: p.hook || '',
          content_body: p.content_body || '',
        })),
      },
    })

    if (fnError) {
      const { extractEdgeFunctionError } = await import('@/services/edgeFunctionErrors')
      const msg = await extractEdgeFunctionError(fnError, 'Voice analysis failed')
      throw new Error(msg)
    }
    if (!data?.success) {
      throw new Error(data?.error || 'Voice analysis returned an unexpected response')
    }
    return data
  }, { maxRetries: 2, backoff: 1000 })

  // Parse the JSON response
  let voiceData: VoiceProfileData
  try {
    const content = result.content as string
    // Remove any markdown code fences if present
    const cleaned = content.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim()
    voiceData = JSON.parse(cleaned)
  } catch {
    throw new Error('Failed to parse voice analysis response. Please try again.')
  }

  return voiceData
}

// ============================================
// Save Voice Profile
// ============================================

export async function saveVoiceProfile(
  profileId: string,
  voiceData: VoiceProfileData,
  postsAnalyzed: number
): Promise<void> {
  const existing = await getVoiceProfile(profileId)

  if (existing) {
    const { error } = await supabase
      .from('voice_profiles')
      .update({
        voice_data: voiceData,
        posts_analyzed: postsAnalyzed,
        last_trained_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('profile_id', profileId)

    if (error) throw new Error(`Failed to update voice profile: ${error.message}`)
  } else {
    const { error } = await supabase
      .from('voice_profiles')
      .insert({
        profile_id: profileId,
        voice_data: voiceData,
        posts_analyzed: postsAnalyzed,
        last_trained_at: new Date().toISOString(),
      })

    if (error) throw new Error(`Failed to save voice profile: ${error.message}`)
  }
}

// ============================================
// Format Voice for Prompt Injection
// ============================================

export function formatVoiceForPrompt(profile: VoiceProfileData): string {
  return `Write in the user's authentic voice:
${profile.summary}
Tone: ${profile.tone.join(', ')}
Hook style: ${profile.hook_style}
CTA style: ${profile.cta_style}`
}
