# MANN CARE FOUNDATION — Website + Content Studio

React + Vite marketing website with a private admin panel at **`/admin`**. Every website image is uploaded to **Cloudinary**; its Cloudinary URL and public ID are stored in **Neon Postgres**; open pages update live through **Neon Realtime**.

## Architecture

| Layer | What it does |
| --- | --- |
| `src/` | Public React site + admin panel (`src/admin`) + preview iframe target (`src/preview`) |
| `src/shared/sections.js` | Single source of truth for all 22 editable sections, their fields and limits |
| `server/` | Hono Node API: admin auth, content validation, signed Cloudinary uploads, Realtime sealing |
| `src/shared/seed-content.js` | The original website content + local image references used for the one-time migration |
| `scripts/db-seed.js` | Uploads referenced images to Cloudinary and seeds `site_sections` in Neon |
| Neon Postgres | `site_sections` (source of truth, live-queried), `admin_users`, `admin_sessions`, `content_revisions` |

### How an image change flows

1. Admin signs in at `/admin` (not linked anywhere on the public site).
2. Admin replaces/adds an image → server validates the file → signed upload to Cloudinary.
3. Draft preview iframe renders the real public components with the unsaved draft.
4. **Save & publish** validates and writes the section's Cloudinary links to `site_sections` in Neon and keeps the previous version in `content_revisions`.
5. Neon Realtime streams the changed row to open pages, which update without a reload.

No Cloudinary URL is accepted from the browser unless it belongs to the configured Cloudinary cloud. No local image imports remain in public pages.

## First-time setup

Requirements: Node.js **22+** (developed on Node 24), npm, Neon CLI (`npm i -g neon@latest`).

```bash
# 1. Link Neon and enable Realtime (already done for this directory)
neon init -y --project-id plain-moon-51696783 --branch production --services postgres,realtime
neon deploy
neon env pull --service postgres --service realtime --file .env.local

# 2. Add the remaining server-only values to .env.local (see .env.example)
#    CLOUDINARY_*, ADMIN_USERNAME, ADMIN_PASSWORD, SESSION_SECRET, APP_ORIGIN, PORT

# 3. Install and set up
npm install
npm run db:migrate          # applies server/migrations/*.sql
npm run db:seed             # uploads referenced images to Cloudinary + seeds sections + creates first admin
npm run dev                 # API on :8787 + Vite on http://localhost:5173
```

`npm run db:seed` is safe to re-run: Cloudinary uploads are cached in the git-ignored `.seed-state.json`, and existing sections are kept unless you pass `-- --force`.

`.env` and `.env.local` are git-ignored. Never expose Cloudinary secrets, `DATABASE_URL`, `NEON_REALTIME_SECRET`, `SESSION_SECRET` or the admin password through `VITE_` variables.

### Realtime configuration

`neon.ts` declares Realtime and allows all browser origins (`allowedOrigins: ["*"]`) because Vercel preview deployments receive a new `*.vercel.app` origin for every commit. This only affects which browsers may subscribe: the only browser-accessible query is the sealed, read-only public content query, while every write still requires the admin session on our own `/api`. After changing this policy, run `neon deploy --yes`. The public live query is a single read-only `SELECT section_key, content FROM site_sections` (no `ORDER BY`, so Realtime can send incremental changes). It is sealed on the server; the browser only gets a short-lived sealed capability. `useLiveQuery` renews it automatically through `POST /api/realtime/content-query`.

## Admin panel (`/admin`)

- Login uses the `ADMIN_USERNAME` / `ADMIN_PASSWORD` values **only to bootstrap** the first user; the database stores a scrypt hash. Sessions are random HttpOnly cookies with only their SHA-256 hash stored in `admin_sessions`.
- Sidebar groups: Brand & Global, Home Page, About Us, Projects, Get Involved, Contact & Legal, Media Gallery.
- Each section has its own fields: hero slides (desktop + mobile + copy), galleries with add/remove/reorder, team cards, partner logos, activity captions, media sections with nested photo lists, QR codes, etc.
- **Live preview** renders the actual public site in an iframe at Desktop / Tablet / Mobile widths using the draft content (no Realtime connection).
- **Save & publish** immediately updates the live website. **Discard** reverts unsaved edits. Unsaved edits prompt before leaving or reloading.
- **Version history** keeps the previous content on every save; **Restore** republishes an older version.
- Optimistic locking (`version`) returns HTTP 409 if another session saved a newer version first.
- Admin mutations require the `X-Requested-With: mcf-admin` header plus the SameSite session cookie. Login attempts are rate-limited.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run API (`server/index.js` with watch) + Vite dev server together |
| `npm run dev:api` / `npm run dev:web` | Run either side separately |
| `npm run build` | Build the production SPA into `dist/` |
| `npm start` | Serve `dist/` + API from one Node process (port from `PORT`, default 8787) |
| `npm run db:migrate` | Apply SQL migrations |
| `npm run db:seed` | Upload seed images to Cloudinary and seed DB/admin |
| `npm run realtime:proof` | Insert a temporary row, print the incremental Realtime update received by the SDK client, then remove it (needs the API running) |
| `npm run test:e2e` | Playwright proof: admin upload → preview → publish → public page updates live → restore (needs API + web running; set `E2E_BASE_URL` to target another origin) |

`npm run test:e2e` needs Playwright's Chromium once: `npx playwright install chromium`.

## Production deployment

The production server is a normal Node process (`NODE_ENV=production npm start`, or `npm start` which uses `--serve-static`) that serves `dist/` and `/api` on the same origin. Environment variables must be set in `.env.local` or the process environment on the server. The process must be supervised (systemd / pm2) and reverse-proxied by Nginx (or similar) with HTTPS.

> **Important:** the existing GitHub workflow (`.github/workflows/deploy-mann.yml`) only rsyncs static `dist/` to EC2. That is not enough now because `/api`, `/admin` and `/preview` need the Node server. Update the EC2 service + Nginx + workflow before pushing this version to production.

### Vercel

`vercel.json` + `api/index.js` make the same project work as a full-stack Vercel deployment:

- `api/index.js` runs the same Hono app as a Node Serverless Function.
- Rewrites send `/api/*` to that function and every other path (including `/admin`, `/preview` and project pages) to `/index.html`, so direct SPA URLs no longer return Vercel's 404.

Before the deployment can load data, add the server-side environment variables from `.env.example` in **Vercel → Project → Settings → Environment Variables** (at least `DATABASE_URL`, `NEON_REALTIME_URL`, `NEON_REALTIME_SECRET`, the three `CLOUDINARY_*` values, `SESSION_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`). Do **not** prefix them with `VITE_`.

## Security notes

- Realtime tables must have a primary key and no RLS; `site_sections` reads are public by design, and all writes go through authenticated API routes.
- Uploads accept JPG / PNG / WebP / GIF / AVIF only, up to 4 MB (kept under Vercel's 4.5 MB request-body limit), and are validated with `sharp` before reaching Cloudinary.
- Sealed Realtime capabilities and secrets are never logged. `REALTIME_DEBUG=true` can be set locally for full database errors, never in production.
