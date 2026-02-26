/* eslint-disable react-refresh/only-export-components */
import { lazy, Suspense, type ReactNode } from 'react'
import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { AppLayout } from '@/components/layout/AppLayout'
import { ErrorBoundary } from '@/components/common/ErrorBoundary'
import { supabaseUrlForDebug, isMissingEnvVars } from '@/lib/supabase'

const Login = lazy(() => import('@/pages/Login').then((module) => ({ default: module.Login })))
const Dashboard = lazy(() =>
  import('@/pages/Dashboard').then((module) => ({ default: module.Dashboard }))
)
const ContentCalendar = lazy(() =>
  import('@/pages/ContentCalendar').then((module) => ({ default: module.ContentCalendar }))
)
const NextSevenDays = lazy(() =>
  import('@/pages/NextSevenDays').then((module) => ({ default: module.NextSevenDays }))
)
const PostDetailPage = lazy(() =>
  import('@/pages/PostDetail').then((module) => ({ default: module.PostDetailPage }))
)
const CreatePost = lazy(() =>
  import('@/pages/CreatePost').then((module) => ({ default: module.CreatePost }))
)
const EditPost = lazy(() =>
  import('@/pages/EditPost').then((module) => ({ default: module.EditPost }))
)
const GrowthLoop = lazy(() =>
  import('@/pages/GrowthLoop').then((module) => ({ default: module.GrowthLoop }))
)
const Analytics = lazy(() =>
  import('@/pages/Analytics').then((module) => ({ default: module.Analytics }))
)
const LinkedInCallback = lazy(() =>
  import('@/pages/LinkedInCallback').then((module) => ({ default: module.LinkedInCallback }))
)

const Leads = lazy(() =>
  import('@/pages/Leads').then((module) => ({ default: module.Leads }))
)
const LeadDetail = lazy(() =>
  import('@/pages/LeadDetail').then((module) => ({ default: module.LeadDetail }))
)
const Repurpose = lazy(() =>
  import('@/pages/Repurpose').then((module) => ({ default: module.Repurpose }))
)
const ContentTools = lazy(() =>
  import('@/pages/ContentTools').then((module) => ({ default: module.ContentTools }))
)
const KnowledgeBase = lazy(() =>
  import('@/pages/KnowledgeBase').then((module) => ({ default: module.KnowledgeBase }))
)

const AuditLog = lazy(() =>
  import('@/pages/AuditLog').then((module) => ({ default: module.AuditLog }))
)

const Settings = lazy(() =>
  import('@/pages/Settings').then((module) => ({ default: module.Settings }))
)

const NotFound = lazy(() =>
  import('@/pages/NotFound').then((module) => ({ default: module.NotFound }))
)

const Onboarding = lazy(() =>
  import('@/pages/Onboarding').then((module) => ({ default: module.Onboarding }))
)

const AccessDenied = lazy(() =>
  import('@/components/common/AccessDenied').then((module) => ({ default: module.AccessDenied }))
)

const AccountDeactivated = lazy(() =>
  import('@/components/common/AccountDeactivated').then((module) => ({ default: module.AccountDeactivated }))
)

function RouteLoadingState() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="animate-spin h-8 w-8 border-4 border-primary-500 border-t-transparent rounded-full"></div>
    </div>
  )
}

function SuspenseWrapper({ children }: { children: ReactNode }) {
  return <Suspense fallback={<RouteLoadingState />}>{children}</Suspense>
}

function ProtectedOnboardingRoute() {
  const { user, profile, loading, accessDenied, accountDeactivated } = useAuth()

  if (loading) {
    return <RouteLoadingState />
  }
  if (!user) {
    return <Navigate to="/login" replace />
  }
  if (accessDenied) {
    return <SuspenseWrapper><AccessDenied /></SuspenseWrapper>
  }
  if (accountDeactivated) {
    return <SuspenseWrapper><AccountDeactivated /></SuspenseWrapper>
  }
  // Wait for profile to load before deciding
  if (!profile) {
    return <RouteLoadingState />
  }

  return <SuspenseWrapper><Onboarding /></SuspenseWrapper>
}

function ProtectedLayout() {
  const { user, profile, loading, error, accessDenied, accountDeactivated } = useAuth()

  if (loading) {
    return <RouteLoadingState />
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="max-w-md w-full text-center">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6">
            <h1 className="text-xl font-semibold text-red-700 mb-2">Connection Error</h1>
            <p className="text-red-600 mb-4">{error}</p>
            <p className="text-xs text-gray-500 mb-4 font-mono break-all">
              Debug: URL={supabaseUrlForDebug}, Missing={String(isMissingEnvVars)}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="bg-primary-500 text-white px-4 py-2 rounded hover:bg-primary-600"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (accessDenied) {
    return <SuspenseWrapper><AccessDenied /></SuspenseWrapper>
  }

  if (accountDeactivated) {
    return <SuspenseWrapper><AccountDeactivated /></SuspenseWrapper>
  }

  // Redirect to onboarding if not completed (wait for profile to load first)
  if (profile && !profile.onboarding_completed) {
    return <Navigate to="/onboarding" replace />
  }

  return (
    <ErrorBoundary>
      <AppLayout>
        <Outlet />
      </AppLayout>
    </ErrorBoundary>
  )
}

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <SuspenseWrapper><Login /></SuspenseWrapper>,
  },
  {
    path: '/onboarding',
    element: <ProtectedOnboardingRoute />,
  },
  {
    element: <ProtectedLayout />,
    children: [
      { path: '/', element: <SuspenseWrapper><Dashboard /></SuspenseWrapper> },
      { path: '/calendar', element: <SuspenseWrapper><ContentCalendar /></SuspenseWrapper> },
      { path: '/next-7-days', element: <SuspenseWrapper><NextSevenDays /></SuspenseWrapper> },
      { path: '/posts/new', element: <SuspenseWrapper><CreatePost /></SuspenseWrapper> },
      { path: '/posts/:id', element: <SuspenseWrapper><PostDetailPage /></SuspenseWrapper> },
      { path: '/posts/:id/edit', element: <SuspenseWrapper><EditPost /></SuspenseWrapper> },
      { path: '/growth-loop', element: <SuspenseWrapper><GrowthLoop /></SuspenseWrapper> },
      { path: '/analytics', element: <SuspenseWrapper><Analytics /></SuspenseWrapper> },
      { path: '/auth/linkedin/callback', element: <SuspenseWrapper><LinkedInCallback /></SuspenseWrapper> },
      { path: '/leads', element: <SuspenseWrapper><Leads /></SuspenseWrapper> },
      { path: '/leads/:id', element: <SuspenseWrapper><LeadDetail /></SuspenseWrapper> },
      { path: '/repurpose', element: <SuspenseWrapper><Repurpose /></SuspenseWrapper> },
      { path: '/content-tools', element: <SuspenseWrapper><ContentTools /></SuspenseWrapper> },
      { path: '/knowledge-base', element: <SuspenseWrapper><KnowledgeBase /></SuspenseWrapper> },
      { path: '/audit', element: <SuspenseWrapper><AuditLog /></SuspenseWrapper> },
      { path: '/settings', element: <SuspenseWrapper><Settings /></SuspenseWrapper> },
    ],
  },
  { path: '*', element: <SuspenseWrapper><NotFound /></SuspenseWrapper> },
])
