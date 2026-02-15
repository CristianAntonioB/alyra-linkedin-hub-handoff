-- ============================================================================
-- LEGACY STANDALONE SQL SCRIPT (REFERENCE)
-- Canonical migration history is maintained in supabase/migrations/.
-- Do not apply this file to new environments unless performing manual recovery.
-- ============================================================================

-- Phase 24: @Mentions in Comments
-- Extends notification type CHECK constraint to include 'mention'
-- Adds INSERT policy so authenticated users can create mention notifications

-- 1. Extend notifications.type CHECK constraint to include 'mention'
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
    'engagement_spike',
    'mention'
  ));

-- 2. Add INSERT policy for authenticated users
-- Mention notifications are created from client-side code (app-level parsing
-- of comment body), not from a SECURITY DEFINER trigger. The existing
-- comment_on_post and comment_reply notifications are created by the
-- on_comment_insert trigger (SECURITY DEFINER) which bypasses RLS.
CREATE POLICY "Authenticated users can insert notifications"
  ON public.notifications
  FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);
