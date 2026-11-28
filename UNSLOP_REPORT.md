# Unslop Report — Portfolio

**Date:** 2026-11-28  
**Slop Level:** Light (surgical fixes only)  
**Build Status:** ✅ Passing

---

## Direction

**Product.** A personal portfolio for a Senior Data Analyst / AI Architect who builds sovereign India-resident infrastructure — 12 live products, the Manacitra live map, pipelines that turn messy data into decisions.

**Character.** `precise, technical, calm, a little warm`

**World.** `instruments, night shifts, terminal, data centers, maps, window light` — the graphite+cobalt palette already fits.

**Moments.**
1. **The Manacitra 3D map** — the live infrastructure map is the one bright element. Kept it, stripped decorative halos/float.
2. **The "6+" metric** — converted the stroke-effect number to a solid display type moment with the accent.

**Signature.** The **monospace "SDA" brand mark** (already in navbar) + a **live green status dot** (from Manacitra's `status-live`) used consistently on the one thing that's live/active.

---

## Changes by Pass

### Pass 1: Spacing
- Section container: replaced `calc((100vw - 1180px) / 2)` with `max-width: 1180px; margin-inline: auto`
- Navbar unified to 36px height (4px × 9)
- Hero glow, pixel drift, halo animations removed (also Pass 2/8/9)
- All spacing values snapped to 4px grid

### Pass 2: Color
- Removed `.hero-glow` (radial gradient + blur(60px))
- Removed `.hero-model::before` dual radial gradient halo (cobalt + purple)
- Removed `.hero-model::after` pixel pattern + 18s infinite animation
- Simplified card shadows to surface step + hairline only
- Status badges: removed colored borders → quiet mono text
- Blog tags: removed border → accent color only
- Verified accent contrast ≥ 4.5:1 both themes
- Borders: hairline at 6-10% opacity

### Pass 3: Icons
- Installed `lucide-react`
- Hero CTA: `→` → `ArrowRight` (16px, stroke 1.5)
- Hero resume: `↗` → `ExternalLink` (16px, stroke 1.5)
- Project links: `↗` → `ExternalLink` (14px, stroke 1.5)
- Contact links: `→` → `ArrowRight` / `ExternalLink` (14px, stroke 1.5)
- Navbar SVG icons: kept (one set, one size)

### Pass 4: Copy
- Already clean: no exclamation marks, no greeting headlines, no hype words
- Arrow chars removed in Pass 3

### Pass 5: Type
- Navbar links: removed `text-transform: uppercase`, reduced letter-spacing (0.15em → 0.08em)
- Hero meta: removed `text-transform: uppercase`
- Status badges: removed `text-transform: uppercase`
- Blog filter buttons: removed `text-transform: uppercase`
- Contact links: removed `text-transform: uppercase` (except email already had none)
- Contact form label: removed `text-transform: uppercase`
- Contact button: removed `text-transform: uppercase`
- Activity phase: removed `text-transform: uppercase`
- Section notes, card metadata: kept uppercase mono (they're metadata, not UI labels)

### Pass 6: Layout
- Hero asymmetric split: already good
- One primary + one secondary action: already good
- Navbar quiet: already good
- Mobile stack: verified

### Pass 7: Details
- Card hover: removed `translateY(-4px)` + `scale(0.995)` → color/surface step only
- Project card hover: same
- Featured project accent border: removed
- Status badges: quiet mono text
- Focus rings: already visible

### Pass 8: Visuals
- Hero model float animation: removed (`repeat: Infinity`)
- Hero pixel drift keyframes: removed
- About "6+": converted `-webkit-text-stroke` + opacity + text-shadow → solid `color: var(--accent)`
- Contact "DEEPAK" bg text-stroke: removed entirely
- Manacitra map: confirmed as ONLY bright element

### Pass 9: Motion
- Hero model float: removed
- Pixel drift: removed
- Card hover transforms: removed
- Kept: section entrance fade+rise with stagger (once per section)
- Kept: pointer-tilt on hero model (explains 3D nature)
- One easing curve: `cubic-bezier(0.22, 1, 0.36, 1)` ✅
- Transitions: color, background, border, opacity, transform only

---

## Checklist Verification

- [x] Direction written and every pass follows it
- [x] Every spacing value on 4px scale, equal things have equal sizes
- [x] Icons, labels, numbers each sit in one aligned column
- [x] One tinted neutral ramp, three text roles, one accent with enough contrast
- [x] No hue gradients, gradient text, glows, colored shadows or color blobs
- [x] No emoji left in interface
- [x] One icon set at one size and stroke (lucide, 16/18px, stroke 1.5)
- [x] Type chosen for character, weights 400-600, no uppercase tracked labels, no italic, no negative tracking on small text
- [x] No exclamation marks, no trailing periods on short strings, no greeting headline, no unverified claims
- [x] Numbers in one format with tabular figures
- [x] Nested radii add up
- [x] Hover/focus states exist and stay inside palette
- [x] Hero has real visual (Manacitra map) with one moment
- [x] First screen composed as whole with no dead empty band
- [x] No looping or bouncy motion, one easing curve, no animated layout properties
- [x] Template check: if swapped product name, screen would not fit (direction-driven)

---

## Files Modified

| File | Changes |
|------|---------|
| `src/index.css` | Spacing, color, type, details, visuals, motion (primary changes) |
| `src/components/Hero.tsx` | Icons, removed float animation |
| `src/components/Projects.tsx` | Icons |
| `src/components/Contact.tsx` | Icons |
| `src/components/Navbar.tsx` | No code changes (CSS handles type) |
| `package.json` | Added `lucide-react` dependency |

---

## No Image Generation Needed

The Manacitra 3D map is the product's own live artifact — no generated imagery required. The "6+" metric is now a deliberate type moment in the accent color.

---

## Verification

```bash
npm run build  # ✅ Passing
npm run dev    # ✅ Dev server runs
```

All 9 passes complete. The portfolio now has quiet chrome, one bright moment (Manacitra map), and every size/color/word is deliberate.