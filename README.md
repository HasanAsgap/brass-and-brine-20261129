# Brass &amp; Brine — a pirate game of The Sundial Reach

[![make.fun](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000)
[![rank](https://make.fun/badge/best-pirate-game-20261130-1000/HasanAsgap/brass-and-brine-20261129/rank.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000)
[![reward](https://make.fun/badge/best-pirate-game-20261130-1000/HasanAsgap/brass-and-brine-20261129/reward.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000)

Entry for the [make.fun bounty "Make the best pirate game"](https://make.fun/bounty/best-pirate-game-20261130-1000) ($100, 50 places paid).

## The game

You captain **The Amber Curlew**, a twin-masted brigantine, across **The Sundial Reach** — a four-quadrant archipelago split between the Meridian Crown (navy-and-gold), the Cinder Corsairs (vermilion-and-charcoal lateen raiders) and the Saffron Guild (ivory-and-teal). Two ways to win:

1. **Claim the Meridian Astrolabe** — sink the roaming three-masted Crown flagship **Vanguard of Valen** in the western storm reach.
2. **The Grand Charter** — amass 5,000 Doubloons and chart at least 6 landmarks across the four quadrants, then dock at Saltlantern Anchorage.

Lose your hull and the log reads *Lost at Sea*. The game loads straight onto the live ocean — no menu, the ship already under sail.

## What makes it a real pirate game

- **True wind.** A polar efficiency curve: in irons (0–35°) the sails luff and the ship barely creeps; close-hauled 0.68×; **beam reach 1.15×** — the fastest point of sail; broad reach 1.00×; dead run 0.82×. Regional currents: the steady WSW trade wind, gusty storm wind in the Iron Eddy, fluky air among the Cinder Shoals. Tacking is the only way to windward.
- **Cargo and crew trade against speed and guns.** One Displacement & Manning model: every ton costs 1.25% top speed and 0.7% turn; every gun costs 2.2% speed and needs a crew of one and a half; a skeleton crew reloads up to 80% slower. Live crew stances (Hands Aloft / Balanced / Run Out Guns / Patch & Pump), emergency jettison, a real ledger with buy-low-sell-dear ports.
- **A sea worth exploring in four directions.** Crown Lanes north (convoys, Fort Valen), Cinder Shoals east (wrecks to salvage, fast xebecs), Saffron Isles south (cheap saffron and rum, crew taverns), Iron Eddy west (storm swells, high-bounty patrols, the Vanguard). Chart Discovery peels the fog of war off the sea chart as you sail.
- **Feel.** The helm answers within 0.16 s; cannon fire is a staggered rolling ripple with recoil heel and camera shake; the aiming arc and the cannonballs share one ballistic solver, so shots land inside the glowing impact ring; the swell lifts and pitches the hulls but never steals the rudder.
- **Look.** A living nautical chart at golden hour: petrol-indigo troughs, emerald-cerulean swell, sunlit jade crests, antique-brass meridian lines and compass rings. Five procedural silhouettes — brigantine, lateen xebec, three-masted galleon, bellied fluyt, single-masted sloop — each told apart at a glance. All art, sound and names are original.

## Controls

| Input | Action |
|---|---|
| A / D or ← / → | Helm (rudder) |
| W / S or ↑ / ↓ | Sail steps: Furled · Battle Sails · Full Canvas |
| Mouse | Swing the cannon arc across the water |
| Click / Space | Fire a rolling broadside at the mouse |
| Q | Cycle ammunition: Round Shot · Chain Shot · Grapeshot |
| 1–4 | Crew stance |
| E | Dock at a port / salvage a wreck |
| J | Jettison cargo in an emergency |
| M / Tab | Nautical Sea Chart (click to drop a waypoint) |
| V | Mute the synthesised WebAudio |

## How it runs

`game/` is plain static files — `index.html` plus ES modules, no library, no network request, system fonts only. `main.ts` (Node 22, stdlib only) copies `game/` and `screenshots/` to `$MAKEFUN_OUTPUT_DIR` (or `/output`) and writes `dossier.json` with the vendored make.fun library.

```sh
node serve.ts            # play at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the dossier
```

## Screenshots

Four real renders of the game's own code (see `SHOTS.md` for the exact scenario URLs):

1. `1-broadside-cover.jpg` — the cover: The Amber Curlew under sail on a charted sea, crew &amp; cargo manifest, a Crown galleon on the horizon, a Corsair mid-right, and the broadside arc plus a live volley on the water.
2. `2-port-ledger.jpg` — docked at Port Mirelle, the ledger with live tradeoff meters.
3. `3-sea-chart.jpg` — the full vellum sea chart with fog of war and plotted course.
4. `4-horizon-duel.jpg` — a storm-swell duel in the Iron Eddy with three silhouettes.

## Structure

Sixteen focused modules under `game/src/`, one clear job each: `rng` (seeded randomness), `catalog` (factions, goods, ships, ports), `wind` (trade wind + polar curve), `ocean` (swell field), `archipelago` (islands, charting, fog), `ship` (displacement &amp; manning physics), `economy` (ledger, trade, shipyard), `controls` (keyboard + mouse), `combat` (shared ballistic solver), `ai` (raiders, patrols, flagship, traders), `audio` (synthesised WebAudio), `ship-art` (five procedural silhouettes), `camera` (2.5D horizon projection), `render` (scene, HUD, chart), `scenarios` (deterministic screenshot hooks), `game` (boot + loop).
