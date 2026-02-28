// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useEffect, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import type { Post, Conversation } from '@/lib/types'

export type PostResult = Pick<Post, 'id' | 'topic' | 'hook' | 'status'>
export type LeadResult = Pick<Conversation, 'id' | 'contact_name' | 'contact_company' | 'stage'>

export function useSearch(query: string) {
  const [postResults, setPostResults] = useState<PostResult[]>([])
  const [leadResults, setLeadResults] = useState<LeadResult[]>([])
  const [loading, setLoading] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout>>()

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)

    const trimmed = query.trim()
    if (!trimmed) {
      setPostResults([])
      setLeadResults([])
      setLoading(false)
      return
    }

    setLoading(true)

    debounceRef.current = setTimeout(async () => {
      const pattern = `%${trimmed}%`

      const [postsRes, leadsRes] = await Promise.all([
        supabase
          .from('posts')
          .select('id, topic, hook, status')
          .or(`topic.ilike.${pattern},hook.ilike.${pattern}`)
          .limit(5),
        supabase
          .from('conversations')
          .select('id, contact_name, contact_company, stage')
          .or(`contact_name.ilike.${pattern},contact_company.ilike.${pattern}`)
          .limit(5),
      ])

      setPostResults(postsRes.data ?? [])
      setLeadResults(leadsRes.data ?? [])
      setLoading(false)
    }, 300)

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [query])

  return { postResults, leadResults, loading }
}
