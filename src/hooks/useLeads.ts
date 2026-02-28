// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Lead Tracking Hooks (Phase 5)
 *
 * Hooks for managing conversations, messages, and calls in the lead pipeline.
 */

import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import type {
  Conversation,
  ConversationWithDetails,
  ConversationFilters,
  ConversationStage,
  DirectMessage,
  DirectMessageInsert,
  Call,
  CallInsert,
  LeadPipelineStats,
} from '@/lib/types'

// ============================================
// Main Conversations Hook
// ============================================

export function useConversations(filters?: ConversationFilters) {
  const [conversations, setConversations] = useState<ConversationWithDetails[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchConversations = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      let query = supabase
        .from('conversations')
        .select(`
          *,
          source_post:posts(id, topic, hook, status),
          profile:profiles(id, name, email)
        `)
        .order('updated_at', { ascending: false })

      // Apply filters
      if (filters?.stage) {
        query = query.eq('stage', filters.stage)
      }
      if (filters?.source_type) {
        query = query.eq('source_type', filters.source_type)
      }
      if (filters?.dateFrom) {
        query = query.gte('created_at', filters.dateFrom)
      }
      if (filters?.dateTo) {
        query = query.lte('created_at', filters.dateTo)
      }

      const { data, error: fetchError } = await query

      if (fetchError) throw fetchError

      setConversations(data || [])
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch conversations'
      setError(message)
      console.error('Error fetching conversations:', err)
    } finally {
      setLoading(false)
    }
  }, [filters?.stage, filters?.source_type, filters?.dateFrom, filters?.dateTo])

  useEffect(() => {
    fetchConversations()
  }, [fetchConversations])

  return {
    conversations,
    loading,
    error,
    refetch: fetchConversations,
  }
}

// ============================================
// Single Conversation Hook
// ============================================

export function useConversation(conversationId: string | undefined) {
  const [conversation, setConversation] = useState<ConversationWithDetails | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchConversation = useCallback(async () => {
    if (!conversationId) {
      setConversation(null)
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      // Fetch conversation with related data
      const { data: conv, error: convError } = await supabase
        .from('conversations')
        .select(`
          *,
          source_post:posts(id, topic, hook, status),
          profile:profiles(id, name, email)
        `)
        .eq('id', conversationId)
        .single()

      if (convError) throw convError

      // Fetch messages
      const { data: messages } = await supabase
        .from('direct_messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('sent_at', { ascending: true })

      // Fetch calls
      const { data: calls } = await supabase
        .from('calls')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('scheduled_at', { ascending: false })

      setConversation({
        ...conv,
        messages: messages || [],
        calls: calls || [],
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch conversation'
      setError(message)
      console.error('Error fetching conversation:', err)
    } finally {
      setLoading(false)
    }
  }, [conversationId])

  useEffect(() => {
    fetchConversation()
  }, [fetchConversation])

  return {
    conversation,
    loading,
    error,
    refetch: fetchConversation,
  }
}

// ============================================
// Pipeline Stats Hook
// ============================================

export function useConversationStats() {
  const [stats, setStats] = useState<LeadPipelineStats>({
    new: 0,
    engaged: 0,
    qualified: 0,
    proposal: 0,
    closed_won: 0,
    closed_lost: 0,
    total: 0,
  })
  const [loading, setLoading] = useState(true)

  const fetchStats = useCallback(async () => {
    setLoading(true)

    try {
      const { data, error } = await supabase
        .from('conversations')
        .select('stage')

      if (error) throw error

      const counts: LeadPipelineStats = {
        new: 0,
        engaged: 0,
        qualified: 0,
        proposal: 0,
        closed_won: 0,
        closed_lost: 0,
        total: data?.length || 0,
      }

      data?.forEach(conv => {
        const stage = conv.stage as ConversationStage
        if (stage in counts) {
          counts[stage]++
        }
      })

      setStats(counts)
    } catch (err) {
      console.error('Error fetching conversation stats:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchStats()
  }, [fetchStats])

  return {
    stats,
    loading,
    refetch: fetchStats,
  }
}

// ============================================
// Mutation Functions
// ============================================

/**
 * Create a new conversation
 */
export async function createConversation(data: {
  profile_id: string
  contact_name: string
  contact_linkedin_url?: string | null
  contact_company?: string | null
  source_post_id?: string | null
  source_type?: 'dm' | 'comment' | 'external' | 'referral' | null
  notes?: string | null
  next_action?: string | null
  next_action_date?: string | null
}): Promise<Conversation> {
  const { data: conversation, error } = await supabase
    .from('conversations')
    .insert([data])
    .select()
    .single()

  if (error) throw error
  return conversation
}

/**
 * Update a conversation
 */
export async function updateConversation(
  id: string,
  updates: {
    contact_name?: string
    contact_linkedin_url?: string | null
    contact_company?: string | null
    stage?: ConversationStage
    notes?: string | null
    next_action?: string | null
    next_action_date?: string | null
  }
): Promise<Conversation> {
  const { data: conversation, error } = await supabase
    .from('conversations')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return conversation
}

/**
 * Delete a conversation
 */
export async function deleteConversation(id: string): Promise<void> {
  const { error } = await supabase.from('conversations').delete().eq('id', id)
  if (error) throw error
}

/**
 * Log a direct message
 */
export async function logMessage(data: DirectMessageInsert): Promise<DirectMessage> {
  const { data: message, error } = await supabase
    .from('direct_messages')
    .insert([data])
    .select()
    .single()

  if (error) throw error

  // Update conversation's updated_at
  await supabase
    .from('conversations')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', data.conversation_id)

  return message
}

/**
 * Log a call
 */
export async function logCall(data: CallInsert): Promise<Call> {
  const { data: call, error } = await supabase.from('calls').insert([data]).select().single()

  if (error) throw error

  // Update conversation's updated_at
  await supabase
    .from('conversations')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', data.conversation_id)

  return call
}

/**
 * Update a call
 */
export async function updateCall(
  id: string,
  updates: {
    call_type?: 'discovery' | 'demo' | 'follow_up' | 'co_build' | 'other' | null
    scheduled_at?: string | null
    completed_at?: string | null
    duration_minutes?: number | null
    outcome?: string | null
    notes?: string | null
  }
): Promise<Call> {
  const { data: call, error } = await supabase
    .from('calls')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return call
}

/**
 * Move a conversation to a new stage
 */
export async function moveToStage(id: string, stage: ConversationStage): Promise<Conversation> {
  return updateConversation(id, { stage })
}
