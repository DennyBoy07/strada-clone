// STRADA clone — 3D driving game (clean-room, all geometry procedural).
// Uses Three.js r160 from CDN (import map in the HTML). STRADA_LOGIC is
// inlined by the build script before this file.
import * as THREE from 'three';

const L = window.STRADA_LOGIC;
const $ = (id) => document.getElementById(id);
const clamp = L.clamp;

// ---------------- State ----------------
const state = {
  mode: 'free',            // 'free' | 'trial' | 'race'
  carId: 'corsa',
  speedKmh: 0,
  sKm: 0,                  // distance along route
  lat: 0,                  // lateral offset in metres (+ right)
  steer: 0,                // -1..1
  yawOff: 0,               // extra yaw from steering (rad)
  gear: 1, manualGear: false,
  cruise: false,
  cameraMode: 0,           // 0 chase, 1 wide, 2 hood, 3 bumper, 4 driver
  look: 0,                 // -1 left, 0 fwd, 1 right, 2 behind
  paused: false,
  photo: false,
  photoAperture: 2.8, photoFocus: 10,
  units: 'mph',
  preset: 'high',
  fpsCap: false, // 30 FPS limit (phones)
  soundOn: true, musicOn: true, soundVol: 0.7, musicVol: 0.4,
  carCustom: {
    corsa: { paint: 0xc0392b, wheels: 0x222222 },
    falco: { paint: 0xf39c12, wheels: 0x111111 },
    strale: { paint: 0x2471a3, wheels: 0x333333 }
  },
  damage: L.newDamageState(),
  timeMs: 0, trialStartMs: 0, trialFinished: false,
  trialPenaltyMs: 0,
  ghostSamples: [], ghostBest: null, ghostTimer: 0,
  racePos: 1, raceFinished: false,
  rain: false, fogDensity: 0.0012,
  touchSteer: 0, touchGas: 0, touchBrake: 0,
  fps: 60, lastFpsCheck: 0,
  started: false
};

const SETTINGS_KEY = 'strada_clone_settings_v1';
const BEST_KEY = 'strada_clone_best_trial';
const GHOST_KEY = 'strada_clone_best_ghost';
try {
  const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
  Object.assign(state, saved.settings || {});
  if (saved.carId) state.carId = saved.carId;
  if (saved.carCustom) state.carCustom = saved.carCustom;
} catch (e) { /* fresh start */ }
try {
  state.ghostBest = JSON.parse(localStorage.getItem(GHOST_KEY) || 'null');
} catch (e) { state.ghostBest = null; }

function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({
      carId: state.carId,
      carCustom: state.carCustom,
      settings: { units: state.units, preset: state.preset, fpsCap: state.fpsCap, soundOn: state.soundOn, musicOn: state.musicOn, soundVol: state.soundVol, musicVol: state.musicVol }
    }));
  } catch (e) {}
}

// ---------------- Renderer / scene ----------------
let renderer, scene, camera, sunLight, hemi, fog;
const WORLD = { scale: 100 }; // 100 world units = 1 km  (1 unit = 10 m)

function initThree() {
  renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = state.preset !== 'low';
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, state.preset === 'low' ? 1 : 2));
  $('game-container').appendChild(renderer.domElement);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87b5d9);
  scene.fog = new THREE.FogExp2(0xa8c6dd, state.fogDensity);

  camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 4000);

  hemi = new THREE.HemisphereLight(0xbfd9ff, 0x3d5a3a, 0.9);
  scene.add(hemi);
  sunLight = new THREE.DirectionalLight(0xfff2d0, 1.6);
  sunLight.position.set(300, 400, 200);
  sunLight.castShadow = state.preset === 'high';
  sunLight.shadow.camera.left = -60; sunLight.shadow.camera.right = 60;
  sunLight.shadow.camera.top = 60; sunLight.shadow.camera.bottom = -60;
  sunLight.shadow.mapSize.set(2048, 2048);
  scene.add(sunLight);
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}

// ---------------- Route ----------------
// Control points: one every 2 km. x advances 200 units per 2 km.
const ROUTE_POINTS = [];
for (let i = 0; i <= 12; i++) {
  const km = i * 2;
  const x = km * WORLD.scale;
  const z = 130 * Math.sin(i * 0.85) + 60 * Math.sin(i * 0.37 + 1.3);
  const y = L.elevationAtKm(km) / 10; // metres -> units (1 unit = 10 m)
  ROUTE_POINTS.push(new THREE.Vector3(x, y, z));
}
const routeCurve = new THREE.CatmullRomCurve3(ROUTE_POINTS, false, 'catmullrom', 0.35);
const SAMPLES = 480; // every 50 m
const routePts = routeCurve.getSpacedPoints(SAMPLES); // index -> sKm = i/SAMPLES*24
const routeTan = [];
for (let i = 0; i <= SAMPLES; i++) {
  routeTan.push(routeCurve.getTangentAt(i / SAMPLES).normalize());
}
// Visual length of the winding road (km). The speedometer is corrected by
// 24 / ROUTE_VISUAL_KM so displayed km/h matches the world the car covers.
const ROUTE_VISUAL_KM = routeCurve.getLength() / 100;
const SPEED_CORRECTION = L.ROUTE_LENGTH_KM / ROUTE_VISUAL_KM;

function pointAtKm(km) {
  const t = clamp(km / L.ROUTE_LENGTH_KM, 0, 1);
  return routeCurve.getPointAt(t);
}
function tangentAtKm(km) {
  const t = clamp(km / L.ROUTE_LENGTH_KM, 0, 1);
  return routeCurve.getTangentAt(t).normalize();
}
// Lateral offset: +lat metres to the right of travel direction.
function roadPoint(km, latM) {
  const p = pointAtKm(km).clone();
  const tan = tangentAtKm(km);
  const right = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
  p.addScaledVector(right, latM / 10);
  return p;
}

// ---------------- Procedural textures ----------------
function roadTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#33363b'; g.fillRect(0, 0, 128, 256);
  // asphalt noise
  for (let i = 0; i < 900; i++) {
    g.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.05) + ')';
    g.fillRect(Math.random() * 128, Math.random() * 256, 2, 2);
  }
  g.fillStyle = '#e8e8e8';
  g.fillRect(4, 0, 3, 256); g.fillRect(121, 0, 3, 256); // edge lines
  g.fillStyle = '#f5d76e'; g.fillRect(62, 20, 4, 90); g.fillRect(62, 150, 4, 90); // centre dashes
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function grassTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#4a7c3a'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1500; i++) {
    g.fillStyle = ['#3f6d31', '#558845', '#6a9a4f'][i % 3];
    g.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(60, 30);
  return t;
}

// ---------------- World building ----------------
const colliders = []; // not used for physics; barriers handled by lat clamp
let terrainMesh, roadMesh, rainPoints, rainVel;
const movingParts = { cableCars: [], lighthouseBeam: null, clouds: [] };

function buildTerrain() {
  const W = 2700, D = 1100, SX = 220, SZ = 90;
  const geo = new THREE.PlaneGeometry(W, D, SX, SZ);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  // Terrain hugs the road: base height = height of the nearest route sample,
  // so the road never floats above or sinks into the terrain.
  const nearestSample = (x, z) => {
    let best = 0, bestD = Infinity;
    for (let i = 0; i <= SAMPLES; i++) {
      const dx = routePts[i].x - x, dz = routePts[i].z - z;
      const d = dx * dx + dz * dz;
      if (d < bestD) { bestD = d; best = i; }
    }
    return { idx: best, dist: Math.sqrt(bestD) };
  };
  for (let v = 0; v < pos.count; v++) {
    const x = pos.getX(v) + 1200; // plane centred at x=1200
    const z = pos.getZ(v);
    const near = nearestSample(x, z);
    const km = (near.idx / SAMPLES) * 24;
    const base = routePts[near.idx].y;
    const dz = near.dist;
    // hills rise away from the road; valleys near it
    const hills = (Math.sin(x * 0.013 + 2) * Math.cos(z * 0.021) + Math.sin((x + z) * 0.007)) * 6;
    const lift = clamp((dz - 30) / 220, 0, 1) * (10 + hills);
    let y = base + lift + hills * 0.4;
    if (km < 4 && z < routePts[near.idx].z - 60) y = Math.min(y, 1.2); // lake basin at start
    pos.setY(v, y);
    pos.setX(v, x);
  }
  geo.computeVertexNormals();
  terrainMesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: grassTexture(), color: 0x9db98a }));
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);
}

function buildRoad() {
  const halfW = 0.45; // 4.5 m half-width
  const positions = [], uvs = [], indices = [];
  for (let i = 0; i <= SAMPLES; i++) {
    const km = (i / SAMPLES) * 24;
    const p = pointAtKm(km);
    const tan = routeTan[i];
    const right = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
    const l = p.clone().addScaledVector(right, -halfW);
    const r = p.clone().addScaledVector(right, halfW);
    positions.push(l.x, l.y + 0.05, l.z, r.x, r.y + 0.05, r.z);
    uvs.push(0, km * 4, 1, km * 4);
    if (i < SAMPLES) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const tex = roadTexture();
  roadMesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex }));
  roadMesh.receiveShadow = true;
  scene.add(roadMesh);

  // Guardrails: thin red/white ribbon on both edges for cliff sections
  const railMat = new THREE.MeshBasicMaterial({ color: 0xd8d8d8 });
  [ -0.55, 0.55 ].forEach((off) => {
    const pts = [];
    for (let i = 0; i <= SAMPLES; i += 2) {
      const km = (i / SAMPLES) * 24;
      pts.push(roadPoint(km, off * 10).add(new THREE.Vector3(0, 0.12, 0)));
    }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xffffff }));
    scene.add(line);
  });
}

function buildLake() {
  const geo = new THREE.PlaneGeometry(700, 420, 1, 1);
  geo.rotateX(-Math.PI / 2);
  const lake = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({ color: 0x2e6f9e, shininess: 120, transparent: true, opacity: 0.92 }));
  lake.position.set(150, 1.6, -260);
  scene.add(lake);
  // Island fortress
  const isl = new THREE.Mesh(new THREE.CylinderGeometry(18, 22, 4, 8), new THREE.MeshLambertMaterial({ color: 0x8a7a5a }));
  isl.position.set(150, 2.5, -260); scene.add(isl);
  const fort = new THREE.Mesh(new THREE.BoxGeometry(10, 8, 10), new THREE.MeshLambertMaterial({ color: 0xb8a888 }));
  fort.position.set(150, 8, -260); scene.add(fort);
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(2, 2.5, 10, 6), new THREE.MeshLambertMaterial({ color: 0x9a8a6a }));
  tower.position.set(150, 14, -260); scene.add(tower);
}

function scatterTrees() {
  const trunkGeo = new THREE.CylinderGeometry(0.12, 0.18, 0.5, 5);
  const leafGeo = new THREE.ConeGeometry(0.55, 1.6, 6);
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5a4028 });
  const leafMat = new THREE.MeshLambertMaterial({ color: 0x2d5a26 });
  const N = state.preset === 'low' ? 500 : 1400;
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, N);
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, N);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  let placed = 0, tries = 0;
  while (placed < N && tries++ < N * 12) {
    const km = Math.random() * 24;
    const side = Math.random() < 0.5 ? -1 : 1;
    const lat = side * (7 + Math.random() * 55);
    const p = roadPoint(km, lat);
    if (km < 4 && lat < 0) continue; // keep lake side clear
    const scale = 0.8 + Math.random() * 1.6;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * Math.PI);
    s.set(scale, scale, scale);
    m.compose(new THREE.Vector3(p.x, p.y + 0.25 * scale, p.z), q, s);
    trunks.setMatrixAt(placed, m);
    m.compose(new THREE.Vector3(p.x, p.y + (0.5 + 0.8) * scale, p.z), q, s);
    leaves.setMatrixAt(placed, m);
    placed++;
  }
  trunks.count = leaves.count = placed;
  trunks.castShadow = leaves.castShadow = state.preset === 'high';
  scene.add(trunks); scene.add(leaves);
}

function buildVillages() {
  const wallMat = new THREE.MeshLambertMaterial({ color: 0xe8dcc0 });
  const wallMat2 = new THREE.MeshLambertMaterial({ color: 0xd8b48a });
  const roofMat = new THREE.MeshLambertMaterial({ color: 0xa8442a });
  const mkHouse = (x, y, z, w, h, d, mat) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    body.position.y = h / 2; body.castShadow = true; g.add(body);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.75, h * 0.6, 4), roofMat);
    roof.position.y = h + h * 0.3; roof.rotation.y = Math.PI / 4; g.add(roof);
    g.position.set(x, y, z);
    g.rotation.y = Math.random() * Math.PI;
    scene.add(g);
  };
  // San Luca harbour village (8-12 km)
  for (let i = 0; i < 22; i++) {
    const km = 8.4 + Math.random() * 3.2;
    const p = roadPoint(km, (Math.random() < 0.5 ? -1 : 1) * (9 + Math.random() * 22));
    mkHouse(p.x, p.y, p.z, 1.2 + Math.random(), 0.8 + Math.random() * 0.7, 1.2, i % 2 ? wallMat : wallMat2);
  }
  // Costa d'Oro clifftop villages (20-24 km)
  for (let i = 0; i < 18; i++) {
    const km = 20.4 + Math.random() * 3.2;
    const p = roadPoint(km, (Math.random() < 0.5 ? -1 : 1) * (9 + Math.random() * 18));
    mkHouse(p.x, p.y, p.z, 1 + Math.random(), 0.8 + Math.random() * 0.6, 1, i % 2 ? wallMat2 : wallMat);
  }
  // Harbour water + footbridge at San Luca
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(500, 300),
    new THREE.MeshPhongMaterial({ color: 0x2a6f8f, shininess: 100, transparent: true, opacity: 0.9 }));
  sea.rotation.x = -Math.PI / 2;
  const hp = roadPoint(8.6, -40);
  sea.position.set(hp.x, L.elevationAtKm(8.6) / 10 - 1, hp.z);
  scene.add(sea);
}

function buildTunnelsAndBridges() {
  // Tunnels: half-cylinder shells over the road at 12.6 km and 13.4 km
  [12.6, 13.4].forEach((km) => {
    const p = pointAtKm(km);
    const tan = tangentAtKm(km);
    const shell = new THREE.Mesh(
      new THREE.CylinderGeometry(1.6, 1.6, 9, 12, 1, true, 0, Math.PI),
      new THREE.MeshLambertMaterial({ color: 0x6a6a6a, side: THREE.DoubleSide }));
    shell.rotation.z = Math.PI / 2;
    shell.rotation.y = -Math.atan2(tan.x, tan.z);
    shell.position.copy(p).add(new THREE.Vector3(0, 0.1, 0));
    scene.add(shell);
    // dark interior glow strip
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 9),
      new THREE.MeshBasicMaterial({ color: 0xffe9a8 }));
    strip.position.copy(p).add(new THREE.Vector3(0, 1.5, 0));
    strip.rotation.y = -Math.atan2(tan.x, tan.z);
    scene.add(strip);
  });
  // Viaduct pillars (1.6 km) and high bridge pillars (14.2 km)
  [1.6, 14.2].forEach((km) => {
    for (let d = -4; d <= 4; d += 2) {
      const p = roadPoint(km + d / 100, 0);
      const h = p.y + 2;
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, h, 8),
        new THREE.MeshLambertMaterial({ color: 0x9a9a9a }));
      pillar.position.set(p.x, p.y - h / 2 + 0.2, p.z);
      scene.add(pillar);
    }
  });
  // Waterfall at Bosco Verde (4.6 km)
  const fall = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 3.4),
    new THREE.MeshPhongMaterial({ color: 0xcfe8f5, transparent: true, opacity: 0.75, shininess: 140 }));
  const fp = roadPoint(4.6, -14);
  fall.position.set(fp.x, fp.y + 1.7, fp.z);
  fall.lookAt(roadPoint(4.6, 0).x, fp.y + 1.7, roadPoint(4.6, 0).z);
  scene.add(fall);
}

function buildCableCarsAndObservatory() {
  // Observatory dome at 18 km
  const op = roadPoint(18.0, -18);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 2.2, 12),
    new THREE.MeshLambertMaterial({ color: 0xd8d8d8 }));
  base.position.set(op.x, op.y + 1.1, op.z); scene.add(base);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.8, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshPhongMaterial({ color: 0xe8e8e8, shininess: 80 }));
  dome.position.set(op.x, op.y + 2.2, op.z); scene.add(dome);
  // Cable car line from valley station (16.5 km) up to observatory
  const a = roadPoint(16.5, 14); a.y += 0.5;
  const b = new THREE.Vector3(op.x, op.y + 3.2, op.z);
  const lineGeo = new THREE.BufferGeometry().setFromPoints([a, b]);
  scene.add(new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0x222222 })));
  for (let i = 0; i < 3; i++) {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.4),
      new THREE.MeshLambertMaterial({ color: 0xc0392b }));
    cab.userData = { a, b, t: i / 3, speed: 0.008 + i * 0.002 };
    scene.add(cab);
    movingParts.cableCars.push(cab);
  }
}

function buildLighthouse() {
  const p = pointAtKm(24);
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.0, 4.5, 12),
    new THREE.MeshLambertMaterial({ color: 0xf5f0e0 }));
  tower.position.set(p.x, p.y + 2.25, p.z); scene.add(tower);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.7, 12),
    new THREE.MeshLambertMaterial({ color: 0xc0392b }));
  band.position.set(p.x, p.y + 3.2, p.z); scene.add(band);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xfff2a8 }));
  lamp.position.set(p.x, p.y + 4.7, p.z); scene.add(lamp);
  const beamGeo = new THREE.ConeGeometry(1.6, 12, 12, 1, true);
  beamGeo.rotateX(Math.PI / 2);
  const beam = new THREE.Mesh(beamGeo,
    new THREE.MeshBasicMaterial({ color: 0xfff2a8, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }));
  beam.position.set(p.x, p.y + 4.7, p.z);
  scene.add(beam);
  movingParts.lighthouseBeam = beam;
  // Finish banner arch
  const arch = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.6, 2.4),
    new THREE.MeshLambertMaterial({ color: 0x2c3e50 }));
  const fp2 = roadPoint(23.98, 0);
  arch.position.set(fp2.x, fp2.y + 0.8, fp2.z);
  arch.rotation.y = -Math.atan2(tangentAtKm(24).x, tangentAtKm(24).z);
  scene.add(arch);
}

function buildSkyExtras() {
  // Clouds: flattened white spheres drifting
  for (let i = 0; i < 24; i++) {
    const g = new THREE.Group();
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
    for (let j = 0; j < 3; j++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(3 + Math.random() * 3, 8, 6), mat);
      s.position.set(j * 4 - 4, Math.random(), Math.random() * 2);
      s.scale.y = 0.35;
      g.add(s);
    }
    g.position.set(Math.random() * 2400, 60 + Math.random() * 30, (Math.random() - 0.5) * 700);
    scene.add(g);
    movingParts.clouds.push(g);
  }
  // Rain: points that fall around the camera, visible in Bosco Verde / rain weather
  const N = 1500;
  const posArr = new Float32Array(N * 3);
  rainVel = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    posArr[i * 3] = (Math.random() - 0.5) * 60;
    posArr[i * 3 + 1] = Math.random() * 25;
    posArr[i * 3 + 2] = (Math.random() - 0.5) * 60;
    rainVel[i] = 12 + Math.random() * 8;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  rainPoints = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xaaccee, size: 0.12, transparent: true, opacity: 0.6 }));
  rainPoints.visible = false;
  scene.add(rainPoints);
}

// ---------------- Cars ----------------
function buildCarMesh(carDef, ghost = false) {
  const g = new THREE.Group();
  const paint = new THREE.MeshPhongMaterial({ color: carDef.color, shininess: 90, transparent: ghost, opacity: ghost ? 0.45 : 1 });
  const dark = new THREE.MeshPhongMaterial({ color: 0x111111, shininess: 20, transparent: ghost, opacity: ghost ? 0.45 : 1 });
  const glass = new THREE.MeshPhongMaterial({ color: 0x1a2a3a, shininess: 140, transparent: true, opacity: ghost ? 0.3 : 0.75 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.09, 0.46), paint);
  body.position.y = 0.09; body.castShadow = true; g.add(body);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.06, 0.12), paint);
  nose.position.set(0, 0.075, 0.26); g.add(nose);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.22), glass);
  cabin.position.set(0, 0.17, -0.02); g.add(cabin);
  const spoiler = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.015, 0.05), dark);
  spoiler.position.set(0, 0.16, -0.24); g.add(spoiler);
  // headlights / taillights
  const hl = new THREE.MeshBasicMaterial({ color: 0xfff6c0 });
  const tl = new THREE.MeshBasicMaterial({ color: 0xff2222 });
  [[-0.06, 0.32], [0.06, 0.32]].forEach(([x, z]) => {
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 0.01), hl);
    h.position.set(x, 0.09, z); g.add(h);
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 0.01), tl);
    t.position.set(x, 0.09, -0.235); g.add(t);
  });
  // wheels
  const wheelGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.03, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheels = [];
  [[-0.09, 0.15], [0.09, 0.15], [-0.09, -0.15], [0.09, -0.15]].forEach(([x, z]) => {
    const w = new THREE.Mesh(wheelGeo, new THREE.MeshPhongMaterial({ color: carDef.wheelColor }));
    w.position.set(x, 0.045, z);
    g.add(w); wheels.push(w);
  });
  g.userData.wheels = wheels;
  return g;
}

let playerCar, ghostCar, smokeGroup;
const aiCars = [];
const AI_DEFS = [
  { name: 'AI · Vega', color: 0x8e44ad, top: 265, skill: 0.96 },
  { name: 'AI · Milo', color: 0x16a085, top: 258, skill: 0.93 },
  { name: 'AI · Rina', color: 0xd4ac0d, top: 272, skill: 0.98 },
  { name: 'AI · Kofi', color: 0x2c3e50, top: 250, skill: 0.90 },
  { name: 'AI · Lena', color: 0xe67e22, top: 262, skill: 0.94 }
];

function carDefFor(id) {
  const c = state.carCustom[id] || {};
  return Object.assign({}, L.CARS[id], { color: c.paint != null ? c.paint : L.CARS[id].color, wheelColor: c.wheels != null ? c.wheels : L.CARS[id].wheelColor });
}

function spawnCars() {
  playerCar = buildCarMesh(carDefFor(state.carId));
  scene.add(playerCar);
  ghostCar = buildCarMesh(carDefFor(state.carId), true);
  ghostCar.visible = false;
  scene.add(ghostCar);
  AI_DEFS.forEach((def, i) => {
    const mesh = buildCarMesh({ color: def.color, wheelColor: 0x111111 });
    scene.add(mesh);
    aiCars.push({ def, mesh, sKm: -0.05 - i * 0.06, lat: (i % 2 ? 1.5 : -1.5), speedKmh: 0, finished: false, finishMs: null });
  });
  // Damage smoke: grey puffs trailing a battered car
  smokeGroup = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5),
      new THREE.MeshBasicMaterial({ color: 0x888888, transparent: true, opacity: 0 }));
    s.userData.seed = Math.random() * 10;
    smokeGroup.add(s);
  }
  scene.add(smokeGroup);
}

function setCar(carId) {
  state.carId = carId;
  rebuildCar();
  saveSettings();
  toast(L.CARS[carId].name + ' selected — ' + L.CARS[carId].engine);
}

function rebuildCar() {
  if (!playerCar) return;
  scene.remove(playerCar);
  playerCar = buildCarMesh(carDefFor(state.carId));
  scene.add(playerCar);
  scene.remove(ghostCar);
  ghostCar = buildCarMesh(carDefFor(state.carId), true);
  ghostCar.visible = false;
  scene.add(ghostCar);
  // place the fresh mesh where the old one was
  const p = roadPoint(state.sKm, state.lat);
  playerCar.position.copy(p);
}

// ---------------- Audio (WebAudio synth) ----------------
let audioCtx = null, engineOsc1, engineOsc2, engineGain, musicNodes = [], musicTimer = null;
function ensureAudio() {
  if (audioCtx) return;
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    engineGain = audioCtx.createGain(); engineGain.gain.value = 0;
    engineGain.connect(audioCtx.destination);
    engineOsc1 = audioCtx.createOscillator(); engineOsc1.type = 'sawtooth';
    engineOsc2 = audioCtx.createOscillator(); engineOsc2.type = 'square';
    const g2 = audioCtx.createGain(); g2.gain.value = 0.4;
    engineOsc1.connect(engineGain); engineOsc2.connect(g2); g2.connect(engineGain);
    engineOsc1.start(); engineOsc2.start();
  } catch (e) { audioCtx = null; }
}
function updateEngineSound() {
  if (!audioCtx || !state.soundOn) { if (engineGain) engineGain.gain.value = 0; return; }
  const rpm = 0.25 + (state.speedKmh / L.CARS[state.carId].topSpeedKmh) * 0.75;
  const base = 55 + rpm * 220;
  engineOsc1.frequency.value = base;
  engineOsc2.frequency.value = base * 1.5 + 3;
  engineGain.gain.value = state.soundVol * (0.05 + rpm * 0.1) * (state.speedKmh > 1 ? 1 : 0.3);
}
// Two simple synth music tracks (toggle with N / cycle with track button).
const MUSIC_TRACKS = [
  { name: 'Coastline Drive', chords: [[220, 277, 330], [174, 220, 261], [196, 246, 293], [164, 207, 246]] },
  { name: 'Mountain Pass', chords: [[196, 246, 293], [146, 220, 293], [174, 261, 329], [130, 196, 261]] }
];
let musicTrackIdx = 0, musicStep = 0;
function playMusicStep() {
  if (!audioCtx || !state.musicOn) return;
  const track = MUSIC_TRACKS[musicTrackIdx];
  const chord = track.chords[musicStep % track.chords.length];
  chord.forEach((f, i) => {
    const o = audioCtx.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0, audioCtx.currentTime);
    g.gain.linearRampToValueAtTime(state.musicVol * 0.12, audioCtx.currentTime + 0.1);
    g.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 1.9);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + 2);
  });
  musicStep++;
}
function startMusic() { if (musicTimer) return; musicTimer = setInterval(playMusicStep, 500); }
function stopMusic() { if (musicTimer) { clearInterval(musicTimer); musicTimer = null; } }

// ---------------- Input ----------------
const keys = {};
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  keys[e.code] = true;
  ensureAudio();
  if (e.code === 'Escape') { togglePause(); return; }
  if (state.photo) {
    if (e.code === 'KeyF') { state.photoAperture = state.photoAperture >= 16 ? 1.4 : state.photoAperture * 1.4; toast('Aperture f/' + state.photoAperture.toFixed(1)); }
    if (e.code === 'KeyG') { state.photoFocus = state.photoFocus >= 50 ? 2 : state.photoFocus + 4; toast('Focus ' + state.photoFocus.toFixed(0) + ' m'); }
    if (e.code === 'Enter') { savePhoto(); }
    if (e.code === 'KeyP') { exitPhoto(); }
    return;
  }
  switch (e.code) {
    case 'KeyC': state.cameraMode = (state.cameraMode + 1) % 5; toast('Camera: ' + ['Chase', 'Wide', 'Hood', 'Bumper', 'Driver'][state.cameraMode]); break;
    case 'KeyR': recover(); break;
    case 'KeyV': if (state.mode === 'free') { state.cruise = !state.cruise; toast(state.cruise ? 'Cruise on' : 'Cruise off'); } break;
    case 'KeyM': state.soundOn = !state.soundOn; toast(state.soundOn ? 'Engine sound on' : 'Engine sound off'); saveSettings(); break;
    case 'KeyN': state.musicOn = !state.musicOn; state.musicOn ? startMusic() : stopMusic(); toast(state.musicOn ? 'Music on — ' + MUSIC_TRACKS[musicTrackIdx].name : 'Music off'); saveSettings(); break;
    case 'KeyH': toggleInstruments(); break;
    case 'KeyF': toggleFullscreen(); break;
    case 'KeyP': enterPhoto(); break;
    case 'KeyZ': shiftDown(); break;
    case 'KeyX': shiftUp(); break;
  }
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

function shiftDown() { state.manualGear = true; state.gear = Math.max(1, state.gear - 1); }
function shiftUp() { state.manualGear = true; state.gear = Math.min(7, state.gear + 1); }
function toggleInstruments() { $('hud').classList.toggle('minimal'); }
function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
}

// Gamepad polling
function pollGamepad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const p of pads) {
    if (!p || !p.connected) continue;
    const steer = p.axes[0] || 0;
    const gas = (p.buttons[7] && p.buttons[7].value) || 0;
    const brake = (p.buttons[6] && p.buttons[6].value) || 0;
    const lookX = p.axes[2] || 0;
    if (Math.abs(steer) > 0.08) state.steer = steer;
    if (gas > 0.05) state.touchGas = gas;
    if (brake > 0.05) state.touchBrake = brake;
    if (Math.abs(lookX) > 0.5) state.look = lookX > 0 ? 1 : -1;
    if (p.buttons[0] && p.buttons[0].pressed) state.handbrake = true;
    if (p.buttons[3] && p.buttons[3].pressed) state.cameraMode = (state.cameraMode + 1) % 5;
    if (p.buttons[5] && p.buttons[5].pressed) shiftUp();
    if (p.buttons[4] && p.buttons[4].pressed) shiftDown();
    break;
  }
}

// Touch controls
function setupTouch() {
  const wheel = $('touch-wheel'), gas = $('touch-gas'), brake = $('touch-brake');
  let wheelDrag = null;
  wheel.addEventListener('pointerdown', (e) => { wheelDrag = { x: e.clientX, start: state.touchSteer }; wheel.setPointerCapture(e.pointerId); });
  wheel.addEventListener('pointermove', (e) => {
    if (!wheelDrag) return;
    state.touchSteer = clamp(wheelDrag.start + (e.clientX - wheelDrag.x) / 120, -1, 1);
    wheel.style.transform = 'rotate(' + (state.touchSteer * 140) + 'deg)';
  });
  const endDrag = () => { wheelDrag = null; state.touchSteer = 0; wheel.style.transform = 'rotate(0deg)'; };
  wheel.addEventListener('pointerup', endDrag); wheel.addEventListener('pointercancel', endDrag);
  const hold = (el, prop) => {
    el.addEventListener('pointerdown', (e) => { state[prop] = 1; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointerup', () => { state[prop] = 0; });
    el.addEventListener('pointercancel', () => { state[prop] = 0; });
  };
  hold(gas, 'touchGas'); hold(brake, 'touchBrake');
  if ('ontouchstart' in window || navigator.maxTouchPoints > 0) $('touch-controls').style.display = 'block';
}

// ---------------- Physics ----------------
function stepPhysics(dt) {
  const car = L.CARS[state.carId];
  const grip = car.grip * L.gripFactor(state.damage);
  const gas = (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) || state.touchGas || (state.cruise ? 0.55 : 0);
  const brake = (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0) || state.touchBrake;
  state.handbrake = keys['Space'] || state.handbrake === true;
  const steerIn = (keys['KeyA'] || keys['ArrowLeft'] ? -1 : 0) + (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) + state.touchSteer;
  state.steer += (clamp(steerIn, -1, 1) - state.steer) * Math.min(1, dt * 8);

  // Acceleration with gear cap
  let accel = 0;
  if (gas > 0) {
    const gearCap = state.manualGear ? (state.gear / 7) * car.topSpeedKmh : car.topSpeedKmh;
    const falloff = clamp(1 - state.speedKmh / Math.max(1, gearCap), 0, 1);
    accel = car.accelKmhPerSec * gas * (0.25 + 0.75 * falloff) * grip;
  }
  if (brake > 0) {
    if (state.speedKmh > 2) accel -= car.brakeKmhPerSec * brake;
    else accel -= 14; // reverse
  }
  if (state.handbrake) { accel -= 55; }
  // drag + rolling resistance
  accel -= state.speedKmh * 0.012 + 1.5;
  // off-road drag
  const offRoad = Math.abs(state.lat) > 5;
  if (offRoad) accel -= 22;
  state.speedKmh = clamp(state.speedKmh + accel * dt, -28, car.topSpeedKmh);
  if (Math.abs(state.speedKmh) < 0.4 && !gas) state.speedKmh = 0;

  // Steering: yaw + lateral movement, scaled by speed and handling
  const speedMs = state.speedKmh / 3.6;
  const steerEffect = state.steer * car.handling * (state.handbrake ? 1.6 : 1) * clamp(Math.abs(speedMs) / 12, 0, 1);
  state.yawOff += (steerEffect * 0.55 - state.yawOff) * Math.min(1, dt * 6);
  state.lat += steerEffect * speedMs * dt * (state.handbrake ? 1.35 : 0.85) * grip;
  state.lat = clamp(state.lat, -14, 14);

  // Barrier contact at road edge (|lat| > 4.2 m)
  if (Math.abs(state.lat) > 4.2 && state.speedKmh > 5) {
    const impactSpeed = Math.abs(state.speedKmh);
    state.lat = Math.sign(state.lat) * 4.2;
    if (impactSpeed > 25) {
      const wheel = state.lat > 0 ? (Math.random() < 0.5 ? 'FR' : 'RR') : (Math.random() < 0.5 ? 'FL' : 'RL');
      const res = L.applyImpact(state.damage, impactSpeed, wheel);
      state.speedKmh *= 0.55;
      if (res.tyreRuptured) toast('⚠ Tyre ruptured — ' + wheel + ' wheel! Grip reduced. Press R to recover & repair.');
      else toast('⚠ Barrier hit — body damage ' + Math.round(res.bodyDamage) + '%');
      if (state.mode === 'trial') state.trialPenaltyMs += 3000;
    } else {
      state.speedKmh *= 0.9;
    }
  }
  // Off-road tyre wear
  if (offRoad && Math.abs(state.speedKmh) > 10) {
    const w = state.lat > 0 ? 'FR' : 'FL';
    const t = state.damage.tyres[w];
    t.abrasion = clamp(t.abrasion + dt * 0.02, 0, 1);
    L.applyTyreLeak(state.damage, w, dt, state.speedKmh);
  }
  // Slow tyre leak over time for damaged tyres
  Object.keys(state.damage.tyres).forEach((w) => L.applyTyreLeak(state.damage, w, dt, state.speedKmh));

  state.sKm = clamp(state.sKm + (speedMs * dt) / 1000 * SPEED_CORRECTION, 0, 24);
  state.timeMs += dt * 1000;

  // Auto gear
  if (!state.manualGear) state.gear = L.gearForSpeedKmh(Math.abs(state.speedKmh), car) === 'N' ? 1 : parseInt(L.gearForSpeedKmh(Math.abs(state.speedKmh), car), 10);

  // Place the car mesh
  const p = roadPoint(state.sKm, state.lat);
  const tan = tangentAtKm(state.sKm);
  playerCar.position.copy(p);
  playerCar.rotation.y = Math.atan2(tan.x, tan.z) + Math.PI + state.yawOff * 0.4;
  // wheel spin
  const spin = speedMs * dt / 0.045;
  playerCar.userData.wheels.forEach((w) => { w.rotation.x += spin; });
  playerCar.userData.wheels[0].rotation.y = state.steer * 0.35;
  playerCar.userData.wheels[1].rotation.y = state.steer * 0.35;
}

function recover() {
  const cost = L.recoverCostSeconds(state.mode);
  state.lat = 0; state.yawOff = 0; state.speedKmh = 0;
  L.repairAll(state.damage);
  if (cost > 0) { state.trialPenaltyMs += cost * 1000; toast('Recovered & repaired — +' + cost + 's penalty in trial'); }
  else toast('Recovered & repaired');
}

// ---------------- AI + ghost + race ----------------
function stepAI(dt) {
  aiCars.forEach((ai) => {
    if (ai.finished) return;
    const target = ai.def.top * ai.def.skill;
    const curveSlow = 0.92 + 0.08 * Math.sin(ai.sKm * 2.1 + ai.def.top);
    ai.speedKmh += clamp(target * curveSlow - ai.speedKmh, -40 * dt, 18 * dt);
    ai.sKm += (ai.speedKmh / 3.6) * dt / 1000 * SPEED_CORRECTION;
    ai.lat = Math.sin(ai.sKm * 1.7 + ai.def.top) * 1.8;
    if (ai.sKm >= 24) { ai.finished = true; ai.finishMs = state.timeMs; }
    const p = roadPoint(Math.max(0, ai.sKm), ai.lat);
    const tan = tangentAtKm(Math.max(0, ai.sKm));
    ai.mesh.position.copy(p);
    ai.mesh.rotation.y = Math.atan2(tan.x, tan.z) + Math.PI;
    ai.mesh.visible = ai.sKm >= 0;
  });
  if (state.mode === 'race') {
    let pos = 1;
    aiCars.forEach((ai) => { if (ai.sKm > state.sKm) pos++; });
    state.racePos = pos;
  }
}

function stepGhost(dt) {
  if (state.mode !== 'trial' || state.trialFinished) { ghostCar.visible = false; return; }
  state.ghostTimer += dt;
  if (state.ghostTimer >= 0.25) {
    state.ghostTimer = 0;
    state.ghostSamples.push({ t: (state.timeMs - state.trialStartMs) / 1000, sKm: state.sKm, lat: state.lat });
  }
  if (state.ghostBest && L.ghostRecordValid(state.ghostBest.samples)) {
    const gp = L.ghostPositionAt(state.ghostBest.samples, (state.timeMs - state.trialStartMs) / 1000);
    if (gp && gp.sKm < 24) {
      ghostCar.visible = true;
      const p = roadPoint(gp.sKm, gp.lat);
      const tan = tangentAtKm(gp.sKm);
      ghostCar.position.copy(p);
      ghostCar.rotation.y = Math.atan2(tan.x, tan.z) + Math.PI;
    } else ghostCar.visible = false;
  }
}

function checkTrialFinish() {
  if (state.mode === 'trial' && !state.trialFinished && state.sKm >= 24) {
    state.trialFinished = true;
    const totalMs = (state.timeMs - state.trialStartMs) + state.trialPenaltyMs;
    const best = JSON.parse(localStorage.getItem(BEST_KEY) || 'null');
    const isBest = !best || totalMs < best.ms;
    if (isBest) {
      localStorage.setItem(BEST_KEY, JSON.stringify({ ms: totalMs, car: state.carId, date: new Date().toISOString() }));
      if (L.ghostRecordValid(state.ghostSamples)) {
        localStorage.setItem(GHOST_KEY, JSON.stringify({ ms: totalMs, samples: state.ghostSamples }));
        state.ghostBest = { ms: totalMs, samples: state.ghostSamples };
      }
    }
    $('finish-banner').style.display = 'block';
    $('finish-text').textContent = 'Time trial finished: ' + L.formatTime(totalMs) +
      (best ? ' (best ' + L.formatTime(best.ms) + ')' : '') + (isBest ? ' — NEW BEST!' : '');
    setTimeout(() => { $('finish-banner').style.display = 'none'; }, 9000);
  }
  if (state.mode === 'race' && !state.raceFinished && state.sKm >= 24) {
    state.raceFinished = true;
    $('finish-banner').style.display = 'block';
    $('finish-text').textContent = 'Race finished — you placed #' + state.racePos + ' of 6';
    setTimeout(() => { $('finish-banner').style.display = 'none'; }, 9000);
  }
}

function startMode(mode) {
  state.mode = mode;
  state.sKm = 0; state.lat = 0; state.speedKmh = 0; state.yawOff = 0;
  state.damage = L.newDamageState();
  state.timeMs = 0; state.trialStartMs = 0; state.trialFinished = false; state.raceFinished = false;
  state.trialPenaltyMs = 0; state.ghostSamples = []; state.ghostTimer = 0; state.cruise = false;
  aiCars.forEach((ai, i) => { ai.sKm = -0.05 - i * 0.06; ai.speedKmh = 0; ai.finished = false; ai.finishMs = null; });
  if (mode === 'trial') {
    state.trialStartMs = 0;
    toast('Time trial — Lago di Sera to Punta Stella, 24 km. Beat your best!');
  } else if (mode === 'race') {
    toast('Road race vs 5 AI cars — first to the lighthouse wins!');
  } else {
    toast('Free drive — explore the 24 km Passo Sera road. V = cruise, P = photo mode.');
  }
  closePause();
}

// ---------------- Weather / lighting ----------------
function updateWeather() {
  const km = state.sKm;
  const region = L.regionAtKm(km);
  // Rain in Bosco Verde, fog in Val di Rocca, sunset on the coast
  state.rain = km >= 4 && km < 8;
  rainPoints.visible = state.rain;
  const inTunnel = (km > 12.55 && km < 12.75) || (km > 13.35 && km < 13.55);
  let fogD = 0.0012;
  if (km >= 12 && km < 16) fogD = 0.0022;
  if (km >= 20) fogD = 0.0009;
  if (inTunnel) fogD = 0.006;
  scene.fog.density += (fogD - scene.fog.density) * 0.02;
  // Sunset progression after 20 km
  const sunset = clamp((km - 19) / 5, 0, 1);
  const skyDay = new THREE.Color(0x87b5d9), skySet = new THREE.Color(0xe8905a);
  scene.background.lerpColors(skyDay, skySet, sunset);
  scene.fog.color.copy(scene.background);
  sunLight.color.lerpColors(new THREE.Color(0xfff2d0), new THREE.Color(0xff9a4d), sunset);
  sunLight.position.set(300 - sunset * 250, 400 - sunset * 260, 200);
  hemi.intensity = 0.9 - sunset * 0.35;
  if (inTunnel) hemi.intensity = 0.25;
  // Rain follows camera
  if (rainPoints.visible) {
    rainPoints.position.copy(camera.position);
    const pos = rainPoints.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let y = pos.getY(i) - rainVel[i] * 0.016;
      if (y < 0) y = 25;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
  }
  // Moving world bits
  movingParts.cableCars.forEach((cab) => {
    cab.userData.t += cab.userData.speed * 0.016;
    if (cab.userData.t > 1) cab.userData.t = 0;
    cab.position.lerpVectors(cab.userData.a, cab.userData.b, cab.userData.t);
  });
  if (movingParts.lighthouseBeam) movingParts.lighthouseBeam.rotation.y += 0.01;
  movingParts.clouds.forEach((c) => { c.position.x += 0.15; if (c.position.x > 2450) c.position.x = -50; });
}

// ---------------- Cameras ----------------
const CAM_NAMES = ['Chase', 'Wide', 'Hood', 'Bumper', 'Driver'];
let photoOrbit = { theta: 0.6, phi: 0.35, dist: 2.2 };
function updateCamera(dt) {
  const p = playerCar.position;
  const tan = tangentAtKm(state.sKm);
  const yaw = Math.atan2(tan.x, tan.z);
  const fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
  const lookYaw = state.look === 2 ? Math.PI : (state.look === 1 ? -1.1 : state.look === -1 ? 1.1 : 0);
  let camPos, lookAt;
  if (state.photo) {
    const th = photoOrbit.theta, ph = photoOrbit.phi;
    camPos = new THREE.Vector3(
      p.x + Math.sin(th) * Math.cos(ph) * photoOrbit.dist,
      p.y + Math.sin(ph) * photoOrbit.dist + 0.3,
      p.z + Math.cos(th) * Math.cos(ph) * photoOrbit.dist);
    lookAt = p.clone().add(new THREE.Vector3(0, 0.15, 0));
  } else if (state.cameraMode === 0) { // chase
    camPos = p.clone().addScaledVector(fwd, -0.85).add(new THREE.Vector3(0, 0.42, 0));
    lookAt = p.clone().addScaledVector(fwd, 1.5);
  } else if (state.cameraMode === 1) { // wide
    camPos = p.clone().addScaledVector(fwd, -1.6).add(new THREE.Vector3(0, 0.8, 0));
    lookAt = p.clone().addScaledVector(fwd, 2);
  } else if (state.cameraMode === 2) { // hood
    camPos = p.clone().addScaledVector(fwd, 0.18).add(new THREE.Vector3(0, 0.22, 0));
    lookAt = p.clone().addScaledVector(fwd, 3);
  } else if (state.cameraMode === 3) { // bumper
    camPos = p.clone().addScaledVector(fwd, 0.28).add(new THREE.Vector3(0, 0.08, 0));
    lookAt = p.clone().addScaledVector(fwd, 3);
  } else { // driver
    camPos = p.clone().addScaledVector(fwd, -0.02).add(new THREE.Vector3(0, 0.2, 0));
    lookAt = p.clone().addScaledVector(fwd, 3);
  }
  if (lookYaw && !state.photo) {
    const rot = new THREE.Matrix4().makeRotationY(lookYaw);
    const dir = lookAt.clone().sub(camPos).applyMatrix4(rot);
    lookAt = camPos.clone().add(dir);
  }
  camera.position.lerp(camPos, state.photo ? 1 : Math.min(1, dt * 10));
  camera.lookAt(lookAt);
  camera.fov = state.photo ? 55 : (state.cameraMode === 1 ? 74 : 68);
  camera.updateProjectionMatrix();
}

// ---------------- HUD ----------------
let toastTimer = null;
function toast(msg) {
  const el = $('toast');
  el.textContent = msg; el.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.style.display = 'none'; }, 4500);
}

function fmtSpeed(kmh) {
  return state.units === 'mph' ? Math.round(L.kmhToMph(kmh)) + ' mph' : Math.round(kmh) + ' km/h';
}

function updateHUD() {
  const car = L.CARS[state.carId];
  $('hud-speed').textContent = fmtSpeed(Math.abs(state.speedKmh));
  $('hud-gear').textContent = state.speedKmh < -0.5 ? 'R' : (state.manualGear ? String(state.gear) : L.gearForSpeedKmh(Math.abs(state.speedKmh), car));
  const region = L.regionAtKm(state.sKm);
  $('hud-region').textContent = region.name;
  const lm = L.landmarkAhead(state.sKm);
  $('hud-landmark').textContent = '▸ ' + lm.name + ' — ' + lm.distKm.toFixed(1) + ' km';
  $('hud-distance').textContent = state.sKm.toFixed(1) + ' / 24.0 km';
  const elapsed = state.mode === 'trial'
    ? (state.timeMs - state.trialStartMs) + state.trialPenaltyMs
    : state.timeMs;
  $('hud-time').textContent = L.formatTime(elapsed);
  const best = JSON.parse(localStorage.getItem(BEST_KEY) || 'null');
  if (state.mode === 'trial' && best) {
    const d = L.trialDeltaMs(elapsed, best.ms);
    $('hud-best').textContent = 'Best ' + L.formatTime(best.ms) + '  (' + (d <= 0 ? '-' : '+') + L.formatTime(Math.abs(d)) + ')';
  } else if (state.mode === 'trial') {
    $('hud-best').textContent = 'Best — no time yet';
  } else if (state.mode === 'race') {
    $('hud-best').textContent = 'Position ' + state.racePos + ' / 6';
  } else {
    $('hud-best').textContent = 'Free drive';
  }
  // Damage / tyre warning
  const worst = L.worstTyre(state.damage);
  const warnEl = $('hud-warning');
  if (worst) {
    warnEl.style.display = 'block';
    warnEl.textContent = '⚠ ' + worst.wheel + ' tyre: ' +
      (worst.tyre.ruptured ? 'RUPTURED' : 'pressure ' + worst.tyre.pressure.toFixed(1) + ' bar') +
      ' · body ' + Math.round(state.damage.body) + '% · press R to repair';
  } else if (state.damage.body > 0) {
    warnEl.style.display = 'block';
    warnEl.textContent = 'Body damage ' + Math.round(state.damage.body) + '% · press R to repair';
  } else warnEl.style.display = 'none';
  $('hud-mode').textContent = { free: 'FREE DRIVE', trial: 'TIME TRIAL', race: 'ROAD RACE' }[state.mode];
  $('hud-car').textContent = car.name;
  // Route progress bar
  $('route-fill').style.width = (state.sKm / 24 * 100).toFixed(1) + '%';
  // Minimap
  drawMinimap();
}

function drawMinimap() {
  const c = $('minimap'), g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = '#ddd'; g.lineWidth = 2; g.beginPath();
  routePts.forEach((pt, i) => {
    const x = 8 + (pt.x / 2400) * (c.width - 16);
    const y = 8 + ((pt.z + 380) / 760) * (c.height - 16);
    i === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
  });
  g.stroke();
  // region ticks
  g.fillStyle = '#ffd76e';
  L.REGIONS.forEach((r) => {
    const pt = pointAtKm(r.startKm);
    g.fillRect(8 + (pt.x / 2400) * (c.width - 16) - 2, 8 + ((pt.z + 380) / 760) * (c.height - 16) - 2, 4, 4);
  });
  // player dot
  const pp = playerCar.position;
  const px = 8 + (pp.x / 2400) * (c.width - 16);
  const py = 8 + ((pp.z + 380) / 760) * (c.height - 16);
  g.fillStyle = '#ff4444'; g.beginPath(); g.arc(px, py, 4, 0, Math.PI * 2); g.fill();
  // AI dots
  g.fillStyle = '#44aaff';
  aiCars.forEach((ai) => {
    if (ai.sKm < 0) return;
    const ap = ai.mesh.position;
    g.beginPath(); g.arc(8 + (ap.x / 2400) * (c.width - 16), 8 + ((ap.z + 380) / 760) * (c.height - 16), 2.5, 0, Math.PI * 2); g.fill();
  });
}

// ---------------- Photo mode ----------------
function enterPhoto() {
  state.photo = true;
  $('photo-panel').style.display = 'block';
  $('hud').style.opacity = '0.25';
  toast('Photo mode — drag to reframe, wheel to zoom, F aperture, G focus, Enter saves PNG, P exits');
}
function exitPhoto() {
  state.photo = false;
  $('photo-panel').style.display = 'none';
  $('hud').style.opacity = '1';
}
function savePhoto() {
  try {
    renderer.render(scene, camera);
    const url = renderer.domElement.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = 'strada-passo-sera-' + state.sKm.toFixed(1) + 'km.png';
    a.click();
    toast('Photo saved as PNG');
  } catch (e) { toast('Photo save failed: ' + e.message); }
}
function setupPhotoDrag() {
  const el = renderer.domElement;
  let dragging = false, lx = 0, ly = 0;
  el.addEventListener('pointerdown', (e) => { if (state.photo) { dragging = true; lx = e.clientX; ly = e.clientY; } });
  el.addEventListener('pointermove', (e) => {
    if (!dragging || !state.photo) return;
    photoOrbit.theta += (e.clientX - lx) * 0.005;
    photoOrbit.phi = clamp(photoOrbit.phi + (e.clientY - ly) * 0.004, 0.05, 1.4);
    lx = e.clientX; ly = e.clientY;
  });
  el.addEventListener('pointerup', () => { dragging = false; });
  el.addEventListener('wheel', (e) => {
    if (!state.photo) return;
    e.preventDefault();
    photoOrbit.dist = clamp(photoOrbit.dist + e.deltaY * 0.003, 0.8, 8);
  }, { passive: false });
}

// ---------------- Pause menu ----------------
function togglePause() {
  if (state.photo) { exitPhoto(); return; }
  state.paused = !state.paused;
  $('pause-menu').style.display = state.paused ? 'block' : 'none';
  if (!state.paused) { $('panel-car').style.display = 'none'; $('panel-route').style.display = 'none'; $('panel-controls').style.display = 'none'; $('panel-settings').style.display = 'none'; }
}
function closePause() {
  state.paused = false;
  $('pause-menu').style.display = 'none';
  ['panel-car', 'panel-route', 'panel-controls', 'panel-settings'].forEach((id) => { $(id).style.display = 'none'; });
}
function showPanel(id) {
  ['panel-car', 'panel-route', 'panel-controls', 'panel-settings'].forEach((p) => { $(p).style.display = p === id ? 'block' : 'none'; });
}
function buildMenu() {
  // Car select
  const carList = $('car-list');
  Object.values(L.CARS).forEach((c) => {
    const b = document.createElement('button');
    b.className = 'menu-btn';
    b.textContent = c.name + ' — ' + c.engine + ' · top ' + c.topSpeedKmh + ' km/h';
    b.onclick = () => { setCar(c.id); showPanel(''); };
    carList.appendChild(b);
  });
  // Route jump
  const routeList = $('route-list');
  L.REGIONS.forEach((r) => {
    const b = document.createElement('button');
    b.className = 'menu-btn';
    b.textContent = r.startKm + ' km — ' + r.name + ' (' + r.desc + ')';
    b.onclick = () => { state.sKm = r.startKm + 0.05; state.lat = 0; state.speedKmh = 0; closePause(); toast('Jumped to ' + r.name); };
    routeList.appendChild(b);
  });
  // Paint / wheel customiser (saved per car)
  const PAINTS = [0xc0392b, 0xf39c12, 0x2471a3, 0x1a1a1a, 0xf0f0f0, 0x27ae60, 0x8e44ad, 0x16a085];
  const WHEELS = [0x111111, 0x888888, 0xc9a227];
  const cust = $('customise');
  const paintRow = document.createElement('div');
  paintRow.textContent = 'Paint — ' + L.CARS[state.carId].name + ': ';
  PAINTS.forEach((col) => {
    const b = document.createElement('button');
    b.style.cssText = 'width:26px;height:26px;border-radius:50%;border:2px solid #fff;margin:2px;cursor:pointer;background:#' + col.toString(16).padStart(6, '0');
    b.onclick = () => { state.carCustom[state.carId].paint = col; saveSettings(); rebuildCar(); };
    paintRow.appendChild(b);
  });
  const wheelRow = document.createElement('div');
  wheelRow.textContent = 'Wheels: ';
  WHEELS.forEach((col) => {
    const b = document.createElement('button');
    b.style.cssText = 'width:26px;height:26px;border-radius:50%;border:2px solid #fff;margin:2px;cursor:pointer;background:#' + col.toString(16).padStart(6, '0');
    b.onclick = () => { state.carCustom[state.carId].wheels = col; saveSettings(); rebuildCar(); };
    wheelRow.appendChild(b);
  });
  cust.appendChild(paintRow); cust.appendChild(wheelRow);
  // Settings bindings
  $('set-units').value = state.units;
  $('set-preset').value = state.preset;
  $('set-fpscap').checked = !!state.fpsCap;
  $('set-fpscap').onchange = (e) => { state.fpsCap = e.target.checked; saveSettings(); };
  $('set-sound').checked = state.soundOn;
  $('set-music').checked = state.musicOn;
  $('set-soundvol').value = state.soundVol;
  $('set-musicvol').value = state.musicVol;
  $('set-units').onchange = (e) => { state.units = e.target.value; saveSettings(); };
  $('set-preset').onchange = (e) => {
    state.preset = e.target.value; saveSettings(); applyPreset();
    toast('Graphics preset: ' + state.preset + ' (restart the page for full effect on terrain density)');
  };
  $('set-sound').onchange = (e) => { state.soundOn = e.target.checked; saveSettings(); };
  $('set-music').onchange = (e) => {
    state.musicOn = e.target.checked; saveSettings();
    state.musicOn ? startMusic() : stopMusic();
  };
  $('set-soundvol').oninput = (e) => { state.soundVol = parseFloat(e.target.value); saveSettings(); };
  $('set-musicvol').oninput = (e) => { state.musicVol = parseFloat(e.target.value); saveSettings(); };
  // Menu buttons
  $('btn-resume').onclick = closePause;
  $('btn-car').onclick = () => showPanel('panel-car');
  $('btn-route').onclick = () => showPanel('panel-route');
  $('btn-photo').onclick = () => { closePause(); enterPhoto(); };
  $('btn-controls').onclick = () => showPanel('panel-controls');
  $('btn-settings').onclick = () => showPanel('panel-settings');
  $('btn-race').onclick = () => startMode('race');
  $('btn-trial').onclick = () => startMode('trial');
  $('btn-free').onclick = () => startMode('free');
  // Look keys Q/E/B
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyQ') state.look = -1;
    if (e.code === 'KeyE') state.look = 1;
    if (e.code === 'KeyB') state.look = 2;
  });
  window.addEventListener('keyup', (e) => {
    if (['KeyQ', 'KeyE', 'KeyB'].includes(e.code)) state.look = 0;
  });
  // Photo panel buttons
  $('photo-exit').onclick = exitPhoto;
  $('photo-save').onclick = savePhoto;
  // Start overlay
  $('start-free').onclick = () => { $('start-screen').style.display = 'none'; ensureAudio(); startMusic(); startMode('free'); };
  $('start-trial').onclick = () => { $('start-screen').style.display = 'none'; ensureAudio(); startMusic(); startMode('trial'); };
  $('start-race').onclick = () => { $('start-screen').style.display = 'none'; ensureAudio(); startMusic(); startMode('race'); };
}

function applyPreset() {
  if (!renderer) return;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, state.preset === 'low' ? 1 : 2));
  renderer.shadowMap.enabled = state.preset !== 'low';
  sunLight.castShadow = state.preset === 'high';
}

// Damage smoke trailing a battered car (visible body-damage feedback).
function updateSmoke(now) {
  if (!smokeGroup) return;
  const dmg = state.damage.body;
  smokeGroup.children.forEach((s, i) => {
    if (dmg < 15) { s.material.opacity = 0; return; }
    const t = (now / 1000 + s.userData.seed + i * 0.7) % 1.2;
    const tan = tangentAtKm(state.sKm);
    const back = playerCar.position.clone().addScaledVector(tan, -0.35 - t * 0.9);
    back.x += Math.sin(s.userData.seed * 7 + now / 300) * 0.15;
    back.y += 0.15 + t * 0.55;
    s.position.copy(back);
    const sc = 0.6 + t;
    s.scale.set(sc, sc, sc);
    s.material.opacity = (dmg / 100) * 0.5 * (1 - t / 1.2);
  });
}

function updatePhotoDof() {
  // Tilt-shift style depth cue: wide aperture (f/1.4) blurs top/bottom of frame.
  const el = $('photo-dof');
  if (!state.photo) { el.style.display = 'none'; return; }
  el.style.display = 'block';
  const blurPx = clamp((16 - state.photoAperture) / 14.6, 0, 1) * 7;
  el.style.backdropFilter = 'blur(' + blurPx.toFixed(1) + 'px)';
  el.style.webkitBackdropFilter = 'blur(' + blurPx.toFixed(1) + 'px)';
}

// ---------------- Main loop ----------------
let lastT = performance.now(), fpsFrames = 0, fpsTime = 0, lastRenderT = 0;
function loop(now) {
  requestAnimationFrame(loop);
  // 30 FPS limit option (phones): skip rendering faster than 33 ms
  if (state.fpsCap && now - lastRenderT < 33) return;
  lastRenderT = now;
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  fpsFrames++; fpsTime += dt;
  if (fpsTime >= 1) {
    state.fps = fpsFrames / fpsTime;
    fpsFrames = 0; fpsTime = 0;
    // Adaptive resolution: drop pixel ratio if struggling
    if (state.fps < 28 && renderer.getPixelRatio() > 1) {
      renderer.setPixelRatio(Math.max(1, renderer.getPixelRatio() - 0.25));
    }
  }
  if (!state.paused && !state.photo && state.started) {
    pollGamepad();
    stepPhysics(dt);
    stepAI(dt);
    stepGhost(dt);
    checkTrialFinish();
    updateEngineSound();
  }
  if (!state.paused) {
    updateWeather();
    updateCamera(dt);
    updateSmoke(now);
    updatePhotoDof();
  }
  if (state.started) updateHUD();
  renderer.render(scene, camera);
}

// ---------------- Boot ----------------
function boot() {
  try {
    initThree();
    buildTerrain();
    buildRoad();
    buildLake();
    scatterTrees();
    buildVillages();
    buildTunnelsAndBridges();
    buildCableCarsAndObservatory();
    buildLighthouse();
    buildSkyExtras();
    spawnCars();
    buildMenu();
    setupTouch();
    setupPhotoDrag();
    // Place player at start
    const p = roadPoint(0, 0);
    playerCar.position.copy(p);
    state.started = true;
    $('loading').style.display = 'none';
    $('hud').style.display = 'block';
    $('start-screen').style.display = 'block';
    updateHUD();
    requestAnimationFrame(loop);
  } catch (err) {
    $('loading').textContent = 'Failed to start: ' + err.message + ' — try a browser with WebGL 2 enabled.';
    console.error(err);
  }
}

window.addEventListener('error', (e) => {
  if (!$('loading')) return;
  if (e.message && e.message.indexOf('THREE') >= 0) {
    $('loading').textContent = 'Could not load Three.js from the CDN — check your internet connection and reload.';
  }
});
boot();
