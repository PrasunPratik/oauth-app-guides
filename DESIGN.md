# OAuth Guides: UI design

Keep this look for all new screens. Do not invent new colours, fonts or component styles.
Tokens live in `app/globals.css`; reusable pieces in `components/`.

## Colour
| Token | Value | Use |
|---|---|---|
| background / card | `#ffffff` | page and cards |
| foreground | `#0a0a0a` | text, black buttons (`bg-neutral-950`) |
| muted | `#737373` (`text-neutral-500`) | secondary text |
| border | `#e5e5e5` | card and field borders |
| primary | `#0038d8` | the one strong colour: main buttons, links, focus, step labels |

Meaning colours (soft tint + darker text, e.g. `bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200`):
- emerald: easy, tested, done, no review
- amber: medium, blockers, waits, optional review
- red: hard, review required
- violet: anything about agents / AI tools ("Agent", Demo, Connect your agent)
- sky: sourced evidence; neutral grey: unverified

## Type
- Font: Poppins (400, 500, 600, 700) via `next/font`, used for everything.
- Hero H1: `text-4xl sm:text-[3.4rem] font-semibold tracking-tight`, key phrase in a primary gradient (`from-[#0038d8] to-[#5b8cff]`).
- Eyebrow: `text-xs font-semibold uppercase tracking-[0.2em] text-primary`.
- Page H1: `text-3xl/4xl font-semibold tracking-tight`; section H2: `text-xl font-semibold`.
- Body `text-sm`/`text-base` in neutral-600/700. Nothing below 11px.

## Shape and layout
- Cards: `rounded-2xl border border-border bg-card p-5 shadow-sm`; panels `rounded-xl`.
- Chips and pills: `rounded-full px-3 py-1.5 text-sm font-medium`; filter chips grey, active one black.
- Buttons: primary `rounded-lg bg-primary text-white font-semibold`, black `bg-neutral-950`, secondary `border border-border`.
- Inputs: `h-10 rounded-lg border border-border`, focus = primary border (no outer ring).
- Hero background: `.grid-bg` (48px grid + soft blue glow top right).
- Max width `max-w-5xl` (pages) / `max-w-6xl` (home); `px-6`.
- Header: black "O" square logo + "OAuth Guides", plain text links on the right.
- Mobile: tap targets at least 32px (`min-h-8`/`min-h-10`), no visible scrollbars (`.no-scrollbar`), no sideways scroll.

## Components to reuse
`DifficultyBadge`, `EvidenceTag`, `WhoIcon` (ui.tsx) · `Logo` · `Tabs` · `StepPlayer` · `CopyField` (ConnectStep.tsx) ·
`GenerateBox` (search + live progress) · `Library` tiles and shelves · `MockShot` (example screen) · Panel/Big (guide page).

## Tone
Short, plain words. Few words per element. Label anything simulated as "Demo".
