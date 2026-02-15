-- ============================================================================
-- LEGACY STANDALONE SQL SCRIPT (REFERENCE)
-- Canonical migration history is maintained in supabase/migrations/.
-- Do not apply this file to new environments unless performing manual recovery.
-- ============================================================================

-- Alyra LinkedIn Content Hub - Phase 4: Analytics & Reporting
-- Run this migration AFTER the main schema.sql

-- ============================================
-- 1. UPDATE POSTS TABLE
-- ============================================

-- Add LinkedIn-specific fields to posts table
ALTER TABLE posts ADD COLUMN IF NOT EXISTS linkedin_post_urn TEXT;
ALTER TABLE posts ADD COLUMN IF NOT EXISTS posted_at TIMESTAMPTZ;

-- Index for finding posts by LinkedIn URN
CREATE INDEX IF NOT EXISTS idx_posts_linkedin_urn ON posts(linkedin_post_urn) WHERE linkedin_post_urn IS NOT NULL;

-- ============================================
-- 2. LINKEDIN CONNECTIONS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS linkedin_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  linkedin_member_id TEXT NOT NULL,
  access_token TEXT NOT NULL,
  refresh_token TEXT,
  token_expires_at TIMESTAMPTZ NOT NULL,
  scopes TEXT[] NOT NULL DEFAULT '{}',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(profile_id)
);

-- ============================================
-- 3. POST ANALYTICS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS post_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
  linkedin_post_urn TEXT,

  -- Core Metrics
  impressions INTEGER DEFAULT 0,
  reach INTEGER DEFAULT 0,
  reactions_total INTEGER DEFAULT 0,
  comments_count INTEGER DEFAULT 0,
  reposts_count INTEGER DEFAULT 0,
  clicks_total INTEGER DEFAULT 0,

  -- Reaction Breakdown (JSON for flexibility)
  reactions_breakdown JSONB DEFAULT '{}',
  -- Example: { "like": 10, "celebrate": 5, "support": 2, "love": 3, "insightful": 8, "funny": 1 }

  -- Calculated Metrics
  engagement_rate DECIMAL(5,4), -- e.g., 0.0523 = 5.23%

  -- Sync Metadata
  synced_at TIMESTAMPTZ DEFAULT NOW(),
  sync_source TEXT DEFAULT 'linkedin_api' CHECK (sync_source IN ('linkedin_api', 'manual')),

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Unique constraint: one analytics record per post
CREATE UNIQUE INDEX IF NOT EXISTS idx_post_analytics_post_id ON post_analytics(post_id);
-- Index for finding posts needing sync
CREATE INDEX IF NOT EXISTS idx_post_analytics_synced_at ON post_analytics(synced_at);

-- ============================================
-- 4. ANALYTICS HISTORY TABLE (Daily Snapshots)
-- ============================================

CREATE TABLE IF NOT EXISTS analytics_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
  snapshot_date DATE NOT NULL,

  impressions INTEGER DEFAULT 0,
  reach INTEGER DEFAULT 0,
  reactions_total INTEGER DEFAULT 0,
  comments_count INTEGER DEFAULT 0,
  reposts_count INTEGER DEFAULT 0,
  engagement_rate DECIMAL(5,4),

  created_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(post_id, snapshot_date)
);

CREATE INDEX IF NOT EXISTS idx_analytics_history_date ON analytics_history(snapshot_date);
CREATE INDEX IF NOT EXISTS idx_analytics_history_post_date ON analytics_history(post_id, snapshot_date);

-- ============================================
-- 5. SYNC LOGS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS sync_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES profiles(id),
  sync_type TEXT NOT NULL CHECK (sync_type IN ('full', 'incremental', 'single_post')),
  status TEXT NOT NULL CHECK (status IN ('pending', 'running', 'completed', 'failed')),
  posts_synced INTEGER DEFAULT 0,
  error_message TEXT,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- ============================================
-- 6. ROW LEVEL SECURITY
-- ============================================

-- Enable RLS on new tables
ALTER TABLE linkedin_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE sync_logs ENABLE ROW LEVEL SECURITY;

-- LinkedIn Connections: Users can only see/manage their own
DROP POLICY IF EXISTS "Users can view own linkedin_connection" ON linkedin_connections;
DROP POLICY IF EXISTS "Users can insert own linkedin_connection" ON linkedin_connections;
DROP POLICY IF EXISTS "Users can update own linkedin_connection" ON linkedin_connections;
DROP POLICY IF EXISTS "Users can delete own linkedin_connection" ON linkedin_connections;

CREATE POLICY "Users can view own linkedin_connection" ON linkedin_connections
  FOR SELECT USING (profile_id = auth.uid());

CREATE POLICY "Users can insert own linkedin_connection" ON linkedin_connections
  FOR INSERT WITH CHECK (profile_id = auth.uid());

CREATE POLICY "Users can update own linkedin_connection" ON linkedin_connections
  FOR UPDATE USING (profile_id = auth.uid());

CREATE POLICY "Users can delete own linkedin_connection" ON linkedin_connections
  FOR DELETE USING (profile_id = auth.uid());

-- Post Analytics: Everyone can read (same as posts)
DROP POLICY IF EXISTS "Users can view post_analytics" ON post_analytics;
DROP POLICY IF EXISTS "Content leads can manage post_analytics" ON post_analytics;

CREATE POLICY "Users can view post_analytics" ON post_analytics
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Content leads can manage post_analytics" ON post_analytics
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('content_lead', 'admin')
    )
  );

-- Analytics History: Everyone can read
DROP POLICY IF EXISTS "Users can view analytics_history" ON analytics_history;
DROP POLICY IF EXISTS "Content leads can manage analytics_history" ON analytics_history;

CREATE POLICY "Users can view analytics_history" ON analytics_history
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Content leads can manage analytics_history" ON analytics_history
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('content_lead', 'admin')
    )
  );

-- Sync Logs: Users can view their own, content leads can view all
DROP POLICY IF EXISTS "Users can view own sync_logs" ON sync_logs;
DROP POLICY IF EXISTS "Content leads can view all sync_logs" ON sync_logs;
DROP POLICY IF EXISTS "Authenticated users can insert sync_logs" ON sync_logs;
DROP POLICY IF EXISTS "Content leads can update sync_logs" ON sync_logs;

CREATE POLICY "Users can view own sync_logs" ON sync_logs
  FOR SELECT USING (profile_id = auth.uid());

CREATE POLICY "Content leads can view all sync_logs" ON sync_logs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('content_lead', 'admin')
    )
  );

CREATE POLICY "Authenticated users can insert sync_logs" ON sync_logs
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Content leads can update sync_logs" ON sync_logs
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('content_lead', 'admin')
    )
  );

-- ============================================
-- 7. TRIGGERS
-- ============================================

-- Auto-update updated_at for linkedin_connections
DROP TRIGGER IF EXISTS linkedin_connections_updated_at ON linkedin_connections;
CREATE TRIGGER linkedin_connections_updated_at
  BEFORE UPDATE ON linkedin_connections
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- Auto-update updated_at for post_analytics
DROP TRIGGER IF EXISTS post_analytics_updated_at ON post_analytics;
CREATE TRIGGER post_analytics_updated_at
  BEFORE UPDATE ON post_analytics
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- ============================================
-- 8. SAMPLE ANALYTICS DATA (for testing)
-- ============================================

-- This will insert sample analytics for any existing 'Posted' posts
-- Uncomment and run after you have posts with status='Posted'

/*
INSERT INTO post_analytics (post_id, linkedin_post_urn, impressions, reach, reactions_total, comments_count, reposts_count, clicks_total, reactions_breakdown, engagement_rate, sync_source)
SELECT
  p.id,
  'urn:li:share:' || substr(p.id::text, 1, 8),
  floor(random() * 5000 + 500)::int,      -- impressions: 500-5500
  floor(random() * 3000 + 300)::int,      -- reach: 300-3300
  floor(random() * 100 + 10)::int,        -- reactions: 10-110
  floor(random() * 20 + 1)::int,          -- comments: 1-21
  floor(random() * 10)::int,              -- reposts: 0-10
  floor(random() * 50 + 5)::int,          -- clicks: 5-55
  jsonb_build_object(
    'like', floor(random() * 60 + 5)::int,
    'celebrate', floor(random() * 15)::int,
    'support', floor(random() * 10)::int,
    'love', floor(random() * 8)::int,
    'insightful', floor(random() * 15)::int,
    'funny', floor(random() * 3)::int
  ),
  (floor(random() * 500 + 100)::int / 10000.0)::decimal(5,4),  -- engagement_rate: 1-6%
  'manual'
FROM posts p
WHERE p.status = 'Posted'
ON CONFLICT (post_id) DO NOTHING;
*/
