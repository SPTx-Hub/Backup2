# Day 1 Backend (Supabase Postgres) — Setup Guide

Created: 2025-10-05T15:41:52.837201Z

## 1) Create a Supabase project
- Go to https://supabase.com/ → New Project
- Copy your Postgres connection string (Project Settings → Database → Connection String)

## 2) Configure environment (.env)
Copy `.env.example` to `.env` and fill:
```
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DB?pgbouncer=true&connection_limit=1"
NEXTAUTH_SECRET="change-me-in-prod"
```

## 3) Install deps (from repo root or apps/web)
```bash
pnpm -F web add @prisma/client bcrypt zod next-auth jsonwebtoken
pnpm -F web add -D prisma tsx
```

## 4) Prisma migrate + seed
```bash
# From apps/web
npx prisma migrate deploy
pnpm run db:seed
```

Admin user (seeded):
- email: admin@example.com
- password: Admin1234!

## 5) Dev server
```bash
pnpm -F web dev
```

## APIs added
- POST /api/auth/register
- GET/POST /api/admin/institutions
- POST /api/admin/institutions/[id]/approve
- GET/POST /api/admin/whitelist

## Helpers
- rateLimit, audit, requireAdmin

## Suggested SQL Indexes
```sql
CREATE INDEX IF NOT EXISTS idx_whitelist_wallet ON "Whitelist" ("wallet");
CREATE INDEX IF NOT EXISTS idx_inst_status ON "Institution" ("status");
CREATE INDEX IF NOT EXISTS idx_user_email ON "User" ("email");
```
