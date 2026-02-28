-- Copyright (c) 2026 Cristian Batista. All rights reserved.
-- Licensed under the PolyForm Noncommercial License 1.0.0.
-- Commercial use of this software is strictly prohibited.

-- =============================================================================
-- User Deactivation Feature
-- Adds is_active flag to profiles for soft-deactivating users without deleting data
-- =============================================================================

-- 1. Add is_active column
ALTER TABLE public.profiles ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT true;

-- =============================================================================
-- 2. RLS — restrict deactivated users
-- =============================================================================

-- Helper: SECURITY DEFINER function to check is_active without triggering RLS.
-- A plain subquery on profiles inside its own SELECT policy causes infinite
-- recursion because the inner SELECT re-evaluates the same policy. SECURITY
-- DEFINER bypasses RLS, breaking the cycle.
-- Returns true when the user has no profile yet (new signup, pre-INSERT).
CREATE OR REPLACE FUNCTION public.check_user_is_active(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT is_active FROM public.profiles WHERE id = p_user_id),
    true  -- No profile yet (new signup) → treat as active
  );
$$;

-- SELECT policy: deactivated users cannot read profiles through the API.
CREATE POLICY "Active users can select profiles"
  ON public.profiles FOR SELECT
  USING (public.check_user_is_active(auth.uid()));

-- Replace UPDATE policy to add is_active check
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id AND is_active = true)
  WITH CHECK (auth.uid() = id AND is_active = true);

-- =============================================================================
-- 3. RPC — deactivate_user
-- =============================================================================

CREATE OR REPLACE FUNCTION public.deactivate_user(p_user_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_target_is_owner BOOLEAN;
BEGIN
  -- Caller must have can_manage_users permission
  IF NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Permission denied';
  END IF;

  -- Cannot deactivate yourself
  IF p_user_id = auth.uid() THEN
    RAISE EXCEPTION 'Cannot deactivate your own account';
  END IF;

  -- Cannot deactivate the Owner
  SELECT cr.is_owner_role INTO v_target_is_owner
  FROM public.profiles p
  JOIN public.custom_roles cr ON cr.id = p.role_id
  WHERE p.id = p_user_id;

  IF v_target_is_owner THEN
    RAISE EXCEPTION 'Cannot deactivate the workspace owner';
  END IF;

  -- Deactivate
  UPDATE public.profiles
  SET is_active = false, updated_at = now()
  WHERE id = p_user_id;
END;
$$;

-- =============================================================================
-- 4. RPC — reactivate_user
-- =============================================================================

CREATE OR REPLACE FUNCTION public.reactivate_user(p_user_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Caller must have can_manage_users permission
  IF NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Permission denied';
  END IF;

  -- Reactivate
  UPDATE public.profiles
  SET is_active = true, updated_at = now()
  WHERE id = p_user_id;
END;
$$;

-- =============================================================================
-- 5. Update trigger to also guard is_active changes
-- =============================================================================

CREATE OR REPLACE FUNCTION public.prevent_unauthorized_profile_role_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Guard role_id changes
  IF NEW.role_id IS DISTINCT FROM OLD.role_id AND NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Only role managers can change user roles';
  END IF;

  -- Guard is_active changes
  IF NEW.is_active IS DISTINCT FROM OLD.is_active AND NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Only role managers can change user active status';
  END IF;

  RETURN NEW;
END;
$$;

-- Re-create trigger to fire on both role_id and is_active changes
DROP TRIGGER IF EXISTS trg_prevent_unauthorized_profile_role_change ON public.profiles;
CREATE TRIGGER trg_prevent_unauthorized_profile_role_change
  BEFORE UPDATE OF role_id, is_active ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_unauthorized_profile_role_change();
