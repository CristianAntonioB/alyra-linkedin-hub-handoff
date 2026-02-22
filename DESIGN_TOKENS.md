# Design Token Enhancement Catalog

Cherry-picked visual patterns for enhancing the Alyra LinkedIn Marketing Hub UI. Each pattern includes ready-to-use code that **extends** the existing design system.

---

## 1. Noise Texture Overlay

Adds a subtle grain effect to eliminate flat, digital-looking backgrounds. Applied once to the page body.

### Add to `src/index.css`
```css
/* Noise overlay — subtle grain texture */
body::before {
  content: '';
  position: fixed;
  inset: 0;
  z-index: 9999;
  pointer-events: none;
  opacity: 0.04;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E");
  background-repeat: repeat;
}

@media (prefers-reduced-motion: reduce) {
  body::before { display: none; }
}
```

**Why it works:** The noise breaks up the smooth `linear-gradient(145deg, ...)` body background, adding a print-like tactile quality.

---

## 2. Magnetic Button Hover

Replaces the current `hover:opacity-90` on primary buttons with a physical "press-in" feel.

### Upgrade `btnPrimary` in `src/lib/utils.ts`
```
Current:  ... hover:opacity-90 shadow-sm hover:shadow-glow-brand transition-all duration-200
Enhanced: ... hover:scale-[1.03] active:scale-[0.98] shadow-sm hover:shadow-glow-brand transition-all duration-200 ease-[cubic-bezier(0.25,0.46,0.45,0.94)]
```

### Upgrade `btnSecondary` in `src/lib/utils.ts`
```
Current:  ... hover:bg-gray-50 hover:border-gray-300 shadow-sm transition-all duration-200
Enhanced: ... hover:bg-gray-50 hover:border-gray-300 hover:scale-[1.02] active:scale-[0.98] shadow-sm transition-all duration-200 ease-[cubic-bezier(0.25,0.46,0.45,0.94)]
```

**Why it works:** `scale(1.03)` is imperceptible visually but creates a "magnetic" tactile sensation. The `active:scale-[0.98]` gives click feedback. The cubic-bezier easing prevents the robotic feel of linear transitions.

---

## 3. Interactive Card Lift

Enhanced hover state for cards with lift + shadow escalation.

### Upgrade `cardBase` in `src/lib/utils.ts`
```
Current:  ... transition-all duration-200 hover:shadow-card-hover hover:border-gray-200
Enhanced: ... transition-all duration-200 hover:shadow-card-hover hover:border-gray-200 hover:-translate-y-0.5
```

**Why it works:** The 2px lift combined with the existing shadow-card-hover creates a subtle 3D elevation effect. Feels responsive without being distracting.

---

## 4. Enhanced Shadow System

Additional shadow tokens for more granular depth control.

### Add to `tailwind.config.js` → `boxShadow`
```js
// ADD these alongside existing shadows (don't remove any)
'card-sm': '0 1px 2px rgba(0,0,0,0.04)',
'card-md': '0 4px 12px rgba(0,0,0,0.06), 0 1px 4px rgba(0,0,0,0.04)',
'card-lg': '0 12px 32px rgba(0,0,0,0.08), 0 4px 12px rgba(0,0,0,0.04)',
'card-xl': '0 20px 48px rgba(0,0,0,0.10), 0 8px 20px rgba(0,0,0,0.05)',
'inner-soft': 'inset 0 1px 2px rgba(0,0,0,0.06)',
'glow-success': '0 0 16px rgba(34,197,94,0.12)',
'glow-warning': '0 0 16px rgba(234,179,8,0.12)',
'glow-danger': '0 0 16px rgba(239,68,68,0.12)',
```

**Usage:** `shadow-card-sm` for subtle inputs, `shadow-card-lg` for modals, status-specific glows for badges.

---

## 5. Staggered Entrance Animations

CSS-only staggered fade-in for lists of cards.

### Add keyframe to `tailwind.config.js` → `keyframes`
```js
'stagger-fade-in': {
  '0%': { opacity: '0', transform: 'translateY(12px)' },
  '100%': { opacity: '1', transform: 'translateY(0)' },
},
```

### Add animation to `tailwind.config.js` → `animation`
```js
'stagger-fade-in': 'stagger-fade-in 0.5s ease-out both',
```

### Usage in components
```tsx
{cards.map((card, i) => (
  <div
    key={card.id}
    className="animate-stagger-fade-in"
    style={{ animationDelay: `${i * 80}ms` }}
  >
    ...
  </div>
))}
```

### Add to reduced-motion block in `src/index.css`
```css
.animate-stagger-fade-in { animation: none !important; }
```

---

## 6. Focus Ring Polish

Replace default browser focus rings with branded, softer alternatives.

### Add to `src/index.css`
```css
/* Branded focus rings */
@layer utilities {
  .focus-ring {
    @apply focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/20 focus-visible:ring-offset-2 focus-visible:ring-offset-white;
  }
  .focus-ring-accent {
    @apply focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/20 focus-visible:ring-offset-2 focus-visible:ring-offset-white;
  }
}
```

**Usage:** Add `focus-ring` to buttons, inputs, links, and interactive elements.

---

## 7. Loading Skeleton Shimmer

Gradient shimmer animation for loading states.

### Add keyframe to `tailwind.config.js` → `keyframes`
```js
'shimmer': {
  '0%': { backgroundPosition: '-200% 0' },
  '100%': { backgroundPosition: '200% 0' },
},
```

### Add animation to `tailwind.config.js` → `animation`
```js
'shimmer': 'shimmer 1.5s ease-in-out infinite',
```

### Add utility to `src/index.css`
```css
@layer utilities {
  .skeleton {
    @apply bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 bg-[length:200%_100%] animate-shimmer rounded-lg;
  }
}
```

### Add to reduced-motion block in `src/index.css`
```css
.skeleton, .animate-shimmer { animation: none !important; }
```

**Usage:** `<div className="skeleton h-4 w-32" />` for text placeholders, `<div className="skeleton h-40 w-full" />` for card placeholders.

---

## 8. Status Badge Glow

Subtle colored glow behind status badges for active/important states.

### Usage pattern
```tsx
// For "at risk" or urgent items, add glow shadow matching badge color
<span className={cn(
  statusColors[status],
  isAtRisk && 'shadow-glow-warning'
)}>
  {status}
</span>
```

Requires the `glow-success`, `glow-warning`, `glow-danger` shadows from Enhancement #4.

---

## 9. Sidebar Active State Enhancement

Animated left-border accent for the active nav item.

### Concept
```tsx
// Current active state uses bg-gradient-brand-subtle
// Enhancement: add a left accent bar with transition
<div className={cn(
  'relative rounded-xl transition-all duration-200',
  isActive && 'bg-gradient-brand-subtle border border-primary-200/60'
)}>
  {isActive && (
    <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-gradient-brand rounded-full" />
  )}
  ...
</div>
```

---

## 10. Typography Accent Font (Optional — Requires User Approval)

Add a serif accent font for dashboard hero numbers and section titles. Creates visual contrast against the all-Inter current state.

### If approved, add to `index.html`
```html
<link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&display=swap" rel="stylesheet">
```

### Add to `tailwind.config.js` → `fontFamily`
```js
serif: ['DM Serif Display', 'Georgia', 'serif'],
```

### Usage
```tsx
// Dashboard stat numbers
<span className="font-serif text-4xl tracking-tight text-gray-900">1,247</span>
// Section headings
<h2 className="font-serif text-2xl text-gray-900">This Week's Performance</h2>
```

**Impact:** Immediately breaks the monotony of all-sans-serif typography. The contrast between Inter (body) and DM Serif Display (numbers/headings) signals editorial quality.

---

## Quick Reference: What Goes Where

| Enhancement | File(s) to modify |
|------------|-------------------|
| Noise overlay | `src/index.css` |
| Magnetic buttons | `src/lib/utils.ts` (btnPrimary, btnSecondary) |
| Card lift | `src/lib/utils.ts` (cardBase) |
| Shadow tokens | `tailwind.config.js` |
| Stagger animation | `tailwind.config.js` + `src/index.css` |
| Focus rings | `src/index.css` |
| Skeleton shimmer | `tailwind.config.js` + `src/index.css` |
| Badge glow | `tailwind.config.js` (uses glow shadows) |
| Sidebar accent | `src/components/layout/Sidebar.tsx` |
| Serif font | `index.html` + `tailwind.config.js` |
