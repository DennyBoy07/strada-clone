// STRADA clone — pure game logic (no DOM, no Three.js).
// Shared by the play file (inlined at build time) and the Node tests.
// Units: distances in km for the route, speeds in km/h, time in ms.
(function (root) {
  'use strict';

  var ROUTE_LENGTH_KM = 24;

  // Elevation profile (metres) — piecewise-linear control points, km -> m.
  var ELEVATION_POINTS = [
    [0, 20], [4, 140], [8, 320], [12, 760], [16, 1480], [20, 940], [24, 60]
  ];

  var REGIONS = [
    {
      name: 'Lago di Sera', startKm: 0, endKm: 4,
      desc: 'Lake road, long viaducts, island fortress',
      landmarks: [
        { km: 0.0, name: 'Lago di Sera' },
        { km: 1.6, name: 'Viaduct of Sera' },
        { km: 2.8, name: 'Island Fortress' }
      ]
    },
    {
      name: 'Bosco Verde', startKm: 4, endKm: 8,
      desc: 'Waterfall, woodland creek, rock shelters',
      landmarks: [
        { km: 4.6, name: 'Bosco Verde Waterfall' },
        { km: 6.1, name: 'Woodland Creek' },
        { km: 7.2, name: 'Rock Shelters' }
      ]
    },
    {
      name: 'San Luca', startKm: 8, endKm: 12,
      desc: 'Harbour, footbridge, villages',
      landmarks: [
        { km: 8.4, name: 'San Luca Harbour' },
        { km: 9.8, name: 'Footbridge' },
        { km: 11.0, name: 'San Luca Village' }
      ]
    },
    {
      name: 'Val di Rocca', startKm: 12, endKm: 16,
      desc: 'Upper valley, tunnels, high bridge',
      landmarks: [
        { km: 12.6, name: 'Rocca Tunnel' },
        { km: 14.2, name: 'High Bridge' },
        { km: 15.4, name: 'Upper Valley' }
      ]
    },
    {
      name: 'Passo delle Aquile', startKm: 16, endKm: 20,
      desc: 'Cable cars, observatory',
      landmarks: [
        { km: 16.5, name: 'Cable Car Station' },
        { km: 18.0, name: 'Observatory' },
        { km: 19.2, name: 'Eagle Pass Summit' }
      ]
    },
    {
      name: 'Costa d\'Oro', startKm: 20, endKm: 24,
      desc: 'Clifftop villages, sunset run to Punta Stella',
      landmarks: [
        { km: 20.8, name: 'Clifftop Village' },
        { km: 22.4, name: 'Golden Coast' },
        { km: 24.0, name: 'Punta Stella Lighthouse' }
      ]
    }
  ];

  var CARS = {
    corsa: {
      id: 'corsa', name: 'Corsa 6S',
      engine: 'Twin-turbo flat six, broad torque, analogue cluster',
      topSpeedKmh: 292, accelKmhPerSec: 26, grip: 0.86, handling: 0.82,
      brakeKmhPerSec: 62, color: 0xc0392b, wheelColor: 0x222222
    },
    falco: {
      id: 'falco', name: 'Falco R',
      engine: 'NA V10, fast shifts, high revs, digital race instrument',
      topSpeedKmh: 318, accelKmhPerSec: 31, grip: 0.92, handling: 0.88,
      brakeKmhPerSec: 68, color: 0xf39c12, wheelColor: 0x111111
    },
    strale: {
      id: 'strale', name: 'Strale 82',
      engine: 'Turbo V6, light, rear-led handling, mechanical instruments',
      topSpeedKmh: 276, accelKmhPerSec: 24, grip: 0.80, handling: 0.95,
      brakeKmhPerSec: 58, color: 0x2471a3, wheelColor: 0x333333
    }
  };

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  function routeLengthKm() { return ROUTE_LENGTH_KM; }

  function elevationAtKm(km) {
    km = clamp(km, 0, ROUTE_LENGTH_KM);
    for (var i = 0; i < ELEVATION_POINTS.length - 1; i++) {
      var a = ELEVATION_POINTS[i], b = ELEVATION_POINTS[i + 1];
      if (km >= a[0] && km <= b[0]) {
        var t = (km - a[0]) / (b[0] - a[0]);
        return a[1] + (b[1] - a[1]) * t;
      }
    }
    return ELEVATION_POINTS[ELEVATION_POINTS.length - 1][1];
  }

  function regionAtKm(km) {
    km = clamp(km, 0, ROUTE_LENGTH_KM - 0.001);
    for (var i = 0; i < REGIONS.length; i++) {
      if (km >= REGIONS[i].startKm && km < REGIONS[i].endKm) return REGIONS[i];
    }
    return REGIONS[REGIONS.length - 1];
  }

  function allLandmarks() {
    var out = [];
    REGIONS.forEach(function (r) {
      r.landmarks.forEach(function (lm) { out.push({ km: lm.km, name: lm.name, region: r.name }); });
    });
    return out.sort(function (a, b) { return a.km - b.km; });
  }

  // Next landmark at or after km (the finish lighthouse counts as a landmark).
  function landmarkAhead(km) {
    var lms = allLandmarks();
    for (var i = 0; i < lms.length; i++) {
      if (lms[i].km >= km - 0.001) {
        return { name: lms[i].name, distKm: Math.max(0, lms[i].km - km), region: lms[i].region };
      }
    }
    return { name: 'Punta Stella Lighthouse', distKm: 0, region: 'Costa d\'Oro' };
  }

  function kmhToMph(kmh) { return kmh * 0.621371; }
  function mphToKmh(mph) { return mph / 0.621371; }

  function formatTime(ms) {
    if (ms == null || !isFinite(ms)) return '--:--.---';
    var totalSec = ms / 1000;
    var m = Math.floor(totalSec / 60);
    var s = Math.floor(totalSec % 60);
    var mil = Math.floor(ms % 1000);
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + '.' + String(mil).padStart(3, '0');
  }

  function gearForSpeedKmh(kmh, car) {
    // 7-speed box; top gear reached near top speed.
    var ratio = clamp(kmh / car.topSpeedKmh, 0, 1);
    var g = Math.floor(ratio * 7) + 1;
    if (kmh <= 0.5) return 'N';
    return String(Math.min(7, g));
  }

  // ---- Damage model -------------------------------------------------------
  // Tyre state: pressure (bar), heat (0-1), abrasion (0-1), fatigue (0-1).
  function newTyre() { return { pressure: 2.2, heat: 0.2, abrasion: 0, fatigue: 0, ruptured: false }; }
  function newDamageState() {
    return {
      body: 0, // 0-100 %
      tyres: { FL: newTyre(), FR: newTyre(), RL: newTyre(), RR: newTyre() }
    };
  }

  // Impact with a barrier / wall. impactSpeedKmh = speed at contact.
  // Returns a summary; mutates dmg.
  function applyImpact(dmg, impactSpeedKmh, wheel) {
    var w = wheel || 'FL';
    var severity = clamp(impactSpeedKmh / 120, 0, 1); // 120 km/h+ = worst
    dmg.body = clamp(dmg.body + severity * 22, 0, 100);
    var tyre = dmg.tyres[w];
    tyre.abrasion = clamp(tyre.abrasion + severity * 0.5, 0, 1);
    tyre.fatigue = clamp(tyre.fatigue + severity * 0.4, 0, 1);
    tyre.pressure = clamp(tyre.pressure - severity * 0.9, 0, 2.2);
    if (severity > 0.55) tyre.ruptured = true; // wheel-arch strike ruptures tyre
    if (tyre.pressure < 1.2) tyre.ruptured = tyre.ruptured || severity > 0.35;
    return {
      bodyDamage: dmg.body,
      wheel: w,
      tyreRuptured: tyre.ruptured,
      tyrePressure: tyre.pressure,
      gripFactor: gripFactor(dmg)
    };
  }

  // Small cut: slow leak that worsens with driving (per second of driving).
  function applyTyreLeak(dmg, wheel, dtSec, speedKmh) {
    var tyre = dmg.tyres[wheel];
    if (tyre.ruptured) {
      tyre.pressure = clamp(tyre.pressure - 0.12 * dtSec, 0, 2.2);
    } else if (tyre.abrasion > 0.55) {
      // small cut leaks slowly, tears as speed/heat rise
      var leak = 0.02 * dtSec * (1 + speedKmh / 120);
      tyre.pressure = clamp(tyre.pressure - leak, 0, 2.2);
      if (tyre.pressure < 1.0) tyre.ruptured = true;
    }
    tyre.heat = clamp(tyre.heat + (speedKmh / 300) * dtSec * 0.05 - 0.01 * dtSec, 0, 1);
    return tyre;
  }

  // Overall grip multiplier from tyre condition (1.0 = healthy).
  function gripFactor(dmg) {
    var worst = 1;
    Object.keys(dmg.tyres).forEach(function (k) {
      var t = dmg.tyres[k];
      var f = 1;
      if (t.ruptured) f = 0.55;
      else if (t.pressure < 1.2) f = 0.7;
      else if (t.pressure < 1.8) f = 0.88;
      f -= t.abrasion * 0.1;
      if (f < worst) worst = f;
    });
    return clamp(worst, 0.4, 1);
  }

  // Worst damaged wheel for the HUD warning, or null.
  function worstTyre(dmg) {
    var worst = null, worstScore = 0;
    Object.keys(dmg.tyres).forEach(function (k) {
      var t = dmg.tyres[k];
      var score = (t.ruptured ? 2 : 0) + (2.2 - t.pressure) + t.abrasion + t.fatigue;
      if (score > worstScore) { worstScore = score; worst = { wheel: k, tyre: t, score: score }; }
    });
    return worstScore > 0.45 ? worst : null;
  }

  // Recover + repair: resets car to road centre, repairs body/tyres.
  // In a time trial it costs a fixed time penalty (original: hits and recovery cost time).
  function recoverCostSeconds(mode) { return mode === 'trial' ? 10 : 0; }

  function repairAll(dmg) {
    dmg.body = 0;
    Object.keys(dmg.tyres).forEach(function (k) { dmg.tyres[k] = newTyre(); });
    return dmg;
  }

  // ---- Time trial / ghost -------------------------------------------------
  // A ghost sample: { t (s), sKm, lat (m lateral offset) }.
  function ghostRecordValid(samples) {
    return Array.isArray(samples) && samples.length >= 2 &&
      samples[samples.length - 1].sKm >= ROUTE_LENGTH_KM - 0.01;
  }

  function ghostPositionAt(samples, tSec) {
    if (!samples || samples.length === 0) return null;
    if (tSec <= samples[0].t) return samples[0];
    for (var i = 1; i < samples.length; i++) {
      if (samples[i].t >= tSec) {
        var a = samples[i - 1], b = samples[i];
        var f = (tSec - a.t) / Math.max(0.0001, b.t - a.t);
        return { t: tSec, sKm: a.sKm + (b.sKm - a.sKm) * f, lat: a.lat + (b.lat - a.lat) * f };
      }
    }
    return samples[samples.length - 1];
  }

  function trialDeltaMs(playerMs, bestMs) {
    if (bestMs == null) return null;
    return playerMs - bestMs; // negative = ahead of best
  }

  var LOGIC = {
    ROUTE_LENGTH_KM: ROUTE_LENGTH_KM,
    REGIONS: REGIONS,
    CARS: CARS,
    clamp: clamp,
    routeLengthKm: routeLengthKm,
    elevationAtKm: elevationAtKm,
    regionAtKm: regionAtKm,
    allLandmarks: allLandmarks,
    landmarkAhead: landmarkAhead,
    kmhToMph: kmhToMph,
    mphToKmh: mphToKmh,
    formatTime: formatTime,
    gearForSpeedKmh: gearForSpeedKmh,
    newTyre: newTyre,
    newDamageState: newDamageState,
    applyImpact: applyImpact,
    applyTyreLeak: applyTyreLeak,
    gripFactor: gripFactor,
    worstTyre: worstTyre,
    recoverCostSeconds: recoverCostSeconds,
    repairAll: repairAll,
    ghostRecordValid: ghostRecordValid,
    ghostPositionAt: ghostPositionAt,
    trialDeltaMs: trialDeltaMs
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = LOGIC;
  root.STRADA_LOGIC = LOGIC;
})(typeof window !== 'undefined' ? window : globalThis);
