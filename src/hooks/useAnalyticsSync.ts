// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useCallback, useEffect } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { useLinkedInConnection } from './useLinkedInConnection'
import {
  isOAuthConfigured,
  syncAllPostAnalytics,
  getLastSyncTime,
  type SyncResult,
} from '@/services/linkedin'

type SyncStatus = 'idle' | 'syncing' | 'completed' | 'failed'

interface UseAnalyticsSyncReturn {
  lastSync: Date | null
  isSyncing: boolean
  syncStatus: SyncStatus
  syncResult: SyncResult | null
  error: string | null
  triggerSync: () => Promise<void>
  canSync: boolean
}

export function useAnalyticsSync(): UseAnalyticsSyncReturn {
  const { user } = useAuth()
  const { connection, isConnected, isExpired } = useLinkedInConnection()
  const oauthConfigured = isOAuthConfigured()

  const [lastSync, setLastSync] = useState<Date | null>(null)
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle')
  const [syncResult, setSyncResult] = useState<SyncResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Fetch last sync time on mount
  useEffect(() => {
    const fetchLastSync = async () => {
      if (!user) return

      const lastSyncTime = await getLastSyncTime(user.id)
      setLastSync(lastSyncTime)
    }

    fetchLastSync()
  }, [user])

  // Trigger a full sync
  const triggerSync = useCallback(async () => {
    if (!oauthConfigured) {
      setError('LinkedIn integration is currently unavailable')
      return
    }

    if (!user || !connection || !isConnected || isExpired) {
      setError('LinkedIn connection required for sync')
      return
    }

    setSyncStatus('syncing')
    setError(null)
    setSyncResult(null)

    try {
      const result = await syncAllPostAnalytics()

      setSyncResult(result)
      setSyncStatus(result.success ? 'completed' : 'failed')

      if (result.success) {
        setLastSync(new Date())
      } else if (result.errors.length > 0) {
        setError(result.errors[0])
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sync failed'
      setError(message)
      setSyncStatus('failed')
    }
  }, [oauthConfigured, user, connection, isConnected, isExpired])

  const canSync = oauthConfigured && isConnected && !isExpired && syncStatus !== 'syncing'
  const isSyncing = syncStatus === 'syncing'

  return {
    lastSync,
    isSyncing,
    syncStatus,
    syncResult,
    error,
    triggerSync,
    canSync,
  }
}
