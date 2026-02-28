-- Copyright (c) 2026 Cristian Batista. All rights reserved.
-- Licensed under the PolyForm Noncommercial License 1.0.0.
-- Commercial use of this software is strictly prohibited.

-- Phase 44: Premium Branding — Login Page Customisation
-- Adds welcome text, feature highlights, gradient colours, and accent colour
-- to branding_config so the entire sign-in screen is owner-customisable.

-- 1. Welcome message customisation
ALTER TABLE branding_config
  ADD COLUMN IF NOT EXISTS welcome_heading TEXT NOT NULL DEFAULT 'Welcome back';

ALTER TABLE branding_config
  ADD COLUMN IF NOT EXISTS welcome_subtitle TEXT NOT NULL DEFAULT 'Sign in to your account to continue';

-- 2. Custom feature highlights (JSONB array of {icon, title, description})
--    Default matches the 4 cards currently hard-coded in Login.tsx.
ALTER TABLE branding_config
  ADD COLUMN IF NOT EXISTS feature_highlights JSONB NOT NULL DEFAULT '[
    {"icon":"Calendar","title":"Plan & Schedule","description":"Organize your LinkedIn content calendar effortlessly"},
    {"icon":"Users","title":"Team Collaboration","description":"Work together seamlessly with your content team"},
    {"icon":"TrendingUp","title":"Track Performance","description":"Monitor engagement and optimize your reach"},
    {"icon":"Shield","title":"Approval Workflows","description":"Secure review process before publishing"}
  ]'::jsonb;

-- 3. Gradient colours (two hex strings for the left-panel background)
ALTER TABLE branding_config
  ADD COLUMN IF NOT EXISTS gradient_start TEXT NOT NULL DEFAULT '#2563eb';

ALTER TABLE branding_config
  ADD COLUMN IF NOT EXISTS gradient_end TEXT NOT NULL DEFAULT '#7c3aed';

-- 4. Accent colour (Auth-form button, link focus rings)
ALTER TABLE branding_config
  ADD COLUMN IF NOT EXISTS accent_color TEXT NOT NULL DEFAULT '#3b82f6';
