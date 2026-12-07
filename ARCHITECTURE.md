# Architecture — Portfolio

## Key Decisions
- Vite + React + TypeScript for fast dev experience; the build produces two pages (`index`, `manacitra`) via Vite multi-page input.
- Static site hosted on GitHub Pages (`sdachary.github.io`) via Actions build (`deploy.yml`).
- The infrastructure map is a standalone page at `/manacitra.html` (a Vite build input — it must stay listed in `vite.config.ts` `rollupOptions.input`, or the page is silently absent from `dist/` and 404s in production). It renders `SystemMap` — the same component the homepage Hero embeds — with three views (Architecture, Graph, Flow).
- The flow editor (`/floweditor.html`) was retired in the 2026-12-05 redesign; the page is not a build input and is intentionally not deployed.
- Contact form POSTs to the `portfolio-contact` Cloudflare Worker (`https://portfolio-contact.sdachary-582.workers.dev`), which appends submissions to the Notion "Contact Submissions" DB (`3d758aef-cf9d-8164-9d2c-e3519633dbc8`). The earlier n8n webhook path (`VITE_N8N_WEBHOOK_URL`) was removed — no n8n instance runs.

## Data Flow
```
push → ci.yml (gitleaks, lint, typecheck, test, build)
     → deploy.yml (dist/ → GitHub Pages)
browser → sdachary.github.io (static assets + Plausible cookieless analytics)
```

## Services
- **portfolio** — the site itself (Vite + React + TS). Homepage sections: Hero (embeds `SystemMap`), Technical Radar, Selected Work, Trajectory, Footer. L1 legal pages `/privacy.html` + `/terms.html` (DPDP); cookie banner in `public/cookie-banner.js` (informational, essential-only, persisted in localStorage, auto-dismissed on scroll).
- **portfolio-contact** — CF Worker (`worker/src/index.ts`, `worker/wrangler.toml`). Receives `{name, email, message}` POST (CORS: sdachary.github.io + localhost), appends to Notion Contact Submissions DB. `NOTION_TOKEN` is a Wrangler secret (tagged via `wrangler secret put`, not in the repo). The current homepage exposes a `mailto:` link; the worker remains deployed and reachable for programmatic submissions.
- **Mānacitra / System Map** — the infrastructure map. One component, `src/system-map/SystemMap.tsx`, rendered in two places: embedded in the homepage Hero, and standalone at `/manacitra.html` (which mounts it via `src/manacitra/main.tsx`). Three views behind a `role="tablist"`:
  - **Architecture** (default) — `SystemMapArchitecture.tsx`: plain SVG, no dependency. Six tier columns (edge → data → AI → DNS → external → home), one pill per service, one labelled curve per connection. Each column pad tints from its zone colour via `color-mix()`; pills, labels and lamps stay neutral so text contrast never moves. Labels carry a page-coloured halo (`paint-order: stroke`) so they read where wires cross under them.
  - **Graph** — `SystemMapGraph.tsx`: React Flow force-directed topology with search and filtering. Lazy-loaded.
  - **Flow** — `SystemMapFlow.tsx`: canvas-based animated request paths with particle simulation, sharing layout math from `system-map/flow-layout.ts`. Lazy-loaded.
  - **Data** — `src/data/infrastructure.ts` is the source of truth for zones, services, connections and static health. `public/manacitra/data.json` is the separately-synced topology payload (refreshed weekly by `manacitra-sync.timer` on oradev) and is validated by `scripts/lint-manacitra.cjs` (`npm run lint:manacitra`).
  - **Health** — each view polls `/api/health` on the `portfolio-worker` every 30 s; the static snapshot in `infrastructure.ts` is the fallback when the worker is unreachable. Health reads as lamp state (lit = online, dark = offline).
  - **Detail drawer** — clicking a service opens a drawer with its icon, type, state, description and metadata (protocol / data stored / PII / topology), driven by `apiUrl()` in `src/config/api.ts`.
  - **Icons** — `src/components/IconMap.tsx` maps a service `type` to a Phosphor icon, so every block is distinguishable at a glance without a per-service logo asset.

## Integration Points
- GitHub Pages — hosting; deploy from `.github/workflows/deploy.yml` (build + upload-pages-artifact + deploy-pages); CI from `ci.yml`.
- Cloudflare — the `portfolio-contact` Worker (contact form → Notion). Site hosting is GitHub Pages only.
- Plausible — cookieless analytics (`script.outbound-links.js` in `index.html`).
- oradev (systemd timers) — `portfolio-sync.timer` runs `scripts/sync-activity.sh` daily (sources Recent Activity from the Paca API "Done" column, not public GitHub events); `manacitra-sync.timer` runs `scripts/sync-manacitra.sh` weekly (pulls repo, regenerates `public/manacitra/data.json` from live zone/service probing).