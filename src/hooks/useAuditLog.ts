// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import type { AuditLogEntryWithActor, AuditLogFilters } from '@/lib/types'

const PAGE_SIZE = 50

export function useAuditLog(filters?: AuditLogFilters, page = 0) {
  const [entries, setEntries] = useState<AuditLogEntryWithActor[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(false)

  const fetchEntries = useCallback(async () => {
    setLoading(true)
    setError(null)

    let query = supabase
      .from('audit_log')
      .select('*, actor:profiles(*)')
      .order('created_at', { ascending: false })
      .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)

    if (filters?.tableName) {
      query = query.eq('table_name', filters.tableName)
    }
    if (filters?.action) {
      query = query.eq('action', filters.action)
    }
    if (filters?.actorId) {
      query = query.eq('actor_id', filters.actorId)
    }
    if (filters?.dateFrom) {
      query = query.gte('created_at', filters.dateFrom)
    }
    if (filters?.dateTo) {
      query = query.lte('created_at', filters.dateTo + 'T23:59:59.999Z')
    }

    const { data, error: fetchError } = await query

    if (fetchError) {
      setError(fetchError.message)
      setEntries([])
    } else {
      setEntries(data as AuditLogEntryWithActor[])
      setHasMore(data.length === PAGE_SIZE)
    }
    setLoading(false)
  }, [filters?.tableName, filters?.action, filters?.actorId, filters?.dateFrom, filters?.dateTo, page])

  useEffect(() => {
    fetchEntries()
  }, [fetchEntries])

  return { entries, loading, error, hasMore }
}
