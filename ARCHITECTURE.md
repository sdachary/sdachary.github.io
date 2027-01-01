# Architecture — Portfolio

## Key Decisions
- Vite + React + TypeScript for fast dev experience; the build produces a single page (`index`) via Vite.
- Static site hosted on GitHub Pages (`sdachary.github.io`) via Actions build (`deploy.yml`).
- The infrastructure map is embedded in the homepage Hero via the `SystemMap` component with two views (Graph, Flow).
- The flow editor (`/floweditor.html`) was retired in the 2026-12-05 redesign; the page is not a build input and is intentionally not deployed.
- The `portfolio-worker` Cloudflare Worker (`worker/`) serves `/api/contact` (appends to the Notion Contact Submissions DB), `/api/health` (liveness ping) and `/api/github-stats` (public repos only). It is deployed by hand with `wrangler deploy`. The site itself has no contact form.

## Data Flow
```
push → ci.yml (gitleaks, lint, typecheck, test, build)
     → deploy.yml (lint, typecheck, test, build → GitHub Pages)
browser → sdachary.github.io (static assets) + portfolio-worker (health, GitHub stats)
```

## Services
- **portfolio** — the site itself (Vite + React + TS). Homepage sections: Hero (embeds `SystemMap`), Technical Radar, Selected Work, Trajectory, Footer.
- **portfolio-worker**: see Key Decisions. `NOTION_TOKEN` and `GITHUB_TOKEN` are Wrangler secrets.
- **System Map** — the infrastructure map. One component, `src/system-map/SystemMap.tsx`, embedded in the homepage Hero with two views behind a `role="tablist"`:
  - **Graph** — `SystemMapGraph.tsx`: a 3D circuit board drawn on a light ground (canvas plus real buttons, no graph library) with request walkthroughs and a "pull the plug" failure simulation driven by each connection's `onFailure`. Geometry and dependency logic live in `graph-model.ts`. Lazy-loaded.
  - **Flow** — `SystemMapFlow.tsx`: canvas-based animated request paths with particle simulation, sharing layout math from `system-map/flow-layout.ts`. Lazy-loaded.
  - **Data** — `src/data/infrastructure.ts` is the source of truth for zones, services, connections and static health.
  - **Health**: a static snapshot in `infrastructure.ts`. The views poll `/api/health`, which is only a liveness ping today, so per-service status changes only if the Worker starts returning entries keyed by service id (see `system-map/health.ts`).
  - **Detail drawer** — clicking a service opens a drawer with its icon, type, state, description and metadata (protocol / data stored / PII / topology), driven by `apiUrl()` in `src/config/api.ts`.
  - **Icons** — `src/components/IconMap.tsx` maps a service `type` to a Phosphor icon, so every block is distinguishable at a glance without a per-service logo asset.

## Integration Points
- GitHub Pages — hosting; deploy from `.github/workflows/deploy.yml` (build + upload-pages-artifact + deploy-pages); CI from `ci.yml`.
- Cloudflare: `portfolio-worker`. Site hosting is GitHub Pages only.
- oradev (systemd timers) — `portfolio-sync.timer` runs `scripts/sync-activity.sh` daily (sources Recent Activity from the Paca API "Done" column, not public GitHub events).