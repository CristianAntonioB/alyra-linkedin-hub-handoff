# Release Notes

## 2026-02-04 — Security Hardening + LinkedIn Server-Side Integration

### Highlights
- Implemented security hardening across auth, RLS, and LinkedIn integration.
- Moved LinkedIn OAuth/token-sensitive operations out of the frontend into Supabase Edge Functions.
- Restored build health with passing lint, typecheck, and build checks.

### Security Improvements
- Removed client-side LinkedIn secret usage from frontend runtime.
- Enforced `content_lead` role on signup trigger to prevent metadata-based privilege escalation.
- Removed permissive profile insert policy patterns and reinforced self-scoped profile policies.
- Hardened broad read policies to authenticated-only access where appropriate.
- Added migration: `supabase/phase6-security-hardening.sql`.

### LinkedIn Architecture Changes
- Added edge function `supabase/functions/linkedin-auth` with actions:
  - `exchange_code`
  - `refresh_token`
  - `disconnect`
- Added edge function `supabase/functions/linkedin-actions` with actions:
  - `sync_analytics`
  - `publish_now`
  - `process_scheduled`
- Frontend now invokes edge functions for OAuth exchange, token refresh, publishing, and analytics sync.
- Introduced client-safe LinkedIn connection typing with token fields excluded.

### Functional + Integrity Fixes
- Scoped scheduled processing to the authenticated profile's posts.
- Fixed status history to capture the true previous status during publish flows.
- Made Phase 5 SQL policy creation idempotent with explicit policy drop guards.
- Fixed lint/type issues (unused imports/vars, JSX typing issue, leads typing mismatch).

### Developer Experience
- Updated setup docs and environment guidance for edge function secrets.
- Added `SECURITY_QA_CHECKLIST.md` for post-deploy validation.

### Verification
- `npm run lint` ✅
- `npm run typecheck` ✅
- `npm run build` ✅
