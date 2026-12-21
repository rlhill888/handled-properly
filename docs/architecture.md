# Architecture

How the Handled Properly app is built and how a request flows through it. For *what* the domain concepts mean, read [`CONTEXT.md`](../CONTEXT.md); for the table-level schema, [`domain-model.md`](./domain-model.md); for *why* things are the way they are, [`adr/`](./adr/).

## The big picture

One Next.js app (`handled-properly-dashboard/`) serves two things:

1. **The public marketing site**: `/`, `/about`, `/about-and-connect`, `/events`, `/events/[slug]`, `/contact`, plus the public intake page `/get-started` and public form fill links `/forms/fill/[formId]`.
2. **The portal** (`/portal/*`): one sign-in, four role-specific sections: Admin, Event Staff, Client, and Vendor.

```
              Browser
                 │
                 ▼
   ┌──────────────────────────────┐
   │ Next.js 16 (App Router)      │   src/proxy.ts: refreshes the Supabase session
   │  Server Components           │   and bounces signed-out users off /portal/*
   │  Server Actions (actions.ts) │
   └──────┬────────────┬──────────┘
          │            │
          ▼            ▼
   ┌────────────┐  ┌──────────────────────────┐
   │ Supabase   │  │ External services         │
   │  Postgres  │  │  AWS SES (all outbound    │
   │  + RLS     │  │   email)                  │
   │  Auth      │  │  Anthropic Claude API     │
   │  Storage   │  │   (AI features)           │
   │  Realtime  │  └──────────────────────────┘
   └────────────┘
```

Supabase is the system of record (database, auth, file storage, realtime). AWS is used only for SES email. See [`0001-supabase-plus-aws-split-stack`](./adr/0001-supabase-plus-aws-split-stack.md).

There are **no API route handlers** (`route.ts`). All reads happen in Server Components and all writes go through Server Actions, usually in a co-located `actions.ts` next to the page that uses them. Shared actions and loaders live in `src/lib/actions/` and `src/lib/data/`.

## Stack

| Concern | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | CSS Modules (`*.module.css`) plus `globals.css`; Geist font via `next/font` |
| Database / Auth / Storage / Realtime | Supabase (`@supabase/ssr`, `@supabase/supabase-js`) |
| Email | AWS SES v2 (`@aws-sdk/client-sesv2`), `src/lib/ses.ts` |
| AI | Anthropic SDK (`@anthropic-ai/sdk`) |
| Validation | Zod |
| HTML sanitization | `sanitize-html` (Content Block rich text) |

> **Next.js version note:** this is Next 16, so some APIs differ from older versions. Middleware lives in `src/proxy.ts` (exporting `proxy`), not `middleware.ts`. See `handled-properly-dashboard/AGENTS.md`.

## Directory layout

```
handled-properly-dashboard/
├── src/
│   ├── proxy.ts                  # session refresh + signed-in gate for /portal
│   ├── app/                      # routes (App Router)
│   │   ├── page.tsx, about/, about-and-connect/, events/, contact/   # public site
│   │   ├── get-started/          # public Client Application intake
│   │   ├── forms/fill/[formId]/  # public, no-login Form fill + submit
│   │   ├── auth/confirm/         # lands invite links and sets the session
│   │   └── portal/
│   │       ├── signin/, set-password/
│   │       ├── page.tsx          # role router / admin + client home
│   │       ├── admin/            # Admin section
│   │       ├── staff/            # Event Staff section
│   │       ├── client/           # Client section
│   │       └── vendor/           # Vendor section
│   ├── components/               # public-site sections + shared UI
│   │   └── portal/               # portal UI (modals, chat, comments, editors…)
│   ├── lib/
│   │   ├── supabase/             # server / browser / admin clients, generated types
│   │   ├── auth/get-current-actor.ts
│   │   ├── data/                 # shared read helpers
│   │   ├── actions/              # shared Server Actions
│   │   ├── blocks.ts, blocks-sanitize.ts   # Content Block model + sanitizer
│   │   ├── ai-*.ts               # Claude API integrations
│   │   ├── ses.ts                # sendEmail()
│   │   ├── portal-nav.ts         # sidebar links per role
│   │   └── feature-flags.ts
│   ├── hooks/, styles/
├── supabase/
│   ├── config.toml               # local stack config (custom ports, see below)
│   ├── migrations/               # schema, RLS policies, RPCs, storage buckets
│   └── seed.sql                  # local sample data
└── scripts/                      # one-off admin seeding / contact import
```

## Supabase clients: which one, when

There are three clients in `src/lib/supabase/`. Picking the right one is the main security decision in this codebase.

| Client | File | Key | Use for |
| --- | --- | --- | --- |
| Server (per-request) | `server.ts` | publishable key + the user's session cookie | Almost everything in Server Components and Server Actions. **Subject to RLS.** |
| Browser | `client.ts` | publishable key + session | Client Components that need live data: the Realtime chat subscription and sign-in. Subject to RLS. |
| Admin (service role) | `admin.ts` | `SUPABASE_SECRET_KEY` (`sb_secret_...`) | Server-only operations that must bypass RLS: public pages reading site content, anonymous Form submissions and Client Applications, Auth Admin API calls for invites, and public-bucket uploads. **Never import from a Client Component.** |

Generated types live in `src/lib/supabase/database.types.ts`. Regenerate them after adding a migration.

## Authentication and roles

**Sign-in** is email + password (`/portal/signin`, `signInWithPassword`). There is no self sign-up. Every portal account is created by the admin.

**Who is who.** A Supabase Auth user is exactly one of four actors, decided by which role table has a row with their `auth_user_id`: `admins`, `event_staff`, `clients`, or `vendors`. `getCurrentActor()` (`src/lib/auth/get-current-actor.ts`) checks them in that order and returns a typed `CurrentActor`.

**Gating happens in two layers:**

1. `src/proxy.ts` → `lib/supabase/proxy.ts` refreshes the session cookie on every request (via `getClaims()`), and redirects to `/portal/signin` if a `/portal/*` path (other than sign-in) is hit without a user. It does *not* check roles.
2. Each section's `layout.tsx` (`portal/admin`, `portal/staff`, `portal/client`, `portal/vendor`) calls `getCurrentActor()` and redirects anyone with the wrong role to `/portal`. `/portal` itself sends Staff and Vendors to their events list and renders a home screen for Admin and Client.

On top of that, **Postgres RLS is the main enforcement layer.** Every table has policies (~100 across the migrations) built on SQL helper functions such as `is_admin()`, `current_event_staff_id()`, `current_client_id()`, `current_vendor_id()`, `is_on_roster(event)`, `is_client_for_event(event)`, `is_vendor_for_event(event)`, and `shares_roster_with(...)`. Server Actions also re-check `getCurrentActor()` before mutating. Some rules are enforced only in the UI, not in RLS or actions. Examples: a Vendor's RLS policy on `vendor_event_details` returns the whole row, including `admin_notes`; the Completed-Event lock is server-checked only for Assignment and Roster add/remove actions; and admin-chosen assignees and Conversation participants aren't checked against the Roster server-side.

**Invite flow** (same for Event Staff, Clients, and Vendors):

1. Admin creates the role row. The action calls `auth.admin.generateLink({ type: "invite" })` with the service-role client. This creates the `auth.users` row and returns a verify link **without** Supabase sending any email.
2. The app emails that link itself via SES, so all outbound mail goes through one provider.
3. The link lands on `/auth/confirm`, which establishes the session, then `/portal/set-password`.
4. Setting the password calls the `activate_own_{staff,client,vendor}_account` RPCs, which flip the caller's `invite_status` from `invited` to `active`.

`NEXT_PUBLIC_SITE_URL` builds those links and must be in Supabase's redirect allow-list.

## Database conventions

- **Migrations are the source of truth** (`supabase/migrations/`, timestamp-ordered). Many early tables were later altered or dropped (event series, roster categories, assignment tags/priority, an earlier `vendors` table), so read migrations in order, or read `database.types.ts` for the current shape.
- **Business rules that must hold under concurrency live in Postgres**, not app code:
  - `set_assignment_status` / `set_event_task_status` RPCs move Status and refuse transitions blocked by an unmet Assignment Dependency or Request Dependency.
  - `pickup_assignment` RPC lets a Roster member self-assign when the Pickup Setting allows it.
  - `create_conversation` RPC creates a Conversation plus its participants atomically.
  - `prevent_nested_subtasks` trigger caps Subtask nesting at one level.
  - `cascade_assignee_to_subtasks` trigger copies an Assignment's assignees onto its Subtasks.
- Function `EXECUTE` is revoked from `public`/`anon` by default; grants are explicit.
- Polymorphic authors (admin *or* staff/client) are stored as a **nullable pair of FKs** with exactly one set, e.g. `messages.sender_admin_id` / `sender_event_staff_id`.

## File storage

Supabase Storage buckets, all created in migrations:

| Bucket | Public? | Holds |
| --- | --- | --- |
| `form-submissions` | private | Files uploaded through public Form fills |
| `request-attachments` | private | Client uploads answering a File Request |
| `documentation-files` | private | Admin-uploaded Documentation for Clients |
| `event-header-images` | private | Per-Event header images |
| `vendor-location-photos` | private | Setup-location photos on Vendor Event Details |
| `email-assets` | public | Images referenced from mass-email HTML (must be publicly fetchable by mail clients) |
| `site-images` | public | Marketing-site images (blog covers, block images, logos, About pages) |

Private buckets are read through RLS-scoped storage policies or signed URLs. `src/lib/storage-filename.ts` normalizes upload names.

## Feature walk-through

### Admin portal (`/portal/admin`)
Sidebar: Events, Clients, Staff, Contacts, Communication, Website (`src/lib/portal-nav.ts`).

- **Events** (`event-tracker/`): create Events, and per Event manage the Roster, Assignments board (Subtasks, dependencies, comments, pickup), Event Tasks + Updates, Requests, Documentation, the Event Vendor List and Vendor Event Details, header image, the conversation setting, and Mark Completed. `event-tracker/history` lists Completed Events.
- **Clients**: Client list and invite, plus incoming **Client Applications** from `/get-started`. Opening an Application generates (once, then caches in `ai_summary`) an AI summary. An Application can be converted to a Client or declined.
- **Staff**: invite Event Staff and keep free-text notes per staff member.
- **Contacts**: the full Contact list with search, Categories, and per-contact `metadata` ("Additional details", populated by the CSV importer).
- **Communication**: history of Email Sends. Compose lives at `email-manager/` and Forms at `form/`.
- **Website**: edit Blog Posts (Content Blocks), Trusted Partners, the `/about` page fields and Values, and the `/about-and-connect` page (About Content, Social Links, Featured Items).

### Event Staff portal (`/portal/staff`)
Lists Events the staff member is rostered on. Per Event: the Assignment board (move Status, pick up, comment), the read-only Event Task view with associated Assignments, every Vendor Need on the Event, and the admin's notes on each Vendor (staff-visible, vendor-hidden).

### Client portal (`/portal/client`)
Active Events, and per Event: Event Tasks and their Updates (read-only), Requests (upload a file / submit text / check off, plus comments), Documentation downloads, the Event's Vendors, and its staff roster. `/portal/client/requests` aggregates outstanding Requests across Events, and the sidebar shows a badge count.

### Vendor portal (`/portal/vendor`)
Events the Vendor is on. Per Event: the Vendor Event Detail (arrival/setup/parking/location photo, not the admin notes) and their own Vendor Needs list, which they can add to until the Vendor Needs Deadline.

### Conversations / chat: currently disabled
Fully built (`ChatView` subscribes to Supabase Realtime `postgres_changes` on `messages`), but hidden behind `CHAT_ENABLED = false` in `src/lib/feature-flags.ts`. Flipping it restores the nav link, per-Event entry points, and route access.

### Mass email
`email-manager/ComposeForm.tsx`:
1. The admin writes the body in the editor, or uploads an HTML export folder designed elsewhere (e.g. Canva). Its images are uploaded to the public `email-assets` bucket and the HTML is rewritten to point at them.
2. Recipients are filters combined with **AND**: Categories, and optionally one Event's staff Roster or Attendees. They are resolved server-side at send time and snapshotted into `email_recipients`.
3. Attached Forms get fill links. If the HTML already has buttons, an AI step (`ai-email-button-mapping.ts`) *suggests* which button should link to which Form. The admin confirms before anything is rewritten.
4. `sendMassEmail` stores the `email_sends` row, then loops `sendEmail()` per recipient. SES has no multi-recipient distinct-content call without saved templates.

Keeping this mail out of spam folders depends on domain authentication, unsubscribe, and sending reputation. The setup status and to-dos are in [`email-deliverability.md`](./email-deliverability.md).

### Forms
Admin builds a Form in `FormBuilder` (fields + theme). The admin can also generate a design from a prompt with AI (`ai-form-design.ts`, which can use Claude's web search tool to find a banner image), Server Actions accept bodies up to 4 MB (`next.config.ts`). Anyone with the link fills it at `/forms/fill/[formId]`. The submission is written with the service-role client, matched to or creating a Contact by email, with files going to `form-submissions`. Results are at `/portal/admin/form/results/[formId]`. A staff results page (`/portal/staff/form-results/[formId]`) also exists but nothing links to it since Form scoping was retired (ADR 0014).

### Public site
Each public page is `force-dynamic` and reads admin-managed content through `src/lib/data/site-content.ts` using the service-role client (these rows are public by nature, and anon has no session). Blog Post bodies are Content Blocks rendered by `BlockRenderer`. Block HTML is sanitized on save (`blocks-sanitize.ts`, see ADR 0019). `/about` and `/about-and-connect` are hand-coded pages fed by singleton rows, not blocks (ADRs 0031–0035).

## AI features

All use the Anthropic SDK with model `claude-opus-5` and `ANTHROPIC_API_KEY`. Each one produces a suggestion that the admin reviews; nothing AI-generated is sent or published unreviewed.

| Feature | File | What it does |
| --- | --- | --- |
| Application summary | `lib/ai-application-summary.ts` | Summarizes a Client Application; cached in `client_applications.ai_summary` |
| Email button mapping | `lib/ai-email-button-mapping.ts` | Suggests which existing `<a>` button in uploaded email HTML should link to each attached Form. Only the extracted button list is sent, not the full HTML |
| Form design | `lib/ai-form-design.ts` | Generates Form fields + theme from a prompt; optional banner image via web search |

## Local development

```bash
cd handled-properly-dashboard
npm install
npx supabase start                # local stack; ports are customized in supabase/config.toml (API on 54331)
cp .env.local.example .env.local  # fill the publishable + secret keys from `npx supabase status`
node scripts/seed-local-admin.mjs <email> <password>   # create an admin login (local only)
npm run dev                       # http://127.0.0.1:3000
```

- Local Auth's `site_url` is `http://127.0.0.1:3000`, so open the app on `127.0.0.1` rather than `localhost`, or auth email links won't match.
- Email sends need AWS credentials (the `.env` uses the `devenv` AWS profile) and a verified `SES_FROM_EMAIL`.
- `scripts/seed-hosted-admin.mjs` does the same as the local seeder against the hosted project. `scripts/import_contacts.py` is a one-off importer for a mailing-list CSV into `contacts` / `categories` / `metadata`.
- `supabase/seed.sql` is applied by `supabase db reset`. **Known issue:** it still inserts into `event_series` and `events.series_id`, which migration `20260901170000_drop_event_series.sql` removed, so a reset fails until the seed is updated.
- **Known schema drift:** `contacts.metadata` and `contacts.name_starts_with_letter` are in the hosted DB and generated types but not in any migration. The Contacts page queries them, so it breaks on a stack built only from migrations.

There is no automated test suite. `npm run lint` runs ESLint.
