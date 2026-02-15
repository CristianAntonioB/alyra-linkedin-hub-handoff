-- ============================================================================
-- LEGACY STANDALONE SQL SCRIPT (REFERENCE)
-- Canonical migration history is maintained in supabase/migrations/.
-- Do not apply this file to new environments unless performing manual recovery.
-- ============================================================================

-- Phase 14: Enhanced Notifications & Performance Alerts
-- Extends notification type and entity_type CHECK constraints to support
-- performance milestones, deadline warnings, content gaps, and engagement spikes.

-- Extend notifications.type CHECK constraint
ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE notifications ADD CONSTRAINT notifications_type_check
  CHECK (type IN (
    'comment_on_post',
    'comment_reply',
    'approval_pending',
    'approval_done',
    'changes_requested',
    'performance_milestone',
    'deadline_warning',
    'content_gap',
    'engagement_spike'
  ));

-- Extend notifications.entity_type CHECK constraint
ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_entity_type_check;
ALTER TABLE notifications ADD CONSTRAINT notifications_entity_type_check
  CHECK (entity_type IN ('post', 'comment', 'analytics', 'system'));
