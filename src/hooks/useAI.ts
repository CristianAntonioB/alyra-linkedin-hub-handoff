// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * AI Content Hooks (Phase 5)
 *
 * Hooks for AI configuration, hook templates, and prompt templates.
 */

import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { getAIConfig, isAIConfigured } from '@/services/ai'
import { useAuth } from './useAuth'
import type {
  AIGenerationConfigPublic,
  HookTemplate,
  HookTemplateFilters,
  PromptTemplate,
  PromptTemplateFilters,
} from '@/lib/types'

// ============================================
// AI Configuration Hook
// ============================================

export function useAIConfig() {
  const { profile } = useAuth()
  const [config, setConfig] = useState<AIGenerationConfigPublic | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchConfig = useCallback(async () => {
    if (!profile?.id) {
      setConfig(null)
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const data = await getAIConfig()
      setConfig(data)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch AI config'
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [profile?.id])

  useEffect(() => {
    fetchConfig()
  }, [fetchConfig])

  return {
    config,
    isConfigured: isAIConfigured(config),
    loading,
    error,
    refetch: fetchConfig,
  }
}

// ============================================
// Hook Templates Hook
// ============================================

export function useHookTemplates(filters?: HookTemplateFilters) {
  const [templates, setTemplates] = useState<HookTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchTemplates = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      let query = supabase
        .from('hook_templates')
        .select('*')
        .order('times_used', { ascending: false })

      if (filters?.category) {
        query = query.ilike('category', filters.category)
      }
      if (filters?.isActive !== null && filters?.isActive !== undefined) {
        query = query.eq('is_active', filters.isActive)
      }

      const { data, error: fetchError } = await query

      if (fetchError) throw fetchError
      setTemplates(data || [])
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch hook templates'
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [filters?.category, filters?.isActive])

  useEffect(() => {
    fetchTemplates()
  }, [fetchTemplates])

  return {
    templates,
    loading,
    error,
    refetch: fetchTemplates,
  }
}

/**
 * Get unique hook categories
 */
export function useHookCategories() {
  const [categories, setCategories] = useState<string[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchCategories = async () => {
      const { data } = await supabase
        .from('hook_templates')
        .select('category')
        .eq('is_active', true)

      if (data) {
        const unique = [...new Set(data.map(d => d.category.toLowerCase()))]
        setCategories(unique.sort())
      }
      setLoading(false)
    }

    fetchCategories()
  }, [])

  return { categories, loading }
}

/**
 * Increment times_used for a hook template
 */
export async function incrementHookUsage(templateId: string): Promise<void> {
  const { data: template } = await supabase
    .from('hook_templates')
    .select('times_used')
    .eq('id', templateId)
    .single()

  if (template) {
    await supabase
      .from('hook_templates')
      .update({ times_used: (template.times_used || 0) + 1 })
      .eq('id', templateId)
  }
}

// ============================================
// Prompt Templates Hook
// ============================================

export function usePromptTemplates(filters?: PromptTemplateFilters) {
  const [templates, setTemplates] = useState<PromptTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchTemplates = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      let query = supabase
        .from('prompt_templates')
        .select('*')
        .order('name')

      if (filters?.category) {
        query = query.eq('category', filters.category)
      }
      if (filters?.isActive !== null && filters?.isActive !== undefined) {
        query = query.eq('is_active', filters.isActive)
      }

      const { data, error: fetchError } = await query

      if (fetchError) throw fetchError
      setTemplates(data || [])
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch prompt templates'
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [filters?.category, filters?.isActive])

  useEffect(() => {
    fetchTemplates()
  }, [fetchTemplates])

  return {
    templates,
    loading,
    error,
    refetch: fetchTemplates,
  }
}

/**
 * Get unique prompt categories
 */
export function usePromptCategories() {
  const [categories, setCategories] = useState<string[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchCategories = async () => {
      const { data } = await supabase
        .from('prompt_templates')
        .select('category')
        .eq('is_active', true)

      if (data) {
        const unique = [...new Set(data.map(d => d.category).filter(Boolean))] as string[]
        setCategories(unique.sort())
      }
      setLoading(false)
    }

    fetchCategories()
  }, [])

  return { categories, loading }
}

/**
 * Build a prompt from a template by replacing variables
 */
export function buildPrompt(template: PromptTemplate, variables: Record<string, string>): string {
  let prompt = template.prompt_text

  for (const [key, value] of Object.entries(variables)) {
    prompt = prompt.replace(new RegExp(`{{${key}}}`, 'g'), value)
  }

  return prompt
}
