import { Calendar, Clock, AlertTriangle } from 'lucide-react'
import { PageContainer } from '@/components/layout/PageContainer'
import { StatsCard } from '@/components/dashboard/StatsCard'
import { AtRiskAlert } from '@/components/dashboard/AtRiskAlert'
import { QuickActions } from '@/components/dashboard/QuickActions'
import { RecentActivity } from '@/components/dashboard/RecentActivity'
import { useDashboardStats } from '@/hooks/usePosts'
import { useAuth } from '@/hooks/useAuth'
import { getWeekRangeString } from '@/lib/utils'

export function Dashboard() {
  const { profile } = useAuth()
  const { stats, loading } = useDashboardStats()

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

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatsCard
            title="Next 7 Days"
            value={loading ? 0 : stats.next7DaysCount}
            icon={Calendar}
            href="/next-7-days"
          />
          <StatsCard
            title="Awaiting Approval"
            value={loading ? 0 : stats.awaitingApprovalCount}
            icon={Clock}
            href="/calendar?status=Review"
            variant={stats.awaitingApprovalCount > 0 ? 'warning' : 'default'}
          />
          <StatsCard
            title="At Risk"
            value={loading ? 0 : stats.atRiskCount}
            icon={AlertTriangle}
            href="/next-7-days"
            variant={stats.atRiskCount > 0 ? 'warning' : 'success'}
          />
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h3>
          <QuickActions />
        </div>

        {/* Recent Activity */}
        <RecentActivity />
      </div>
    </PageContainer>
  )
}
