/**
 * Knowledge Base Hook
 *
 * Fetches knowledge base items with optional filters and sets up
 * a realtime subscription so the list stays in sync across tabs.
 */

import { useState, useEffect, useCallback, useMemo } from 'react'
import { supabase } from '@/lib/supabase'
import { fetchKBItems } from '@/services/knowledgeBase'
import type { KnowledgeBaseItem, KBItemType } from '@/lib/types'

export interface KBFilters {
  itemType?: KBItemType
  tags?: string[]
  search?: string
}

export function useKnowledgeBase(filters?: KBFilters) {
  const [items, setItems] = useState<KnowledgeBaseItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Stabilise tags so array identity changes don't cause spurious refetches
  const tagsKey = useMemo(() => JSON.stringify(filters?.tags ?? []), [filters?.tags])

  const fetchItems = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const data = await fetchKBItems(filters)
      setItems(data)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch knowledge base items'
      setError(message)
      setItems([])
    } finally {
      setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters?.itemType, tagsKey, filters?.search])

  useEffect(() => {
    fetchItems()
  }, [fetchItems])

  // Realtime subscription — refetch on any change to the table
  useEffect(() => {
    const channel = supabase
      .channel('kb-items-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'knowledge_base_items',
        },
        () => {
          fetchItems()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [fetchItems])

  return { items, loading, error, refetch: fetchItems }
}
