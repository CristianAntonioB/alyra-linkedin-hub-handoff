-- ============================================================================
-- LEGACY STANDALONE SQL SCRIPT (REFERENCE)
-- Canonical migration history is maintained in supabase/migrations/.
-- Do not apply this file to new environments unless performing manual recovery.
-- ============================================================================

-- Phase 8: AI Integration & Workflow Visualization
-- Run this migration after phase7-comments-notifications-audit.sql

-- ============================================
-- 1. AI USAGE METRICS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS public.ai_usage_metrics (
  id            UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  profile_id    UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  provider      TEXT        NOT NULL CHECK (provider IN ('openai', 'anthropic')),
  model         TEXT        NOT NULL,
  action        TEXT        NOT NULL CHECK (action IN ('content', 'hooks', 'ctas', 'repurpose')),
  input_tokens  INT         NOT NULL DEFAULT 0,
  output_tokens INT         NOT NULL DEFAULT 0,
  estimated_cost_cents INT  DEFAULT 0,
  entity_type   TEXT,       -- 'post', 'template', etc.
  entity_id     UUID,
  metadata      JSONB       DEFAULT '{}',
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_ai_usage_profile_created ON public.ai_usage_metrics(profile_id, created_at DESC);
CREATE INDEX idx_ai_usage_action          ON public.ai_usage_metrics(action);
CREATE INDEX idx_ai_usage_provider        ON public.ai_usage_metrics(provider);

-- ============================================
-- 2. WORKFLOW PREFERENCES TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS public.workflow_preferences (
  id              UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  profile_id      UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
  default_view    TEXT        DEFAULT 'calendar' CHECK (default_view IN ('calendar', 'pipeline', 'list')),
  pipeline_collapsed_columns TEXT[] DEFAULT '{}',
  growth_loop_favorites INT[] DEFAULT '{}',
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_workflow_prefs_profile ON public.workflow_preferences(profile_id);

-- ============================================
-- 3. ROW LEVEL SECURITY
-- ============================================

ALTER TABLE public.ai_usage_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_preferences ENABLE ROW LEVEL SECURITY;

-- AI Usage Metrics: Users can view their own; admins can view all
CREATE POLICY "Users can view own ai_usage_metrics" ON public.ai_usage_metrics
  FOR SELECT USING (
    profile_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Only system (via service role) inserts usage metrics, but allow profile owner too
CREATE POLICY "Users can insert own ai_usage_metrics" ON public.ai_usage_metrics
  FOR INSERT WITH CHECK (profile_id = auth.uid());

-- Workflow Preferences: Users can only access their own
CREATE POLICY "Users can view own workflow_preferences" ON public.workflow_preferences
  FOR SELECT USING (profile_id = auth.uid());

CREATE POLICY "Users can insert own workflow_preferences" ON public.workflow_preferences
  FOR INSERT WITH CHECK (profile_id = auth.uid());

CREATE POLICY "Users can update own workflow_preferences" ON public.workflow_preferences
  FOR UPDATE USING (profile_id = auth.uid());

-- ============================================
-- 4. UPDATE TRIGGER FOR WORKFLOW PREFERENCES
-- ============================================

DROP TRIGGER IF EXISTS workflow_preferences_updated_at ON public.workflow_preferences;
CREATE TRIGGER workflow_preferences_updated_at
  BEFORE UPDATE ON public.workflow_preferences
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

-- ============================================
-- 5. ADMIN TEMPLATE MANAGEMENT POLICIES
-- ============================================

-- Allow admins to delete hook templates
DROP POLICY IF EXISTS "Admins can delete hook_templates" ON public.hook_templates;
CREATE POLICY "Admins can delete hook_templates" ON public.hook_templates
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Allow admins to delete prompt templates
DROP POLICY IF EXISTS "Admins can delete prompt_templates" ON public.prompt_templates;
CREATE POLICY "Admins can delete prompt_templates" ON public.prompt_templates
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- ============================================
-- 6. HELPER FUNCTION: GET AI USAGE SUMMARY
-- ============================================

CREATE OR REPLACE FUNCTION public.get_ai_usage_summary(
  p_profile_id UUID,
  p_start_date TIMESTAMPTZ DEFAULT date_trunc('month', NOW()),
  p_end_date TIMESTAMPTZ DEFAULT NOW()
)
RETURNS TABLE (
  total_generations BIGINT,
  total_input_tokens BIGINT,
  total_output_tokens BIGINT,
  total_cost_cents BIGINT,
  by_action JSONB
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(*)::BIGINT AS total_generations,
    COALESCE(SUM(input_tokens), 0)::BIGINT AS total_input_tokens,
    COALESCE(SUM(output_tokens), 0)::BIGINT AS total_output_tokens,
    COALESCE(SUM(estimated_cost_cents), 0)::BIGINT AS total_cost_cents,
    COALESCE(
      jsonb_object_agg(
        action_stats.action,
        jsonb_build_object(
          'count', action_stats.action_count,
          'tokens', action_stats.action_tokens
        )
      ),
      '{}'::JSONB
    ) AS by_action
  FROM public.ai_usage_metrics m
  LEFT JOIN LATERAL (
    SELECT
      m2.action,
      COUNT(*)::BIGINT AS action_count,
      SUM(m2.input_tokens + m2.output_tokens)::BIGINT AS action_tokens
    FROM public.ai_usage_metrics m2
    WHERE m2.profile_id = p_profile_id
      AND m2.created_at >= p_start_date
      AND m2.created_at <= p_end_date
    GROUP BY m2.action
  ) action_stats ON TRUE
  WHERE m.profile_id = p_profile_id
    AND m.created_at >= p_start_date
    AND m.created_at <= p_end_date;
END;
$$;

-- ============================================
-- 7. HELPER FUNCTION: GET POSTS BY STATUS (for pipeline view)
-- ============================================

CREATE OR REPLACE FUNCTION public.get_posts_by_status_counts()
RETURNS TABLE (
  status TEXT,
  count BIGINT
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    status::TEXT,
    COUNT(*)::BIGINT
  FROM public.posts
  GROUP BY status
  ORDER BY
    CASE status
      WHEN 'Planned' THEN 1
      WHEN 'Drafting' THEN 2
      WHEN 'Review' THEN 3
      WHEN 'Approved' THEN 4
      WHEN 'Scheduled' THEN 5
      WHEN 'Posted' THEN 6
    END;
$$;

-- ============================================
-- 8. HELPER FUNCTION: GET POSTS BY GROWTH LOOP STAGE
-- ============================================

CREATE OR REPLACE FUNCTION public.get_posts_by_growth_stage()
RETURNS TABLE (
  stage INT,
  count BIGINT
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    growth_loop_stage AS stage,
    COUNT(*)::BIGINT
  FROM public.posts
  WHERE growth_loop_stage IS NOT NULL
  GROUP BY growth_loop_stage
  ORDER BY growth_loop_stage;
$$;
