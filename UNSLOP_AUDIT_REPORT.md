# Unslop Audit Report — Deepak Achary Portfolio

**Date:** 2025-01-15
**Auditor:** Unslop Skill + UI/UX Pro Max + Taste-Skill + Impeccable
**Target:** `/home/deepak/Work/portfolio` (React + Tailwind v4 + Motion)
**Mode:** Experience/Persuade (Portfolio)

---

## Executive Summary

**Verdict: Light-to-Medium Slop**

The portfolio has been through several iterations and shows genuine craft in many areas (real data, real systems, custom System Map). However, it carries several AI-slop tells that make it feel like a "good template" rather than a distinctive personal portfolio. The slop is **light-to-medium** — mostly in visual polish, copy specificity, and motion defaults — not structural.

**Quick wins available.** The core content is excellent (real systems, real metrics, real architecture). The fixes are surgical, not structural.

---

## Audit by Category (per unslop signs.md)

### 🎨 Surfaces & Color

| Sign | Location | Severity | Fix |
|------|----------|----------|-----|
| **Single accent used everywhere** | All quadrants in TechRadar use `#22c55e` | Medium | Differentiate quadrant colors per world (Languages=blue, Infra=green, AI=amber, Tools=purple) |
| **Accent glow on buttons** | `.btn-primary` uses `box-shadow: var(--shadow-glow)` | Low | Remove glow; use surface step + hairline for depth |
| **Accent bleed into surfaces** | Badge uses `background: var(--color-accent-soft)` | Low | Keep badges neutral; accent only for primary actions |
| **Single neutral ramp but cold** | Slate-950 base feels generic | Low | Tint neutrals toward "infrastructure world" (warm slate with amber undertone) |
| **No visual distinction between card tiers** | Featured vs compact cards look similar | Medium | Give featured cards a subtle surface step or accent border |

### 🔤 Type

| Sign | Location | Severity | Fix |
|------|----------|----------|-----|
| **Headline weight too heavy** | `hero-headline` uses `font-weight: 600` implicitly | Medium | Use 400-500 with size for hierarchy; weight 600 only for rare emphasis |
| **Eyebrow labels in uppercase tracked** | `section-title` uses uppercase + tracking | Medium | Remove eyebrows entirely or use sentence case, normal tracking |
| **Gradient text utility exists** | `.gradient-accent` in globals.css | **High** (AI tell) | **Remove entirely** — gradient text is an AI tell |
| **Mixed font weights** | `font-weight: 600` on headlines, `500` on buttons | Low | Standardize: 400 body, 500 UI, 600 only for rare emphasis |
| **Uppercase tracked labels in TechRadar** | `radar-tab` uses uppercase + tracking | Medium | Sentence case, normal tracking |

### 🎯 Icons

| Sign | Location | Severity | Fix |
|------|----------|----------|-----|
| **Sparkle emoji as bullet** | `Experience.tsx` line 61: `<Sparkle size={14} className="highlight-bullet" />` | **High** (AI tell) | Replace with plain bullet or line icon |
| **Sparkle in TechRadar header** | Not present but `zap` icon used decoratively | Low | Ensure icons take text role color, never own colors |
| **Icon colors hardcoded** | TechRadar quadrant colors hardcoded per quadrant | Medium | Icons take text role color (secondary/muted), never own colors |
| **Icon box width inconsistent** | Hero preview icon box vs project card icon box | Low | Fix icon box width globally (e.g., 32px) |

### 📐 Spacing

| Sign | Location | Severity | Fix |
|------|----------|----------|-----|
| **Arbitrary transition delays** | `transitionDelay: '100ms'`, `'200ms'`, `'300ms'` | Low | Use 4px scale: 100ms = 4px rhythm step |
| **Inconsistent card padding** | Featured cards have more padding than compact | Medium | Single padding value per card type (24px) |
| **Uneven section gaps** | Hero bottom gap vs TechRadar top gap | Low | Standardize section gap to 32px (space-8) |
| **Arbitrary transition delays** | `style={{ transitionDelay: '200ms' }}` in TechRadar | Medium | Use stagger delays from scale: 100ms, 200ms, 300ms |

### ✍️ Copy

| Sign | Location | Severity | Fix |
|------|----------|----------|-----|
| **Sparkle emoji in highlights** | `Experience.tsx` line 61: `<Sparkle />` bullet | **High** (AI tell) | Remove; use plain bullet or line icon |
| **Generic "sparkle" in highlight bullets** | `Sparkle` icon used as bullet point | **High** | Replace with `•` or line icon |
| **"Live infrastructure - 25 services..."** | Hero live status text | Low | Make specific: "25 services, 6 tiers, 18 healthy, 7 degraded" |
| **"Depth across the stack..."** | TechRadar subtitle | Low | Make specific: "23 languages, 7 infra tools, 5 AI skills, 5 ops tools" |
| **"Deep-dives on the systems I've architected..."** | Projects subtitle | Low | More specific: "7 production apps, 25 services, 99.2% uptime" |
| **Sparkle emoji in highlight bullets** | Experience line 61: `<Sparkle size={14} className="highlight-bullet" />` | **High** | **Remove** — emoji as icon is an AI tell |

### 🧩 Components

| Sign | Location | Severity | Fix |
|------|----------|----------|-----|
| **Glow on primary button** | `.btn-primary` uses `box-shadow: var(--shadow-glow)` | Medium | Remove glow; use surface step + hairline |
| **Sparkle icon as bullet** | `Experience.tsx:61` `<Sparkle className="highlight-bullet" />` | **High** | Replace with `•` or line icon |
| **Full pill buttons everywhere** | All buttons use `rounded-full` | Medium | Buttons: pill. Cards: 12-16px. Inputs: 8px. |
| **Glowing skill bars** | TechRadar radar-skill-bar uses accent color | Low | Keep accent only on active quadrant |
| **Glowing pills for status** | Status dots use box-shadow glow | Low | Remove glow; use solid color |
| **Sparkle icon as bullet point** | Experience line 61 | **High** | **Remove** |

### 🏠 Landing Pages & Heroes

| Sign | Location | Severity | Fix |
|------|----------|----------|-----|
| **Hero is split layout (good)** | Hero uses asymmetric split | ✅ Good | Keep |
| **Three CTAs in hero** | Email, LinkedIn, GitHub | Medium | One primary (Email), one secondary (GitHub), LinkedIn as quiet link |
| **Three buttons in hero actions** | Email, LinkedIn, GitHub all as buttons | Medium | Primary: Email. Secondary: GitHub. LinkedIn: quiet text link in footer |
| **Hero tagline could be sharper** | "Messy data in. Decisions out." | Low | Good but could be more specific to infra |
| **Live status text generic** | "25 services, 6 tiers, 5-min health checks" | Low | Add real-time: "18 healthy · 7 degraded · 5-min checks" |

### 🎨 Visuals

| Sign | Location | Severity | Fix |
|------|----------|----------|-----|
| **System Map is the hero visual (good)** | SystemMap in hero | ✅ Good | Keep; it's real product |
| **System Map is the only visual** | No other visuals on page | ✅ Good | Keep; "one visual where it helps" |
| **No decorative blobs/globs** | None found | ✅ Good | Keep clean |

### ⚡ Motion

| Sign | Location | Severity | Fix |
|------|----------|----------|-----|
| **Staggered entrance on everything** | Every section uses `initial={{opacity:0,y:20}}` | Medium | Reduce: only hero + one key section |
| **Stagger delays arbitrary** | `delay: i * 0.05`, `delay: i * 0.08` | Medium | Use 60ms stagger from scale |
| **Hover scale on project cards** | `whileHover={{ y: -4 }}` | Low | Keep subtle; ensure `prefers-reduced-motion` respected |
| **Staggered entrance on TechRadar** | Multiple sections with stagger | Medium | Reduce to one staggered section |
| **Transition-all on buttons** | `transition: all` on buttons | Medium | Use `transition-colors, transition-transform, transition-opacity` |

### 📱 Responsive / Mobile

| Sign | Location | Severity | Fix |
|------|----------|----------|-----|
| **Hero map on mobile** | SystemMap compact on mobile | ✅ Good | Verify touch targets 44×44px |
| **Project cards on mobile** | Masonry grid stacks | ✅ Good | Verify single column < 768px |
| **Touch targets** | Buttons 44×44px? | Unknown | Verify min-h-[44px] min-w-[44px] |

---

## 🎯 Direction (per unslop)

### Product
**Senior Data Analyst / AI Architect portfolio** — proves "ships production systems" via live infrastructure map (Manacitra), 7 production apps, 25 services, self-hosted infra.

### Character
**exact, infrastructural, a little warm**

Not "clean" or "modern" — those are template words. This portfolio is for engineers who recognize infrastructure craft.

### World
**Infrastructure room at 3am** — server racks, amber status lights, terminal glow, cable management, the hum of fans. Warm slate neutrals, amber/green accents, mono type.

### Moments
1. **Hero System Map** — the live infrastructure map is the one polished moment; rises from bottom edge, real data, real health
2. **Project card hover** - the one moment of richness on project cards (architecture preview on hover)

### Signature
**Live status dot** — the amber/green/red dot that appears on every service in Manacitra, in project cards, in TechRadar. One detail, used consistently.

---

## Fix Plan (Nine Passes, in Order)

### Pass 1: Spacing
- [ ] Enforce 4px grid everywhere (margins, padding, gaps, heights)
- [ ] Standardize card padding to 24px (space-6)
- [ ] Standardize section gap to 32px (space-8)
- [ ] Fix arbitrary transition delays (use 100ms/200ms/300ms scale)
- [ ] Fix card padding consistency (featured = compact = 24px)
- [ ] Align icon columns, label columns, number columns globally

### Pass 2: Color
- [ ] Differentiate TechRadar quadrant colors (Languages=blue, Infra=green, AI=amber, Tools=purple)
- [ ] Remove button glow (`shadow-glow` → surface step + hairline)
- [ ] Remove accent from badge backgrounds (neutral badges, accent only on primary actions)
- [ ] Tint neutral ramp toward "infrastructure world" (warm slate with amber undertone)
- [ ] Give featured cards subtle accent border or surface step
- [ ] Remove button glow shadows; use surface step + hairline for depth

### Pass 3: Icons
- [ ] **Remove Sparkle emoji from Experience highlights** (replace with `•` or line icon)
- [ ] Ensure all icons take text role color (secondary/muted), never own colors
- [ ] Standardize icon box width globally (32px)
- [ ] Remove decorative icons that add nothing (e.g., zap in AI quadrant if decorative)
- [ ] Standardize icon size: 14px for inline, 16px for standalone, 20px for hero

### Pass 4: Copy
- [ ] **Remove Sparkle emoji from Experience highlights** (replace with `•`)
- [ ] Sharpen hero tagline: "I build infrastructure that runs at 3am"
- [ ] Sharpen TechRadar subtitle: "23 languages, 7 infra tools, 5 AI skills, 5 ops tools"
- [ ] Sharpen Projects subtitle: "7 production apps, 25 services, 99.2% uptime"
- [ ] Sharpen live status: "18 healthy · 7 degraded · 5-min checks"
- [ ] Remove trailing periods from labels/buttons
- [ ] Add reference to metrics: "+12% vs last month" format

### Pass 5: Type
- [ ] Remove gradient text utility (`.gradient-accent`) entirely
- [ ] Reduce headline weight to 400-500; size for hierarchy
- [ ] Remove eyebrow labels (uppercase tracked) entirely or use sentence case
- [ ] Standardize weights: 400 body, 500 UI, 600 rare emphasis only
- [ ] Remove uppercase tracked labels; use sentence case
- [ ] Ensure `tabular-nums` on all numbers
- [ ] Remove italic for emphasis; use color or weight

### Pass 6: Layout
- [ ] Keep Hero asymmetric split (good)
- [ ] Reduce Hero CTAs: Primary (Email), Secondary (GitHub), LinkedIn as quiet link
- [ ] Masonry grid for projects (keep)
- [ ] Featured cards get architecture preview (keep)
- [ ] Reduce Hero CTAs to 2 (Email primary, GitHub secondary)
- [ ] Move LinkedIn to footer quiet link

### Pass 7: Details
- [ ] Nested radius: inner = outer - padding (min 4px)
- [ ] Counts/meta as quiet mono muted text (not glowing pills)
- [ ] Charts: one accent per chart, muted grid, mono labels
- [ ] Stat cards: label + big figure + change (no sparklines)
- [ ] Vary card sizes in masonry (featured wider)
- [ ] Active state: surface step + hairline (no gradient glow)
- [ ] Focus ring visible for keyboard users
- [ ] Signature detail: live status dot used consistently

### Pass 8: Visuals
- [ ] System Map as hero visual (keep)
- [ ] No decorative blobs/globs (verify)
- [ ] Project cards: architecture preview on hover (moment)
- [ ] TechRadar radar: one accent color (green) for active quadrant

### Pass 9: Motion
- [ ] Remove `transition-all` from buttons; use `transition-colors, transition-transform, transition-opacity`
- [ ] Remove `hover:scale` on cards; use `y: -2px` or color step
- [ ] One easing curve: `cubic-bezier(0.32, 0.72, 0, 1)`
- [ ] One entrance stagger: 60ms, only hero + one section
- [ ] Remove `transition-all` from all components
- [ ] Respect `prefers-reduced-motion` on all motion
- [ ] Remove `animate-pulse` / `animate-ping` if any (check)

---

## Template Check

> If you swapped the product name for another product's, would the screen still fit?

**Current risk: Medium.** The layout is distinctive (System Map hero), but the copy patterns ("Featured Work", "Technical Radar", "Experience") are generic. The System Map saves it, but the copy needs more product-specific nouns.

---

## Quick Wins (Do First)

1. **Remove Sparkle emoji from Experience** — highest impact, 1 line change
2. **Remove gradient text utility** — delete `.gradient-accent` from globals.css
3. **Differentiate TechRadar quadrant colors** — 4 lines in RADAR_QUADRANTS
4. **Remove button glow** — remove `shadow-glow` from `.btn-primary`
5. **Reduce Hero CTAs to 2** — Email (primary), GitHub (secondary)
6. **Remove Sparkle emoji from Experience highlights** — replace with `•`

---

## Files to Touch

| File | Passes |
|------|--------|
| `src/styles/globals.css` | 1, 2, 5, 9 |
| `src/components/Hero.tsx` | 1, 2, 4, 6, 9 |
| `src/components/TechRadar.tsx` | 2, 3, 4, 5, 9 |
| `src/components/Projects.tsx` | 1, 6, 7, 9 |
| `src/components/Experience.tsx` | 3, 4, 7 |
| `src/components/Footer.tsx` | 1, 4, 6 |
| `src/components/TechRadar.tsx` (RadarChart) | 2, 5 |
| `src/components/IconMap.tsx` | 3 |
| `src/styles/globals.css` (spacing tokens) | 1 |

---

## Checklist (per unslop)

- [ ] Direction written and every pass follows it
- [ ] Every spacing value on 4px grid, equal things equal sizes
- [ ] Icons, labels, numbers each in one aligned column
- [ ] One tinted neutral ramp, three text roles, one accent with contrast
- [ ] No hue gradients, gradient text, glows, colored shadows, color blobs
- [ ] No emoji in interface
- [ ] One icon set, one size, one stroke
- [ ] Type chosen for character, weights 400-600, no uppercase tracked labels
- [ ] Right-to-left: N/A
- [ ] No exclamation marks, no trailing periods on short strings
- [ ] Numbers in one format with tabular figures
- [ ] Nested radii add up
- [ ] Table row states read apart
- [ ] Buttons share control radius, no square corners
- [ ] Hero has real visual (System Map) with moment
- [ ] First screen composed as whole, no dead empty band
- [ ] No looping/bouncy motion, one easing curve
- [ ] Template check: swap product name → screen breaks (good)
- [ ] **Impeccable detect: clean**

---

*Generated per unslop by Damir Sokolovsky (@heydamir), CC BY 4.0*