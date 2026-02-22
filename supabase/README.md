# Supabase SQL Workflow

## Canonical Source of Truth

- Use `supabase/migrations/` as the canonical, ordered schema history.
- For new environments, apply migrations in timestamp order.
- Use `supabase db reset` locally as the verification step after migration changes.

## Adding New Changes

- Any new DB change should be added as a new timestamped file in `supabase/migrations/`.

## Seed Data

- `seed.sql` — sample posts/profiles for local development
- `seed-fake-analytics.sql` — fake analytics data for testing dashboards

These are development-only and should never be run against production.
