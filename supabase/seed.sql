-- Copyright (c) 2026 Cristian Batista. All rights reserved.
-- Licensed under the PolyForm Noncommercial License 1.0.0.
-- Commercial use of this software is strictly prohibited.

-- Alyra LinkedIn Hub - Sample Seed Data
-- Run this AFTER the schema.sql and AFTER creating users in Supabase Auth

-- First, let's create some test users (you'll need to create these in Supabase Auth first)
-- Then update the profiles table with proper roles

-- Example: Update profiles for users created via Auth
-- UPDATE profiles SET role = 'founder', name = 'Will (Founder)' WHERE email = 'will@alyraventures.com';
-- UPDATE profiles SET role = 'content_lead', name = 'Content Lead' WHERE email = 'content@alyraventures.com';

-- Sample posts (uncomment and adjust after users exist)
-- Note: Replace 'OWNER_UUID' with actual user IDs from your profiles table

/*
INSERT INTO posts (
  post_date,
  scheduled_time,
  topic,
  hook,
  content_pillar_id,
  post_type_id,
  growth_loop_stage,
  cta_type,
  draft_link,
  status,
  owner_id,
  experiment_tag
) VALUES
-- Post 1: Approved post for next week
(
  CURRENT_DATE + INTERVAL '2 days',
  '09:00:00',
  'Why Claims AI Needs Audit Trails',
  'Your AI denied 1,000 claims last month. Can you prove why?',
  2, -- Technical Insight
  2, -- Tactical
  2,
  'Question',
  'https://docs.google.com/document/d/sample1',
  'Approved',
  'OWNER_UUID',
  'Angle:AuditReadiness'
),
-- Post 2: In Review
(
  CURRENT_DATE + INTERVAL '4 days',
  '09:00:00',
  'Partnership Invite: Legal Workflow Operators',
  'We''re building legal AI with 3 law firms. Want to co-build with us?',
  4, -- Partnership
  4, -- Partnership
  8,
  'DM',
  'https://docs.google.com/document/d/sample2',
  'Review',
  'OWNER_UUID',
  'Hook:DirectInvite'
),
-- Post 3: Drafting
(
  CURRENT_DATE + INTERVAL '6 days',
  '09:00:00',
  '3 Mistakes in Legal AI Automation',
  'I''ve seen 47 law firms try to automate intake. Here''s what breaks.',
  1, -- Thought Leadership
  1, -- Storytelling
  1,
  'Question',
  'https://docs.google.com/document/d/sample3',
  'Drafting',
  'OWNER_UUID',
  'Hook:Contrarian'
),
-- Post 4: Planned (AI News - Stage 10)
(
  CURRENT_DATE + INTERVAL '9 days',
  '09:00:00',
  'AI Industry News: What Claude 4 Means for Claims Processing',
  'Anthropic just released Claude 4. Here''s what it means for claims automation.',
  1, -- Thought Leadership
  2, -- Tactical
  10, -- AI News
  'Question',
  NULL,
  'Planned',
  'OWNER_UUID',
  NULL
),
-- Post 5: Past post (Posted)
(
  CURRENT_DATE - INTERVAL '3 days',
  '09:00:00',
  'The Audit Problem Nobody Talks About',
  '95% accuracy sounds great until you''re explaining the 5% to regulators.',
  2, -- Technical Insight
  2, -- Tactical
  2,
  'Question',
  'https://docs.google.com/document/d/sample5',
  'Posted',
  'OWNER_UUID',
  'Angle:Compliance'
);
*/

-- Sample lead magnets
INSERT INTO lead_magnets (magnet_id, name, target_persona, promise, format, cta_copy, status, launch_date)
VALUES
('LM-CLAIMS-AUDIT', 'Claims AI Readiness Audit (Scorecard)', 'Claims Ops / VP Claims', 'Assess if your workflow is ready for audit-safe AI.', 'PDF', 'Comment ''AUDIT'' and I''ll send it', 'Active', CURRENT_DATE - INTERVAL '7 days'),
('LM-LEGAL-SCORECARD', 'Legal Workflow AI Readiness Scorecard', 'Legal Ops / GC', 'Identify which workflows are safe to automate.', 'PDF', 'DM ''SCORECARD'' for the template', 'Ready', CURRENT_DATE + INTERVAL '7 days')
ON CONFLICT (magnet_id) DO NOTHING;

-- View the seeded data
SELECT 'Growth Loop Stages:' as info;
SELECT stage_number, stage_name, cadence, owner FROM growth_loop_stages ORDER BY stage_number;

SELECT 'Content Pillars:' as info;
SELECT * FROM content_pillars;

SELECT 'Post Types:' as info;
SELECT * FROM post_types;

SELECT 'Lead Magnets:' as info;
SELECT magnet_id, name, status FROM lead_magnets;
