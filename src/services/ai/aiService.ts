// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * AI Content Generation Service (Phase 5 + Phase 8)
 *
 * Infrastructure for AI-powered content generation.
 * This service layer checks for API key configuration before making calls.
 * Phase 8: Now calls the ai-generate Edge Function for actual AI generation.
 */

import { supabase } from '@/lib/supabase'
import { withRetry } from '@/lib/retry'
import { invokeEdgeFunctionWithAuth } from '@/lib/freshToken'
import type { AIGenerationConfigPublic, AIProvider } from '@/lib/types'

export interface AIConfigStatus {
  isConfigured: boolean
  provider: AIProvider
  modelPreference: string
}

export interface AIUsageMetrics {
  inputTokens: number
  outputTokens: number
  estimatedCostCents: number
}

export interface GenerateContentResult {
  content: string
  usage: AIUsageMetrics
}

export interface GenerateArrayResult {
  items: string[]
  usage: AIUsageMetrics
}

/**
 * Check if AI generation is configured for a user
 */
export async function getAIConfig(): Promise<AIGenerationConfigPublic | null> {
  const { data, error } = await supabase
    .rpc('get_ai_public_config')

  if (error || !data) return null
  if (Array.isArray(data) && data.length === 0) return null
  return (Array.isArray(data) ? data[0] : data) as AIGenerationConfigPublic
}

/**
 * Check if AI is configured and enabled
 */
export function isAIConfigured(config: AIGenerationConfigPublic | null): boolean {
  return config !== null && config.is_enabled && config.api_key_configured
}

/**
 * Get the status of AI configuration
 */
export async function getAIConfigStatus(): Promise<AIConfigStatus> {
  const config = await getAIConfig()

  return {
    isConfigured: isAIConfigured(config),
    provider: config?.provider || 'none',
    modelPreference: config?.model_preference || 'gpt-4.1-mini',
  }
}

/**
 * Save or update AI configuration
 */
export async function saveAIConfig(
  profileId: string,
  config: {
    provider: AIProvider
    api_key_encrypted: string | null | undefined
    model_preference: string
    is_enabled: boolean
    web_research_enabled?: boolean
    monthly_cost_budget_cents?: number | null
  }
): Promise<boolean> {
  // Use check-then-update/insert instead of upsert+select to avoid
  // Supabase RLS issue where upsert().select().single() silently returns null
  const existing = await getAIConfig()

  if (existing) {
    const updateData: Record<string, unknown> = {
      profile_id: profileId,
      provider: config.provider,
      model_preference: config.model_preference,
      is_enabled: config.is_enabled,
      updated_at: new Date().toISOString(),
    }
    // Only update key if explicitly provided (preserve existing when undefined)
    if (config.api_key_encrypted !== undefined) {
      updateData.api_key_encrypted = config.api_key_encrypted
    }
    if (config.web_research_enabled !== undefined) {
      updateData.web_research_enabled = config.web_research_enabled
    }
    if (config.monthly_cost_budget_cents !== undefined) {
      updateData.monthly_cost_budget_cents = config.monthly_cost_budget_cents
    }

    const { error } = await supabase
      .from('ai_generation_config')
      .update(updateData)
      .eq('id', existing.id)

    if (error) {
      console.error('Failed to update AI config:', error.message)
      return false
    }
  } else {
    const { error } = await supabase
      .from('ai_generation_config')
      .insert({
        profile_id: profileId,
        provider: config.provider,
        api_key_encrypted: config.api_key_encrypted ?? null,
        model_preference: config.model_preference,
        is_enabled: config.is_enabled,
        web_research_enabled: config.web_research_enabled ?? true,
      })

    if (error) {
      console.error('Failed to insert AI config:', error.message)
      return false
    }
  }

  return true
}

/**
 * Check monthly AI quota before making a generation call.
 * Throws if quota is exceeded; warns at 80%.
 */
export async function checkAIQuota(profileId: string): Promise<{ withinQuota: boolean; usedPercent: number; remaining: number }> {
  // Use get_user_effective_quota to respect per-user overrides
  const { data: effectiveQuota } = await supabase
    .rpc('get_user_effective_quota', { p_profile_id: profileId })

  const eqRow = Array.isArray(effectiveQuota) ? effectiveQuota[0] : effectiveQuota
  const limit = eqRow?.monthly_ai_quota ?? 100

  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
    .toISOString()
    .split('T')[0]
  const { data: quotaUsage, error: quotaUsageError } = await supabase
    .from('ai_quota_usage')
    .select('usage_count')
    .eq('profile_id', profileId)
    .eq('period_start', monthStart)
    .maybeSingle()

  if (quotaUsageError) {
    throw quotaUsageError
  }

  const used = quotaUsage?.usage_count ?? 0
  const remaining = Math.max(0, limit - used)
  const usedPercent = limit > 0 ? Math.round((used / limit) * 100) : 0
  const withinQuota = used < limit

  return { withinQuota, usedPercent, remaining }
}

/**
 * Save per-user AI quota/budget overrides (admin-only).
 * Pass null for both to clear the override and revert to org defaults.
 */
export async function saveUserQuota(
  profileId: string,
  quota: number | null,
  budgetCents: number | null
): Promise<void> {
  const { error } = await supabase.rpc('set_user_quota', {
    p_profile_id: profileId,
    p_quota: quota,
    p_budget_cents: budgetCents,
  })
  if (error) throw error
}

/**
 * Call the AI Edge Function
 * Uses invokeEdgeFunctionWithAuth() to bypass SDK middleware race conditions.
 */
export async function callAIEdgeFunction<T>(body: Record<string, unknown>): Promise<T> {
  // Phase 22: enforce quota before calling the edge function
  const { data: authData } = await supabase.auth.getUser()
  const userId = authData?.user?.id

  if (!userId) {
    throw new Error('Not authenticated')
  }

  const quotaStatus = await checkAIQuota(userId)
  if (!quotaStatus.withinQuota) {
    throw new Error('Monthly AI generation quota exceeded. Please wait until next month or upgrade your quota.')
  }

  // Phase 22: wrap the call with retry logic
  return withRetry(async () => {
    const { data, error } = await invokeEdgeFunctionWithAuth('ai-generate', {
      body,
    })

    if (error) {
      const { extractEdgeFunctionError } = await import('@/services/edgeFunctionErrors')
      const msg = await extractEdgeFunctionError(error, 'AI generation failed')
      throw new Error(msg)
    }

    if (!data?.success) {
      throw new Error(data?.error || 'AI generation returned an unexpected response')
    }

    return data as T
  }, { maxRetries: 2, backoff: 1000 })
}

/**
 * Generate content using AI
 */
export async function generateContent(
  promptTemplate: string,
  variables: Record<string, string>
): Promise<GenerateContentResult | null> {
  const config = await getAIConfig()

  if (!isAIConfigured(config)) {
    return null
  }

  try {
    const result = await callAIEdgeFunction<{
      success: boolean
      content: string
      usage: AIUsageMetrics
    }>({
      action: 'content',
      promptTemplate,
      variables,
    })

    return {
      content: result.content,
      usage: result.usage,
    }
  } catch (error) {
    console.error('AI content generation failed:', error)
    throw error
  }
}

/**
 * Generate multiple hook suggestions
 */
export async function generateHooks(
  topic: string,
  pillar: string,
  count: number = 5,
  kbContext?: string
): Promise<GenerateArrayResult | null> {
  const config = await getAIConfig()

  if (!isAIConfigured(config)) {
    return null
  }

  try {
    const result = await callAIEdgeFunction<{
      success: boolean
      items: string[]
      usage: AIUsageMetrics
    }>({
      action: 'hooks',
      topic,
      pillar,
      count,
      ...(kbContext ? { kbContext } : {}),
    })

    return {
      items: result.items,
      usage: result.usage,
    }
  } catch (error) {
    console.error('AI hook generation failed:', error)
    throw error
  }
}

/**
 * Generate CTA suggestions
 */
export async function generateCTAs(
  topic: string,
  ctaType: string,
  count: number = 3,
  kbContext?: string
): Promise<GenerateArrayResult | null> {
  const config = await getAIConfig()

  if (!isAIConfigured(config)) {
    return null
  }

  try {
    const result = await callAIEdgeFunction<{
      success: boolean
      items: string[]
      usage: AIUsageMetrics
    }>({
      action: 'ctas',
      topic,
      ctaType,
      count,
      ...(kbContext ? { kbContext } : {}),
    })

    return {
      items: result.items,
      usage: result.usage,
    }
  } catch (error) {
    console.error('AI CTA generation failed:', error)
    throw error
  }
}

/**
 * Generate AI-powered hashtag suggestions based on post content
 */
export async function generateHashtagSuggestions(
  params: {
    hook: string
    content: string
    topic?: string
    pillarName?: string
  }
): Promise<GenerateArrayResult | null> {
  const config = await getAIConfig()
  if (!isAIConfigured(config)) return null

  const contentSnippet = `${params.hook}\n${params.content}`.substring(0, 1000)
  const topicRef = params.topic ? ` about "${params.topic}"` : ''
  const pillarRef = params.pillarName ? ` in the "${params.pillarName}" content pillar` : ''

  const promptTemplate = `Suggest 8 relevant LinkedIn hashtags for this post${topicRef}${pillarRef}.

Post content:
${contentSnippet}

Mix popular high-reach hashtags (used by 100K+ people) with niche targeted hashtags (under 10K followers). Return only the hashtags, one per line, without the # symbol. No numbering, no explanation.`

  try {
    const result = await callAIEdgeFunction<{
      success: boolean
      content: string
      usage: AIUsageMetrics
    }>({
      action: 'content',
      promptTemplate,
      variables: {},
    })

    const items = result.content
      .split('\n')
      .map(line => line.trim().replace(/^#/, '').replace(/^[\d]+[.)]\s*/, '').trim())
      .filter(tag => tag.length > 0 && /^[a-zA-Z][a-zA-Z0-9_]*$/.test(tag))

    return {
      items,
      usage: result.usage,
    }
  } catch (error) {
    console.error('AI hashtag suggestion failed:', error)
    throw error
  }
}

/**
 * Extract and summarize URL content for use as AI context
 */
export async function extractURLContext(
  url: string
): Promise<GenerateContentResult | null> {
  const config = await getAIConfig()
  if (!isAIConfigured(config)) return null
  try {
    const result = await callAIEdgeFunction<{
      success: boolean
      content: string
      usage: AIUsageMetrics
    }>({ action: 'extract_url', url })
    return { content: result.content, usage: result.usage }
  } catch (error) {
    console.error('URL context extraction failed:', error)
    throw error
  }
}

/**
 * Generate content with optional knowledge base context and refinement support
 */
export async function generateContentWithContext(
  params: {
    topic: string
    pillar?: string
    postType?: string
    kbContext?: string
    existingContent?: string
  }
): Promise<GenerateContentResult | null> {
  const config = await getAIConfig()
  if (!isAIConfigured(config)) return null

  const promptParts: string[] = []

  if (params.existingContent) {
    promptParts.push(`Improve and refine this LinkedIn post about "${params.topic}":\n\n${params.existingContent}`)
  } else {
    promptParts.push(`Write a compelling LinkedIn post about "${params.topic}".`)
  }

  if (params.pillar) promptParts.push(`Content pillar: ${params.pillar}`)
  if (params.postType) promptParts.push(`Post type: ${params.postType}`)

  if (!params.existingContent) {
    promptParts.push('Include a strong hook as the first line, engaging body with clear value, and end with a relevant CTA.')
  } else {
    promptParts.push('Provide the improved version only.')
  }

  try {
    const result = await callAIEdgeFunction<{
      success: boolean
      content: string
      usage: AIUsageMetrics
    }>({
      action: 'content',
      promptTemplate: promptParts.join('\n'),
      variables: {},
      kbContext: params.kbContext || undefined,
    })
    return { content: result.content, usage: result.usage }
  } catch (error) {
    console.error('Content generation with context failed:', error)
    throw error
  }
}

/**
 * Generate a repurposed version of content
 */
export async function generateRepurpose(
  originalContent: string,
  targetFormat: 'carousel' | 'video_script' | 'thread' | 'newsletter' | 'blog'
): Promise<GenerateContentResult | null> {
  const config = await getAIConfig()

  if (!isAIConfigured(config)) {
    return null
  }

  try {
    const result = await callAIEdgeFunction<{
      success: boolean
      content: string
      usage: AIUsageMetrics
    }>({
      action: 'repurpose',
      originalContent,
      targetFormat,
    })

    return {
      content: result.content,
      usage: result.usage,
    }
  } catch (error) {
    console.error('AI repurpose generation failed:', error)
    throw error
  }
}
