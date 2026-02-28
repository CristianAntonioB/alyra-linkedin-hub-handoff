-- Copyright (c) 2026 Cristian Batista. All rights reserved.
-- Licensed under the PolyForm Noncommercial License 1.0.0.
-- Commercial use of this software is strictly prohibited.

-- Fix: Set security_invoker on ai_generation_config_public view
-- Supabase security advisor flagged this view as using SECURITY DEFINER
-- (the default for views, which uses the view owner's permissions).
-- Setting security_invoker = on makes the view check the querying user's
-- own RLS policies instead.

DROP VIEW IF EXISTS public.ai_generation_config_public;
CREATE VIEW public.ai_generation_config_public
WITH (security_invoker = on) AS
SELECT
  id,
  provider,
  model_preference,
  is_enabled,
  monthly_ai_quota,
  monthly_cost_budget_cents,
  web_research_enabled,
  created_at,
  updated_at,
  (api_key_encrypted IS NOT NULL AND BTRIM(api_key_encrypted) <> '') AS api_key_configured
FROM public.ai_generation_config;

REVOKE ALL ON TABLE public.ai_generation_config_public FROM PUBLIC;
GRANT SELECT ON TABLE public.ai_generation_config_public TO authenticated;
GRANT SELECT ON TABLE public.ai_generation_config_public TO service_role;
