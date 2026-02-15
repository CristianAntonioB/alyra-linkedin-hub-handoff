-- Phase 31: LinkedIn Publish Permissions
-- Adds special_permissions JSONB column to profiles for granular permission delegation.
-- Admins/founders can grant content_leads the ability to publish or schedule LinkedIn posts.

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS special_permissions JSONB DEFAULT '{}'::jsonb;
