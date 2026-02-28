# Deploying Your Frontend on Vercel

## What is Vercel?

Vercel is a hosting service that takes your code and makes it available on the internet. Think of it as the place where your app "lives" so people can visit it in their browser. It automatically rebuilds and redeploys whenever new code is pushed to GitHub -- you will never need to manually upload files or run commands on a server.

## Before You Begin

Make sure you have completed these prerequisites:

- Your Supabase backend is fully set up and running (follow `SUPABASE_SETUP.md` first).
- The code repository exists on GitHub and you have access to it.
- You have your Supabase project URL and anon key ready (from the Supabase dashboard).
- You have your LinkedIn app credentials ready (Client ID from the LinkedIn Developer Portal).

---

## Part 1: Create Your Vercel Account

1. Open your browser and go to [https://vercel.com](https://vercel.com).
2. Click **"Sign Up"** in the top-right corner.
3. Choose **"Continue with GitHub"**. This is strongly recommended because it connects your code repository automatically.
4. GitHub will ask you to authorize Vercel. Click **"Authorize Vercel"** to grant access.
5. You will be redirected back to Vercel. Your account is now created.

**Which plan do I need?**
The free "Hobby" plan works for getting started. However, if you plan to use a custom domain (like `app.yourdomain.com`) or collaborate as a team, the Pro plan ($20/month) is recommended. You can always start on the free plan and upgrade later.

---

## Part 2: Import Your Repository

1. After signing in, you will land on the Vercel dashboard. Click the **"Add New..."** button, then select **"Project"**.
2. You will see a list of your GitHub repositories. Look for **"alyra-linkedin-hub"** (or whatever the repository is named).
3. Click **"Import"** next to the repository name.

**If you do not see the repository in the list:**

4. Click **"Adjust GitHub App Permissions"** at the bottom of the list.
5. GitHub will open a page showing which repositories Vercel can access.
6. Find the repository, check the box next to it, and click **"Save"**.
7. Go back to the Vercel import page -- the repository should now appear.

---

## Part 3: Configure Build Settings

After clicking Import, Vercel shows a configuration screen. It usually auto-detects the right settings, but you should verify each one. Here is exactly what each field should say:

| Setting | Correct Value |
|---|---|
| **Framework Preset** | Vite |
| **Root Directory** | `./` (leave as default) |
| **Build Command** | `npm run build` |
| **Output Directory** | `dist` |
| **Install Command** | `npm install` |

If any of these are different, click the field and type the correct value.

**Node.js version:** Vercel defaults to Node.js 18.x, which is correct for this project. You do not need to change it. If you want to verify or change it later, go to your project **Settings** then **General** then scroll to **Node.js Version**.

---

## Part 4: Set Environment Variables

This is the most important step. Environment variables are settings that tell your app where to find its backend services. Without them, the app will show a blank page or errors.

Still on the configuration screen (before clicking Deploy), scroll down and expand the **"Environment Variables"** section.

You need to add exactly five variables. For each one:

1. Type the variable name in the **"Key"** field (left side).
2. Paste the value in the **"Value"** field (right side).
3. Make sure all three environment checkboxes are selected: **Production**, **Preview**, and **Development**.
4. Click **"Add"**.

Here are the five variables:

### Variable 1: VITE_SUPABASE_URL

- **Key:** `VITE_SUPABASE_URL`
- **Value:** Your Supabase project URL.
- **Where to find it:** Go to your Supabase dashboard at [https://supabase.com/dashboard](https://supabase.com/dashboard). Select your project. Click **Settings** in the left sidebar, then **API**. Copy the value under **"Project URL"**. It looks like `https://abcdefghij.supabase.co`.

### Variable 2: VITE_SUPABASE_ANON_KEY

- **Key:** `VITE_SUPABASE_ANON_KEY`
- **Value:** Your Supabase anonymous key.
- **Where to find it:** Same page as above (Supabase dashboard, Settings, API). Copy the value under **"Project API keys"** labeled **"anon"** / **"public"**. It is a very long string starting with `eyJ...`.
- **Is this safe to expose?** Yes. The anon key is designed to be used in browsers. Your data is protected by Row-Level Security rules in Supabase, not by keeping this key secret.

### Variable 3: VITE_LINKEDIN_CLIENT_ID

- **Key:** `VITE_LINKEDIN_CLIENT_ID`
- **Value:** Your LinkedIn app's Client ID.
- **Where to find it:** Go to [https://www.linkedin.com/developers/apps](https://www.linkedin.com/developers/apps). Click on your app. Go to the **"Auth"** tab. Copy the **"Client ID"** value.

### Variable 4: VITE_LINKEDIN_REDIRECT_URI

- **Key:** `VITE_LINKEDIN_REDIRECT_URI`
- **Value:** `https://your-project-name.vercel.app/auth/linkedin/callback`
- **Important:** Replace `your-project-name` with your actual Vercel project name. You will not know this until after your first deploy (Vercel assigns it automatically). That is okay -- enter a placeholder for now (like `https://placeholder.vercel.app/auth/linkedin/callback`) and come back to update it in Part 6 after deployment.

### Variable 5: VITE_LINKEDIN_MAINTENANCE_MODE

- **Key:** `VITE_LINKEDIN_MAINTENANCE_MODE`
- **Value:** `false`
- **What this does:** If you ever need to temporarily turn off all LinkedIn features in the app (for example, during maintenance), change this to `true`. For normal operation, keep it as `false`.

---

## Part 5: Deploy

1. Double-check that all five environment variables are entered.
2. Click the **"Deploy"** button.
3. Vercel will now:
   - Download your code from GitHub.
   - Install all the project dependencies (this takes about 30 seconds).
   - Build the app (this takes about 30-60 seconds).
   - Deploy it to a URL.
4. You will see a build log scrolling by. This is normal. Wait for it to finish.
5. When it succeeds, you will see a **"Congratulations!"** screen with a preview of your deployed app.
6. Your URL will look something like: `https://alyra-linkedin-hub.vercel.app` or `https://alyra-linkedin-hub-abc123.vercel.app`.

**Write down this URL.** You will need it for the next steps.

---

## Part 6: Update Your Redirect URI and Allowed Origin

Now that you know your Vercel URL, you need to update three places so that LinkedIn authentication works correctly. This step connects all the pieces together.

### Step 6a: Update the Vercel environment variable

1. In the Vercel dashboard, click on your project.
2. Click **"Settings"** in the top navigation bar.
3. Click **"Environment Variables"** in the left sidebar.
4. Find `VITE_LINKEDIN_REDIRECT_URI` in the list.
5. Click the three dots on the right side of that row and choose **"Edit"**.
6. Change the value to: `https://your-actual-url.vercel.app/auth/linkedin/callback` (using your real Vercel URL from Part 5).
7. Click **"Save"**.

### Step 6b: Update Supabase edge function secrets

You need to tell your Supabase backend about your Vercel URL. If you have the Supabase CLI installed, run these two commands in your terminal (replacing the URL with your actual Vercel URL):

```
supabase secrets set ALLOWED_ORIGIN=your-actual-url.vercel.app
supabase secrets set LINKEDIN_REDIRECT_URI=https://your-actual-url.vercel.app/auth/linkedin/callback
```

Note: `ALLOWED_ORIGIN` should NOT include `https://` -- just the domain name. `LINKEDIN_REDIRECT_URI` SHOULD include `https://`.

If you do not have the Supabase CLI, you can set these in the Supabase dashboard:
1. Go to your project in the Supabase dashboard.
2. Click **"Edge Functions"** in the left sidebar.
3. Click **"Manage secrets"** (or the secrets/configuration option).
4. Add or update both `ALLOWED_ORIGIN` and `LINKEDIN_REDIRECT_URI` with the values above.

### Step 6c: Update LinkedIn Developer Portal

1. Go to [https://www.linkedin.com/developers/apps](https://www.linkedin.com/developers/apps).
2. Click on your app.
3. Click the **"Auth"** tab.
4. Under **"OAuth 2.0 settings"**, find the **"Authorized redirect URLs for your app"** section.
5. Click **"Add redirect URL"** (or the pencil/edit icon).
6. Add: `https://your-actual-url.vercel.app/auth/linkedin/callback`
7. Click **"Update"** to save.

### Step 6d: Redeploy to pick up the changes

Environment variable changes do not take effect until you redeploy.

1. In the Vercel dashboard, click on your project.
2. Click the **"Deployments"** tab.
3. Find the most recent deployment at the top of the list.
4. Click the three dots on the right side of that row.
5. Click **"Redeploy"**.
6. In the confirmation dialog, click **"Redeploy"** again.
7. Wait about 1-2 minutes for the new deployment to finish.

---

## Part 7: Verify Everything Works

Open your Vercel URL in a browser and work through this checklist:

1. **Login page loads.** You should see the Alyra login screen with a sign-in form.
2. **Create an account.** Sign up with an email and password. You should land on the dashboard after confirming your email.
3. **Dashboard loads.** You should see the main dashboard with navigation in the sidebar.
4. **Create a post.** Try creating a draft post. If it saves successfully, your database connection is working.
5. **Connect LinkedIn.** Go to Settings and try connecting your LinkedIn account. If the LinkedIn authorization page appears, your redirect URI is configured correctly.
6. **AI features.** Try the AI writing assistant on a post. If it responds, your edge functions and AI configuration are working.

If any of these fail, check the Troubleshooting section at the bottom of this guide.

---

## Part 8: Set Up a Custom Domain (Optional)

If you want to use your own domain (like `app.yourdomain.com`) instead of the default `.vercel.app` address:

### Adding the domain in Vercel

1. In the Vercel dashboard, click on your project.
2. Click **"Settings"** in the top navigation bar.
3. Click **"Domains"** in the left sidebar.
4. Type your domain (for example: `app.yourdomain.com`) and click **"Add"**.
5. Vercel will show you a DNS record that you need to add at your domain registrar.

### Adding the DNS record at your domain registrar

Your domain registrar is wherever you bought your domain (GoDaddy, Namecheap, Cloudflare, Google Domains, etc.). Log in there and find the DNS settings for your domain.

**For a subdomain** (like `app.yourdomain.com`):
- Add a **CNAME** record.
- **Name/Host:** `app` (just the subdomain part).
- **Value/Points to:** `cname.vercel-dns.com`

**For a root domain** (like `yourdomain.com` with no subdomain):
- Add an **A** record.
- **Name/Host:** `@` (or leave blank, depending on your registrar).
- **Value/Points to:** `76.76.21.21`

### Waiting for it to work

After adding the DNS record, it can take anywhere from 5 minutes to 48 hours for the change to spread across the internet (this is called "DNS propagation"). In most cases it takes about 15-30 minutes.

Once Vercel detects the DNS record, it will automatically:
- Connect your domain to your project.
- Generate a free SSL certificate (so your site works over secure HTTPS).

You will see a green checkmark next to your domain in the Vercel Domains settings when it is ready.

### Updating your redirect URIs for the custom domain

This is critical. If you use a custom domain, you must update every place that references your Vercel URL. Otherwise, LinkedIn login will break.

1. **Vercel environment variable:** Go to Settings, Environment Variables. Update `VITE_LINKEDIN_REDIRECT_URI` to `https://yourdomain.com/auth/linkedin/callback`. Save and redeploy.
2. **Supabase edge function secrets:** Update both secrets:
   - `ALLOWED_ORIGIN` to `yourdomain.com` (no `https://`).
   - `LINKEDIN_REDIRECT_URI` to `https://yourdomain.com/auth/linkedin/callback`.
3. **LinkedIn Developer Portal:** Go to your app, Auth tab, and add the new redirect URL: `https://yourdomain.com/auth/linkedin/callback`. You can keep the old `.vercel.app` URL as a backup.

---

## Part 9: Automatic Deployments

Once everything is set up, Vercel handles deployments automatically. Here is how it works:

- Every time someone pushes code to the `main` branch on GitHub, Vercel detects it within seconds.
- Vercel automatically downloads the new code, builds it, and deploys it.
- The entire process usually takes 1-2 minutes.
- Your visitors see the new version as soon as the deployment finishes.
- Vercel keeps previous deployments as backups. If something goes wrong, you can instantly roll back.

### How to roll back to a previous version

1. In the Vercel dashboard, click on your project.
2. Click the **"Deployments"** tab.
3. Find the deployment you want to go back to.
4. Click the three dots on the right side of that row.
5. Click **"Promote to Production"** (or **"Redeploy"** in older Vercel versions).
6. The previous version will be live within seconds.

---

## Part 10: What Is Already Configured for You

The repository contains a file called `vercel.json` that already has the correct settings. You do not need to edit it. Here is what it does:

- **SPA routing:** Makes sure that refreshing any page in the app works correctly. Without this, visiting a direct URL like `yoursite.com/settings` would show a "Not Found" error. The config tells Vercel to always serve the main app, which then handles routing internally.
- **Security headers:** Adds protective HTTP headers to every response:
  - Prevents the app from being embedded in other websites (clickjacking protection).
  - Prevents browsers from guessing file types incorrectly.
  - Controls how much information is shared when navigating to other sites.
  - Disables access to the camera, microphone, and location by default.
  - Forces HTTPS connections for one year after the first visit.
  - Enables the browser's built-in protection against certain types of code injection attacks.

---

## Troubleshooting

### The build fails

**Symptoms:** The deployment shows a red "Error" status. The build log shows error messages.

**What to do:**
1. In the Vercel dashboard, click on the failed deployment to open the build log.
2. Scroll to the bottom of the log to find the error message.
3. Common causes:
   - **"Module not found" errors:** A dependency might be missing. Check that `package.json` has not been modified incorrectly.
   - **TypeScript errors:** The code has a type error that was not caught before pushing. The error message will name the file and line number.
4. If you cannot resolve it, try redeploying the previous successful deployment (see "How to roll back" in Part 9).

### Blank page after deploy (nothing shows up)

**Symptoms:** The URL loads but shows a completely white/blank page.

**What to do:**
1. Open the browser's developer tools by pressing `F12` (Windows) or `Cmd + Option + I` (Mac).
2. Click the **"Console"** tab. Look for red error messages.
3. The most common cause is a missing or incorrect environment variable:
   - Verify `VITE_SUPABASE_URL` is set and starts with `https://`.
   - Verify `VITE_SUPABASE_ANON_KEY` is set and starts with `eyJ`.
4. After fixing any environment variables, remember to redeploy (Part 6, Step 6d).

### "Failed to fetch" errors appear inside the app

**Symptoms:** The app loads but shows error messages when you try to do things (like loading posts or saving changes).

**What to do:**
1. Check that your Supabase project is running. Free-tier Supabase projects pause automatically after 7 days of inactivity.
   - Go to [https://supabase.com/dashboard](https://supabase.com/dashboard) and select your project.
   - If you see a "paused" message, click **"Restore"** and wait a few minutes.
2. Verify that `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel match the values in your Supabase dashboard (Settings, API).
3. Check that the `ALLOWED_ORIGIN` secret in Supabase matches your Vercel domain (without `https://`).

### LinkedIn "Connect" button does not work

**Symptoms:** Clicking "Connect LinkedIn" does nothing, shows an error, or redirects to an error page.

**What to do:**
1. Verify `VITE_LINKEDIN_CLIENT_ID` is set correctly in Vercel.
2. Verify `VITE_LINKEDIN_REDIRECT_URI` in Vercel exactly matches the redirect URL in your LinkedIn Developer Portal (character for character, including `https://`).
3. Verify that `LINKEDIN_REDIRECT_URI` in your Supabase secrets also matches.
4. In the LinkedIn Developer Portal, make sure your app has the required products approved:
   - "Share on LinkedIn"
   - "Sign In with LinkedIn using OpenID Connect"
5. Remember: any change to environment variables requires a redeploy to take effect.

### LinkedIn "Connect" redirects but then fails

**Symptoms:** You are redirected to LinkedIn, you approve the app, but then you land back on your site with an error.

**What to do:**
1. Check that `LINKEDIN_CLIENT_SECRET` is set correctly in your Supabase edge function secrets (not in Vercel -- this is a server-side secret).
2. Check that `ALLOWED_ORIGIN` in Supabase matches your Vercel domain.
3. Open the browser developer tools (F12), go to the Network tab, and look for a failed request to your Supabase edge function. The response body may contain a more specific error message.

### Changes are not showing up after pushing to GitHub

**Symptoms:** You pushed new code but the live site looks the same.

**What to do:**
1. In the Vercel dashboard, click the **"Deployments"** tab.
2. Check if there is a new deployment at the top of the list.
   - If there is no new deployment, Vercel may not have detected the push. Try clicking **"Redeploy"** on the latest deployment.
   - If there is a new deployment but it shows "Error," click on it to see the build log and find the error.
3. Try a hard refresh in your browser: `Ctrl + Shift + R` (Windows) or `Cmd + Shift + R` (Mac). Browsers sometimes cache the old version.

### "Supabase project is paused" errors

**Symptoms:** The app shows errors about not being able to connect to the database.

**What to do:**
1. Free-tier Supabase projects pause after 7 days of inactivity.
2. Go to [https://supabase.com/dashboard](https://supabase.com/dashboard), select your project, and click **"Restore"**.
3. It takes a few minutes for the project to restart.
4. To prevent this from happening in the future, consider upgrading your Supabase project to the Pro plan ($25/month). On the Pro plan, projects never pause automatically.

---

## Quick Reference Card

Here is a summary of everywhere your Vercel URL needs to be configured:

| Location | Setting | Example Value |
|---|---|---|
| Vercel env vars | `VITE_LINKEDIN_REDIRECT_URI` | `https://yoursite.vercel.app/auth/linkedin/callback` |
| Supabase secrets | `ALLOWED_ORIGIN` | `yoursite.vercel.app` (no https://) |
| Supabase secrets | `LINKEDIN_REDIRECT_URI` | `https://yoursite.vercel.app/auth/linkedin/callback` |
| LinkedIn Dev Portal | Authorized redirect URL | `https://yoursite.vercel.app/auth/linkedin/callback` |

If you switch to a custom domain, replace `yoursite.vercel.app` with your custom domain in all four places.
