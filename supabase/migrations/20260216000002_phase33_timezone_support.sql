-- Copyright (c) 2026 Cristian Batista. All rights reserved.
-- Licensed under the PolyForm Noncommercial License 1.0.0.
-- Commercial use of this software is strictly prohibited.

-- Phase 33: Timezone Support for Post Scheduling
-- Adds timezone column to posts table so scheduled times are unambiguous.

ALTER TABLE posts
  ADD COLUMN IF NOT EXISTS timezone TEXT NOT NULL DEFAULT 'America/New_York';

COMMENT ON COLUMN posts.timezone IS 'IANA timezone identifier for interpreting post_date + scheduled_time';
