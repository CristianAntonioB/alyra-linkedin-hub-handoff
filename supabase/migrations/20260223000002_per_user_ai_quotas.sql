-- Copyright (c) 2026 Cristian Batista. All rights reserved.
-- Licensed under the PolyForm Noncommercial License 1.0.0.
-- Commercial use of this software is strictly prohibited.

-- Phase 45: Per-User AI Quota & Budget Limits
--
-- Adds optional per-user overrides for AI quota and cost budget.
-- NULL values mean "use the org-wide default from ai_generation_config".
-- Only admins/founders can manage these overrides.

-- ─── 1. New table: ai_user_quotas ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.ai_user_quotas (
  profile_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  monthly_ai_quota integer DEFAULT NULL,
  monthly_cost_budget_cents integer DEFAULT NULL,
  updated_by uuid NOT NULL REFERENCES public.profiles(id),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.ai_user_quotas ENABLE ROW LEVEL SECURITY;

-- Users can read their own quota settings
DROP POLICY IF EXISTS "Users can view own ai_user_quotas" ON public.ai_user_quotas;
CREATE POLICY "Users can view own ai_user_quotas"
  ON public.ai_user_quotas
  FOR SELECT
  USING (profile_id = auth.uid());

-- Admins can read all quota settings
DROP POLICY IF EXISTS "Admins can view all ai_user_quotas" ON public.ai_user_quotas;
CREATE POLICY "Admins can view all ai_user_quotas"
  ON public.ai_user_quotas
  FOR SELECT
  USING (public.user_has_permission('can_view_ai_metrics'));

-- Admins can insert/update/delete quota settings
DROP POLICY IF EXISTS "Admins can manage ai_user_quotas" ON public.ai_user_quotas;
CREATE POLICY "Admins can manage ai_user_quotas"
  ON public.ai_user_quotas
  FOR ALL
  USING (public.user_has_permission('can_view_ai_metrics'))
  WITH CHECK (public.user_has_permission('can_view_ai_metrics'));


-- ─── 2. Update ai_quota_usage RLS: let admins read all users ─────────────────
DROP POLICY IF EXISTS "Users can view own ai quota usage" ON public.ai_quota_usage;
DROP POLICY IF EXISTS "Users or admins can view ai quota usage" ON public.ai_quota_usage;
CREATE POLICY "Users or admins can view ai quota usage"
  ON public.ai_quota_usage
  FOR SELECT
  USING (
    profile_id = auth.uid()
    OR public.user_has_permission('can_view_ai_metrics')
  );


-- ─── 3. RPC: get_user_effective_quota ─────────────────────────────────────────
-- Returns the effective quota and budget for a given user,
-- falling back to org-wide defaults when no per-user override is set.
DROP FUNCTION IF EXISTS public.get_user_effective_quota(uuid);
CREATE OR REPLACE FUNCTION public.get_user_effective_quota(p_profile_id uuid)
RETURNS TABLE (
  monthly_ai_quota integer,
  monthly_cost_budget_cents integer,
  is_custom_quota boolean,
  is_custom_budget boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_quota integer;
  v_user_budget integer;
  v_org_quota integer;
  v_org_budget integer;
BEGIN
  -- Read per-user overrides (may be NULL)
  SELECT uq.monthly_ai_quota, uq.monthly_cost_budget_cents
  INTO v_user_quota, v_user_budget
  FROM public.ai_user_quotas uq
  WHERE uq.profile_id = p_profile_id;

  -- Read org-wide defaults
  SELECT COALESCE(c.monthly_ai_quota, 100)::integer, c.monthly_cost_budget_cents
  INTO v_org_quota, v_org_budget
  FROM public.ai_generation_config c
  ORDER BY c.updated_at DESC NULLS LAST
  LIMIT 1;

  -- Fall back if no org config exists
  v_org_quota := COALESCE(v_org_quota, 100);

  RETURN QUERY
  SELECT
    COALESCE(v_user_quota, v_org_quota),
    COALESCE(v_user_budget, v_org_budget),
    v_user_quota IS NOT NULL,
    v_user_budget IS NOT NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.get_user_effective_quota(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_user_effective_quota(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_effective_quota(uuid) TO service_role;


-- ─── 4. RPC: set_user_quota ──────────────────────────────────────────────────
-- Admin-only: upserts per-user quota/budget overrides.
-- Pass NULL for either value to clear the override (revert to org default).
DROP FUNCTION IF EXISTS public.set_user_quota(uuid, integer, integer);
CREATE OR REPLACE FUNCTION public.set_user_quota(
  p_profile_id uuid,
  p_quota integer DEFAULT NULL,
  p_budget_cents integer DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Permission check: must have can_view_ai_metrics (admin/founder)
  IF NOT public.user_has_permission('can_view_ai_metrics') THEN
    RAISE EXCEPTION 'Forbidden: insufficient permissions';
  END IF;

  IF p_quota IS NULL AND p_budget_cents IS NULL THEN
    -- Both NULL → remove the override row entirely
    DELETE FROM public.ai_user_quotas WHERE profile_id = p_profile_id;
  ELSE
    INSERT INTO public.ai_user_quotas (profile_id, monthly_ai_quota, monthly_cost_budget_cents, updated_by, updated_at)
    VALUES (p_profile_id, p_quota, p_budget_cents, auth.uid(), now())
    ON CONFLICT (profile_id)
    DO UPDATE SET
      monthly_ai_quota = p_quota,
      monthly_cost_budget_cents = p_budget_cents,
      updated_by = auth.uid(),
      updated_at = now();
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.set_user_quota(uuid, integer, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_user_quota(uuid, integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_user_quota(uuid, integer, integer) TO service_role;


-- ─── 5. Update check_and_consume_ai_quota to respect per-user overrides ──────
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

  -- Check per-user override first, fall back to org-wide config
  SELECT COALESCE(
    (SELECT uq.monthly_ai_quota FROM public.ai_user_quotas uq WHERE uq.profile_id = p_profile_id),
    (SELECT COALESCE(c.monthly_ai_quota, 100) FROM public.ai_generation_config c ORDER BY c.updated_at DESC NULLS LAST LIMIT 1),
    100
  )::integer INTO v_quota_limit;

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
