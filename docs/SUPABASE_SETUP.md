# Setting Up Your Supabase Backend

This guide walks you through setting up the Supabase backend for the Alyra LinkedIn Marketing Hub from scratch. It is written for non-technical founders. Every step is spelled out so you can follow along without outside help.

If you get stuck on any step, re-read it carefully. Most issues come from a missed detail or a typo in a URL or key.

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Part 1: Create Your Supabase Project](#part-1-create-your-supabase-project)
3. [Part 2: Get Your Project Credentials](#part-2-get-your-project-credentials)
4. [Part 3: Install the Supabase CLI](#part-3-install-the-supabase-cli)
5. [Part 4: Set Up the Database](#part-4-set-up-the-database)
6. [Part 5: Deploy Edge Functions](#part-5-deploy-edge-functions)
7. [Part 6: Set Edge Function Secrets](#part-6-set-edge-function-secrets)
8. [Part 7: Enable Required Database Extensions](#part-7-enable-required-database-extensions)
9. [Part 8: Set Up the Scheduled Publisher (Cron Job)](#part-8-set-up-the-scheduled-publisher-cron-job)
10. [Part 9: Create Your First User](#part-9-create-your-first-user)
11. [Part 10: Set Up LinkedIn Integration](#part-10-set-up-linkedin-integration)
12. [Part 11: Set Up AI Content Generation](#part-11-set-up-ai-content-generation)
13. [Part 12: Set Up Web Research (Optional)](#part-12-set-up-web-research-optional)
14. [Part 13: Verification Checklist](#part-13-verification-checklist)
15. [Common Issues](#common-issues)

---

## Prerequisites

Before you begin, make sure you have:

- **A computer with a web browser.** Chrome, Firefox, Safari, or Edge all work fine.
- **A GitHub account.** You need this to access the code repository and to sign in to Supabase. If you do not have one, create a free account at https://github.com.
- **A credit card for Supabase.** The free tier works to get started, but a Pro plan ($25/month) is recommended for production use. Free-tier projects automatically pause after one week of inactivity, which would stop the scheduled publisher from running.

---

## Part 1: Create Your Supabase Project

Supabase is the service that hosts your database, handles user authentication, and runs server-side code (called "Edge Functions"). Think of it as the entire backend of the application.

1. Go to https://supabase.com and click **"Start your project"**.
2. Sign up with your **GitHub account** (recommended). This is the fastest way and avoids needing yet another password. If you prefer, you can also sign up with email.
3. Once you are signed in, you will see the Supabase dashboard. Click **"New Project"**.
4. **Choose your organization** (or create one). An organization is just a container for your projects. You can name it anything, like "Alyra" or your company name.
5. Fill in the project details:
   - **Project name:** `Alyra LinkedIn Hub` (or whatever you prefer -- this is just a label for your own reference)
   - **Database password:** Choose a strong password. This is the password for direct database access. **Write it down somewhere safe** (a password manager is ideal). You will need it later when linking the CLI.
   - **Region:** Choose the region closest to your users. If your team and audience are primarily in the United States, `East US (North Virginia)` is a good choice. If in Europe, choose a European region.
   - **Pricing plan:** Free tier is fine to start. You can upgrade later.
6. Click **"Create new project"** and wait 1-2 minutes for it to spin up. You will see a loading screen while the database and services are being set up.

When the setup completes, you will land on the project home page. Leave this tab open -- you will need it for the next steps.

---

## Part 2: Get Your Project Credentials

Every Supabase project has three important values that your application needs to communicate with the backend. You will use these values in many of the steps that follow.

1. In the Supabase dashboard, click the **gear icon** (Settings) in the left sidebar.
2. Click **"API"** in the settings menu.
3. You will see a page with several values. The three you need are:

| Value | What it looks like | What it does |
|---|---|---|
| **Project URL** | `https://abcdefgh.supabase.co` | The address of your Supabase project. Your app connects to this. |
| **anon (public) key** | A long string starting with `eyJ...` | Used by the browser app. It is safe to include in your frontend code because all data access is protected by database security rules (called RLS). |
| **service_role (secret) key** | Another long string starting with `eyJ...` | This key **bypasses all security rules**. Keep it secret. Never put it in frontend code. It is only used by server-side functions and the cron job. |

4. **Copy all three values and save them somewhere safe.** A simple text file on your computer works, or use a password manager. You will paste these values in several places during setup.

**Important:** The random letters in your Project URL are your **Project ID** (also called "project reference"). For example, if your URL is `https://xyzabcdef.supabase.co`, then your Project ID is `xyzabcdef`. You will need this ID in Part 4.

---

## Part 3: Install the Supabase CLI

The Supabase CLI (Command Line Interface) is a program that runs on your computer and lets you push database changes and deploy server-side code to your Supabase project. You only need to install it once.

### On Mac

1. Open the **Terminal** app. You can find it by pressing `Cmd + Space`, typing "Terminal", and pressing Enter.
2. First, you need Homebrew (a Mac package manager). If you are not sure whether you have it, paste this into the terminal and press Enter:
   ```
   brew --version
   ```
   If you see a version number, you have it. If you see "command not found", install it by pasting this and pressing Enter:
   ```
   /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
   ```
   Follow the prompts on screen. This may take a few minutes.
3. Install the Supabase CLI:
   ```
   brew install supabase/tap/supabase
   ```
4. Verify it installed correctly:
   ```
   supabase --version
   ```
   You should see a version number like `1.x.x`.

### On Windows

1. Open **Command Prompt** or **PowerShell**. You can find it by pressing the Windows key and typing "cmd" or "PowerShell".
2. First, install Scoop (a Windows package manager). If you do not have it, paste this into PowerShell and press Enter:
   ```
   Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
   irm get.scoop.sh | iex
   ```
3. Install the Supabase CLI:
   ```
   scoop bucket add supabase https://github.com/supabase/scoop-bucket.git
   scoop install supabase
   ```
4. Verify it installed correctly:
   ```
   supabase --version
   ```

### Alternative: Using npm (works on any system)

If you already have Node.js installed (you will need it for the frontend anyway), you can install the CLI with npm:
```
npm install -g supabase
```

### Log In to the CLI

Once the CLI is installed, log in to your Supabase account:

```
supabase login
```

This will open a browser window. Click **"Authorize"** to give the CLI access to your Supabase account. Once authorized, you can close the browser tab and return to the terminal.

---

## Part 4: Set Up the Database

The database stores everything: user accounts, posts, LinkedIn connections, AI settings, analytics, and more. The project repository includes 34 migration files that create all the necessary tables, functions, and security rules.

1. Open your terminal and navigate to the project folder. If you cloned the repository to your Desktop, the command would look something like:
   ```
   cd ~/Desktop/alyra-linkedin-hub
   ```
   Replace the path with wherever you actually put the project files.

2. Link your local project folder to your Supabase project:
   ```
   supabase link --project-ref YOUR_PROJECT_ID
   ```
   Replace `YOUR_PROJECT_ID` with the random letters from your Supabase URL. For example, if your URL is `https://xyzabcdef.supabase.co`, the command would be:
   ```
   supabase link --project-ref xyzabcdef
   ```

3. When prompted for the database password, enter the password you chose in Part 1, Step 5.

4. Apply all the database migrations:
   ```
   supabase db push
   ```
   This reads all 34 migration files from the `supabase/migrations/` folder and runs them in order against your remote database. Each file creates or modifies tables, functions, triggers, and security policies.

   You should see output listing each migration file as it is applied. The process takes about 30-60 seconds.

   **If a migration fails:** The output will tell you which file failed and why. The most common reason is that you are re-running migrations on a database that already has some of them applied. If this happens, see the [Common Issues](#common-issues) section at the bottom.

**What just happened:** Your database now has all the tables (posts, profiles, linkedin_connections, ai_generation_config, custom_roles, and many more), all the security rules (Row Level Security policies that control who can see and edit what), and all the database functions (for things like transitioning post status, checking AI quotas, etc.).

---

## Part 5: Deploy Edge Functions

Edge Functions are small programs that run on Supabase's servers (not in the user's browser). The app has four Edge Functions:

| Function | What it does |
|---|---|
| `ai-generate` | Calls the AI provider (Anthropic or OpenAI) to generate content, hooks, CTAs, and more |
| `linkedin-auth` | Handles the LinkedIn OAuth login flow (exchanging codes for tokens, refreshing tokens) |
| `linkedin-actions` | Publishes posts to LinkedIn, fetches analytics, and manages images |
| `scheduled-publisher` | Runs on a timer to automatically publish posts at their scheduled date and time |

Deploy all four by running these commands one at a time in your terminal (make sure you are still in the project folder):

```
supabase functions deploy ai-generate --no-verify-jwt
```

```
supabase functions deploy linkedin-auth --no-verify-jwt
```

```
supabase functions deploy linkedin-actions --no-verify-jwt
```

```
supabase functions deploy scheduled-publisher
```

**Why the `--no-verify-jwt` flag on the first three?** These three functions handle their own authentication internally (they check the user's session token in the code). The `scheduled-publisher` function uses Supabase's built-in JWT verification at the gateway level because it is called by the database cron job, not by a browser.

**Note:** The `--no-verify-jwt` flag in the deploy command here matches the `config.toml` settings in the repository. Both must agree. The config file already has the correct settings, so if you deploy with the commands above, everything will be consistent.

Each deploy command uploads the function code to Supabase's servers. You should see a success message after each one. If you see an error, make sure you are logged in (`supabase login`) and linked to the right project (`supabase link`).

**To verify the functions are deployed:** Go to the Supabase dashboard, click **"Edge Functions"** in the left sidebar. You should see all four functions listed.

---

## Part 6: Set Edge Function Secrets

Edge Function secrets are sensitive values (like API keys and passwords) that your server-side code needs but that should never appear in your source code. Think of them as private configuration values.

Run these commands in your terminal, replacing each placeholder with your actual values:

```
supabase secrets set LINKEDIN_CLIENT_ID=your-linkedin-client-id
```

```
supabase secrets set LINKEDIN_CLIENT_SECRET=your-linkedin-client-secret
```

```
supabase secrets set LINKEDIN_REDIRECT_URI=https://your-vercel-url.vercel.app/auth/linkedin/callback
```

```
supabase secrets set ALLOWED_ORIGIN=https://your-vercel-url.vercel.app
```

```
supabase secrets set TAVILY_API_KEY=your-tavily-api-key
```

```
supabase secrets set SCHEDULED_PUBLISHER_SIGNATURE=your-random-secret
```

**Where do these values come from?**

| Secret | Where to get it | When you will have it |
|---|---|---|
| `LINKEDIN_CLIENT_ID` | LinkedIn Developer App (Part 10) | After completing Part 10 |
| `LINKEDIN_CLIENT_SECRET` | LinkedIn Developer App (Part 10) | After completing Part 10 |
| `LINKEDIN_REDIRECT_URI` | Your Vercel deployment URL + `/auth/linkedin/callback` | After deploying the frontend |
| `ALLOWED_ORIGIN` | Your Vercel deployment URL (with `https://`) | After deploying the frontend |
| `TAVILY_API_KEY` | Tavily website (Part 12) | After completing Part 12 (optional) |
| `SCHEDULED_PUBLISHER_SIGNATURE` | You generate it yourself (see below) | Right now |

**Generating the SCHEDULED_PUBLISHER_SIGNATURE:**

This is just a random secret string. Generate one by running this in your terminal:

```
openssl rand -hex 32
```

This outputs a random 64-character string like `a3b7f2...`. Copy it and use it in the secrets set command. **Save this value** -- you will also need it in Part 8 when setting up the cron job.

**Important:** You do not need to set all these secrets right away. You can come back and set the LinkedIn and Tavily secrets later when you reach those parts. The app will still start without them -- it just will not be able to connect to LinkedIn or do web research until they are configured.

**You can also set secrets through the Supabase dashboard:** Go to Edge Functions, select any function, and click on "Secrets". Secrets are shared across all Edge Functions in the same project.

**To verify your secrets are set:** Run:
```
supabase secrets list
```
This shows the names of all secrets (not their values, for security reasons).

---

## Part 7: Enable Required Database Extensions

Extensions add extra capabilities to your database. Two are needed for the scheduled publisher to work:

1. In the Supabase dashboard, go to **Database** (in the left sidebar) and then click **"Extensions"**.
2. Use the search box to find **`pg_cron`** and click the toggle to enable it. `pg_cron` lets the database run tasks on a schedule (like "every 5 minutes").
3. Search for **`pg_net`** and enable it. `pg_net` lets the database make HTTP requests (it uses this to call the scheduled-publisher Edge Function).

Both extensions are free and built in to Supabase. They just need to be turned on.

**Note:** The migration files include a `CREATE EXTENSION IF NOT EXISTS pg_net` statement, so `pg_net` may already be enabled. It does not hurt to verify.

---

## Part 8: Set Up the Scheduled Publisher (Cron Job)

This is what makes the app automatically publish LinkedIn posts at their scheduled date and time. It works by having the database call the `scheduled-publisher` Edge Function every 5 minutes. That function checks if any posts are due to be published, and if so, publishes them.

1. In the Supabase dashboard, go to **"SQL Editor"** in the left sidebar.
2. Click **"New query"** (or the `+` button).
3. Paste the following SQL. **Before running it, you must replace three placeholders:**

```sql
-- Remove any existing job with the same name (safe to run even if none exists)
SELECT cron.unschedule('linkedin-scheduled-publisher')
WHERE EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'linkedin-scheduled-publisher'
);

-- Create the cron job: runs every 5 minutes
SELECT cron.schedule(
  'linkedin-scheduled-publisher',
  '*/5 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://YOUR_PROJECT_REF.supabase.co/functions/v1/scheduled-publisher',
    headers := '{"Authorization": "Bearer YOUR_SERVICE_ROLE_KEY", "X-Internal-Signature": "YOUR_SCHEDULED_PUBLISHER_SIGNATURE", "Content-Type": "application/json"}'::jsonb,
    body := '{}'::jsonb
  ) AS request_id;
  $$
);
```

**Replace these three placeholders:**

| Placeholder | Replace with | Example |
|---|---|---|
| `YOUR_PROJECT_REF` | Your Project ID from Part 2 | `xyzabcdef` |
| `YOUR_SERVICE_ROLE_KEY` | Your service_role key from Part 2 | `eyJhbGciOiJI...` (very long string) |
| `YOUR_SCHEDULED_PUBLISHER_SIGNATURE` | The random string you generated in Part 6 | `a3b7f2e9d1c4...` |

4. Click **"Run"** (or press `Ctrl+Enter` / `Cmd+Enter`).
5. You should see a success message. The cron job is now active.

**To verify the cron job was created,** run this query in the SQL Editor:

```sql
SELECT * FROM cron.job WHERE jobname = 'linkedin-scheduled-publisher';
```

You should see one row with the job name and the schedule `*/5 * * * *`.

**To check recent runs** (after waiting 5-10 minutes):

```sql
SELECT * FROM cron.job_run_details
WHERE jobname = 'linkedin-scheduled-publisher'
ORDER BY start_time DESC
LIMIT 10;
```

You should see entries appearing every 5 minutes. A `succeeded` status means it ran correctly.

**To disable the cron job** (if needed for debugging):

```sql
SELECT cron.unschedule('linkedin-scheduled-publisher');
```

---

## Part 9: Create Your First User

The app uses Supabase Authentication for user accounts. Here is how to create your first user and give yourself full access.

**The recommended approach** is to set up the user through the app itself, then grant yourself the Founder role in the database:

1. **Deploy the frontend first** (follow the VERCEL_SETUP.md guide).
2. Go to your deployed app URL and **sign up** through the login page with your email and a password.
3. After signing up, go to the Supabase dashboard and open the **Table Editor** (in the left sidebar).
4. Click on the **`custom_roles`** table. You should see several pre-configured roles including "Founder". Note down the `id` value of the Founder role (it will be a UUID, which is a string of letters and numbers with dashes, like `a1b2c3d4-e5f6-7890-abcd-ef1234567890`).
5. Now click on the **`profiles`** table. Find the row with your email address.
6. Click on the `role_id` cell for your row and paste the Founder role UUID you noted in step 4.
7. Press Enter to save.

You now have full Founder access, which gives you permission to manage all settings, users, roles, LinkedIn connections, and AI configuration.

**Alternative approach** (if the frontend is not deployed yet):

1. In the Supabase dashboard, go to **Authentication** (in the left sidebar) and click **"Users"**.
2. Click **"Add user"** then **"Create new user"**.
3. Enter your email and a strong password.
4. Click **"Create user"**.
5. The app automatically creates a profile in the `profiles` table when a new user signs up (via a database trigger). Follow steps 4-7 above to assign the Founder role.

---

## Part 10: Set Up LinkedIn Integration

This is the most involved part of the setup. It connects the app to LinkedIn so it can publish posts, fetch analytics, and manage your company page presence. Follow every step carefully.

### Step 10a: Create a LinkedIn Developer App

1. Go to https://www.linkedin.com/developers/apps
2. Sign in with the LinkedIn account that manages your company page. This is important because the app needs to be associated with a company page.
3. Click **"Create app"**.
4. Fill in the details:
   - **App name:** `Alyra LinkedIn Hub` (or whatever you prefer)
   - **LinkedIn Page:** Select your company's LinkedIn page from the dropdown. If you do not see it, you may need to be listed as an admin on that page.
   - **App logo:** Upload your company logo (any square image will work).
   - **Legal agreement:** Check the box to accept the terms.
5. Click **"Create app"**.

### Step 10b: Configure OAuth Redirect URL

OAuth is the standard way apps get permission to act on behalf of a user. The "redirect URL" is where LinkedIn sends the user back after they approve the connection.

1. In your newly created LinkedIn app, click the **"Auth"** tab.
2. Under **"OAuth 2.0 settings"**, find the **"Authorized redirect URLs for your app"** section.
3. Click the pencil icon (or "Add redirect URL") and enter:
   ```
   https://your-vercel-url.vercel.app/auth/linkedin/callback
   ```
   Replace `your-vercel-url` with your actual Vercel deployment URL. For example, if your app is at `https://alyra-hub.vercel.app`, the redirect URL would be:
   ```
   https://alyra-hub.vercel.app/auth/linkedin/callback
   ```
4. Click **"Update"** (or "Add") to save.
5. On the same Auth tab, you will see two values near the top:
   - **Client ID** -- a short alphanumeric string
   - **Client Secret** -- click "Show" to reveal it (another alphanumeric string)
6. **Copy both values and save them.** You need them for the edge function secrets and the frontend environment variables.

### Step 10c: Request Required LinkedIn Products

LinkedIn limits what apps can do by default. You need to request access to two "products":

1. In your LinkedIn app, click the **"Products"** tab.
2. Find **"Share on LinkedIn"** and click **"Request access"**. This grants the `w_member_social` permission, which lets the app create and publish posts on your behalf.
3. Find **"Sign In with LinkedIn using OpenID Connect"** and click **"Request access"**. This grants the `openid`, `profile`, and `email` permissions, which lets the app authenticate users via LinkedIn.

**Timing:**
- "Sign In with LinkedIn using OpenID Connect" is usually approved **instantly**.
- "Share on LinkedIn" may take **1-2 business days** to be approved. You will get an email notification when it is ready. The app will work for everything except publishing until this is approved.

### Step 10d: Set Your LinkedIn Credentials as Secrets

Once your LinkedIn app is approved, go back to your terminal and set the credentials as edge function secrets (if you did not do this in Part 6):

```
supabase secrets set LINKEDIN_CLIENT_ID=your-client-id
```

```
supabase secrets set LINKEDIN_CLIENT_SECRET=your-client-secret
```

```
supabase secrets set LINKEDIN_REDIRECT_URI=https://your-vercel-url.vercel.app/auth/linkedin/callback
```

Replace `your-client-id` and `your-client-secret` with the values from Step 10b.

Also set the LinkedIn Client ID in your **Vercel environment variables** (this is covered in VERCEL_SETUP.md):
- Variable name: `VITE_LINKEDIN_CLIENT_ID`
- Value: your Client ID from Step 10b

**Note on LinkedIn app configuration in the app:** The app also supports storing LinkedIn credentials in the database itself (via the Settings page). This means a Founder can update LinkedIn credentials through the UI without touching the CLI. The edge functions check the database first and fall back to environment variables. Either approach works.

### How the LinkedIn Connection Works (for your understanding)

When someone clicks "Connect LinkedIn" in the app, here is what happens behind the scenes:

1. The browser redirects the user to LinkedIn's authorization page.
2. The user sees what permissions the app is requesting and clicks "Allow".
3. LinkedIn redirects back to your app's callback URL with a temporary authorization code.
4. Your app sends that code to the `linkedin-auth` Edge Function.
5. The Edge Function exchanges the code for an access token (and a refresh token) using your Client Secret.
6. The tokens are stored securely in the `linkedin_connections` table in your database.
7. From then on, the app uses that access token to publish posts and fetch analytics on behalf of the user.

The access token expires after 60 days, but the refresh token lasts 365 days. The app automatically refreshes the access token when it is about to expire, so under normal circumstances you should not need to manually reconnect.

### Troubleshooting LinkedIn

| Problem | What to check |
|---|---|
| "Bummer, something went wrong" on LinkedIn's authorization page | Make sure both products (Share on LinkedIn and Sign In with OpenID Connect) are approved. Double-check that your redirect URL in the LinkedIn app settings matches your Vercel URL exactly, including `https://`. |
| "No team LinkedIn connection found" in the app | An admin or founder needs to connect LinkedIn first. Go to the app's Settings page and click "Connect LinkedIn". Make sure to mark it as the "team connection". |
| "LinkedIn token expired" | Reconnect LinkedIn in the Settings page. If auto-refresh failed, this usually means the refresh token also expired (after 365 days). |
| Posts are not publishing | Check the Edge Function logs: Supabase dashboard, then Edge Functions, then select `linkedin-actions`, then click "Logs". Also check `scheduled-publisher` logs if using scheduled publishing. |
| "Origin not allowed" error | Make sure the `ALLOWED_ORIGIN` secret matches your Vercel URL exactly (including `https://`). |

---

## Part 11: Set Up AI Content Generation

The app uses AI (from Anthropic or OpenAI) to help write LinkedIn posts, generate attention-grabbing hooks, suggest calls-to-action, repurpose content into different formats, and power the AI chat assistant.

The AI provider is configured through the app's Settings page (not through environment variables). Here is how to set it up:

1. Go to https://console.anthropic.com and create an account (Anthropic is the company behind Claude, the recommended AI provider).
2. Add a payment method (AI API calls cost a small amount per request).
3. Go to **API Keys** and click **"Create Key"**.
4. Give it a name (like "Alyra LinkedIn Hub") and click **"Create Key"**.
5. **Copy the key immediately.** It starts with `sk-ant-...` and will only be shown once. If you lose it, you will need to create a new one.
6. Now open the app in your browser (it must be deployed first) and log in with your Founder account.
7. Go to **Settings** (in the sidebar) and find the **"AI Configuration"** section.
8. Configure it:
   - **Provider:** Anthropic (recommended) or OpenAI
   - **API Key:** Paste the key you copied in step 5
   - **Model:** `claude-sonnet-4-20250514` is recommended for a good balance of quality and cost. You can also use `claude-haiku-4-5-20251001` for lower cost at slightly lower quality, or `claude-opus-4-6` for the highest quality at higher cost.
   - **Enable AI:** Toggle this on
   - **Web Research:** Toggle on if you set up a Tavily key (Part 12)
9. Click **Save**.

**How the API key is stored:** The key is encrypted and stored in the `ai_generation_config` table in your database. It never appears in your source code, environment variables, or frontend bundle. The Edge Function reads it from the database when it needs to make an AI request.

**Cost note:** Every AI request costs a small amount. The app tracks all usage (tokens consumed and estimated cost) in the `ai_usage_metrics` table, and you can view usage summaries in the Settings page. You can also set daily and monthly budgets in the AI configuration to prevent surprise bills. As a rough guide: generating a single LinkedIn post costs approximately $0.01-0.05 depending on the model.

---

## Part 12: Set Up Web Research (Optional)

The web research feature lets the AI search the internet before generating content. This helps it include current trends, recent data, and up-to-date information rather than relying solely on its training data.

This feature uses the Tavily API, which is a search API designed specifically for AI applications.

1. Go to https://tavily.com and create a free account.
2. On the dashboard, you will see your **API key**. Copy it.
3. Set it as a Supabase Edge Function secret:
   ```
   supabase secrets set TAVILY_API_KEY=your-tavily-key
   ```
4. In the app, go to **Settings** and find the AI Configuration section.
5. Toggle on **"Web Research"**.

**Cost note:** Tavily has a free tier with 1,000 searches per month, which is plenty for most teams. Paid plans are available if you need more.

The app caches search results for 24 hours to avoid redundant lookups, and tracks Tavily usage in the database for monitoring.

---

## Part 13: Verification Checklist

After completing all the steps above, use this checklist to make sure everything is working:

**Database and Infrastructure:**
- [ ] Supabase project is created and accessible at your project URL
- [ ] All 34 database migrations applied successfully (`supabase db push` completed without errors)
- [ ] `pg_cron` extension is enabled (Database menu, then Extensions)
- [ ] `pg_net` extension is enabled (Database menu, then Extensions)

**Edge Functions:**
- [ ] All 4 Edge Functions are deployed (visible in Supabase dashboard under Edge Functions):
  - [ ] `ai-generate`
  - [ ] `linkedin-auth`
  - [ ] `linkedin-actions`
  - [ ] `scheduled-publisher`
- [ ] Edge Function secrets are set (check with `supabase secrets list` in terminal)

**Scheduled Publisher:**
- [ ] Cron job is created (run `SELECT * FROM cron.job;` in SQL Editor -- you should see one row)
- [ ] Cron job is running (wait 5-10 minutes, then run `SELECT * FROM cron.job_run_details ORDER BY start_time DESC LIMIT 5;` -- you should see entries with `succeeded` status)

**Users and Access:**
- [ ] First user is created (visible in Authentication menu, then Users)
- [ ] First user has Founder role assigned (check `profiles` table, then `role_id` column)

**LinkedIn:**
- [ ] LinkedIn developer app is created
- [ ] Both products approved ("Share on LinkedIn" and "Sign In with LinkedIn using OpenID Connect")
- [ ] Redirect URL in LinkedIn app matches your Vercel URL
- [ ] `LINKEDIN_CLIENT_ID` and `LINKEDIN_CLIENT_SECRET` secrets are set
- [ ] LinkedIn is connected in the app's Settings page (after frontend is deployed)

**AI:**
- [ ] AI provider configured in the app's Settings page (after frontend is deployed)
- [ ] AI generation is working (try generating a hook or post in the app)

---

## Common Issues

### "Permission denied" errors when using the app

- Make sure your user has the Founder role assigned in the `profiles` table (see Part 9).
- Verify that all 34 migrations were applied. The Row Level Security (RLS) policies that control access are defined in the migrations. If any are missing, permissions will not work correctly.
- You can check the migration status in the Supabase dashboard: go to Database, then Migrations, and see if all files are listed.

### "Function not found" or "Function invoke failed" errors

- Redeploy the function that is failing:
  ```
  supabase functions deploy function-name --no-verify-jwt
  ```
  (Omit `--no-verify-jwt` for `scheduled-publisher`.)
- Verify the function appears in the Supabase dashboard under Edge Functions.
- Check the function's logs for error details: Edge Functions, then select the function, then Logs.

### "Database connection failed" or project appears offline

- Check that your Supabase project is running (not paused). **Free-tier projects automatically pause after one week of inactivity.** Log in to the Supabase dashboard to unpause it.
- Verify your project URL and API keys are correct and match what is in your environment variables.
- If you recently changed your database password, update it everywhere it is used.

### Migrations fail to apply

- If you get errors about tables or objects already existing, it means some migrations were already applied. This is normal if you ran `supabase db push` more than once or applied some migrations manually.
- To diagnose which migration is failing, look at the error output. It will name the specific file and SQL statement that failed.
- You can check which migrations have already been applied by looking at the `supabase_migrations.schema_migrations` table in the SQL Editor:
  ```sql
  SELECT * FROM supabase_migrations.schema_migrations ORDER BY version;
  ```
- If you need to skip a migration that was already applied manually, you can insert a record into the migrations table (advanced -- only do this if you are certain the migration was already applied):
  ```sql
  INSERT INTO supabase_migrations.schema_migrations (version) VALUES ('20260211000001');
  ```
  Replace the version number with the timestamp prefix of the migration file you want to skip.

### Cron job is not publishing posts

- Check that the cron job exists: `SELECT * FROM cron.job;`
- Check the job run history: `SELECT * FROM cron.job_run_details ORDER BY start_time DESC LIMIT 10;`
- If runs show `failed` status, check the `return_message` column for details.
- Verify that the `SCHEDULED_PUBLISHER_SIGNATURE` secret matches the value in the cron job SQL.
- Verify that the `service_role` key in the cron job SQL is correct.
- Check the `scheduled-publisher` Edge Function logs in the Supabase dashboard.
- Make sure posts are set to "Scheduled" status with `auto_schedule_enabled` set to `true` and have a `post_date` and `scheduled_time` in the past.
- Make sure a team LinkedIn connection is active (check the `linkedin_connections` table for a row where `is_team_connection` is `true` and `is_active` is `true`).

### Edge Function secrets are not being picked up

- After setting secrets with `supabase secrets set`, the Edge Functions pick them up automatically on the next request. There is no need to redeploy.
- Double-check that you did not include extra spaces or quotes around the values. The correct format is:
  ```
  supabase secrets set KEY=value
  ```
  Not:
  ```
  supabase secrets set KEY="value"
  supabase secrets set KEY= value
  ```

### "Origin not allowed" CORS errors

- The `ALLOWED_ORIGIN` secret must be set to your full Vercel URL including the `https://` protocol. For example:
  ```
  supabase secrets set ALLOWED_ORIGIN=https://alyra-hub.vercel.app
  ```
- Do not include a trailing slash.
- If you are testing locally, local development URLs (like `http://localhost:5173`) are already allowed by default.

---

## What is Next?

Once the Supabase backend is fully set up, follow the **VERCEL_SETUP.md** guide to deploy the frontend. The frontend is what your team will actually interact with in the browser.

After both are deployed, you will need to:
1. Connect LinkedIn through the app's Settings page (Part 10 continuation)
2. Configure the AI provider through the app's Settings page (Part 11 continuation)
3. Invite your team members through the app's user management features
