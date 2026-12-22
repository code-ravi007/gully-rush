/* World: street, buildings, bunting, props, trains, barriers, coins, particles. */
const SLOT = 14, ROAD_W = 9.8;
const PAL = [['#d98f7e', '#f3e4d2', '#3a2c3a'], ['#e3bc6f', '#f6ecd2', '#2d4a5c'], ['#8fbfb0', '#eef5ee', '#5a3040'], ['#d58aa0', '#f5e6ea', '#33406a'], ['#a99bcf', '#eeeaf5', '#5a3a30'], ['#e4a273', '#f6e8da', '#2d4f4c'], ['#86b3d4', '#e9f1f6', '#5a3040']];
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function facadeTex(p) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = p[0]; g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(0, 108, 128, 20);
  g.fillStyle = p[1]; g.fillRect(0, 0, 128, 7); g.fillRect(0, 118, 128, 10);
  g.fillStyle = p[1]; rrect(g, 26, 20, 76, 92, 6); g.fill();
  g.fillStyle = p[2]; g.beginPath(); g.moveTo(34, 106); g.lineTo(34, 52); g.arc(64, 52, 30, Math.PI, 0); g.lineTo(94, 106); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(40, 100); g.lineTo(40, 56); g.arc(52, 56, 12, Math.PI, 0); g.lineTo(64, 100); g.closePath(); g.fill();
  g.fillStyle = p[1]; g.fillRect(62, 24, 4, 86);
  g.fillStyle = '#3a1d63'; g.fillRect(18, 108, 92, 5);
  for (let x = 20; x < 110; x += 12) g.fillRect(x, 108, 3, 10);
  // weathering: rain streaks under the sill, plaster speckle, damp patches
  for (let i = 0; i < 7; i++) { const x = 30 + hash(i + p[0].length) * 70; const gr = g.createLinearGradient(0, 112, 0, 128); gr.addColorStop(0, 'rgba(40,25,30,.22)'); gr.addColorStop(1, 'rgba(40,25,30,0)'); g.fillStyle = gr; g.fillRect(x, 112, 2 + hash(i) * 4, 16); }
  const gl = g.createLinearGradient(0, 20, 0, 110); gl.addColorStop(0, 'rgba(255,255,255,.18)'); gl.addColorStop(.5, 'rgba(255,255,255,0)'); gl.addColorStop(1, 'rgba(0,0,0,.18)'); g.fillStyle = gl; g.beginPath(); g.moveTo(34, 106); g.lineTo(34, 52); g.arc(64, 52, 30, Math.PI, 0); g.lineTo(94, 106); g.closePath(); g.fill();
  for (let i = 0; i < 260; i++) { g.fillStyle = hash(i * 1.3) > .5 ? 'rgba(255,255,255,.06)' : 'rgba(60,30,30,.07)'; g.fillRect(hash(i) * 128, hash(i + 500) * 128, 1 + hash(i + 9) * 3, 1 + hash(i + 19) * 3); }
  g.fillStyle = 'rgba(70,40,40,.08)'; g.fillRect(0, 0, 128, 14);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function trainTex() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 256);
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.6, 'rgba(60,40,30,.0)'); gr.addColorStop(1, 'rgba(60,40,30,.38)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  g.fillStyle = 'rgba(0,0,0,.28)'; for (let i = 0; i <= 5; i++) g.fillRect(i * 51.2 - 1, 0, 2, 256);
  g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, 150, 64, 2); g.fillRect(0, 50, 64, 2);
  for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(30,20,20,.06)'; g.fillRect(hash(i) * 64, hash(i + 40) * 256, 1 + hash(i + 3) * 2, 3 + hash(i + 8) * 18); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const bMats = PAL.map(p => new THREE.MeshStandardMaterial({ map: facadeTex(p), roughness: .92, metalness: 0 }));
const bGeos = [3, 4, 5, 6, 7].map(fl => {
  const w = 8, h = fl * 3.2, d = SLOT - .3, g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv, nrm = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(nrm.getX(i)), ny = Math.abs(nrm.getY(i));
    if (ny > .5) { uv.setXY(i, .01, .01); continue; }
    const wide = nx > .5 ? d : w; uv.setXY(i, uv.getX(i) * wide / 3.2, uv.getY(i) * fl);
  }
  g.translate(0, h / 2, 0); return g;
});
const roofMat = T(0xc86a5c), trimMat = T(0xfff0e0);

// street texture
function streetTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d'); const pxu = 512 / ROAD_W;
  g.fillStyle = '#c98e80'; g.fillRect(0, 0, 512, 512);
  g.fillStyle = 'rgba(160,70,80,.10)';
  for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(hash(i) * 512, hash(i + 90) * 512, 20 + hash(i + 7) * 40, 10 + hash(i + 3) * 20, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 220; i++) { g.fillStyle = hash(i * 2.1) > .5 ? 'rgba(255,230,210,.10)' : 'rgba(70,30,40,.12)'; g.fillRect(hash(i) * 512, hash(i + 77) * 512, 1 + hash(i + 5) * 4, 1 + hash(i + 6) * 3); }
  for (let i = 0; i < 14; i++) { g.strokeStyle = 'rgba(70,30,40,.22)'; g.lineWidth = 1.2; g.beginPath(); let x = hash(i * 3) * 512, y = hash(i * 3 + 1) * 512; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (hash(i * 9 + k) - .5) * 40; y += hash(i * 5 + k) * 30; g.lineTo(x, y); } g.stroke(); }
  for (const l of [-1, 0, 1]) {
    const cx = 256 + l * LANE_W * pxu;
    g.fillStyle = 'rgba(90,40,50,.10)'; g.fillRect(cx - 1.55 * pxu, 0, 3.1 * pxu, 512);
    // sleepers
    for (let y = 0; y < 512; y += 64) {
      g.fillStyle = '#9d6459'; g.fillRect(cx - 1.25 * pxu, y + 10, 2.5 * pxu, 16);
      g.fillStyle = '#a96d62'; g.fillRect(cx - 1.25 * pxu, y + 10, 2.5 * pxu, 6);
    }
    for (const r of [-.72, .72]) { g.fillStyle = '#2a2028'; g.fillRect(cx + r * pxu - 6, 0, 12, 512); g.fillStyle = '#9d9aa6'; g.fillRect(cx + r * pxu - 3, 0, 6, 512); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
const ground = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_W, 200), new THREE.MeshStandardMaterial({ map: streetTex(), roughness: .88 }));
ground.receiveShadow = true; ground.rotation.x = -Math.PI / 2; ground.material.map.repeat.set(1, 200 / 8); scene.add(ground);
const walk = [-1, 1].map(s => { const m = M(new THREE.PlaneGeometry(4, 200), T(0xc98270, { r: .95 }), s * (ROAD_W / 2 + 2), -.005, 0, scene); m.rotation.x = -Math.PI / 2; return m; });
const kerb = [-1, 1].map(s => box(T(0xffe3cf), .3, .3, 200, s * (ROAD_W / 2 + .1), .1, 0, scene));
const far = M(new THREE.PlaneGeometry(200, 200), T(0x9c6a60, { r: 1 }), 0, -.02, 0, scene); far.rotation.x = -Math.PI / 2;

// glow at end of street
const glow = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 2, 64, 64, 64); r.addColorStop(0, 'rgba(255,250,220,1)'); r.addColorStop(.3, 'rgba(255,230,170,.55)'); r.addColorStop(1, 'rgba(255,220,160,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .85 }));
  s.scale.set(120, 80, 1); scene.add(s); return s;
})();

// building slots
const SLOT_POOL = 16, slots = [];
const AWN = [0xc8405a, 0xd9a52e, 0x2a9d8f, 0x6a52c8, 0xd9742e];
const POWDER = [0xd62a82, 0xe6820a, 0x16a898, 0x7a45d6, 0xe8c200, 0x3a8fe0];
for (let i = 0; i < SLOT_POOL; i++) {
  const sl = { idx: null, sides: [] };
  for (const s of [-1, 1]) {
    const g = grp(0, 0, 0, scene);
    const b = new THREE.Mesh(bGeos[0], bMats[0]); b.castShadow = b.receiveShadow = true; b.position.x = s * (ROAD_W / 2 + 2.6 + 4); g.add(b);
    const roof = box(roofMat, 8.4, .5, SLOT - .1, b.position.x, 0, 0, g); const tr = box(trimMat, 8.6, .35, SLOT - .05, b.position.x, 0, 0, g);
    const awn = box(T(0xff4d6d), 2.6, .16, 3.4, s * (ROAD_W / 2 + 1.3), 3.3, 0, g, .03); awn.rotation.z = -s * .22;
    const stall = grp(s * (ROAD_W / 2 + 1.7), 0, 0, g);
    box(T(0xb06a3b), 1.6, .9, 2.6, 0, .45, 0, stall, .04); box(T(0xffe9c9), 1.7, .06, 2.7, 0, .93, 0, stall);
    const cones = []; for (let k = 0; k < 4; k++) { const c = M(G_CONE, T(0xff2f92), 0, 1.2, -.9 + k * .6, stall); c.scale.set(.27, .5, .27); outline(c, .02); cones.push(c); }
    const pot = grp(s * (ROAD_W / 2 + .6), 0, 4, g); M(G_CYL, T(0xd86a3a), 0, .3, 0, pot).scale.set(.35, .6, .35); sph(T(0x2fbf6a), .5, .5, .5, 0, .85, 0, pot, .03);
    for (let k = 0; k < 3; k++) { const p = pot.children[k]; }
    g.userData = { b, roof, tr, awn, stall, cones, pot, s };
    sl.sides.push(g);
  }
  slots.push(sl);
}
function setupSlot(sl, idx) {
  sl.idx = idx; const zc = -(idx + .5) * SLOT;
  for (const g of sl.sides) {
    const u = g.userData, h = hash(idx * 3.7 + u.s * 11.3);
    const fl = 3 + Math.floor(hash(idx * 5.1 + u.s * 2.2) * 5);
    u.b.geometry = bGeos[fl - 3]; u.b.material = bMats[Math.floor(hash(idx * 1.9 + u.s) * bMats.length)];
    const H = fl * 3.2; u.roof.position.y = H + .25; u.tr.position.y = H - .05;
    g.position.z = zc;
    u.awn.material = T(AWN[Math.floor(hash(idx * 7 + u.s * 4) * AWN.length)]);
    const hasStall = h > .35; u.stall.visible = hasStall; u.awn.visible = !hasStall;
    u.stall.position.z = (h - .5) * 5;
    u.cones.forEach((c, k) => { c.material = T(POWDER[Math.floor(hash(idx * 2.3 + k * 5.1 + u.s) * POWDER.length)]); });
    u.pot.visible = hash(idx * 9.1 + u.s) > .4; u.pot.position.z = 4 + hash(idx * 3 + 1) * 2 * u.s;
  }
}
// bunting
const FLAGC = [0xd9487f, 0x1fa99b, 0xe6b83a, 0xe07a35, 0x7a58d6, 0x4aa6d6];
function makeBunting() {
  const n = 18, pos = [], col = [], span = ROAD_W + 5.2;
  const sag = x => 3.0 * (1 - Math.pow(x / (span / 2), 2));
  for (let i = 0; i < n; i++) {
    const x0 = -span / 2 + (i + .15) * span / n, x1 = x0 + span / n * .7, xm = (x0 + x1) / 2; const c = new THREE.Color(FLAGC[i % FLAGC.length]);
    const y = x => 11.6 - sag(x) * .0 - (3.0 - sag(x));
    pos.push(x0, y(x0), 0, x1, y(x1), 0, xm, y(xm) - 1.15, 0); for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  const rope = new THREE.Mesh(new THREE.BoxGeometry(span, .06, .06), new THREE.MeshBasicMaterial({ color: 0x3a1d63 })); rope.position.y = 11.5; rope.userData.rope = 1;
  const g = new THREE.Group(); g.add(m); scene.add(g); return g;
}
const bunt = []; for (let i = 0; i < 9; i++) { const b = makeBunting(); b.userData.i = null; bunt.push(b); }

function updateWorld(pz, t) {
  const iMin = Math.floor(-(pz + 18) / SLOT), iMax = Math.floor(-(pz - 165) / SLOT);
  const used = new Set();
  for (const sl of slots) if (sl.idx !== null && sl.idx >= iMin && sl.idx <= iMax) used.add(sl.idx); else sl.idx = null;
  for (let i = iMin; i <= iMax; i++) if (!used.has(i)) { const f = slots.find(s => s.idx === null); if (f) { setupSlot(f, i); used.add(i); } }
  // bunting every 2nd slot
  const bset = new Set(); for (const b of bunt) if (b.userData.i !== null && b.userData.i >= iMin && b.userData.i <= iMax) bset.add(b.userData.i); else b.userData.i = null;
  for (let i = iMin; i <= iMax; i++) if (i % 2 === 0 && !bset.has(i)) { const f = bunt.find(b => b.userData.i === null); if (f) { f.userData.i = i; f.position.z = -i * SLOT; bset.add(i); } }
  for (const b of bunt) { b.visible = b.userData.i !== null; if (b.visible && !S.reduce) b.rotation.x = Math.sin(t * 1.8 + b.userData.i) * .015; else b.rotation.x = 0; }
  const gz = Math.round((pz - 70) / 8) * 8; ground.position.z = gz; for (const w of walk) w.position.z = pz - 70; for (const k of kerb) k.position.z = pz - 70; far.position.z = pz - 70;
  glow.position.set(0, 13, pz - 165);
}

// ---------------- Obstacles ----------------
const TRAIN_COL = [0xe27b35, 0x2b9a8f, 0xe0b23a, 0xc95577, 0x6677d0];
const TRAIN_L = 14;
function makeTrain() {
  const g = new THREE.Group(), body = T(0xf58a3d);
  const bm = box(new THREE.MeshStandardMaterial({ color: 0xf58a3d, roughness: .45, metalness: .35, map: trainTex() }), 2.2, 2.6, TRAIN_L, 0, 2.1, -TRAIN_L / 2, g, .06); g.userData.body = bm;
  box(T(0x2a2832, { r: .6, m: .4 }), 2.0, .55, TRAIN_L - .8, 0, .62, -TRAIN_L / 2, g, .04);
  const roof = box(T(0x9a96a8), 2.0, .22, TRAIN_L, 0, 3.5, -TRAIN_L / 2, g, .05);
  for (let k = 0; k < 4; k++) box(T(0x77738a), .8, .22, 1.4, 0, 3.72, -2.2 - k * 3.2, g, .03);
  const win = T(0x1b2740, { r: .15, m: .6 }), shine = T(0xbfd9ee, { r: .1, m: .2 });
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { box(win, .06, .85, 1.7, s * 1.11, 2.55, -1.6 - k * 2.6, g); box(shine, .07, .12, 1.5, s * 1.115, 2.85, -1.6 - k * 2.6, g); }
  // front
  box(win, 1.55, .95, .08, 0, 2.7, .02, g, .02); box(shine, 1.4, .12, .09, 0, 3.0, .03, g);
  box(T(0x35324a), 2.1, .3, .3, 0, .95, .1, g, .04);
  sph(T(0xfff3a0, { em: 0xffcc33 }), .22, .22, .12, -.6, 1.55, .04, g, .02); sph(T(0xfff3a0, { em: 0xffcc33 }), .22, .22, .12, .6, 1.55, .04, g, .02);
  box(T(0x35324a), 1.0, .5, .1, 0, 1.6, .04, g);
  return g;
}
function makeCrates() {
  const g = new THREE.Group(); const cols = [0x2fc4ff, 0xffc233, 0xff4d8d];
  for (let k = 0; k < 3; k++) {
    box(T(cols[k]), 1.9 - k * .1, .3, 1.0, 0, .15 + k * .3, 0, g, .035);
    box(T(0x2b1647), .12, .22, 1.02, -.5 + k * .5, .15 + k * .3, 0, g);
  }
  return g;
}
function makeBeam() {
  const g = new THREE.Group();
  for (const s of [-1, 1]) box(T(0x7a4a2c), .22, 2.3, .22, s * 1.1, 1.15, 0, g, .04);
  box(T(0xd23fa0), 2.5, .42, .3, 0, 1.36, 0, g, .045);
  box(T(0xffe45e), 2.3, .12, .32, 0, 1.36, 0, g);
  for (const s of [-1, 1]) { const f = M(G_CONE, T(0xffe45e), s * .7, 2.05, 0, g); f.scale.set(.2, .5, .2); outline(f, .03); }
  return g;
}
const pools = { train: [], low: [], high: [] };
function getOb(type) {
  let o = pools[type].find(x => !x.active);
  if (!o) { o = { type, active: false, mesh: type === 'train' ? makeTrain() : type === 'low' ? makeCrates() : makeBeam() }; scene.add(o.mesh); pools[type].push(o); }
  o.active = true; o.mesh.visible = true; return o;
}
const obs = [];
function spawnOb(type, lane, z, colorIdx) {
  const o = getOb(type); o.lane = lane; o.z0 = z; o.nm = false; o.minClear = 9;
  o.depth = type === 'train' ? TRAIN_L : type === 'low' ? 1.0 : .3;
  o.z1 = z - o.depth; o.hw = type === 'train' ? 1.1 : 1.1;
  o.mesh.position.set(laneX(lane), 0, type === 'train' ? z : z - o.depth / 2);
  if (type === 'train') o.mesh.userData.body.material.color.setHex(TRAIN_COL[colorIdx % TRAIN_COL.length]);
  obs.push(o); return o;
}
function freeOb(o) { o.active = false; o.mesh.visible = false; }

// ---------------- Coins (instanced) ----------------
const COIN_MAX = 180;
const coinGeo = new THREE.CylinderGeometry(.46, .46, .1, 22); coinGeo.rotateX(Math.PI / 2);
const coinMat = new THREE.MeshStandardMaterial({ color: 0xf3b73a, metalness: 1, roughness: .28, emissive: 0x3a2200 });
const rimGeo = new THREE.TorusGeometry(.43, .06, 8, 22);
const rimMat = new THREE.MeshStandardMaterial({ color: 0xe39a1a, metalness: 1, roughness: .35, emissive: 0x2a1400 });
const starShape = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .1 : .24, a = i * Math.PI / 5 + Math.PI / 2; (i ? s.lineTo : s.moveTo).call(s, Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return s; })();
const starGeo = new THREE.ShapeGeometry(starShape);
const iCoin = new THREE.InstancedMesh(coinGeo, coinMat, COIN_MAX), iRim = new THREE.InstancedMesh(rimGeo, rimMat, COIN_MAX);
const iStarF = new THREE.InstancedMesh(starGeo, rimMat, COIN_MAX), iStarB = new THREE.InstancedMesh(starGeo, rimMat, COIN_MAX);
for (const m of [iCoin, iRim, iStarF, iStarB]) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); }
const coins = []; for (let i = 0; i < COIN_MAX; i++) coins.push({ alive: false, x: 0, y: 0, z: 0, ph: 0, pop: 0 });
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
function addCoin(x, y, z) { const c = coins.find(c => !c.alive); if (!c) return; c.alive = true; c.x = x; c.y = y; c.z = z; c.ph = z * .5; c.pop = 0; }
function updateCoins(t, pz, collect) {
  for (let i = 0; i < COIN_MAX; i++) {
    const c = coins[i];
    if (c.alive && c.z > pz + 14) c.alive = false;
    let sc = 0;
    if (c.alive) {
      if (collect) collect(c);
      sc = 1;
    }
    if (c.alive) {
      _e.set(0, t * 3.2 + c.ph, 0); _q.setFromEuler(_e); _p.set(c.x, c.y + Math.sin(t * 3 + c.ph) * .06, c.z); _s.setScalar(sc);
      _m.compose(_p, _q, _s); iCoin.setMatrixAt(i, _m); iRim.setMatrixAt(i, _m);
      _m.compose(_p.clone().add(new THREE.Vector3(0, 0, 0)), _q, _s);
      const off = new THREE.Vector3(0, 0, .06).applyQuaternion(_q); _m.compose(_p.clone().add(off), _q, _s); iStarF.setMatrixAt(i, _m);
      const qb = _q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI, 0))); const offb = new THREE.Vector3(0, 0, -.06).applyQuaternion(_q);
      _m.compose(_p.clone().add(offb), qb, _s); iStarB.setMatrixAt(i, _m);
    } else {
      _m.makeScale(0, 0, 0); iCoin.setMatrixAt(i, _m); iRim.setMatrixAt(i, _m); iStarF.setMatrixAt(i, _m); iStarB.setMatrixAt(i, _m);
    }
  }
  for (const m of [iCoin, iRim, iStarF, iStarB]) m.instanceMatrix.needsUpdate = true;
}

// ---------------- Particles ----------------
const PMAX = 90, parts = [];
const pInst = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), PMAX);
pInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage); pInst.frustumCulled = false; scene.add(pInst);
const _c = new THREE.Color();
for (let i = 0; i < PMAX; i++) { parts.push({ life: 0 }); pInst.setColorAt(i, _c.set(0xffffff)); }
function emit(n, x, y, z, o) {
  if (S.reduce) n = Math.ceil(n * .35);
  for (let k = 0; k < n; k++) {
    const p = parts.find(p => p.life <= 0); if (!p) return;
    const sp = o.speed || 3, a = Math.random() * 6.283;
    p.x = x + (Math.random() - .5) * (o.spread || .3); p.y = y; p.z = z + (Math.random() - .5) * (o.spread || .3);
    p.vx = Math.cos(a) * sp * Math.random() + (o.vx || 0); p.vy = (o.up || 2) * (.5 + Math.random()); p.vz = Math.sin(a) * sp * Math.random() + (o.vz || 0);
    p.life = p.max = o.life || .5; p.size = o.size || .15; p.g = o.g === undefined ? 9 : o.g; p.col = o.col; p.dirty = true;
  }
}
function updateParticles(dt) {
  for (let i = 0; i < PMAX; i++) {
    const p = parts[i];
    if (p.life > 0) {
      p.life -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y = Math.max(.05, p.y + p.vy * dt); p.z += p.vz * dt;
      const k = Math.max(0, p.life / p.max); _p.set(p.x, p.y, p.z); _s.setScalar(p.size * (k < .5 ? k * 2 : 1)); _m.compose(_p, _q.identity(), _s); pInst.setMatrixAt(i, _m);
      if (p.dirty) { const cc = Array.isArray(p.col) ? p.col[(Math.random() * p.col.length) | 0] : p.col; pInst.setColorAt(i, _c.set(cc)); p.dirty = false; pInst.instanceColor.needsUpdate = true; }
    } else { _m.makeScale(0, 0, 0); pInst.setMatrixAt(i, _m); }
  }
  pInst.instanceMatrix.needsUpdate = true;
}
