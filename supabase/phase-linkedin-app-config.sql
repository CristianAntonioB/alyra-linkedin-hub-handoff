-- ============================================================================
-- LEGACY STANDALONE SQL SCRIPT (REFERENCE)
-- Canonical migration history is maintained in supabase/migrations/.
-- Do not apply this file to new environments unless performing manual recovery.
-- ============================================================================

-- LinkedIn App Configuration (Phase — LinkedIn Integration)
--
-- Stores LinkedIn Developer App credentials (Client ID, Client Secret, Redirect URI)
-- so admins can configure OAuth credentials from the Settings page instead of
-- relying solely on environment variables.
--
-- Single-row table (team-wide config). Edge functions read from here first,
-- then fall back to environment variables.

CREATE TABLE IF NOT EXISTS linkedin_app_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id TEXT NOT NULL,
  client_secret_encrypted TEXT NOT NULL,
  redirect_uri TEXT NOT NULL,
  configured_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Singleton constraint: only one row allowed
CREATE UNIQUE INDEX IF NOT EXISTS linkedin_app_config_singleton
  ON linkedin_app_config ((true));

-- RLS
ALTER TABLE linkedin_app_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_founder_select_linkedin_app_config"
  ON linkedin_app_config FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'founder')
  ));

CREATE POLICY "admin_founder_insert_linkedin_app_config"
  ON linkedin_app_config FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'founder')
  ));

CREATE POLICY "admin_founder_update_linkedin_app_config"
  ON linkedin_app_config FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'founder')
  ));

CREATE POLICY "admin_founder_delete_linkedin_app_config"
  ON linkedin_app_config FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'founder')
  ));

-- Public config function: returns only client_id + redirect_uri (no secret)
-- Any authenticated user can call this (needed for OAuth flow on frontend)
CREATE OR REPLACE FUNCTION get_linkedin_public_config()
RETURNS TABLE(client_id TEXT, redirect_uri TEXT)
LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT client_id, redirect_uri
  FROM linkedin_app_config
  LIMIT 1;
$$;
