import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Auth } from '@supabase/auth-ui-react'
import { ThemeSupa } from '@supabase/auth-ui-shared'
import { supabase, isMissingEnvVars } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { useBranding } from '@/hooks/useBranding'
import { Calendar, Users, TrendingUp, Shield } from 'lucide-react'

const features = [
  {
    icon: Calendar,
    title: 'Plan & Schedule',
    description: 'Organize your LinkedIn content calendar effortlessly',
  },
  {
    icon: Users,
    title: 'Team Collaboration',
    description: 'Work together seamlessly with your content team',
  },
  {
    icon: TrendingUp,
    title: 'Track Performance',
    description: 'Monitor engagement and optimize your reach',
  },
  {
    icon: Shield,
    title: 'Approval Workflows',
    description: 'Secure review process before publishing',
  },
]

export function Login() {
  const navigate = useNavigate()
  const { user, loading } = useAuth()
  const { appName, tagline, footerText, logoUrl } = useBranding()

  useEffect(() => {
    if (user && !loading) {
      navigate('/')
    }
  }, [user, loading, navigate])

  // Show error if Supabase env vars are missing
  if (isMissingEnvVars) {
    return (
      <div className="min-h-screen flex">
        {/* Left Panel - Brand (hidden on error for simplicity) */}
        <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary-600 via-primary-700 to-purple-700 p-12 flex-col justify-center items-center">
          <div className="text-center">
            {logoUrl ? (
              <img src={logoUrl} alt={appName} className="h-12 max-w-[200px] object-contain mx-auto mb-2" />
            ) : (
              <h1 className="text-4xl font-bold text-white mb-2">{appName}</h1>
            )}
            <p className="text-primary-100">{tagline}</p>
          </div>
        </div>

        {/* Right Panel - Error */}
        <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-white">
          <div className="max-w-md w-full">
            <div className="lg:hidden text-center mb-8">
              {logoUrl ? (
                <img src={logoUrl} alt={appName} className="h-10 max-w-[180px] object-contain mx-auto mb-1" />
              ) : (
                <h1 className="text-3xl font-bold text-primary-600">{appName}</h1>
              )}
              <p className="text-gray-500 mt-1">{tagline}</p>
            </div>
            <div className="bg-red-50 border border-red-200 rounded-xl p-6">
              <h2 className="text-xl font-semibold text-red-700 mb-2">Configuration Error</h2>
              <p className="text-red-600 mb-4">
                Missing Supabase environment variables. The app cannot connect to the database.
              </p>
              <p className="text-sm text-gray-600">
                Please ensure <code className="bg-gray-100 px-1.5 py-0.5 rounded text-sm">VITE_SUPABASE_URL</code> and{' '}
                <code className="bg-gray-100 px-1.5 py-0.5 rounded text-sm">VITE_SUPABASE_ANON_KEY</code> are set.
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen flex">
        {/* Left Panel - Brand */}
        <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary-600 via-primary-700 to-purple-700 p-12 flex-col justify-center items-center">
          <div className="text-center">
            {logoUrl ? (
              <img src={logoUrl} alt={appName} className="h-12 max-w-[200px] object-contain mx-auto mb-2" />
            ) : (
              <h1 className="text-4xl font-bold text-white mb-2">{appName}</h1>
            )}
            <p className="text-primary-100">{tagline}</p>
          </div>
        </div>

        {/* Right Panel - Loading */}
        <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-white">
          <div className="animate-spin h-8 w-8 border-4 border-primary-500 border-t-transparent rounded-full"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Brand */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary-600 via-primary-700 to-purple-700 p-12 flex-col justify-between relative overflow-hidden">
        {/* Decorative circles */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />

        {/* Logo & Tagline */}
        <div className="relative z-10">
          {logoUrl ? (
            <img src={logoUrl} alt={appName} className="h-12 max-w-[200px] object-contain mb-2" />
          ) : (
            <h1 className="text-4xl font-bold text-white mb-2">{appName}</h1>
          )}
          <p className="text-primary-100 text-lg">{tagline}</p>
        </div>

        {/* Features */}
        <div className="relative z-10 space-y-6">
          {features.map((feature) => (
            <div key={feature.title} className="flex items-start gap-4">
              <div className="flex-shrink-0 w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center">
                <feature.icon className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-white font-medium">{feature.title}</h3>
                <p className="text-primary-100 text-sm">{feature.description}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="relative z-10">
          <p className="text-primary-200 text-sm">
            {footerText}
          </p>
        </div>
      </div>

      {/* Right Panel - Auth */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-8 bg-surface-base">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden text-center mb-8">
            {logoUrl ? (
              <img src={logoUrl} alt={appName} className="h-10 max-w-[180px] object-contain mx-auto mb-1" />
            ) : (
              <h1 className="text-3xl font-bold text-primary-600">{appName}</h1>
            )}
            <p className="text-gray-500 mt-1">{tagline}</p>
          </div>

          {/* Welcome Header */}
          <div className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900">Welcome back</h2>
            <p className="text-gray-500 mt-1">Sign in to your account to continue</p>
          </div>

          {/* Auth Form */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-card p-6 sm:p-8">
            <Auth
              supabaseClient={supabase}
              appearance={{
                theme: ThemeSupa,
                variables: {
                  default: {
                    colors: {
                      brand: '#3b82f6',
                      brandAccent: '#2563eb',
                      inputBackground: '#ffffff',
                      inputText: '#1f2937',
                      inputBorder: '#e5e7eb',
                      inputBorderFocus: '#3b82f6',
                      inputBorderHover: '#d1d5db',
                    },
                    radii: {
                      borderRadiusButton: '12px',
                      inputBorderRadius: '12px',
                    },
                    fonts: {
                      bodyFontFamily: 'Inter, system-ui, sans-serif',
                      inputFontFamily: 'Inter, system-ui, sans-serif',
                    },
                  },
                },
                className: {
                  container: 'auth-container',
                  button: 'auth-button',
                  input: 'auth-input',
                },
              }}
              providers={[]}
              redirectTo={window.location.origin}
            />
          </div>

          {/* Mobile Footer */}
          <p className="lg:hidden text-center text-sm text-gray-400 mt-6">
            {footerText}
          </p>
        </div>
      </div>
    </div>
  )
}
