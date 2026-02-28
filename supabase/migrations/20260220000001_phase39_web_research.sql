-- Copyright (c) 2026 Cristian Batista. All rights reserved.
-- Licensed under the PolyForm Noncommercial License 1.0.0.
-- Commercial use of this software is strictly prohibited.

-- Phase 39: Web Research for AI Content Generation
--
-- Adds a toggle column to ai_generation_config for enabling/disabling
-- live web search research before AI generation.  The Tavily API key
-- itself is stored as a Supabase Edge Function secret (TAVILY_API_KEY).

-- 1) New column
ALTER TABLE public.ai_generation_config
  ADD COLUMN IF NOT EXISTS web_research_enabled BOOLEAN NOT NULL DEFAULT true;

-- 2) Recreate the public-safe view to include the new column
DROP VIEW IF EXISTS public.ai_generation_config_public;
CREATE VIEW public.ai_generation_config_public AS
SELECT
  id,
  provider,
  model_preference,
  is_enabled,
  monthly_ai_quota,
  web_research_enabled,
  created_at,
  updated_at,
  (api_key_encrypted IS NOT NULL AND BTRIM(api_key_encrypted) <> '') AS api_key_configured
FROM public.ai_generation_config;

REVOKE ALL ON TABLE public.ai_generation_config_public FROM PUBLIC;
GRANT SELECT ON TABLE public.ai_generation_config_public TO authenticated;
GRANT SELECT ON TABLE public.ai_generation_config_public TO service_role;

-- 3) Recreate the SECURITY DEFINER function to expose the new column
DROP FUNCTION IF EXISTS public.get_ai_public_config();
CREATE OR REPLACE FUNCTION public.get_ai_public_config()
RETURNS TABLE (
  id uuid,
  provider text,
  model_preference text,
  is_enabled boolean,
  monthly_ai_quota integer,
  web_research_enabled boolean,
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
    COALESCE(c.web_research_enabled, true) AS web_research_enabled,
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
