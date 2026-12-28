# No flashing (28 Dec 2026)

Mark, mail 28 Dec 2026 03:01 on the design-review preview: "Looks good, but flashes when locks turn? Very bad
for epileptics!" Then: "Daarna naar productie."

## What flashed

**The phone browser's tap highlight on the Kiezels tray.** Mobile Chrome (and Safari) lays a see-through blue or
grey box over whatever is tapped, unless the page sets `-webkit-tap-highlight-color: transparent`. Most controls
here had it off one by one; the Kiezels tray did not. On a phone a tap on the tray turns the group ("when
[b]locks turn"), so every turn laid the box over the whole tray: the tray went from luminance 0.74 to 0.56 in
one frame and faded back. Turning four times a second blinked half the screen four times a second.
WCAG 2.3.1 allows no more than three flashes in any second.

Measured with Chromium's own screencast on a 390×844 touch phone, every page, light and dark: per 8×8 block the
relative luminance per frame; a transition is a change of 0.1 or more from the last extreme with the darker side
under 0.8; a flash is two opposite transitions; the area is counted inside a 341×256 block scaled to the screen.

| | before | after |
|---|---|---|
| Kiezels, tapping the tray: flashes per second over a quarter of a block | 4 (fails) | 1 |
| Kiezels: most of the screen changing in one frame | 54% (the tray turning blue) | 1.6% (the pebbles) |
| tests/e2e/no-flash.spec.mjs: most of the tray changing in one frame | 99.4% | 2.5% |

Nothing else reached more than three flashes a second. The scanner also counts content that moves under a
finger (Schuifpuzzel's tiles sliding at the pace of the taps, Raadsel's story scrolling to the tapped answer);
that is motion at the player's own pace with no change of light, not a flash.

## What changed

- **No tap highlight anywhere**: `html { -webkit-tap-highlight-color: transparent; }` in klassiek.css (every
  Cortibo page) and style.css (Honeybomb, /embed, /about). Most controls show their own press (they sink); the rest change state or open a page at once.
- **A dialog fades its dimmed backdrop in** (0.24 s) instead of darkening the whole screen in one frame (the
  how-to card at a game's first visit, the menu, the unlock card); closing still lifts it at once. Like the
  cross-fade below, a comfort change: one opening is never three flashes a second. The card itself does not fade but rises 10 px:
  a card fading at the same time let the darkening show through it, a dip and a rise of its own.
- **Light and dark cross-fade** in Instellingen (the browser's view transition, 0.25 s) instead of turning the
  whole screen over in one frame.
- **Honeybomb**: the burning fuse's spark glows over 1.2 s (it flickered every 0.18 s, five times a second, on a
  small area); a found word's tiles rise to their colour and fall back (0.6 s) instead of jumping to it in one
  frame; the unused red "bad word" flash is gone (a non-word has had no flash since December); the /about demo
  lights a tile over 0.3 s instead of 0.1 s.
- **Legpuzzel**: a piece that lands glows softly once (brightness 1.07 over 0.5 s, was 1.18 over 0.35 s).
- **Reduced motion**: every new animation sits under `prefers-reduced-motion: no-preference`; the existing rules
  already stop every animation and transition on both sides (klassiek.css, style.css).

Left as it is: Honeybomb's swiped tiles take its orange-red (#e4572e, which WCAG's formula counts as saturated
red) while the finger is down; that is the selection itself, once per word, not a flash. Pressing a button sinks
it (0.08 s), motion only.

## Tests

- `tests/unit/no-flash.test.mjs`: no tap highlight on either side (and nothing gives it back); an endless
  animation that changes colour, opacity or brightness takes a second or more; no red and no brightness pulse
  over ±10% in any keyframes; Honeybomb's found-word pulse rises and falls; the backdrops fade in and the cards do
  not; reduced motion stops everything.
- `tests/e2e/no-flash.spec.mjs` (Chromium on a touch phone): turns the Kiezels group six times by taps while the
  screencast records, and fails when more than 20% of the tray changes its light by 0.1 or more in one frame.
