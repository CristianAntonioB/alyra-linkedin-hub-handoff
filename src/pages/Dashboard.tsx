import { Calendar, Clock, AlertTriangle } from 'lucide-react'
import { PageContainer } from '@/components/layout/PageContainer'
import { DashboardHero } from '@/components/dashboard/DashboardHero'
import { StatsCard } from '@/components/dashboard/StatsCard'
import { AtRiskAlert } from '@/components/dashboard/AtRiskAlert'
import { QuickActions } from '@/components/dashboard/QuickActions'
import { RecentActivity } from '@/components/dashboard/RecentActivity'
import { WeekPreview } from '@/components/dashboard/WeekPreview'
import { PerformanceSnapshot } from '@/components/dashboard/PerformanceSnapshot'
import { useDashboardStats, useDashboardTrends, usePosts } from '@/hooks/usePosts'
import { useAuth } from '@/hooks/useAuth'
import { cn, cardBase } from '@/lib/utils'
import { format } from 'date-fns'

export function Dashboard() {
  const { profile, canCreatePost, canApprovePost } = useAuth()
  const { stats, loading } = useDashboardStats()
  const trends = useDashboardTrends()
  const { posts } = usePosts({})

  const today = format(new Date(), 'yyyy-MM-dd')
  const todaysPosts = posts.filter((p) => p.post_date === today)

  return (
    <PageContainer title="Dashboard" subtitle="">
      <div className="space-y-6">
        {/* Command Center Hero */}
        <DashboardHero
          firstName={profile?.name?.split(' ')[0] || 'User'}
          stats={stats}
          loading={loading}
          todaysPosts={todaysPosts}
          canCreatePost={canCreatePost}
          canApprovePost={canApprovePost}
        />

        {/* At Risk Alert */}
        {!loading && stats.atRiskCount > 0 && (
          <AtRiskAlert count={stats.atRiskCount} />
        )}

        {/* Stats Cards with Trends */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="animate-fade-in" style={{ animationDelay: '150ms' }}>
            <StatsCard
              title="Next 7 Days"
              value={loading ? 0 : stats.next7DaysCount}
              icon={Calendar}
              href="/next-7-days"
              trend={trends.next7Days}
            />
          </div>
          <div className="animate-fade-in" style={{ animationDelay: '225ms' }}>
            <StatsCard
              title="Awaiting Approval"
              value={loading ? 0 : stats.awaitingApprovalCount}
              icon={Clock}
              href="/calendar?status=Review"
              variant="warning"
              trend={trends.awaitingApproval}
            />
          </div>
          <div className="animate-fade-in" style={{ animationDelay: '300ms' }}>
            <StatsCard
              title="At Risk"
              value={loading ? 0 : stats.atRiskCount}
              icon={AlertTriangle}
              href="/next-7-days"
              variant="danger"
              trend={trends.atRisk}
            />
          </div>
        </div>

        {/* Week Preview + Performance Snapshot */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="animate-fade-in" style={{ animationDelay: '350ms' }}>
            <WeekPreview />
          </div>
          <div className="animate-fade-in" style={{ animationDelay: '400ms' }}>
            <PerformanceSnapshot />
          </div>
        </div>

        {/* Quick Actions + Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className={cn(cardBase, 'p-6 animate-fade-in')} style={{ animationDelay: '450ms' }}>
            <h3 className="text-lg font-semibold tracking-tight text-gray-900 mb-4">Quick Actions</h3>
            <QuickActions />
          </div>
          <div className="animate-fade-in" style={{ animationDelay: '500ms' }}>
            <RecentActivity />
          </div>
        </div>
      </div>
    </PageContainer>
  )
}
