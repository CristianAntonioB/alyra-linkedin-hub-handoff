-- Copyright (c) 2026 Cristian Batista. All rights reserved.
-- Licensed under the PolyForm Noncommercial License 1.0.0.
-- Commercial use of this software is strictly prohibited.

-- Phase 41: Tavily Web Research Usage Tracking
--
-- Tracks the number of Tavily API calls per profile per month.
-- The Tavily free tier allows 1,000 searches/month per API key (org-wide).
-- This table enables the frontend to display a usage bar showing
-- current consumption against the limit.

-- ── Table ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.tavily_usage (
  profile_id   uuid        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  period_start date        NOT NULL,
  search_count integer     NOT NULL DEFAULT 0 CHECK (search_count >= 0),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (profile_id, period_start)
);

ALTER TABLE public.tavily_usage ENABLE ROW LEVEL SECURITY;

-- All authenticated users can read (frontend sums across profiles for org-wide total)
CREATE POLICY "Authenticated users can view tavily usage"
  ON public.tavily_usage
  FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- ── RPC: atomic increment (service_role only) ─────────────
CREATE OR REPLACE FUNCTION public.increment_tavily_usage(
  p_profile_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_period_start date := date_trunc('month', now())::date;
BEGIN
  INSERT INTO public.tavily_usage (profile_id, period_start, search_count, updated_at)
  VALUES (p_profile_id, v_period_start, 1, now())
  ON CONFLICT (profile_id, period_start)
  DO UPDATE
    SET search_count = tavily_usage.search_count + 1,
        updated_at   = now();
END;
$$;

REVOKE ALL ON FUNCTION public.increment_tavily_usage(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_tavily_usage(uuid) TO service_role;
