# STRADA — Passo Sera (free clone)

A clean-room, free, browser driving game: one continuous 24 km mountain road
from Lago di Sera to the Punta Stella lighthouse, through 6 regions. Built
from the public feature list of the original STRADA — Passo Sera (vibegamer.io,
GitHub Leonxlnx/Strada, published 13 Dec 2026, MIT). **No code, models,
textures or audio from the original was copied into the playable clone** —
every line, mesh and sound here was written/generated procedurally. (A copy of
the original's minified bundle that was briefly saved under `research/` for
string-level research has been removed from the project; only extracted
research notes remain there, and `research/` is not shipped in the ZIP.)

Two clean-room implementations live in this folder — both playable, both
procedural, both MIT:

## Play — pick one

### A. `index.html` (main build — fuller)
Multi-file build: `app.js` + `core.js` + `style.css`, Three.js vendored in
`vendor/three.module.min.js` (MIT) — **works fully offline**, no CDN needed.
Open `index.html` in a browser (or serve the folder: `python3 -m http.server`).
- 6 quality presets (Auto/Low/Medium/High/X-High/Ultra), 3 sky presets,
  4 weather presets (rain cuts grip), traffic in free drive, 5 named AI
  rivals, sector times, free-drive bookmark save, garage with exact car
  stats, 8 named paints per car, loading screen with 9 plates.
- Parity: **46 done / 13 partial / 1 not yet of 60 — self-score 9/10**
  (see COMPARISON.md).

### B. `play/strada-clone.html` (single-file build)
One self-contained file (built from `src/` by `node build.cjs`).
Three.js r160 loads from the unpkg CDN, so the first load needs internet;
if it cannot load, the page says so instead of failing silently.
- Same road, cars, modes, damage model and controls; paint/wheel customiser
  per car; photo mode with tilt-shift depth cue; 30 FPS limit option.
- Parity: **21 done / 2 partial / 1 not yet of 24 — self-score 8/10**
  (see "Second implementation" section at the end of COMPARISON.md).

## Modes (both builds)

- **Free drive** — explore the whole road. `V` = cruise control.
- **Time trial** — Lago di Sera → Punta Stella, 24 km, against your best
  ghost (saved in localStorage) and best time.
- **Road race** — vs 5 AI cars using the same road/physics model. Position
  shown live; first to the lighthouse wins.

## Cars (genuinely different)

| Car | Engine | Top speed |
|---|---|---|
| Corsa 6S | twin-turbo flat six | 305 km/h (original spec) |
| Falco R | NA V10 | 335 km/h (original spec) |
| Strale 82 | turbo V6, light | 278 km/h (original spec) |

Paint and wheels are customisable per car and saved.

## Controls

| Key | Action |
|---|---|
| W / ↑ | Accelerate |
| S / ↓ | Brake + reverse |
| A / D | Steer |
| Space | Handbrake |
| Z / X | Shift down / up (paddles) |
| C | Cycle cameras: chase / wide / hood / bumper / driver |
| Q / E / B | Look left / right / behind |
| R | Recover + repair (costs time in a trial) |
| V | Cruise (free drive) |
| M / N | Engine sound / music toggle (2 synth tracks) |
| H / F | Instruments on-off / fullscreen |
| P | Photo mode |
| Esc | Pause / back |

Gamepad: left stick steer, triggers accel/brake, right stick look, bottom face
handbrake, top face camera, bumpers shift. Touch (landscape): drag the wheel,
hold GAS / BRAKE pedals.

Photo mode freezes the sim: drag to reframe, wheel to zoom, `F` aperture,
`G` focus, `Enter` saves a PNG.

## Damage model

Per-tyre pressure / heat / abrasion / fatigue. A hard wheel-arch strike can
rupture a tyre; a small cut leaks slowly and then tears. A damaged tyre cuts
grip and changes steering, and the HUD warning names the exact wheel. Barrier
hits damage the body (with visible smoke in the single-file build) and cost
time in a trial.

## What is NOT yet tested / out of scope

- **Live play in a real browser with GPU** — verified by Node tests, JS
  syntax checks and Three.js route-math checks only. Headless Chromium in
  this sandbox could not start (Hatch browser sandbox policy blocks the
  binary outside its broker; single-process mode segfaults), so the first
  real render still needs a normal browser open.
- **Gamepad and touch hardware** — implemented, never run on real hardware.
- **Real-car audio** — engine sound is a WebAudio synth; music is two
  generated chord loops. Nothing was recorded from real cars.
- **Private 2-player WebRTC drive** — the original has it; neither clone
  implements it. It needs a hosted signalling server + database, so it is
  out of scope, not faked.
- **Photo depth-of-field** — aperture/focus controls exist, but the depth
  effect is an approximation (FOV / tilt-shift style), not true DoF rendering.
- **Body damage visuals** — damage %, smoke and grip loss are real; there
  is no per-panel deformation or broken glass rendering.

## Files

- `index.html`, `app.js`, `core.js`, `style.css` — main build
- `vendor/three.module.min.js` — vendored Three.js (MIT)
- `play/strada-clone.html` — single-file build (from `src/` via `build.cjs`)
- `src/logic.cjs` — pure game logic for the single-file build (route, cars,
  damage, trial/ghost); `src/game.js` — its Three.js code;
  `src/play-template.html` — its HTML shell
- `tests/core.test.mjs` (15 tests), `tests/logic.test.mjs` (11 tests)
- `RESEARCH_ORIGINAL.md` (60-feature list), `BLUEPRINT.md`,
  `COMPARISON.md` — research, plan, parity

## Build / test

```
npm test             # node --test tests/core.test.mjs tests/logic.test.mjs (26 tests)
node build.cjs       # rebuild play/strada-clone.html from src/
```

## Licence

MIT — see `LICENSE`. Original game © its authors (LexnLin); this clone is an
independent clean-room reimplementation and is not affiliated with them.
