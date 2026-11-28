# Unslop Portfolio — Findings

## Audit Summary (from initial review)

### Slop Signs Found

| Category | Count | Severity |
|----------|-------|----------|
| Surfaces & Color | 8 | Medium |
| Type | 6 | Medium |
| Icons | 3 | Low |
| Spacing | 5 | Medium |
| Copy | 0 | Clean |
| Components | 5 | Medium |
| Visuals | 5 | Medium |
| Motion | 5 | Medium |

### Key Observations

1. **Design system is strong** — graphite+cobalt palette, good type choices (Bricolage Grotesque + Instrument Sans + JetBrains Mono), consistent easing curve
2. **Slop is decorative** — glows, animations, stroke effects, badges — not structural
3. **Manacitra map is the bright element** — should be the ONLY one
4. **Light slop** — can run full process but most passes are surgical removals

### Spacing Audit (Phase 1)

Current values not on 4px scale:
- `.hero` padding: `clamp(5rem, 8vh, 7rem)` → 80-112px (20×4 to 28×4) ✅ close
- `.hero-grid` gap: `clamp(2rem, 4vw, 4.5rem)` → 32-72px (8×4 to 18×4) ✅ close
- `.section` padding-block: `clamp(4.5rem, 8vh, 6.5rem)` → 72-104px (18×4 to 26×4) ✅ close
- `.section` padding-inline: `calc((100vw - 1180px) / 2)` → **NOT on grid**, replace
- Navbar row heights: 46px, 30px, 10px, 11px, 31px → **not unified**, target 36px

### Color Audit (Phase 2)

Glows/gradients to remove:
1. `.hero-glow` — radial gradient + blur(60px)
2. `.hero-model::before` — dual radial gradient halo (cobalt + purple)
3. `.hero-model::after` — pixel pattern + 18s infinite animation
4. `.card` shadows — complex multi-layer, simplify to surface step + hairline
5. Status badges — colored borders, convert to mono
6. Blog tags — colored borders, remove

Accent contrast check needed:
- Light: `--accent` (#2445e6) on `--bg` (#f2f3f1) → need 4.5:1
- Dark: `--accent` (#7b96ff) on `--bg` (#0b0c0e) → need 4.5:1

### Type Audit (Phase 5)

Uppercase tracked labels to convert:
- Navbar links: 8 items (ORIGIN, EXPERIENCE, STACK, PROJECTS, MANACITRA, BLOG, WORK, CONTACT)
- Hero meta: "Senior Data Analyst · AI Architect · Hyderabad" — already sentence case ✅
- Hero CTA: "View the work" — already sentence case ✅
- Section numbers: keep mono uppercase (SEC-NUM)
- Status badges: LIVE, PROGRESS, LOCAL, OPEN SOURCE → sentence case
- Project links: "VIEW PROJECT ↗" → "View project ↗"
- Contact links: "EMAIL", "LINKEDIN", "TWITTER/X", "GITHUB" → sentence case
- Blog filter: "ALL", tags — tags keep as-is (they're categories)

### Motion Audit (Phase 9)

Loops to remove:
1. Hero model float: `repeat: Infinity` on y: [0, -9, 0]
2. Pixel drift: 18s linear infinite keyframes
3. Card hover: `translateY(-4px)` + `scale(0.995)` → reduce to color step

Keep:
- Section entrance: fade + rise with stagger (once per section)
- Hero model pointer tilt: explains 3D nature
- Focus rings: accessibility

---

## External Dependencies

- `lucide-react` — check if installed, need for ArrowRight, ExternalLink icons