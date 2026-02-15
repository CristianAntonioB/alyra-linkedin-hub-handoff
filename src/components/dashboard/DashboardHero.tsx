import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  Calendar,
  Clock,
  Plus,
  ArrowRight,
  CheckCircle2,
  Flame,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useCountUp } from '@/hooks/useCountUp'
import { StatusBadge } from '@/components/posts/StatusBadge'
import { format } from 'date-fns'
import type { PostWithRelations } from '@/lib/types'

interface DashboardHeroProps {
  firstName: string
  stats: { next7DaysCount: number; awaitingApprovalCount: number; atRiskCount: number }
  loading: boolean
  todaysPosts: PostWithRelations[]
  canCreatePost: boolean
  canApprovePost: boolean
}

function getTimeGreeting(): string {
  const hour = new Date().getHours()
  if (hour >= 5 && hour < 12) return 'Good morning'
  if (hour >= 12 && hour < 17) return 'Good afternoon'
  return 'Good evening'
}

function getSmartSubtitle(stats: DashboardHeroProps['stats']): string {
  if (stats.atRiskCount > 0) {
    return `${stats.atRiskCount} post${stats.atRiskCount > 1 ? 's' : ''} at risk of missing ${stats.atRiskCount > 1 ? 'their' : 'its'} scheduled date`
  }
  if (stats.awaitingApprovalCount > 0) {
    return `${stats.awaitingApprovalCount} post${stats.awaitingApprovalCount > 1 ? 's' : ''} awaiting approval`
  }
  if (stats.next7DaysCount > 0) {
    return `You have ${stats.next7DaysCount} post${stats.next7DaysCount > 1 ? 's' : ''} lined up this week — looking good!`
  }
  return 'No posts scheduled yet — time to plan your week!'
}

function getSmartCTA(
  stats: DashboardHeroProps['stats'],
  canApprovePost: boolean,
  canCreatePost: boolean,
): { label: string; href: string; icon: typeof AlertTriangle } {
  if (stats.atRiskCount > 0) {
    return { label: 'View At-Risk Posts', href: '/next-7-days', icon: AlertTriangle }
  }
  if (stats.awaitingApprovalCount > 0 && canApprovePost) {
    return { label: 'Review Posts', href: '/calendar?status=Review', icon: Clock }
  }
  if (canCreatePost) {
    return { label: 'Create Post', href: '/posts/new', icon: Plus }
  }
  return { label: 'View Calendar', href: '/calendar', icon: Calendar }
}

/* ── Progress Ring ── */
const RING_RADIUS = 40
const RING_STROKE = 6
const RING_SIZE = (RING_RADIUS + RING_STROKE) * 2
const CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

function ProgressRing({ percentage, loading }: { percentage: number; loading: boolean }) {
  const [mounted, setMounted] = useState(false)
  const animatedPct = useCountUp(mounted ? percentage : 0)

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true))
    return () => cancelAnimationFrame(id)
  }, [])

  const offset = CIRCUMFERENCE * (1 - (mounted ? percentage : 0) / 100)

  return (
    <div className="flex flex-col items-center gap-1.5">
      <svg
        width={RING_SIZE}
        height={RING_SIZE}
        viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
        className="transform -rotate-90"
      >
        {/* Background track */}
        <circle
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={RING_RADIUS}
          fill="none"
          stroke="rgba(255,255,255,0.15)"
          strokeWidth={RING_STROKE}
        />
        {/* Foreground arc */}
        <circle
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={RING_RADIUS}
          fill="none"
          stroke="white"
          strokeWidth={RING_STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-1000 ease-out"
        />
      </svg>
      {/* Center label overlaid on SVG */}
      <div
        className="absolute flex flex-col items-center justify-center"
        style={{ width: RING_SIZE, height: RING_SIZE }}
      >
        {loading ? (
          <span className="text-white/70 text-sm">…</span>
        ) : percentage >= 0 ? (
          <span className="text-2xl font-bold text-white tabular-nums">{animatedPct}%</span>
        ) : (
          <span className="text-white/70 text-lg">—</span>
        )}
      </div>
      <span className="text-xs font-medium text-white/80 tracking-wide uppercase">
        Pipeline Ready
      </span>
    </div>
  )
}

/* ── Main Component ── */
export function DashboardHero({
  firstName,
  stats,
  loading,
  todaysPosts,
  canCreatePost,
  canApprovePost,
}: DashboardHeroProps) {
  const greeting = getTimeGreeting()
  const subtitle = loading ? 'Loading your dashboard…' : getSmartSubtitle(stats)
  const cta = getSmartCTA(stats, canApprovePost, canCreatePost)
  const CtaIcon = cta.icon

  const readyCount = stats.next7DaysCount - stats.atRiskCount
  const percentage =
    stats.next7DaysCount > 0 ? Math.round((readyCount / stats.next7DaysCount) * 100) : 0

  const today = format(new Date(), 'yyyy-MM-dd')

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-brand p-6 sm:p-8 text-white animate-fade-in">
      {/* Decorative elements */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3" />
      <div className="absolute bottom-0 left-1/2 w-48 h-48 bg-white/5 rounded-full translate-y-1/2" />
      <div className="absolute top-1/2 right-1/4 w-24 h-24 bg-white/[0.03] rounded-full" />

      <div className="relative z-10 flex flex-col gap-6">
        {/* Top: Greeting + Progress Ring */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          {/* Left: Greeting + Subtitle + CTA */}
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {greeting}, {firstName}
            </h1>
            <p className="mt-2 text-white/80 text-sm sm:text-base max-w-lg">
              {subtitle}
            </p>
            {!loading && (
              <Link
                to={cta.href}
                className={cn(
                  'inline-flex items-center gap-2 mt-4 px-5 py-2.5 rounded-xl',
                  'bg-white text-primary-700 font-semibold text-sm',
                  'shadow-md shadow-black/15 ring-1 ring-white/50',
                  'hover:shadow-lg hover:shadow-black/20 hover:scale-[1.03] active:scale-[0.98]',
                  'transition-all duration-200'
                )}
              >
                <CtaIcon className="h-4 w-4" />
                {cta.label}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          {/* Right: Progress Ring */}
          <div className="relative flex-shrink-0 flex items-center justify-center md:justify-end">
            <ProgressRing percentage={percentage} loading={loading} />
          </div>
        </div>

        {/* Bottom: Stat Chips */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/15">
          {/* Today chip */}
          <Link
            to={`/calendar?date=${today}`}
            className={cn(
              'inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium',
              'bg-white/15 backdrop-blur-md border border-white/20',
              'hover:bg-white/25 hover:border-white/30 hover:shadow-lg hover:shadow-black/10',
              'transition-all duration-200'
            )}
          >
            <div className="h-2 w-2 rounded-full bg-white animate-pulse" />
            <span>{format(new Date(), 'EEEE')}</span>
            <span className="text-white/70">·</span>
            {todaysPosts.length === 0 ? (
              <span className="text-white/70">No posts</span>
            ) : (
              <span className="flex items-center gap-1.5">
                {todaysPosts.length} post{todaysPosts.length > 1 ? 's' : ''}
                <span className="flex gap-0.5">
                  {todaysPosts.slice(0, 3).map((p) => (
                    <StatusBadge key={p.id} status={p.status} size="sm" variant="dark" />
                  ))}
                  {todaysPosts.length > 3 && (
                    <span className="text-xs text-white/70">+{todaysPosts.length - 3}</span>
                  )}
                </span>
              </span>
            )}
          </Link>

          {/* Review chip */}
          <Link
            to="/calendar?status=Review"
            className={cn(
              'inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium',
              'bg-white/15 backdrop-blur-md border border-white/20',
              'hover:bg-white/25 hover:border-white/30 hover:shadow-lg hover:shadow-black/10',
              'transition-all duration-200'
            )}
          >
            <div className="h-2 w-2 rounded-full bg-amber-300" />
            <span>Review</span>
            <span className={cn(
              'inline-flex items-center justify-center h-5 min-w-[1.25rem] px-1 rounded-full text-xs font-bold',
              stats.awaitingApprovalCount > 0
                ? 'bg-amber-400/40 text-white'
                : 'bg-white/15 text-white/70'
            )}>
              {loading ? '–' : stats.awaitingApprovalCount}
            </span>
          </Link>

          {/* At Risk / All Clear chip */}
          {stats.atRiskCount > 0 ? (
            <Link
              to="/next-7-days"
              className={cn(
                'inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium',
                'bg-red-500/25 backdrop-blur-md border border-red-400/30',
                'hover:bg-red-500/35 hover:border-red-400/50 hover:shadow-lg hover:shadow-red-900/20',
                'transition-all duration-200'
              )}
            >
              <Flame className="h-3.5 w-3.5 text-red-300" />
              <span>At Risk</span>
              <span className="inline-flex items-center justify-center h-5 min-w-[1.25rem] px-1 rounded-full text-xs font-bold bg-red-400/40 text-white">
                {stats.atRiskCount}
              </span>
            </Link>
          ) : (
            <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium bg-emerald-500/25 backdrop-blur-md border border-emerald-400/25 text-emerald-50">
              <CheckCircle2 className="h-3.5 w-3.5" />
              All Clear
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
