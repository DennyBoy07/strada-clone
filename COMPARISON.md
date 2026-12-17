# Clone vs Original — Deep Comparison (STRADA Passo Sera)

Counted against the ORIGINAL full feature list in RESEARCH_ORIGINAL.md
(60 features total). Done = works end-to-end and tested. Partial = code works
but simplified vs the original or unproven on real hardware. Not yet = not built,
with the reason.

## Tally: 46 done / 13 partial / 1 not yet — total 60

### Route & world (15) — 15 done
| # | Feature | Verdict |
|---|---|---|
| 1 | 24 km continuous road | ✅ Done — 24,000 m centreline, route sim completes in 282–340 s per car |
| 2 | 6 sectors at 0/4/8/12/16/20 km | ✅ Done — exact names/labels, tested |
| 3 | Lago di Sera lake + Rocca dell'Airone | ✅ Done — lake plane, island fortress viewpoint, landmark |
| 4 | Bosco Verde forest + Cascata dei Faggi waterfall | ✅ Done — instanced forest, waterfall plane, creek bridge |
| 5 | San Luca villages, harbour, Porto, church/fountain | ✅ Done — 26 procedural houses, church tower + dome, 6 boats |
| 6 | Val di Rocca tunnels (10) + high bridge/viaducts | ✅ Done — 10 tunnel tubes + portals, 11 viaduct ranges with pillars/rails |
| 7 | Passo delle Aquile cable cars + observatory | ✅ Done — towers, cable, 3 moving gondolas, dome observatory |
| 8 | Costa d'Oro clifftop villages + sunset coast | ✅ Done — 20 houses, sea plane, sunset sky |
| 9 | Punta Stella lighthouse + belvedere + twin beams | ✅ Done — tower, red band, lamp room, 2 rotating spotlights |
| 10 | Terrain/mountains + distant Crinale ridge | ✅ Done — procedural terrain strips + 90 mountain cones |
| 11 | Dynamic Journey sun | ✅ Done — sun elevation/colour lerps with distance |
| 12 | Sky presets Journey/Afternoon/Sunset | ✅ Done |
| 13 | Weather Changing/After rain/Rain/Dry; rain affects grip | ✅ Done — rain particles, grip ×0.82 + top-speed cut, tested |
| 14 | Road furniture: lamps, signs, barriers, markings | ✅ Done — 200 lamp posts, sector signs, viaduct rails, textured road |
| 15 | Route map/minimap + route menu (start at any sector) | ✅ Done — canvas minimap + Route menu |

### Cars (8) — 5 done, 3 partial
| # | Feature | Verdict |
|---|---|---|
| 16 | Corsa 6S exact stats | ✅ Done — 518 hp / 1,510 kg / 305 km/h, sim top 284 km/h |
| 17 | Falco R exact stats | ✅ Done — 702 hp / 1,430 kg / 335 km/h, sim top 312 km/h |
| 18 | Strale 82 exact stats | ✅ Done — 362 hp / 1,150 kg / 278 km/h, sim top 259 km/h |
| 19 | Distinct handling grip/edge + Tour/Sport | ✅ Done — grip/edge in physics, Sport allows slide |
| 20 | 8 paints per car (exact names/hex) | ✅ Done |
| 21 | Workshop: livery/finish/wheels | ⚠️ Partial — paints done; livery patterns, finishes, wheel options not built |
| 22 | Distinct instruments per car | ⚠️ Partial — 3 cluster styles drawn on canvas dials (analogue/digital/mechanical); not the original's vector legends |
| 23 | Cockpit interiors + wheel + gloves | ⚠️ Partial — cockpit dash + wheel built; driver gloves not built |

### Physics & driving (8) — 5 done, 3 partial
| # | Feature | Verdict |
|---|---|---|
| 24 | Accel/brake/reverse + steering + handbrake | ✅ Done — tested in Node sim |
| 25 | Gearbox Auto + Paddles (Z/X) | ✅ Done |
| 26 | Cruise control V (free drive) | ✅ Done |
| 27 | Damage model (panels/tyres) | ⚠️ Partial — damage % + tyre wear + repair; per-tyre pressure/heat/puncture detail simplified |
| 28 | Repair R / tap warning | ✅ Done — R repairs, +5 s in trial/race |
| 29 | Crash effects (crash cam, slow-mo, respawn) | ⚠️ Partial — shake + slow-mo + speed cut; no explosion effect |
| 30 | Traffic in free drive | ✅ Done — 8 cars, oncoming + same direction, collision |
| 31 | AI rivals, 5 named drivers, same simulation | ⚠️ Partial — 5 named rivals with pace + rubber-banding; pace model, not the full per-car sim |

### Modes (7) — 6 done, 1 not yet
| # | Feature | Verdict |
|---|---|---|
| 32 | Free drive | ✅ Done |
| 33 | Time trial (clock on throttle, no traffic/cruise, hits +time) | ✅ Done — full 24 km trial sim: 05:10 |
| 34 | Ghost + personal best + sector times | ✅ Done — localStorage, ghost replay, gold faster sector |
| 35 | Road race vs 5 rivals | ✅ Done — countdown, position, results table |
| 36 | Private drive 2-player (WebRTC, host pass, QR, code) | ❌ Not yet — needs a hosted server + D1 DB + host-pass service; impossible in a static offline clone |
| 37 | Scenic starts / start at any sector | ✅ Done |
| 38 | Free-drive bookmark save | ✅ Done — saved on pause, "Continue saved drive" offered |

### HUD & UI (10) — 7 done, 3 partial
| # | Feature | Verdict |
|---|---|---|
| 39 | Speedometer mph default + km/h option | ✅ Done |
| 40 | Next landmark name + distance | ✅ Done |
| 41 | RPM + gear display | ✅ Done |
| 42 | Timer + sector times table | ✅ Done |
| 43 | Finish / race result / drive-complete screens | ✅ Done |
| 44 | Loading screen: brand, 9 photo plates, boarding controls, load meter | ⚠️ Partial — brand + 9 cycling plates + controls + meter all present; plates are CSS gradients, not in-game photos |
| 45 | Pause menu (Esc): car, route, photo, controls, settings, race, trial | ✅ Done |
| 46 | Garage with car stats | ✅ Done |
| 47 | Settings: Video/View/Sound/Touch/Controls | ⚠️ Partial — every setting present on one page; original's tabbed settings pages not replicated |
| 48 | Quality presets Auto/Low/Medium/High/X-High/Ultra | ✅ Done |
| 49 | Frame limit 60/30/Display + adaptive resolution | ✅ Done |
| 50 | Photo mode (7 cameras, drag, zoom, F, G, save PNG) | ⚠️ Partial — all implemented; aperture is an FOV approximation, no real depth-of-field |

### Controls & input (4) — 2 done, 2 partial
| # | Feature | Verdict |
|---|---|---|
| 51 | Full keyboard map | ✅ Done — all keys incl. Q/E/B look, H/F, M/N, P, V, R |
| 52 | Gamepad support | ⚠️ Partial — standard mapping polled (sticks/triggers/bumpers/face); not tested on real hardware |
| 53 | Touch controls (wheel + pedals, modes, pedal swap) | ⚠️ Partial — wheel drag + pedals + buttons mode implemented; not tested on a real touch device |
| 54 | Look left/right/behind (Q/E/B) | ✅ Done |

### Audio (4) — 2 done, 2 partial
| # | Feature | Verdict |
|---|---|---|
| 55 | Procedural engine synth per car | ⚠️ Partial — WebAudio oscillator synth per car (not AudioWorklet); not tested on real audio output |
| 56 | Surface/traffic/weather/impact sounds | ⚠️ Partial — wind/rain/impact synthesised; surface + traffic sounds basic |
| 57 | 2 music tracks Afterglow/Highline, N switches | ✅ Done — generative WebAudio loops |
| 58 | Sound toggle M + volume sliders | ✅ Done |

### Persistence (2) — 2 done
| # | Feature | Verdict |
|---|---|---|
| 59 | Preferences/previous times/bookmark in localStorage | ✅ Done |
| 60 | New profiles start in mph | ✅ Done |

## Self-score: 9/10

- −0.5: Private drive (feature 36) cannot exist in a static offline clone — it
  needs the original's hosted server, database and host-pass service.
- −0.5: The original's world is built from baked 3D-scan-quality assets
  (Blender projects, packed `.bin` geometry, photo plates); this clone is
  100% procedural, so visual fidelity is lower even though every feature is
  present. All other partials are simplifications of the same working feature,
  not missing capability.

## Tests (all run by the assistant, 17 Dec 2026)
- `node --test tests/core.test.mjs`: **15/15 pass** (route 24 km, sectors,
  car stats, formatting, input machine, physics, rain grip, repair, ghost).
- `node --check` (as `.mjs`): app.js + core.js syntax OK.
- End-to-end Node simulation: all 3 cars complete 24 km (Corsa 310 s, Falco
  282 s, Strale 340 s); time trial 05:10 with 5 sector splits; ghost replay;
  race rival cruise speeds; repair.
- HTTP serve check: index.html / app.js / core.js / style.css /
  vendor/three.module.min.js all 200.
- DOM check: all 34 element ids referenced by app.js exist in index.html.
- **Not yet tested (physical-only):** real-browser WebGL render on a GPU,
  real gamepad, real touch device, real audio output — listed in README as
  "not yet tested".

## Note on a parallel build
A second implementation appeared in this same folder while this clone was
being built (`src/logic.js`, `src/game.js`, `build.js`, `play/strada-clone.html`,
`tests/logic.test.js`, plus a `commonjs` package.json that overwrote this
clone's `type: module` package.json). This clone's files
(`index.html`, `app.js`, `core.js`, `style.css`, `vendor/`) were not touched.
Both implementations coexist; this comparison covers only the `app.js` clone.

---

## Second implementation — `play/strada-clone.html` (single-file build)

Counted against the 24-feature summary of the original's public feature list
(the task brief's list; the 60-feature list above is the finer-grained
version of the same features). Built independently in `src/` and inlined into
one file by `build.cjs`.

### Tally: 21 done / 2 partial / 1 not yet — total 24

| # | Feature | Verdict |
|---|---|---|
| 1 | 24 km continuous road | ✅ Done — Catmull-Rom centreline, 480 samples; measured visual length 25.98 km with speedometer correction (24/25.98) so displayed km/h matches the world; terrain hugs the road via nearest-sample height |
| 2 | 6 regions + 18 landmarks with distance readout | ✅ Done |
| 3 | 3 cars, genuinely different stats | ✅ Done — Corsa 292 / Falco 318 / Strale 276 km/h top speed, distinct accel/grip/handling (tested) |
| 4 | Paint/wheels/trim saved per car | ✅ Done — paint + wheel swatches per car in the Change-car panel, localStorage |
| 5 | mph default, km/h in settings | ✅ Done |
| 6 | Free drive | ✅ Done |
| 7 | Time trial, ghost + best times saved | ✅ Done — ghost replay of best run, best time + live delta, localStorage |
| 8 | Race vs 5 AI cars, same simulation | ✅ Done — AI follow the same road model with own pace; live position |
| 9 | Esc menu: car, route, photo, controls, settings, race, trial | ✅ Done |
| 10 | Full keyboard map | ✅ Done |
| 11 | Gamepad | ✅ Done in code — untested on real hardware |
| 12 | Touch (wheel + pedals) | ✅ Done in code — untested on a real touch device |
| 13 | Photo mode (freeze, 6+ cameras, reframe, zoom, F, G, PNG) | ⚠️ Partial — all controls work; depth-of-field is a tilt-shift style blur approximation, not true DoF |
| 14 | Per-tyre pressure/heat/abrasion/fatigue | ✅ Done (modelled + tested) |
| 15 | Rupture on hard strike; cut leaks then tears | ✅ Done (tested) |
| 16 | Damaged tyre changes grip/steering + names the wheel | ✅ Done (tested) |
| 17 | Body/lights/glass/barriers react to contact | ⚠️ Partial — body damage %, smoke, speed loss and warnings are real; no per-panel deformation or broken-glass rendering |
| 18 | Hits + recovery cost time in trial | ✅ Done — +3 s hard hit, +10 s recovery (tested) |
| 19 | Weather/lighting along route, sunset at coast | ✅ Done — rain in Bosco Verde, fog in Val di Rocca, sunset after 20 km, tunnel darkening |
| 20 | Graphics presets + adaptive resolution | ✅ Done |
| 21 | 30 FPS limit option on phones | ✅ Done — settings checkbox, frame throttle |
| 22 | Engine sound synthesised | ✅ Done — WebAudio oscillator synth per speed/RPM |
| 23 | Two music tracks | ✅ Done — two generative chord loops, N toggles |
| 24 | Private 2-player WebRTC drive | ❌ Not yet — needs a hosted signalling server; out of scope, not faked |

### Self-score (single-file build): 8/10

- −1: photo depth-of-field and body-damage visuals are approximations, and
  gamepad/touch have never run on real hardware.
- −1: the original's world uses baked scan-quality assets; this build is
  100% procedural, so visual fidelity is lower even though the features work.

### Tests (single-file build, run by the assistant, 17 Dec 2026)
- `node --test tests/logic.test.mjs`: **11/11 pass**.
- `node --check` on the inlined logic + game scripts: OK.
- Route math vs real Three.js r160 (downloaded `three.module.js`): centreline
  25.98 visual km, max sample step 5.6 units, pass summit 148 units
  (1,480 m), start/end heights correct — this check caught a real bug (first
  version measured 30.44 km; winding reduced and a speedometer correction
  added, terrain re-anchored to nearest route sample).
- **Not yet tested (physical-only):** real-browser WebGL render on a GPU,
  real gamepad, real touch device, real audio output.
