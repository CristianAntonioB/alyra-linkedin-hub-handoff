-- Phase 9: Post Content Enhancements
-- Run this migration after phase7-comments-notifications-audit.sql

-- ============================================
-- 1. ADD CONTENT BODY FIELD TO POSTS
-- ============================================

-- Add content_body column for storing the full post content
ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS content_body TEXT;

-- Add a comment to document the field
COMMENT ON COLUMN public.posts.content_body IS 'Full post content/body text (max 3000 characters recommended)';
