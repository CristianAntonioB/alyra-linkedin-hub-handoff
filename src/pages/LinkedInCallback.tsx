// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useEffect, useRef, useState } from 'react'
import { useSearchParams, useNavigate, Link } from 'react-router-dom'
import { Loader2, CheckCircle, AlertCircle } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import {
  exchangeCodeForTokens,
  exchangeCodeForTeamTokens,
} from '@/services/linkedin'

type CallbackState = 'loading' | 'success' | 'error'

export function LinkedInCallback() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [state, setState] = useState<CallbackState>('loading')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isTeamConnection, setIsTeamConnection] = useState(false)
  const processedRef = useRef(false)

  useEffect(() => {
    let cancelled = false

    async function handleCallback() {
      // Prevent duplicate execution in React StrictMode
      if (processedRef.current) return
      processedRef.current = true

      const code = searchParams.get('code')
      const incomingState = searchParams.get('state')
      const savedState = sessionStorage.getItem('linkedin_oauth_state')

      // Check for LinkedIn error parameters (sent on some failures like user-denied consent)
      const linkedInError = searchParams.get('error')
      const linkedInErrorDesc = searchParams.get('error_description')

      // Validate params
      if (!code || !incomingState) {
        if (!cancelled) {
          if (linkedInError) {
            setErrorMessage(
              `LinkedIn rejected the request: ${linkedInErrorDesc || linkedInError}. ` +
              'Check that your LinkedIn app has the required products enabled ' +
              '(Share on LinkedIn, Sign In with LinkedIn using OpenID Connect) in the LinkedIn Developer Portal.'
            )
          } else {
            setErrorMessage(
              'LinkedIn did not return an authorization code. This usually means LinkedIn rejected the request. ' +
              'Verify in the LinkedIn Developer Portal that your app has "Share on LinkedIn" and ' +
              '"Sign In with LinkedIn using OpenID Connect" products approved, and that the Redirect URI matches exactly.'
            )
          }
          setState('error')
        }
        return
      }

      // Validate CSRF state
      if (incomingState !== savedState) {
        if (!cancelled) {
          setErrorMessage('State mismatch — possible CSRF attack. Please try connecting again.')
          setState('error')
        }
        return
      }

      if (!user) {
        if (!cancelled) {
          setErrorMessage('You must be logged in to connect your LinkedIn account.')
          setState('error')
        }
        return
      }

      // Capture team flag before the exchange
      const isTeam = sessionStorage.getItem('linkedin_oauth_team') === 'true'
      if (!cancelled) setIsTeamConnection(isTeam)

      try {
        // Exchange code for tokens and store connection server-side
        if (isTeam) {
          await exchangeCodeForTeamTokens(code)
        } else {
          await exchangeCodeForTokens(code)
        }

        if (!cancelled) {
          setState('success')
        }

        // Redirect to settings (for team) or analytics (for personal) after a brief moment
        const redirectTo = isTeam ? '/settings' : '/analytics'
        setTimeout(() => {
          if (!cancelled) navigate(redirectTo)
        }, 1500)
      } catch (err) {
        if (!cancelled) {
          setErrorMessage(err instanceof Error ? err.message : 'An unexpected error occurred.')
          setState('error')
        }
      } finally {
        // Clean up sessionStorage and strip URL params to prevent code reuse on reload
        sessionStorage.removeItem('linkedin_oauth_state')
        sessionStorage.removeItem('linkedin_oauth_team')
        window.history.replaceState({}, '', window.location.pathname)
      }
    }

    handleCallback()

    return () => {
      cancelled = true
    }
  }, [searchParams, user, navigate])

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full text-center">
        {state === 'loading' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
            <Loader2 className="h-10 w-10 animate-spin text-[#0a66c2] mx-auto mb-4" />
            <p className="text-gray-600 font-medium">Connecting your LinkedIn account...</p>
            <p className="text-sm text-gray-400 mt-1">This should only take a moment.</p>
          </div>
        )}

        {state === 'success' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
            <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
            <p className="text-gray-800 font-semibold text-lg">LinkedIn Connected!</p>
            <p className="text-sm text-gray-500 mt-1">Redirecting to Analytics...</p>
          </div>
        )}

        {state === 'error' && (
          <div className="bg-white rounded-xl shadow-sm border border-red-200 p-8">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <p className="text-gray-800 font-semibold text-lg">Connection Failed</p>
            <p className="text-sm text-red-600 mt-2">{errorMessage}</p>
            <Link
              to={isTeamConnection ? '/settings' : '/analytics'}
              className="inline-block mt-6 text-sm text-[#0a66c2] hover:underline"
            >
              Back to {isTeamConnection ? 'Settings' : 'Analytics'}
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
