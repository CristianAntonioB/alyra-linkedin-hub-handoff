// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import type { LinkedInConnectionSafe } from '@/lib/types'
import {
  getAuthorizationUrl,
  generateState,
  isTokenExpired,
  isOAuthConfigured,
  disconnectLinkedInConnection,
  getTeamLinkedInConnection,
  checkTokenHealth,
} from '@/services/linkedin'
import { getLinkedInPublicConfig } from '@/services/linkedin/linkedinAppConfig'

const TOKEN_HEALTH_KEY = 'alyra_token_health_checked'
const TOKEN_HEALTH_FAIL_COUNT_KEY = 'alyra_token_health_fail_count'

interface UseLinkedInConnectionReturn {
  connection: LinkedInConnectionSafe | null
  teamConnection: LinkedInConnectionSafe | null
  isConnected: boolean
  isTeamConnected: boolean
  isExpired: boolean
  isTeamExpired: boolean
  isTokenInvalid: boolean
  isOAuthReady: boolean
  isLoading: boolean
  error: string | null
  connect: () => void
  connectAsTeam: () => void
  disconnect: () => Promise<void>
  disconnectTeam: () => Promise<void>
  refetch: () => Promise<void>
}

export function useLinkedInConnection(): UseLinkedInConnectionReturn {
  const { user } = useAuth()
  const [connection, setConnection] = useState<LinkedInConnectionSafe | null>(null)
  const [teamConnection, setTeamConnection] = useState<LinkedInConnectionSafe | null>(null)
  const [isTokenInvalid, setIsTokenInvalid] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [dbConfig, setDbConfig] = useState<{ clientId: string; redirectUri: string } | null>(null)

  // Fetch DB-stored LinkedIn app config (public: client_id + redirect_uri)
  useEffect(() => {
    let cancelled = false
    getLinkedInPublicConfig().then((cfg) => {
      if (!cancelled && cfg) {
        setDbConfig({ clientId: cfg.client_id, redirectUri: cfg.redirect_uri })
      }
    })
    return () => { cancelled = true }
  }, [])

  // Fetch the current personal connection and team connection
  const fetchConnection = useCallback(async () => {
    if (!user) {
      setConnection(null)
      setTeamConnection(null)
      setIsLoading(false)
      return
    }

    try {
      setIsLoading(true)
      setError(null)

      // Fetch personal connection (non-team)
      const { data: personalData, error: personalError } = await supabase
        .from('linkedin_connections')
        .select('id, profile_id, linkedin_member_id, token_expires_at, scopes, is_active, is_team_connection, created_at, updated_at')
        .eq('profile_id', user.id)
        .eq('is_active', true)
        .eq('is_team_connection', false)
        .maybeSingle()

      if (personalError) {
        throw personalError
      }

      setConnection(personalData as LinkedInConnectionSafe | null)

      // Fetch team connection
      try {
        const teamData = await getTeamLinkedInConnection()
        setTeamConnection(teamData)
      } catch {
        // Team connection fetch can fail if user doesn't have permission - that's ok
        setTeamConnection(null)
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch connection'
      setError(message)
      setConnection(null)
      setTeamConnection(null)
    } finally {
      setIsLoading(false)
    }
  }, [user])

  useEffect(() => {
    fetchConnection()
  }, [fetchConnection])

  // Phase 22: run token health check once per session
  useEffect(() => {
    if (!connection || !connection.is_active) return
    // Only check once per browser session
    if (sessionStorage.getItem(TOKEN_HEALTH_KEY)) return

    const runHealthCheck = async () => {
      sessionStorage.setItem(TOKEN_HEALTH_KEY, '1')
      const health = await checkTokenHealth()

      if (health.healthy) {
        sessionStorage.removeItem(TOKEN_HEALTH_FAIL_COUNT_KEY)
        setIsTokenInvalid(false)
        return
      }

      setIsTokenInvalid(true)
      const shouldDeactivateImmediately =
        health.reason === 'invalid_token'
        || health.reason === 'expired'
        || health.reason === 'missing_connection'

      if (shouldDeactivateImmediately) {
        setIsTokenInvalid(true)
        sessionStorage.removeItem(TOKEN_HEALTH_FAIL_COUNT_KEY)
        await supabase
          .from('linkedin_connections')
          .update({ is_active: false })
          .eq('id', connection.id)
        return
      }

      const failures = Number(sessionStorage.getItem(TOKEN_HEALTH_FAIL_COUNT_KEY) || '0') + 1
      sessionStorage.setItem(TOKEN_HEALTH_FAIL_COUNT_KEY, String(failures))

      // On transient/network failures, require 2 consecutive failures before deactivating.
      if (failures >= 2) {
        await supabase
          .from('linkedin_connections')
          .update({ is_active: false })
          .eq('id', connection.id)
      }
    }

    runHealthCheck()
  }, [connection])

  // Initiate OAuth flow for personal connection
  const connect = useCallback(() => {
    const state = generateState()
    // Store state for verification on callback
    sessionStorage.setItem('linkedin_oauth_state', state)
    sessionStorage.removeItem('linkedin_oauth_team') // Clear team flag

    try {
      const overrides = dbConfig ? { clientId: dbConfig.clientId, redirectUri: dbConfig.redirectUri } : undefined
      const authUrl = getAuthorizationUrl(state, overrides)
      window.location.href = authUrl
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to initiate OAuth'
      setError(message)
    }
  }, [dbConfig])

  // Initiate OAuth flow for team connection
  const connectAsTeam = useCallback(() => {
    const state = generateState()
    // Store state and team flag for verification on callback
    sessionStorage.setItem('linkedin_oauth_state', state)
    sessionStorage.setItem('linkedin_oauth_team', 'true')

    try {
      const overrides = dbConfig ? { clientId: dbConfig.clientId, redirectUri: dbConfig.redirectUri } : undefined
      const authUrl = getAuthorizationUrl(state, overrides)
      window.location.href = authUrl
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to initiate OAuth'
      setError(message)
    }
  }, [dbConfig])

  // Disconnect personal LinkedIn account
  const disconnect = useCallback(async () => {
    if (!user || !connection) return

    try {
      setIsLoading(true)
      setError(null)

      await disconnectLinkedInConnection(connection.id)

      setConnection(null)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to disconnect'
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }, [user, connection])

  // Disconnect team LinkedIn account
  const disconnectTeam = useCallback(async () => {
    if (!user || !teamConnection) return

    try {
      setIsLoading(true)
      setError(null)

      await disconnectLinkedInConnection(teamConnection.id)

      setTeamConnection(null)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to disconnect team account'
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }, [user, teamConnection])

  const isConnected = connection !== null && connection.is_active
  const isTeamConnected = teamConnection !== null && teamConnection.is_active
  const isExpired = connection ? isTokenExpired(connection.token_expires_at) : false
  const isTeamExpired = teamConnection ? isTokenExpired(teamConnection.token_expires_at) : false
  const isOAuthReady = isOAuthConfigured(!!dbConfig)

  return {
    connection,
    teamConnection,
    isConnected,
    isTeamConnected,
    isExpired,
    isTeamExpired,
    isTokenInvalid,
    isOAuthReady,
    isLoading,
    error,
    connect,
    connectAsTeam,
    disconnect,
    disconnectTeam,
    refetch: fetchConnection,
  }
}
