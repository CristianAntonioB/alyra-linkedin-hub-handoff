-- ============================================================================
-- LEGACY STANDALONE SQL SCRIPT (REFERENCE)
-- Canonical migration history is maintained in supabase/migrations/.
-- Do not apply this file to new environments unless performing manual recovery.
-- ============================================================================

-- Phase 7: Comments, Notifications & Audit/Reporting
-- Run this migration after phase6-security-hardening.sql

-- ============================================
-- 1. POST COMMENTS (threaded)
-- ============================================

CREATE TABLE IF NOT EXISTS public.post_comments (
  id            UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id       UUID        NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  author_id     UUID        NOT NULL REFERENCES public.profiles(id),
  parent_comment_id UUID    REFERENCES public.post_comments(id) ON DELETE CASCADE,
  body          TEXT        NOT NULL,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_post_comments_post_id        ON public.post_comments(post_id);
CREATE INDEX idx_post_comments_parent         ON public.post_comments(parent_comment_id);
CREATE INDEX idx_post_comments_author         ON public.post_comments(author_id);

ALTER TABLE public.post_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view comments" ON public.post_comments
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert comments" ON public.post_comments
  FOR INSERT WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Users can update own comments" ON public.post_comments
  FOR UPDATE USING (auth.uid() = author_id);

CREATE POLICY "Users can delete own comments" ON public.post_comments
  FOR DELETE USING (auth.uid() = author_id);

-- ============================================
-- 2. NOTIFICATIONS
-- ============================================

CREATE TABLE IF NOT EXISTS public.notifications (
  id            UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  recipient_id  UUID        NOT NULL REFERENCES public.profiles(id),
  type          TEXT        NOT NULL CHECK (type IN (
                              'comment_on_post',
                              'comment_reply',
                              'approval_pending',
                              'approval_done',
                              'changes_requested'
                            )),
  entity_type   TEXT        NOT NULL CHECK (entity_type IN ('post', 'comment')),
  entity_id     UUID        NOT NULL,
  message       TEXT        NOT NULL,
  is_read       BOOLEAN     DEFAULT FALSE,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_notifications_recipient      ON public.notifications(recipient_id, created_at DESC);
CREATE INDEX idx_notifications_unread         ON public.notifications(recipient_id, is_read) WHERE is_read = FALSE;

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own notifications" ON public.notifications
  FOR SELECT USING (auth.uid() = recipient_id);

CREATE POLICY "Users can update own notifications" ON public.notifications
  FOR UPDATE USING (auth.uid() = recipient_id);

-- ============================================
-- 3. AUDIT LOG
-- ============================================

CREATE TABLE IF NOT EXISTS public.audit_log (
  id            UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  actor_id      UUID        REFERENCES public.profiles(id),   -- NULL for system / trigger-only actions
  action        TEXT        NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
  table_name    TEXT        NOT NULL,
  entity_id     UUID        NOT NULL,
  old_data      JSONB,
  new_data      JSONB,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_audit_log_table_created      ON public.audit_log(table_name, created_at DESC);
CREATE INDEX idx_audit_log_entity             ON public.audit_log(table_name, entity_id);
CREATE INDEX idx_audit_log_actor              ON public.audit_log(actor_id);

ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- Only admins can read the audit log; rows are created exclusively by triggers.
CREATE POLICY "Admins can view audit log" ON public.audit_log
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- ============================================
-- 4. TRIGGER: notify on status_history INSERT
-- ============================================

CREATE OR REPLACE FUNCTION public.notify_on_status_change()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  post_owner_id UUID;
  post_topic    TEXT;
BEGIN
  SELECT owner_id, topic
    INTO post_owner_id, post_topic
    FROM public.posts
   WHERE id = NEW.post_id;

  -- Post moved to Review → notify every founder
  IF NEW.new_status = 'Review' THEN
    INSERT INTO public.notifications (recipient_id, type, entity_type, entity_id, message)
    SELECT id, 'approval_pending', 'post', NEW.post_id,
           'Post "' || post_topic || '" is ready for review'
      FROM public.profiles
     WHERE role = 'founder';
  END IF;

  -- Post Approved → notify owner
  IF NEW.new_status = 'Approved' AND post_owner_id IS NOT NULL THEN
    INSERT INTO public.notifications (recipient_id, type, entity_type, entity_id, message)
    VALUES (post_owner_id, 'approval_done', 'post', NEW.post_id,
            'Your post "' || post_topic || '" has been approved');
  END IF;

  -- Changes requested (Drafting with notes) → notify owner
  IF NEW.new_status = 'Drafting' AND NEW.notes IS NOT NULL AND post_owner_id IS NOT NULL THEN
    INSERT INTO public.notifications (recipient_id, type, entity_type, entity_id, message)
    VALUES (post_owner_id, 'changes_requested', 'post', NEW.post_id,
            'Changes requested on "' || post_topic || '"');
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_status_history_insert
  AFTER INSERT ON public.status_history
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_status_change();

-- ============================================
-- 5. TRIGGER: notify on post_comments INSERT
-- ============================================

CREATE OR REPLACE FUNCTION public.notify_on_comment()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  post_owner_id   UUID;
  post_topic      TEXT;
  parent_author   UUID;
BEGIN
  SELECT owner_id, topic
    INTO post_owner_id, post_topic
    FROM public.posts
   WHERE id = NEW.post_id;

  -- Notify post owner of the new comment (skip if owner is the commenter)
  IF post_owner_id IS NOT NULL AND post_owner_id <> NEW.author_id THEN
    INSERT INTO public.notifications (recipient_id, type, entity_type, entity_id, message)
    VALUES (post_owner_id, 'comment_on_post', 'post', NEW.post_id,
            'New comment on "' || post_topic || '"');
  END IF;

  -- If this is a reply, notify the parent comment's author (skip self)
  IF NEW.parent_comment_id IS NOT NULL THEN
    SELECT author_id INTO parent_author
      FROM public.post_comments
     WHERE id = NEW.parent_comment_id;

    IF parent_author IS NOT NULL AND parent_author <> NEW.author_id THEN
      INSERT INTO public.notifications (recipient_id, type, entity_type, entity_id, message)
      VALUES (parent_author, 'comment_reply', 'post', NEW.post_id,
              'New reply on "' || post_topic || '"');
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_comment_insert
  AFTER INSERT ON public.post_comments
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_comment();

-- ============================================
-- 6. TRIGGER: generic audit log
-- ============================================

CREATE OR REPLACE FUNCTION public.audit_log_trigger()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.audit_log (actor_id, action, table_name, entity_id, old_data, new_data)
    VALUES (auth.uid(), 'INSERT', TG_TABLE_NAME, NEW.id, NULL, to_jsonb(NEW));
    RETURN NEW;

  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO public.audit_log (actor_id, action, table_name, entity_id, old_data, new_data)
    VALUES (auth.uid(), 'UPDATE', TG_TABLE_NAME, NEW.id, to_jsonb(OLD), to_jsonb(NEW));
    RETURN NEW;

  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.audit_log (actor_id, action, table_name, entity_id, old_data, new_data)
    VALUES (auth.uid(), 'DELETE', TG_TABLE_NAME, OLD.id, to_jsonb(OLD), NULL);
    RETURN OLD;
  END IF;
END;
$$;

-- Attach audit triggers to high-value tables (not audit_log or notifications themselves)
CREATE TRIGGER audit_posts
  AFTER INSERT OR UPDATE OR DELETE ON public.posts
  FOR EACH ROW
  EXECUTE FUNCTION public.audit_log_trigger();

CREATE TRIGGER audit_profiles
  AFTER INSERT OR UPDATE OR DELETE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.audit_log_trigger();

CREATE TRIGGER audit_conversations
  AFTER INSERT OR UPDATE OR DELETE ON public.conversations
  FOR EACH ROW
  EXECUTE FUNCTION public.audit_log_trigger();

-- ============================================
-- 7. ADMIN USER MANAGEMENT: RLS policy
-- ============================================

-- Allow admins to update other users' profiles (role changes)
CREATE POLICY "Admins can update all profiles" ON public.profiles
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );
