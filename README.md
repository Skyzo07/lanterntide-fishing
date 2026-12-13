# Lanterntide — one pier, one glowing tide

[![make.fun competition](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Skyzo07/lanterntide-fishing/rank.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Skyzo07/lanterntide-fishing/reward.svg)](https://make.fun/c/best-fishing-game-20261213-1200)

A complete fishing game for the desktop browser, built for the
[make.fun best fishing game competition](https://make.fun/c/best-fishing-game-20261213-1200).
No build step, no network requests, no image or audio assets: the whole pier
is canvas paths and every sound is synthesised with WebAudio.

![A legendary fight at lantern dusk](screenshots/1-fight.jpg)

## How it plays

You keep a lantern-lit pier from dawn to dusk. Each day lasts about three and
a half minutes of fishing, under its own weather — silver rain, west wind,
low fog, or a moonlit tide when the water glows and legends stir.

- **Cast** — hold SPACE or the mouse to charge, release to throw. The dashed
  ring shows where the lure will land. A/D moves between the Lantern
  Shallows, the Reed Garden and the Deep Drop; W/S sets lure depth.
- **Hook** — a nibble teases first; when the bobber slams down and BITE!
  flashes, strike within a blink or the fish is gone.
- **Fight** — hold to reel, but the fish telegraphs and then surges. Keep
  reeling through a surge and line tension climbs into the red until it
  snaps; ease off too long and it runs to the deep and slips the hook.
- **Sell and upgrade** — sixteen invented species from Glassling Minnow to
  the Moonwake Leviathan, each with rarity, weight, length and a coin value.
  The pier shop sells your creel and upgrades rod, line, lure and creel
  across four tiers each.
- **The day's worth** — the catch log totals what the day has earned against
  its goal; at lantern dusk a summary closes the day and pays a pier bonus
  if the goal was met. Progress (coins, gear, records) saves locally.

Rare fish stir at first and last light, and fog or a moonlit tide tilts the
water toward epics and legendaries — timing and weather are part of the hunt.

## Controls

| Input | Action |
| --- | --- |
| Hold SPACE / mouse, release | Charge and cast; hold again to reel |
| SPACE / click on BITE | Hook the fish |
| A / D or ← / → | Change fishing spot |
| W / S or ↑ / ↓ | Lure depth |
| B | Pier shop (sell + upgrades) |
| L | Catch log |
| H / P / M | Help / pause / sound |
| Esc | Close panel or pause |

## Run it

```sh
node serve.ts          # serves game/ — open the printed local address
```

Or serve the `game/` folder with any static HTTP server and open
`game/index.html` in desktop Chrome. Everything it loads lives under `game/`.

## Layout

- `game/index.html` — the page; loads `game/src/main.js`
- `game/src/main.js` — game loop, fishing states, HUD, shop, log, day cycle
- `game/src/art.js` — canvas scenery: sky, hills, water, pier, angler, fish
- `game/src/data.js` — species, spots, weather, shop tiers, catch rolls
- `game/src/audio.js` — WebAudio synthesis: waves, casts, bites, coins
- `main.ts` — Node 22 hand-in: copies `game/` + `screenshots/`, writes the dossier
- `vendor/makefun-game.ts` — the kit's dossier builder, unchanged
- `screenshots/` — four real renders of the game (fight, cast, catch, shop)

## License

MIT — see [LICENSE](LICENSE).
