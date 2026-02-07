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
  it('enforces role-based actions', () => {
    expect(permissions.canCreatePost('content_lead')).toBe(true)
    expect(permissions.canApprovePost('content_lead')).toBe(false)
    expect(permissions.canViewAllUsers('admin')).toBe(true)
  })
})

describe('truncate', () => {
  it('adds ellipsis only when text exceeds max length', () => {
    expect(truncate('short', 10)).toBe('short')
    expect(truncate('This is definitely long', 10)).toBe('This is...')
  })
})
