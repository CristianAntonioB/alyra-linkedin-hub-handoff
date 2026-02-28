// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Token Refresh Hook (Phase 5)
 *
 * Automatically refreshes LinkedIn OAuth tokens before they expire.
 * Runs in the background and updates the token in the database.
 */

import { useEffect, useCallback, useRef } from 'react'
import { useLinkedInConnection } from './useLinkedInConnection'
import { refreshAccessToken, isTokenExpired } from '@/services/linkedin'

const REFRESH_CHECK_INTERVAL = 5 * 60 * 1000 // Check every 5 minutes

export function useTokenRefresh() {
  const { connection, isConnected, refetch } = useLinkedInConnection()
  const refreshingRef = useRef(false)

  const refreshTokenIfNeeded = useCallback(async () => {
    if (!connection || !isConnected || refreshingRef.current) return

    // Check if token is expired or about to expire (5 minute buffer built into isTokenExpired)
    if (!isTokenExpired(connection.token_expires_at)) return

    refreshingRef.current = true

    try {
      await refreshAccessToken()
      await refetch()
    } catch (error) {
      console.error('Failed to refresh LinkedIn token:', error)
    } finally {
      refreshingRef.current = false
    }
  }, [connection, isConnected, refetch])

  useEffect(() => {
    if (!isConnected) return

    // Check immediately on mount
    refreshTokenIfNeeded()

    // Set up interval to check periodically
    const interval = setInterval(refreshTokenIfNeeded, REFRESH_CHECK_INTERVAL)

    return () => clearInterval(interval)
  }, [isConnected, refreshTokenIfNeeded])

  return {
    refreshTokenIfNeeded,
  }
}
