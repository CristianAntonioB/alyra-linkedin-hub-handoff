-- ============================================================================
-- LEGACY STANDALONE SQL SCRIPT (REFERENCE)
-- Canonical migration history is maintained in supabase/migrations/.
-- Do not apply this file to new environments unless performing manual recovery.
-- ============================================================================

-- Phase 20: Settings & Profile
-- Adds notification_prefs JSONB column to profiles for per-user notification preferences.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS notification_prefs JSONB DEFAULT '{}'::jsonb;

-- Allow the existing "Users can update own profile" RLS policy to cover this column
-- (it already permits UPDATE WHERE auth.uid() = id).
