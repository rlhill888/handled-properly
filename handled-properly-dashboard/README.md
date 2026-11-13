# handled-properly-dashboard

The Next.js app behind Handled Properly: the public marketing site plus the role-based portal (Admin, Event Staff, Client, Vendor). Architecture overview: [`../docs/architecture.md`](../docs/architecture.md).

## Requirements

- Node.js + npm
- Docker (for the local Supabase stack via the `supabase` CLI, installed as a dev dependency)
- For sending email: AWS credentials with SES access and a verified sender address
- For AI features: an Anthropic API key

## Getting started

```bash
npm install
npx supabase start                # local Postgres/Auth/Storage; API on http://127.0.0.1:54331
cp .env.local.example .env.local  # fill keys from `npx supabase status`
node scripts/seed-local-admin.mjs <email> <password>
npm run dev
```

Open <http://127.0.0.1:3000> (use `127.0.0.1`, not `localhost`: local Supabase Auth's `site_url` is set to it), then sign in at `/portal/signin`.

> `supabase/seed.sql` is currently out of date: it inserts into the dropped `event_series` table, so `npx supabase db reset` fails until it's fixed. See the known issues in [`docs/architecture.md`](../docs/architecture.md#local-development).

## Environment variables

See [`.env.local.example`](./.env.local.example) for the full annotated list:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | App's public URL; used in invite links (must be in Supabase's redirect allow-list) |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase project |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only; bypasses RLS for invites, public forms, and site content |
| `AWS_REGION`, `AWS_PROFILE`, `SES_FROM_EMAIL` | AWS SES for all outbound email |
| `ANTHROPIC_API_KEY` | AI features (application summaries, form design, email button mapping) |

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build / serve |
| `npm run lint` | ESLint |
| `node scripts/seed-local-admin.mjs <email> <password>` | Create an admin login on the local stack (refuses non-local URLs) |
| `node scripts/seed-hosted-admin.mjs <email> <password>` | Same, against the hosted project (refuses local URLs) |
| `python3 scripts/import_contacts.py --csv <file>` | One-off import of a mailing-list CSV into Contacts/Categories |

## Database

Schema, RLS policies, RPCs, and storage buckets are all in `supabase/migrations/`. After adding a migration, regenerate `src/lib/supabase/database.types.ts`.

This is Next.js 16. Middleware lives in `src/proxy.ts`, and some APIs differ from older versions; see [`AGENTS.md`](./AGENTS.md).
