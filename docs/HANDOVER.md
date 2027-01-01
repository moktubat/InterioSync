# InterioSync handover notes

State after Round 8 (base `da7d899`). Written so the project can be
paused and resumed safely at any time.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000, demo mode if no MongoDB
npm run build      # production build check
npm start          # serve the production build
```

If the build fails with a stale prerender or `_not-found` invariant
error, stop the dev server, delete the `.next` folder, and build
again before suspecting the code. That error is a stale cache.

## Data and seed safety

- No `MONGODB_URI` (or MongoDB unreachable): demo mode, in-memory
  dummy data, changes reset on restart.
- With MongoDB: copy `.env.example` to `.env`, set the values, then
  `npm run seed` once.
- `npm run seed` is safe to re-run on an existing database. It
  upserts the demo records and keeps existing records.
- Never run `npm run seed -- --fresh` on a database with real data.
  The `--fresh` flag wipes collections before reseeding. It is for a
  disposable dev database only.

## Environment variables (names only)

Core: `MONGODB_URI`, `MONGODB_DB`, `MONGODB_TIMEOUT_MS`,
`JWT_SECRET`, `OWNER_INITIAL_PASSWORD`, `APP_URL`.
Email: `RESEND_API_KEY`, `EMAIL_FROM`.
Uploads: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`,
`CLOUDINARY_API_SECRET`.
Demo and debug switches: `ALLOW_DEMO_MODE`, `ALLOW_DEMO_LOGIN`,
`INTERIOSYNC_DEBUG`. Keep demo login off in production.

## Where things live

- `src/app/` route entries and API routes (thin).
- `src/component/pages/` one folder per module page.
- `src/component/common/` AppShell, EntityTable (list pages, search,
  pagination, CSV export), forms.
- `src/ui/` primitives: StatCard, Charts, Badge, Progress, Icon.
- `src/styles/globals.css` design tokens and component classes.
  KPI card hover rules are the unlayered `.stat-card` block; keep
  them unlayered or Tailwind utilities will override them.
- `src/constants/permissions.js` role to module matrix. Sidebar,
  pages and API all read the same matrix.
- `src/lib/` session, Mongo store, models, client scoping,
  Cloudinary, email, notifications, rate limiting.
- `scripts/seed.js` demo data load. `docs/` audit and reports.

## Round 8 changes in short

- Donut charts: flat segment ends with clean gaps, no colour overlap
  (Analytic pipeline and Finance by-status).
- Chart tooltips follow the mouse, flip and clamp inside the screen.
- KPI cards: subtle light hover instead of the dark flip, one shared
  200ms transition with no delay, so badge and bars never show late.
- CSV export button on every list page: exports the filtered records
  (all pages) with the visible columns. Anyone who can view a list
  can export exactly what they can see; client exports stay scoped
  to their own records by the API.
- Search clear button and screen-reader live result count on lists.
- Donut segments and legend rows are keyboard focusable.

## Known untested areas

Real MongoDB persistence and real Cloudinary upload have not been
tested by Muse (no credentials). Before relying on them, run one
manual pass: seed, log in as owner, create a project, upload a cover
image, restart the server, confirm the record and image survive.
Also confirm a client login only sees its own projects and invoices.

## Suggested roadmap, in priority order

1. Real MongoDB and Cloudinary QA pass (above). Small effort, blocks
   any real deployment.
2. Production hardening: strong `JWT_SECRET`, demo login off,
   owner password changed, HTTPS, database backups scheduled.
3. Automated tests: permission matrix, client scoping, invoice
   balance math, CSV export shape. Medium effort, high safety.
4. Global search (Ctrl+K) across projects, clients, invoices and
   tasks, respecting the same permission matrix.
5. Notifications digest by email for overdue invoices and tasks
   (Resend is already wired for account mail).
6. Audit log: who changed what, per project. Needs a schema addition,
   so plan it as its own round.
7. Reporting: monthly collection and pipeline summary export or
   print view, building on the CSV export.
8. Performance pass with real data volume: server-side pagination if
   any list grows past a few thousand records.
