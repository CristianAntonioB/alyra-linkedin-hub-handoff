-- Copyright (c) 2026 Cristian Batista. All rights reserved.
-- Licensed under the PolyForm Noncommercial License 1.0.0.
-- Commercial use of this software is strictly prohibited.

-- Fix 100x cost inflation bug: estimated_cost_cents was stored 100x too high
-- due to erroneous * 100 multiplier in estimateCostCents()
UPDATE ai_usage_metrics
SET estimated_cost_cents = GREATEST(1, estimated_cost_cents / 100);
