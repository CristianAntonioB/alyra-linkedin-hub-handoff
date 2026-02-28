-- Copyright (c) 2026 Cristian Batista. All rights reserved.
-- Licensed under the PolyForm Noncommercial License 1.0.0.
-- Commercial use of this software is strictly prohibited.

-- ============================================================
-- Phase 43: Custom Roles & Permissions
--
-- Replaces the hardcoded role system (founder/admin/content_lead) with
-- a flexible, user-defined custom role system.  Each custom_role row
-- carries a JSONB `permissions` object so that all permission checks
-- resolve from the role rather than matching role-name strings.
-- ============================================================

-- ============================================
-- 1. Create custom_roles table
-- ============================================

CREATE TABLE IF NOT EXISTS public.custom_roles (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL UNIQUE,
  description   TEXT,
  permissions   JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_owner_role BOOLEAN NOT NULL DEFAULT false,
  color         TEXT NOT NULL DEFAULT 'bg-gray-100 text-gray-700',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.custom_roles ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 2. Seed three default roles with stable UUIDs
-- ============================================

INSERT INTO public.custom_roles (id, name, description, permissions, is_owner_role, color)
VALUES (
  '11111111-1111-1111-1111-111111111111',
  'Owner',
  'Workspace creator with full access. Cannot be deleted.',
  '{
    "can_create_post": true,
    "can_edit_post": true,
    "can_delete_post": true,
    "can_approve_post": true,
    "can_move_to_review": true,
    "can_view_all_users": true,
    "can_manage_users": true,
    "can_configure_ai": true,
    "can_use_ai_generation": true,
    "can_manage_templates": true,
    "can_view_ai_metrics": true,
    "can_access_settings": true,
    "can_manage_branding": true,
    "can_publish_linkedin": true,
    "can_schedule_linkedin": true,
    "can_manage_publishing_status": true
  }'::jsonb,
  true,
  'bg-amber-100 text-amber-700'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.custom_roles (id, name, description, permissions, is_owner_role, color)
VALUES (
  '22222222-2222-2222-2222-222222222222',
  'Admin',
  'Full administrative access.',
  '{
    "can_create_post": true,
    "can_edit_post": true,
    "can_delete_post": true,
    "can_approve_post": true,
    "can_move_to_review": true,
    "can_view_all_users": true,
    "can_manage_users": true,
    "can_configure_ai": true,
    "can_use_ai_generation": true,
    "can_manage_templates": true,
    "can_view_ai_metrics": true,
    "can_access_settings": true,
    "can_manage_branding": true,
    "can_publish_linkedin": true,
    "can_schedule_linkedin": true,
    "can_manage_publishing_status": true
  }'::jsonb,
  false,
  'bg-purple-100 text-purple-700'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.custom_roles (id, name, description, permissions, is_owner_role, color)
VALUES (
  '33333333-3333-3333-3333-333333333333',
  'Content Lead',
  'Can create and manage content but cannot administer the workspace.',
  '{
    "can_create_post": true,
    "can_edit_post": true,
    "can_delete_post": true,
    "can_approve_post": false,
    "can_move_to_review": true,
    "can_view_all_users": false,
    "can_manage_users": false,
    "can_configure_ai": false,
    "can_use_ai_generation": true,
    "can_manage_templates": false,
    "can_view_ai_metrics": false,
    "can_access_settings": false,
    "can_manage_branding": false,
    "can_publish_linkedin": false,
    "can_schedule_linkedin": false,
    "can_manage_publishing_status": false
  }'::jsonb,
  false,
  'bg-blue-100 text-blue-700'
)
ON CONFLICT (id) DO NOTHING;

-- ============================================
-- 3. Add role_id FK to profiles and migrate data
-- ============================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS role_id UUID REFERENCES public.custom_roles(id);

-- Map existing text-based roles to the new custom_roles UUIDs
UPDATE public.profiles SET role_id = '11111111-1111-1111-1111-111111111111' WHERE role = 'founder'      AND role_id IS NULL;
UPDATE public.profiles SET role_id = '22222222-2222-2222-2222-222222222222' WHERE role = 'admin'        AND role_id IS NULL;
UPDATE public.profiles SET role_id = '33333333-3333-3333-3333-333333333333' WHERE role = 'content_lead' AND role_id IS NULL;

-- Catch-all: any remaining users get Content Lead
UPDATE public.profiles SET role_id = '33333333-3333-3333-3333-333333333333' WHERE role_id IS NULL;

-- Now make it NOT NULL with a default
ALTER TABLE public.profiles ALTER COLUMN role_id SET NOT NULL;
ALTER TABLE public.profiles ALTER COLUMN role_id SET DEFAULT '33333333-3333-3333-3333-333333333333';

-- ============================================
-- 4. user_has_permission() — DRY helper for RLS policies
-- ============================================

CREATE OR REPLACE FUNCTION public.user_has_permission(p_permission text)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    JOIN public.custom_roles cr ON cr.id = p.role_id
    WHERE p.id = auth.uid()
      AND COALESCE((cr.permissions->>p_permission)::boolean, false) = true
  );
$$;

GRANT EXECUTE ON FUNCTION public.user_has_permission(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.user_has_permission(text) TO service_role;

-- ============================================
-- 5. is_admin() — rewrite to use custom_roles
-- ============================================

CREATE OR REPLACE FUNCTION public.is_admin(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    JOIN public.custom_roles cr ON cr.id = p.role_id
    WHERE p.id = p_user_id
      AND COALESCE((cr.permissions->>'can_manage_users')::boolean, false) = true
  );
$$;

-- ============================================
-- 6. prevent_unauthorized_profile_role_change — update for role_id
-- ============================================

CREATE OR REPLACE FUNCTION public.prevent_unauthorized_profile_role_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Guard role_id changes
  IF NEW.role_id IS DISTINCT FROM OLD.role_id AND NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Only role managers can change user roles';
  END IF;

  RETURN NEW;
END;
$$;

-- Re-create trigger for role_id column instead of role column
DROP TRIGGER IF EXISTS trg_prevent_unauthorized_profile_role_change ON public.profiles;
CREATE TRIGGER trg_prevent_unauthorized_profile_role_change
  BEFORE UPDATE OF role_id ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_unauthorized_profile_role_change();

-- ============================================
-- 7. transition_post_status() — permission-based checks
-- ============================================

CREATE OR REPLACE FUNCTION public.transition_post_status(
  p_post_id uuid,
  p_new_status text,
  p_notes text DEFAULT NULL
)
RETURNS public.posts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_id uuid := auth.uid();
  v_jwt_role text := COALESCE(NULLIF(current_setting('request.jwt.claim.role', true), ''), auth.role());
  v_actor_permissions jsonb;
  v_current_post public.posts%ROWTYPE;
  v_updated_post public.posts%ROWTYPE;
  v_notes text := NULLIF(BTRIM(p_notes), '');
  v_transition_allowed boolean := false;
BEGIN
  -- 1. AUTHENTICATION CHECK
  IF v_actor_id IS NULL AND v_jwt_role <> 'service_role' THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  -- 2. VALIDATE NEW STATUS VALUE
  IF p_new_status NOT IN ('Planned', 'Drafting', 'Review', 'Approved', 'Scheduled', 'Posted') THEN
    RAISE EXCEPTION 'Invalid target status: %', p_new_status;
  END IF;

  -- 3. LOCK AND FETCH CURRENT POST
  SELECT *
  INTO v_current_post
  FROM public.posts
  WHERE id = p_post_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Post not found';
  END IF;

  -- 4. HANDLE SERVICE_ROLE (scheduled jobs, server automation)
  IF v_jwt_role = 'service_role' THEN
    v_actor_id := v_current_post.owner_id;
    -- Service role gets full permissions
    v_actor_permissions := '{
      "can_create_post": true, "can_edit_post": true, "can_delete_post": true,
      "can_approve_post": true, "can_move_to_review": true,
      "can_publish_linkedin": true, "can_schedule_linkedin": true,
      "can_manage_publishing_status": true
    }'::jsonb;
  ELSE
    -- 5. FETCH USER PERMISSIONS FROM CUSTOM ROLE
    SELECT COALESCE(cr.permissions, '{}'::jsonb)
    INTO v_actor_permissions
    FROM public.profiles p
    JOIN public.custom_roles cr ON cr.id = p.role_id
    WHERE p.id = v_actor_id;

    IF v_actor_permissions IS NULL THEN
      RAISE EXCEPTION 'No profile or role found for current user';
    END IF;
  END IF;

  -- 6. VALIDATE STATUS TRANSITION PATH (DIRECTED GRAPH)
  v_transition_allowed := (
       (v_current_post.status = 'Planned'   AND p_new_status IN ('Drafting', 'Review'))
    OR (v_current_post.status = 'Drafting'  AND p_new_status IN ('Review', 'Planned'))
    OR (v_current_post.status = 'Review'    AND p_new_status IN ('Approved', 'Drafting', 'Planned'))
    OR (v_current_post.status = 'Approved'  AND p_new_status IN ('Scheduled', 'Drafting'))
    OR (v_current_post.status = 'Scheduled' AND p_new_status IN ('Posted', 'Approved', 'Drafting'))
  );

  IF NOT v_transition_allowed THEN
    RAISE EXCEPTION 'Invalid status transition from "%" to "%"', v_current_post.status, p_new_status;
  END IF;

  -- 7. PERMISSION-BASED AUTHORIZATION CHECKS

  -- Must have at least can_create_post to perform any status transition
  IF NOT COALESCE((v_actor_permissions->>'can_create_post')::boolean, false) THEN
    RAISE EXCEPTION 'Your role does not allow post status changes';
  END IF;

  -- Approving posts requires can_approve_post permission
  IF v_current_post.status = 'Review'
     AND p_new_status = 'Approved'
     AND NOT COALESCE((v_actor_permissions->>'can_approve_post')::boolean, false) THEN
    RAISE EXCEPTION 'Your role does not allow approving posts';
  END IF;

  -- Scheduling posts requires can_schedule_linkedin or can_publish_linkedin
  IF v_current_post.status = 'Approved'
     AND p_new_status = 'Scheduled'
     AND NOT (
       COALESCE((v_actor_permissions->>'can_schedule_linkedin')::boolean, false)
       OR COALESCE((v_actor_permissions->>'can_publish_linkedin')::boolean, false)
     ) THEN
    RAISE EXCEPTION 'Your role does not allow scheduling posts';
  END IF;

  -- Posting requires can_schedule_linkedin or can_publish_linkedin
  IF v_current_post.status = 'Scheduled'
     AND p_new_status = 'Posted'
     AND NOT (
       COALESCE((v_actor_permissions->>'can_schedule_linkedin')::boolean, false)
       OR COALESCE((v_actor_permissions->>'can_publish_linkedin')::boolean, false)
     ) THEN
    RAISE EXCEPTION 'Your role does not allow publishing posts';
  END IF;

  -- 8. ALLOW STATUS CHANGE (via GUC flag for trigger)
  PERFORM set_config('app.allow_post_status_update', 'true', true);

  -- 9. UPDATE POST WITH APPROVAL TRACKING
  UPDATE public.posts
  SET
    status = p_new_status,
    approved_by = CASE
      WHEN p_new_status = 'Approved' THEN v_actor_id
      WHEN p_new_status IN ('Planned', 'Drafting', 'Review') THEN NULL
      ELSE approved_by
    END,
    approved_at = CASE
      WHEN p_new_status = 'Approved' THEN NOW()
      WHEN p_new_status IN ('Planned', 'Drafting', 'Review') THEN NULL
      ELSE approved_at
    END,
    notes = CASE WHEN v_notes IS NOT NULL THEN v_notes ELSE notes END
  WHERE id = p_post_id
  RETURNING *
  INTO v_updated_post;

  -- 10. ATOMIC AUDIT LOGGING (status history)
  INSERT INTO public.status_history (
    post_id,
    previous_status,
    new_status,
    changed_by,
    notes
  )
  VALUES (
    p_post_id,
    v_current_post.status,
    p_new_status,
    v_actor_id,
    v_notes
  );

  RETURN v_updated_post;
END;
$$;

REVOKE ALL ON FUNCTION public.transition_post_status(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.transition_post_status(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.transition_post_status(uuid, text, text) TO service_role;

-- ============================================
-- 8. notify_on_status_change() — permission-based notification targets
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

  -- Post moved to Review → notify users with can_approve_post permission
  IF NEW.new_status = 'Review' THEN
    INSERT INTO public.notifications (recipient_id, type, entity_type, entity_id, message)
    SELECT p.id, 'approval_pending', 'post', NEW.post_id,
           'Post "' || post_topic || '" is ready for review'
      FROM public.profiles p
      JOIN public.custom_roles cr ON cr.id = p.role_id
     WHERE COALESCE((cr.permissions->>'can_approve_post')::boolean, false) = true;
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

-- ============================================
-- 9. RLS policies for custom_roles table
-- ============================================

CREATE POLICY "Authenticated users can view roles"
  ON public.custom_roles FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Role managers can insert roles"
  ON public.custom_roles FOR INSERT
  WITH CHECK (public.user_has_permission('can_manage_users'));

CREATE POLICY "Role managers can update roles"
  ON public.custom_roles FOR UPDATE
  USING (public.user_has_permission('can_manage_users'));

CREATE POLICY "Role managers can delete non-owner roles"
  ON public.custom_roles FOR DELETE
  USING (
    NOT is_owner_role
    AND public.user_has_permission('can_manage_users')
  );

-- ============================================
-- 10. Update existing RLS policies to use user_has_permission()
-- ============================================

-- --- Posts (Phase 36 policy) ---
DROP POLICY IF EXISTS "Content leads full CRUD on posts" ON public.posts;
CREATE POLICY "Content leads full CRUD on posts"
  ON public.posts
  FOR ALL
  USING (public.user_has_permission('can_create_post'))
  WITH CHECK (
    public.user_has_permission('can_create_post')
    AND public.can_write_post_status(id, status)
  );

-- --- Posts: insert (Phase 38 policy) ---
DROP POLICY IF EXISTS "Content leads insert posts" ON public.posts;

-- --- Posts: update (Phase 38 policy) ---
DROP POLICY IF EXISTS "Content leads update posts" ON public.posts;

-- --- Posts: delete (Phase 38 policy) ---
DROP POLICY IF EXISTS "Content leads delete posts" ON public.posts;

-- --- Lead magnets ---
DROP POLICY IF EXISTS "Content leads manage lead magnets" ON public.lead_magnets;
CREATE POLICY "Content leads manage lead magnets"
  ON public.lead_magnets
  FOR ALL
  USING (public.user_has_permission('can_create_post'))
  WITH CHECK (public.user_has_permission('can_create_post'));

-- --- Audit log ---
DROP POLICY IF EXISTS "Admins and founders can view audit log" ON public.audit_log;
CREATE POLICY "Admins and founders can view audit log" ON public.audit_log
  FOR SELECT USING (public.user_has_permission('can_access_settings'));

-- --- AI usage metrics ---
DROP POLICY IF EXISTS "Users can view own ai_usage_metrics" ON public.ai_usage_metrics;
CREATE POLICY "Users can view own ai_usage_metrics" ON public.ai_usage_metrics
  FOR SELECT USING (
    profile_id = auth.uid()
    OR public.user_has_permission('can_view_ai_metrics')
  );

-- --- Hook templates deletion ---
DROP POLICY IF EXISTS "Admins and founders can delete hook_templates" ON public.hook_templates;
CREATE POLICY "Admins and founders can delete hook_templates" ON public.hook_templates
  FOR DELETE USING (public.user_has_permission('can_manage_templates'));

-- --- Prompt templates deletion ---
DROP POLICY IF EXISTS "Admins and founders can delete prompt_templates" ON public.prompt_templates;
CREATE POLICY "Admins and founders can delete prompt_templates" ON public.prompt_templates
  FOR DELETE USING (public.user_has_permission('can_manage_templates'));

-- --- AI generation config ---
DROP POLICY IF EXISTS "Admin/founder can view ai_config" ON public.ai_generation_config;
CREATE POLICY "Admin/founder can view ai_config"
  ON public.ai_generation_config
  FOR SELECT
  USING (public.user_has_permission('can_configure_ai'));

-- --- Branding config ---
DROP POLICY IF EXISTS "Admin/founder can insert branding_config" ON public.branding_config;
CREATE POLICY "Admin/founder can insert branding_config"
  ON public.branding_config FOR INSERT
  WITH CHECK (public.user_has_permission('can_manage_branding'));

DROP POLICY IF EXISTS "Admin/founder can update branding_config" ON public.branding_config;
CREATE POLICY "Admin/founder can update branding_config"
  ON public.branding_config FOR UPDATE
  USING (public.user_has_permission('can_manage_branding'));

DROP POLICY IF EXISTS "Admin/founder can delete branding_config" ON public.branding_config;
CREATE POLICY "Admin/founder can delete branding_config"
  ON public.branding_config FOR DELETE
  USING (public.user_has_permission('can_manage_branding'));

-- --- Storage: branding bucket ---
DROP POLICY IF EXISTS "Admin/founder can upload to branding bucket" ON storage.objects;
CREATE POLICY "Admin/founder can upload to branding bucket"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'branding'
    AND public.user_has_permission('can_manage_branding')
  );

DROP POLICY IF EXISTS "Admin/founder can update branding bucket" ON storage.objects;
CREATE POLICY "Admin/founder can update branding bucket"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'branding'
    AND public.user_has_permission('can_manage_branding')
  )
  WITH CHECK (
    bucket_id = 'branding'
    AND public.user_has_permission('can_manage_branding')
  );

DROP POLICY IF EXISTS "Admin/founder can delete from branding bucket" ON storage.objects;
CREATE POLICY "Admin/founder can delete from branding bucket"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'branding'
    AND public.user_has_permission('can_manage_branding')
  );
