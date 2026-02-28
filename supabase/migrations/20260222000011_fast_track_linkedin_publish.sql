-- Copyright (c) 2026 Cristian Batista. All rights reserved.
-- Licensed under the PolyForm Noncommercial License 1.0.0.
-- Commercial use of this software is strictly prohibited.

-- ============================================================
-- Fast-Track LinkedIn Publishing
--
-- Allows users with can_publish_linkedin or can_schedule_linkedin
-- to transition posts directly to Scheduled from any pre-Scheduled
-- status (Planned, Drafting, Review), bypassing intermediate steps.
--
-- Also allows reverting from Scheduled back to those statuses on
-- publish failure (Scheduled → Planned/Review; Drafting/Approved
-- were already allowed).
-- ============================================================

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
  v_has_linkedin_perms boolean;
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

  -- Pre-compute LinkedIn permission flag (used in steps 6 and 7)
  v_has_linkedin_perms := (
    COALESCE((v_actor_permissions->>'can_publish_linkedin')::boolean, false)
    OR COALESCE((v_actor_permissions->>'can_schedule_linkedin')::boolean, false)
  );

  -- 6. VALIDATE STATUS TRANSITION PATH (DIRECTED GRAPH)
  v_transition_allowed := (
       (v_current_post.status = 'Planned'   AND p_new_status IN ('Drafting', 'Review'))
    OR (v_current_post.status = 'Drafting'  AND p_new_status IN ('Review', 'Planned'))
    OR (v_current_post.status = 'Review'    AND p_new_status IN ('Approved', 'Drafting', 'Planned'))
    OR (v_current_post.status = 'Approved'  AND p_new_status IN ('Scheduled', 'Drafting'))
    OR (v_current_post.status = 'Scheduled' AND p_new_status IN ('Posted', 'Approved', 'Drafting'))
  );

  -- FAST-TRACK FORWARD: Allow direct transition to Scheduled from any
  -- pre-Scheduled status when the user has LinkedIn permissions.
  IF NOT v_transition_allowed
     AND p_new_status = 'Scheduled'
     AND v_current_post.status IN ('Planned', 'Drafting', 'Review')
     AND v_has_linkedin_perms
  THEN
    v_transition_allowed := true;
  END IF;

  -- FAST-TRACK REVERT: Allow reverting from Scheduled back to Planned or
  -- Review (Scheduled → Drafting and → Approved are already in the graph).
  IF NOT v_transition_allowed
     AND v_current_post.status = 'Scheduled'
     AND p_new_status IN ('Planned', 'Review')
     AND v_has_linkedin_perms
  THEN
    v_transition_allowed := true;
  END IF;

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
  -- (covers both normal Approved→Scheduled and fast-track Planned/Drafting/Review→Scheduled)
  IF p_new_status = 'Scheduled'
     AND v_current_post.status IN ('Planned', 'Drafting', 'Review', 'Approved')
     AND NOT v_has_linkedin_perms THEN
    RAISE EXCEPTION 'Your role does not allow scheduling posts';
  END IF;

  -- Posting requires can_schedule_linkedin or can_publish_linkedin
  IF v_current_post.status = 'Scheduled'
     AND p_new_status = 'Posted'
     AND NOT v_has_linkedin_perms THEN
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
