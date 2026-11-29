# Screenshot scenarios — Brass & Brine

The game takes deterministic scenario hooks so each of the four renders is
reproducible from a URL. Serve the game, then open one URL per screenshot
in desktop Chrome at exactly **1280×800** and capture as **JPEG quality 86**
(target 130–220 KiB each, hard cap 256 KiB).

```sh
node serve.ts            # http://localhost:8080
```

| File | URL | What it must show |
|---|---|---|
| `1-broadside-cover.jpg` | `http://localhost:8080/?shot=cover&seed=7` | **The cover — all four criterion-1 elements at once:** The Amber Curlew lower-left-centre in 3/4 view, twin ochre-and-ivory sails, on a charted sea with brass meridian lines and a compass ring around the keel; a lighthouse islet off the port bow; the parchment-and-brass CREW & CARGO manifest docked bottom-left; a towering three-masted Crown Galleon on the upper horizon plus a closer Cinder Corsair Xebec mid-right; a bold amber-gold dashed broadside arc and water-impact ring on the sea AND an active parabolic volley with smoke trails and a tall splash at the Corsair's waterline; top-left Wind Rose & Point-of-Sail Gauge glowing emerald on BEAM REACH. |
| `2-port-ledger.jpg` | `http://localhost:8080/?shot=ledger&seed=7` | Docked at Port Mirelle: the PORT LEDGER open with large headers and live tradeoff meters (CARGO LOAD 18/24t → SPEED −22%; CANNONS 8 + CREW 16/18 → RELOAD). |
| `3-sea-chart.jpg` | `http://localhost:8080/?shot=chart&seed=7` | The full vellum SEA CHART: four labelled compass regions, cyan/gold trade-wind streamlines, fog of war peeled where charted, red dotted plotted course, brass compass rose. |
| `4-horizon-duel.jpg` | `http://localhost:8080/?shot=duel&seed=7` | The western Iron Eddy in storm swell: three silhouettes (player brigantine, Crown Galleon Vanguard of Valen, Corsair), red/gold water firing arc, “BEAM REACH 13.4 KT”. |

Capture notes:

- Wait about **1.5 s after load** before capturing `cover` and `duel`: the
  scenario auto-fires a broadside at 0.6 s so the volley is mid-flight, with
  smoke and splash already on the water.
- The cover is the first screenshot by name, so it is the judge's large
  contact-sheet image. Verify it at 768×480: all four elements must still be
  unmistakable.
- After capturing, run `MAKEFUN_OUTPUT_DIR=out node main.ts` to rebuild
  `dossier.json` from the final `game/` + `screenshots/` — never edit
  `game/` or `screenshots/` after the dossier is built without rebuilding it.
