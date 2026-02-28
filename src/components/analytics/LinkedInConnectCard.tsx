// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { Linkedin, CheckCircle, AlertCircle, Loader2, Settings } from 'lucide-react'
import { cn, cardBase } from '@/lib/utils'
import { useLinkedInConnection } from '@/hooks/useLinkedInConnection'
import { isOAuthConfigured, isLinkedInMaintenanceMode } from '@/services/linkedin'
import { formatDistanceToNow } from 'date-fns'

interface LinkedInConnectCardProps {
  className?: string
}

export function LinkedInConnectCard({ className }: LinkedInConnectCardProps) {
  const {
    connection,
    isConnected,
    isExpired,
    isLoading,
    error,
    connect,
    disconnect,
  } = useLinkedInConnection()

  if (!isOAuthConfigured()) {
    const maintenance = isLinkedInMaintenanceMode()

    return (
      <div className={cn('p-6', cardBase, 'bg-gray-50', className)}>
        <div className="flex items-start gap-4">
          <div className="rounded-full bg-gray-200 p-3">
            <Linkedin className="h-6 w-6 text-gray-500" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h3 className="font-medium text-gray-700">LinkedIn Integration</h3>
              <Settings className="h-4 w-4 text-gray-400" />
            </div>
            <p className="mt-1 text-sm text-gray-500">
              {maintenance
                ? 'LinkedIn features are temporarily in maintenance mode while secure server-side auth is being verified.'
                : 'Connecting a LinkedIn account requires OAuth app credentials. An admin will need to configure this before the integration can be activated.'}
            </p>
            <p className="mt-2 text-xs text-gray-400 font-mono">
              Set VITE_LINKEDIN_CLIENT_ID and VITE_LINKEDIN_REDIRECT_URI in .env
            </p>
          </div>
        </div>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className={cn('p-6', cardBase, className)}>
        <div className="flex items-center gap-3">
          <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
          <span className="text-sm text-gray-500">Checking connection...</span>
        </div>
      </div>
    )
  }

  if (isConnected && !isExpired) {
    return (
      <div className={cn('p-6', cardBase, className)}>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-[#0a66c2] p-2">
              <Linkedin className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-medium text-gray-900">LinkedIn Connected</span>
                <CheckCircle className="h-4 w-4 text-green-500" />
              </div>
              <p className="text-sm text-gray-500">
                Connected {connection?.created_at && formatDistanceToNow(new Date(connection.created_at), { addSuffix: true })}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={disconnect}
            className="text-sm text-gray-500 hover:text-red-600 transition-colors"
          >
            Disconnect
          </button>
        </div>
      </div>
    )
  }

  if (isExpired) {
    return (
      <div className={cn('p-6', cardBase, 'border-amber-200 bg-amber-50', className)}>
        <div className="flex items-start gap-3">
          <div className="rounded-full bg-amber-100 p-2">
            <AlertCircle className="h-5 w-5 text-amber-600" />
          </div>
          <div className="flex-1">
            <p className="font-medium text-amber-900">Connection Expired</p>
            <p className="mt-1 text-sm text-amber-700">
              Your LinkedIn connection has expired. Reconnect to sync analytics.
            </p>
            <button
              type="button"
              onClick={connect}
              className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#0a66c2] px-4 py-2 text-sm font-medium text-white hover:bg-[#004182] transition-colors"
            >
              <Linkedin className="h-4 w-4" />
              Reconnect LinkedIn
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Not connected
  return (
    <div className={cn('p-6', cardBase, className)}>
      <div className="flex items-start gap-4">
        <div className="rounded-full bg-gray-100 p-3">
          <Linkedin className="h-6 w-6 text-[#0a66c2]" />
        </div>
        <div className="flex-1">
          <h3 className="font-medium text-gray-900">Connect LinkedIn</h3>
          <p className="mt-1 text-sm text-gray-500">
            Connect your LinkedIn account to automatically sync post analytics including impressions, reactions, and comments.
          </p>

          {error && (
            <p className="mt-2 text-sm text-red-600">{error}</p>
          )}

          <button
            type="button"
            onClick={connect}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#0a66c2] px-4 py-2 text-sm font-medium text-white hover:bg-[#004182] transition-colors"
          >
            <Linkedin className="h-4 w-4" />
            Connect LinkedIn Account
          </button>

          <p className="mt-3 text-xs text-gray-400">
            We'll request read-only access to your post statistics. You can disconnect at any time.
          </p>
        </div>
      </div>
    </div>
  )
}
