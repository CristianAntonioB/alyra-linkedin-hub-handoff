// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Knowledge Base Hook
 *
 * Fetches knowledge base items with optional filters and sets up
 * a realtime subscription so the list stays in sync across tabs.
 * Also manages per-user favorites.
 */

import { useState, useEffect, useCallback, useMemo } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { fetchKBItems, fetchFavorites, addFavorite, removeFavorite } from '@/services/knowledgeBase'
import type { KnowledgeBaseItem, KBItemType } from '@/lib/types'

export interface KBFilters {
  itemType?: KBItemType
  tags?: string[]
  search?: string
  limit?: number
  offset?: number
}

export function useKnowledgeBase(filters?: KBFilters) {
  const { profile } = useAuth()
  const [items, setItems] = useState<KnowledgeBaseItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set())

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
  }, [filters?.itemType, tagsKey, filters?.search, filters?.limit, filters?.offset])

  const fetchUserFavorites = useCallback(async () => {
    if (!profile?.id) return
    try {
      const ids = await fetchFavorites(profile.id)
      setFavoriteIds(new Set(ids))
    } catch {
      // Non-critical — don't block KB loading
    }
  }, [profile?.id])

  useEffect(() => {
    fetchItems()
  }, [fetchItems])

  useEffect(() => {
    fetchUserFavorites()
  }, [fetchUserFavorites])

  // Realtime subscription — refetch on any change to the table
  useEffect(() => {
    let debounceTimer: ReturnType<typeof setTimeout> | undefined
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
          clearTimeout(debounceTimer)
          debounceTimer = setTimeout(() => {
            fetchItems()
          }, 300)
        }
      )
      .subscribe()

    return () => {
      clearTimeout(debounceTimer)
      supabase.removeChannel(channel)
    }
  }, [fetchItems])

  const toggleFavorite = useCallback(
    async (itemId: string) => {
      if (!profile?.id) return
      const isFav = favoriteIds.has(itemId)

      // Optimistic update
      setFavoriteIds((prev) => {
        const next = new Set(prev)
        if (isFav) {
          next.delete(itemId)
        } else {
          next.add(itemId)
        }
        return next
      })

      try {
        if (isFav) {
          await removeFavorite(profile.id, itemId)
        } else {
          await addFavorite(profile.id, itemId)
        }
      } catch {
        // Revert optimistic update on failure
        setFavoriteIds((prev) => {
          const next = new Set(prev)
          if (isFav) {
            next.add(itemId)
          } else {
            next.delete(itemId)
          }
          return next
        })
      }
    },
    [profile?.id, favoriteIds]
  )

  return { items, loading, error, refetch: fetchItems, favoriteIds, toggleFavorite }
}
