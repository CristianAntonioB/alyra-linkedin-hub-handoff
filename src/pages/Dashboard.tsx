import { Calendar, Clock, AlertTriangle } from 'lucide-react'
import { PageContainer } from '@/components/layout/PageContainer'
import { StatsCard } from '@/components/dashboard/StatsCard'
import { AtRiskAlert } from '@/components/dashboard/AtRiskAlert'
import { QuickActions } from '@/components/dashboard/QuickActions'
import { RecentActivity } from '@/components/dashboard/RecentActivity'
import { WeekPreview } from '@/components/dashboard/WeekPreview'
import { PerformanceSnapshot } from '@/components/dashboard/PerformanceSnapshot'
import { useDashboardStats, useDashboardTrends, usePosts } from '@/hooks/usePosts'
import { useAuth } from '@/hooks/useAuth'
import { getWeekRangeString } from '@/lib/utils'
import { StatusBadge } from '@/components/posts/StatusBadge'
import { format } from 'date-fns'

export function Dashboard() {
  const { profile } = useAuth()
  const { stats, loading } = useDashboardStats()
  const trends = useDashboardTrends()
  const { posts } = usePosts({})

  const today = format(new Date(), 'yyyy-MM-dd')
  const todaysPosts = posts.filter((p) => p.post_date === today)

  return (
    <PageContainer
      title={`Welcome back, ${profile?.name?.split(' ')[0] || 'User'}`}
      subtitle={`Here's what's happening with your LinkedIn content this week (${getWeekRangeString()})`}
    >
      <div className="space-y-6">
        {/* At Risk Alert */}
        {!loading && stats.atRiskCount > 0 && (
          <AtRiskAlert count={stats.atRiskCount} />
        )}

        {/* Today's Focus */}
        <div className="flex items-center justify-between bg-white rounded-xl border border-gray-100 shadow-card px-5 py-3">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-lg font-semibold text-gray-900">
              {format(new Date(), 'EEEE, MMM d')}
            </span>
            <span className="text-gray-300">&bull;</span>
            {todaysPosts.length === 0 ? (
              <span className="text-sm text-gray-400">Nothing scheduled today</span>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500">{todaysPosts.length} post{todaysPosts.length > 1 ? 's' : ''} today</span>
                <div className="flex gap-1">
                  {todaysPosts.map((p) => (
                    <StatusBadge key={p.id} status={p.status} size="sm" />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Stats Cards with Trends */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatsCard
            title="Next 7 Days"
            value={loading ? 0 : stats.next7DaysCount}
            icon={Calendar}
            href="/next-7-days"
            trend={trends.next7Days}
          />
          <StatsCard
            title="Awaiting Approval"
            value={loading ? 0 : stats.awaitingApprovalCount}
            icon={Clock}
            href="/calendar?status=Review"
            variant={stats.awaitingApprovalCount > 0 ? 'warning' : 'default'}
            trend={trends.awaitingApproval}
          />
          <StatsCard
            title="At Risk"
            value={loading ? 0 : stats.atRiskCount}
            icon={AlertTriangle}
            href="/next-7-days"
            variant={stats.atRiskCount > 0 ? 'warning' : 'success'}
            trend={trends.atRisk}
          />
        </div>

        {/* Week Preview + Performance Snapshot */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <WeekPreview />
          <PerformanceSnapshot />
        </div>

        {/* Quick Actions + Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-gray-100 shadow-card p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h3>
            <QuickActions />
          </div>
          <RecentActivity />
        </div>
      </div>
    </PageContainer>
  )
}
