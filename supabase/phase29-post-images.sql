-- ============================================================================
-- LEGACY STANDALONE SQL SCRIPT (REFERENCE)
-- Canonical migration history is maintained in supabase/migrations/.
-- Canonical migration: supabase/migrations/20260214000001_phase29_post_images.sql
-- Do not apply this file to new environments unless performing manual recovery.
-- ============================================================================

-- ============================================================
-- Phase 29: Post Images
-- Adds draft image upload + preview support in the app.
-- LinkedIn publish flow includes image upload via Images API.
-- ============================================================

-- Add image_path column to posts table
ALTER TABLE posts ADD COLUMN IF NOT EXISTS image_path TEXT;

-- ============================================================
-- Supabase Storage Bucket
-- Note: The bucket must be created via Supabase Dashboard or
-- supabase CLI: supabase storage create post-images
-- These are the RLS policies for the storage bucket.
-- ============================================================

-- Storage policies for the 'post-images' bucket
DROP POLICY IF EXISTS "Authenticated users can upload to post-images bucket" ON storage.objects;
CREATE POLICY "Authenticated users can upload to post-images bucket"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'post-images'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Authenticated users can read post-images bucket" ON storage.objects;
CREATE POLICY "Authenticated users can read post-images bucket"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'post-images'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Authenticated users can update post-images bucket" ON storage.objects;
CREATE POLICY "Authenticated users can update post-images bucket"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'post-images'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'post-images'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Authenticated users can delete from post-images bucket" ON storage.objects;
CREATE POLICY "Authenticated users can delete from post-images bucket"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'post-images'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
