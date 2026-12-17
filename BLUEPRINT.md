# STRADA Clone — Blueprint (clean-room)

## Goal
Free, MIT, single-page Three.js driving game matching the original STRADA —
Passo Sera feature list (60 features, see RESEARCH_ORIGINAL.md) as closely as
possible with **100% procedural, own-code** assets. No original `.bin`/`.car`
packs, no original JS, no copied SVG/logo, no copied photos. Three.js is
vendored locally (`vendor/three.module.min.js`, MIT) so the game works offline.

## Files
- `index.html` — canvas, HUD, loading screen, menus, touch controls.
- `style.css` — all UI styling (dark glass HUD, STRADA-style text wordmark).
- `core.js` — **pure logic, no DOM/Three dependency** (route math, sectors,
  car stats, physics step, input state, HUD formatting, quality presets).
  Unit-tested in Node (`tests/core.test.mjs`).
- `app.js` — Three.js scene, procedural world, car meshes, cameras, audio
  (WebAudio synth), menus, modes, ghost, race AI, photo mode, touch/gamepad.
- `vendor/three.module.min.js` — Three.js r160 (MIT, vendored).
- `tests/core.test.mjs` — node:test suite for core.js.
- `README.md`, `COMPARISON.md`, `RESEARCH_ORIGINAL.md`, `BLUEPRINT.md`.

## Route model (core.js)
- Route length 24,000 m. Centreline = parametric function `routePoint(s)`:
  heading angle integrates a sum of sines (gentle lake curves → tight forest
  switchbacks → valley sweep → pass hairpins → coast curves); elevation profile:
  lake 0 m → forest climb → San Luca 60 m → valley 180 m → pass peak 620 m at
  ~18 km → coast descent to sea level at 24 km. Deterministic, seeded.
- Sectors exactly as original: 0 Lago di Sera, 4000 Bosco Verde, 8000 San Luca,
  12000 Val di Rocca, 16000 Passo delle Aquile, 20000 Costa d'Oro, 24000 Punta
  Stella. Landmarks with s-positions + guidance lines (same wording family as
  original, own text).
- Tunnels at 10 s-ranges (Val di Rocca), viaducts/bridges at 11/10 ranges,
  waterfall at ~4.6 km, cable cars at ~17 km, observatory at ~17.5 km,
  lighthouse at 23.9 km, lake plane s<2 km, sea plane s>22 km.

## World building (app.js, all procedural)
- Road: ribbon geometry following centreline (sampled every 8 m), asphalt
  material + centre dashes + edge lines via canvas texture; guardrails as
  instanced boxes on outer curves; lamp posts instanced.
- Terrain: large displaced plane strips either side of road following the same
  height function + noise; distant Crinale ridge = ring of low-poly mountains.
- Trees: InstancedMesh cones+cylinders, density by quality preset; cypress
  sprays near Stella; rocks instanced dodecahedrons.
- Villages: procedural box houses with pitched roofs (San Luca, Costa d'Oro),
  church tower + fountain, harbour with boats (boxes), footbridge.
- Water: lake plane (reflective-ish MeshStandard, animated normal offset) at
  start; sea plane at end; waterfall = translucent plane + particles.
- Tunnels: tube segments (open cylinder arcs) with interior lights; bridges:
  elevated road deck + truss boxes over valley gaps.
- Cable cars: towers + moving gondola boxes on a line; observatory: dome
  (sphere half) + telescope cylinder; lighthouse: cylinder + rotating twin
  spotlights (SpotLights) + belvedere terrace.
- Sky: gradient dome shader + sun disc; Journey mode lerps sun elevation/
  colour with s; Afternoon/Sunset fixed. Fog + rain particle system (Points)
  when weather = Rain/Changing; rain reduces grip & visibility.

## Cars
- Procedural low-poly sports car from boxes/cylinders/torus (wheels): body,
  cabin glass, spoiler, headlights, mirrors; proportions differ per car
  (Strale shorter/classic, Falco wider/lower, Corsa mid). Paint = 8 exact
  colours from original list (names/hex are facts, not assets).
- Cockpit: dashboard box + steering wheel torus + dials (canvas texture with
  RPM/speed); per-car dial style (analogue/digital/mechanical via canvas).
- Physics (core.js `stepCar`): arcade — throttle accel scaled by power/weight,
  top speed per car, steering → lateral offset + yaw, grip scales lateral
  slide, Tour assist damps slide, Sport allows slide; off-road drag; handbrake
  locks rear; brake/reverse; damage on hard impact (speed loss + damage %,
  tyre wear accumulates, R repairs with +time in trial/race).

## Modes
- Free drive: traffic cars (procedural, oncoming + same direction), cruise V,
  bookmark (localStorage) on pause/quit, resume offered.
- Time trial: clock starts on first throttle; traffic/cruise off; impacts and
  R add +5 s; ghost = recorded best run (positions sampled 4 Hz, localStorage);
  sector times + gold faster sector; personal best saved.
- Road race: 5 named AI rivals (G. Serra, L. Riva, N. Bellini, M. Gallo,
  A. Costa) with per-driver pace + rubber-banding; position display; result
  screen with times.
- Scenic starts: Route menu lists 6 sectors + Punta Stella; start parked there.
- Private drive: NOT built — needs hosted server/WebRTC relay + host pass;
  menu entry explains this honestly (feature 36 = not yet).

## HUD / UI
- Speedometer mph (default) / km/h, RPM bar + gear, next landmark + distance,
  sector name, timer (trial/race), position (race), damage warning, minimap
  canvas (route polyline + car dot + sector ticks), messages/toasts.
- Loading screen: own text wordmark "STRADA" + "Passo Sera", 9 CSS-gradient
  photo plates cycling, boarding controls, load meter.
- Esc pause menu: Change car (garage), Route, Photo mode, Controls, Settings,
  Road race, Time trial, Free drive, Resume.
- Garage: 3 cars with exact stats, 8 paint swatches, prev/next.
- Settings: Video (quality 6, adaptive, frame limit), View (camera default,
  layout Full/Minimal, units mph/kmh), Sound (engine/music/SFX volumes),
  Assist (Tour/Sport), Gearbox (Auto/Paddles), Rival (Auto/Pace car/Off),
  Sky, Weather, Touch (thumb/button, pedal side, size).
- Photo mode (P): freeze, 7 cameras, drag orbit, wheel zoom, F aperture
  (depth-of-field approx via camera fov), G focus, Enter saves PNG.
- Quality presets change pixelRatio, tree count, shadow on/off, rain density,
  draw distance (Auto = adaptive by measured FPS).

## Input
- Keyboard map exactly as original; gamepad polling (standard mapping);
  touch: steering wheel drag + pedals (thumb mode) or left/right buttons,
  pedal side swap, size/travel sliders; look Q/E/B (camera yaw offset).

## Audio (WebAudio, all synthesized — no audio files)
- Engine: 2 oscillators (saw + square sub) pitch by RPM, per-car timbre;
  wind noise (filtered noise by speed); skid noise on slide; impact thud;
  rain noise loop when raining.
- Music: 2 generative loops (Afterglow = slow pads; Highline = arpeggio),
  N switches, M mutes, volume sliders.

## Testing
- `node --check` on core.js/app.js; `node tests/core.test.mjs` (route length,
  sectors, car stats, physics, HUD formatting, presets, key handling).
- Serve via `python3 -m http.server`, verify no console errors by loading in
  a headless check (node fetch of files + syntax checks; WebGL render itself
  is marked "not yet tested" on real GPU — see README).
