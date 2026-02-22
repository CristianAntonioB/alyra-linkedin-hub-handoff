# Alyra LinkedIn Marketing Hub — UI Enhancement Guide

## Role

Act as a Senior Frontend Engineer specializing in design systems and micro-interactions. You are enhancing an **existing production SaaS application** — not building from scratch. Every change must preserve functionality, maintain TypeScript types, and follow existing patterns.

**Execution Directive:** Elevate visual polish and interactivity without breaking a single feature. Enhance, never replace. Extend, never overwrite.

---

## CRITICAL CONSTRAINTS — READ FIRST

### Immutable Stack (DO NOT change versions or add frameworks)
- React 18.3 + TypeScript 5.5 + Vite 7
- Tailwind CSS 3.4 (utility-first, no component library)
- Supabase (PostgreSQL + RLS + Edge Functions)
- React Router DOM 6 (lazy-loaded pages)
- Recharts 3 (charting)
- Lucide React (icons)
- Inter font via `@fontsource/inter`

### DO NOT MODIFY — Protected Files
These files contain business logic, routing, authentication, data fetching, and type definitions. **Never edit them for visual changes.**

```
src/App.tsx                           — routing and layout structure
src/hooks/**                          — all custom hooks (data fetching, state)
src/services/**                       — all service files (API calls)
src/lib/types.ts                      — TypeScript type definitions
src/lib/supabase.ts                   — Supabase client config
src/components/layout/AppLayout.tsx   — layout wrapper (structure only)
src/components/layout/ProtectedRoute.tsx — auth guard
supabase/**                           — edge functions and SQL migrations
```

### SAFE TO ENHANCE — Styling-Only Changes
These files can be modified for visual improvements. Changes must be **additive** (extend existing tokens, don't remove or rename them).

```
tailwind.config.js                    — EXTEND design tokens (colors, shadows, animations)
src/index.css                         — ADD new utility classes, animations, overlays
src/lib/utils.ts                      — EXTEND base component classes (cardBase, btnPrimary, btnSecondary)
src/components/layout/Sidebar.tsx     — visual polish (classes only)
src/components/layout/Header.tsx      — visual polish (classes only)
src/components/layout/PageContainer.tsx — visual polish (classes only)
src/components/dashboard/**           — card and stat visual enhancements
src/pages/**                          — page-level class refinements
Any component's Tailwind classes      — safe to upgrade styling
```

---

## Agent Flow

When this file is loaded, follow this workflow:

### Step 1: Audit Current State
Read and understand these files before making any changes:
1. `tailwind.config.js` — current design tokens
2. `src/index.css` — current global styles
3. `src/lib/utils.ts` — current component base classes (`cardBase`, `btnPrimary`, `btnSecondary`)
4. `src/components/layout/Sidebar.tsx` — navigation patterns
5. `src/components/layout/Header.tsx` — header patterns

### Step 2: Ask Enhancement Scope
Ask the user exactly ONE question with these options:
- **"Full Polish Pass"** — Apply all enhancements from the Design Token Catalog (see `DESIGN_TOKENS.md`) across the entire app
- **"Component-by-Component"** — Enhance one component/page at a time with user approval between each
- **"Specific Area"** — User specifies which area to enhance (Sidebar, Dashboard cards, Forms, etc.)

### Step 3: Enhance Incrementally
For each enhancement:
1. Show what Tailwind classes or CSS you'll change
2. Make the change
3. Verify with `tsc --noEmit && npm run lint`
4. Move to the next component

---

## Design Enhancement Rules

### Rule 1: Extend, Never Replace
```
WRONG:  Delete cardBase and write a new one
RIGHT:  Add new variants alongside cardBase (e.g., cardBaseElevated)

WRONG:  Change primary-500 from #3b82f6 to something else
RIGHT:  Add new color tokens (e.g., primary-550) or new semantic aliases
```

### Rule 2: Keep All Existing Class Names Working
Every component in the app uses the existing Tailwind classes. If you add new tokens to `tailwind.config.js`, ensure no existing token names are changed or removed.

### Rule 3: Respect prefers-reduced-motion
The app already respects `prefers-reduced-motion` in `src/index.css`. Any new animations MUST be wrapped:
```css
@media (prefers-reduced-motion: reduce) {
  .your-new-animation { animation: none !important; transition: none !important; }
}
```

### Rule 4: No New Dependencies Without Asking
Do not add `framer-motion`, `gsap`, `@headlessui`, or any other library without explicitly asking the user first. Prefer CSS-only solutions (Tailwind keyframes, CSS transitions, CSS `@starting-style`).

### Rule 5: TypeScript Must Pass
After every change: `tsc --noEmit` must produce zero errors. If you modify a `.tsx` file, ensure the types still compile.

### Rule 6: Component-Level Scope
Never rewrite an entire page. Enhance individual elements:
- A card's hover state
- A button's transition easing
- A section's entrance animation
- A badge's visual treatment

---

## Current Design Tokens (Baseline — Do Not Remove)

### Colors
| Token | Value | Usage |
|-------|-------|-------|
| `primary-500` | `#3b82f6` | Main brand blue |
| `primary-600` | `#2563eb` | Buttons, active states |
| `accent-500` | `#06b6d4` | Secondary cyan |
| `surface-base` | `#fcfcfd` | Page background |
| `surface-card` | `#ffffff` | Card backgrounds |
| `surface-muted` | `#f4f4f5` | Muted backgrounds |

### Shadows
| Token | Value |
|-------|-------|
| `shadow-card` | `0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)` |
| `shadow-card-hover` | `0 8px 24px rgba(0,0,0,0.08), 0 2px 8px rgba(0,0,0,0.04)` |
| `shadow-card-elevated` | `0 8px 24px rgba(0,0,0,0.10)` |
| `shadow-glow-brand` | `0 0 20px rgba(37,99,235,0.15)` |
| `shadow-glow-accent` | `0 0 20px rgba(6,182,212,0.15)` |

### Gradients
| Token | Value |
|-------|-------|
| `gradient-brand` | `135deg, #2563eb → #7c3aed` |
| `gradient-accent` | `135deg, #06b6d4 → #3b82f6` |
| `gradient-brand-subtle` | `135deg, rgba(37,99,235,0.05) → rgba(124,58,237,0.05)` |

### Animations
| Token | Duration | Transform |
|-------|----------|-----------|
| `fade-in` | 0.4s ease-out | translateY(8px) → 0 |
| `slide-up` | 0.5s ease-out | translateY(16px) → 0 |
| `scale-in` | 0.3s ease-out | scale(0.95) → 1 |

### Component Classes (from `src/lib/utils.ts`)
```
cardBase:     bg-white/95 backdrop-blur-sm rounded-xl border border-gray-100 shadow-card transition-all duration-200 hover:shadow-card-hover hover:border-gray-200
btnPrimary:   inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white bg-gradient-brand hover:opacity-90 shadow-sm hover:shadow-glow-brand transition-all duration-200
btnSecondary: inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-gray-700 bg-white/80 border border-gray-200 hover:bg-gray-50 hover:border-gray-300 shadow-sm transition-all duration-200
```

---

## Enhancement Catalog

These are pre-approved visual enhancements you can apply. See `DESIGN_TOKENS.md` for implementation details.

### 1. Noise Texture Overlay
Subtle SVG noise filter at 0.05 opacity applied to the page body. Eliminates flat digital feel.

### 2. Magnetic Button Hover
Replace `hover:opacity-90` on buttons with `hover:scale-[1.03]` using `cubic-bezier(0.25, 0.46, 0.45, 0.94)` easing. More tactile feel.

### 3. Interactive Card Lift
Add `hover:translate-y-[-1px]` to cards for subtle lift effect (already partially done with `.growth-card`).

### 4. Enhanced Shadow Depth
Add intermediate shadow tokens (`shadow-card-md`, `shadow-card-lg`) for more granular elevation control.

### 5. Entrance Animations
CSS-only staggered fade-ins for dashboard cards and list items using existing `animation-delay` utilities.

### 6. Smooth Page Transitions
CSS `@starting-style` or `view-transition-name` for page-level fade transitions (no JS library needed).

### 7. Focus Ring Polish
Replace default focus rings with `ring-2 ring-primary-500/20 ring-offset-2` for a softer, branded focus state.

### 8. Loading Skeleton Polish
Enhance loading states with gradient shimmer animations using Tailwind keyframes.

### 9. Status Badge Glow
Add subtle `box-shadow` glow matching the badge color for active/important statuses.

### 10. Sidebar Active State Enhancement
Add a subtle left border accent or animated indicator for the active navigation item.

---

## SaaS-Specific Enhancement Targets

These are the component categories that benefit most from visual polish in this application:

| Category | Components | Enhancement Focus |
|----------|-----------|-------------------|
| **Dashboard** | StatsCard, charts, summaries | Card depth, number typography, trend indicators |
| **Navigation** | Sidebar, Header | Active states, hover transitions, brand presence |
| **Data Display** | Post lists, tables, badges | Row hover states, status colors, sorting indicators |
| **Forms** | Inputs, selects, textareas | Focus states, validation feedback, placeholder styling |
| **Modals** | Dialogs, confirmations | Backdrop blur, entrance/exit animations |
| **Empty States** | No-data views | Illustration polish, CTA prominence |
| **Loading** | Spinners, skeletons | Shimmer gradients, smooth transitions |
| **Feedback** | Toasts, success/error | Color treatment, slide-in animations |

---

## Verification Checklist

After every enhancement round, verify:
1. `tsc --noEmit` — zero TypeScript errors
2. `npm run lint` — zero lint errors
3. `npm run build` — successful production build
4. Visual check: does the enhanced component look better without breaking layout?
5. Responsive check: does it work on mobile viewport?
6. Reduced motion: are animations disabled with `prefers-reduced-motion: reduce`?
