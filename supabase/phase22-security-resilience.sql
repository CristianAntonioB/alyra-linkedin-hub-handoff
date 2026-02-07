-- Phase 22: Security & Resilience
-- Adds monthly AI quota tracking to ai_generation_config

-- Add monthly_ai_quota column (default 100 generations per month)
ALTER TABLE ai_generation_config
  ADD COLUMN IF NOT EXISTS monthly_ai_quota INT DEFAULT 100;
