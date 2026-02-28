-- Copyright (c) 2026 Cristian Batista. All rights reserved.
-- Licensed under the PolyForm Noncommercial License 1.0.0.
-- Commercial use of this software is strictly prohibited.

-- Fix: Remove SECURITY DEFINER from enforce_status_transition_path trigger
--
-- The trigger function only reads current_setting() and trigger variables.
-- SECURITY DEFINER with SET search_path caused GUC isolation — the
-- app.allow_post_status_update config set by transition_post_status() was
-- not visible inside the trigger, blocking all status updates from edge
-- functions (service_role context).
--
-- Removing SECURITY DEFINER makes it INVOKER (default), which ensures the
-- GUC variable set by the calling function is visible without any
-- save/restore interference.

CREATE OR REPLACE FUNCTION public.enforce_status_transition_path()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status
     AND COALESCE(current_setting('app.allow_post_status_update', true), 'false') <> 'true' THEN
    RAISE EXCEPTION 'Direct status updates are not allowed. Use transition_post_status().';
  END IF;

  RETURN NEW;
END;
$$;
