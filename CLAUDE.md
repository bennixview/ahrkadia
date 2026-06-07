# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## ⚠️ IMPORTANT — Git workflow (mandatory)

**Never commit features directly to `main`.** Every feature or change must be
developed on its own **feature branch** and merged into `main` **via a Pull
Request** — not via a local fast-forward or direct push.

- Branch off `main`: `git checkout -b feature/<kurze-beschreibung>`
- Commit the work there, push the branch, and open a PR (`gh pr create`).
- `main` only ever advances through a merged PR.

This applies even to small changes. Deployment is automatic: GitHub Pages
rebuilds `main` on every merge, so unreviewed commits go straight to production.

**Merge a PR into `main` as soon as its CI is green (the build passes).** Every
PR runs the `CI` workflow (`.github/workflows/ci.yml`). When that check is
green, merge the PR (`gh pr merge <n> --merge --delete-branch`). Never merge
while checks are pending or failing, and never bypass them — a red build must be
fixed first.

## What this is

AHRKADIA — *Ein Solarpunk-Hof an der Ahr*: a browser-based pixel-art, turn-based
**energy-economy simulation** in a Solarpunk setting in the German Ahr valley.
You run the remote off-grid "Sonnenhof": **energy is the heart of the economy.**
You generate electricity (solar + wind, weather-dependent) into a battery, and
every AI-operated installation and every robot consumes energy. Too little energy
throttles the production lines and profits drop. Lines (vineyard/Spätburgunder,
forest, salmon, game, vegetables, bees, dairy) produce goods sold at the market
(with light Monkey-Island-style NPC dialogue) → reinvest in more panels/turbines/
batteries/robots/lines.

**Self-sufficiency (autarky) is the STARTING state, not the goal** — the farm sits
in a remote steep side-valley. The central progression is earning a **grid
connection (Netzanschluss)** once you produce enough surplus, then **selling
surplus electricity** — going from self-supplier to clean-energy exporter. There
is **no hard game-over** (Solarpunk optimism): setbacks instead of death, and
milestone/achievement-driven progress up to the capstone "Klimapositiver Hof"
(`winGame()`), after which play continues.

It is the **third sibling game** to KIPPO and BANNOCK and deliberately reuses
their proven architecture. All UI text and code comments are in **German**
(optimistic, playful tone) — match that when editing.

## Running

No build step, no dependencies, no package manager. Pure HTML/CSS/vanilla JS.

```sh
python3 -m http.server 8125   # then open http://localhost:8125
```

There are no automated tests; CI only checks JS syntax, asset presence, the
no-external-CDN guard, and that local references resolve.

## Architecture

Source files loaded by `index.html` in order (`scene.js`, then `audio.js`, then
`game.js`):

- **`game.js`** — all game logic. A single global mutable state object `S`
  (created by `newGame()`) is the source of truth. Data-driven: the `ANLAGEN`
  (energy installations), `LINIEN` (production lines), `ROBOTER`, `WETTER`,
  `EVENTS`, `MEILEN` (milestones) and `NPCS` constants at the top define all
  content; logic iterates over them. DOM is updated imperatively via the `$(id)`
  helper and a central `refresh()` that re-reads `S` and repaints every element
  plus the scene canvas.
- **`scene.js`** — a from-scratch pixel-art canvas renderer (`drawScene`,
  `drawTitle`, `drawMeilenstein`, `drawCapstone`, `drawMalfunction`). The `PAL`
  palette object holds every colour; `rectPx` is the pixel primitive; `jit` adds
  seeded jitter. `drawScene` reads `S` (never mutates) and draws a single
  Ahr-valley panorama that **grows** as you build (solar fields, wind turbines,
  vineyard terraces, salmon ponds, forest, greenhouse, robots, grid line…).
  Small internal resolution, CSS-upscaled with `image-rendering:pixelated`.
- **`audio.js`** — background music, generated procedurally with the Web Audio
  API (no files): a warm, cosy, optimistic tune in C-major with a lydian shimmer
  (raised F#), gentle triangle melody + arpeggio pad + sine bass, looping voices
  summing to 32 beats, lookahead scheduler. Self-contained IIFE exposing
  `window.AhrkadiaMusik` (`start`, `toggle`, `isEnabled`, `state`). Started from a
  user gesture (autoplay policy) in `startGame()`. Mute persists in
  `localStorage` under `ahrkadia-musik`.
- **`style.css`** — retro C64/NES look, scanlines, warm Solarpunk palette, the
  Press-Start-2P font self-hosted under `fonts/` (woff2 + OFL) via `@font-face` —
  deliberately **not** from the Google Fonts CDN (German GDPR). Do not
  reintroduce external font/CDN links.

`index.html` defines all DOM ids that `game.js` reads/writes — if you add a stat,
list or input, wire up the matching id in both files.

### Key game-loop concepts

- **Immediate actions** (`doBuild` for `ANLAGEN`, `doBuildLinie`, `doAusbau`,
  `doRepair`, `doBuyRobot`) apply to `S` instantly and call `refresh()`.
- **Energy model**: `genUsable()` = `min(solar+wind generation, wechselrichter
  throughput)`; available = that + battery. Consumption = robot draw + Σ line
  demands (each `eDemand × 1.4^(stufe-1)`). See `allocateEnergie` logic inside
  `endTurn()`: robots first, then lines by `LINIEN_PRIO` (salmon/dairy first —
  they take damage when unpowered); a partially powered line scales output by its
  energy fraction; surplus charges the battery, overflow is wasted off-grid or
  **sold** when grid-connected; deficit throttles off-grid or triggers (expensive)
  grid import when connected. The `wechselrichter` cap prevents "just spam solar".
- **`endTurn()`** (yearly): reset `S._` modifiers → apply weather → roll event →
  generate energy → gate consumption → produce per line (× energy × robot
  coverage × Erntebot bonus × weather/stress × defect × market price) → market
  dialogue → money (income − upkeep − repairs − grid import) → roll new defects
  (hit next year, giving a repair window) → grid feed-in income → autarky/surplus
  history → log → advance year/weather/prices → check milestones (may trigger
  capstone `winGame()`) or occasionally a market negotiation overlay.
- **Defects**: events or `rollDefekte()` set `S.linien[k].defekt`; a defective
  line outputs ×0.4 until repaired via the Linien-tab "Reparieren" button. The
  Wartungsbot lowers defect risk and halves repair cost.
- **Milestones** (`MEILEN`): `netzreif` (rolling surplus ≥40 kWh + ≥1 wind + ≥2
  battery) unlocks building the `trafo` (grid connection); the capstone
  `klimapositiv` calls `winGame()` but play continues (no game-over).

## Reference material

- `docs/AHRTAL.md` — verified Ahr-valley & Solarpunk grounding (Spätburgunder,
  slate terraces, Mayschoß co-op 1868, "Lachs 2000") with sources, and the
  explicit note that the 2021 flood is intentionally **not** referenced.
- Sister projects **KIPPO** and **BANNOCK** for the shared idioms (`$`, `intval`,
  `rectPx`, the `PAL` palette, weighted `rollEvent()`, the `refresh()` repaint and
  `setMeter`/overlay patterns).
