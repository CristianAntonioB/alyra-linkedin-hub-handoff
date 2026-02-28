-- Copyright (c) 2026 Cristian Batista. All rights reserved.
-- Licensed under the PolyForm Noncommercial License 1.0.0.
-- Commercial use of this software is strictly prohibited.

-- Phase 32: Scheduled Publisher Cron Job
--
-- Activates the scheduled-publisher edge function to run every 5 minutes
-- via pg_cron + pg_net. This is what makes "Schedule" actually publish
-- posts to LinkedIn at their scheduled date/time.
--
-- PREREQUISITES:
--   1. Enable pg_cron extension: Supabase Dashboard → Database → Extensions
--   2. pg_net should already be enabled by default
--   3. The scheduled-publisher edge function must be deployed
--
-- IMPORTANT: Replace the two placeholders below before executing:
--   - YOUR_PROJECT_REF  → your Supabase project reference (e.g. abcdefghijkl)
--   - YOUR_SERVICE_ROLE_KEY → your project's service_role key (Settings → API)
--   - YOUR_SCHEDULED_PUBLISHER_SIGNATURE → value of edge secret SCHEDULED_PUBLISHER_SIGNATURE
--
-- Run this SQL in the Supabase SQL Editor, NOT via local migrations,
-- because it requires project-specific secrets.

-- Ensure pg_net is available
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

-- Remove existing job if re-running this script
SELECT cron.unschedule('linkedin-scheduled-publisher')
WHERE EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'linkedin-scheduled-publisher'
);

-- Create the cron job: every 5 minutes
SELECT cron.schedule(
  'linkedin-scheduled-publisher',
  '*/5 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://YOUR_PROJECT_REF.supabase.co/functions/v1/scheduled-publisher',
    headers := '{"Authorization": "Bearer YOUR_SERVICE_ROLE_KEY", "X-Internal-Signature": "YOUR_SCHEDULED_PUBLISHER_SIGNATURE", "Content-Type": "application/json"}'::jsonb,
    body := '{}'::jsonb
  ) AS request_id;
  $$
);

-- Verify the job was created:
-- SELECT * FROM cron.job WHERE jobname = 'linkedin-scheduled-publisher';
--
-- Check execution history:
-- SELECT * FROM cron.job_run_details ORDER BY start_time DESC LIMIT 10;
--
-- To disable:
-- SELECT cron.unschedule('linkedin-scheduled-publisher');
--
-- ============================================================================
-- ALTERNATIVE: External Cron (if pg_cron is not available)
-- ============================================================================
-- Use any external scheduler (GitHub Actions, Cloud Scheduler, etc.) to
-- POST to your edge function every 5 minutes:
--
--   curl -X POST \
--     https://YOUR_PROJECT_REF.supabase.co/functions/v1/scheduled-publisher \
--     -H "Authorization: Bearer YOUR_SERVICE_ROLE_KEY" \
--     -H "X-Internal-Signature: YOUR_SCHEDULED_PUBLISHER_SIGNATURE" \
--     -H "Content-Type: application/json" \
--     -d '{}'
