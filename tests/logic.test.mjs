// Node tests for the pure game logic in src/logic.cjs (no DOM, no Three.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const L = require('../src/logic.cjs');

test('route is exactly 24 km with 6 regions covering it end to end', () => {
  assert.equal(L.routeLengthKm(), 24);
  assert.equal(L.REGIONS.length, 6);
  let covered = 0;
  L.REGIONS.forEach((r, i) => {
    assert.equal(r.startKm, covered, 'region ' + r.name + ' must start where the last ended');
    assert.ok(r.endKm > r.startKm);
    assert.ok(r.landmarks.length >= 3, r.name + ' needs landmarks');
    covered = r.endKm;
  });
  assert.equal(covered, 24);
});

test('route landmarks: 18 total, sorted, finish is the lighthouse at 24 km', () => {
  const lms = L.allLandmarks();
  assert.equal(lms.length, 18);
  for (let i = 1; i < lms.length; i++) assert.ok(lms[i].km > lms[i - 1].km);
  assert.equal(lms[lms.length - 1].name, 'Punta Stella Lighthouse');
  assert.equal(lms[lms.length - 1].km, 24);
  assert.equal(L.landmarkAhead(0).name, 'Lago di Sera');
  assert.equal(L.landmarkAhead(23.5).name, 'Punta Stella Lighthouse');
  assert.ok(Math.abs(L.landmarkAhead(23.5).distKm - 0.5) < 0.001);
});

test('region lookup matches the 6-region boundaries', () => {
  assert.equal(L.regionAtKm(0).name, 'Lago di Sera');
  assert.equal(L.regionAtKm(4.5).name, 'Bosco Verde');
  assert.equal(L.regionAtKm(8).name, 'San Luca');
  assert.equal(L.regionAtKm(12).name, 'Val di Rocca');
  assert.equal(L.regionAtKm(16).name, 'Passo delle Aquile');
  assert.equal(L.regionAtKm(20).name, "Costa d'Oro");
  assert.equal(L.regionAtKm(23.9).name, "Costa d'Oro");
});

test('elevation profile climbs to the pass and drops to the coast', () => {
  assert.ok(L.elevationAtKm(0) < L.elevationAtKm(8));
  assert.ok(L.elevationAtKm(8) < L.elevationAtKm(16));
  assert.ok(L.elevationAtKm(16) > 1400, 'pass summit above 1400 m');
  assert.ok(L.elevationAtKm(24) < L.elevationAtKm(20));
  assert.ok(L.elevationAtKm(24) < 100, 'coast near sea level');
});

test('the 3 cars genuinely differ in top speed, acceleration, grip and handling', () => {
  const ids = Object.keys(L.CARS);
  assert.equal(ids.length, 3);
  const tops = ids.map((id) => L.CARS[id].topSpeedKmh);
  const accs = ids.map((id) => L.CARS[id].accelKmhPerSec);
  const grips = ids.map((id) => L.CARS[id].grip);
  const hands = ids.map((id) => L.CARS[id].handling);
  assert.equal(new Set(tops).size, 3, 'top speeds must all differ');
  assert.equal(new Set(accs).size, 3, 'acceleration must all differ');
  assert.equal(new Set(grips).size, 3, 'grip must all differ');
  assert.equal(new Set(hands).size, 3, 'handling must all differ');
  assert.ok(Math.max(...tops) - Math.min(...tops) >= 30, 'top-speed spread >= 30 km/h');
  assert.equal(L.CARS.falco.topSpeedKmh, Math.max(...tops), 'Falco R is fastest');
  assert.equal(L.CARS.strale.handling, Math.max(...hands), 'Strale 82 handles best');
});

test('speed conversion and gear calculation', () => {
  assert.ok(Math.abs(L.kmhToMph(100) - 62.1371) < 0.001);
  assert.ok(Math.abs(L.mphToKmh(62.1371) - 100) < 0.001);
  assert.equal(L.gearForSpeedKmh(0, L.CARS.corsa), 'N');
  assert.equal(L.gearForSpeedKmh(10, L.CARS.corsa), '1');
  assert.equal(L.gearForSpeedKmh(290, L.CARS.corsa), '7');
  assert.equal(L.formatTime(0), '00:00.000');
  assert.equal(L.formatTime(75432), '01:15.432');
});

test('damage: hard barrier hit ruptures the tyre and cuts grip; light hit does not', () => {
  const dmg = L.newDamageState();
  assert.equal(L.gripFactor(dmg), 1);
  const light = L.applyImpact(dmg, 30, 'FL');
  assert.equal(light.tyreRuptured, false);
  assert.ok(light.tyrePressure > 1.8);
  const hard = L.newDamageState();
  const res = L.applyImpact(hard, 110, 'FR');
  assert.equal(res.tyreRuptured, true);
  assert.ok(res.tyrePressure < 1.5);
  assert.ok(res.gripFactor < 0.7, 'ruptured tyre must cut grip hard, got ' + res.gripFactor);
  assert.ok(res.bodyDamage > 0);
});

test('tyre leak: a cut tyre loses pressure over time and then tears', () => {
  const dmg = L.newDamageState();
  dmg.tyres.RL.abrasion = 0.7; // small cut
  const before = dmg.tyres.RL.pressure;
  L.applyTyreLeak(dmg, 'RL', 10, 120);
  assert.ok(dmg.tyres.RL.pressure < before, 'cut tyre must leak');
  // driving on a ruptured tyre keeps losing pressure
  const dmg2 = L.newDamageState();
  dmg2.tyres.FL.ruptured = true;
  dmg2.tyres.FL.pressure = 1.0;
  L.applyTyreLeak(dmg2, 'FL', 10, 100);
  assert.ok(dmg2.tyres.FL.pressure < 1.0);
});

test('worst-tyre warning names the damaged wheel; healthy car has none', () => {
  const dmg = L.newDamageState();
  assert.equal(L.worstTyre(dmg), null);
  L.applyImpact(dmg, 100, 'RR');
  const w = L.worstTyre(dmg);
  assert.ok(w && w.wheel === 'RR');
});

test('recover + repair resets body and tyres; trial recovery costs 10 s, free drive 0', () => {
  const dmg = L.newDamageState();
  L.applyImpact(dmg, 110, 'FL');
  assert.ok(dmg.body > 0);
  L.repairAll(dmg);
  assert.equal(dmg.body, 0);
  assert.equal(L.gripFactor(dmg), 1);
  assert.equal(L.recoverCostSeconds('trial'), 10);
  assert.equal(L.recoverCostSeconds('free'), 0);
  assert.equal(L.recoverCostSeconds('race'), 0);
});

test('trial timing: delta vs best, ghost record validity and interpolation', () => {
  assert.equal(L.trialDeltaMs(60000, 65000), -5000);
  assert.equal(L.trialDeltaMs(70000, 65000), 5000);
  assert.equal(L.trialDeltaMs(60000, null), null);
  const samples = [
    { t: 0, sKm: 0, lat: 0 },
    { t: 10, sKm: 2, lat: 1 },
    { t: 20, sKm: 24, lat: 0 }
  ];
  assert.equal(L.ghostRecordValid(samples), true);
  assert.equal(L.ghostRecordValid(samples.slice(0, 2)), false, 'unfinished run is not a valid ghost');
  const mid = L.ghostPositionAt(samples, 5);
  assert.ok(Math.abs(mid.sKm - 1) < 0.001);
  assert.ok(Math.abs(mid.lat - 0.5) < 0.001);
  assert.equal(L.ghostPositionAt(samples, 25).sKm, 24);
});
