-- ============================================================================
-- LEGACY STANDALONE SQL SCRIPT (REFERENCE)
-- Canonical migration history is maintained in supabase/migrations/.
-- Do not apply this file to new environments unless performing manual recovery.
-- ============================================================================

-- ============================================
-- Phase 16: Database Hardening
-- Missing indexes, constraints, backend validation, RLS fixes
-- ============================================

-- ============================================
-- 16A: Compound Indexes for Common Filter Combinations
-- ============================================

-- Posts: frequently filtered by status + date (calendar views, dashboards)
CREATE INDEX IF NOT EXISTS idx_posts_status_date
  ON posts(status, post_date);

-- Posts: filtered by content pillar + date (pillar breakdown reports)
CREATE INDEX IF NOT EXISTS idx_posts_pillar_date
  ON posts(content_pillar_id, post_date);

-- Notifications: filtered by recipient + read status (badge counts, mark-all-read)
-- Complements existing partial index idx_notifications_unread (WHERE is_read = FALSE)
CREATE INDEX IF NOT EXISTS idx_notifications_recipient_read
  ON notifications(recipient_id, is_read);

-- Status history: lookups by post ordered by time (timeline views)
CREATE INDEX IF NOT EXISTS idx_status_history_post
  ON status_history(post_id, changed_at DESC);


-- ============================================
-- 16B: Named Status CHECK Constraint
-- ============================================
-- The posts table already has an inline CHECK from schema.sql.
-- PostgreSQL auto-names it (likely "posts_status_check").
-- We ensure the named constraint exists; if it already does, skip gracefully.

DO $$
BEGIN
  -- Try to add the named constraint
  ALTER TABLE posts ADD CONSTRAINT posts_status_check
    CHECK (status IN ('Planned','Drafting','Review','Approved','Scheduled','Posted'));
EXCEPTION
  WHEN duplicate_object THEN
    -- Constraint already exists (from inline definition), nothing to do
    RAISE NOTICE 'Constraint posts_status_check already exists, skipping.';
END;
$$;


-- ============================================
-- 16C: Backend Status Transition Validation
-- ============================================

-- Drop existing trigger/function if re-running migration
DROP TRIGGER IF EXISTS trg_validate_status_transition ON posts;
DROP FUNCTION IF EXISTS validate_status_transition();

-- NOTE: This function is superseded by phase25-fix-transitions.sql which adds
-- Planned->Review and Scheduled->Drafting transitions. If applying from scratch,
-- run phase16 first, then phase25.
--
-- Trigger function to enforce valid status transitions at the DB level.
-- Mirrors the frontend statusTransitions map in src/lib/utils.ts.
CREATE OR REPLACE FUNCTION validate_status_transition()
RETURNS TRIGGER AS $$
BEGIN
  -- No-op if status didn't change
  IF OLD.status = NEW.status THEN
    RETURN NEW;
  END IF;

  -- Valid transitions (matches frontend statusTransitions)
  IF NOT (
       (OLD.status = 'Planned'   AND NEW.status IN ('Drafting'))
    OR (OLD.status = 'Drafting'  AND NEW.status IN ('Review', 'Planned'))
    OR (OLD.status = 'Review'    AND NEW.status IN ('Approved', 'Drafting'))
    OR (OLD.status = 'Approved'  AND NEW.status IN ('Scheduled', 'Drafting'))
    OR (OLD.status = 'Scheduled' AND NEW.status IN ('Posted', 'Approved'))
    OR (OLD.status = 'Posted'    AND NEW.status IS NOT NULL)  -- allow any from Posted for re-use
  ) THEN
    RAISE EXCEPTION 'Invalid status transition from "%" to "%"', OLD.status, NEW.status;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_validate_status_transition
  BEFORE UPDATE OF status ON posts
  FOR EACH ROW
  EXECUTE FUNCTION validate_status_transition();


-- ============================================
-- 16D: RLS Fix — Conversations Table (Owner-Based)
-- ============================================
-- Current policies allow any authenticated user full CRUD (team-wide).
-- Tighten to owner-based: only the user who created the conversation
-- (profile_id = auth.uid()) can access it.

-- Drop existing team-wide policies
DROP POLICY IF EXISTS "Users can view conversations" ON conversations;
DROP POLICY IF EXISTS "Users can insert conversations" ON conversations;
DROP POLICY IF EXISTS "Users can update conversations" ON conversations;
DROP POLICY IF EXISTS "Users can delete conversations" ON conversations;

-- Owner-based SELECT: users see only their own conversations
CREATE POLICY "Users can view own conversations" ON conversations
  FOR SELECT USING (profile_id = auth.uid());

-- Owner-based INSERT: profile_id must match the authenticated user
CREATE POLICY "Users can insert own conversations" ON conversations
  FOR INSERT WITH CHECK (profile_id = auth.uid());

-- Owner-based UPDATE: only the owner can update
CREATE POLICY "Users can update own conversations" ON conversations
  FOR UPDATE USING (profile_id = auth.uid());

-- Owner-based DELETE: only the owner can delete
CREATE POLICY "Users can delete own conversations" ON conversations
  FOR DELETE USING (profile_id = auth.uid());

-- Also tighten direct_messages and calls (child tables of conversations)
-- so they follow the same owner pattern via the parent conversation.

DROP POLICY IF EXISTS "Users can view direct_messages" ON direct_messages;
DROP POLICY IF EXISTS "Users can insert direct_messages" ON direct_messages;
DROP POLICY IF EXISTS "Users can update direct_messages" ON direct_messages;
DROP POLICY IF EXISTS "Users can delete direct_messages" ON direct_messages;

CREATE POLICY "Users can view own direct_messages" ON direct_messages
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM conversations c WHERE c.id = conversation_id AND c.profile_id = auth.uid())
  );

CREATE POLICY "Users can insert own direct_messages" ON direct_messages
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM conversations c WHERE c.id = conversation_id AND c.profile_id = auth.uid())
  );

CREATE POLICY "Users can update own direct_messages" ON direct_messages
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM conversations c WHERE c.id = conversation_id AND c.profile_id = auth.uid())
  );

CREATE POLICY "Users can delete own direct_messages" ON direct_messages
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM conversations c WHERE c.id = conversation_id AND c.profile_id = auth.uid())
  );

DROP POLICY IF EXISTS "Users can view calls" ON calls;
DROP POLICY IF EXISTS "Users can insert calls" ON calls;
DROP POLICY IF EXISTS "Users can update calls" ON calls;
DROP POLICY IF EXISTS "Users can delete calls" ON calls;

CREATE POLICY "Users can view own calls" ON calls
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM conversations c WHERE c.id = conversation_id AND c.profile_id = auth.uid())
  );

CREATE POLICY "Users can insert own calls" ON calls
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM conversations c WHERE c.id = conversation_id AND c.profile_id = auth.uid())
  );

CREATE POLICY "Users can update own calls" ON calls
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM conversations c WHERE c.id = conversation_id AND c.profile_id = auth.uid())
  );

CREATE POLICY "Users can delete own calls" ON calls
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM conversations c WHERE c.id = conversation_id AND c.profile_id = auth.uid())
  );
