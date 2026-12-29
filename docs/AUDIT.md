# InterioSync — Audit Report (pre-refactor)

Date: 2026-12-30 · Scope: full codebase as of commit on `main`.

## 1. Current architecture

| Aspect | Finding |
|---|---|
| Framework | Next.js 15 (App Router), React 19, JavaScript (JSX, no TypeScript) |
| Styling | Tailwind CSS v4, CSS-first tokens (`@theme` in `app/globals.css`) |
| Data | MongoDB via Mongoose, with automatic in-memory "demo mode" fallback |
| Icons | Hugeicons free set via a thin wrapper (`components/icons.jsx`) |
| Fonts | Inter (+ Noto Sans Bengali) via `next/font` |
| State | Local component state only; no client store (appropriate for scale) |
| Auth | Cookie session, 10 roles, permission matrix in `lib/permissions.js` |

### Modules discovered (14 — no quotations/expenses/payments/reports/settings modules exist)

Dashboard · Projects (+ project detail lifecycle page) · Proposals · 2D/3D Designs · BOQ · Procurement · Construction · Handover · After-sales Service · Finance (invoices & payments) · Clients · Vendors · Team · Resources.

## 2. Existing problems identified

### Architecture / organisation
1. **Route files contained full page implementations** — `app/(app)/*/page.jsx` held complete UI code, contrary to App Router best practice of thin route entries.
2. **Flat `components/` directory** with a generic dumping-ground `ui.jsx` (8 unrelated primitives in one 200-line file) and `EntityTable.jsx` (420 lines, containing the `RecordForm` dialog inline).
3. **`lib/` mixed responsibilities** — constants (permissions, roles, icon maps, seed data), pure utilities (format), and infrastructure (store, models, session) all in one folder.
4. `scripts/check-messages.mjs` references a non-existent `messages/` directory (vestigial, not wired into npm scripts — left untouched).
5. `public/sw.js` / `offline.html` are present but no service worker is registered anywhere (vestigial — left untouched).

### UI/UX
6. **Purple colour system** (`#7855E8` primary) — did not match the required forest-green/lime design direction.
7. Warm-grey neutrals (`#F5F4F1` backgrounds) instead of the specified neutral set.
8. Secondary text `#55565E`/muted `#6A6B73` fine, but the new palette's specified secondary `#858B87` would fail 4.5:1 body-text contrast on white (see report §Design decisions).
9. `StageBadge` "blue" tone reused the primary tint, so "sent/in review/open" states looked identical to "approved" (green) after re-theme without a separate info tone.

### Bugs found (fixed without behaviour change)
10. `app/(app)/clients/page.jsx` and `vendors/page.jsx`: **stray `render` props inside `fields` definitions** — a copy-paste error from `columns`; harmless (fields never render) but wrong.
11. **Modal had no Escape-to-close** — keyboard users could not dismiss dialogs without mouse.
12. **RecordForm labels were not associated with inputs** (no `htmlFor`/`id`) — screen readers could not announce fields.
13. `ProjectDetailPage` computed `invoiced` but never used it (dead variable — kept for parity, harmless).

### Responsive (already good, verified rather than rewritten)
- Mobile drawer, sticky first table column, sticky actions column, 44px touch targets, `h-dvh` shell all existed and were preserved.

## 3. Components that should be reusable (and were made so)
- `Modal`, `Empty`, `Skeleton`, `Progress`, `Badge`, `StageBadge`, `StatCard`, `StageTimeline`, `Icon` → split into `src/ui/*`.
- `RecordForm` → extracted to `src/component/common/forms/`.

## 4. Components that correctly remain module-specific
- `Section` / `Row` in ProjectDetailPage; per-module `columns`/`fields`/`cardRender` definitions.

## 5. Refactoring risks (assessed before moving)
- Import-path breakage across ~30 files — mitigated by `@/*` alias to `src/*` and full rebuild + route smoke tests.
- Route group rename `(app)` → `(dashboard)` — zero URL impact (groups don't affect paths).
- Colour re-theme confined to token values in `globals.css` — all Tailwind class names preserved, so no JSX churn beyond intentional accent changes.
- `scripts/seed.js` imports by relative path — updated alongside the `lib` move.
