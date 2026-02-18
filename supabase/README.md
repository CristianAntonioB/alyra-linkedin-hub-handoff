# Supabase SQL Workflow

## Canonical Source of Truth

- Use `supabase/migrations/` as the canonical, ordered schema history.
- For new environments, apply migrations in timestamp order.
- Use `supabase db reset` locally as the verification step after migration changes.

## schema.sql Status

- `supabase/schema.sql` is a legacy bootstrap snapshot for reference only.
- Do not mix `schema.sql` execution with canonical timestamped migrations in new environments.

## Legacy Phase SQL Files

- Files matching `supabase/phase*.sql` are retained as legacy standalone scripts.
- They are for historical reference and manual recovery workflows only.
- Do not use these phase files as the primary migration path for new environments.

## Phase Mapping

- Phase 28 canonical migration:
  `supabase/migrations/20260211000001_phase28_ai_overhaul_fix.sql`
- Phase 29 canonical migration:
  `supabase/migrations/20260214000001_phase29_post_images.sql`

## Practical Rule

- Any new DB change should be added as a new timestamped file in `supabase/migrations/`.
