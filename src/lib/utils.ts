// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, parseISO, addDays, subDays, isWithinInterval, startOfDay, isSameDay } from 'date-fns'
import type { PostStatus, RolePermissions, PerformanceTier } from './types'

// Tailwind class merging utility
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Status badge colors
export const statusColors: Record<PostStatus, string> = {
  Planned: 'bg-gray-100 text-gray-700 border-gray-300',
  Drafting: 'bg-blue-100 text-blue-700 border-blue-300',
  Review: 'bg-yellow-100 text-yellow-800 border-yellow-300 shadow-glow-warning',
  Approved: 'bg-green-100 text-green-700 border-green-300 shadow-glow-success',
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

// Permission-based access (resolved from the user's custom role)
export const permissions = {
  canCreatePost: (perms: RolePermissions | null) => perms?.can_create_post ?? false,
  canEditPost: (perms: RolePermissions | null) => perms?.can_edit_post ?? false,
  canDeletePost: (perms: RolePermissions | null) => perms?.can_delete_post ?? false,
  canApprovePost: (perms: RolePermissions | null) => perms?.can_approve_post ?? false,
  canMoveToReview: (perms: RolePermissions | null) => perms?.can_move_to_review ?? false,
  canViewAllUsers: (perms: RolePermissions | null) => perms?.can_view_all_users ?? false,
  canManageUsers: (perms: RolePermissions | null) => perms?.can_manage_users ?? false,
  canConfigureAI: (perms: RolePermissions | null) => perms?.can_configure_ai ?? false,
  canUseAIGeneration: (perms: RolePermissions | null) => perms?.can_use_ai_generation ?? false,
  canManageTemplates: (perms: RolePermissions | null) => perms?.can_manage_templates ?? false,
  canViewAIMetrics: (perms: RolePermissions | null) => perms?.can_view_ai_metrics ?? false,
  canAccessSettings: (perms: RolePermissions | null) => perms?.can_access_settings ?? false,
  canManageBranding: (perms: RolePermissions | null) => perms?.can_manage_branding ?? false,
  canManageStrategy: (perms: RolePermissions | null) => perms?.can_manage_strategy ?? false,
  canPublishLinkedIn: (perms: RolePermissions | null) => perms?.can_publish_linkedin ?? false,
  canScheduleLinkedIn: (perms: RolePermissions | null) => perms?.can_schedule_linkedin ?? false,
  canManagePublishingStatus: (perms: RolePermissions | null) => perms?.can_manage_publishing_status ?? false,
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

// Fast-track: can a user with LinkedIn permissions jump directly to Scheduled?
export function canFastTrackToScheduled(currentStatus: PostStatus): boolean {
  const fastTrackSources: PostStatus[] = ['Planned', 'Drafting', 'Review', 'Approved']
  return fastTrackSources.includes(currentStatus)
}

// Truncate text with ellipsis
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength - 3) + '...'
}

// Reusable card base classes
export const cardBase = 'bg-white/95 backdrop-blur-sm rounded-xl border border-gray-100 shadow-card transition-all duration-200 hover:shadow-card-hover hover:border-gray-200 hover:-translate-y-0.5'

// Button utility classes
export const btnPrimary = 'inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white bg-gradient-brand hover:scale-[1.03] active:scale-[0.98] shadow-sm hover:shadow-glow-brand transition-all duration-200 ease-[cubic-bezier(0.25,0.46,0.45,0.94)]'
export const btnSecondary = 'inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-gray-700 bg-white/80 border border-gray-200 hover:bg-gray-50 hover:border-gray-300 hover:scale-[1.02] active:scale-[0.98] shadow-sm transition-all duration-200 ease-[cubic-bezier(0.25,0.46,0.45,0.94)]'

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
