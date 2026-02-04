import { useEffect, useState } from 'react'
import { useSearchParams, useNavigate, Link } from 'react-router-dom'
import { Loader2, CheckCircle, AlertCircle } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { supabase } from '@/lib/supabase'
import {
  exchangeCodeForTokens,
  getMemberProfile,
  calculateExpiresAt,
} from '@/services/linkedin'

type CallbackState = 'loading' | 'success' | 'error'

export function LinkedInCallback() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [state, setState] = useState<CallbackState>('loading')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function handleCallback() {
      const code = searchParams.get('code')
      const incomingState = searchParams.get('state')
      const savedState = sessionStorage.getItem('linkedin_oauth_state')

      // Validate params
      if (!code || !incomingState) {
        if (!cancelled) {
          setErrorMessage('Missing authorization code or state parameter from LinkedIn.')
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

      try {
        // Exchange code for tokens
        const tokens = await exchangeCodeForTokens(code)

        // Fetch LinkedIn member profile to get the member ID
        const profile = await getMemberProfile(tokens.access_token)

        // Save connection to Supabase
        const { error: insertError } = await supabase
          .from('linkedin_connections')
          .insert({
            profile_id: user.id,
            linkedin_member_id: profile.sub,
            access_token: tokens.access_token,
            refresh_token: tokens.refresh_token || null,
            token_expires_at: calculateExpiresAt(tokens.expires_in).toISOString(),
            scopes: tokens.scope.split(' '),
            is_active: true,
          })

        if (insertError) {
          throw new Error(`Failed to save connection: ${insertError.message}`)
        }

        // Clear the stored state
        sessionStorage.removeItem('linkedin_oauth_state')

        if (!cancelled) {
          setState('success')
        }

        // Redirect to analytics after a brief moment so the success state is visible
        setTimeout(() => {
          if (!cancelled) navigate('/analytics')
        }, 1500)
      } catch (err) {
        if (!cancelled) {
          setErrorMessage(err instanceof Error ? err.message : 'An unexpected error occurred.')
          setState('error')
        }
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
              to="/analytics"
              className="inline-block mt-6 text-sm text-[#0a66c2] hover:underline"
            >
              Back to Analytics
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
