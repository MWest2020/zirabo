# Mockup brief: new Cortibo games (design round, 22 Dec 2026)

Static HTML mockups, no game logic. One responsive file per game: `design/new-games-2026-12/<id>.html`.

## Serving and looking
- A static server serves the worktree root `/home/agent/.worktrees/cortibo-newgames` at http://127.0.0.1:8812/
  (so a mockup is http://127.0.0.1:8812/design/new-games-2026-12/<id>.html).
- Link the real styles: `<link rel="stylesheet" href="/public/css/zirabo.css">` and `/public/css/klassiek.css`
  (fonts load from /public/fonts through fonts.css). Add your own `<style>` for the new board only.
- Use the real page structure of a Klassiek game so the platform's layout applies by itself: read
  `public/klassiek/sudoku/index.html` and `public/klassiek/schuifpuzzel/index.html` (header `.kl-top` with round
  back button, mark, serif name, timer pill, "?"; level switch `.kl-levels` with locked levels carrying the
  drawn lock; `<main>` with the framed `.kl-panel`; status line; tool row; the bar under the game). At 1280x800
  the existing `@media (min-width: 960px) and (min-aspect-ratio: 5/4)` rail puts the board left and the
  controls right: use it, don't reinvent it.
- Visual language: docs/design.md sections "Cortibo's own face", "Bazibo's craft in Cortibo's colours" and
  "The visual language: stage, rail and one family". Calm paper, dark ink, one colour per puzzle, everything
  pressable raised (`--z-raised`), quiet sunk cells for numbers, Newsreader serif for names/titles, Public
  Sans for everything you press. Never an emoji as an icon; draw icons as inline SVG.
- Each game gets its own colour triple as CSS custom properties in the mockup (`--z-<id>`, `-soft`, `-ink`,
  `-on`), defined for light (dark optional), AA (4.5:1) for text pairs, 3:1 for marks. Start hue given
  per game; adjust so it is distinct from the existing accents in `public/css/zirabo.css`.
- Each game needs a mark (small drawing for the header) and a home-tile illustration in the style of
  `public/img/marks.svg` / `public/js/klassiek/art.js`: drawn by us, two tones, simple.
- Show a believable mid-game state (not the start), with Dutch UI text (the platform's default language).
- **Concepts, not copies:** our own names and looks; never imitate a commercial product's look, name,
  pieces, colours or layout. Generic game names (schaak, dammen, backgammon, bagh-chal) are fine.

## Verify by eye
Screenshot every file at 390x844 (isMobile, hasTouch) and 1280x800 with Playwright, light theme, and LOOK at
the PNGs (Read tool) and fix what is off: nothing spilling, nothing clipped, page fits the window without
scrolling, board centred, rail aligned. Node modules are at `node_modules` in the worktree
(`import { chromium } from '@playwright/test'`; put any script inside the worktree's design folder so it
resolves). ALWAYS run browsers under a memory cap:
`systemd-run --user --scope -q -p MemoryMax=1500M node design/new-games-2026-12/shots.mjs` (from the worktree).
Write PNGs to `design/new-games-2026-12/shots/<id>-390.png` and `<id>-1280.png` (viewport size, not full page).
