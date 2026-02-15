-- ============================================================================
-- LEGACY STANDALONE SQL SCRIPT (REFERENCE)
-- Canonical migration history is maintained in supabase/migrations/.
-- Do not apply this file to new environments unless performing manual recovery.
-- ============================================================================

-- Phase 6: Security Hardening
-- Run this migration after schema.sql, phase4-analytics.sql, and phase5-features.sql

-- ============================================
-- 1. SIGNUP TRIGGER HARDENING
-- ============================================

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    'content_lead'
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    name = EXCLUDED.name,
    updated_at = NOW();

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING 'Failed to create profile for user %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

GRANT EXECUTE ON FUNCTION public.handle_new_user() TO postgres;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;

-- ============================================
-- 2. PROFILE POLICY HARDENING
-- ============================================

DROP POLICY IF EXISTS "Service role can insert profiles" ON profiles;
DROP POLICY IF EXISTS "Users can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;

CREATE POLICY "Users can view all profiles" ON profiles
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- ============================================
-- 3. READ ACCESS HARDENING (NO ANONYMOUS READS)
-- ============================================

-- Reference tables
DROP POLICY IF EXISTS "Anyone can view growth_loop_stages" ON growth_loop_stages;
DROP POLICY IF EXISTS "Anyone can view content_pillars" ON content_pillars;
DROP POLICY IF EXISTS "Anyone can view post_types" ON post_types;

CREATE POLICY "Authenticated users can view growth_loop_stages" ON growth_loop_stages
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can view content_pillars" ON content_pillars
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can view post_types" ON post_types
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- Core app tables
DROP POLICY IF EXISTS "Users can view all posts" ON posts;
DROP POLICY IF EXISTS "Users can view status history" ON status_history;
DROP POLICY IF EXISTS "Users can view lead magnets" ON lead_magnets;

CREATE POLICY "Users can view all posts" ON posts
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can view status history" ON status_history
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can view lead magnets" ON lead_magnets
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- Analytics tables
DROP POLICY IF EXISTS "Users can view post_analytics" ON post_analytics;
DROP POLICY IF EXISTS "Users can view analytics_history" ON analytics_history;

CREATE POLICY "Users can view post_analytics" ON post_analytics
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can view analytics_history" ON analytics_history
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- Phase 5 content tables
DROP POLICY IF EXISTS "Users can view hook_templates" ON hook_templates;
DROP POLICY IF EXISTS "Users can view prompt_templates" ON prompt_templates;
DROP POLICY IF EXISTS "Users can view repurpose_suggestions" ON repurpose_suggestions;

CREATE POLICY "Users can view hook_templates" ON hook_templates
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can view prompt_templates" ON prompt_templates
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can view repurpose_suggestions" ON repurpose_suggestions
  FOR SELECT USING (auth.uid() IS NOT NULL);
