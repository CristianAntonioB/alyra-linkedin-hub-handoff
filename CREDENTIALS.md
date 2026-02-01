# Alyra LinkedIn Hub - Credentials Reference

## Supabase Project

**Project Name**: Alyra LinkedIn Hub
**Organization**: alyra-linkedin-hub
**Region**: Americas

### API Credentials

| Credential | Value | Usage |
|------------|-------|-------|
| **Project URL** | `https://tarotayqkznyonvqcegh.supabase.co` | Used in `.env` as `VITE_SUPABASE_URL` |
| **Publishable API Key** | `sb_publishable_dwepsj_IPXknu1-qxtmyfQ_1V2Uempd` | Used in `.env` as `VITE_SUPABASE_ANON_KEY` |

### Where to Find These

1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Select project: **Alyra LinkedIn Hub**
3. Navigate to: **Settings** → **API**
4. Find:
   - **Project URL** in the Configuration section
   - **anon public** key in the Project API keys section

### Local Development

For local development, these credentials are stored in `.env` (not committed to Git).

### Production Deployment (Lovable)

Add these same credentials as environment variables in Lovable:
- `VITE_SUPABASE_URL` → Project URL
- `VITE_SUPABASE_ANON_KEY` → Publishable API Key

### Security Notes

- The **publishable/anon key** is safe to use in frontend code (designed to be public)
- The **project URL** is also public
- Row Level Security (RLS) policies in Supabase protect your data
- Never commit the `.env` file to Git (already in `.gitignore`)
- For sensitive operations, use Supabase's service role key (not stored in frontend)

---

**Last Updated**: 2026-02-01
**Updated By**: Initial Setup
