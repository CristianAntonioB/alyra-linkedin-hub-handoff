-- Copyright (c) 2026 Cristian Batista. All rights reserved.
-- Licensed under the PolyForm Noncommercial License 1.0.0.
-- Commercial use of this software is strictly prohibited.

-- Schedule the linkedin-scheduled-publisher cron job (every 5 minutes).
-- pg_cron and pg_net extensions are already enabled on this project.
--
-- This migration was applied with real credentials via CLI.
-- The cron job calls the scheduled-publisher edge function every 5 minutes
-- using pg_net HTTP POST with service_role + internal signature auth.
--
-- To verify: SELECT * FROM cron.job WHERE jobname = 'linkedin-scheduled-publisher';
-- To check runs: SELECT * FROM cron.job_run_details WHERE jobname = 'linkedin-scheduled-publisher' ORDER BY start_time DESC LIMIT 5;

-- (Credentials redacted — job already applied to remote database)
-- SELECT cron.schedule('linkedin-scheduled-publisher', '*/5 * * * *', ...);
