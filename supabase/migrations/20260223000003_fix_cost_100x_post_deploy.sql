-- Copyright (c) 2026 Cristian Batista. All rights reserved.
-- Licensed under the PolyForm Noncommercial License 1.0.0.
-- Commercial use of this software is strictly prohibited.

-- Fix 100x cost inflation for records created AFTER the first fix migration
-- (20260222000007). The local code was fixed but the edge function was never
-- redeployed, so all records since Feb 22 still carry the * 100 multiplier.
--
-- IMPORTANT: After running this migration you MUST redeploy the edge function:
--   supabase functions deploy ai-generate

UPDATE public.ai_usage_metrics
SET estimated_cost_cents = GREATEST(1, estimated_cost_cents / 100)
WHERE created_at >= '2026-02-22T00:00:00+00:00';
