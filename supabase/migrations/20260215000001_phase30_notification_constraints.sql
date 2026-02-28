-- Copyright (c) 2026 Cristian Batista. All rights reserved.
-- Licensed under the PolyForm Noncommercial License 1.0.0.
-- Commercial use of this software is strictly prohibited.

-- Phase 30: Align notification constraints with app code (Phases 14, 24)
-- Fixes 400 errors from usePerformanceAlerts and mention notifications.

-- 1. Update type CHECK to include all 10 notification types
ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE notifications ADD CONSTRAINT notifications_type_check
  CHECK (type IN (
    'comment_on_post', 'comment_reply',
    'approval_pending', 'approval_done', 'changes_requested',
    'performance_milestone', 'deadline_warning',
    'content_gap', 'engagement_spike',
    'mention'
  ));

-- 2. Update entity_type CHECK to include 'analytics' and 'system'
ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_entity_type_check;
ALTER TABLE notifications ADD CONSTRAINT notifications_entity_type_check
  CHECK (entity_type IN ('post', 'comment', 'analytics', 'system'));

-- 3. Widen entity_id from UUID to TEXT (supports both UUID post IDs and integer pillar IDs)
ALTER TABLE notifications ALTER COLUMN entity_id TYPE TEXT USING entity_id::TEXT;

-- 4. Ensure INSERT policy exists for client-side notification creation
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'notifications'
      AND policyname = 'Authenticated users can insert notifications'
  ) THEN
    CREATE POLICY "Authenticated users can insert notifications"
      ON public.notifications FOR INSERT
      WITH CHECK (auth.uid() IS NOT NULL);
  END IF;
END $$;
