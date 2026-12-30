# Portfolio

> Personal portfolio site — Vite + React + TypeScript, deployed to GitHub Pages (`sdachary.github.io`).

## Pages

| Path | Content |
|------|---------|
| `/` | Homepage SPA: Hero (embeds the System Map), Technical Radar, Selected Work, Trajectory, Footer |

## Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js |
| Framework | Vite + React + TypeScript |
| Backend | Cloudflare Worker (`worker/`): contact, health ping, GitHub stats |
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
| `npm run build` | Production build (Vite single-page: `index`) |
| `npm run lint` | ESLint check |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Run tests (vitest) |
| `npm run verify` | lint + typecheck + test |

## Env Vars

None for the site. The Worker takes `NOTION_TOKEN` and `GITHUB_TOKEN` as Wrangler secrets. The site has no contact form; visitors use the `mailto:` link.

The Worker is not deployed by CI: run `npx wrangler deploy` in `worker/` after changing it.

## License

This project is licensed under the Apache License 2.0 — see the [LICENSE](LICENSE) file for details.