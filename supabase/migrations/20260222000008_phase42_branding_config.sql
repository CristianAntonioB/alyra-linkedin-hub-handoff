-- Copyright (c) 2026 Cristian Batista. All rights reserved.
-- Licensed under the PolyForm Noncommercial License 1.0.0.
-- Commercial use of this software is strictly prohibited.

-- ============================================================
-- Phase 42: Branding Customization
-- Org-wide singleton table for custom branding (app name, logo, tagline).
-- Public storage bucket for logo (visible on login page before auth).
-- ============================================================

-- 1. Create branding_config table (singleton pattern like ai_generation_config)
CREATE TABLE IF NOT EXISTS branding_config (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  app_name    TEXT NOT NULL DEFAULT 'Alyra',
  tagline     TEXT NOT NULL DEFAULT 'LinkedIn Content Hub',
  footer_text TEXT NOT NULL DEFAULT 'Alyra Ventures LinkedIn Operating System',
  logo_url    TEXT,
  updated_by  UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE branding_config ENABLE ROW LEVEL SECURITY;

-- 2. RLS Policies

-- SELECT: public read (branding is non-sensitive, must render on login page pre-auth)
CREATE POLICY "Anyone can view branding_config"
  ON branding_config
  FOR SELECT
  USING (true);

-- INSERT: admin/founder only
CREATE POLICY "Admin/founder can insert branding_config"
  ON branding_config
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'founder')
    )
  );

-- UPDATE: admin/founder only
CREATE POLICY "Admin/founder can update branding_config"
  ON branding_config
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'founder')
    )
  );

-- DELETE: admin/founder only
CREATE POLICY "Admin/founder can delete branding_config"
  ON branding_config
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'founder')
    )
  );

-- 3. Storage bucket: branding (public — logo must be visible on login page)
INSERT INTO storage.buckets (id, name, public)
VALUES ('branding', 'branding', true)
ON CONFLICT (id) DO NOTHING;

-- 4. Storage policies for the branding bucket

-- Anyone can read (public bucket)
CREATE POLICY "Public can read branding bucket"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'branding');

-- Admin/founder can upload
CREATE POLICY "Admin/founder can upload to branding bucket"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'branding'
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'founder')
    )
  );

-- Admin/founder can update
CREATE POLICY "Admin/founder can update branding bucket"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'branding'
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'founder')
    )
  )
  WITH CHECK (
    bucket_id = 'branding'
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'founder')
    )
  );

-- Admin/founder can delete
CREATE POLICY "Admin/founder can delete from branding bucket"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'branding'
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'founder')
    )
  );
