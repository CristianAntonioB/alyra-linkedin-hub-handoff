-- Copyright (c) 2026 Cristian Batista. All rights reserved.
-- Licensed under the PolyForm Noncommercial License 1.0.0.
-- Commercial use of this software is strictly prohibited.

-- ============================================================
-- Fix: Split posts FOR ALL policy into separate per-operation policies
--
-- Phase 43 replaced separate INSERT/UPDATE/DELETE policies with a
-- single FOR ALL policy that includes can_write_post_status(id, status)
-- in WITH CHECK.  This function queries the posts table for the row,
-- but during INSERT the row doesn't exist yet, so it always returns
-- FALSE — silently blocking all client-side post inserts (including
-- the Duplicate Post feature).
--
-- Fix: split back into per-operation policies so INSERT doesn't
-- require the status-transition guard.
-- ============================================================

-- Drop the broken FOR ALL policy
DROP POLICY IF EXISTS "Content leads full CRUD on posts" ON public.posts;

-- SELECT: any user with can_create_post can read posts
CREATE POLICY "Users can view posts"
  ON public.posts
  FOR SELECT
  USING (public.user_has_permission('can_create_post'));

-- INSERT: only needs can_create_post (no status check — new posts always start at Planned)
CREATE POLICY "Users can insert posts"
  ON public.posts
  FOR INSERT
  WITH CHECK (public.user_has_permission('can_create_post'));

-- UPDATE: needs can_create_post + status transition guard
CREATE POLICY "Users can update posts"
  ON public.posts
  FOR UPDATE
  USING (public.user_has_permission('can_create_post'))
  WITH CHECK (
    public.user_has_permission('can_create_post')
    AND public.can_write_post_status(id, status)
  );

-- DELETE: needs can_delete_post permission
CREATE POLICY "Users can delete posts"
  ON public.posts
  FOR DELETE
  USING (public.user_has_permission('can_delete_post'));
