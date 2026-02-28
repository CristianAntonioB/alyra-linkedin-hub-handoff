// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Repurpose Engine Hooks (Phase 5)
 *
 * Hooks for managing repurpose suggestions and top performers.
 */

import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { identifyTopPerformers } from '@/services/repurpose'
import type {
  RepurposeSuggestion,
  RepurposeSuggestionWithPost,
  RepurposeSuggestionFilters,
  PostWithAnalytics,
  RepurposeStatus,
} from '@/lib/types'

// ============================================
// Repurpose Suggestions Hook
// ============================================

export function useRepurposeSuggestions(filters?: RepurposeSuggestionFilters) {
  const [suggestions, setSuggestions] = useState<RepurposeSuggestionWithPost[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchSuggestions = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      let query = supabase
        .from('repurpose_suggestions')
        .select(`
          *,
          source_post:posts!repurpose_suggestions_source_post_id_fkey(
            *,
            content_pillar:content_pillars(*),
            post_type:post_types(*),
            analytics:post_analytics(*)
          ),
          result_post:posts!repurpose_suggestions_result_post_id_fkey(*)
        `)
        .order('created_at', { ascending: false })

      if (filters?.status) {
        query = query.eq('status', filters.status)
      }
      if (filters?.format) {
        query = query.eq('suggested_format', filters.format)
      }

      const { data, error: fetchError } = await query

      if (fetchError) throw fetchError

      // Transform to include analytics in the proper format
      const transformed = data?.map(s => ({
        ...s,
        source_post: s.source_post
          ? {
              ...s.source_post,
              analytics: Array.isArray(s.source_post.analytics)
                ? s.source_post.analytics[0]
                : s.source_post.analytics ?? null,
            }
          : null,
      }))

      setSuggestions(transformed || [])
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch suggestions'
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [filters?.status, filters?.format])

  useEffect(() => {
    fetchSuggestions()
  }, [fetchSuggestions])

  return {
    suggestions,
    loading,
    error,
    refetch: fetchSuggestions,
  }
}

// ============================================
// Top Performers Hook
// ============================================

export function useTopPerformers() {
  const [topPerformers, setTopPerformers] = useState<PostWithAnalytics[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchTopPerformers = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const performers = await identifyTopPerformers()
      setTopPerformers(performers)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch top performers'
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchTopPerformers()
  }, [fetchTopPerformers])

  return {
    topPerformers,
    loading,
    error,
    refetch: fetchTopPerformers,
  }
}

// ============================================
// Suggestion Stats Hook
// ============================================

export function useRepurposeStats() {
  const [stats, setStats] = useState({
    pending: 0,
    accepted: 0,
    completed: 0,
    dismissed: 0,
    total: 0,
  })
  const [loading, setLoading] = useState(true)

  const fetchStats = useCallback(async () => {
    setLoading(true)

    try {
      const { data } = await supabase.from('repurpose_suggestions').select('status')

      if (data) {
        const counts = {
          pending: 0,
          accepted: 0,
          completed: 0,
          dismissed: 0,
          total: data.length,
        }

        data.forEach(s => {
          const status = s.status as RepurposeStatus
          if (status in counts) {
            counts[status]++
          }
        })

        setStats(counts)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchStats()
  }, [fetchStats])

  return { stats, loading, refetch: fetchStats }
}

// ============================================
// Mutation Functions
// ============================================

/**
 * Accept a repurpose suggestion
 */
export async function acceptSuggestion(id: string): Promise<void> {
  const { error } = await supabase
    .from('repurpose_suggestions')
    .update({ status: 'accepted' })
    .eq('id', id)

  if (error) throw error
}

/**
 * Dismiss a repurpose suggestion
 */
export async function dismissSuggestion(id: string): Promise<void> {
  const { error } = await supabase
    .from('repurpose_suggestions')
    .update({ status: 'dismissed' })
    .eq('id', id)

  if (error) throw error
}

/**
 * Mark a suggestion as completed with the resulting post
 */
export async function completeSuggestion(id: string, resultPostId?: string): Promise<void> {
  const { error } = await supabase
    .from('repurpose_suggestions')
    .update({
      status: 'completed',
      ...(resultPostId && { result_post_id: resultPostId }),
    })
    .eq('id', id)

  if (error) throw error
}

/**
 * Revert an accepted suggestion back to pending
 */
export async function revertSuggestion(id: string): Promise<void> {
  const { error } = await supabase
    .from('repurpose_suggestions')
    .update({ status: 'pending' })
    .eq('id', id)

  if (error) throw error
}

/**
 * Create a new repurpose suggestion manually
 */
export async function createSuggestion(data: {
  source_post_id: string
  suggested_format: 'carousel' | 'video_script' | 'thread' | 'newsletter' | 'blog'
  suggested_angle?: string
}): Promise<RepurposeSuggestion> {
  const { data: suggestion, error } = await supabase
    .from('repurpose_suggestions')
    .insert([
      {
        ...data,
        status: 'pending',
      },
    ])
    .select()
    .single()

  if (error) throw error
  return suggestion
}

/**
 * Delete a repurpose suggestion
 */
export async function deleteSuggestion(id: string): Promise<void> {
  const { error } = await supabase.from('repurpose_suggestions').delete().eq('id', id)

  if (error) throw error
}
