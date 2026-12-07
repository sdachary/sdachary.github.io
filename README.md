# Portfolio

> Personal portfolio site — Vite + React, deployed to GitHub Pages (`sdachary.github.io`).

## Pages

| Path | Content |
|------|---------|
| `/` | Homepage SPA — Hero (embeds the System Map), Technical Radar, Selected Work, Trajectory, Footer, legal links |
| `/manacitra.html` | Standalone infrastructure map — the same `SystemMap` component the Hero embeds, with three views: **Architecture** (SVG tier columns, one labelled curve per connection, zone-tinted pads), **Graph** (React Flow force-directed topology with search), **Flow** (canvas-animated request paths). Click any service for a detail drawer; health polls every 30 s |
| `/privacy.html` | DPDP privacy notice |
| `/terms.html` | Terms of Service |

Cookie banner (`public/cookie-banner.js`): informational essential-only notice (DPDP — no consent needed for essential cookies); auto-dismissed on first scroll or Accept/Reject; choice persisted in `localStorage['acharylab-cookie-consent']`.

## Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js |
| Framework | Vite + React + TypeScript |
| Database | Notion (contact submissions via `portfolio-contact` CF Worker) |
| Analytics | Plausible (cookieless) |
| Deploy | GitHub Pages (`.github/workflows/deploy.yml`, Actions build) |

## Quick Start

```bash
cp .env.example .env.local
npm install
npm run dev
```

## Commands

| Command | Action |
|---------|--------|
| `npm run dev` | Local dev server |
| `npm run build` | Production build (Vite multi-page: `index` + `manacitra`) |
| `npm run lint` | ESLint check |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint:manacitra` | Validate `public/manacitra/data.json` shape |
| `node tools/manacitra/build.mjs --audit` | Build the switchboard plate and run the anatomy geometry audit (exits non-zero on any problem) |
| `npm test` | Run tests (vitest) |
| `npm run verify` | lint + typecheck + lint:manacitra + test |

## Env Vars

None required for contact — the form posts to the hardcoded `portfolio-contact` Worker endpoint (CORS allows the GitHub Pages origin). Worker's `NOTION_TOKEN` is a Wrangler secret, not a repo value.

## License

This project is licensed under the Apache License 2.0 — see the [LICENSE](LICENSE) file for details.