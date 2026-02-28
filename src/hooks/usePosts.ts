// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useEffect, useCallback, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import type {
  Database,
  PostWithRelations,
  PostFilters,
  ContentPillar,
  PostType,
  PostStatus,
  GrowthLoopStage,
  LeadMagnet,
  CTATypeRecord,
  TargetAudience,
  StrategyCategoryConfig,
  DashboardStats,
} from '@/lib/types'
import { addDays, subDays, format, startOfDay } from 'date-fns'

type PostInsertPayload = Database['public']['Tables']['posts']['Insert']
type PostUpdatePayload = Database['public']['Tables']['posts']['Update']
const DEFAULT_POST_PAGE_SIZE = 100
const MAX_POST_PAGE_SIZE = 200

export function usePosts(filters?: PostFilters) {
  const [posts, setPosts] = useState<PostWithRelations[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchPosts = useCallback(async () => {
    setLoading(true)
    setError(null)

    let query = supabase
      .from('posts')
      .select(`
        *,
        content_pillar:content_pillars(*),
        post_type:post_types(*),
        growth_loop:growth_loop_stages(*),
        target_audience:target_audiences(*),
        owner:profiles!posts_owner_id_fkey(*),
        approver:profiles!posts_approved_by_fkey(*),
        analytics:post_analytics(*)
      `)
      .order('post_date', { ascending: false })

    // Apply filters
    if (filters?.status) {
      query = query.eq('status', filters.status)
    }
    if (filters?.contentPillarId) {
      query = query.eq('content_pillar_id', filters.contentPillarId)
    }
    if (filters?.growthLoopStage) {
      query = query.eq('growth_loop_stage', filters.growthLoopStage)
    }
    if (filters?.ownerId) {
      query = query.eq('owner_id', filters.ownerId)
    }
    if (filters?.dateFrom) {
      query = query.gte('post_date', filters.dateFrom)
    }
    if (filters?.dateTo) {
      query = query.lte('post_date', filters.dateTo)
    }

    const pageSize = Math.min(Math.max(filters?.limit ?? DEFAULT_POST_PAGE_SIZE, 1), MAX_POST_PAGE_SIZE)
    const pageOffset = Math.max(filters?.offset ?? 0, 0)
    query = query.range(pageOffset, pageOffset + pageSize - 1)

    const { data, error: fetchError } = await query

    if (fetchError) {
      setError(fetchError.message)
      setPosts([])
    } else {
      setPosts(data as PostWithRelations[])
    }
    setLoading(false)
  }, [filters?.status, filters?.contentPillarId, filters?.growthLoopStage, filters?.ownerId, filters?.dateFrom, filters?.dateTo, filters?.limit, filters?.offset])

  useEffect(() => {
    fetchPosts()
  }, [fetchPosts])

  // Realtime subscription — auto-refetch when any post changes (debounced)
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => {
    const channel = supabase
      .channel('posts-list-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'posts',
        },
        () => {
          clearTimeout(debounceTimerRef.current)
          debounceTimerRef.current = setTimeout(() => {
            fetchPosts()
          }, 500)
        }
      )
      .subscribe()

    return () => {
      clearTimeout(debounceTimerRef.current)
      supabase.removeChannel(channel)
    }
  }, [fetchPosts])

  return { posts, loading, error, refetch: fetchPosts }
}

export function usePost(postId: string | undefined) {
  const [post, setPost] = useState<PostWithRelations | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const hasFetchedRef = useRef(false)

  const fetchPost = useCallback(async () => {
    if (!postId) {
      setPost(null)
      setLoading(false)
      return
    }

    // Only show full loading spinner on initial fetch, not on refetch
    if (!hasFetchedRef.current) {
      setLoading(true)
    }
    setError(null)

    const { data, error: fetchError } = await supabase
      .from('posts')
      .select(`
        *,
        content_pillar:content_pillars(*),
        post_type:post_types(*),
        growth_loop:growth_loop_stages(*),
        target_audience:target_audiences(*),
        owner:profiles!posts_owner_id_fkey(*),
        approver:profiles!posts_approved_by_fkey(*)
      `)
      .eq('id', postId)
      .single()

    if (fetchError) {
      setError(fetchError.message)
      setPost(null)
    } else {
      setPost(data as PostWithRelations)
    }
    setLoading(false)
    hasFetchedRef.current = true
  }, [postId])

  useEffect(() => {
    hasFetchedRef.current = false
    fetchPost()
  }, [fetchPost])

  // Realtime subscription — auto-refetch when this specific post changes (debounced)
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => {
    if (!postId) return

    const channel = supabase
      .channel(`post-detail-${postId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'posts',
          filter: `id=eq.${postId}`,
        },
        () => {
          clearTimeout(debounceTimerRef.current)
          debounceTimerRef.current = setTimeout(() => {
            fetchPost()
          }, 500)
        }
      )
      .subscribe()

    return () => {
      clearTimeout(debounceTimerRef.current)
      supabase.removeChannel(channel)
    }
  }, [postId, fetchPost])

  return { post, loading, error, refetch: fetchPost }
}

export function useNext7DaysPosts() {
  const today = startOfDay(new Date())
  const next7Days = addDays(today, 6)

  return usePosts({
    dateFrom: format(today, 'yyyy-MM-dd'),
    dateTo: format(next7Days, 'yyyy-MM-dd'),
  })
}

export function useAwaitingApprovalPosts() {
  return usePosts({ status: 'Review' })
}

export function useDashboardStats() {
  const emptyBreakdown: Record<PostStatus, number> = { Planned: 0, Drafting: 0, Review: 0, Approved: 0, Scheduled: 0, Posted: 0 }
  const [stats, setStats] = useState<DashboardStats>({ next7DaysCount: 0, awaitingApprovalCount: 0, atRiskCount: 0, statusBreakdown: emptyBreakdown })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true

    const fetchStats = async () => {
      const today = startOfDay(new Date())
      const next7Days = addDays(today, 6)
      const todayStr = format(today, 'yyyy-MM-dd')
      const next7DaysStr = format(next7Days, 'yyyy-MM-dd')

      // Fetch all relevant posts in one query
      const { data: posts, error: fetchError } = await supabase
        .from('posts')
        .select('post_date, status')
        .gte('post_date', todayStr)
        .lte('post_date', next7DaysStr)

      if (!isMounted) return

      if (fetchError) {
        setError(fetchError.message)
        setLoading(false)
        return
      }

      const dashboardPosts = posts ?? []

      const next7DaysCount = dashboardPosts.length
      const awaitingApprovalCount = dashboardPosts.filter((p) => p.status === 'Review').length
      const atRiskCount = dashboardPosts.filter((p) =>
        !['Approved', 'Scheduled', 'Posted'].includes(p.status)
      ).length

      const statusBreakdown: Record<PostStatus, number> = { Planned: 0, Drafting: 0, Review: 0, Approved: 0, Scheduled: 0, Posted: 0 }
      for (const p of dashboardPosts) {
        if (p.status in statusBreakdown) statusBreakdown[p.status as PostStatus]++
      }

      setStats({ next7DaysCount, awaitingApprovalCount, atRiskCount, statusBreakdown })
      setLoading(false)
    }

    fetchStats()

    return () => {
      isMounted = false
    }
  }, [])

  return { stats, loading, error }
}

export type DashboardTrend = { value: number; isPositive: boolean } | null

export function useDashboardTrends() {
  const [trends, setTrends] = useState<{
    next7Days: DashboardTrend
    awaitingApproval: DashboardTrend
    atRisk: DashboardTrend
  }>({ next7Days: null, awaitingApproval: null, atRisk: null })

  useEffect(() => {
    let isMounted = true

    const fetchTrends = async () => {
      const today = startOfDay(new Date())
      const prev7Start = format(subDays(today, 7), 'yyyy-MM-dd')
      const prev7End = format(subDays(today, 1), 'yyyy-MM-dd')
      const curr7End = format(addDays(today, 6), 'yyyy-MM-dd')
      const todayStr = format(today, 'yyyy-MM-dd')

      // Fetch both periods in parallel
      const [currentRes, prevRes] = await Promise.all([
        supabase
          .from('posts')
          .select('status')
          .gte('post_date', todayStr)
          .lte('post_date', curr7End),
        supabase
          .from('posts')
          .select('status')
          .gte('post_date', prev7Start)
          .lte('post_date', prev7End),
      ])

      if (!isMounted) return

      const current = currentRes.data ?? []
      const prev = prevRes.data ?? []

      const calcTrend = (currVal: number, prevVal: number): DashboardTrend => {
        if (prevVal === 0 && currVal === 0) return null
        if (prevVal === 0) return { value: 100, isPositive: true }
        const pct = Math.round(((currVal - prevVal) / prevVal) * 100)
        if (pct === 0) return null
        return { value: Math.abs(pct), isPositive: pct > 0 }
      }

      const currTotal = current.length
      const prevTotal = prev.length
      const currReview = current.filter((p) => p.status === 'Review').length
      const prevReview = prev.filter((p) => p.status === 'Review').length
      const currAtRisk = current.filter((p) => !['Approved', 'Scheduled', 'Posted'].includes(p.status)).length
      const prevAtRisk = prev.filter((p) => !['Approved', 'Scheduled', 'Posted'].includes(p.status)).length

      setTrends({
        next7Days: calcTrend(currTotal, prevTotal),
        awaitingApproval: calcTrend(currReview, prevReview),
        atRisk: calcTrend(currAtRisk, prevAtRisk),
      })
    }

    fetchTrends()
    return () => { isMounted = false }
  }, [])

  return trends
}

export function useReferenceData() {
  const [contentPillars, setContentPillars] = useState<ContentPillar[]>([])
  const [postTypes, setPostTypes] = useState<PostType[]>([])
  const [growthLoopStages, setGrowthLoopStages] = useState<GrowthLoopStage[]>([])
  const [leadMagnets, setLeadMagnets] = useState<LeadMagnet[]>([])
  const [ctaTypes, setCtaTypes] = useState<CTATypeRecord[]>([])
  const [targetAudiences, setTargetAudiences] = useState<TargetAudience[]>([])
  const [categoryConfig, setCategoryConfig] = useState<StrategyCategoryConfig[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchReferenceData = async () => {
      const [pillarsRes, typesRes, stagesRes, magnetsRes, ctaRes, audiencesRes, configRes] = await Promise.all([
        supabase.from('content_pillars').select('*').eq('is_active', true).order('sort_order'),
        supabase.from('post_types').select('*').eq('is_active', true).order('sort_order'),
        supabase.from('growth_loop_stages').select('*').eq('is_active', true).order('sort_order'),
        supabase.from('lead_magnets').select('*').eq('status', 'Active').order('sort_order'),
        supabase.from('cta_types').select('*').eq('is_active', true).order('sort_order'),
        supabase.from('target_audiences').select('*').eq('is_active', true).order('sort_order'),
        supabase.from('strategy_category_config').select('*').order('sort_order'),
      ])

      if (pillarsRes.data) setContentPillars(pillarsRes.data)
      if (typesRes.data) setPostTypes(typesRes.data)
      if (stagesRes.data) setGrowthLoopStages(stagesRes.data)
      if (magnetsRes.data) setLeadMagnets(magnetsRes.data as LeadMagnet[])
      if (ctaRes.data) setCtaTypes(ctaRes.data)
      if (audiencesRes.data) setTargetAudiences(audiencesRes.data)
      if (configRes.data) setCategoryConfig(configRes.data)
      setLoading(false)
    }

    fetchReferenceData()
  }, [])

  return { contentPillars, postTypes, growthLoopStages, leadMagnets, ctaTypes, targetAudiences, categoryConfig, loading }
}

// Post mutations
export async function createPost(post: PostInsertPayload) {
  const { data, error } = await supabase
    .from('posts')
    .insert([post])
    .select()
    .single()

  if (error) throw error

  return data
}

export async function updatePost(postId: string, updates: PostUpdatePayload) {
  const timeout = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error('Save timed out. Please check your connection and try again.')), 15000)
  )

  const request = supabase
    .from('posts')
    .update(updates)
    .eq('id', postId)
    .select()
    .single()

  const { data, error } = await Promise.race([request, timeout])
  if (error) throw error
  return data
}

export async function deletePost(postId: string) {
  const { error } = await supabase
    .from('posts')
    .delete()
    .eq('id', postId)

  if (error) throw error
}
