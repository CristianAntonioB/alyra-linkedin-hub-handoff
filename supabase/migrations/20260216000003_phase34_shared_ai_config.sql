-- Copyright (c) 2026 Cristian Batista. All rights reserved.
-- Licensed under the PolyForm Noncommercial License 1.0.0.
-- Commercial use of this software is strictly prohibited.

-- Phase 34: Make ai_generation_config org-wide (shared singleton)
--
-- Previously each user had their own row (profile_id UNIQUE + per-user RLS).
-- Only admin/founder could configure AI in Settings, so other roles saw
-- isConfigured = false and could not use AI Chat.
--
-- Now: all authenticated users can READ the single config row;
-- only admin/founder can INSERT/UPDATE/DELETE.

-- 1. Drop old per-user RLS policies
DROP POLICY IF EXISTS "Users can view own ai_config" ON ai_generation_config;
DROP POLICY IF EXISTS "Users can insert own ai_config" ON ai_generation_config;
DROP POLICY IF EXISTS "Users can update own ai_config" ON ai_generation_config;
DROP POLICY IF EXISTS "Users can delete own ai_config" ON ai_generation_config;

-- 2. New SELECT: all authenticated users can read
DROP POLICY IF EXISTS "Authenticated users can view ai_config" ON ai_generation_config;
CREATE POLICY "Authenticated users can view ai_config"
  ON ai_generation_config
  FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- 3. New INSERT: admin/founder only
DROP POLICY IF EXISTS "Admin/founder can insert ai_config" ON ai_generation_config;
CREATE POLICY "Admin/founder can insert ai_config"
  ON ai_generation_config
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'founder')
    )
  );

-- 4. New UPDATE: admin/founder only
DROP POLICY IF EXISTS "Admin/founder can update ai_config" ON ai_generation_config;
CREATE POLICY "Admin/founder can update ai_config"
  ON ai_generation_config
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'founder')
    )
  );

-- 5. New DELETE: admin/founder only
DROP POLICY IF EXISTS "Admin/founder can delete ai_config" ON ai_generation_config;
CREATE POLICY "Admin/founder can delete ai_config"
  ON ai_generation_config
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'founder')
    )
  );

-- 6. Drop UNIQUE constraint on profile_id (now a shared singleton;
--    profile_id is kept as "configured_by" audit trail)
ALTER TABLE ai_generation_config
  DROP CONSTRAINT IF EXISTS ai_generation_config_profile_id_key;
