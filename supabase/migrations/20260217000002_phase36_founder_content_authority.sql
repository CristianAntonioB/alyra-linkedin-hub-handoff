-- Copyright (c) 2026 Cristian Batista. All rights reserved.
-- Licensed under the PolyForm Noncommercial License 1.0.0.
-- Commercial use of this software is strictly prohibited.

-- Phase 36: Founder content authority restore
-- Restores founder create/edit/delete authority for posts and lead magnets.
-- Keeps Phase 35 hardening intact.

-- ---------------------------------------------------------------------------
-- Posts policy
-- ---------------------------------------------------------------------------

DROP POLICY IF EXISTS "Content leads full CRUD on posts" ON public.posts;

CREATE POLICY "Content leads full CRUD on posts"
  ON public.posts
  FOR ALL
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role IN ('content_lead', 'founder', 'admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role IN ('content_lead', 'founder', 'admin')
    )
  );

-- ---------------------------------------------------------------------------
-- Lead magnets policy
-- ---------------------------------------------------------------------------

DROP POLICY IF EXISTS "Content leads manage lead magnets" ON public.lead_magnets;

CREATE POLICY "Content leads manage lead magnets"
  ON public.lead_magnets
  FOR ALL
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role IN ('content_lead', 'founder', 'admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role IN ('content_lead', 'founder', 'admin')
    )
  );
