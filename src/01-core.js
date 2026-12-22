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
const scene = new THREE.Scene();
const FOG = 0xffd9bd;
scene.fog = new THREE.Fog(FOG, 55, 175);
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 260);

// sky gradient
(function () {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#4fb8f0'); gr.addColorStop(.45, '#9fdcf6'); gr.addColorStop(.72, '#ffe9cf'); gr.addColorStop(1, '#ffd9bd');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t;
})();

// lights
const hemi = new THREE.HemisphereLight(0xdff2ff, 0xff9c86, 2.1); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d0, 2.4); sun.position.set(-6, 14, 8); scene.add(sun); scene.add(sun.target);

// toon materials
const gradMap = (() => {
  const d = new Uint8Array([105, 105, 105, 255, 185, 185, 185, 255, 255, 255, 255, 255]);
  const t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
})();
const matCache = {};
function T(color, o) {
  o = o || {}; const key = color + '|' + (o.rim ? 1 : 0) + '|' + (o.em || 0);
  if (matCache[key]) return matCache[key];
  const m = new THREE.MeshToonMaterial({ color, gradientMap: gradMap });
  if (o.em) { m.emissive = new THREE.Color(o.em); }
  if (o.rim) {
    m.onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         float rimF = pow(1.0 - saturate(dot(normalize(vNormal), normalize(vViewPosition))), 2.6);
         totalEmissiveRadiance += vec3(1.0, 0.72, 0.5) * rimF * 0.6;`);
    };
    m.customProgramCacheKey = () => 'rim';
  }
  return (matCache[key] = m);
}
const olCache = {};
function olMat(t) {
  if (olCache[t]) return olCache[t];
  const m = new THREE.MeshBasicMaterial({ color: 0x2b1647, side: THREE.BackSide });
  m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${t.toFixed(4)};`); };
  m.customProgramCacheKey = () => 'ol' + t;
  return (olCache[t] = m);
}
const boxOlMat = new THREE.MeshBasicMaterial({ color: 0x2b1647, side: THREE.BackSide });
function outline(mesh, t) { const o = new THREE.Mesh(mesh.geometry, olMat(t || 0.03)); o.userData.ol = 1; mesh.add(o); return mesh; }
function outlineBox(mesh, t) {
  const p = mesh.geometry.parameters; const o = new THREE.Mesh(mesh.geometry, boxOlMat);
  o.scale.set(1 + 2 * t / p.width, 1 + 2 * t / p.height, 1 + 2 * t / p.depth); mesh.add(o); return mesh;
}
const G_SPH = new THREE.SphereGeometry(1, 20, 14);
const G_BOX = new THREE.BoxGeometry(1, 1, 1);
const G_CYL = new THREE.CylinderGeometry(1, 1, 1, 16);
const G_CONE = new THREE.ConeGeometry(1, 1, 12);
function M(geo, mat, x, y, z, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); if (parent) parent.add(m); return m; }
function sph(mat, sx, sy, sz, x, y, z, parent, ol) { const m = M(G_SPH, mat, x, y, z, parent); m.scale.set(sx, sy, sz); if (ol) outline(m, ol); return m; }
function box(mat, w, h, d, x, y, z, parent, ol) { const m = M(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent); if (ol) outlineBox(m, ol); return m; }
function grp(x, y, z, parent) { const g = new THREE.Group(); g.position.set(x || 0, y || 0, z || 0); if (parent) parent.add(g); return g; }
