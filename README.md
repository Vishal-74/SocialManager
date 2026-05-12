# Social Manager

Minimal-first social media automation platform (Buffer-style + AI scheduling), built step-by-step.

## Step 1 (current): Project setup

Includes:
- Next.js 14 (App Router) + TypeScript
- Tailwind CSS + a small shadcn/ui-style component set
- Prisma schema for core models
- Supabase client helpers (browser + server)

## Local setup

1. Create `.env` from `.env.example`
2. Install deps: `npm i`
3. Generate Prisma client: `npm run prisma:generate`
4. Start dev server: `npm run dev`

