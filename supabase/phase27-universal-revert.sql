-- ============================================================================
-- LEGACY STANDALONE SQL SCRIPT (REFERENCE)
-- Canonical migration history is maintained in supabase/migrations/.
-- Do not apply this file to new environments unless performing manual recovery.
-- ============================================================================

-- ============================================
-- Phase 27: Universal Status Revert
-- ============================================
-- Adds Review → Planned transition to the DB validation trigger.
-- All other backward transitions already exist from phase25.
--
-- Supersedes the validate_status_transition() from phase25.
-- CREATE OR REPLACE replaces the function body in-place;
-- the existing trigger binding stays intact.
-- ============================================

CREATE OR REPLACE FUNCTION validate_status_transition()
RETURNS TRIGGER AS $$
BEGIN
  -- No-op if status didn't change
  IF OLD.status = NEW.status THEN
    RETURN NEW;
  END IF;

  -- Valid transitions (matches frontend statusTransitions in src/lib/utils.ts)
  IF NOT (
       (OLD.status = 'Planned'   AND NEW.status IN ('Drafting', 'Review'))
    OR (OLD.status = 'Drafting'  AND NEW.status IN ('Review', 'Planned'))
    OR (OLD.status = 'Review'    AND NEW.status IN ('Approved', 'Drafting', 'Planned'))
    OR (OLD.status = 'Approved'  AND NEW.status IN ('Scheduled', 'Drafting'))
    OR (OLD.status = 'Scheduled' AND NEW.status IN ('Posted', 'Approved', 'Drafting'))
    OR (OLD.status = 'Posted'    AND NEW.status IS NOT NULL)
  ) THEN
    RAISE EXCEPTION 'Invalid status transition from "%" to "%"', OLD.status, NEW.status;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
