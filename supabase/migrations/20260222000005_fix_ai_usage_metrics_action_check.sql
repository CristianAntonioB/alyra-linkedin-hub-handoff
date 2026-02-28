-- Copyright (c) 2026 Cristian Batista. All rights reserved.
-- Licensed under the PolyForm Noncommercial License 1.0.0.
-- Commercial use of this software is strictly prohibited.

-- Fix: ai_usage_metrics action CHECK constraint
-- The original phase 8 constraint only allowed 4 actions: content, hooks, ctas, repurpose.
-- Later phases added extract_url, chat, and analyze_voice to the edge function
-- but never updated the constraint, causing 500 errors on usage metric inserts.

ALTER TABLE public.ai_usage_metrics
  DROP CONSTRAINT ai_usage_metrics_action_check;

ALTER TABLE public.ai_usage_metrics
  ADD CONSTRAINT ai_usage_metrics_action_check
  CHECK (action IN ('content', 'hooks', 'ctas', 'repurpose', 'extract_url', 'chat', 'analyze_voice'));
