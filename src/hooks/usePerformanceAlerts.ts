import { useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { getPerformanceTier } from '@/lib/utils'
import { addDays, format, subDays, startOfDay } from 'date-fns'
import type { NotificationPrefs, NotificationType } from '@/lib/types'

const THROTTLE_KEY = 'alyra_last_alert_check'
const THROTTLE_MS = 60 * 60 * 1000 // 1 hour

/**
 * Returns true if the given notification type is muted by the user's prefs.
 */
function isMuted(prefs: NotificationPrefs, type: NotificationType): boolean {
  if (prefs.mute_all) return true
  return prefs[type] === false
}

/**
 * Self-throttling hook that checks for performance milestones,
 * deadline warnings, and content gaps — inserting notification
 * rows when new alerts are detected. Respects user notification prefs.
 */
export function usePerformanceAlerts(): void {
  useEffect(() => {
    const lastCheck = localStorage.getItem(THROTTLE_KEY)
    if (lastCheck && Date.now() - Number(lastCheck) < THROTTLE_MS) return

    const runChecks = async () => {
      const { data: authData } = await supabase.auth.getUser()
      const userId = authData?.user?.id
      if (!userId) return

      // Fetch notification prefs
      const { data: profileData } = await supabase
        .from('profiles')
        .select('notification_prefs')
        .eq('id', userId)
        .single()

      const prefs: NotificationPrefs = (profileData?.notification_prefs as NotificationPrefs) ?? {}

      localStorage.setItem(THROTTLE_KEY, String(Date.now()))

      const checks: Promise<void>[] = []
      if (!isMuted(prefs, 'performance_milestone')) {
        checks.push(checkPerformanceMilestones(userId))
      }
      if (!isMuted(prefs, 'deadline_warning')) {
        checks.push(checkDeadlineWarnings(userId))
      }
      if (!isMuted(prefs, 'content_gap')) {
        checks.push(checkContentGaps(userId))
      }

      await Promise.allSettled(checks)
    }

    runChecks()
  }, [])
}

async function checkPerformanceMilestones(userId: string) {
  // Fetch posted posts with analytics
  const { data: posts } = await supabase
    .from('posts')
    .select('id, topic, analytics:post_analytics(engagement_rate)')
    .eq('status', 'Posted')

  if (!posts?.length) return

  for (const post of posts) {
    const analytics = Array.isArray(post.analytics) ? post.analytics[0] : post.analytics
    if (!analytics?.engagement_rate) continue

    const rate = analytics.engagement_rate
    const tier = getPerformanceTier(rate)
    if (tier !== 'excellent' && tier !== 'good') continue

    // Check for existing notification
    const { data: existing } = await supabase
      .from('notifications')
      .select('id')
      .eq('type', 'performance_milestone')
      .eq('entity_id', post.id)
      .limit(1)

    if (existing && existing.length > 0) continue

    const tierLabel = tier === 'excellent' ? 'Excellent' : 'Good'
    await supabase.from('notifications').insert({
      recipient_id: userId,
      type: 'performance_milestone' as const,
      entity_type: 'post' as const,
      entity_id: post.id,
      message: `"${post.topic}" reached ${tierLabel} engagement (${(rate * 100).toFixed(2)}%)`,
    })
  }
}

async function checkDeadlineWarnings(userId: string) {
  const today = startOfDay(new Date())
  const threeDaysOut = addDays(today, 3)

  const { data: posts } = await supabase
    .from('posts')
    .select('id, topic, post_date, status')
    .gte('post_date', format(today, 'yyyy-MM-dd'))
    .lte('post_date', format(threeDaysOut, 'yyyy-MM-dd'))
    .in('status', ['Planned', 'Drafting'])

  if (!posts?.length) return

  for (const post of posts) {
    const { data: existing } = await supabase
      .from('notifications')
      .select('id')
      .eq('type', 'deadline_warning')
      .eq('entity_id', post.id)
      .limit(1)

    if (existing && existing.length > 0) continue

    const daysLeft = Math.ceil(
      (new Date(post.post_date).getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    )

    await supabase.from('notifications').insert({
      recipient_id: userId,
      type: 'deadline_warning' as const,
      entity_type: 'post' as const,
      entity_id: post.id,
      message: `"${post.topic}" is due in ${daysLeft} day${daysLeft !== 1 ? 's' : ''} but still in ${post.status}`,
    })
  }
}

async function checkContentGaps(userId: string) {
  const thirtyDaysAgo = format(subDays(new Date(), 30), 'yyyy-MM-dd')

  // Get all pillars
  const { data: pillars } = await supabase
    .from('content_pillars')
    .select('id, name')

  if (!pillars?.length) return

  // Get post counts per pillar in last 30 days
  const { data: recentPosts } = await supabase
    .from('posts')
    .select('content_pillar_id')
    .gte('post_date', thirtyDaysAgo)
    .not('content_pillar_id', 'is', null)

  const pillarCounts = new Map<number, number>()
  for (const post of recentPosts || []) {
    if (post.content_pillar_id) {
      pillarCounts.set(post.content_pillar_id, (pillarCounts.get(post.content_pillar_id) || 0) + 1)
    }
  }

  for (const pillar of pillars) {
    const count = pillarCounts.get(pillar.id) || 0
    if (count > 0) continue

    const entityId = String(pillar.id)

    const { data: existing } = await supabase
      .from('notifications')
      .select('id')
      .eq('type', 'content_gap')
      .eq('entity_id', entityId)
      .limit(1)

    if (existing && existing.length > 0) continue

    await supabase.from('notifications').insert({
      recipient_id: userId,
      type: 'content_gap' as const,
      entity_type: 'system' as const,
      entity_id: entityId,
      message: `No posts for "${pillar.name}" in the last 30 days`,
    })
  }
}
