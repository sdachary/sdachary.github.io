# Handoff — Portfolio polish, session 2 (KAN-241)

Repo: `/home/deepak/Work/portfolio` (branch `main`, remote `git@github.com:sdachary/sdachary.github.io.git`)
Written: 2026-12-08. Working tree clean. HEAD `b4c531a` **is pushed**.

Everything below was verified against the running build, not recalled.

---

## 0. Start here

```bash
cd /home/deepak/Work/portfolio
git fetch origin && git status --short     # expect: clean, HEAD == origin/main
npm run build
npx vite preview --port 4211 --host 127.0.0.1
```

Gate that must stay green after every commit:

```bash
npm run verify    # lint + typecheck + lint:manacitra + vitest (7 tests)
```

Preview ports drift upward each restart (a killed `vite preview` holds the port).
`pkill -f "vite preview"` then pick the next number if a port 500s or serves stale assets.

Docs to read first: `PRODUCT.md` (non-negotiables), then this file.
`ARCHITECTURE.md` / `README.md` currently contain stale "three views" text — see task 6.

---

## 1. What is already done (do not redo)

Committed in `b4c531a` (`polish: fix mobile navbar/legend clipping + graph tier bands`):

| Fix | Was | Now |
|---|---|---|
| Navbar on phones | 495px wide, clipped both edges below 560px | two rows (`brand` / `links`), all 4 links visible, fits 320px |
| TechRadar card | rendered 641px inside a 365px section, silently clipped by `overflow-x: clip` | `grid-template-columns: minmax(0,1fr)` — 0 overflow at every width |
| Radar SVG labels | `viewBox="0 0 300 300"` clipped axis labels top+right | `viewBox="-40 -40 380 380"` |
| Graph tier bands | **never rendered** — filter matched a service id against `tier-<zoneId>` band ids, `zone` always undefined, every band dropped | 6 bands render; fixed in `SystemMapGraph.tsx` `filteredNodes` |
| fitView | parked the top band under the toolbar | per-side padding `{top:'56px',left/right/bottom:'12px'}` |
| Graph legend | overlapped React Flow zoom controls (both bottom-left, measured overlap) | `margin-left: calc(var(--rf-controls-width,28px) + var(--space-3))` |
| Graph legend on mobile | clipped 52px past the pane | `.system-map--graph { height:auto }` + `.graph-canvas-wrap { height:460px }` |
| Radar quadrant tabs | wrapped mid-label at 1280 | own full-width row, wraps, all tabs tappable |
| `.section` | — | `content-visibility:auto` (pauses off-screen work; verified reveals still resolve, scrollHeight stable) |
| skip-link | animated `top` (layout thrash) | animates `transform` |
| Navbar translucency | `0.86` — map view tabs ghosted through the pill | `0.94` |

Audit state: **0 HIGH**. Remaining `animated-property` hits are vendor `@xyflow/react` CSS, not ours.
`infinite-animation` (radar bezel) is still reported by the static analyzer; the bezel already stops under `prefers-reduced-motion` and now sits inside a `content-visibility:auto` section. Left as-is deliberately.

---

## 2. Owner requests for THIS session (all open)

### 2.1 Home icon in the navbar instead of `SDA` — small
`src/App.tsx:18` renders `<span className="navbar-logo">SDA</span>`.
Replace the letters with a house mark. `@phosphor-icons/react` already ships `House` / `HouseSimple`
(verified present in `node_modules`), and `src/components/IconMap.tsx` is the typed lookup if you add it there.

Constraints: the `<a>` already has `aria-label="Home"`, so the glyph must be `aria-hidden`.
Keep `.navbar-logo` usable as the brand mark (it is `--color-accent`, mono). Do **not** drop `.navbar-name`
(desktop shows "Deepak Achary"); check the 320px navbar from 2.2 still fits after the swap.

### 2.2 Active / selected state — the real bug
Two separate things, both verified broken:

**(a) View tabs.** `.view-tab.active` uses `background: var(--color-bg)` = `#FAFAF8` on a `#FFFFFF`
tablist. Measured contrast **1.05:1** — the active pill is invisible, which is why only "Live Map"
(terracotta CTA) looks selected. Fix the token pair in `src/styles/globals.css:442`, not the component.
Pick something that reads as selected on warm paper and still passes AA for its label.

**(b) Navbar has no active section at all.** Verified: 4 `.navbar-link`, zero `.active`, zero
`aria-current`. Skills / Projects / Experience never indicate position. Add a scroll-spy:
`IntersectionObserver` over `#tech-radar`, `#projects`, `#experience`, set `aria-current="true"` +
an `.active` class on the current link. `src/hooks/useScrollReveal.ts` already contains an
IntersectionObserver pattern to copy. Must respect `prefers-reduced-motion`, must not add a listener
per scroll event, and the CTA (`Live Map`) stays visually distinct and is never "current".

### 2.3 Flow + Graph must feel modern to a recruiter, and must not overflow
Measured problems:

- **Flow on mobile is illegible.** The canvas is a fixed **1600×900 virtual space** scaled to fit
  (`flow-layout.ts` `VW/VH`). At 375px the scale is **0.227** and a service pill renders **39px** wide
  with its label drawn at ~2.5px. This is the actual "overflowed / unreadable" complaint.
  Do not just shrink further. Either give the mobile layout its own geometry (fewer, larger rows;
  vertical stack) or cap the aspect ratio and let the canvas scroll horizontally as a deliberate,
  labelled panorama. Whichever you pick, verify a pill label is readable at 375px.
- **Flow is 713px tall at 1280**, 786px at 1440 (`aspect-ratio:1600/900` + `min-height:420px`), so the
  hero map dominates the first scroll. Reconsider the height budget.
- Graph is a definite 560px desktop / auto mobile with a 460px canvas. Confirm no control/legend
  collision after any change (the current clearance depends on `--rf-controls-width:28px`).
- Owner wording: "position of all components should be refined… feels overflowed out of the screen."
  Check every section at 320 / 375 / 768 / 1280 / 1440 with the overflow probe in §4.

### 2.4 Skill quadrants: replace the pentagon radar with real motion
Reference given: <https://github.com/Jakubantalik/Libraries.dev> (MIT). It is a set of effect
libraries — **border-beam** (glow riding a border), **thinking-orbs** (orbs that animate while work
runs), **liquid-gooey** (pieces merging like goo). The user wants "actual animations" in place of the
static pentagon.

Do **not** `npm install` a library for this — `motion` (Framer Motion) is already a dependency and can
drive every effect listed. Prefer CSS + `motion`; each libraries.dev effect is one component's worth of
code, not a dependency. If you do want a package, ask first (the repo has been kept dependency-light
and the PRODUCT.md rules favour restraint).

Current component: `src/components/TechRadar.tsx` — `RadarChart()` at line ~278 draws the pentagon;
`SKILLS_DATA` (20 skills, level + years) and `RADAR_QUADRANTS` (4 quadrants, distinct colours) are the
data. Quadrant colours are already differentiated — ignore the old audit note saying they are all green.

Aim: replace the pentagon with a motion-led representation where skill level is legible from the first
frame (the pentagon needed reading). Keep the quadrant tab behaviour and the `All Technologies` chips
below it. Respect `prefers-reduced-motion` (must render a complete static state), keep AA contrast, and
keep `<svg role="img" aria-label>` or an equivalent text alternative — level must not be conveyed by
animation or colour alone.

### 2.5 Mobile compatibility across the page
Already fixed: navbar, radar card, radar labels, graph legend, quadrant tabs.
Still to check: Flow canvas (2.3), hero live-status badge, footer, project cards, experience timeline,
drawer. The whole-page probe in §4 is the gate.

### 2.6 Docs are stale (cheap, do it)
`ARCHITECTURE.md:6` and `README.md:10` both still describe **three views (Architecture, Graph, Flow)**.
The Architecture view and `SystemMapArchitecture.tsx` were deleted. Rewrite both for the two-view
system, and mention the tier bands / legend clearance behaviour if you changed them in 2.3.

---

## 3. Design constraints (from PRODUCT.md — non-negotiable)

- No AI-purple gradients, no Inter, no Lucide icons.
- No em-dashes anywhere.
- WCAG AA contrast everywhere.
- `prefers-reduced-motion` respected.
- Real imagery only; no fake screenshots.
- Icons: Phosphor, regular weight.
- Motion intensity ~5 (restrained, purposeful) — not a showreel.

## 4. Verification harness

Console must be 0 errors on both pages (`/` and `/manacitra.html`).

```js
// Playwright: whole-page horizontal overflow probe, run at 320/375/768/1280/1440
() => {
  const vw = innerWidth;
  const scrollable = el => { let p = el.parentElement;
    while (p) { if (/auto|scroll/.test(getComputedStyle(p).overflowX)) return true; p = p.parentElement; }
    return false; };
  const bad = [];
  document.querySelectorAll('body *').forEach(el => {
    const b = el.getBoundingClientRect();
    if (b.width > 0 && b.right > vw + 1 && b.left >= -1 && !scrollable(el))
      bad.push({ tag: el.tagName, cls: String(el.className).slice(0, 40), right: Math.round(b.right) });
  });
  return { vw, count: bad.length, sample: bad.slice(0, 8) };
}
```

Notes learned the hard way:
- This probe only tells the truth for a section that has been scrolled into view
  (`content-visibility:auto`). Scroll each section first.
- Test the built preview, not `npm run dev`, for anything CSS-order dependent.
- A killed `vite preview` leaves its port bound; re-check with `curl -s -o /dev/null -w "%{http_code}"`.

Awwwards MCP: session 2 is explicitly tasked with it. `audit_url` returns a static CSS scan with
`line: 1` on every finding and cannot see runtime state or the deleted-bundle case, so treat its
findings as hints and confirm each in the browser first. `analyze_accessibility` is worth running on
the final build.

## 5. Known traps

- **Deleted file is still staged as a deletion** in some fresh clones: `src/system-map/SystemMapArchitecture.tsx` was removed. Do not resurrect it.
- `SystemMapGraph` is `lazy()`-loaded; a Graph-tab click is required before any graph DOM exists.
  In a fresh Playwright run, click the tab, then wait ~2s.
- Tier band ids are `tier-<zoneId>`; service ids are bare. Mixing them up is the bug that hid the
  bands for weeks (§1).
- `.system-map` has `overflow:hidden`, so anything exceeding the pane is clipped silently — measure,
  do not eyeball.
- `dist/` is a build artifact and is gitignored in practice; rebuild before verifying.
- `design-system/deepak-achary-portfolio/MASTER.md` is stale and **wrong** (it says
  "Category: Senior Care/Elderly" with a blue palette). Do not follow it; the live tokens in
  `src/styles/globals.css` are the source of truth.

## 6. Suggested order

1. Rebuild + verify baseline green (§0).
2. 2.1 home icon (5 min, isolated).
3. 2.2 view-tab contrast token, then 2.2 navbar scroll-spy.
4. 2.3 Flow mobile geometry (the hardest one; prototype visually before committing).
5. 2.4 TechRadar motion (biggest design change; keep the chips section).
6. 2.5 whole-page responsive sweep.
7. 2.6 docs, then `npm run verify`, then commit + push.

Commit message format used in this repo: `polish: <what> (KAN-241)`.
Per workspace rules: commit and push after each working micro-fix, and update
`wiki/logs/session.md` at the end.

## 7. Open question for the owner

2.3 + 2.4 are design decisions, not mechanical fixes. The default chosen here is:
Flow gets a dedicated mobile geometry (not a shrunken panorama), and the radar becomes a
`motion`-driven quadrant visual that reads level statically. If you want the Flow canvas to stay a
single scaled panorama on every device instead, say so before the new session starts.
