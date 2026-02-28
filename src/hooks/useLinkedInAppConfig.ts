// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Hook for managing LinkedIn App Configuration (Client ID, Secret, Redirect URI).
 *
 * - Fetches the current config on mount
 * - Exposes `isConfigured` for conditional UI rendering
 * - Provides `save()` for admin/founder to upsert credentials
 */

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/hooks/useAuth'
import {
  getLinkedInAppConfig,
  saveLinkedInAppConfig,
  type LinkedInAppConfig,
} from '@/services/linkedin/linkedinAppConfig'

interface UseLinkedInAppConfigReturn {
  config: LinkedInAppConfig | null
  isConfigured: boolean
  isLoading: boolean
  hasExistingSecret: boolean
  save: (values: { client_id: string; client_secret: string; redirect_uri: string }) => Promise<boolean>
  message: { type: 'success' | 'error'; text: string } | null
}

export function useLinkedInAppConfig(): UseLinkedInAppConfigReturn {
  const { user } = useAuth()
  const [config, setConfig] = useState<LinkedInAppConfig | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const data = await getLinkedInAppConfig()
        if (!cancelled) setConfig(data)
      } catch {
        // Admin/founder RLS may block — that's fine
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    load()
    return () => { cancelled = true }
  }, [])

  const save = useCallback(async (values: { client_id: string; client_secret: string; redirect_uri: string }) => {
    if (!user?.id) return false

    setMessage(null)

    const success = await saveLinkedInAppConfig({
      client_id: values.client_id,
      client_secret_encrypted: values.client_secret,
      redirect_uri: values.redirect_uri,
      configured_by: user.id,
    })

    if (success) {
      setMessage({ type: 'success', text: 'LinkedIn API credentials saved.' })
      // Refetch to update local state
      const data = await getLinkedInAppConfig()
      setConfig(data)
    } else {
      setMessage({ type: 'error', text: 'Failed to save LinkedIn API credentials.' })
    }

    return success
  }, [user?.id])

  const isConfigured = config !== null && !!config.client_id
  const hasExistingSecret = config !== null && !!config.client_secret_encrypted

  return {
    config,
    isConfigured,
    isLoading,
    hasExistingSecret,
    save,
    message,
  }
}
