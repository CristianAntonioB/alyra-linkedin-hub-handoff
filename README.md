# Alyra LinkedIn Marketing Hub

## What is this?

The Alyra LinkedIn Marketing Hub is a web application that helps teams plan, write, approve, schedule, and publish LinkedIn content -- all from one place. It includes AI-powered writing assistance, analytics tracking, and a complete team workflow so everyone knows what to work on and when.

Built for Alyra Ventures by Cristian Batista.

---

## What can it do?

Here is a full list of features available in the app:

- **Dashboard** -- At-a-glance stats, upcoming posts, and alerts so you always know the state of your content pipeline.
- **Content calendar** -- Month, week, and day views plus a drag-and-drop Kanban board for visual planning.
- **Post creation with AI writing assistant** -- Write posts with help from AI that can suggest hooks, calls-to-action, and repurpose existing content.
- **LinkedIn publishing** -- Schedule posts for a specific date and time, or publish immediately with one click.
- **Analytics dashboard** -- Syncs engagement data (reactions, comments, reposts, clicks) directly from LinkedIn so you can see what is working.
- **Approval workflow** -- Every post moves through a clear pipeline from idea to published (more on this below).
- **Knowledge base** -- Store reference materials like PDFs, docs, and text notes that the AI assistant can draw from when writing.
- **Swipe file** -- Save inspiration from other LinkedIn posts you admire.
- **Lead pipeline** -- Track inbound leads that come in through your LinkedIn activity.
- **Team management** -- Custom roles and permissions so each team member sees what they need.
- **Onboarding flow** -- New team members get a guided setup experience the first time they log in.
- **AI content quality scoring** -- Get a quality score on your drafts before they go out.
- **Web research integration** -- Uses Tavily to search the web and source fresh content ideas and data points.
- **Configurable strategy settings** -- Define your content pillars, categories, and overall strategy so the AI stays on-brand.

---

## How the post workflow works

Every post follows a simple pipeline from idea to published. Here are the stages:

| Stage | What it means |
|-------|---------------|
| **Planned** | The idea has been captured. Someone has written down the topic or concept. |
| **Drafting** | Someone is actively writing the post. |
| **Review** | The draft is done and ready for a founder or admin to look it over. |
| **Approved** | The post has been reviewed and given the green light. |
| **Scheduled** | The post is locked in and will auto-publish at the chosen date and time. |
| **Posted** | The post is live on LinkedIn. |

Posts move forward through these stages one at a time. If a reviewer wants changes, they can send the post back to Drafting with notes.

---

## Team roles

| Role | What they can do |
|------|------------------|
| **Founder** | Approves content, views analytics, manages strategy settings. Cannot create posts directly. |
| **Content Lead** | Creates and edits posts, moves them to Review. Cannot approve posts. |
| **Admin** | Full access to everything -- posts, analytics, settings, team management. |

Custom roles can also be created with specific permissions tailored to your team's needs.

---

## Growth Loop Stages

The app is built around a 10-stage content strategy called the Growth Loop. Each stage serves a different purpose in building your audience and generating leads:

1. **Storytelling** -- Personal and company stories that build trust and connection.
2. **Tactical/Educational** -- How-to content and practical advice that shows expertise.
3. **Lead Magnets** -- Posts that offer something valuable (guides, templates) in exchange for engagement.
4. **Social Proof** -- Testimonials, case studies, and results that build credibility.
5. **Community Building** -- Content that sparks conversation and brings people together.
6. **Direct Outreach** -- Posts designed to start one-on-one conversations with prospects.
7. **Webinar/Event Promotion** -- Driving sign-ups and attendance for live events.
8. **Offer/Launch** -- Announcing products, services, or new offerings.
9. **Retargeting Top Performers** -- Taking your best-performing content and repurposing it for another round.
10. **AI Industry News** -- Timely commentary on trends and news in your space.

When creating a post, you assign it to one of these stages so your content stays balanced across the full strategy.

---

## Tech stack

A quick overview of the technologies used, in plain terms:

| Layer | Technology | What it does |
|-------|-----------|--------------|
| Frontend | React + TypeScript + Tailwind CSS | The user interface you see in the browser. Hosted on Vercel. |
| Backend | Supabase (PostgreSQL + Edge Functions + Auth) | The database, server-side logic, and login system. |
| AI | Anthropic Claude API | Powers the writing assistant and content scoring. Configurable in app settings. |
| LinkedIn | OAuth 2.0 integration | Connects to LinkedIn for publishing posts and pulling analytics. |
| Icons | Lucide React | The icon set used throughout the interface. |
| Charts | Recharts | The charts and graphs on the analytics dashboard. |

---

## Project structure

Here is a map of the important folders so you know where things live:

```
src/
├── components/     # UI building blocks (posts, dashboard, calendar, etc.)
├── pages/          # Each page of the app (Dashboard, Calendar, Analytics, etc.)
├── hooks/          # Reusable logic (data fetching, permissions, etc.)
├── contexts/       # Shared app state (auth, settings, branding)
├── services/       # Business logic (AI, LinkedIn, analytics, search)
└── lib/            # Utilities, types, and the Supabase connection

supabase/
├── migrations/     # Database setup files (run in order)
├── functions/      # Server-side code (LinkedIn, AI, scheduling)
└── config.toml     # Supabase project settings

docs/
├── SUPABASE_SETUP.md   # Step-by-step backend setup guide
└── VERCEL_SETUP.md     # Step-by-step frontend setup guide
```

---

## Getting started

Deployment is split into two guides that walk you through everything step by step:

1. **Start with the backend.** Open `docs/SUPABASE_SETUP.md` and follow the instructions to set up your database, authentication, and server-side functions on Supabase.

2. **Then deploy the frontend.** Open `docs/VERCEL_SETUP.md` and follow the instructions to deploy the web application on Vercel and connect it to your Supabase backend.

Both guides are detailed, step-by-step walkthroughs written for non-technical users. Follow them in order and you will have a fully working deployment.

---

## Environment variables

The app needs a set of configuration values (called environment variables) to connect all the pieces together. Here is a quick reference of what each one does and where it gets set. See `.env.example` for the full list.

| Variable | Where to set it | What it does |
|----------|----------------|--------------|
| `VITE_SUPABASE_URL` | Vercel | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Vercel | Public database access key |
| `VITE_LINKEDIN_CLIENT_ID` | Vercel | LinkedIn app client ID |
| `VITE_LINKEDIN_REDIRECT_URI` | Vercel | LinkedIn OAuth callback URL |
| `LINKEDIN_CLIENT_ID` | Supabase Secrets | Server-side LinkedIn OAuth |
| `LINKEDIN_CLIENT_SECRET` | Supabase Secrets | Server-side LinkedIn OAuth |
| `LINKEDIN_REDIRECT_URI` | Supabase Secrets | Server-side callback URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Secrets | Full database access for edge functions |
| `ALLOWED_ORIGIN` | Supabase Secrets | Your Vercel deployment URL (for security) |
| `TAVILY_API_KEY` | Supabase Secrets | Web research feature (optional) |
| `SCHEDULED_PUBLISHER_SIGNATURE` | Supabase Secrets | Cron job authentication |

The setup guides explain exactly where to find each value and how to enter it.

---

## License

```
This software is licensed under the PolyForm Noncommercial License 1.0.0.
Copyright (c) 2026 Cristian Batista. All rights reserved.
Commercial use of this software is strictly prohibited.
See the LICENSE file for full terms.
```
