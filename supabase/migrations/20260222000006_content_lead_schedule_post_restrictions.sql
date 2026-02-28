-- Copyright (c) 2026 Cristian Batista. All rights reserved.
-- Licensed under the PolyForm Noncommercial License 1.0.0.
-- Commercial use of this software is strictly prohibited.

-- Restrict Content Leads from Approved→Scheduled and Scheduled→Posted
-- without elevated permissions (can_schedule_linkedin or can_publish_linkedin).
--
-- Previously only Review→Approved was gated (added in 20260222000003).
-- This migration adds the same special_permissions check for the two
-- remaining "forward" transitions that content leads should not be able
-- to perform unless explicitly granted by an admin/founder.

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
  v_actor_role text;
  v_special_perms jsonb;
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
    v_actor_role := 'admin';
    v_special_perms := '{}'::jsonb;
  ELSE
    -- 5. FETCH USER ROLE AND SPECIAL PERMISSIONS FROM PROFILES TABLE
    SELECT role, COALESCE(special_permissions, '{}'::jsonb)
    INTO v_actor_role, v_special_perms
    FROM public.profiles
    WHERE id = v_actor_id;

    IF v_actor_role IS NULL THEN
      RAISE EXCEPTION 'No profile found for current user';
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

  -- 7. ROLE-BASED AUTHORIZATION CHECKS
  IF v_actor_role NOT IN ('admin', 'founder', 'content_lead') THEN
    RAISE EXCEPTION 'Role "%" is not allowed to update post status', v_actor_role;
  END IF;

  -- Content leads cannot approve posts UNLESS they have been granted
  -- scheduling or publishing permissions by an admin.
  IF v_actor_role = 'content_lead'
     AND v_current_post.status = 'Review'
     AND p_new_status = 'Approved'
     AND NOT (
       COALESCE((v_special_perms->>'can_schedule_linkedin')::boolean, false)
       OR COALESCE((v_special_perms->>'can_publish_linkedin')::boolean, false)
     ) THEN
    RAISE EXCEPTION 'Content leads cannot approve posts';
  END IF;

  -- Content leads cannot schedule posts UNLESS they have elevated permissions.
  IF v_actor_role = 'content_lead'
     AND v_current_post.status = 'Approved'
     AND p_new_status = 'Scheduled'
     AND NOT (
       COALESCE((v_special_perms->>'can_schedule_linkedin')::boolean, false)
       OR COALESCE((v_special_perms->>'can_publish_linkedin')::boolean, false)
     ) THEN
    RAISE EXCEPTION 'Content leads cannot schedule posts without elevated permissions';
  END IF;

  -- Content leads cannot mark posts as posted UNLESS they have elevated permissions.
  IF v_actor_role = 'content_lead'
     AND v_current_post.status = 'Scheduled'
     AND p_new_status = 'Posted'
     AND NOT (
       COALESCE((v_special_perms->>'can_schedule_linkedin')::boolean, false)
       OR COALESCE((v_special_perms->>'can_publish_linkedin')::boolean, false)
     ) THEN
    RAISE EXCEPTION 'Content leads cannot mark posts as posted without elevated permissions';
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
