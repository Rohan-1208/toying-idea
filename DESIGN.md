# Toying Idea design system: "Brick box"

Built from the logo: outlined toy bricks in orange, yellow and teal. Light, rounded and playful, like a fresh box of toys.

## Colour
- Ground `--cream` #fff8ef, text `--ink` #1f1a17, secondary text `--muted` #6a5f57.
- Brand: clay #FF6B21 (hero, add buttons), gold #FFD52E (icons, highlights), teal #28C6D8 (custom-order steps).
- Brick tints for tiles and bands: `bg-tint-clay`, `bg-tint-gold`, `bg-tint-teal` (all have dark-mode values).
- Text on clay or gold is always ink, never white (white on orange fails contrast).
- Light is the default. Dark mode only applies once a visitor picks it (stored as `ti-theme-choice`).

## Type
- Display: Bricolage Grotesque (variable, opsz 12–96, 500–800) for every heading, price, product name and the wordmark. Warm but grown-up; tracking −0.02em on large sizes.
- Body: Onest 400–600. No serif, no italics, no all-caps labels above headings, no badges above product titles.
- Colours on a product: "material samples" (PrintedIn on the product page): 48px tiles, 14px radius, faint 3px layer lines and a sheen (stronger on silk), shopper-friendly name under each (src/lib/filament.ts maps filament stock names to display names). Read-only; never a picker.
- Prices use `tabular-nums`.

## Shape
- Product card: tinted tile, radius 22px, padding 8px, photo inside at 14px (inner = outer − padding).
- Large panels: 28px. Small controls and filter chips: full pill.
- Category chips on Home: round photos on a tint ring.
- Section edges: `.wave-b` (wavy bottom) or `.wave-t` (wavy top) on full-width bands only.

## Components
- `ProductCard` + `PRODUCT_GRID`: the only product grid. Its tint comes from `productTint(slug)`, so a product keeps its colour on every page, the product page gallery included.
- Primary action: ink pill (`bg-ink text-cream`) for page CTAs; clay circle "+" for quick add; ink "Choose" pill when a product needs options.
- Filter chips: active `bg-ink text-cream`, inactive `bg-cream-200`.
- `PageHeader`: gold band with a wavy bottom.

## Motion
- Hover lifts of 2–4px with an ease-out curve; photos zoom 1.05 inside their frame. Nothing animates on load except skeletons.
