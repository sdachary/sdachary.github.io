# Unslop Portfolio — Implementation Plan

**Goal:** Apply unslop 9-pass methodology to the portfolio site, removing AI tells and establishing a cohesive, deliberate design with quiet chrome and one bright moment (the Manacitra map).

**Slop Level:** Light — surgical fixes only, keep existing design system.

---

## Phase 0: Setup & Baseline
- [ ] 0.1 Create planning files (task_plan.md, findings.md, progress.md)
- [ ] 0.2 Snapshot current build for comparison (`npm run build`)
- [ ] 0.3 Verify dev server runs (`npm run dev`)

---

## Phase 1: Spacing (Pass 1)
*Everything on 4px grid, consistent rhythms, aligned columns*

- [ ] 1.1 Audit all spacing values in `src/index.css` against 4px scale
- [ ] 1.2 Replace arbitrary `clamp()` values with 4px steps
- [ ] 1.3 Fix section container: replace `calc((100vw - 1180px) / 2)` with max-width + auto margins
- [ ] 1.4 Unify navbar row heights to 36px (4px × 9)
- [ ] 1.5 Ensure icon box width + label gap consistent (8px or 10px)
- [ ] 1.6 Verify padding scale: compact 16, cards 20-24, page edges 24-32

---

## Phase 2: Color (Pass 2)
*One neutral ramp, 3 text roles, 1 accent with 4.5:1 contrast, no hue gradients/glows*

- [ ] 2.1 Remove radial gradient glows: `.hero-glow`, `.hero-model::before`, `.hero-model::after`
- [ ] 2.2 Remove pixel drift animation (`.hero-model::after` keyframes)
- [ ] 2.3 Simplify card shadows: surface step + hairline only
- [ ] 2.4 Convert status badges to quiet mono text (remove colored borders)
- [ ] 2.5 Convert blog tags: remove border, keep accent color only
- [ ] 2.6 Verify accent contrast: `--accent` on `--bg` ≥ 4.5:1 (both themes)
- [ ] 2.7 Ensure borders are hairline at 6-10% opacity

---

## Phase 3: Icons (Pass 3)
*One line icon set (lucide), one size/stroke, text role color*

- [ ] 3.1 Replace arrow chars `→` with lucide `ArrowRight` (Hero CTA, Project link, Contact links)
- [ ] 3.2 Replace `↗` with lucide `ExternalLink` (Hero resume, Project links)
- [ ] 3.3 Ensure all icons: 16 or 18px, stroke 1.5, muted/secondary color
- [ ] 3.4 Verify icon box width consistent across nav, cards, lists

---

## Phase 4: Copy (Pass 4)
*No hype, no exclamation marks, plain words, no greeting headlines*

- [ ] 4.1 Verify no exclamation marks in interface text ✅ (already clean)
- [ ] 4.2 Verify no greeting headlines ✅ (already clean)
- [ ] 4.3 Short labels: "Search" not "Search anything..." ✅
- [ ] 4.4 Changes reference comparison: "+12% vs last month" format ✅
- [ ] 4.5 Remove trailing periods on labels/buttons ✅
- [ ] 4.6 Arrow chars in copy replaced in Phase 3

---

## Phase 5: Type (Pass 5)
*Type for character, 2 weights max (400/500), hierarchy from size not weight*

- [ ] 5.1 Convert uppercase tracked labels to sentence case:
  - Navbar links: `ORIGIN` → `Origin`, `EXPERIENCE` → `Experience`, etc.
  - Section heads: `SEC-NUM` stays mono, `SEC-TITLE` already good
  - Card labels: `PAID THIS MONTH` → `Paid this month`
  - Status badges: `LIVE` → `Live`, `PROGRESS` → `In progress`
- [ ] 5.2 Hero CTA: uppercase → sentence case
- [ ] 5.3 Project links: uppercase → sentence case
- [ ] 5.4 Contact links: uppercase → sentence case
- [ ] 5.5 Verify weights: max 600 for display only ✅
- [ ] 5.6 Verify tabular-nums on all figures ✅
- [ ] 5.7 No negative letter-spacing on small text ✅

---

## Phase 6: Layout (Pass 6)
*Keep sections/order, fix proportions, hero composition*

- [ ] 6.1 Hero: asymmetric split (text left, map right) — already good
- [ ] 6.2 Hero: text block vertical center against map — verify
- [ ] 6.3 Hero: one primary + one secondary action — already good
- [ ] 6.4 Navbar: quiet (logo, links, one button) — already good
- [ ] 6.5 First screen: no dead empty band — verify hero fills viewport
- [ ] 6.6 Mobile: stack in reading order, headline at mobile size — verify

---

## Phase 7: Details (Pass 7)
*Nested radii, quiet counts/meta, chart hierarchy, stat cards = numbers*

- [ ] 7.1 Nested radius: inner = outer - padding (never < 4)
  - Card radius 6px, padding 2.5rem (40px) → inner items need 4px radius
- [ ] 7.2 Status badges → quiet mono text or keycap
- [ ] 7.3 Keyboard shortcuts (⌘K) → keycap style
- [ ] 7.4 Remove featured project accent border
- [ ] 7.5 Verify hover states: color/surface step only (no transform/scale)
- [ ] 7.6 Focus rings visible for keyboard users ✅

---

## Phase 8: Visuals (Pass 8)
*Remove decorative filler, hero gets real visual with one moment*

- [ ] 8.1 Hero model: remove continuous float animation (`repeat: Infinity`)
- [ ] 8.2 Hero model: keep pointer-tilt interaction (explains something)
- [ ] 8.3 About "6+" metric: convert stroke effect to solid display type moment
- [ ] 8.4 Contact "DEEPAK" bg text-stroke → remove
- [ ] 8.5 Ensure Manacitra map is the ONE bright element per screen

---

## Phase 9: Motion (Pass 9)
*Remove looping/bouncy, keep explanatory only*

- [ ] 9.1 Remove hero model float animation (`repeat: Infinity`)
- [ ] 9.2 Remove pixel drift keyframe animation
- [ ] 9.3 Card hover: color/surface step only (remove `translateY(-4px)`, `scale(0.995)`)
- [ ] 9.4 Keep: section entrance fade+rise with stagger (one per section)
- [ ] 9.5 Keep: pointer-tilt on hero model (explains 3D nature)
- [ ] 9.6 Transition properties: color, background, border, opacity, transform only
- [ ] 9.7 One easing curve: `cubic-bezier(0.22, 1, 0.36, 1)` ✅
- [ ] 9.8 Durations from tokens: hover 120-180ms, enter 300-500ms

---

## Phase 10: Check & Report
- [ ] 10.1 Run checklist against audit list
- [ ] 10.2 Build and verify no regressions (`npm run build`)
- [ ] 10.3 Visual diff: compare before/after screenshots
- [ ] 10.4 Write report: direction, changes per pass, any image prompts

---

## Files to Modify

| File | Passes |
|------|--------|
| `src/index.css` | 1, 2, 3, 5, 7, 8, 9 |
| `src/components/Hero.tsx` | 3, 8, 9 |
| `src/components/Navbar.tsx` | 1, 5 |
| `src/components/About.tsx` | 8 |
| `src/components/Experience.tsx` | 5 |
| `src/components/Skills.tsx` | 5 |
| `src/components/Projects.tsx` | 2, 7 |
| `src/components/Blog.tsx` | 2 |
| `src/components/WorkWithMe.tsx` | 5 |
| `src/components/Contact.tsx` | 3, 8 |
| `src/components/RecentActivity.tsx` | 2, 5 |

---

## Dependencies

- `lucide-react` for icons (check if installed)
- `motion/react` already used for animations