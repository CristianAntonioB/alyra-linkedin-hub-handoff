import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import type { LinkedInConnection } from '@/lib/types'
import {
  getAuthorizationUrl,
  generateState,
  isTokenExpired,
} from '@/services/linkedin'

interface UseLinkedInConnectionReturn {
  connection: LinkedInConnection | null
  isConnected: boolean
  isExpired: boolean
  isLoading: boolean
  error: string | null
  connect: () => void
  disconnect: () => Promise<void>
}

export function useLinkedInConnection(): UseLinkedInConnectionReturn {
  const { user } = useAuth()
  const [connection, setConnection] = useState<LinkedInConnection | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Fetch the current connection
  const fetchConnection = useCallback(async () => {
    if (!user) {
      setConnection(null)
      setIsLoading(false)
      return
    }

    try {
      setIsLoading(true)
      setError(null)

      const { data, error: fetchError } = await supabase
        .from('linkedin_connections')
        .select('*')
        .eq('profile_id', user.id)
        .eq('is_active', true)
        .maybeSingle()

      if (fetchError) {
        throw fetchError
      }

      setConnection(data as LinkedInConnection | null)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch connection'
      setError(message)
      setConnection(null)
    } finally {
      setIsLoading(false)
    }
  }, [user])

  useEffect(() => {
    fetchConnection()
  }, [fetchConnection])

  // Initiate OAuth flow
  const connect = useCallback(() => {
    const state = generateState()
    // Store state for verification on callback
    sessionStorage.setItem('linkedin_oauth_state', state)

    try {
      const authUrl = getAuthorizationUrl(state)
      window.location.href = authUrl
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to initiate OAuth'
      setError(message)
    }
  }, [])

  // Disconnect LinkedIn account
  const disconnect = useCallback(async () => {
    if (!user || !connection) return

    try {
      setIsLoading(true)
      setError(null)

      const { error: deleteError } = await supabase
        .from('linkedin_connections')
        .delete()
        .eq('id', connection.id)

      if (deleteError) {
        throw deleteError
      }

      setConnection(null)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to disconnect'
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }, [user, connection])

  const isConnected = connection !== null && connection.is_active
  const isExpired = connection ? isTokenExpired(connection.token_expires_at) : false

  return {
    connection,
    isConnected,
    isExpired,
    isLoading,
    error,
    connect,
    disconnect,
  }
}
