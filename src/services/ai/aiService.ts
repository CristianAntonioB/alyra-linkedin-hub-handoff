/**
 * AI Content Generation Service (Phase 5)
 *
 * Infrastructure for AI-powered content generation.
 * This service layer checks for API key configuration before making calls.
 * Currently set up as infrastructure only - AI generation returns null until configured.
 */

import { supabase } from '@/lib/supabase'
import type { AIGenerationConfig, AIProvider } from '@/lib/types'

export interface AIConfigStatus {
  isConfigured: boolean
  provider: AIProvider
  modelPreference: string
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
 * Generate content using AI
 *
 * This is infrastructure only - returns null until API keys are configured.
 * When API keys are added, this function will call the appropriate AI provider.
 */
export async function generateContent(
  profileId: string,
  promptTemplate: string,
  variables: Record<string, string>
): Promise<string | null> {
  const config = await getAIConfig(profileId)

  if (!isAIConfigured(config)) {
    // AI not configured - return null
    return null
  }

  // Replace variables in prompt
  let prompt = promptTemplate
  for (const [key, value] of Object.entries(variables)) {
    prompt = prompt.replace(new RegExp(`{{${key}}}`, 'g'), value)
  }

  // TODO: Implement actual AI API calls when API keys are configured
  // For now, this is infrastructure only
  throw new Error('AI generation not yet implemented. This is infrastructure only.')
}

/**
 * Generate multiple hook suggestions
 *
 * Infrastructure only - returns empty array until configured.
 */
export async function generateHooks(
  profileId: string,
  topic: string,
  pillar: string,
  count: number = 5
): Promise<string[]> {
  const config = await getAIConfig(profileId)

  if (!isAIConfigured(config)) {
    return []
  }

  // TODO: Implement actual AI hook generation
  throw new Error('AI hook generation not yet implemented. This is infrastructure only.')
}

/**
 * Generate CTA suggestions
 *
 * Infrastructure only - returns empty array until configured.
 */
export async function generateCTAs(
  profileId: string,
  topic: string,
  ctaType: string,
  count: number = 3
): Promise<string[]> {
  const config = await getAIConfig(profileId)

  if (!isAIConfigured(config)) {
    return []
  }

  // TODO: Implement actual AI CTA generation
  throw new Error('AI CTA generation not yet implemented. This is infrastructure only.')
}

/**
 * Generate a repurposed version of content
 *
 * Infrastructure only - returns null until configured.
 */
export async function generateRepurpose(
  profileId: string,
  originalContent: string,
  targetFormat: 'carousel' | 'video_script' | 'thread' | 'newsletter' | 'blog'
): Promise<string | null> {
  const config = await getAIConfig(profileId)

  if (!isAIConfigured(config)) {
    return null
  }

  // TODO: Implement actual AI repurpose generation
  throw new Error('AI repurpose generation not yet implemented. This is infrastructure only.')
}
