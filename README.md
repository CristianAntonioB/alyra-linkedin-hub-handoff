# Alyra LinkedIn Content Hub

A visual content management system for LinkedIn posts, built for Alyra Ventures.

## Features

- **Dashboard**: At-a-glance view of posts, approvals, and at-risk content
- **Content Calendar**: Full table view of all posts with filtering
- **Next 7 Days**: Focused view of upcoming posts grouped by day
- **Post Management**: Create, edit, and manage posts through the workflow
- **Approval Workflow**: Founders can approve or request changes on posts
- **Growth Loop Framework**: 10-stage content strategy reference
- **Role-Based Access**: Founders and Content Leads have different permissions

## Tech Stack

- **Frontend**: React 18 + TypeScript + Tailwind CSS
- **Backend**: Supabase (PostgreSQL, Auth, RLS)
- **Auth**: Supabase Auth UI
- **Icons**: Lucide React
- **Dates**: date-fns

## Getting Started

### 1. Set up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Apply timestamped migrations from `supabase/migrations/` in order (this is the canonical setup path)
3. Legacy `supabase/phase*.sql` files are reference/manual-recovery scripts only (see `supabase/README.md`)
4. (Optional) Run `supabase/seed.sql` to add sample data
5. Verification step: run `supabase db reset` in local dev and confirm all migrations apply cleanly

### 2. Configure Environment

1. Copy `.env.example` to `.env`
2. Fill in your Supabase credentials:
   - `VITE_SUPABASE_URL`: Your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY`: Your Supabase anon/public key
3. (Optional) Add LinkedIn client values for browser redirect setup:
   - `VITE_LINKEDIN_CLIENT_ID`
   - `VITE_LINKEDIN_REDIRECT_URI`

### 2b. Configure Edge Function Secrets (LinkedIn)

If using LinkedIn integration, set these secrets in Supabase Edge Functions:
- `LINKEDIN_CLIENT_ID`
- `LINKEDIN_CLIENT_SECRET`
- `LINKEDIN_REDIRECT_URI`
- `SCHEDULED_PUBLISHER_SIGNATURE`

Deploy edge functions:
- `supabase/functions/linkedin-auth`
- `supabase/functions/linkedin-actions`

### 3. Install Dependencies

```bash
npm install
```

### 4. (Recommended) Install Deno for Edge Function Typechecks

```bash
curl -fsSL https://deno.land/install.sh | sh
```

Then verify edge function checks locally:

```bash
npm run typecheck
```

### 5. Run Development Server

```bash
npm run dev
```

### 6. Create Users

1. Sign up users via the login page
2. In Supabase, update the `profiles` table to set roles:
   - `founder` - Can approve posts
   - `content_lead` - Can create/edit posts
   - `admin` - Full access

## Workflow

### Post Status Pipeline

```
Planned → Drafting → Review → Approved → Scheduled → Posted
```

### Role Permissions

| Action | Founder | Content Lead | Admin |
|--------|---------|--------------|-------|
| View Posts | ✅ | ✅ | ✅ |
| Create Posts | ❌ | ✅ | ✅ |
| Edit Posts | ❌ | ✅ | ✅ |
| Move to Review | ❌ | ✅ | ✅ |
| Approve Posts | ✅ | ❌ | ✅ |
| Request Changes | ✅ | ❌ | ✅ |

## Growth Loop Stages

1. Storytelling content
2. Tactical/educational content
3. Lead magnet posts
4. Social proof
5. Community building
6. Direct outreach
7. Webinar/event promotion
8. Offer/launch posts
9. Retargeting top performers
10. AI Industry News

## Deployment

### Lovable.dev

This project is structured for easy import into Lovable.dev:

1. Connect your GitHub repo to Lovable
2. Add your Supabase environment variables
3. Deploy

### Vercel/Netlify

1. Push to GitHub
2. Connect repo to Vercel or Netlify
3. Add environment variables
4. Deploy

## Project Structure

```
src/
├── components/
│   ├── layout/       # Sidebar, Header, PageContainer
│   ├── posts/        # Post-related components
│   ├── dashboard/    # Dashboard widgets
│   └── common/       # Shared components
├── pages/            # Route pages
├── hooks/            # Custom React hooks
├── contexts/         # React Context providers
└── lib/              # Utilities, types, Supabase client
```

## License

Private - Alyra Ventures
