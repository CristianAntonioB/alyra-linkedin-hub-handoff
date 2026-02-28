-- Copyright (c) 2026 Cristian Batista. All rights reserved.
-- Licensed under the PolyForm Noncommercial License 1.0.0.
-- Commercial use of this software is strictly prohibited.

-- =============================================================================
-- Configurable Strategy Settings
-- Makes strategy dropdown categories (content pillars, post types, CTA types,
-- growth loop stages, lead magnets, target audiences) editable from Settings.
-- Adds visibility toggles and a new can_manage_strategy permission.
-- =============================================================================

-- =============================================================================
-- 1. Add sort_order and is_active to existing reference tables
-- =============================================================================

-- content_pillars
ALTER TABLE public.content_pillars
  ADD COLUMN IF NOT EXISTS sort_order INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

UPDATE public.content_pillars SET sort_order = id WHERE sort_order = 0;

-- post_types
ALTER TABLE public.post_types
  ADD COLUMN IF NOT EXISTS sort_order INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

UPDATE public.post_types SET sort_order = id WHERE sort_order = 0;

-- growth_loop_stages
ALTER TABLE public.growth_loop_stages
  ADD COLUMN IF NOT EXISTS sort_order INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

UPDATE public.growth_loop_stages SET sort_order = stage_number WHERE sort_order = 0;

-- lead_magnets (already has status='Retired' as archive — just add sort_order)
ALTER TABLE public.lead_magnets
  ADD COLUMN IF NOT EXISTS sort_order INT NOT NULL DEFAULT 0;

-- =============================================================================
-- 2. Create cta_types table
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.cta_types (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL UNIQUE,
  label       TEXT NOT NULL,
  description TEXT,
  example_copy TEXT,
  best_for    TEXT,
  sort_order  INT NOT NULL DEFAULT 0,
  is_active   BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.cta_types ENABLE ROW LEVEL SECURITY;

-- Seed with current hardcoded values
INSERT INTO public.cta_types (name, label, description, example_copy, best_for, sort_order) VALUES
  ('Question', 'Question', 'End with a thought-provoking question to spark comments', 'What has been your experience with...?', 'Thought leadership, community building', 1),
  ('DM', 'DM', 'Invite readers to send you a direct message', 'DM me "GUIDE" to get the full breakdown', 'Lead generation, high-value offers', 2),
  ('Comment', 'Comment', 'Ask readers to share their opinion in the comments', 'Drop a comment below with your #1 tip', 'Engagement boost, algorithm visibility', 3),
  ('Link', 'Link', 'Direct readers to an external resource or landing page', 'Grab the full checklist here: [link]', 'Traffic driving, lead magnets', 4),
  ('Poll', 'Poll', 'Create an interactive poll for quick audience engagement', 'Vote below — which approach do you prefer?', 'Market research, easy engagement', 5),
  ('None', 'None', 'No explicit call-to-action', '', 'Storytelling, brand awareness', 6)
ON CONFLICT (name) DO NOTHING;

-- =============================================================================
-- 3. Create target_audiences table
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.target_audiences (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL UNIQUE,
  description TEXT,
  sort_order  INT NOT NULL DEFAULT 0,
  is_active   BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.target_audiences ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- 4. Add target_audience_id FK to posts
-- =============================================================================

ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS target_audience_id INT REFERENCES public.target_audiences(id) ON DELETE SET NULL;

-- =============================================================================
-- 5. Create strategy_category_config table
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.strategy_category_config (
  id           SERIAL PRIMARY KEY,
  category_key TEXT NOT NULL UNIQUE,
  label        TEXT NOT NULL,
  is_visible   BOOLEAN NOT NULL DEFAULT true,
  sort_order   INT NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.strategy_category_config ENABLE ROW LEVEL SECURITY;

INSERT INTO public.strategy_category_config (category_key, label, is_visible, sort_order) VALUES
  ('content_pillars',    'Content Pillar',     true, 1),
  ('post_types',         'Post Type',          true, 2),
  ('growth_loop_stages', 'Growth Loop Stage',  true, 3),
  ('cta_types',          'CTA Type',           true, 4),
  ('lead_magnets',       'Lead Magnet',        true, 5),
  ('target_audiences',   'Target Audience',    true, 6)
ON CONFLICT (category_key) DO NOTHING;

-- =============================================================================
-- 6. Add can_manage_strategy permission to roles
-- =============================================================================

-- Owner
UPDATE public.custom_roles
SET permissions = permissions || '{"can_manage_strategy": true}'::jsonb
WHERE id = '11111111-1111-1111-1111-111111111111';

-- Admin
UPDATE public.custom_roles
SET permissions = permissions || '{"can_manage_strategy": true}'::jsonb
WHERE id = '22222222-2222-2222-2222-222222222222';

-- Content Lead
UPDATE public.custom_roles
SET permissions = permissions || '{"can_manage_strategy": false}'::jsonb
WHERE id = '33333333-3333-3333-3333-333333333333';

-- =============================================================================
-- 7. RLS policies
-- =============================================================================

-- Enable RLS on reference tables that may not have had it
ALTER TABLE public.content_pillars ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.growth_loop_stages ENABLE ROW LEVEL SECURITY;

-- ─── content_pillars ───
DROP POLICY IF EXISTS "Authenticated users can view content_pillars" ON public.content_pillars;
CREATE POLICY "Authenticated users can view content_pillars"
  ON public.content_pillars FOR SELECT
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Strategy managers can insert content_pillars" ON public.content_pillars;
CREATE POLICY "Strategy managers can insert content_pillars"
  ON public.content_pillars FOR INSERT
  WITH CHECK (public.user_has_permission('can_manage_strategy'));

DROP POLICY IF EXISTS "Strategy managers can update content_pillars" ON public.content_pillars;
CREATE POLICY "Strategy managers can update content_pillars"
  ON public.content_pillars FOR UPDATE
  USING (public.user_has_permission('can_manage_strategy'));

DROP POLICY IF EXISTS "Strategy managers can delete content_pillars" ON public.content_pillars;
CREATE POLICY "Strategy managers can delete content_pillars"
  ON public.content_pillars FOR DELETE
  USING (public.user_has_permission('can_manage_strategy'));

-- ─── post_types ───
DROP POLICY IF EXISTS "Authenticated users can view post_types" ON public.post_types;
CREATE POLICY "Authenticated users can view post_types"
  ON public.post_types FOR SELECT
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Strategy managers can insert post_types" ON public.post_types;
CREATE POLICY "Strategy managers can insert post_types"
  ON public.post_types FOR INSERT
  WITH CHECK (public.user_has_permission('can_manage_strategy'));

DROP POLICY IF EXISTS "Strategy managers can update post_types" ON public.post_types;
CREATE POLICY "Strategy managers can update post_types"
  ON public.post_types FOR UPDATE
  USING (public.user_has_permission('can_manage_strategy'));

DROP POLICY IF EXISTS "Strategy managers can delete post_types" ON public.post_types;
CREATE POLICY "Strategy managers can delete post_types"
  ON public.post_types FOR DELETE
  USING (public.user_has_permission('can_manage_strategy'));

-- ─── growth_loop_stages ───
DROP POLICY IF EXISTS "Authenticated users can view growth_loop_stages" ON public.growth_loop_stages;
CREATE POLICY "Authenticated users can view growth_loop_stages"
  ON public.growth_loop_stages FOR SELECT
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Strategy managers can insert growth_loop_stages" ON public.growth_loop_stages;
CREATE POLICY "Strategy managers can insert growth_loop_stages"
  ON public.growth_loop_stages FOR INSERT
  WITH CHECK (public.user_has_permission('can_manage_strategy'));

DROP POLICY IF EXISTS "Strategy managers can update growth_loop_stages" ON public.growth_loop_stages;
CREATE POLICY "Strategy managers can update growth_loop_stages"
  ON public.growth_loop_stages FOR UPDATE
  USING (public.user_has_permission('can_manage_strategy'));

DROP POLICY IF EXISTS "Strategy managers can delete growth_loop_stages" ON public.growth_loop_stages;
CREATE POLICY "Strategy managers can delete growth_loop_stages"
  ON public.growth_loop_stages FOR DELETE
  USING (public.user_has_permission('can_manage_strategy'));

-- ─── cta_types ───
DROP POLICY IF EXISTS "Authenticated users can view cta_types" ON public.cta_types;
CREATE POLICY "Authenticated users can view cta_types"
  ON public.cta_types FOR SELECT
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Strategy managers can insert cta_types" ON public.cta_types;
CREATE POLICY "Strategy managers can insert cta_types"
  ON public.cta_types FOR INSERT
  WITH CHECK (public.user_has_permission('can_manage_strategy'));

DROP POLICY IF EXISTS "Strategy managers can update cta_types" ON public.cta_types;
CREATE POLICY "Strategy managers can update cta_types"
  ON public.cta_types FOR UPDATE
  USING (public.user_has_permission('can_manage_strategy'));

DROP POLICY IF EXISTS "Strategy managers can delete cta_types" ON public.cta_types;
CREATE POLICY "Strategy managers can delete cta_types"
  ON public.cta_types FOR DELETE
  USING (public.user_has_permission('can_manage_strategy'));

-- ─── target_audiences ───
DROP POLICY IF EXISTS "Authenticated users can view target_audiences" ON public.target_audiences;
CREATE POLICY "Authenticated users can view target_audiences"
  ON public.target_audiences FOR SELECT
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Strategy managers can insert target_audiences" ON public.target_audiences;
CREATE POLICY "Strategy managers can insert target_audiences"
  ON public.target_audiences FOR INSERT
  WITH CHECK (public.user_has_permission('can_manage_strategy'));

DROP POLICY IF EXISTS "Strategy managers can update target_audiences" ON public.target_audiences;
CREATE POLICY "Strategy managers can update target_audiences"
  ON public.target_audiences FOR UPDATE
  USING (public.user_has_permission('can_manage_strategy'));

DROP POLICY IF EXISTS "Strategy managers can delete target_audiences" ON public.target_audiences;
CREATE POLICY "Strategy managers can delete target_audiences"
  ON public.target_audiences FOR DELETE
  USING (public.user_has_permission('can_manage_strategy'));

-- ─── lead_magnets — replace old policy with strategy-manager policy ───
DROP POLICY IF EXISTS "Content leads manage lead magnets" ON public.lead_magnets;

DROP POLICY IF EXISTS "Authenticated users can view lead_magnets" ON public.lead_magnets;
CREATE POLICY "Authenticated users can view lead_magnets"
  ON public.lead_magnets FOR SELECT
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Strategy managers can insert lead_magnets" ON public.lead_magnets;
CREATE POLICY "Strategy managers can insert lead_magnets"
  ON public.lead_magnets FOR INSERT
  WITH CHECK (public.user_has_permission('can_manage_strategy'));

DROP POLICY IF EXISTS "Strategy managers can update lead_magnets" ON public.lead_magnets;
CREATE POLICY "Strategy managers can update lead_magnets"
  ON public.lead_magnets FOR UPDATE
  USING (public.user_has_permission('can_manage_strategy'));

DROP POLICY IF EXISTS "Strategy managers can delete lead_magnets" ON public.lead_magnets;
CREATE POLICY "Strategy managers can delete lead_magnets"
  ON public.lead_magnets FOR DELETE
  USING (public.user_has_permission('can_manage_strategy'));

-- ─── strategy_category_config ───
DROP POLICY IF EXISTS "Authenticated users can view strategy_category_config" ON public.strategy_category_config;
CREATE POLICY "Authenticated users can view strategy_category_config"
  ON public.strategy_category_config FOR SELECT
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Strategy managers can update strategy_category_config" ON public.strategy_category_config;
CREATE POLICY "Strategy managers can update strategy_category_config"
  ON public.strategy_category_config FOR UPDATE
  USING (public.user_has_permission('can_manage_strategy'));
