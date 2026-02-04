# Security Regression Checklist

Run this checklist after deploying the SQL migrations and Supabase Edge Functions.

## 1) Security

- [ ] Signup with `raw_user_meta_data.role = 'admin'` still creates `profiles.role = 'content_lead'`.
- [ ] Attempt to insert/update another user's `profiles` row is denied by RLS.
- [ ] Anonymous request to `posts`, `profiles`, `post_analytics`, `analytics_history`, `hook_templates`, and `prompt_templates` is denied.
- [ ] `dist/` build output does not contain `client_secret` strings.

## 2) OAuth + LinkedIn

- [ ] LinkedIn connect flow succeeds through `linkedin-auth` edge function.
- [ ] Callback with invalid/mismatched state fails safely.
- [ ] Token refresh succeeds via `linkedin-auth` (`refresh_token` action).
- [ ] Disconnect removes the active `linkedin_connections` row.

## 3) Posting/Scheduling/Sync

- [ ] `publish_now` updates post status to `Posted` and stores `linkedin_post_urn`.
- [ ] `status_history.previous_status` reflects the real pre-update status.
- [ ] `process_scheduled` only processes scheduled posts owned by the authenticated profile.
- [ ] `sync_analytics` updates `post_analytics` and inserts/updates `analytics_history`.

## 4) App Regression

- [ ] Login/auth redirect flow still works.
- [ ] Dashboard, Calendar, Post Detail, and Analytics routes render correctly.
- [ ] Manual "Sync Analytics" action works from Analytics page.
- [ ] "Post to LinkedIn" action works from post detail/posting flow.
