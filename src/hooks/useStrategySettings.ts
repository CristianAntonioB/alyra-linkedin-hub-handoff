// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import type {
  ContentPillar,
  PostType,
  GrowthLoopStage,
  LeadMagnet,
  CTATypeRecord,
  TargetAudience,
  StrategyCategoryConfig,
} from '@/lib/types'

type StrategyTable =
  | 'content_pillars'
  | 'post_types'
  | 'growth_loop_stages'
  | 'cta_types'
  | 'lead_magnets'
  | 'target_audiences'

export function useStrategySettings() {
  const [contentPillars, setContentPillars] = useState<ContentPillar[]>([])
  const [postTypes, setPostTypes] = useState<PostType[]>([])
  const [growthLoopStages, setGrowthLoopStages] = useState<GrowthLoopStage[]>([])
  const [ctaTypes, setCtaTypes] = useState<CTATypeRecord[]>([])
  const [leadMagnets, setLeadMagnets] = useState<LeadMagnet[]>([])
  const [targetAudiences, setTargetAudiences] = useState<TargetAudience[]>([])
  const [categoryConfig, setCategoryConfig] = useState<StrategyCategoryConfig[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchAll = useCallback(async () => {
    setLoading(true)
    setError(null)

    const [pillarsRes, typesRes, stagesRes, ctaRes, magnetsRes, audiencesRes, configRes] =
      await Promise.all([
        supabase.from('content_pillars').select('*').order('sort_order'),
        supabase.from('post_types').select('*').order('sort_order'),
        supabase.from('growth_loop_stages').select('*').order('sort_order'),
        supabase.from('cta_types').select('*').order('sort_order'),
        supabase.from('lead_magnets').select('*').order('sort_order'),
        supabase.from('target_audiences').select('*').order('sort_order'),
        supabase.from('strategy_category_config').select('*').order('sort_order'),
      ])

    if (pillarsRes.data) setContentPillars(pillarsRes.data)
    if (typesRes.data) setPostTypes(typesRes.data)
    if (stagesRes.data) setGrowthLoopStages(stagesRes.data)
    if (ctaRes.data) setCtaTypes(ctaRes.data)
    if (magnetsRes.data) setLeadMagnets(magnetsRes.data as LeadMagnet[])
    if (audiencesRes.data) setTargetAudiences(audiencesRes.data)
    if (configRes.data) setCategoryConfig(configRes.data)

    setLoading(false)
  }, [])

  useEffect(() => {
    fetchAll()
  }, [fetchAll])

  const addItem = useCallback(
    async (
      table: StrategyTable,
      data: Record<string, unknown>
    ): Promise<{ success: boolean; error?: string }> => {
      setError(null)

      const { error: insertError } = await (supabase.from(table) as any).insert(data)

      if (insertError) {
        const msg = insertError.message.includes('unique')
          ? 'An item with that name already exists'
          : 'Failed to add item'
        setError(msg)
        return { success: false, error: msg }
      }

      await fetchAll()
      return { success: true }
    },
    [fetchAll]
  )

  const updateItem = useCallback(
    async (
      table: StrategyTable,
      id: number | string,
      updates: Record<string, unknown>
    ): Promise<{ success: boolean; error?: string }> => {
      setError(null)

      const { error: updateError } = await (supabase.from(table) as any)
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)

      if (updateError) {
        const msg = updateError.message.includes('unique')
          ? 'An item with that name already exists'
          : 'Failed to update item'
        setError(msg)
        return { success: false, error: msg }
      }

      await fetchAll()
      return { success: true }
    },
    [fetchAll]
  )

  const archiveItem = useCallback(
    async (
      table: StrategyTable,
      id: number | string
    ): Promise<{ success: boolean; error?: string }> => {
      setError(null)

      // Lead magnets use status='Retired' instead of is_active
      const updates =
        table === 'lead_magnets'
          ? { status: 'Retired', updated_at: new Date().toISOString() }
          : { is_active: false, updated_at: new Date().toISOString() }

      const { error: archiveError } = await (supabase.from(table) as any).update(updates).eq('id', id)

      if (archiveError) {
        setError('Failed to archive item')
        return { success: false, error: 'Failed to archive item' }
      }

      await fetchAll()
      return { success: true }
    },
    [fetchAll]
  )

  const restoreItem = useCallback(
    async (
      table: StrategyTable,
      id: number | string
    ): Promise<{ success: boolean; error?: string }> => {
      setError(null)

      const updates =
        table === 'lead_magnets'
          ? { status: 'Active', updated_at: new Date().toISOString() }
          : { is_active: true, updated_at: new Date().toISOString() }

      const { error: restoreError } = await (supabase.from(table) as any).update(updates).eq('id', id)

      if (restoreError) {
        setError('Failed to restore item')
        return { success: false, error: 'Failed to restore item' }
      }

      await fetchAll()
      return { success: true }
    },
    [fetchAll]
  )

  const reorderItems = useCallback(
    async (
      table: StrategyTable,
      orderedIds: (number | string)[]
    ): Promise<{ success: boolean; error?: string }> => {
      setError(null)

      for (let i = 0; i < orderedIds.length; i++) {
        const { error: reorderError } = await (supabase.from(table) as any)
          .update({ sort_order: i + 1 })
          .eq('id', orderedIds[i])

        if (reorderError) {
          setError('Failed to reorder items')
          await fetchAll()
          return { success: false, error: 'Failed to reorder items' }
        }
      }

      await fetchAll()
      return { success: true }
    },
    [fetchAll]
  )

  const updateCategoryVisibility = useCallback(
    async (
      categoryKey: string,
      isVisible: boolean
    ): Promise<{ success: boolean; error?: string }> => {
      setError(null)

      const { error: visError } = await supabase
        .from('strategy_category_config')
        .update({ is_visible: isVisible, updated_at: new Date().toISOString() })
        .eq('category_key', categoryKey)

      if (visError) {
        setError('Failed to update visibility')
        return { success: false, error: 'Failed to update visibility' }
      }

      await fetchAll()
      return { success: true }
    },
    [fetchAll]
  )

  return {
    contentPillars,
    postTypes,
    growthLoopStages,
    ctaTypes,
    leadMagnets,
    targetAudiences,
    categoryConfig,
    loading,
    error,
    addItem,
    updateItem,
    archiveItem,
    restoreItem,
    reorderItems,
    updateCategoryVisibility,
    refetch: fetchAll,
  }
}
