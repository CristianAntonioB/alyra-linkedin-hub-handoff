-- Fix 100x cost inflation bug: estimated_cost_cents was stored 100x too high
-- due to erroneous * 100 multiplier in estimateCostCents()
UPDATE ai_usage_metrics
SET estimated_cost_cents = GREATEST(1, estimated_cost_cents / 100);
