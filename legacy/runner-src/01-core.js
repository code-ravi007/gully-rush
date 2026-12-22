/* Gajju Gully Rush - core: renderer, toon materials, helpers. All art is procedural and original. */
'use strict';
const Q = new URLSearchParams(location.search);
const MANUAL = Q.has('manual');
const LANE_W = 2.6;
const laneX = l => (l - 1) * LANE_W;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const sstep = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
function hash(n) { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); }
let _seed = 1; const rnd = () => { _seed = (_seed * 1664525 + 1013904223) >>> 0; return _seed / 4294967296; };

const store = {
  get(k, d) { try { const v = localStorage.getItem('ggr_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('ggr_' + k, JSON.stringify(v)); } catch (e) {} }
};
const S = {
  reduce: store.get('reduce', !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)),
  sound: store.get('sound', true), best: store.get('best', 0), coins: store.get('coins', 0), warned: store.get('warned', false)
};

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: MANUAL, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const FOG = 0xf0cfb4;
scene.fog = new THREE.Fog(FOG, 45, 170);
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 260);

// sky: gradient dome used as background and as the image-based light (PMREM)
(function () {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#3f86c9'); gr.addColorStop(.42, '#8fc0e2'); gr.addColorStop(.7, '#f3dcc0'); gr.addColorStop(1, '#f0cfb4');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t;
  const env = new THREE.Scene();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide })); env.add(dome);
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(4, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(14, 11, 7) })); sunDisc.position.set(-25, 30, 25); env.add(sunDisc);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, .02).texture; scene.environmentIntensity = .75;
})();

// lights: warm low sun with soft shadows + sky fill
const hemi = new THREE.HemisphereLight(0xcfe3f5, 0xd9a58e, .75); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe2b8, 3.3); sun.position.set(-9, 19, 14); scene.add(sun); scene.add(sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .04; sun.shadow.radius = 3;
const sc = sun.shadow.camera; sc.left = -20; sc.right = 20; sc.top = 40; sc.bottom = -34; sc.near = 1; sc.far = 80; sc.updateProjectionMatrix();

// PBR materials (kept the T() name so the world code stays the same)
const gradMap = null;
const matCache = {};
function T(color, o) {
  o = o || {}; const key = color + '|' + (o.r === undefined ? '' : o.r) + '|' + (o.m || 0) + '|' + (o.em || 0);
  if (matCache[key]) return matCache[key];
  const m = new THREE.MeshStandardMaterial({ color, roughness: o.r === undefined ? .78 : o.r, metalness: o.m || 0 });
  if (o.em) { m.emissive = new THREE.Color(o.em); m.emissiveIntensity = 1.4; }
  return (matCache[key] = m);
}
function outline(mesh) { return mesh; }
function outlineBox(mesh) { return mesh; }
const G_SPH = new THREE.SphereGeometry(1, 20, 14);
const G_BOX = new THREE.BoxGeometry(1, 1, 1);
const G_CYL = new THREE.CylinderGeometry(1, 1, 1, 16);
const G_CONE = new THREE.ConeGeometry(1, 1, 12);
function M(geo, mat, x, y, z, parent) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; m.position.set(x || 0, y || 0, z || 0); if (parent) parent.add(m); return m; }
function sph(mat, sx, sy, sz, x, y, z, parent, ol) { const m = M(G_SPH, mat, x, y, z, parent); m.scale.set(sx, sy, sz); if (ol) outline(m, ol); return m; }
function box(mat, w, h, d, x, y, z, parent, ol) { const m = M(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent); return m; }
function grp(x, y, z, parent) { const g = new THREE.Group(); g.position.set(x || 0, y || 0, z || 0); if (parent) parent.add(g); return g; }
