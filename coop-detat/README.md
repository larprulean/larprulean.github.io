# Coop d'État

A lane-defence strategy game for the mouse, made for a 16:9 screen. Five birds hold their home against a gang of evil carrots.

Open `index.html` in a browser. There is nothing to install or build.

## Controls

| Input | Action |
| --- | --- |
| Click or drag a card | Place a bird |
| Right-click or Esc | Put the card back |
| Click a glint | Collect it (hold and sweep works too) |
| Click a glowing bird | Use its power |
| Whistle or R | Send a bird home for a small refund |
| 1 to 5 | Pick a card |
| F | Fast forward |
| Space or Esc | Pause |

## Files

- `js/sim.js` has all the rules and numbers (costs, health, waves) and no drawing.
- `js/art.js` draws the characters, `js/scene.js` the backgrounds, `js/audio.js` makes the sound and music.
- `js/main.js` has rendering, effects, input and menus.
- `js/bots.js` has the automatic players.

## Tests

`node tools/playtest.js 40` lets bots play every level many times and prints win rates.
`node tools/uitest.js` plays the real page in Chromium (needs Playwright).

Fonts: Lilita One and Baloo 2, both under the SIL Open Font License (see `fonts/`).
