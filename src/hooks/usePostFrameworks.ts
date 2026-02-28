// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Post Frameworks Hook (Phase 28)
 *
 * Fetches and manages post framework templates (AIDA, PAS, Story, etc.)
 * from the post_frameworks table.
 */

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import type { PostFramework } from '@/lib/types'

export function usePostFrameworks(category?: string) {
  const [frameworks, setFrameworks] = useState<PostFramework[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchFrameworks() {
      setLoading(true)
      let query = supabase
        .from('post_frameworks')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true })

      if (category) {
        query = query.eq('category', category)
      }

      const { data, error: fetchError } = await query

      if (fetchError) {
        setError(fetchError.message)
        setFrameworks([])
      } else {
        setFrameworks((data || []) as PostFramework[])
        setError(null)
      }
      setLoading(false)
    }

    fetchFrameworks()
  }, [category])

  return { frameworks, loading, error }
}

export function usePostFramework(id: string | null | undefined) {
  const [framework, setFramework] = useState<PostFramework | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!id) {
      setFramework(null)
      return
    }

    const frameworkId = id

    async function fetchFramework() {
      setLoading(true)
      const { data, error } = await supabase
        .from('post_frameworks')
        .select('*')
        .eq('id', frameworkId)
        .single()

      if (error || !data) {
        setFramework(null)
      } else {
        setFramework(data as PostFramework)
      }
      setLoading(false)
    }

    fetchFramework()
  }, [id])

  return { framework, loading }
}
