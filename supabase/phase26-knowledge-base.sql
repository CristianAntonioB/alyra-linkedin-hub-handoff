-- ============================================================================
-- LEGACY STANDALONE SQL SCRIPT (REFERENCE)
-- Canonical migration history is maintained in supabase/migrations/.
-- Do not apply this file to new environments unless performing manual recovery.
-- ============================================================================

-- ============================================================
-- Phase 26: Knowledge Base
--
-- Adds a knowledge base for storing brand context, founder
-- stories, documents, and images that feed into AI content
-- generation for LinkedIn posts.
-- ============================================================

-- Knowledge Base Items table
CREATE TABLE IF NOT EXISTS knowledge_base_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  content_text TEXT,                    -- Searchable text for AI context
  item_type TEXT NOT NULL CHECK (item_type IN ('text', 'file', 'image', 'link')),
  file_path TEXT,                       -- Supabase Storage path (null for text-only items)
  file_name TEXT,
  file_size INTEGER,
  file_mime_type TEXT,
  tags TEXT[] DEFAULT '{}',
  created_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_kb_items_created_by ON knowledge_base_items(created_by);
CREATE INDEX IF NOT EXISTS idx_kb_items_item_type ON knowledge_base_items(item_type);
CREATE INDEX IF NOT EXISTS idx_kb_items_tags ON knowledge_base_items USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_kb_items_created_at ON knowledge_base_items(created_at DESC);

-- Row Level Security
ALTER TABLE knowledge_base_items ENABLE ROW LEVEL SECURITY;

-- All authenticated users can CRUD (team-wide knowledge base)
CREATE POLICY "Authenticated users can view KB items"
  ON knowledge_base_items FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert KB items"
  ON knowledge_base_items FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update KB items"
  ON knowledge_base_items FOR UPDATE
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete KB items"
  ON knowledge_base_items FOR DELETE
  USING (auth.uid() IS NOT NULL);

-- Updated_at trigger (reuse existing function if available)
CREATE OR REPLACE FUNCTION update_kb_item_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_kb_items_updated_at
  BEFORE UPDATE ON knowledge_base_items
  FOR EACH ROW
  EXECUTE FUNCTION update_kb_item_updated_at();

-- ============================================================
-- Supabase Storage Bucket
-- Note: The bucket must be created via Supabase Dashboard or
-- supabase CLI: supabase storage create knowledge-base
-- These are the RLS policies for the storage bucket.
-- ============================================================

-- Storage policies for the 'knowledge-base' bucket
CREATE POLICY "Authenticated users can upload to KB bucket"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'knowledge-base' AND auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can read KB bucket"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'knowledge-base' AND auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update KB bucket"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'knowledge-base' AND auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete from KB bucket"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'knowledge-base' AND auth.uid() IS NOT NULL);
