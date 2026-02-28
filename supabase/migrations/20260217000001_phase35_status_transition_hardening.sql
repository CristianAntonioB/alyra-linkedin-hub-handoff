-- Copyright (c) 2026 Cristian Batista. All rights reserved.
-- Licensed under the PolyForm Noncommercial License 1.0.0.
-- Commercial use of this software is strictly prohibited.

-- Phase 35: Status transition hardening + atomic status/history RPC
-- Applies after existing phase 34 migration.

-- ---------------------------------------------------------------------------
-- 1) Profile hardening
-- ---------------------------------------------------------------------------

-- Ensure self-created profiles cannot self-assign privileged roles.
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles
  FOR INSERT
  WITH CHECK (
    auth.uid() = id
    AND COALESCE(role, 'content_lead') = 'content_lead'
  );

-- Keep self-update scoped to own row.
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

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
      AND role = 'admin'
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO service_role;

-- Block non-admin role escalation on profile updates.
CREATE OR REPLACE FUNCTION public.prevent_unauthorized_profile_role_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role AND NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Only admins can change profile roles';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_unauthorized_profile_role_change ON public.profiles;
CREATE TRIGGER trg_prevent_unauthorized_profile_role_change
  BEFORE UPDATE OF role ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_unauthorized_profile_role_change();

-- ---------------------------------------------------------------------------
-- 2) Remove direct founder UPDATE policy (status changes now go through RPC)
-- ---------------------------------------------------------------------------

DROP POLICY IF EXISTS "Founders can update post status" ON public.posts;

-- ---------------------------------------------------------------------------
-- 3) Atomic transition RPC (status update + history insert)
-- ---------------------------------------------------------------------------

DROP FUNCTION IF EXISTS public.transition_post_status(uuid, text, text);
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
  v_actor_role text;
  v_current_post public.posts%ROWTYPE;
  v_updated_post public.posts%ROWTYPE;
  v_notes text := NULLIF(BTRIM(p_notes), '');
  v_transition_allowed boolean := false;
BEGIN
  IF v_actor_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT role
  INTO v_actor_role
  FROM public.profiles
  WHERE id = v_actor_id;

  IF v_actor_role IS NULL THEN
    RAISE EXCEPTION 'No profile found for current user';
  END IF;

  IF p_new_status NOT IN ('Planned', 'Drafting', 'Review', 'Approved', 'Scheduled', 'Posted') THEN
    RAISE EXCEPTION 'Invalid target status: %', p_new_status;
  END IF;

  SELECT *
  INTO v_current_post
  FROM public.posts
  WHERE id = p_post_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Post not found';
  END IF;

  -- Valid transitions (mirrors frontend statusTransitions map).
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

  -- Role gate:
  -- - admin/founder: all valid transitions
  -- - content_lead: all valid transitions except Review -> Approved
  IF v_actor_role NOT IN ('admin', 'founder', 'content_lead') THEN
    RAISE EXCEPTION 'Role "%" is not allowed to update post status', v_actor_role;
  END IF;

  IF v_actor_role = 'content_lead'
     AND v_current_post.status = 'Review'
     AND p_new_status = 'Approved' THEN
    RAISE EXCEPTION 'Content leads cannot approve posts';
  END IF;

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
