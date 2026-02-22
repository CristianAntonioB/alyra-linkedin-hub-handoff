import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, parseISO, addDays, subDays, isWithinInterval, startOfDay, isSameDay } from 'date-fns'
import type { PostStatus, UserRole, PerformanceTier, SpecialPermissions } from './types'

// Tailwind class merging utility
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Status badge colors
export const statusColors: Record<PostStatus, string> = {
  Planned: 'bg-gray-100 text-gray-700 border-gray-300',
  Drafting: 'bg-blue-100 text-blue-700 border-blue-300',
  Review: 'bg-yellow-100 text-yellow-800 border-yellow-300',
  Approved: 'bg-green-100 text-green-700 border-green-300',
  Scheduled: 'bg-purple-100 text-purple-700 border-purple-300',
  Posted: 'bg-indigo-100 text-indigo-700 border-indigo-300',
}

// Content pillar colors
export const pillarColors: Record<string, string> = {
  'Thought Leadership': 'bg-purple-100 text-purple-700',
  'Technical Insight': 'bg-blue-100 text-blue-700',
  'Founder Story': 'bg-orange-100 text-orange-700',
  Partnership: 'bg-green-100 text-green-700',
}

// Format date for display
export function formatDate(dateString: string): string {
  return format(parseISO(dateString), 'MMM d, yyyy')
}

// Format date with day name
export function formatDateWithDay(dateString: string): string {
  return format(parseISO(dateString), 'EEEE, MMM d')
}

// Get day of week from date
export function getDayOfWeek(dateString: string): string {
  return format(parseISO(dateString), 'EEEE')
}

// Format date with smart relative labels and short day name
export function formatDateSmart(dateString: string): string {
  const date = parseISO(dateString)
  const today = startOfDay(new Date())
  const shortDay = format(date, 'EEE')

  if (isSameDay(date, today)) return `Today (${shortDay})`
  if (isSameDay(date, addDays(today, 1))) return `Tomorrow (${shortDay})`
  if (isSameDay(date, subDays(today, 1))) return `Yesterday (${shortDay})`

  const sameYear = date.getFullYear() === today.getFullYear()
  return sameYear
    ? format(date, 'EEE, MMM d')
    : format(date, 'EEE, MMM d, yyyy')
}

// Format time for display (expects HH:MM or HH:MM:SS format)
export function formatTime(timeString: string | null): string {
  if (!timeString) return '9:00 AM'

  // Validate format: should match HH:MM or HH:MM:SS
  const timeRegex = /^(\d{1,2}):(\d{2})(?::\d{2})?$/
  const match = timeString.match(timeRegex)

  if (!match) return '9:00 AM'

  const hour = parseInt(match[1], 10)
  const minutes = match[2]

  if (hour < 0 || hour > 23) return '9:00 AM'

  const ampm = hour >= 12 ? 'PM' : 'AM'
  const hour12 = hour % 12 || 12
  return `${hour12}:${minutes} ${ampm}`
}

// Check if date is within next 7 days
export function isWithinNext7Days(dateString: string): boolean {
  const date = parseISO(dateString)
  const today = startOfDay(new Date())
  const next7Days = addDays(today, 6)
  return isWithinInterval(date, { start: today, end: next7Days })
}

// Check if post is at risk (within 7 days but not approved/scheduled/posted)
export function isAtRisk(postDate: string, status: PostStatus): boolean {
  const safeStatuses: PostStatus[] = ['Approved', 'Scheduled', 'Posted']
  return isWithinNext7Days(postDate) && !safeStatuses.includes(status)
}

// Get relative time string
export function getRelativeTime(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return formatDate(dateString)
}

// Role-based permissions
export const permissions = {
  canCreatePost: (role: UserRole) => ['content_lead', 'founder', 'admin'].includes(role),
  canEditPost: (role: UserRole) => ['content_lead', 'founder', 'admin'].includes(role),
  canDeletePost: (role: UserRole) => ['content_lead', 'founder', 'admin'].includes(role),
  canApprovePost: (role: UserRole, specialPerms?: SpecialPermissions) =>
    ['founder', 'admin'].includes(role) ||
    (specialPerms?.can_publish_linkedin === true || specialPerms?.can_schedule_linkedin === true),
  canMoveToReview: (role: UserRole) => ['content_lead', 'founder', 'admin'].includes(role),
  canViewAllUsers: (role: UserRole) => ['admin', 'founder'].includes(role),
  canManageUsers: (role: UserRole) => ['admin', 'founder'].includes(role),
  // Phase 8: AI & Settings permissions
  canConfigureAI: (role: UserRole) => ['admin', 'founder'].includes(role),
  canUseAIGeneration: (role: UserRole) => ['content_lead', 'admin', 'founder'].includes(role),
  canManageTemplates: (role: UserRole) => ['admin', 'founder'].includes(role),
  canViewAIMetrics: (role: UserRole) => ['admin', 'founder'].includes(role),
  canAccessSettings: (role: UserRole) => ['admin', 'founder'].includes(role),
  canManageBranding: (role: UserRole) => ['admin', 'founder'].includes(role),
  // Phase 31: LinkedIn publish/schedule permissions (role-based + delegated)
  canPublishLinkedIn: (role: UserRole, specialPerms?: SpecialPermissions) =>
    ['admin', 'founder'].includes(role) || specialPerms?.can_publish_linkedin === true,
  canScheduleLinkedIn: (role: UserRole, specialPerms?: SpecialPermissions) =>
    ['admin', 'founder'].includes(role) || specialPerms?.can_schedule_linkedin === true,
  canManagePublishingStatus: (role: UserRole, specialPerms?: SpecialPermissions) =>
    ['admin', 'founder'].includes(role) ||
    specialPerms?.can_publish_linkedin === true ||
    specialPerms?.can_schedule_linkedin === true,
}

// Generate week range string
export function getWeekRangeString(): string {
  const today = new Date()
  const end = addDays(today, 6)
  return `${format(today, 'MMM d')} - ${format(end, 'MMM d, yyyy')}`
}

// Status workflow - valid transitions
export const statusTransitions: Record<PostStatus, PostStatus[]> = {
  Planned: ['Drafting', 'Review'],
  Drafting: ['Review', 'Planned'],
  Review: ['Approved', 'Drafting', 'Planned'],
  Approved: ['Scheduled', 'Drafting'],
  Scheduled: ['Posted', 'Approved', 'Drafting'],
  Posted: [],
}

// Check if status transition is valid
export function canTransitionTo(currentStatus: PostStatus, newStatus: PostStatus): boolean {
  return statusTransitions[currentStatus].includes(newStatus)
}

// Truncate text with ellipsis
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength - 3) + '...'
}

// Reusable card base classes
export const cardBase = 'bg-white/95 backdrop-blur-sm rounded-xl border border-gray-100 shadow-card transition-all duration-200 hover:shadow-card-hover hover:border-gray-200'

// Button utility classes
export const btnPrimary = 'inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white bg-gradient-brand hover:opacity-90 shadow-sm hover:shadow-glow-brand transition-all duration-200'
export const btnSecondary = 'inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-gray-700 bg-white/80 border border-gray-200 hover:bg-gray-50 hover:border-gray-300 shadow-sm transition-all duration-200'

// Status accent colors for left-border use
export const statusAccentColors: Record<PostStatus, string> = {
  Planned: '#9ca3af',
  Drafting: '#3b82f6',
  Review: '#eab308',
  Approved: '#22c55e',
  Scheduled: '#a855f7',
  Posted: '#6366f1',
}

// ============================================
// LinkedIn Benchmarks & Performance Tiers (Phase 12)
// ============================================

export const LINKEDIN_BENCHMARKS = {
  avgEngagementRate: 0.02,
  avgImpressionsPerPost: 500,
  avgReactionsPerPost: 10,
  avgCommentsPerPost: 2,
  avgRepostsPerPost: 1,
  avgClicksPerPost: 5,
}

export function getPerformanceTier(engagementRate: number): PerformanceTier {
  if (engagementRate >= 0.06) return 'excellent'
  if (engagementRate >= 0.03) return 'good'
  if (engagementRate >= 0.01) return 'average'
  return 'poor'
}

export const performanceTierConfig: Record<PerformanceTier, { label: string; color: string; bg: string }> = {
  excellent: { label: 'Excellent', color: 'text-green-700', bg: 'bg-green-100' },
  good: { label: 'Good', color: 'text-blue-700', bg: 'bg-blue-100' },
  average: { label: 'Average', color: 'text-amber-700', bg: 'bg-amber-100' },
  poor: { label: 'Below Avg', color: 'text-gray-600', bg: 'bg-gray-100' },
}
