# PERSONAL HUB

A responsive personal life-management dashboard built with Next.js, TypeScript and a Supabase-ready data model.

## Current starter scope
- Dark Premium visual system and responsive left sidebar.
- Dashboard overview and module navigation.
- Calendar month navigation.
- Quick-capture note interaction (currently session-only demo state).
- Placeholder pages for Food Map, Idea Vault, Health, Knowledge Base, Finance, Calendar & Tasks, and Settings.
- Initial Supabase schema with per-user Row Level Security policies.

## Requirements
- Node.js 20.9+
- npm

## Run locally
```bash
npm install
npm run dev
```
Open http://localhost:3000.

## Connect Supabase
1. Create a project at https://supabase.com.
2. Open SQL Editor and run `supabase-schema.sql`.
3. Copy `.env.example` to `.env.local`.
4. Fill `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from Supabase Project Settings → API.
5. Authentication and database integration still need to be implemented before storing real personal data.

## Deploy to Vercel
1. Push this project to a private GitHub repository.
2. Import the repository at https://vercel.com/new.
3. Add the Supabase environment variables in Vercel Project Settings → Environment Variables.
4. Deploy.

## Important
The current dashboard is a frontend starter. The quick-capture demo uses in-memory React state and is not persistent. Do not enter sensitive or important financial/health data until authentication, database operations, backups and access rules have been tested.
