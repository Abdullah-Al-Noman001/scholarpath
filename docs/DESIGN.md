# Design System — ScholarPath

## Direction
Calm, credible, encouraging. Trust + money context: clear hierarchy, generous whitespace, no cluttered gradients. One distinctive teal primary.

## Palette (tokens.css)
- Primary: `#0F766E` (teal 700) / hover `#115E59` / soft `#CCFBF1`
- Accent: `#D97706` (amber 600) for highlights/warnings
- Ink: `#132A2E` (headings), `#334E52` (body), `#4D686C` (muted, darkened for 4.5:1)
- Surface: `#F7FAFA` (bg), `#FFFFFF` (card), `#E6EEEE` (border)
- Status: success `#15803D`, warn `#B45309`, danger `#B91C1C`, info `#0369A1`
- Trust: High=success, Medium=amber, Low/Unverified=danger/muted
- Dark mode: inverted surfaces (`#0F1A1C` bg, `#162628` card, `#E6F2F1` text) via `[data-theme="dark"]`.

## Typography
- Headings: Georgia, serif. Body/UI: system UI font stack. No external font requests.
- Scale: 12/14/16/18/20/24/32/40px; base 16px; line-height 1.5 body, 1.2 headings.

## Spacing & layout
- 4px base scale: 4,8,12,16,24,32,48,64
- Radius: 6 (inputs), 10 (cards), 999 (pills)
- Shadows: soft sm/md; no heavy drop shadows
- Max content width 1200px; page padding 16/24/32 responsive

## Components
Buttons (primary/secondary/ghost/danger), inputs+labels+help+error, selects, textareas, cards, badges (status/trust), tabs, modal, toast (aria-live), progress bar, stepper, accordion, table, empty state, skeleton, stat card, chip.

## Accessibility
- Semantic landmarks, labels for every input, visible :focus-visible ring
- Contrast >= 4.5:1 for text; status never color-only (icon+text)
- Keyboard operable; modals trap focus; Esc closes
- `prefers-reduced-motion: reduce` disables transitions
- `aria-live="polite"` for toasts/chat

## Motion
- 150-220ms ease-out for hover/focus; 250ms for panel/modal. Respect reduced-motion.

## Components added (2026-12-07)
- **Modal** (`ui.js`): `confirmDialog`, `openModal`, `formModal` (validated form with inline errors tied by `aria-describedby`; keeps input after an error). Traps focus, closes on Esc, returns focus to the opener.
- **Status badge with icon** (`statusIcon`): inline SVG + text for Filled / Check / Missing / Document.
- **Segmented control** (`.segmented`) for List/Board; **board** (`.board`, horizontally scrollable columns).
- **Next-action card** (`.next-action`) on the dashboard; **app notice bar** (`.app-notice`) for storage problems.
- **CV preview** (`.cv-doc`, three template classes) and **bar charts** (`.chart-svg`, SVG with a table alternative).
- Touch targets are at least 44 px; toasts appear top-right so they never cover the chat button.
