-- Alyra LinkedIn Content Hub - Database Schema
-- Legacy bootstrap snapshot (reference only).
-- Canonical source of truth is supabase/migrations/*.sql.
-- For new environments use migrations + `supabase db reset` validation.

-- ============================================
-- 1. REFERENCE TABLES (Lookup Data)
-- ============================================

-- Growth Loop Stages (10-stage framework)
CREATE TABLE IF NOT EXISTS growth_loop_stages (
  id SERIAL PRIMARY KEY,
  stage_number INTEGER NOT NULL UNIQUE,
  stage_name TEXT NOT NULL,
  alyra_translation TEXT NOT NULL,
  cadence TEXT,
  primary_kpi TEXT,
  owner TEXT,
  description TEXT
);

-- Seed Growth Loop Stages
INSERT INTO growth_loop_stages (stage_number, stage_name, alyra_translation, cadence, primary_kpi, owner) VALUES
(1, 'Storytelling content', 'Founder stories + high-stakes POVs (claims/legal)', '2x/week', 'Quality comments + saves', 'Founders'),
(2, 'Tactical/educational content', 'Audit readiness, workflow design, uncertainty handling', '2x/week', 'Saves + DMs', 'Content Lead'),
(3, 'Lead magnet posts', 'Claims AI Audit, Legal Workflow Scorecard', '1x/week', 'Opt-ins + DMs', 'Content Lead'),
(4, 'Social proof', 'Partner spotlights, pilot results, operator quotes', '1x/2 weeks', 'Comments + profile views', 'Founders'),
(5, 'Community building', 'Engage with claims/legal operators, comment threads', 'Daily', 'Replies + follows', 'Both'),
(6, 'Direct outreach', 'DM domain experts who match partner criteria', '5-10/week', 'Response rate + calls', 'Content Lead'),
(7, 'Webinar/event promotion', 'Operator-grade sessions, co-build invites', '1x/month', 'Registrations + attendance', 'Founders'),
(8, 'Offer/launch posts', 'Co-Build Sprint announcements', 'As needed', 'Applications + calls', 'Founders'),
(9, 'Retargeting top performers', 'Repurpose high-engagement posts', '1x/week', 'Sustained engagement', 'Content Lead'),
(10, 'AI Industry News', 'AI advancements relevant to claims/legal workflows', '1-2x/week', 'Engagement + relevance', 'Content Lead')
ON CONFLICT (stage_number) DO NOTHING;

-- Content Pillars
CREATE TABLE IF NOT EXISTS content_pillars (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  color TEXT
);

INSERT INTO content_pillars (name, description, color) VALUES
('Thought Leadership', 'High-level POVs on AI in insurance/legal', 'purple'),
('Technical Insight', 'Audit readiness, workflow design, uncertainty', 'blue'),
('Founder Story', 'Personal narratives, lessons learned', 'orange'),
('Partnership', 'Co-build invites, partner spotlights', 'green')
ON CONFLICT (name) DO NOTHING;

-- Post Types
CREATE TABLE IF NOT EXISTS post_types (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  structure_template TEXT
);

INSERT INTO post_types (name, description, structure_template) VALUES
('Storytelling', 'Narrative-driven, emotional', 'Story -> Lesson -> Actions -> Question (SLAY)'),
('Tactical', 'How-to, actionable steps', 'Problem -> Solution -> Steps -> CTA'),
('Lead Magnet', 'Drive opt-ins', 'Pain -> Promise -> Proof -> CTA'),
('Partnership', 'Co-build invitations', 'Vision -> Criteria -> Invite -> Apply'),
('Webinar', 'Event promotion', 'Problem -> Event -> Takeaways -> Register')
ON CONFLICT (name) DO NOTHING;

-- ============================================
-- 2. USERS TABLE (extends Supabase auth.users)
-- ============================================

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'content_lead' CHECK (role IN ('founder', 'content_lead', 'admin')),
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 3. LEAD MAGNETS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS lead_magnets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  magnet_id TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  target_persona TEXT,
  promise TEXT,
  format TEXT CHECK (format IN ('PDF', 'Video', 'Template', 'Checklist', 'Other')),
  cta_copy TEXT,
  landing_page_url TEXT,
  owner_id UUID REFERENCES profiles(id),
  status TEXT DEFAULT 'Drafting' CHECK (status IN ('Drafting', 'Ready', 'Active', 'Retired')),
  launch_date DATE,
  total_optins INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 4. POSTS TABLE (Core)
-- ============================================

CREATE TABLE IF NOT EXISTS posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Scheduling
  post_date DATE NOT NULL,
  scheduled_time TIME DEFAULT '09:00:00',

  -- Content
  topic TEXT NOT NULL,
  hook TEXT,
  content_pillar_id INTEGER REFERENCES content_pillars(id),
  post_type_id INTEGER REFERENCES post_types(id),
  growth_loop_stage INTEGER REFERENCES growth_loop_stages(stage_number),

  -- CTA
  cta_type TEXT CHECK (cta_type IN ('Question', 'DM', 'Comment', 'Link', 'Poll', 'None')),
  cta_link TEXT,

  -- Linked Assets
  lead_magnet_id UUID REFERENCES lead_magnets(id),
  draft_link TEXT,

  -- Workflow
  status TEXT NOT NULL DEFAULT 'Planned' CHECK (status IN ('Planned', 'Drafting', 'Review', 'Approved', 'Scheduled', 'Posted')),
  owner_id UUID REFERENCES profiles(id),

  -- Approval
  notes TEXT,
  approved_by UUID REFERENCES profiles(id),
  approved_at TIMESTAMPTZ,

  -- Experiment Tracking
  experiment_tag TEXT,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_posts_date ON posts(post_date);
CREATE INDEX IF NOT EXISTS idx_posts_status ON posts(status);
CREATE INDEX IF NOT EXISTS idx_posts_owner ON posts(owner_id);

-- ============================================
-- 5. STATUS HISTORY TABLE (Audit Trail)
-- ============================================

CREATE TABLE IF NOT EXISTS status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
  previous_status TEXT,
  new_status TEXT NOT NULL,
  changed_by UUID REFERENCES profiles(id),
  notes TEXT,
  changed_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 6. ROW LEVEL SECURITY (RLS)
-- ============================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead_magnets ENABLE ROW LEVEL SECURITY;
ALTER TABLE growth_loop_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_pillars ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_types ENABLE ROW LEVEL SECURITY;

-- Drop existing policies first (makes schema idempotent)
DROP POLICY IF EXISTS "Anyone can view growth_loop_stages" ON growth_loop_stages;
DROP POLICY IF EXISTS "Anyone can view content_pillars" ON content_pillars;
DROP POLICY IF EXISTS "Anyone can view post_types" ON post_types;
DROP POLICY IF EXISTS "Authenticated users can view growth_loop_stages" ON growth_loop_stages;
DROP POLICY IF EXISTS "Authenticated users can view content_pillars" ON content_pillars;
DROP POLICY IF EXISTS "Authenticated users can view post_types" ON post_types;
DROP POLICY IF EXISTS "Users can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
DROP POLICY IF EXISTS "Users can view all posts" ON posts;
DROP POLICY IF EXISTS "Content leads full CRUD on posts" ON posts;
DROP POLICY IF EXISTS "Founders can update post status" ON posts;
DROP POLICY IF EXISTS "Users can view status history" ON status_history;
DROP POLICY IF EXISTS "Authenticated users can insert status history" ON status_history;
DROP POLICY IF EXISTS "Users can view lead magnets" ON lead_magnets;
DROP POLICY IF EXISTS "Content leads manage lead magnets" ON lead_magnets;

-- Reference tables: Authenticated users can read
CREATE POLICY "Authenticated users can view growth_loop_stages" ON growth_loop_stages FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated users can view content_pillars" ON content_pillars FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated users can view post_types" ON post_types FOR SELECT USING (auth.uid() IS NOT NULL);

-- Profiles: Authenticated users can view all, update own, insert own
CREATE POLICY "Users can view all profiles" ON profiles FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT WITH CHECK (
    auth.uid() = id
    AND COALESCE(role, 'content_lead') = 'content_lead'
  );

-- Posts: Authenticated users can read
CREATE POLICY "Users can view all posts" ON posts FOR SELECT USING (auth.uid() IS NOT NULL);

-- Posts: Content leads, founders, and admins can do everything
CREATE POLICY "Content leads full CRUD on posts" ON posts
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('content_lead', 'founder', 'admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('content_lead', 'founder', 'admin')
    )
  );

-- Founder status transitions are handled via SECURITY DEFINER RPC in canonical migrations.

-- Status history: Authenticated users can read/insert
CREATE POLICY "Users can view status history" ON status_history FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated users can insert status history" ON status_history
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- Lead magnets: Same as posts
CREATE POLICY "Users can view lead magnets" ON lead_magnets FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Content leads manage lead magnets" ON lead_magnets
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('content_lead', 'founder', 'admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('content_lead', 'founder', 'admin')
    )
  );

-- ============================================
-- 7. FUNCTIONS & TRIGGERS
-- ============================================

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS posts_updated_at ON posts;
CREATE TRIGGER posts_updated_at
  BEFORE UPDATE ON posts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS profiles_updated_at ON profiles;
CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- Auto-create profile on user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email, name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    'content_lead'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- ============================================
-- 8. SAMPLE DATA (for testing)
-- ============================================

-- Note: Run these AFTER creating users in Supabase Auth
-- Replace UUIDs with actual user IDs from auth.users

-- Sample posts (will work after users exist)
-- INSERT INTO posts (post_date, topic, hook, content_pillar_id, post_type_id, growth_loop_stage, status, cta_type, draft_link)
-- VALUES
-- ('2026-02-03', 'Why Claims AI Needs Audit Trails', 'Your AI denied 1,000 claims last month. Can you prove why?', 2, 2, 2, 'Approved', 'Question', 'https://docs.google.com/document/d/sample1'),
-- ('2026-02-05', 'Partnership Invite: Legal Workflow Operators', 'We''re building legal AI with 3 law firms. Want to co-build with us?', 4, 4, 8, 'Review', 'DM', 'https://docs.google.com/document/d/sample2'),
-- ('2026-02-07', '3 Mistakes in Legal AI Automation', 'I''ve seen 47 law firms try to automate intake. Here''s what breaks.', 1, 1, 1, 'Drafting', 'Question', 'https://docs.google.com/document/d/sample3'),
-- ('2026-02-10', 'AI Industry News: GPT-5 Impact on Claims Processing', 'GPT-5 just dropped. Here''s what it means for claims automation.', 1, 2, 10, 'Planned', 'Question', NULL);
