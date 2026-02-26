import { describe, expect, it } from 'vitest'
import { canTransitionTo, formatTime, permissions, truncate } from './utils'

describe('formatTime', () => {
  it('formats 24-hour time as 12-hour display time', () => {
    expect(formatTime('13:45')).toBe('1:45 PM')
    expect(formatTime('00:05')).toBe('12:05 AM')
  })

  it('falls back to default when input is invalid', () => {
    expect(formatTime('99:99')).toBe('9:00 AM')
    expect(formatTime(null)).toBe('9:00 AM')
  })
})

describe('canTransitionTo', () => {
  it('allows valid workflow transitions', () => {
    expect(canTransitionTo('Planned', 'Drafting')).toBe(true)
    expect(canTransitionTo('Planned', 'Review')).toBe(true)
    expect(canTransitionTo('Drafting', 'Review')).toBe(true)
    expect(canTransitionTo('Review', 'Approved')).toBe(true)
    expect(canTransitionTo('Approved', 'Scheduled')).toBe(true)
    expect(canTransitionTo('Approved', 'Drafting')).toBe(true)
    expect(canTransitionTo('Scheduled', 'Posted')).toBe(true)
    expect(canTransitionTo('Scheduled', 'Drafting')).toBe(true)
    // Backward transitions
    expect(canTransitionTo('Review', 'Drafting')).toBe(true)
    expect(canTransitionTo('Review', 'Planned')).toBe(true)
    expect(canTransitionTo('Drafting', 'Planned')).toBe(true)
    expect(canTransitionTo('Scheduled', 'Approved')).toBe(true)
  })

  it('blocks invalid workflow transitions', () => {
    expect(canTransitionTo('Planned', 'Posted')).toBe(false)
    expect(canTransitionTo('Planned', 'Approved')).toBe(false)
    expect(canTransitionTo('Drafting', 'Scheduled')).toBe(false)
    expect(canTransitionTo('Posted', 'Drafting')).toBe(false)
  })
})

describe('permissions', () => {
  const contentLeadPerms = {
    can_create_post: true, can_edit_post: true, can_delete_post: true,
    can_approve_post: false, can_move_to_review: true,
    can_view_all_users: false, can_manage_users: false,
    can_configure_ai: false, can_use_ai_generation: true,
    can_manage_templates: false, can_view_ai_metrics: false,
    can_access_settings: false, can_manage_branding: false,
    can_manage_strategy: false,
    can_publish_linkedin: false, can_schedule_linkedin: false,
    can_manage_publishing_status: false,
  }
  const adminPerms = {
    can_create_post: true, can_edit_post: true, can_delete_post: true,
    can_approve_post: true, can_move_to_review: true,
    can_view_all_users: true, can_manage_users: true,
    can_configure_ai: true, can_use_ai_generation: true,
    can_manage_templates: true, can_view_ai_metrics: true,
    can_access_settings: true, can_manage_branding: true,
    can_manage_strategy: true,
    can_publish_linkedin: true, can_schedule_linkedin: true,
    can_manage_publishing_status: true,
  }

  it('enforces permission-based actions', () => {
    expect(permissions.canCreatePost(contentLeadPerms)).toBe(true)
    expect(permissions.canApprovePost(contentLeadPerms)).toBe(false)
    expect(permissions.canViewAllUsers(adminPerms)).toBe(true)
  })

  it('returns false for null permissions', () => {
    expect(permissions.canCreatePost(null)).toBe(false)
    expect(permissions.canApprovePost(null)).toBe(false)
  })
})

describe('truncate', () => {
  it('adds ellipsis only when text exceeds max length', () => {
    expect(truncate('short', 10)).toBe('short')
    expect(truncate('This is definitely long', 10)).toBe('This is...')
  })
})
