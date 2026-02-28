-- Copyright (c) 2026 Cristian Batista. All rights reserved.
-- Licensed under the PolyForm Noncommercial License 1.0.0.
-- Commercial use of this software is strictly prohibited.

-- ============================================================
-- Knowledge Base Enhancements: Per-user Favorites
-- Creates a junction table for per-user KB item favorites.
-- ============================================================

CREATE TABLE IF NOT EXISTS kb_favorites (
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES knowledge_base_items(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, item_id)
);

-- Index for fast lookups by user
CREATE INDEX IF NOT EXISTS idx_kb_favorites_user ON kb_favorites(user_id);

ALTER TABLE kb_favorites ENABLE ROW LEVEL SECURITY;

-- Users can only view their own favorites
DROP POLICY IF EXISTS "Users can view own favorites" ON kb_favorites;
CREATE POLICY "Users can view own favorites"
  ON kb_favorites FOR SELECT
  USING (auth.uid() = user_id);

-- Users can only insert their own favorites
DROP POLICY IF EXISTS "Users can insert own favorites" ON kb_favorites;
CREATE POLICY "Users can insert own favorites"
  ON kb_favorites FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can only delete their own favorites
DROP POLICY IF EXISTS "Users can delete own favorites" ON kb_favorites;
CREATE POLICY "Users can delete own favorites"
  ON kb_favorites FOR DELETE
  USING (auth.uid() = user_id);
