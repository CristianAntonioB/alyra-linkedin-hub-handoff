-- Copyright (c) 2026 Cristian Batista. All rights reserved.
-- Licensed under the PolyForm Noncommercial License 1.0.0.
-- Commercial use of this software is strictly prohibited.

-- Phase 38: Security, status transition enforcement, and AI quota hardening

-- ---------------------------------------------------------------------------
-- 1) Lock down helper function grants
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = 'is_admin'
      AND pg_get_function_identity_arguments(p.oid) = 'p_user_id uuid'
  ) THEN
    REVOKE ALL ON FUNCTION public.is_admin(uuid) FROM PUBLIC;
    GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO authenticated;
    GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO service_role;
  END IF;
END;
$$;

-- ---------------------------------------------------------------------------
-- 2) Posts status transition must flow through transition_post_status()
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.can_write_post_status(
  p_post_id uuid,
  p_new_status text
)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    COALESCE(current_setting('app.allow_post_status_update', true), 'false') = 'true'
    OR EXISTS (
      SELECT 1
      FROM public.posts p
      WHERE p.id = p_post_id
        AND p.status = p_new_status
    );
$$;

REVOKE ALL ON FUNCTION public.can_write_post_status(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_write_post_status(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_write_post_status(uuid, text) TO service_role;

CREATE OR REPLACE FUNCTION public.enforce_status_transition_path()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status
     AND COALESCE(current_setting('app.allow_post_status_update', true), 'false') <> 'true' THEN
    RAISE EXCEPTION 'Direct status updates are not allowed. Use transition_post_status().';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_status_transition_path ON public.posts;
CREATE TRIGGER trg_enforce_status_transition_path
  BEFORE UPDATE OF status ON public.posts
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_status_transition_path();

CREATE OR REPLACE FUNCTION public.log_initial_post_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.status_history (
    post_id,
    previous_status,
    new_status,
    changed_by,
    notes
  )
  VALUES (
    NEW.id,
    NULL,
    NEW.status,
    NEW.owner_id,
    NULL
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_log_initial_post_status ON public.posts;
CREATE TRIGGER trg_log_initial_post_status
  AFTER INSERT ON public.posts
  FOR EACH ROW
  EXECUTE FUNCTION public.log_initial_post_status();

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
  v_jwt_role text := COALESCE(NULLIF(current_setting('request.jwt.claim.role', true), ''), auth.role());
  v_actor_role text;
  v_current_post public.posts%ROWTYPE;
  v_updated_post public.posts%ROWTYPE;
  v_notes text := NULLIF(BTRIM(p_notes), '');
  v_transition_allowed boolean := false;
BEGIN
  IF v_actor_id IS NULL AND v_jwt_role <> 'service_role' THEN
    RAISE EXCEPTION 'Authentication required';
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

  IF v_jwt_role = 'service_role' THEN
    -- Scheduled jobs and server-side automation run as service_role.
    -- Attribute the change to the post owner where available.
    v_actor_id := v_current_post.owner_id;
    v_actor_role := 'admin';
  ELSE
    SELECT role
    INTO v_actor_role
    FROM public.profiles
    WHERE id = v_actor_id;

    IF v_actor_role IS NULL THEN
      RAISE EXCEPTION 'No profile found for current user';
    END IF;
  END IF;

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

  IF v_actor_role NOT IN ('admin', 'founder', 'content_lead') THEN
    RAISE EXCEPTION 'Role "%" is not allowed to update post status', v_actor_role;
  END IF;

  IF v_actor_role = 'content_lead'
     AND v_current_post.status = 'Review'
     AND p_new_status = 'Approved' THEN
    RAISE EXCEPTION 'Content leads cannot approve posts';
  END IF;

  -- Allow status change only within this transaction and only via this RPC.
  PERFORM set_config('app.allow_post_status_update', 'true', true);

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

DROP POLICY IF EXISTS "Content leads full CRUD on posts" ON public.posts;
DROP POLICY IF EXISTS "Content leads insert posts" ON public.posts;
DROP POLICY IF EXISTS "Content leads update posts" ON public.posts;
DROP POLICY IF EXISTS "Content leads delete posts" ON public.posts;

CREATE POLICY "Content leads insert posts"
  ON public.posts
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role IN ('content_lead', 'founder', 'admin')
    )
  );

CREATE POLICY "Content leads update posts"
  ON public.posts
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role IN ('content_lead', 'founder', 'admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role IN ('content_lead', 'founder', 'admin')
    )
    AND public.can_write_post_status(id, status)
  );

CREATE POLICY "Content leads delete posts"
  ON public.posts
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role IN ('content_lead', 'founder', 'admin')
    )
  );

-- Status history is now write-only through controlled server-side paths.
DROP POLICY IF EXISTS "Authenticated users can insert status history" ON public.status_history;
DROP POLICY IF EXISTS "Users can insert status history" ON public.status_history;

-- ---------------------------------------------------------------------------
-- 3) AI config least-privilege access and public-safe view
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Authenticated users can view ai_config" ON public.ai_generation_config;
DROP POLICY IF EXISTS "Admin/founder can view ai_config" ON public.ai_generation_config;
DROP POLICY IF EXISTS "Users can view own ai_config" ON public.ai_generation_config;

CREATE POLICY "Admin/founder can view ai_config"
  ON public.ai_generation_config
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role IN ('admin', 'founder')
    )
  );

ALTER TABLE public.ai_generation_config
  ADD COLUMN IF NOT EXISTS monthly_ai_quota integer NOT NULL DEFAULT 100;

DROP VIEW IF EXISTS public.ai_generation_config_public;
CREATE VIEW public.ai_generation_config_public AS
SELECT
  id,
  provider,
  model_preference,
  is_enabled,
  monthly_ai_quota,
  created_at,
  updated_at,
  (api_key_encrypted IS NOT NULL AND BTRIM(api_key_encrypted) <> '') AS api_key_configured
FROM public.ai_generation_config;

REVOKE ALL ON TABLE public.ai_generation_config_public FROM PUBLIC;
GRANT SELECT ON TABLE public.ai_generation_config_public TO authenticated;
GRANT SELECT ON TABLE public.ai_generation_config_public TO service_role;

DROP FUNCTION IF EXISTS public.get_ai_public_config();
CREATE OR REPLACE FUNCTION public.get_ai_public_config()
RETURNS TABLE (
  id uuid,
  provider text,
  model_preference text,
  is_enabled boolean,
  monthly_ai_quota integer,
  api_key_configured boolean,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    c.id,
    c.provider::text,
    c.model_preference,
    c.is_enabled,
    COALESCE(c.monthly_ai_quota, 100)::integer AS monthly_ai_quota,
    (c.api_key_encrypted IS NOT NULL AND BTRIM(c.api_key_encrypted) <> '') AS api_key_configured,
    c.created_at,
    c.updated_at
  FROM public.ai_generation_config c
  ORDER BY c.updated_at DESC NULLS LAST
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_ai_public_config() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_ai_public_config() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_ai_public_config() TO service_role;

-- ---------------------------------------------------------------------------
-- 4) Atomic server-side AI quota consumption
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ai_quota_usage (
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  period_start date NOT NULL,
  usage_count integer NOT NULL DEFAULT 0 CHECK (usage_count >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (profile_id, period_start)
);

ALTER TABLE public.ai_quota_usage ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own ai quota usage" ON public.ai_quota_usage;
CREATE POLICY "Users can view own ai quota usage"
  ON public.ai_quota_usage
  FOR SELECT
  USING (profile_id = auth.uid());

DROP FUNCTION IF EXISTS public.check_and_consume_ai_quota(uuid, timestamptz);
CREATE OR REPLACE FUNCTION public.check_and_consume_ai_quota(
  p_profile_id uuid,
  p_usage_at timestamptz DEFAULT now()
)
RETURNS TABLE (
  within_quota boolean,
  used integer,
  quota_limit integer,
  remaining integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_id uuid := auth.uid();
  v_jwt_role text := COALESCE(NULLIF(current_setting('request.jwt.claim.role', true), ''), auth.role());
  v_period_start date := date_trunc('month', COALESCE(p_usage_at, now()))::date;
  v_quota_limit integer := 100;
  v_used integer;
BEGIN
  IF p_profile_id IS NULL THEN
    RAISE EXCEPTION 'Profile id is required';
  END IF;

  IF v_jwt_role <> 'service_role' AND (v_actor_id IS NULL OR v_actor_id <> p_profile_id) THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  SELECT COALESCE(monthly_ai_quota, 100)::integer
  INTO v_quota_limit
  FROM public.ai_generation_config
  ORDER BY updated_at DESC NULLS LAST
  LIMIT 1;

  INSERT INTO public.ai_quota_usage (profile_id, period_start, usage_count, updated_at)
  VALUES (p_profile_id, v_period_start, 1, now())
  ON CONFLICT (profile_id, period_start)
  DO UPDATE
    SET usage_count = public.ai_quota_usage.usage_count + 1,
        updated_at = now()
  WHERE public.ai_quota_usage.usage_count < v_quota_limit
  RETURNING usage_count INTO v_used;

  IF v_used IS NULL THEN
    SELECT usage_count
    INTO v_used
    FROM public.ai_quota_usage
    WHERE profile_id = p_profile_id
      AND period_start = v_period_start;

    RETURN QUERY
    SELECT false, COALESCE(v_used, v_quota_limit), v_quota_limit, 0;
    RETURN;
  END IF;

  RETURN QUERY
  SELECT true, v_used, v_quota_limit, GREATEST(v_quota_limit - v_used, 0);
END;
$$;

REVOKE ALL ON FUNCTION public.check_and_consume_ai_quota(uuid, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_and_consume_ai_quota(uuid, timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION public.check_and_consume_ai_quota(uuid, timestamptz) TO service_role;
