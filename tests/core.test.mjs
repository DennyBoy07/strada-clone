import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ROUTE_LENGTH, ROUTE_POINTS, CARS, PAINTS, SECTORS, LANDMARKS, QUALITY,
  CAMERAS, TRACKS, RIVAL_DRIVERS, routePoint, sectorAt, nextLandmark,
  formatSpeed, formatDistance, formatTime, gearForSpeed, createInput,
  inputKeyDown, inputKeyUp, createCarState, stepCar, repairCar, ghostAt,
  inTunnel, onViaduct, elevation, curvature,
} from '../core.js';

test('route is 24 km, sampled every 8 m', () => {
  assert.equal(ROUTE_LENGTH, 24000);
  assert.equal(ROUTE_POINTS.length, 3001);
  const end = routePoint(24000);
  assert.ok(Math.abs(end.s - 24000) < 1);
  // route actually moves (not a straight line / zero-length)
  const mid = routePoint(12000);
  assert.ok(Math.hypot(mid.x, mid.z) > 5000);
});

test('elevation climbs to the pass then descends to the coast', () => {
  assert.ok(elevation(0) < 10);
  assert.ok(elevation(18500) > 500);
  assert.ok(elevation(24000) < 20);
  assert.ok(elevation(18500) > elevation(12000));
});

test('curvature is finite everywhere', () => {
  for (let s = 0; s <= 24000; s += 500) assert.ok(Number.isFinite(curvature(s)));
});

test('six sectors at exact starts', () => {
  assert.equal(SECTORS.length, 6);
  assert.deepEqual(SECTORS.map(s => s.start), [0, 4000, 8000, 12000, 16000, 20000]);
  assert.equal(sectorAt(0).name, 'Lago di Sera');
  assert.equal(sectorAt(3999).name, 'Lago di Sera');
  assert.equal(sectorAt(4000).name, 'Bosco Verde');
  assert.equal(sectorAt(20000).name, 'Costa d\u2019Oro');
  assert.equal(sectorAt(23999).name, 'Costa d\u2019Oro');
});

test('landmarks ordered, next landmark advances', () => {
  assert.ok(LANDMARKS.every((l, i) => i === 0 || l.s > LANDMARKS[i - 1].s));
  assert.equal(nextLandmark(0).name, 'Rocca dell\u2019Airone');
  assert.equal(nextLandmark(23000).name, 'Punta Stella');
  assert.equal(nextLandmark(23900).name, 'Punta Stella');
});

test('tunnels and viaducts exist in Val di Rocca', () => {
  assert.ok(inTunnel(1500));
  assert.ok(!inTunnel(3000));
  assert.ok(onViaduct(800));
  assert.ok(onViaduct(14000) || onViaduct(11304));
});

test('cars: exact original stats', () => {
  assert.equal(CARS.length, 3);
  assert.deepEqual(CARS.map(c => c.name), ['Corsa 6S', 'Falco R', 'Strale 82']);
  assert.deepEqual(CARS.map(c => c.power), [518, 702, 362]);
  assert.deepEqual(CARS.map(c => c.weight), [1510, 1430, 1150]);
  assert.deepEqual(CARS.map(c => c.topKmh), [305, 335, 278]);
  assert.equal(PAINTS.length, 8);
  assert.equal(PAINTS[1][1], '#ab1e0a');
});

test('quality presets: six, Auto first, Ultra last', () => {
  assert.deepEqual(QUALITY.map(q => q.label), ['Auto', 'Low', 'Medium', 'High', 'X-High', 'Ultra']);
  assert.ok(QUALITY[5].pixelRatio > QUALITY[1].pixelRatio);
  assert.deepEqual(CAMERAS, ['Chase', 'Wide', 'Hood', 'Bumper', 'Cockpit']);
  assert.deepEqual(TRACKS, ['Afterglow', 'Highline']);
  assert.equal(RIVAL_DRIVERS.length, 5);
});

test('formatting: mph default, time, distance', () => {
  assert.equal(formatSpeed(27.78, true), 62); // 100 km/h -> 62 mph
  assert.equal(formatSpeed(27.78, false), 100);
  assert.equal(formatTime(75432), '01:15.432');
  assert.equal(formatTime(null), '--:--.---');
  assert.equal(formatDistance(450, false), '450 m');
  assert.equal(formatDistance(2400, false), '2.4 km');
  assert.equal(formatDistance(1609.344, true), '1.0 mi');
});

test('gears rise with speed', () => {
  assert.equal(gearForSpeed(5, CARS[0]), 1);
  assert.ok(gearForSpeed(40, CARS[0]) > gearForSpeed(5, CARS[0]));
  assert.equal(gearForSpeed(80, CARS[0], 3), 3);
});

test('input state machine: W/A/S/D + release', () => {
  const inp = createInput();
  inputKeyDown(inp, 'KeyW'); assert.equal(inp.throttle, 1);
  inputKeyDown(inp, 'KeyA'); assert.equal(inp.steer, -1);
  inputKeyDown(inp, 'KeyD'); assert.equal(inp.steer, 1);
  inputKeyUp(inp, 'KeyD'); assert.equal(inp.steer, -1);
  inputKeyUp(inp, 'KeyA'); assert.equal(inp.steer, 0);
  inputKeyUp(inp, 'KeyW'); assert.equal(inp.throttle, 0);
  inputKeyDown(inp, 'Space'); assert.equal(inp.handbrake, true);
  inputKeyUp(inp, 'Space'); assert.equal(inp.handbrake, false);
  inputKeyDown(inp, 'KeyQ'); assert.equal(inp.look, -1);
  inputKeyUp(inp, 'KeyQ'); assert.equal(inp.look, 0);
});

test('physics: accelerate, top speed cap, brake, reverse, steer, off-road drag', () => {
  const inp = createInput();
  const st = createCarState(1, 0); // Falco R
  inputKeyDown(inp, 'KeyW');
  for (let i = 0; i < 600; i++) stepCar(st, inp, 1 / 60, {});
  assert.ok(st.speed > 60 && st.speed <= 335 / 3.6 + 0.5, `speed ${st.speed}`);
  assert.ok(st.s > 300);
  assert.ok(st.gear >= 5);
  inputKeyUp(inp, 'KeyW'); inputKeyDown(inp, 'KeyS');
  const v0 = st.speed;
  for (let i = 0; i < 120; i++) stepCar(st, inp, 1 / 60, {});
  assert.ok(st.speed < v0);
  // steering moves lateral position
  const st2 = createCarState(0, 1000); st2.speed = 20;
  inputKeyDown(inp, 'KeyD');
  stepCar(st2, inp, 1, {});
  assert.ok(st2.lat > 0);
  // off-road slows the car
  const st3 = createCarState(0, 1000); st3.speed = 30; st3.lat = 8;
  stepCar(st3, inp, 1, {});
  assert.ok(st3.offRoad && st3.speed < 30);
  // route end clamps
  const st4 = createCarState(0, 23999); st4.speed = 30;
  stepCar(st4, createInput(), 1, {});
  assert.equal(st4.s, 24000);
});

test('rain reduces grip/top speed vs dry', () => {
  const dry = createCarState(0, 0); const wet = createCarState(0, 0);
  const inp = createInput(); inputKeyDown(inp, 'KeyW');
  for (let i = 0; i < 600; i++) { stepCar(dry, inp, 1 / 60, { weather: 'Dry' }); stepCar(wet, inp, 1 / 60, { weather: 'Rain' }); }
  assert.ok(wet.speed < dry.speed);
});

test('repair resets damage and tyre wear', () => {
  const st = createCarState(0, 0); st.damage = 55; st.tyreWear = 40; st.speed = 20;
  repairCar(st);
  assert.equal(st.damage, 0); assert.equal(st.tyreWear, 0); assert.equal(st.speed, 0);
});

test('ghost interpolation', () => {
  const g = [{ t: 0, s: 0, lat: 0 }, { t: 1000, s: 50, lat: 1 }, { t: 2000, s: 110, lat: 2 }];
  assert.equal(ghostAt(g, 500).s, 25);
  assert.equal(ghostAt(g, 2500).s, 110);
  assert.equal(ghostAt([], 500), null);
});
