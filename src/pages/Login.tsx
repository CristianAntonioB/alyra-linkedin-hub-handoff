import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Auth } from '@supabase/auth-ui-react'
import { ThemeSupa } from '@supabase/auth-ui-shared'
import { supabase, isMissingEnvVars } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'

export function Login() {
  const navigate = useNavigate()
  const { user, loading } = useAuth()

  // Show error if Supabase env vars are missing
  if (isMissingEnvVars) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="max-w-md w-full text-center">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6">
            <h1 className="text-xl font-semibold text-red-700 mb-2">Configuration Error</h1>
            <p className="text-red-600 mb-4">
              Missing Supabase environment variables. The app cannot connect to the database.
            </p>
            <p className="text-sm text-gray-600">
              Please ensure <code className="bg-gray-100 px-1 rounded">VITE_SUPABASE_URL</code> and{' '}
              <code className="bg-gray-100 px-1 rounded">VITE_SUPABASE_ANON_KEY</code> are set in Vercel.
            </p>
          </div>
        </div>
      </div>
    )
  }

  useEffect(() => {
    if (user && !loading) {
      navigate('/')
    }
  }, [user, loading, navigate])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin h-8 w-8 border-4 border-primary-500 border-t-transparent rounded-full"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-primary-600">Alyra</h1>
          <p className="text-gray-500 mt-2">LinkedIn Content Hub</p>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-8">
          <Auth
            supabaseClient={supabase}
            appearance={{
              theme: ThemeSupa,
              variables: {
                default: {
                  colors: {
                    brand: '#3b82f6',
                    brandAccent: '#2563eb',
                  },
                },
              },
            }}
            providers={[]}
            redirectTo={window.location.origin}
          />
        </div>

        <p className="text-center text-sm text-gray-500 mt-6">
          Alyra Ventures LinkedIn Operating System
        </p>
      </div>
    </div>
  )
}
