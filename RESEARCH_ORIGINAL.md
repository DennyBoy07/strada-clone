# STRADA — Passo Sera: Original Research

**Original:** STRADA — Passo Sera, by LexnLin (@LexnLin), made with GPT-6.3 Astra,
published 2026-12-13. VibeGamer page: https://vibegamer.io/game/strada-passo-sera
(84.6K plays). Playable: https://strada-passo-sera.lexn8.chatgpt.site/
**Original source is itself open-source MIT:** https://github.com/Leonxlnx/Strada
(81 stars, 23 forks, created 2026-12-13). A free clone therefore already exists in
the sense that the original repo is public — this clean-room clone is a fresh,
procedural re-implementation (no original code, assets, `.bin`/`.car` packs or
SVG copied), built to the same feature list.

**Evidence used (no original code/assets copied into the clone):**
- `/tmp/strada.html` (9,790 B) — page shell, `#strada-packs` JSON, loading screen,
  boarding controls, STRADA wordmark, meta description.
- `/tmp/strada.js` (1,871,272 B) — minified Three.js bundle; string-level analysis
  only (feature names, stats, sector table, settings enums). Saved as
  `research/strada-bundle.js` + `research/strings.txt` for reference.
- Original README (github.com/Leonxlnx/Strada) — key map, garage, route table,
  performance, private-drive protocol, development notes.
- VibeGamer listing text + gameplay write-ups (search).

## Route (24,000 m, 6 sectors — exact from bundle `Y2`)

| s (m) | Sector | Label | Look for (README) |
|---|---|---|---|
| 0 | Lago di Sera | Lakeside | Lake road, long viaducts, island fortress |
| 4,000 | Bosco Verde | Old forest | Waterfall, woodland creek, rock shelters |
| 8,000 | San Luca | The villages | Harbour, footbridge, villages |
| 12,000 | Val di Rocca | Upper valley | Upper valley, tunnels, high bridge |
| 16,000 | Passo delle Aquile | Mountain pass | Cable cars, observatory |
| 20,000 | Costa d'Oro | Sunset coast | Clifftop villages, sunset run to Punta Stella |
| 24,000 | **Punta Stella** (finish) | Arrivo | Lighthouse + belvedere, twin beams |

Survey ranges in bundle: 10 tunnel ranges, 11 viaduct ranges, 10 bridge ranges,
2 rain-affected ranges. Landmarks named in strings: Rocca dell'Airone (island
fortress), Cascata dei Faggi (waterfall), Porto di San Luca, Funivia delle
Aquile (cable cars), Osservatorio delle Aquile, Belvedere di Punta Stella,
Cronometro (timing), Falesia (cliffs), Crinale (distant ridge), Riva (lake
shore), Isola (fort/terraces/harbour).

## Cars — exact stats from bundle (`ei` array)

| Car | Year | Engine | Power | Weight | Top speed | Grip | Edge |
|---|---|---|---|---|---|---|---|
| Corsa 6S | 2025 | Twin-turbo flat six | 518 hp | 1,510 kg | 305 km/h | 1.08 | 0.994 |
| Falco R | 2026 | Naturally aspirated V10 | 702 hp | 1,430 kg | 335 km/h | 1.16 | 1.04 |
| Strale 82 | 1982 | Turbocharged V6 | 362 hp | 1,150 kg | 278 km/h | 0.98 | 0.955 |

Characters (README): Corsa — broad torque, analogue cluster; Falco — fast shifts,
high revs, digital race instrument; Strale — light, rear-led handling,
mechanical instruments. Paints (8, exact hex): Titanium #626a76, Vermilion
#ab1e0a, Giallo #f2a218, Alpine #0e5148, Porcelain #d6d3cc, Midnight #15191f,
Riviera #184e8a, Barolo #6f1223. Paint/wheels/trim saved per car.

## Settings enums (exact, from bundle)

- Quality: Auto, Low, Medium, High, X-High, Ultra (6 presets, `fidelity.js`).
- Frame limit: 60 FPS / 30 FPS / Display. Adaptive resolution on/off.
- Sky: Journey / Afternoon / Sunset. Weather: Changing / After rain / Rain / Dry.
- Camera: Chase / Wide / Hood / Bumper / Cockpit (5).
- Track (music): Afterglow / Highline. Assist: Tour / Sport. Gearbox: Automatic /
  Paddles. Rival: Auto / Pace car / Off. Difficulty: Club / Pro. Layout: Full /
  Minimal. Units: mph default for new profiles, km/h option.
- Settings tabs: Video, View, Sound, Touch, Controls (+ Garage, Route, Photo mode).

## Keys (exact, README key table)

W/↑ accelerate · S/↓ brake+reverse · A/D/←/→ steer · Space handbrake ·
Z/X shift down/up (Paddles) · C cycle 5 cameras · Q/E/B look left/right/behind ·
R recover+repair · V cruise (free drive) · M/N sound toggle / change music ·
H/F instruments toggle / fullscreen · P photo mode · Esc pause/back.
Gamepad: left stick steer, triggers accel/brake, right stick look, bottom face
handbrake, top face camera, bumpers shift (Paddles). Touch: drag steering wheel
+ accelerator with other thumb, slide to brake; Settings → Touch switches thumb
steering / two buttons, pedal side, travel, size, visibility.

## Modes & systems

- Free drive (traffic on, cruise on, bookmark save).
- Time trial: clock starts on throttle; traffic + cruise off; impacts/recoveries
  add time; ghost of best run; sector times, gold = faster personal sector.
- Road race: race 5 AI rivals — G. Serra (Falco), L. Riva (Corsa), N. Bellini
  (Strale), M. Gallo (Falco), A. Costa (Corsa) — same driving simulation.
- Private drive (2-player): WebRTC + Cloudflare STUN, host pass, invitation link
  / 12-char code / QR, 4-digit check, 15-min invite, 2-hour session, server
  relay fallback. Needs a hosted server + D1 DB — NOT reproducible in a static
  offline clone (see COMPARISON.md, feature 36).
- Damage: per-tyre pressure/tread heat/abrasion/fatigue; wheel-arch strike can
  rupture a tyre; small cut leaks then tears; body panels, lights, glass,
  barriers react; crash camera + slow-mo after major collision; R repairs.
- Photo mode: freezes sim; 7 cameras (chase, three-quarter, nose, driver,
  passenger, steering-wheel, centre-console); drag reframe; wheel/± zoom;
  F aperture, G focus target; Enter / Save photo exports PNG.
- Loading: gallery of 9 in-game photographs, closes on first frame; boarding
  controls (W/A/D/S/C/Esc); load meter; STRADA wordmark + "Passo Sera".
- Audio: procedural engine synth per car via AudioWorklet (`Verona` processor);
  surface/traffic/weather/impact sounds; 2 playable music tracks.
- Persistence: preferences, previous times, free-drive bookmark in
  localStorage; public site and local file have different saves.
- Performance: WebGL 2, adaptive resolution, smaller textures on Auto/Low,
  frame-rate display.

## Full original feature list (60 total)

### Route & world (15)
1. 24 km continuous road (24,000 m)
2. 6 sectors with names/labels at 0/4/8/12/16/20 km
3. Lago di Sera lake + shores + island fortress Rocca dell'Airone
4. Bosco Verde forest, waterfall Cascata dei Faggi, creek, rock shelters
5. San Luca villages, harbour, Porto di San Luca, church/fountain, footbridge
6. Val di Rocca tunnels (10 ranges) + high bridge/viaducts
7. Passo delle Aquile cable cars (Funivia) + observatory
8. Costa d'Oro clifftop villages + sunset coast
9. Punta Stella lighthouse + belvedere + twin beams
10. Terrain/mountains + distant Crinale ridge
11. Dynamic Journey sun (sun moves as you drive)
12. Sky presets Journey/Afternoon/Sunset
13. Weather presets Changing/After rain/Rain/Dry; rain changes visibility/grip
14. Road furniture: lamps, signs, barriers, markings
15. Route map/minimap + route menu (start at any sector)

### Cars (8)
16. Corsa 6S — exact stats above
17. Falco R — exact stats above
18. Strale 82 — exact stats above
19. Distinct handling grip/edge + Tour/Sport assist
20. 8 paints per car (exact names/hex)
21. Workshop: livery/finish/wheels customisation
22. Distinct instruments per car (analogue/digital/mechanical)
23. Cockpit interiors + steering wheel + gloves

### Physics & driving (8)
24. Accel/brake/reverse + steering + Space handbrake
25. Gearbox Auto + Paddles (Z/X shift)
26. Cruise control V (free drive)
27. Damage model (panels/lights/glass/barriers; tyre pressure/heat/wear/puncture)
28. Repair R / tap warning
29. Crash effects (crash cam, slow-mo, respawn)
30. Traffic in free drive (passing/oncoming)
31. AI rivals — 5 named drivers, same simulation

### Modes (7)
32. Free drive
33. Time trial (clock on throttle, no traffic/cruise, hits add time)
34. Ghost (best run) + personal best + sector times (localStorage)
35. Road race vs 5 rivals
36. Private drive 2-player (WebRTC invite, host pass, QR, 12-char code)
37. Scenic starts / start at any sector
38. Free-drive bookmark save

### HUD & UI (10)
39. Speedometer mph default + km/h option
40. Next landmark name + distance
41. RPM + gear display
42. Timer + sector times table
43. Finish / race result / drive-complete screens
44. Loading screen: STRADA brand, 9 photo plates, boarding controls, load meter
45. Pause menu (Esc): Change car, Route, Photo mode, Controls, Settings, Road race, Time trial
46. Garage with car stats (power/weight/top speed)
47. Settings: Video/quality, View, Sound, Touch, Controls
48. Quality presets Auto/Low/Medium/High/X-High/Ultra
49. Frame limit 60/30/Display + adaptive resolution
50. Photo mode (freeze, 7 cameras, drag, zoom, aperture F, focus G, save PNG)

### Controls & input (4)
51. Full keyboard map (see Keys above)
52. Gamepad support
53. Touch controls (wheel drag + pedals, thumb/button modes, pedal swap, size/travel)
54. Look left/right/behind (Q/E/B)

### Audio (4)
55. Procedural engine synth per car (AudioWorklet)
56. Surface/traffic/weather/impact sounds
57. 2 music tracks Afterglow/Highline, N switches
58. Sound toggle M + volume sliders

### Persistence (2)
59. Preferences/previous times/bookmark in localStorage
60. New profiles start in mph

**Total: 60 features.** Parity is counted against this total only.
