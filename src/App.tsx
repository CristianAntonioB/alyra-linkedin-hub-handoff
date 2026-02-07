import { lazy, Suspense, type ReactNode } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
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
  import('@/pages/PostDetailPage').then((module) => ({ default: module.PostDetailPage }))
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

// Phase 5 pages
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

// Phase 7 pages
const AuditLog = lazy(() =>
  import('@/pages/AuditLog').then((module) => ({ default: module.AuditLog }))
)

// Phase 8 pages
const Settings = lazy(() =>
  import('@/pages/Settings').then((module) => ({ default: module.Settings }))
)

// Phase 15 pages
const NotFound = lazy(() =>
  import('@/pages/NotFound').then((module) => ({ default: module.NotFound }))
)

function RouteLoadingState() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="animate-spin h-8 w-8 border-4 border-primary-500 border-t-transparent rounded-full"></div>
    </div>
  )
}

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading, error } = useAuth()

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

  return (
    <ErrorBoundary>
      <AppLayout>{children}</AppLayout>
    </ErrorBoundary>
  )
}

function App() {
  return (
    <Suspense fallback={<RouteLoadingState />}>
      <Routes>
        {/* Public route */}
        <Route path="/login" element={<Login />} />

        {/* Protected routes */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/calendar"
          element={
            <ProtectedRoute>
              <ContentCalendar />
            </ProtectedRoute>
          }
        />
        <Route
          path="/next-7-days"
          element={
            <ProtectedRoute>
              <NextSevenDays />
            </ProtectedRoute>
          }
        />
        <Route
          path="/posts/new"
          element={
            <ProtectedRoute>
              <CreatePost />
            </ProtectedRoute>
          }
        />
        <Route
          path="/posts/:id"
          element={
            <ProtectedRoute>
              <PostDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/posts/:id/edit"
          element={
            <ProtectedRoute>
              <EditPost />
            </ProtectedRoute>
          }
        />
        <Route
          path="/growth-loop"
          element={
            <ProtectedRoute>
              <GrowthLoop />
            </ProtectedRoute>
          }
        />
        <Route
          path="/analytics"
          element={
            <ProtectedRoute>
              <Analytics />
            </ProtectedRoute>
          }
        />

        {/* LinkedIn OAuth callback */}
        <Route
          path="/auth/linkedin/callback"
          element={
            <ProtectedRoute>
              <LinkedInCallback />
            </ProtectedRoute>
          }
        />

        {/* Phase 5 routes */}
        <Route
          path="/leads"
          element={
            <ProtectedRoute>
              <Leads />
            </ProtectedRoute>
          }
        />
        <Route
          path="/leads/:id"
          element={
            <ProtectedRoute>
              <LeadDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="/repurpose"
          element={
            <ProtectedRoute>
              <Repurpose />
            </ProtectedRoute>
          }
        />
        <Route
          path="/content-tools"
          element={
            <ProtectedRoute>
              <ContentTools />
            </ProtectedRoute>
          }
        />

        {/* Knowledge Base */}
        <Route
          path="/knowledge-base"
          element={
            <ProtectedRoute>
              <KnowledgeBase />
            </ProtectedRoute>
          }
        />

        {/* Phase 7 routes */}
        <Route
          path="/audit"
          element={
            <ProtectedRoute>
              <AuditLog />
            </ProtectedRoute>
          }
        />

        {/* Phase 8 routes */}
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <Settings />
            </ProtectedRoute>
          }
        />

        {/* Catch all - 404 page */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  )
}

export default App
