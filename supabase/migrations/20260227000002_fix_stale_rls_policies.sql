-- Copyright (c) 2026 Cristian Batista. All rights reserved.
-- Licensed under the PolyForm Noncommercial License 1.0.0.
-- Commercial use of this software is strictly prohibited.

-- =============================================================================
-- Fix stale RLS policies discovered during pre-launch permission audit
-- =============================================================================

-- =============================================================================
-- 1. post_frameworks: Replace old role-text policy with permission-based policy
--
-- The "Admins can manage frameworks" policy (phase 28) checks the old
-- profiles.role text column. After phase 43 migrated to role_id + custom_roles,
-- new users never get the role text column populated, so this policy silently
-- fails for any admin invited after the migration.
-- =============================================================================

DROP POLICY IF EXISTS "Admins can manage frameworks" ON public.post_frameworks;

CREATE POLICY "Template managers can insert frameworks"
  ON public.post_frameworks FOR INSERT
  WITH CHECK (public.user_has_permission('can_manage_templates'));

CREATE POLICY "Template managers can update frameworks"
  ON public.post_frameworks FOR UPDATE
  USING (public.user_has_permission('can_manage_templates'));

CREATE POLICY "Template managers can delete frameworks"
  ON public.post_frameworks FOR DELETE
  USING (public.user_has_permission('can_manage_templates'));

-- =============================================================================
-- 2. strategy_category_config: Add missing INSERT and DELETE policies
--
-- Only SELECT and UPDATE were created in the strategy_settings migration.
-- =============================================================================

DROP POLICY IF EXISTS "Strategy managers can insert strategy_category_config" ON public.strategy_category_config;
CREATE POLICY "Strategy managers can insert strategy_category_config"
  ON public.strategy_category_config FOR INSERT
  WITH CHECK (public.user_has_permission('can_manage_strategy'));

DROP POLICY IF EXISTS "Strategy managers can delete strategy_category_config" ON public.strategy_category_config;
CREATE POLICY "Strategy managers can delete strategy_category_config"
  ON public.strategy_category_config FOR DELETE
  USING (public.user_has_permission('can_manage_strategy'));
