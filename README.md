# PastCraft

**One Community. One World. Countless Connections.**

PastCraft is an immersive, space-themed international community website built with **Next.js App Router**, **React**, **TypeScript**, **Tailwind CSS**, **React Globe.gl**, **Three.js**, **Motion for React**, **Supabase / PostgreSQL**, **Discord Integrations**, and **YouTube Data API v3**.

> **Important for AI Coding Agents:** Before modifying any files in this repository, you **must** read [`AGENTS.md`](./AGENTS.md). Never work on, push to, or merge into `main`. All changes must be committed on an independent task branch and submitted via pull request for review by `@jasonhukom`.

---

## 1. Project Overview

Visitors enter through a cinematic 3D Earth surrounded by cyan atmospheric lighting and glowing geographical community markers over a persistent Three.js starfield. As visitors scroll, the Earth smoothly transforms and fades out based on scroll progress while the starfield remains continuously visible across every section down through the footer. Scrolling upward smoothly restores the Earth.

Behind the visual journey, PastCraft serves as a central international hub connecting community identity, voluntary city/country locations, chronological milestones, curated YouTube videos, Discord server presence, and a protected administrative dashboard.

---

## 2. Main Features

- **Three-Layer Persistent Background Architecture**
  - Deep-space gradient backdrop (`#02050e`).
  - Persistent voxel-style space scene (`StarfieldBackground`: square stars, block nebula, cube asteroids) with configurable density, mobile particle scaling, tab-visibility pause, `prefers-reduced-motion` support, and CSS fallback when WebGL is unavailable.
  - Transparent scroll-linked `react-globe.gl` Earth (`HeroGlobeBackdrop`) driven by `motion/react` scroll progress.
- **Interactive "Our World" Explorer**
  - Selectable blocky pixel Earth textures (`Deep Ocean`, `Night Lights`, `Blue Marble`), custom markers scaled by voluntary city/country member aggregates, optional connection arcs, zoom/reset controls, continent & country filters, and an accessible directory.
- **Chronological PastCraft History**
  - Database-driven alternating timeline with categories (`Foundation`, `Server development`, `Minecraft server milestones`, `Community events`, `Achievements`, `Community expansion`, `Important announcements`), optional images, and milestone links.
- **Three-Mechanism Discord Integration**
  - Centralized official invitation (`DISCORD_INVITE_URL`).
  - Privacy-filtered server widget API (`GET /api/discord/widget`) backed by `DISCORD_GUILD_ID` with 60s caching and graceful fallback.
  - Private administrative webhook notifications to `#pastcraft-log` (`Official Website`) via `DISCORD_WEBHOOK_URL` paired with `website_audit_logs`.
- **Playlist-Backed YouTube Media Gallery**
  - Server-side retrieval (`GET /api/youtube/videos`) from `YOUTUBE_PLAYLIST_ID` via YouTube Data API v3 (`playlistItems.list`), 15-minute caching, individual video cards, privacy-enhanced individual playback (`youtube-nocookie.com`), admin featuring/ordering/hiding moderation, and graceful standby fallback.
- **Protected `/admin` Control Center**
  - Supabase Auth + `public.admin_users` role verification (`owner`, `admin`, `editor`), PostgreSQL Row-Level Security (RLS), sliding-window API rate limiting, CRUD editors, integration health checks, and recent audit logs.

---

## 3. Technology Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 App Router, React 19, TypeScript |
| Styling & Motion | Tailwind CSS v4, Motion for React, Lucide React |
| 3D & Visualization | Three.js, React Globe.gl, TopoJSON Client |
| Database & Auth | PostgreSQL, Supabase (`@supabase/supabase-js`, `@supabase/ssr`), RLS |
| Validation & Testing | Zod, Vitest, Testing Library, ESLint |
| Hosting & CI | Vercel, GitHub Actions |

---

## 4. Architecture Overview

- `src/app/` — App Router pages (`/`, `/admin/*`) and REST route handlers (`/api/community`, `/api/locations`, `/api/history`, `/api/social-links`, `/api/discord/widget`, `/api/youtube/videos`, `/api/admin/*`).
- `src/components/` — Public experience sections (`HeroSection`, `AboutSection`, `OurWorldSection`, `HistorySection`, `MediaSection`, `SocialSection`), Three.js/Globe layers (`StarfieldBackground`, `HeroGlobeBackdrop`, `OrbitGlobeCanvas`), and Admin UI modules.
- `src/lib/repositories/` — Decoupled `CommunityRepository` abstraction supporting Supabase REST (with RLS), direct PostgreSQL (`DATABASE_URL`), and safe seed fallback when database env vars are absent.
- `src/lib/services/` — Server-side Discord widget, Discord `#pastcraft-log` webhook, admin audit logger, and YouTube playlist caching services.
- `src/lib/supabase/` — Dedicated browser (`createSupabaseBrowserClient`) and server/elevated (`createSupabaseServerClient`, `createSupabaseServiceClient`) helpers.
- `supabase/` — Version-controlled CLI config (`config.toml`), timestamped migrations (`supabase/migrations/`), and seed data (`seed.sql`).

---

## 5. Installation & Local Development

### Prerequisites

- **Node.js `>=20.9.0`** (tested on Node 22/26) and **npm**

### Install & Run

```bash
git clone https://github.com/PastCraft/PastCraft.git
cd PastCraft
npm install
cp .env.example .env.local
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) for the public site or [http://localhost:3000/admin](http://localhost:3000/admin) for the protected dashboard. When private credentials are omitted locally, public pages gracefully render with curated fallback data and standby integration states.

---

## 6. Environment Variable Configuration

Copy [`.env.example`](./.env.example) to `.env.local`. Never commit `.env` or `.env.*` files (excluding `.env.example`) to Git.

| Variable | Visibility | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL (`https://izoqsuaqasnwjlqhwbmf.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public | Supabase publishable key (`sb_publishable_...`) |
| `SUPABASE_SECRET_KEY` | **Server-only** | Optional elevated Supabase secret key (never prefix with `NEXT_PUBLIC_`) |
| `DATABASE_URL` | **Server-only** | Optional direct PostgreSQL connection string |
| `DISCORD_GUILD_ID` | Server | Discord server ID for widget JSON lookup (`1423856051068997644`) |
| `DISCORD_INVITE_URL` | Public/Server | Official Discord invitation (`https://discord.gg/NNXXb9DKJv`) |
| `DISCORD_WEBHOOK_URL` | **Server-only** | Newly generated private webhook URL for `#pastcraft-log` |
| `YOUTUBE_API_KEY` | **Server-only** | Google Cloud API key with YouTube Data API v3 enabled |
| `YOUTUBE_PLAYLIST_ID` | Server | Official playlist identifier (`PLraO9HlKcRgzMnWc8D_LusO1KLlIbbLw5`) |
| `NEXT_PUBLIC_SITE_URL` | Public | Canonical site URL for metadata (e.g. Vercel domain) |

---

## 7. Supabase Configuration & Database Migrations

PastCraft uses project **`izoqsuaqasnwjlqhwbmf`** (`https://izoqsuaqasnwjlqhwbmf.supabase.co`) with version-controlled migrations in `supabase/migrations/`:

1. `20261127000100_initial_schema.sql` — `community_settings`, `community_locations`, `timeline_events`, `social_links`, `featured_videos`, indexes, triggers, and `pastcraft-media` storage bucket.
2. `20261127000200_admin_auth.sql` — `admin_users`, `website_audit_logs`, `public.is_admin()`, and `public.is_owner()`.
3. `20261127000300_rls_policies.sql` — Row-Level Security policies restricting public queries to published records and mutations to verified administrators.

### Applying Migrations

Using the Supabase CLI (recommended):

```bash
npx supabase login
npx supabase link --project-ref izoqsuaqasnwjlqhwbmf
npx supabase db push
```

Or execute the three migration files in chronological order (followed optionally by [`supabase/seed.sql`](./supabase/seed.sql)) in the Supabase Dashboard **SQL Editor**. Never make undocumented schema edits directly in the dashboard.

### Creating the First Administrator

1. Create a user under **Authentication -> Users** in Supabase.
2. Grant `owner` access via SQL:

```sql
INSERT INTO public.admin_users (user_id, role)
VALUES ('YOUR-SUPABASE-AUTH-USER-UUID', 'owner');
```

---

## 8. Discord Integration

1. **Public Invitation (`DISCORD_INVITE_URL`):** Powers primary Join Discord CTAs, Social section, and Footer links.
2. **Server Widget (`GET /api/discord/widget`):** Fetches `https://discord.com/api/guilds/{DISCORD_GUILD_ID}/widget.json` server-side, validates and strips all individual members/avatars/statuses/channels, caches for ~60s, and feeds a custom Discord card (`Server Widget` must be enabled in Discord Server Settings).
3. **Admin Webhook (`DISCORD_WEBHOOK_URL`):** Sends sanitized embed notifications (`Official Website`) to `#pastcraft-log` after authorized admin updates and important integration errors, without blocking database operations on webhook failures.

---

## 9. YouTube Integration

`GET /api/youtube/videos` uses `playlistItems.list` with server-only `YOUTUBE_API_KEY` and `YOUTUBE_PLAYLIST_ID`, caches results for 15 minutes, filters hidden videos, and powers individual video cards and `youtube-nocookie.com` playback. Raw playlist URLs and collaborator invitations are never placed in frontend UI, navigation, or hero components.

---

## 10. Admin Dashboard

Sign in at `/admin/login` using Supabase Auth. All `/admin/*` pages and `/api/admin/*` endpoints verify an active session plus membership in `public.admin_users`:

- **Overview (`/admin`):** Community totals, integration health (Supabase, Social/Discord invite, Discord widget, `#pastcraft-log` webhook, YouTube sync), and recent `website_audit_logs`.
- **Locations (`/admin/locations`):** Manage city/country coordinates, member aggregates, marker colors, and publication state.
- **History (`/admin/history`):** Manage timeline milestones, categories, dates, external links, and validated image uploads.
- **Social Links (`/admin/social-links`):** Manage Discord invitation and platform links.
- **Media (`/admin/youtube`):** Preview retrieved playlist videos, feature/reorder highlights, override titles, and hide/unhide individual videos.
- **Settings (`/admin/settings`):** Update branding, tagline, hero heading, founded date, Earth texture, connection arcs, and star density.

---

## 11. Vercel Deployment

1. Connect the GitHub repository `PastCraft/PastCraft` in Vercel with framework preset **Next.js**, root directory `.`, and production branch `main`.
2. Let Vercel auto-detect Next.js build settings (`npm install` / `npm run build`); no custom `vercel.json` is required.
3. Configure environment variables in Vercel across **Development**, **Preview**, and **Production** (see Section 6 and [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md)).
4. Pull requests targeting `main` automatically receive **Vercel Preview** deployments; production deploys only after `@jasonhukom` approves and merges into `main`.

---

## 12. GitHub Branching Workflow & AI Agent Rules

The `main` branch is reserved exclusively for **`@jasonhukom`**.

- Read [`AGENTS.md`](./AGENTS.md) before making any changes.
- Always branch off the latest `origin/main` using `agent/<agent-name>/<task-name>` (e.g., `agent/codex/fix-database`).
- Commit logical stages frequently, push to your task branch, and open a pull request targeting `main`.
- **Never** push directly to `main`, force-push to `main`, delete `main`, merge your own PR into `main`, or bypass branch protections / Code Owner reviews.
- **Owner Review Note:** GitHub prevents a PR author from approving their own PR. When agents open PRs under a dedicated contributor/bot account, `@jasonhukom` can approve and merge directly; if a PR is opened under `jasonhukom`'s own credentials, add a `@jasonhukom`-only bypass team (or `Organization admin` after restricting Org Ownership solely to `jasonhukom`) in the `main` Ruleset bypass list.

---

## 13. Testing & Quality Checks

Run the complete local verification pipeline (matching [`.github/workflows/ci.yml`](./.github/workflows/ci.yml)):

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

---

## 14. Security & Contribution Guidelines

- Never commit `.env` files, `SUPABASE_SECRET_KEY`, `DISCORD_WEBHOOK_URL`, `YOUTUBE_API_KEY`, or YouTube collaborator invitations.
- Never prefix secret variables with `NEXT_PUBLIC_`.
- Always validate URLs and user inputs with Zod schemas, preserve PostgreSQL RLS policies, and verify `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` before opening a PR for review by `@jasonhukom`.
