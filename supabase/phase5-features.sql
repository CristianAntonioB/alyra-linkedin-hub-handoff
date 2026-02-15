-- ============================================================================
-- LEGACY STANDALONE SQL SCRIPT (REFERENCE)
-- Canonical migration history is maintained in supabase/migrations/.
-- Do not apply this file to new environments unless performing manual recovery.
-- ============================================================================

-- Phase 5: LinkedIn Direct Integration, Lead Tracking, AI Infrastructure, Repurpose Engine
-- Run this in your Supabase SQL Editor after schema.sql and phase4-analytics.sql

-- ============================================
-- 1. POSTS TABLE EXTENSIONS
-- ============================================

ALTER TABLE posts ADD COLUMN IF NOT EXISTS auto_schedule_enabled BOOLEAN DEFAULT false;
ALTER TABLE posts ADD COLUMN IF NOT EXISTS linkedin_post_content TEXT;
ALTER TABLE posts ADD COLUMN IF NOT EXISTS post_failure_reason TEXT;

-- ============================================
-- 2. LEAD TRACKING TABLES
-- ============================================

-- Conversations (lead/contact tracking)
CREATE TABLE IF NOT EXISTS conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  contact_name TEXT NOT NULL,
  contact_linkedin_url TEXT,
  contact_company TEXT,
  source_post_id UUID REFERENCES posts(id) ON DELETE SET NULL,
  source_type TEXT CHECK (source_type IN ('dm', 'comment', 'external', 'referral')),
  stage TEXT DEFAULT 'new' CHECK (stage IN ('new', 'engaged', 'qualified', 'proposal', 'closed_won', 'closed_lost')),
  notes TEXT,
  next_action TEXT,
  next_action_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Direct messages log
CREATE TABLE IF NOT EXISTS direct_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
  direction TEXT NOT NULL CHECK (direction IN ('inbound', 'outbound')),
  message_text TEXT,
  sent_at TIMESTAMPTZ NOT NULL,
  logged_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Calls log
CREATE TABLE IF NOT EXISTS calls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
  call_type TEXT CHECK (call_type IN ('discovery', 'demo', 'follow_up', 'co_build', 'other')),
  scheduled_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  duration_minutes INTEGER,
  outcome TEXT,
  notes TEXT,
  logged_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for lead tracking
CREATE INDEX IF NOT EXISTS idx_conversations_profile ON conversations(profile_id);
CREATE INDEX IF NOT EXISTS idx_conversations_stage ON conversations(stage);
CREATE INDEX IF NOT EXISTS idx_conversations_source_post ON conversations(source_post_id);
CREATE INDEX IF NOT EXISTS idx_direct_messages_conversation ON direct_messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_calls_conversation ON calls(conversation_id);
CREATE INDEX IF NOT EXISTS idx_calls_scheduled ON calls(scheduled_at);

-- ============================================
-- 3. AI CONTENT INFRASTRUCTURE TABLES
-- ============================================

-- Proven hooks library
CREATE TABLE IF NOT EXISTS hook_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL,
  template_text TEXT NOT NULL,
  example_usage TEXT,
  performance_score DECIMAL(3,2),
  times_used INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Prompt templates for AI generation
CREATE TABLE IF NOT EXISTS prompt_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  prompt_text TEXT NOT NULL,
  category TEXT,
  variables JSONB DEFAULT '[]',
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- AI configuration (per-profile)
CREATE TABLE IF NOT EXISTS ai_generation_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
  provider TEXT DEFAULT 'openai' CHECK (provider IN ('openai', 'anthropic', 'none')),
  api_key_encrypted TEXT,
  model_preference TEXT DEFAULT 'gpt-4o-mini',
  is_enabled BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for AI tables
CREATE INDEX IF NOT EXISTS idx_hook_templates_category ON hook_templates(category);
CREATE INDEX IF NOT EXISTS idx_hook_templates_active ON hook_templates(is_active);
CREATE INDEX IF NOT EXISTS idx_prompt_templates_category ON prompt_templates(category);
CREATE INDEX IF NOT EXISTS idx_prompt_templates_active ON prompt_templates(is_active);

-- ============================================
-- 4. REPURPOSE ENGINE TABLES
-- ============================================

CREATE TABLE IF NOT EXISTS repurpose_suggestions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
  suggested_format TEXT NOT NULL CHECK (suggested_format IN ('carousel', 'video_script', 'thread', 'newsletter', 'blog')),
  suggested_angle TEXT,
  ai_generated_outline TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'dismissed', 'completed')),
  result_post_id UUID REFERENCES posts(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for repurpose
CREATE INDEX IF NOT EXISTS idx_repurpose_source_post ON repurpose_suggestions(source_post_id);
CREATE INDEX IF NOT EXISTS idx_repurpose_status ON repurpose_suggestions(status);

-- ============================================
-- 5. ROW LEVEL SECURITY POLICIES
-- ============================================

-- Enable RLS on all new tables
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE direct_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE calls ENABLE ROW LEVEL SECURITY;
ALTER TABLE hook_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE prompt_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_generation_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE repurpose_suggestions ENABLE ROW LEVEL SECURITY;

-- Drop existing policies first (idempotent reruns)
DROP POLICY IF EXISTS "Users can view conversations" ON conversations;
DROP POLICY IF EXISTS "Users can insert conversations" ON conversations;
DROP POLICY IF EXISTS "Users can update conversations" ON conversations;
DROP POLICY IF EXISTS "Users can delete conversations" ON conversations;
DROP POLICY IF EXISTS "Users can view direct_messages" ON direct_messages;
DROP POLICY IF EXISTS "Users can insert direct_messages" ON direct_messages;
DROP POLICY IF EXISTS "Users can update direct_messages" ON direct_messages;
DROP POLICY IF EXISTS "Users can delete direct_messages" ON direct_messages;
DROP POLICY IF EXISTS "Users can view calls" ON calls;
DROP POLICY IF EXISTS "Users can insert calls" ON calls;
DROP POLICY IF EXISTS "Users can update calls" ON calls;
DROP POLICY IF EXISTS "Users can delete calls" ON calls;
DROP POLICY IF EXISTS "Users can view hook_templates" ON hook_templates;
DROP POLICY IF EXISTS "Content leads can manage hook_templates" ON hook_templates;
DROP POLICY IF EXISTS "Users can view prompt_templates" ON prompt_templates;
DROP POLICY IF EXISTS "Content leads can manage prompt_templates" ON prompt_templates;
DROP POLICY IF EXISTS "Users can view own ai_config" ON ai_generation_config;
DROP POLICY IF EXISTS "Users can insert own ai_config" ON ai_generation_config;
DROP POLICY IF EXISTS "Users can update own ai_config" ON ai_generation_config;
DROP POLICY IF EXISTS "Users can view repurpose_suggestions" ON repurpose_suggestions;
DROP POLICY IF EXISTS "Content leads can manage repurpose_suggestions" ON repurpose_suggestions;

-- Conversations: Authenticated users can access all (team-wide visibility)
CREATE POLICY "Users can view conversations" ON conversations
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can insert conversations" ON conversations
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Users can update conversations" ON conversations
  FOR UPDATE USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can delete conversations" ON conversations
  FOR DELETE USING (auth.uid() IS NOT NULL);

-- Direct messages: Same as conversations
CREATE POLICY "Users can view direct_messages" ON direct_messages
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can insert direct_messages" ON direct_messages
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Users can update direct_messages" ON direct_messages
  FOR UPDATE USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can delete direct_messages" ON direct_messages
  FOR DELETE USING (auth.uid() IS NOT NULL);

-- Calls: Same as conversations
CREATE POLICY "Users can view calls" ON calls
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can insert calls" ON calls
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Users can update calls" ON calls
  FOR UPDATE USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can delete calls" ON calls
  FOR DELETE USING (auth.uid() IS NOT NULL);

-- Hook templates: Authenticated users can read, content leads/admins can manage
CREATE POLICY "Users can view hook_templates" ON hook_templates
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Content leads can manage hook_templates" ON hook_templates
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('content_lead', 'admin')
    )
  );

-- Prompt templates: Same as hook templates
CREATE POLICY "Users can view prompt_templates" ON prompt_templates
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Content leads can manage prompt_templates" ON prompt_templates
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('content_lead', 'admin')
    )
  );

-- AI config: Users can only access their own
CREATE POLICY "Users can view own ai_config" ON ai_generation_config
  FOR SELECT USING (profile_id = auth.uid());

CREATE POLICY "Users can insert own ai_config" ON ai_generation_config
  FOR INSERT WITH CHECK (profile_id = auth.uid());

CREATE POLICY "Users can update own ai_config" ON ai_generation_config
  FOR UPDATE USING (profile_id = auth.uid());

-- Repurpose suggestions: Same as posts
CREATE POLICY "Users can view repurpose_suggestions" ON repurpose_suggestions
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Content leads can manage repurpose_suggestions" ON repurpose_suggestions
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('content_lead', 'admin')
    )
  );

-- ============================================
-- 6. TRIGGERS
-- ============================================

-- Auto-update updated_at for conversations
DROP TRIGGER IF EXISTS conversations_updated_at ON conversations;
CREATE TRIGGER conversations_updated_at
  BEFORE UPDATE ON conversations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- Auto-update updated_at for ai_generation_config
DROP TRIGGER IF EXISTS ai_generation_config_updated_at ON ai_generation_config;
CREATE TRIGGER ai_generation_config_updated_at
  BEFORE UPDATE ON ai_generation_config
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- ============================================
-- 7. SEED DATA - Hook Templates
-- ============================================

INSERT INTO hook_templates (category, template_text, example_usage) VALUES
('contrarian', 'Everyone says [common belief]. Here''s why they''re wrong:', 'Everyone says you need 10k followers to monetize. Here''s why they''re wrong:'),
('story', 'Last [time period], I [specific event]. It changed everything.', 'Last Tuesday, I lost my biggest client. It changed everything.'),
('statistic', '[Specific number]% of [audience] struggle with [problem].', '73% of founders struggle with consistent content.'),
('question', 'What if [assumed truth] was actually holding you back?', 'What if hustle culture was actually holding you back?'),
('bold_claim', 'I [impressive result] in [time frame]. No [common method].', 'I grew 50k followers in 6 months. No ads.'),
('list', '[Number] things I wish I knew about [topic] [time period] ago:', '7 things I wish I knew about AI automation 2 years ago:'),
('confession', 'I''ll be honest: I [vulnerable admission].', 'I''ll be honest: I almost gave up on this business last month.'),
('prediction', 'In [time frame], [industry/area] will [prediction].', 'In 12 months, 80% of claims processing will be AI-assisted.'),
('challenge', 'Stop [common behavior]. Start [better alternative].', 'Stop chasing vanity metrics. Start tracking conversation starters.'),
('curiosity', 'The [adjective] thing about [topic] that nobody talks about:', 'The uncomfortable thing about AI in legal that nobody talks about:')
ON CONFLICT DO NOTHING;

-- ============================================
-- 8. SEED DATA - Prompt Templates
-- ============================================

INSERT INTO prompt_templates (name, description, prompt_text, category, variables) VALUES
(
  'LinkedIn Post Generator',
  'Generate a LinkedIn post based on topic and pillar',
  'Write a LinkedIn post about {{topic}} for the {{pillar}} content pillar. Use the {{structure}} structure. The target audience is {{audience}}. Include a {{cta_type}} call-to-action.',
  'body',
  '["topic", "pillar", "structure", "audience", "cta_type"]'::jsonb
),
(
  'Hook Generator',
  'Generate attention-grabbing hooks for a topic',
  'Generate 5 different hooks for a LinkedIn post about {{topic}}. The content pillar is {{pillar}}. Each hook should be under 15 words and create curiosity or emotional resonance.',
  'hook',
  '["topic", "pillar"]'::jsonb
),
(
  'CTA Generator',
  'Generate compelling calls-to-action',
  'Generate 3 different calls-to-action for a LinkedIn post about {{topic}}. The CTA type should be {{cta_type}}. Make them specific and action-oriented.',
  'cta',
  '["topic", "cta_type"]'::jsonb
),
(
  'Carousel Repurpose',
  'Transform a post into carousel slides',
  'Transform this LinkedIn post into a 6-8 slide carousel:\n\n{{original_post}}\n\nSlide 1 should hook with a bold statement. Each subsequent slide should make one key point. End with a clear CTA.',
  'repurpose',
  '["original_post"]'::jsonb
),
(
  'Video Script Repurpose',
  'Transform a post into a 60-second video script',
  'Transform this LinkedIn post into a 60-second talking head video script:\n\n{{original_post}}\n\nInclude: Hook (0-5s), Main points (5-45s), CTA (45-60s). Write in conversational tone.',
  'repurpose',
  '["original_post"]'::jsonb
),
(
  'Thread Repurpose',
  'Transform a post into a Twitter/X thread',
  'Transform this LinkedIn post into a Twitter thread of 5-7 tweets:\n\n{{original_post}}\n\nTweet 1 should hook. Each subsequent tweet expands one point. Last tweet has CTA + "Follow for more".',
  'repurpose',
  '["original_post"]'::jsonb
)
ON CONFLICT DO NOTHING;
