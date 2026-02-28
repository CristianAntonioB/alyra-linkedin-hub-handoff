-- Copyright (c) 2026 Cristian Batista. All rights reserved.
-- Licensed under the PolyForm Noncommercial License 1.0.0.
-- Commercial use of this software is strictly prohibited.

-- ============================================================
-- Invitation-Based Access Control
--
-- Adds:
--   1. platform_settings table (singleton) with registration_mode
--   2. invitations table for email-based whitelisting
--   3. check_registration_access() RPC (SECURITY DEFINER)
--   4. assign_role_on_profile_insert() trigger (first-user → Owner,
--      invitation-only gating, role override)
--   5. Replaces the legacy profiles INSERT RLS policy
-- ============================================================

-- ─── 1. platform_settings ───────────────────────────────────

CREATE TABLE IF NOT EXISTS public.platform_settings (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_mode  TEXT NOT NULL DEFAULT 'open'
                     CHECK (registration_mode IN ('open', 'invitation_only')),
  updated_by         UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

-- Public SELECT so the Login page can read the mode pre-auth.
CREATE POLICY "Anyone can read platform settings"
  ON public.platform_settings FOR SELECT
  USING (true);

CREATE POLICY "User managers can insert platform settings"
  ON public.platform_settings FOR INSERT
  WITH CHECK (public.user_has_permission('can_manage_users'));

CREATE POLICY "User managers can update platform settings"
  ON public.platform_settings FOR UPDATE
  USING (public.user_has_permission('can_manage_users'));

CREATE POLICY "User managers can delete platform settings"
  ON public.platform_settings FOR DELETE
  USING (public.user_has_permission('can_manage_users'));

-- Seed default row
INSERT INTO public.platform_settings (registration_mode)
VALUES ('open')
ON CONFLICT DO NOTHING;


-- ─── 2. invitations ─────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.invitations (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email       TEXT NOT NULL,
  role_id     UUID NOT NULL REFERENCES public.custom_roles(id)
              DEFAULT '33333333-3333-3333-3333-333333333333',
  invited_by  UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status      TEXT NOT NULL DEFAULT 'pending'
              CHECK (status IN ('pending', 'accepted', 'revoked', 'expired')),
  expires_at  TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '7 days'),
  accepted_at TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Only one pending invitation per email (case-insensitive)
CREATE UNIQUE INDEX IF NOT EXISTS idx_invitations_pending_email
  ON public.invitations (LOWER(email))
  WHERE status = 'pending';

-- Fast lookup by email for the RPC
CREATE INDEX IF NOT EXISTS idx_invitations_email_lower
  ON public.invitations (LOWER(email));

ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "User managers can view invitations"
  ON public.invitations FOR SELECT
  USING (public.user_has_permission('can_manage_users'));

CREATE POLICY "User managers can create invitations"
  ON public.invitations FOR INSERT
  WITH CHECK (public.user_has_permission('can_manage_users'));

CREATE POLICY "User managers can update invitations"
  ON public.invitations FOR UPDATE
  USING (public.user_has_permission('can_manage_users'));

CREATE POLICY "User managers can delete invitations"
  ON public.invitations FOR DELETE
  USING (public.user_has_permission('can_manage_users'));


-- ─── 3. check_registration_access() ─────────────────────────
--
-- Called by both the frontend (AuthContext) and the BEFORE INSERT
-- trigger. SECURITY DEFINER because the caller has no profile yet
-- and cannot pass any RLS checks.

CREATE OR REPLACE FUNCTION public.check_registration_access(p_email TEXT)
RETURNS TABLE (
  allowed         BOOLEAN,
  assigned_role_id UUID,
  is_first_user   BOOLEAN,
  invitation_id   UUID
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile_count BIGINT;
  v_reg_mode      TEXT;
  v_invitation    RECORD;
BEGIN
  -- 1. First user ever → Owner
  SELECT COUNT(*) INTO v_profile_count FROM public.profiles;

  IF v_profile_count = 0 THEN
    RETURN QUERY SELECT
      true,
      '11111111-1111-1111-1111-111111111111'::UUID,
      true,
      NULL::UUID;
    RETURN;
  END IF;

  -- 2. Read registration mode (default to 'open')
  SELECT ps.registration_mode INTO v_reg_mode
  FROM public.platform_settings ps
  LIMIT 1;

  v_reg_mode := COALESCE(v_reg_mode, 'open');

  -- 3. Open registration → Content Lead
  IF v_reg_mode = 'open' THEN
    RETURN QUERY SELECT
      true,
      '33333333-3333-3333-3333-333333333333'::UUID,
      false,
      NULL::UUID;
    RETURN;
  END IF;

  -- 4. Invitation-only → look up pending invitation
  SELECT inv.id, inv.role_id, inv.expires_at
  INTO v_invitation
  FROM public.invitations inv
  WHERE LOWER(inv.email) = LOWER(p_email)
    AND inv.status = 'pending'
  LIMIT 1;

  IF v_invitation.id IS NOT NULL THEN
    -- Check expiration
    IF v_invitation.expires_at <= now() THEN
      -- Mark expired
      UPDATE public.invitations
      SET status = 'expired', updated_at = now()
      WHERE id = v_invitation.id;

      RETURN QUERY SELECT false, NULL::UUID, false, NULL::UUID;
      RETURN;
    END IF;

    -- Valid invitation → accept
    UPDATE public.invitations
    SET status     = 'accepted',
        accepted_at = now(),
        updated_at  = now()
    WHERE id = v_invitation.id;

    RETURN QUERY SELECT
      true,
      v_invitation.role_id,
      false,
      v_invitation.id;
    RETURN;
  END IF;

  -- 5. No invitation → denied
  RETURN QUERY SELECT false, NULL::UUID, false, NULL::UUID;
  RETURN;
END;
$$;

REVOKE ALL ON FUNCTION public.check_registration_access(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_registration_access(TEXT) TO authenticated;


-- ─── 4. assign_role_on_profile_insert() trigger ─────────────
--
-- Database-level safety net: even if the frontend is bypassed,
-- this trigger blocks unauthorized signups and forces the correct
-- role_id for self-signup users.

CREATE OR REPLACE FUNCTION public.assign_role_on_profile_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result RECORD;
BEGIN
  -- Only enforce for self-signup (auth.uid() = the new row's id).
  -- Admin-initiated inserts (service_role) skip this check.
  IF auth.uid() = NEW.id THEN
    SELECT * INTO v_result
    FROM public.check_registration_access(NEW.email);

    IF NOT v_result.allowed THEN
      RAISE EXCEPTION 'Registration not allowed. An invitation is required.'
        USING ERRCODE = 'P0001';
    END IF;

    -- Override role_id with whatever check_registration_access determined
    NEW.role_id := v_result.assigned_role_id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_assign_role_on_profile_insert ON public.profiles;
CREATE TRIGGER trg_assign_role_on_profile_insert
  BEFORE INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.assign_role_on_profile_insert();


-- ─── 5. Replace legacy profiles INSERT RLS policy ───────────
--
-- The old policy (phase 35) referenced the deprecated text `role`
-- column: COALESCE(role, 'content_lead') = 'content_lead'.
-- Role assignment is now handled by the trigger above.

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles
  FOR INSERT
  WITH CHECK (auth.uid() = id);
