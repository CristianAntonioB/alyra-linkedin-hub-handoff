/**
 * AI Content Generation Service (Phase 5 + Phase 8)
 *
 * Infrastructure for AI-powered content generation.
 * This service layer checks for API key configuration before making calls.
 * Phase 8: Now calls the ai-generate Edge Function for actual AI generation.
 */

import { supabase } from '@/lib/supabase'
import type { AIGenerationConfig, AIProvider } from '@/lib/types'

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
export async function getAIConfig(profileId: string): Promise<AIGenerationConfig | null> {
  const { data, error } = await supabase
    .from('ai_generation_config')
    .select('*')
    .eq('profile_id', profileId)
    .single()

  if (error || !data) return null
  return data
}

/**
 * Check if AI is configured and enabled
 */
export function isAIConfigured(config: AIGenerationConfig | null): boolean {
  return config !== null && config.is_enabled && config.api_key_encrypted !== null
}

/**
 * Get the status of AI configuration
 */
export async function getAIConfigStatus(profileId: string): Promise<AIConfigStatus> {
  const config = await getAIConfig(profileId)

  return {
    isConfigured: isAIConfigured(config),
    provider: config?.provider || 'none',
    modelPreference: config?.model_preference || 'gpt-4o-mini',
  }
}

/**
 * Save or update AI configuration
 */
export async function saveAIConfig(
  profileId: string,
  config: {
    provider: AIProvider
    api_key_encrypted: string | null
    model_preference: string
    is_enabled: boolean
  }
): Promise<AIGenerationConfig | null> {
  const { data, error } = await supabase
    .from('ai_generation_config')
    .upsert({
      profile_id: profileId,
      provider: config.provider,
      api_key_encrypted: config.api_key_encrypted,
      model_preference: config.model_preference,
      is_enabled: config.is_enabled,
      updated_at: new Date().toISOString(),
    })
    .select()
    .single()

  if (error) {
    console.error('Failed to save AI config:', error)
    return null
  }

  return data
}

/**
 * Call the AI Edge Function
 */
async function callAIEdgeFunction<T>(body: Record<string, unknown>): Promise<T> {
  const { data: sessionData } = await supabase.auth.getSession()
  const accessToken = sessionData?.session?.access_token

  if (!accessToken) {
    throw new Error('Not authenticated')
  }

  const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-generate`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
    },
    body: JSON.stringify(body),
  })

  const result = await response.json()

  if (!response.ok || !result.success) {
    throw new Error(result.error || 'AI generation failed')
  }

  return result as T
}

/**
 * Generate content using AI
 */
export async function generateContent(
  profileId: string,
  promptTemplate: string,
  variables: Record<string, string>
): Promise<GenerateContentResult | null> {
  const config = await getAIConfig(profileId)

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
  profileId: string,
  topic: string,
  pillar: string,
  count: number = 5
): Promise<GenerateArrayResult | null> {
  const config = await getAIConfig(profileId)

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
  profileId: string,
  topic: string,
  ctaType: string,
  count: number = 3
): Promise<GenerateArrayResult | null> {
  const config = await getAIConfig(profileId)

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
 * Generate a repurposed version of content
 */
export async function generateRepurpose(
  profileId: string,
  originalContent: string,
  targetFormat: 'carousel' | 'video_script' | 'thread' | 'newsletter' | 'blog'
): Promise<GenerateContentResult | null> {
  const config = await getAIConfig(profileId)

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
