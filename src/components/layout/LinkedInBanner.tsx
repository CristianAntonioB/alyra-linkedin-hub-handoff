// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * LinkedIn Connection Banner (Phase 22)
 *
 * Shows a dismissible warning banner when the LinkedIn token is invalid or expired.
 * Prompts the user to reconnect.
 */

import { useState } from 'react'
import { AlertTriangle, X, Link as LinkIcon } from 'lucide-react'
import { useLinkedInConnection } from '@/hooks/useLinkedInConnection'

export function LinkedInBanner() {
  const { isConnected, isExpired, isTokenInvalid, connect } = useLinkedInConnection()
  const [dismissed, setDismissed] = useState(false)

  // Only show when there's a problem
  const showBanner = !dismissed && (isTokenInvalid || (isConnected && isExpired))

  if (!showBanner) return null

  return (
    <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-amber-800">
          <AlertTriangle className="h-4 w-4 flex-shrink-0" />
          <span>
            {isTokenInvalid
              ? 'LinkedIn connection lost — your token is no longer valid.'
              : 'LinkedIn token has expired.'}
            {' '}
            <button
              onClick={connect}
              className="inline-flex items-center gap-1 font-medium text-amber-900 underline hover:text-amber-700"
            >
              <LinkIcon className="h-3.5 w-3.5" />
              Reconnect
            </button>
          </span>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="text-amber-600 hover:text-amber-800"
          aria-label="Dismiss banner"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
