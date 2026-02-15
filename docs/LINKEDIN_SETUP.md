# LinkedIn Integration Setup Guide

This guide explains how to configure LinkedIn OAuth for the Alyra LinkedIn Marketing Hub.

## Prerequisites

1. A LinkedIn Developer account
2. A LinkedIn app with OAuth 2.0 configured

---

## Step 1: Create LinkedIn App

1. Go to [LinkedIn Developer Portal](https://www.linkedin.com/developers/apps)
2. Click **Create app**
3. Fill in:
   - App name: `Alyra LinkedIn Hub`
   - LinkedIn Page: Select or create a company page
   - App logo: Upload your logo
4. Accept the terms and click **Create app**

### Configure OAuth 2.0

1. Go to the **Auth** tab
2. Under **OAuth 2.0 settings**, add Redirect URLs:
   - Production: `https://your-domain.com/auth/linkedin/callback`
   - Development: `http://localhost:5173/auth/linkedin/callback`
3. Copy your **Client ID** and **Client Secret**

### Request Product Access

In the **Products** tab, request access to:
- **Share on LinkedIn** (required for posting) — grants `w_member_social`
- **Sign In with LinkedIn using OpenID Connect** (required for auth) — grants `openid`, `profile`, `email`

Wait for approval (usually instant for OpenID, may take 1-2 days for Share).

> **Note:** The "Community Management API" product is NOT required. It provides
> the `r_member_social` scope for reading member posts, which this app does not need.

---

## Step 2: Configure Supabase Edge Function Secrets

Run these commands in your terminal (replace placeholders with actual values):

```bash
# Navigate to project directory
cd "/Users/cristian/Claude Project - Alyra LinkedIn Marketing Hub"

# Set LinkedIn OAuth credentials
supabase secrets set LINKEDIN_CLIENT_ID=your_client_id_here
supabase secrets set LINKEDIN_CLIENT_SECRET=your_client_secret_here
supabase secrets set LINKEDIN_REDIRECT_URI=https://your-domain.com/auth/linkedin/callback
```

Verify secrets are set:
```bash
supabase secrets list
```

---

## Step 3: Configure Frontend Environment Variables

Create or update `.env` file in the project root:

```env
# LinkedIn OAuth (frontend)
VITE_LINKEDIN_CLIENT_ID=your_client_id_here
VITE_LINKEDIN_REDIRECT_URI=https://your-domain.com/auth/linkedin/callback

# Optional: Enable maintenance mode to disable LinkedIn features temporarily
VITE_LINKEDIN_MAINTENANCE_MODE=false
```

For local development, use:
```env
VITE_LINKEDIN_CLIENT_ID=your_client_id_here
VITE_LINKEDIN_REDIRECT_URI=http://localhost:5173/auth/linkedin/callback
```

---

## Step 4: Set Up Scheduled Publisher Cron Job

The scheduled publisher runs every 5 minutes to auto-publish posts at their scheduled time.

### Option A: Via Supabase Dashboard (Recommended)

1. Go to [Supabase Dashboard](https://supabase.com/dashboard/project/tarotayqkznyonvqcegh)
2. Navigate to **Database** → **Extensions**
3. Enable `pg_cron` and `pg_net` extensions if not already enabled
4. Go to **SQL Editor** and run:

```sql
-- Schedule the publisher to run every 5 minutes
SELECT cron.schedule(
  'linkedin-scheduled-publisher',
  '*/5 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://tarotayqkznyonvqcegh.supabase.co/functions/v1/scheduled-publisher',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key'),
      'Content-Type', 'application/json'
    ),
    body := '{}'::jsonb
  ) AS request_id;
  $$
);
```

### Option B: Manual Setup with Service Role Key

If the above doesn't work, use your service role key directly:

1. Get your service role key from **Settings** → **API** → **Service role key**
2. Run this SQL (replace `YOUR_SERVICE_ROLE_KEY`):

```sql
SELECT cron.schedule(
  'linkedin-scheduled-publisher',
  '*/5 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://tarotayqkznyonvqcegh.supabase.co/functions/v1/scheduled-publisher',
    headers := '{"Authorization": "Bearer YOUR_SERVICE_ROLE_KEY", "Content-Type": "application/json"}'::jsonb,
    body := '{}'::jsonb
  ) AS request_id;
  $$
);
```

### Verify Cron Job

Check if the cron job is scheduled:
```sql
SELECT * FROM cron.job;
```

To disable the cron job:
```sql
SELECT cron.unschedule('linkedin-scheduled-publisher');
```

---

## Step 5: Test the Integration

1. **Connect LinkedIn in Settings:**
   - Log in as admin/founder
   - Go to Settings
   - Click "Connect Team LinkedIn Account"
   - Authorize the app on LinkedIn
   - Verify the connection status shows "Connected"

2. **Test Publishing:**
   - Create a post with content body
   - Move it through the workflow: Planned → Drafting → Review → Approved
   - On the Approved screen, enable "Publish to LinkedIn"
   - Click "Mark as Scheduled"
   - If scheduled time is in the past, it will publish immediately
   - If scheduled time is future, it will be auto-published by the cron job

3. **Check Logs:**
   - Go to Supabase Dashboard → Edge Functions → scheduled-publisher → Logs
   - Verify the function is running every 5 minutes

---

## Troubleshooting

### "Bummer, something went wrong" on LinkedIn authorization page
- LinkedIn is rejecting the OAuth request before the user can authorize
- Go to your LinkedIn Developer Portal → your app → **Products** tab
- Verify that **Share on LinkedIn** and **Sign In with LinkedIn using OpenID Connect** are both approved
- If "Share on LinkedIn" shows "Review in progress", wait for approval (1-2 days)
- Check the **Auth** tab → **OAuth 2.0 settings** → Redirect URLs include your exact redirect URI

### "No team LinkedIn connection found"
- Ensure an admin/founder has connected a LinkedIn account in Settings
- Check that `is_team_connection` is `true` in the `linkedin_connections` table

### "LinkedIn token expired"
- The token auto-refreshes, but if it fails, reconnect in Settings
- Check the `token_expires_at` field in `linkedin_connections`

### "Failed to publish to LinkedIn"
- Check the Edge Function logs for detailed error messages
- Verify your LinkedIn app has "Share on LinkedIn" product access
- Ensure the post has `content_body` (not empty)

### Cron job not running
- Verify `pg_cron` and `pg_net` extensions are enabled
- Check `cron.job_run_details` table for execution history:
  ```sql
  SELECT * FROM cron.job_run_details ORDER BY start_time DESC LIMIT 10;
  ```

---

## Required Scopes

The LinkedIn app requires these OAuth scopes:
- `w_member_social` - Write/create posts (from "Share on LinkedIn" product)
- `openid` - OpenID Connect authentication (from "Sign In with LinkedIn" product)
- `profile` - Basic profile info (from "Sign In with LinkedIn" product)

These are automatically requested during the OAuth flow.

> **Note:** `r_member_social` is intentionally NOT requested. It requires the restricted
> "Community Management API" product. Analytics sync uses post URNs stored in the database
> and works with `w_member_social` alone.

---

## Summary of Secrets/Environment Variables

| Variable | Where | Purpose |
|----------|-------|---------|
| `LINKEDIN_CLIENT_ID` | Supabase Secrets | Server-side OAuth |
| `LINKEDIN_CLIENT_SECRET` | Supabase Secrets | Server-side OAuth |
| `LINKEDIN_REDIRECT_URI` | Supabase Secrets | OAuth callback URL |
| `VITE_LINKEDIN_CLIENT_ID` | `.env` file | Frontend OAuth URL generation |
| `VITE_LINKEDIN_REDIRECT_URI` | `.env` file | Frontend redirect URL |
| `VITE_LINKEDIN_MAINTENANCE_MODE` | `.env` file | Optional: disable LinkedIn features |
