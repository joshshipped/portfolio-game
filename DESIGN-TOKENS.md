# Portfolio Design Tokens — extracted for the game

Read-only analysis of `../portfolio` (source: `src/index.css` theme block, `index.html`,
all components). This documents the LOOK for the game's level art and UI chrome —
no implementation was copied.

## Colors

| Role | Value | Where it appears |
|---|---|---|
| Background | `#0F0F0F` | body background, dark text on accent buttons |
| Surface | `rgba(255,255,255,0.03)` | card/panel fills (terminal card, project cards) |
| Line / hairline | `rgba(255,255,255,0.08)` | all borders: cards, ghost buttons, tag pills, section dividers, nav bottom border |
| Ink | `#F5F0E8` | primary text (warm off-white) |
| Ink muted | `rgba(245,240,232,0.62)` | secondary text, nav links, descriptions |
| Ink faint | `rgba(245,240,232,0.38)` | tertiary: footer, "Scroll" hint, terminal prompt, handles |
| Accent | `#FB923C` | orange — primary CTA fill, nav logo, active-nav underline, links, commit hashes (`accent/80`), separator dots |
| Accent tints | `accent/40` (avatar ring), `accent/50–60` (hover borders), `rgba(251,146,60,0.09)` (hero radial glow), `rgba(251,146,60,0.35)` (text selection) |
| Hover shadow | `0 20px 48px rgba(0,0,0,0.5)` | card lift on hover |

Accent discipline: orange is ≲10% of any view — it marks identity and action, never fills.

## Typography

| Role | Family | Size / weight | Notes |
|---|---|---|---|
| Display (h1) | Playfair Display (serif) | `clamp(3rem, 10vw, 5.75rem)`, 700 | line-height 1.08, letter-spacing −0.02em |
| Section headings (h2) | Playfair Display | 2.25rem → 3rem (sm), 700 | one accent-colored word per heading ("on camera.") |
| Card headings (h3) | Playfair Display | 1.5rem, 700 | |
| Body | DM Sans | 1rem–1.125rem (lg for lead paragraphs), 400 | line-height 1.65, muted color for secondary copy |
| Small / labels | DM Sans | 0.75–0.875rem | uppercase micro-labels with `tracking-[0.2em]` ("Scroll", "soon" pill) |
| Mono (terminal card) | monospace | 0.8rem, line-height 7/4 | git-log styling, accent hashes |

Buttons: DM Sans 600 (primary), 400–500 (ghost/links).

## Section structure

Single dark page, `max-w-5xl` centered content column, `px-6` gutters. Sections get
generous vertical padding (`py-20`–`py-36`). Fixed top nav (blurred `bg/85` + hairline
border once scrolled).

- **Hero** — full viewport height (`min-h-svh`), centered column: circular avatar
  (7–8rem, 2px `accent/40` ring) → giant Playfair headline "@josh.shipped" →
  one-line muted subtitle → two buttons side by side (solid accent + ghost).
  Subtle orange radial glow bleeding from the top edge. Tiny uppercase "Scroll"
  hint at the bottom.
- **About** — two-column grid (`1.1fr / 1fr`): heading + two muted paragraphs left,
  a rounded terminal-style card right (surface fill, hairline border, mono git log
  with orange commit hashes).
- **Projects** — heading row ("Shipped." + short muted intro right-aligned), then a
  2-column card grid, `gap-6`. Featured card spans both columns with a side-by-side
  image/text split. Cards: 16:10 screenshot on top, `p-7` text block below with
  h3, description, pill-shaped tag chips, accent text-links ("Watch the build →").
- **Skills** — quiet band: text line between two full-width hairline rules (`border-y`),
  centered, 1.5–1.875rem medium DM Sans, skills separated by orange middot `·`.
- **Contact** — left-aligned h2 "Say hi." + short muted line, then a wrapping row of
  ghost-button chips (icon + name + faint handle, `rounded-xl`, hairline border).
- **Footer** — hairline top border, centered faint small text.

## Signature visual elements

- **Hairline borders everywhere** — `1px rgba(255,255,255,0.08)` is THE structural
  line of the design; surfaces are barely-there white tints on near-black.
- **Rounded geometry** — cards `rounded-2xl` (1rem–1.25rem), buttons/chips `rounded-xl`
  (0.75rem), tag pills fully rounded.
- **Primary button** — solid `#FB923C` fill, `#0F0F0F` text, 600 weight,
  `px-7 py-3`; hover scales to 1.03, active 0.98.
- **Ghost button** — transparent, hairline border, muted text; hover: border →
  `accent/50`, text → ink.
- **Accent underline** — the active nav item gets a 1px orange underline (animated
  spring slide between items).
- **Hover behavior** — cards lift `y: −5` with a deep soft shadow; images inside
  zoom to 1.025 over 0.5s; everything eases out `[0.16, 1, 0.3, 1]`.
- **Entrances** — fade + 20–28px y-offset, 0.55–0.7s, staggered ~0.14s in groups.
- **Orange radial glow** — hero-only atmosphere: `radial-gradient(ellipse 80% 55%
  at 50% -10%, rgba(251,146,60,0.09), transparent)`.

## Translation notes for the game (platform art)

- Headline bars → thick `#F5F0E8` rectangles (Playfair headline silhouettes).
- Primary-button platforms → solid `#FB923C` rounded rects with `#0F0F0F` label.
- Ghost-button / chip platforms → `#0F0F0F` fill + 1px `rgba(255,255,255,0.08)`
  stroke (surface tint `rgba(255,255,255,0.03)` inside).
- Card platforms → large rounded rects, surface fill + hairline stroke.
- Skills band → two horizontal hairlines as a thin walkable rule.
- Keep orange ≲10% per zone; muted/faint ink tones for decorative "text lines".
