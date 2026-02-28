-- Copyright (c) 2026 Cristian Batista. All rights reserved.
-- Licensed under the PolyForm Noncommercial License 1.0.0.
-- Commercial use of this software is strictly prohibited.

-- Founder = Admin role parity
--
-- Ensures the founder role has identical backend capabilities to admin
-- across all RLS policies, helper functions, and notification triggers.

-- ============================================
-- 1. is_admin() helper — include founder
-- ============================================
-- Used by prevent_unauthorized_profile_role_change trigger.
-- Expanding to include 'founder' lets founders change profile roles too.

CREATE OR REPLACE FUNCTION public.is_admin(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = p_user_id
      AND role IN ('admin', 'founder')
  );
$$;

-- ============================================
-- 2. Audit log — let founders read
-- ============================================

DROP POLICY IF EXISTS "Admins can view audit log" ON public.audit_log;
CREATE POLICY "Admins and founders can view audit log" ON public.audit_log
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('admin', 'founder')
    )
  );

-- ============================================
-- 3. AI usage metrics — let founders view all
-- ============================================

DROP POLICY IF EXISTS "Users can view own ai_usage_metrics" ON public.ai_usage_metrics;
CREATE POLICY "Users can view own ai_usage_metrics" ON public.ai_usage_metrics
  FOR SELECT USING (
    profile_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('admin', 'founder')
    )
  );

-- ============================================
-- 4. Template deletion — let founders delete
-- ============================================

DROP POLICY IF EXISTS "Admins can delete hook_templates" ON public.hook_templates;
CREATE POLICY "Admins and founders can delete hook_templates" ON public.hook_templates
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('admin', 'founder')
    )
  );

DROP POLICY IF EXISTS "Admins can delete prompt_templates" ON public.prompt_templates;
CREATE POLICY "Admins and founders can delete prompt_templates" ON public.prompt_templates
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('admin', 'founder')
    )
  );

-- ============================================
-- 5. Review notifications — also notify admins
-- ============================================
-- Previously only founders were notified when a post moved to Review.
-- Admins who can also approve posts should receive the same notification.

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

  -- Post moved to Review → notify every founder and admin
  IF NEW.new_status = 'Review' THEN
    INSERT INTO public.notifications (recipient_id, type, entity_type, entity_id, message)
    SELECT id, 'approval_pending', 'post', NEW.post_id,
           'Post "' || post_topic || '" is ready for review'
      FROM public.profiles
     WHERE role IN ('founder', 'admin');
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
