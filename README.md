# portfolio-game — The Playable Portfolio

The @josh.shipped portfolio as a tiny canvas platformer. How the thing actually
works lives in [`docs/how-it-works.md`](docs/how-it-works.md); the extracted visual tokens in
[`DESIGN-TOKENS.md`](DESIGN-TOKENS.md).

Five zones, one per portfolio section: **Hero → About → Projects → Skills →
Contact**. Falling off a zone's bottom is the way forward — the camera pans and
the fall continues exactly where it entered (no teleport). Only falling out of
the last zone restarts the run at the hero spawn. Platforms are the sections'
real UI elements (headings, terminal git-log card, project cards with real
screenshots, skill words, social chips) plus small hairline steps so every
jump is makeable.

## Commands

```sh
npm install
npm run dev      # dev server
npm run build    # typecheck + production build
```

## Architecture

- **React is only the shell** — landing screen, skip link, touch buttons. The game
  loop lives in `src/game/game.ts`, outside the React render cycle.
- **Fixed timestep**: 60 Hz physics via accumulator, rendering per rAF.
- **AABB collision**, resolved per axis (`src/game/physics.ts`).
- **Level geometry is plain data** (`src/game/level.ts`) — platforms imitate the
  portfolio's UI (headline bars, buttons, cards), never real DOM elements.
- **Game feel tunables** in one place: `src/game/constants.ts` (coyote time,
  jump buffer, gravity multiplier, …).
- Sprites: `public/sprites/` (sheet + frame/animation data from the asset pack).
- `public/avatar.png` (hero avatar) and `public/screenshots/*` (project cards)
  are copies of the portfolio's assets; the game falls back to plain surfaces
  if any of them are missing.

## Before shipping

- Set `PORTFOLIO_URL` in `src/game/constants.ts` to the deployed portfolio
  (marked `TODO(ship-blocker)` there).
- `/public/og-preview.png` exists (1200×630 hero-zone shot); regenerate it if
  the hero zone's look changes before launch.
