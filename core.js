// core.js — pure game logic for the STRADA clean-room clone.
// No DOM, no Three.js, no browser APIs: fully testable in Node.
// Route data (sector names/positions, car stats, paint names/hex) are facts
// about the original game, re-implemented here from scratch.

export const ROUTE_LENGTH = 24000; // metres, 24 km
export const ROAD_HALF = 4.2;      // half road width (m)

export const CARS = [
  { id: 0, name: 'Corsa 6S', year: '2025', type: 'Twin-turbo flat six', power: 518, weight: 1510, topKmh: 305, grip: 1.08, edge: 0.994, tint: 0, cluster: 'analogue', accel: 1.00, len: 4.45, width: 1.95 },
  { id: 1, name: 'Falco R', year: '2026', type: 'Naturally aspirated V10', power: 702, weight: 1430, topKmh: 335, grip: 1.16, edge: 1.04, tint: 1, cluster: 'digital', accel: 1.18, len: 4.55, width: 2.00 },
  { id: 2, name: 'Strale 82', year: '1982', type: 'Turbocharged V6', power: 362, weight: 1150, topKmh: 278, grip: 0.98, edge: 0.955, tint: 3, cluster: 'mechanical', accel: 0.86, len: 4.15, width: 1.85 },
];

export const PAINTS = [
  ['Titanium', '#626a76'], ['Vermilion', '#ab1e0a'], ['Giallo', '#f2a218'],
  ['Alpine', '#0e5148'], ['Porcelain', '#d6d3cc'], ['Midnight', '#15191f'],
  ['Riviera', '#184e8a'], ['Barolo', '#6f1223'],
];

export const SECTORS = [
  { name: 'Lago di Sera', label: 'Lakeside', start: 0 },
  { name: 'Bosco Verde', label: 'Old forest', start: 4000 },
  { name: 'San Luca', label: 'The villages', start: 8000 },
  { name: 'Val di Rocca', label: 'Upper valley', start: 12000 },
  { name: 'Passo delle Aquile', label: 'Mountain pass', start: 16000 },
  { name: 'Costa d\u2019Oro', label: 'Sunset coast', start: 20000 },
];
export const FINISH_NAME = 'Punta Stella';

export const LANDMARKS = [
  { s: 900, name: 'Rocca dell\u2019Airone', note: 'Look left across the water from the viaduct to Rocca dell\u2019Airone.' },
  { s: 2400, name: 'Lakeside village', note: 'Follow the waterfront past the bell tower and stone houses.' },
  { s: 4600, name: 'Cascata dei Faggi', note: 'Waterfall on the right — slow for the creek bridge.' },
  { s: 6100, name: 'Bosco Verde', note: 'Old forest — the road narrows between the trees.' },
  { s: 8300, name: 'San Luca', note: 'Pass the church and fountain in the old centre of San Luca.' },
  { s: 9800, name: 'Porto di San Luca', note: 'Look toward the boats and the vaulted boatyard on the left.' },
  { s: 11200, name: 'Val di Rocca', note: 'Drive out of the trees onto the long crossing above Val di Rocca.' },
  { s: 13500, name: 'High viaduct', note: 'Long crossing — keep it straight, the wind is real here.' },
  { s: 15600, name: 'Tunnels', note: 'Tunnel ahead — lights on, steady throttle.' },
  { s: 17200, name: 'Funivia delle Aquile', note: 'Look left at the cable cars climbing to the observatory.' },
  { s: 17800, name: 'Osservatorio delle Aquile', note: 'Look left at the moving telescope inside the zinc dome.' },
  { s: 20500, name: 'Costa d\u2019Oro', note: 'Take the elevated curve along Costa d\u2019Oro toward the coast.' },
  { s: 22100, name: 'Clifftop villages', note: 'Clifftop houses on the right, sea on the left.' },
  { s: 23600, name: 'Punta Stella', note: 'Roll into the final bend beside the lighthouse and its turning beacon.' },
];

// Survey ranges (metres along route) — tunnel / viaduct / bridge spans.
export const TUNNELS = [[1472, 1648], [5352, 5512], [7112, 7352], [10400, 10560], [12912, 13128], [14800, 14944], [16312, 16720], [19040, 19144], [21136, 21336], [22960, 23152]];
export const VIADUCTS = [[712, 1032], [2896, 3128], [5896, 6080], [8936, 9312], [11304, 11576], [14104, 14456], [17832, 18144], [19712, 19928], [20600, 20976], [22520, 22704], [23592, 23792]];
export const BRIDGES = [[2096, 2392], [3248, 3520], [7792, 8544], [9632, 9920], [10720, 11112], [12128, 12400], [15304, 15648], [18640, 18840], [21456, 21920], [23232, 23472]];

export const QUALITY = [
  { label: 'Auto', pixelRatio: 1.0, trees: 0.85, shadows: true, drawDist: 900, rain: 1.0, adaptive: true },
  { label: 'Low', pixelRatio: 0.7, trees: 0.45, shadows: false, drawDist: 550, rain: 0.5, adaptive: false },
  { label: 'Medium', pixelRatio: 0.9, trees: 0.7, shadows: false, drawDist: 750, rain: 0.75, adaptive: false },
  { label: 'High', pixelRatio: 1.0, trees: 1.0, shadows: true, drawDist: 1000, rain: 1.0, adaptive: false },
  { label: 'X-High', pixelRatio: 1.25, trees: 1.15, shadows: true, drawDist: 1200, rain: 1.25, adaptive: false },
  { label: 'Ultra', pixelRatio: 1.5, trees: 1.35, shadows: true, drawDist: 1500, rain: 1.5, adaptive: false },
];
export const SKIES = ['Journey', 'Afternoon', 'Sunset'];
export const WEATHERS = ['Changing', 'After rain', 'Rain', 'Dry'];
export const CAMERAS = ['Chase', 'Wide', 'Hood', 'Bumper', 'Cockpit'];
export const PHOTO_CAMERAS = ['Chase', 'Three-quarter', 'Nose', 'Driver', 'Passenger', 'Steering wheel', 'Centre console'];
export const TRACKS = ['Afterglow', 'Highline'];
export const ASSISTS = ['Tour', 'Sport'];
export const GEARBOXES = ['Automatic', 'Paddles'];
export const RIVALS = ['Auto', 'Pace car', 'Off'];
export const DIFFICULTIES = ['Club', 'Pro'];
export const FRAME_LIMITS = ['60 FPS', '30 FPS', 'Display'];

export const RIVAL_DRIVERS = [
  { name: 'G. Serra', carId: 1, pace: 0.97 },
  { name: 'L. Riva', carId: 0, pace: 0.94 },
  { name: 'N. Bellini', carId: 2, pace: 0.90 },
  { name: 'M. Gallo', carId: 1, pace: 0.88 },
  { name: 'A. Costa', carId: 0, pace: 0.85 },
];

// ---- Route geometry (deterministic, seeded) ----
function smoothstep(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
function lerp(a, b, t) { return a + (b - a) * t; }

// Curvature (rad/m) as a function of distance — gentle lake curves, tight
// forest switchbacks, valley sweep, pass hairpins, coast curves.
export function curvature(s) {
  const k = Math.sin(s * 0.00042) * 0.00016
    + Math.sin(s * 0.0011 + 1.7) * 0.00022 * smoothstep(3000, 9000, s) * (1 - smoothstep(11000, 13000, s))
    + Math.sin(s * 0.0009 + 4.0) * 0.00030 * smoothstep(14000, 17000, s) * (1 - smoothstep(19500, 21000, s))
    + Math.sin(s * 0.00055 + 2.2) * 0.00014 * smoothstep(20000, 24000, s);
  return k;
}

// Elevation profile (m): lake 0 -> forest 45 -> San Luca 90 -> valley 190 ->
// pass peak 620 at ~18.5 km -> coast descent to 4 m at the lighthouse.
export function elevation(s) {
  const pts = [[0, 2], [4000, 45], [8000, 90], [12000, 190], [16000, 430], [18500, 620], [20500, 380], [22000, 120], [24000, 4]];
  for (let i = 0; i < pts.length - 1; i++) {
    const [s0, y0] = pts[i], [s1, y1] = pts[i + 1];
    if (s <= s1) return lerp(y0, y1, smoothstep(s0, s1, s));
  }
  return 4;
}

// Precomputed centreline, sampled every 8 m.
const DS = 8;
export const ROUTE_POINTS = (() => {
  const pts = [];
  let x = 0, z = 0, heading = 0;
  for (let s = 0; s <= ROUTE_LENGTH; s += DS) {
    pts.push({ s, x, z, y: elevation(s), heading });
    heading += curvature(s) * DS;
    x += Math.sin(heading) * DS;
    z += Math.cos(heading) * DS;
  }
  return pts;
})();

export function routePoint(s) {
  s = Math.min(Math.max(s, 0), ROUTE_LENGTH);
  const i = Math.min(Math.floor(s / DS), ROUTE_POINTS.length - 2);
  const a = ROUTE_POINTS[i], b = ROUTE_POINTS[i + 1];
  const t = (s - a.s) / DS;
  return {
    s,
    x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), y: lerp(a.y, b.y, t),
    heading: lerp(a.heading, b.heading, t),
  };
}

export function sectorAt(s) {
  let cur = SECTORS[0], idx = 0;
  SECTORS.forEach((sec, i) => { if (s >= sec.start) { cur = sec; idx = i; } });
  return { ...cur, index: idx };
}

export function nextLandmark(s) {
  for (const lm of LANDMARKS) if (lm.s > s + 30) return lm;
  return { s: ROUTE_LENGTH, name: FINISH_NAME, note: 'You reached the lighthouse.' };
}

export function inRanges(s, ranges) { return ranges.some(([a, b]) => s >= a && s <= b); }
export function inTunnel(s) { return inRanges(s, TUNNELS); }
export function onViaduct(s) { return inRanges(s, VIADUCTS); }
export function onBridge(s) { return inRanges(s, BRIDGES); }

// ---- Formatting ----
export function kmhToMph(kmh) { return kmh * 0.621371; }
export function formatSpeed(ms, imperial) {
  const kmh = ms * 3.6;
  return imperial ? Math.round(kmhToMph(kmh)) : Math.round(kmh);
}
export function speedUnit(imperial) { return imperial ? 'mph' : 'km/h'; }
export function formatDistance(m, imperial) {
  if (imperial) { const mi = m / 1609.344; return mi < 0.1 ? Math.round(m * 3.28084) + ' ft' : mi.toFixed(1) + ' mi'; }
  return m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(1) + ' km';
}
export function formatTime(ms) {
  if (ms == null || !isFinite(ms)) return '--:--.---';
  const m = Math.floor(ms / 60000), s = Math.floor(ms / 1000) % 60, th = Math.floor(ms % 1000);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(th).padStart(3, '0')}`;
}
export function gearForSpeed(ms, car, manualGear) {
  const kmh = ms * 3.6;
  if (manualGear != null) return manualGear;
  const ratios = [0, 45, 80, 120, 165, 215, 265, 400];
  for (let g = 1; g <= 7; g++) if (kmh < ratios[g]) return g;
  return 7;
}
export function rpmForSpeed(ms, car, gear) {
  const kmh = ms * 3.6;
  const ratios = [0, 45, 80, 120, 165, 215, 265, 400];
  const lo = ratios[gear - 1] || 0, hi = ratios[gear] || 400;
  const frac = Math.min(1, Math.max(0, (kmh - lo) / Math.max(1, hi - lo)));
  return 1100 + frac * (car.id === 1 ? 8300 : car.id === 2 ? 6800 : 7600);
}

// ---- Input state machine (pure) ----
export const KEY_ACTIONS = {
  KeyW: 'throttle', ArrowUp: 'throttle', KeyS: 'brake', ArrowDown: 'brake',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  Space: 'handbrake',
};
export function createInput() {
  return { throttle: 0, brake: 0, steer: 0, handbrake: false, keys: new Set(), look: 0 };
}
export function inputKeyDown(input, code) {
  input.keys.add(code);
  const a = KEY_ACTIONS[code];
  if (a === 'throttle') input.throttle = 1;
  if (a === 'brake') input.brake = 1;
  if (a === 'left') input.steer = -1;
  if (a === 'right') input.steer = 1;
  if (a === 'handbrake') input.handbrake = true;
  if (code === 'KeyQ') input.look = -1;
  if (code === 'KeyE') input.look = 1;
  if (code === 'KeyB') input.look = 2;
}
export function inputKeyUp(input, code) {
  input.keys.delete(code);
  const a = KEY_ACTIONS[code];
  if (a === 'throttle' && !input.keys.has('KeyW') && !input.keys.has('ArrowUp')) input.throttle = 0;
  if (a === 'brake' && !input.keys.has('KeyS') && !input.keys.has('ArrowDown')) input.brake = 0;
  if (a === 'left' && !input.keys.has('KeyA') && !input.keys.has('ArrowLeft')) input.steer = input.keys.has('KeyD') || input.keys.has('ArrowRight') ? 1 : 0;
  if (a === 'right' && !input.keys.has('KeyD') && !input.keys.has('ArrowRight')) input.steer = input.keys.has('KeyA') || input.keys.has('ArrowLeft') ? -1 : 0;
  if (a === 'handbrake') input.handbrake = false;
  if (code === 'KeyQ' || code === 'KeyE' || code === 'KeyB') input.look = 0;
}

// ---- Car physics (arcade, road-following) ----
export function createCarState(carId = 0, s = 0) {
  return { carId, s, lat: 0, speed: 0, yaw: 0, steerVis: 0, damage: 0, tyreWear: 0, gear: 1, rpm: 1100, offRoad: false, crashed: false };
}

export function stepCar(st, input, dt, opts = {}) {
  const car = CARS[st.carId];
  const assist = opts.assist || 'Tour';
  const weather = opts.weather || 'Dry';
  const gripMul = (weather === 'Rain' ? 0.82 : weather === 'After rain' ? 0.92 : 1) * car.grip;
  const topMs = (car.topKmh / 3.6) * (weather === 'Rain' ? 0.94 : 1);
  // longitudinal
  const engineForce = 13 * car.accel * (1 - st.speed / topMs);
  if (input.throttle && st.speed < topMs) st.speed += Math.max(0, engineForce) * dt;
  if (input.brake) {
    if (st.speed > 0.5) st.speed -= 14 * dt;
    else st.speed -= 6 * dt; // reverse
    st.speed = Math.max(st.speed, -8);
  }
  // quadratic aero drag + rolling resistance
  st.speed -= st.speed * Math.abs(st.speed) * 0.00012 * dt + Math.sign(st.speed) * 0.15 * dt;
  if (!input.throttle && !input.brake && Math.abs(st.speed) < 0.4) st.speed = 0;
  if (input.handbrake) st.speed *= Math.max(0, 1 - 2.2 * dt);
  // steering: lateral position on the road
  const steerTarget = input.steer * (st.speed >= 0 ? 1 : -1);
  st.steerVis += (steerTarget - st.steerVis) * Math.min(1, dt * 8);
  const steerAuthority = Math.min(1, Math.abs(st.speed) / 12) * gripMul;
  st.lat += st.steerVis * steerAuthority * 2.6 * dt * (assist === 'Sport' ? 1.25 : 1);
  // slide: Sport lets the rear step out, Tour damps it
  const slide = Math.abs(st.steerVis) * Math.abs(st.speed) / topMs;
  if (assist === 'Sport' && slide > 0.55) st.lat += st.steerVis * (slide - 0.55) * 3 * dt;
  // off-road
  st.offRoad = Math.abs(st.lat) > ROAD_HALF;
  if (st.offRoad) { st.speed *= Math.max(0, 1 - 0.9 * dt); st.lat = Math.max(-9, Math.min(9, st.lat)); }
  else st.lat = Math.max(-ROAD_HALF - 0.6, Math.min(ROAD_HALF + 0.6, st.lat));
  st.s += st.speed * dt;
  if (st.s < 0) { st.s = 0; st.speed = Math.max(0, st.speed); }
  if (st.s > ROUTE_LENGTH) { st.s = ROUTE_LENGTH; st.speed = 0; }
  // damage from going far off-road fast
  if (st.offRoad && Math.abs(st.speed) > 18) st.damage = Math.min(100, st.damage + dt * 6);
  st.gear = gearForSpeed(Math.max(0, st.speed), car, opts.manualGear ?? null);
  st.rpm = rpmForSpeed(Math.max(0, st.speed), car, st.gear);
  st.tyreWear = Math.min(100, st.tyreWear + Math.abs(st.speed) * dt * 0.004 + (st.offRoad ? dt * 0.5 : 0));
  return st;
}

export function repairCar(st, penaltyMs = 0) {
  st.damage = 0; st.tyreWear = 0; st.speed = 0;
  return penaltyMs;
}

// Ghost: record {t, s, lat} at 4 Hz; replay returns interpolated lat/s.
export function ghostAt(ghost, t) {
  if (!ghost || ghost.length < 2) return null;
  if (t <= ghost[0].t) return ghost[0];
  const last = ghost[ghost.length - 1];
  if (t >= last.t) return last;
  for (let i = 0; i < ghost.length - 1; i++) {
    const a = ghost[i], b = ghost[i + 1];
    if (t >= a.t && t <= b.t) {
      const f = (t - a.t) / (b.t - a.t || 1);
      return { t, s: lerp(a.s, b.s, f), lat: lerp(a.lat, b.lat, f) };
    }
  }
  return last;
}
