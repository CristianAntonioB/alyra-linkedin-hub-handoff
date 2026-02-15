-- ============================================================================
-- LEGACY STANDALONE SQL SCRIPT (REFERENCE)
-- Canonical migration history is maintained in supabase/migrations/.
-- Do not apply this file to new environments unless performing manual recovery.
-- ============================================================================

-- Phase 10: LinkedIn Team Connection Support
-- Enables a shared team LinkedIn account for posting

-- ============================================================================
-- 1. ADD TEAM CONNECTION FLAG
-- ============================================================================

-- Add is_team_connection column to linkedin_connections
ALTER TABLE linkedin_connections
  ADD COLUMN IF NOT EXISTS is_team_connection BOOLEAN DEFAULT false;

-- Add comment for documentation
COMMENT ON COLUMN linkedin_connections.is_team_connection IS
  'When true, this connection is shared across the team for posting. Only one active team connection allowed.';

-- ============================================================================
-- 2. UNIQUE CONSTRAINT FOR TEAM CONNECTION
-- ============================================================================

-- Unique partial index: only one active team connection allowed at a time
CREATE UNIQUE INDEX IF NOT EXISTS idx_linkedin_one_team_connection
  ON linkedin_connections (is_team_connection)
  WHERE is_team_connection = true AND is_active = true;

-- ============================================================================
-- 3. RLS POLICIES FOR TEAM CONNECTIONS
-- ============================================================================

-- Drop existing policies if they exist (for clean re-run)
DROP POLICY IF EXISTS "Team members can view team connections" ON linkedin_connections;
DROP POLICY IF EXISTS "Admins can manage team connections" ON linkedin_connections;

-- All authenticated team members can view team connection (for posting)
CREATE POLICY "Team members can view team connections" ON linkedin_connections
  FOR SELECT USING (
    is_team_connection = true
    AND is_active = true
  );

-- Only admins/founders can insert/update/delete team connections
CREATE POLICY "Admins can manage team connections" ON linkedin_connections
  FOR ALL USING (
    is_team_connection = true
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'founder')
    )
  );

-- ============================================================================
-- 4. HELPER FUNCTION: Get Team Connection
-- ============================================================================

CREATE OR REPLACE FUNCTION get_team_linkedin_connection()
RETURNS TABLE (
  id UUID,
  linkedin_member_id TEXT,
  token_expires_at TIMESTAMPTZ,
  is_active BOOLEAN
)
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT
    lc.id,
    lc.linkedin_member_id,
    lc.token_expires_at,
    lc.is_active
  FROM linkedin_connections lc
  WHERE lc.is_team_connection = true
    AND lc.is_active = true
  LIMIT 1;
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION get_team_linkedin_connection() TO authenticated;

COMMENT ON FUNCTION get_team_linkedin_connection() IS
  'Returns the active team LinkedIn connection if one exists. Used by team members to check connection status for posting.';

-- ============================================================================
-- 5. SCHEDULED PUBLISHER CRON JOB (Requires pg_cron and pg_net extensions)
-- ============================================================================

-- Note: This cron job requires the pg_cron extension enabled on your Supabase project.
-- You can enable it in the Supabase Dashboard under Database > Extensions.
--
-- After running this migration, set up the cron job manually in the Supabase Dashboard
-- or via SQL if pg_cron is enabled:

-- Example cron job setup (run every 5 minutes):
-- SELECT cron.schedule(
--   'linkedin-scheduled-publisher',
--   '*/5 * * * *',
--   $$
--   SELECT net.http_post(
--     url := 'https://YOUR_PROJECT_REF.supabase.co/functions/v1/scheduled-publisher',
--     headers := '{"Authorization": "Bearer YOUR_SERVICE_ROLE_KEY", "Content-Type": "application/json"}'::jsonb,
--     body := '{}'::jsonb
--   ) AS request_id;
--   $$
-- );

-- To disable the cron job:
-- SELECT cron.unschedule('linkedin-scheduled-publisher');
