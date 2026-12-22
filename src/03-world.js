/* The neighbourhood: a walkable open world. Fictional place ("Sharmaji ka Mohalla"); all shop names, signs and people are made up.
   Surfaces use real photographed CC0 textures (Poly Haven); signage, windows and wear are painted procedurally on top. */
const COLL = [];   // static AABB colliders {x0,x1,z0,z1}
const SITES = {};  // named places for activities
const NPCS = [];
const WORLD = { R: 96 };
const world = new THREE.Group(); scene.add(world);
function addColl(x0, x1, z0, z1) { COLL.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1) }); }
const RW = 10, SW = 3.2, CROSS = 8;           // main road width, sidewalk width, cross road width
const asphalt = photoMat('asphalt_02', 5, { tint: 0xdccaa8 }), paving = photoMat('concrete_pavement_02', 3, { tint: 0xe8ddd0 }), dirtM = photoMat('dirt', 4, { tint: 0xe6c9a4 });
const plasterM = ['grey_plaster_02', 'damaged_plaster', 'clay_plaster', 'blue_plaster_weathered', 'concrete_wall_007', 'brick_wall_005'].map(n => photoMat(n, 3));
const WALLTINT = [0xf1d9b8, 0xe9b9a0, 0xc8d6c4, 0xf4e6a8, 0xd6c0e0, 0xf0c27a, 0xbfd9e6, 0xe7a9a0, 0xffffff, 0xe2cfb0];
function plane(w, d, mat, x, z, y, rep) {
  const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); metreUV(g, rep || 4);
  const m = new THREE.Mesh(g, mat); m.position.set(x, y || 0, z); m.receiveShadow = true; world.add(m); return m;
}
// ground: main road, cross road, sidewalks, intersection, maidan
(function ground() {
  const L = WORLD.R + 6;
  plane(RW, L * 2, asphalt, 0, 0, 0, 5); plane(L * 2, CROSS, asphalt, 0, 0, .001, 5);
  for (const s of [-1, 1]) {
    plane(SW, L * 2, paving, s * (RW / 2 + SW / 2), 0, .12, 3);   // main road sidewalks (raised kerb)
  }
  for (const s of [-1, 1]) { plane(L - RW / 2 - SW, SW, paving, s * 0 + (L + RW / 2 + SW) / 2, s * (CROSS / 2 + SW / 2), .12, 3); plane(L - RW / 2 - SW, SW, paving, -(L + RW / 2 + SW) / 2, s * (CROSS / 2 + SW / 2), .12, 3); }
  const back = plane(400, 400, photoMat('dirt', 6, { tint: 0xb89a7a }), 0, 0, -.02, 6);
  // intersection corners get a patch of paving so sidewalks connect
  // maidan (gully cricket ground)
  plane(44, 50, dirtM, 42, -34, .02, 4);
  // road markings: dashed centre line, edge lines, zebra
  const mk = stdMat({ color: 0xd9d4c4, roughness: .9, transparent: true, opacity: .8 });
  for (let z = -L; z < L; z += 6) { if (Math.abs(z) < 9) continue; const m = new THREE.Mesh(new THREE.PlaneGeometry(.16, 3), mk); m.rotation.x = -Math.PI / 2; m.position.set(0, .004, z + 1.5); world.add(m); }
  for (let x = -L; x < L; x += 6) { if (Math.abs(x) < 9) continue; const m = new THREE.Mesh(new THREE.PlaneGeometry(3, .16), mk); m.rotation.x = -Math.PI / 2; m.position.set(x + 1.5, .004, 0); world.add(m); }
  for (let i = -4; i <= 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.5, 3.4), mk); m.rotation.x = -Math.PI / 2; m.position.set(i * 1.0, .005, -CROSS / 2 - 2.2); world.add(m); const m2 = m.clone(); m2.position.z = CROSS / 2 + 2.2; world.add(m2); }
})();

// ---------- painted canvases: windows / shopfronts with wear ----------
function noiseWear(g, w, h, n, a) { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${hash(i * 3.1) > .5 ? '30,20,15' : '230,220,200'},${a * hash(i + 9)})`; g.fillRect(hash(i) * w, hash(i + 77) * h, 1 + hash(i + 5) * 3, 1 + hash(i + 6) * 4); } }
function streaks(g, x, y0, len, w) { const gr = g.createLinearGradient(0, y0, 0, y0 + len); gr.addColorStop(0, 'rgba(35,25,20,.34)'); gr.addColorStop(1, 'rgba(35,25,20,0)'); g.fillStyle = gr; g.fillRect(x, y0, w, len); }
function facadeTile(v) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 212; const g = c.getContext('2d');
  const shut = ['#3e6b4c', '#6b4a2e', '#2f4f7a', '#8a3b2e'][v % 4], open = v % 3 === 0;
  // lintel and frame
  g.fillStyle = 'rgba(235,225,205,.95)'; g.fillRect(70, 30, 116, 12); g.fillRect(70, 150, 116, 12);
  g.fillStyle = '#17110f'; g.fillRect(80, 42, 96, 108);
  const gr = g.createLinearGradient(0, 42, 0, 150); gr.addColorStop(0, '#2a2220'); gr.addColorStop(1, '#0f0b0a'); g.fillStyle = gr; g.fillRect(82, 44, 92, 104);
  if (v % 5 === 1) { g.fillStyle = 'rgba(255,200,120,.55)'; g.fillRect(90, 60, 76, 70); }     // lit room
  // shutters
  if (open) { g.fillStyle = shut; g.fillRect(58, 42, 22, 108); g.fillRect(176, 42, 22, 108); g.fillStyle = 'rgba(0,0,0,.3)'; for (let y = 48; y < 148; y += 7) { g.fillRect(58, y, 22, 2); g.fillRect(176, y, 22, 2); } }
  else { g.fillStyle = shut; g.fillRect(82, 44, 46, 104); g.fillRect(128, 44, 46, 104); g.fillStyle = 'rgba(0,0,0,.32)'; for (let y = 50; y < 146; y += 6) { g.fillRect(82, y, 92, 2); } g.fillRect(127, 44, 2, 104); }
  // iron grill
  g.fillStyle = 'rgba(20,16,14,.85)'; if (open || v % 2) for (let x = 90; x < 172; x += 10) g.fillRect(x, 44, 2, 104);
  // sill + shadow
  g.fillStyle = 'rgba(240,230,210,.95)'; g.fillRect(64, 162, 128, 8); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(66, 170, 124, 6);
  // AC unit
  if (v % 4 === 2) { g.fillStyle = '#d9d6cf'; g.fillRect(196, 70, 48, 36); g.fillStyle = '#9b9890'; g.beginPath(); g.arc(214, 88, 12, 0, 7); g.fill(); g.fillStyle = 'rgba(40,30,20,.35)'; g.fillRect(200, 106, 6, 40); }
  // balcony with laundry
  if (v % 3 === 1) { g.fillStyle = 'rgba(230,220,200,.95)'; g.fillRect(40, 176, 176, 10); g.fillStyle = 'rgba(30,25,22,.9)'; for (let x = 44; x < 214; x += 12) g.fillRect(x, 150, 2, 26); g.fillRect(40, 150, 176, 3);
    const cl = ['#d9482f', '#2f7fd0', '#e8c23a', '#f2f2ea', '#c94f9a']; for (let i = 0; i < 4; i++) { g.fillStyle = cl[(v + i) % 5]; g.fillRect(48 + i * 40, 120, 28, 38); } }
  // wear
  streaks(g, 72 + hash(v) * 100, 162, 40, 3); streaks(g, 160, 40, 50, 4); noiseWear(g, 256, 212, 220, .22);
  g.fillStyle = 'rgba(60,40,30,.10)'; g.fillRect(0, 0, 256, 12);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
const facadeMats = [0, 1, 2, 3, 4, 5, 6, 7].map(v => stdMat({ map: facadeTile(v), transparent: true, roughness: .95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false }));
const SHOPS = [['SHARMA KIRANA STORE', 'शर्मा किराना', '#2f6fb0'], ['MAA DURGA SWEETS', 'मिठाई', '#c9372c'], ['NEW STAR TAILORS', '', '#e0b030'], ['GUPTA MEDICAL HALL', 'दवाई', '#2e8a5a'], ['RAJU TEA STALL', 'चाय', '#d9702a'], ['CITY MOBILE POINT', '', '#5a4aa8'], ['ANNAPURNA BHOJNALAYA', 'भोजनालय', '#b8372c'], ['BABA PAN CORNER', 'पान', '#2f8a7a'], ['MODERN HAIR SALON', '', '#1f5f8a'], ['SANTOSHI GENERAL STORE', '', '#c47a1a'], ['LUCKY CYCLE MART', '', '#3a8a3a'], ['HARI OM STATIONERS', 'स्टेशनरी', '#a8326a']];
// shop interiors differ by trade: general shelves, sweet trays, cloth rolls, phone wall, mirrors, cycle parts...
function drawInterior(g, i, en) {
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const lin = (x0, y0, x1, y1, stops) => { const l = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([t, c]) => l.addColorStop(t, c)); return l; };
  const t = en.split(' ').slice(-1)[0], t2 = en;
  if (/SWEETS|BHOJNALAYA/.test(t2)) { // glass counter with trays of mithai, hanging bulb glow
    g.fillStyle = lin(0, 120, 0, 440, [[0, '#2a1a10'], [1, '#120a06']]); g.fillRect(20, 120, 472, 320);
    g.fillStyle = 'rgba(255,196,110,.28)'; g.beginPath(); g.ellipse(256, 150, 190, 90, 0, 0, 7); g.fill();
    for (let r = 0; r < 2; r++) for (let k = 0; k < 5; k++) { const x = 34 + k * 92, y = 250 + r * 78; g.fillStyle = '#b8b8b8'; rr(x, y + 40, 86, 8, 3); g.fillStyle = '#8c8c8c'; g.fillRect(x + 4, y + 46, 78, 4);
      const cols = [['#d98a1e', '#f0b848'], ['#c9702a', '#e8a060'], ['#e9d9a8', '#fff2cc'], ['#8a3a1a', '#b9602e'], ['#d0584a', '#f08a78']][(k + r * 2 + i) % 5];
      for (let n = 0; n < 9; n++) { const px = x + 8 + (n % 5) * 15 + (Math.floor(n / 5) ? 7 : 0), py = y + 38 - Math.floor(n / 5) * 13; g.fillStyle = lin(px - 6, py - 6, px + 6, py + 6, [[0, cols[1]], [1, cols[0]]]); g.beginPath(); g.arc(px, py - 6, 7, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(px - 3, py - 11, 3, 2); } }
    g.fillStyle = 'rgba(190,220,230,.10)'; g.fillRect(20, 230, 472, 200); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(30, 236, 200, 4);
  } else if (/TAILORS/.test(t2)) { // cloth bolts, hanging garments, sewing machine
    g.fillStyle = '#20160f'; g.fillRect(20, 120, 472, 320);
    for (let k = 0; k < 11; k++) { const x = 30 + k * 42, h = 100 + hash(k + i) * 24, col = ['#b23a48', '#2e5d8a', '#d9a441', '#3d7a58', '#7a4a8a', '#e8e0cc', '#a04a2a'][(k * 3 + i) % 7]; const [R, G, B] = [1, 2, 3].map(j => parseInt(col.substr(j * 2 - 1, 2), 16));
      g.fillStyle = lin(x, 0, x + 34, 0, [[0, `rgb(${R * .5 | 0},${G * .5 | 0},${B * .5 | 0})`], [.4, col], [1, `rgb(${R * .4 | 0},${G * .4 | 0},${B * .4 | 0})`]]); g.fillRect(x, 140, 34, h); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x + 17, 140 + h, 17, 5, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.ellipse(x + 17, 140, 17, 5, 0, 0, 7); g.fill(); }
    g.strokeStyle = '#6a5a48'; g.lineWidth = 3; g.beginPath(); g.moveTo(30, 262); g.lineTo(482, 262); g.stroke();
    for (let k = 0; k < 6; k++) { const x = 50 + k * 74, col = ['#d8d0bc', '#4a6a9a', '#a85a4a', '#e0c070'][(k + i) % 4]; g.fillStyle = col; g.beginPath(); g.moveTo(x, 264); g.lineTo(x - 18, 270); g.lineTo(x - 14, 340); g.lineTo(x + 14, 340); g.lineTo(x + 18, 270); g.closePath(); g.fill(); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x - 2, 264, 4, 70); }
    g.fillStyle = '#1a1a1c'; rr(330, 370, 90, 40, 6); g.fillStyle = '#c0c0c0'; g.fillRect(340, 355, 50, 18); g.fillStyle = '#6a6a6a'; g.fillRect(412, 340, 6, 40);
  } else if (/MOBILE/.test(t2)) { // phone accessory wall under LED light
    g.fillStyle = '#0e0f18'; g.fillRect(20, 120, 472, 320); g.fillStyle = lin(0, 124, 0, 160, [[0, 'rgba(120,110,255,.55)'], [1, 'rgba(120,110,255,0)']]); g.fillRect(20, 124, 472, 40);
    for (let r = 0; r < 5; r++) for (let k = 0; k < 15; k++) { const col = ['#d03a4a', '#2a8ad0', '#f0f0f0', '#3a3a40', '#e0a030', '#40a070'][(k * 5 + r * 3 + i) % 6]; g.fillStyle = col; rr(30 + k * 30, 160 + r * 38, 20, 32, 3); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(34 + k * 30, 164 + r * 38, 3, 22); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(43 + k * 30, 164 + r * 38, 7, 24); }
    g.fillStyle = 'rgba(150,200,255,.12)'; g.fillRect(20, 360, 472, 80);
    for (let k = 0; k < 6; k++) { g.fillStyle = '#e8e8ee'; rr(34 + k * 76, 375, 30, 48, 4); g.fillStyle = `hsl(${k * 55 + i * 20},55%,${40 + k * 4}%)`; g.fillRect(37 + k * 76, 379, 24, 38); }
  } else if (/SALON/.test(t2)) { // big mirrors, chairs, bottles
    g.fillStyle = '#16181c'; g.fillRect(20, 120, 472, 320);
    for (const mx of [40, 270]) { g.fillStyle = '#6a5038'; g.fillRect(mx - 6, 150, 212, 216); g.fillStyle = lin(mx, 156, mx + 200, 360, [[0, '#9cb4c0'], [.5, '#d8e4ea'], [1, '#6a7e8a']]); g.fillRect(mx, 156, 200, 204); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(mx + 30, 156); g.lineTo(mx + 80, 156); g.lineTo(mx + 20, 360); g.lineTo(mx - 10, 360); g.fill();
      g.fillStyle = '#2a2a30'; rr(mx + 60, 330, 80, 60, 8); g.fillStyle = '#7a1a1a'; rr(mx + 66, 300, 68, 44, 8); }
    g.fillStyle = '#5a4430'; g.fillRect(20, 150, 472, 4); for (let k = 0; k < 12; k++) { g.fillStyle = ['#2a6aa8', '#e8e8e8', '#c04a4a', '#3a8a5a'][(k + i) % 4]; rr(38 + k * 38, 120, 12, 30, 3); }
  } else if (/CYCLE/.test(t2)) { // wheels, frames, tyres
    g.fillStyle = '#1a1816'; g.fillRect(20, 120, 472, 320);
    for (let k = 0; k < 6; k++) { const cx = 70 + k * 74, cy = 200; g.strokeStyle = '#101010'; g.lineWidth = 7; g.beginPath(); g.arc(cx, cy, 30, 0, 7); g.stroke(); g.strokeStyle = 'rgba(200,200,210,.7)'; g.lineWidth = 1; for (let n = 0; n < 12; n++) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(n * .52) * 27, cy + Math.sin(n * .52) * 27); g.stroke(); } g.fillStyle = '#b0b0b8'; g.beginPath(); g.arc(cx, cy, 3, 0, 7); g.fill(); }
    for (let k = 0; k < 5; k++) { g.fillStyle = ['#c03a2a', '#2a5aa0', '#2a2a2e', '#e0b030'][(k + i) % 4]; g.fillRect(40 + k * 90, 300, 70, 6); g.fillRect(60 + k * 90, 300, 5, 40); g.fillRect(100 + k * 90, 300, 5, 40); }
    for (let k = 0; k < 8; k++) { g.fillStyle = '#0c0c0c'; g.beginPath(); g.ellipse(50 + k * 56, 410 - (k % 2) * 16, 24, 9, 0, 0, 7); g.fill(); g.fillStyle = '#2a2a2a'; g.beginPath(); g.ellipse(50 + k * 56, 405 - (k % 2) * 16, 14, 4, 0, 0, 7); g.fill(); }
  } else if (/PAN|TEA/.test(t2)) { // small hatch: hanging packets, jars, kettle
    g.fillStyle = '#1a1210'; g.fillRect(20, 120, 472, 320);
    for (let k = 0; k < 24; k++) { g.fillStyle = ['#d94a3a', '#e8c23a', '#3a8ad0', '#46a05a', '#c05aa0'][(k * 3 + i) % 5]; rr(30 + (k % 12) * 38, 150 + Math.floor(k / 12) * 56, 26, 44, 3); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(34 + (k % 12) * 38, 160 + Math.floor(k / 12) * 56, 18, 10); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(30 + (k % 12) * 38 + 22, 150 + Math.floor(k / 12) * 56, 4, 44); }
    for (let k = 0; k < 5; k++) { g.fillStyle = 'rgba(190,230,230,.35)'; rr(40 + k * 90, 330, 56, 70, 8); g.fillStyle = ['#d8a040', '#a8603a', '#e8e0c0', '#608a50', '#d06a50'][(k + i) % 5]; g.fillRect(46 + k * 90, 350, 44, 44); g.fillStyle = '#4a3a2a'; g.fillRect(44 + k * 90, 324, 48, 8); }
  } else { // general store, medical hall, stationers: shelf wall (packet colours depend on the trade)
    const med = /MEDICAL/.test(t2), stn = /STATIONERS/.test(t2);
    g.save(); g.translate(0, 0); const palette = med ? ['#f0f0f0', '#e8f0e8', '#3a9a5a', '#2a7aa8', '#e8d8a0', '#d85a4a'] : stn ? ['#2a6aa8', '#d94a3a', '#e8c23a', '#46a05a', '#f0ece0', '#7a4a9a'] : ['#d94a3a', '#e8c23a', '#3a8ad0', '#f0ece0', '#46a05a', '#c05aa0', '#c98a3a', '#2a6a8a'];
    g.restore(); drawShelves(g, i, palette, med);
  }
  // posters / calendar stuck on the wall for texture
  for (let k = 0; k < 2; k++) { const x = 40 + hash(i * 3 + k * 7) * 380, y = 132 + k * 16; g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 2, y + 2, 24, 32); g.fillStyle = ['#e8d8a8', '#d0405a', '#4a8ad0', '#f0f0e0'][(i + k * 2) % 4]; g.fillRect(x, y, 24, 32); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 4, y + 5, 16, 3); g.fillRect(x + 4, y + 12, 12, 2); g.fillRect(x + 4, y + 18, 15, 2); }
}
function drawShelves(g, i, palette, med) {
  // shelves: packets, tins, bottles and boxes with shading, labels and dust instead of flat colour bars
  const mute = c => { const m = /#(..)(..)(..)/.exec(c); return [1, 2, 3].map(j => Math.round(parseInt(m[j], 16) * .82 + 30)); };
  for (let r = 0; r < 4; r++) {
    const sy = 150 + r * 72; let gx = 34, k = 0;
    while (gx < 470) {
      const h0 = hash(k * 1.7 + r * 9 + i), kind = Math.floor(h0 * 5), w = 18 + Math.floor(hash(k + 3 + r * 5 + i) * 22), hh = 22 + Math.floor(hash(k + r * 7 + i * 2) * 30);
      const [R, G, B] = mute(palette[(k * 5 + r * 3 + i) % palette.length]);
      const x = gx, y = sy - hh;
      g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x + 3, y + 2, w, hh);                         // contact shadow on the back wall
      const lg = g.createLinearGradient(x, 0, x + w, 0); lg.addColorStop(0, `rgb(${R * .62 | 0},${G * .62 | 0},${B * .62 | 0})`); lg.addColorStop(.3, `rgb(${R},${G},${B})`); lg.addColorStop(1, `rgb(${R * .5 | 0},${G * .5 | 0},${B * .5 | 0})`);
      g.fillStyle = lg;
      if (kind === 0) { g.beginPath(); g.roundRect(x, y + 6, w, hh - 6, 3); g.fill(); g.fillRect(x + w * .3, y, w * .4, 8); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 3, y + 10, 2, hh - 16); }   // bottle
      else if (kind === 1) { g.fillRect(x, y + 3, w, hh - 3); g.fillStyle = `rgb(${R * 1.1 | 0},${G * 1.1 | 0},${B * 1.1 | 0})`; g.fillRect(x, y, w, 4); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x + 3, y + hh * .35, w - 6, hh * .22); }            // tin with label
      else if (kind === 2) { g.beginPath(); g.moveTo(x, y + 5); g.lineTo(x + w * .15, y); g.lineTo(x + w * .85, y); g.lineTo(x + w, y + 5); g.lineTo(x + w, y + hh); g.lineTo(x, y + hh); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x + 4, y + hh * .3, w - 8, 6); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, y, w, 3); }       // pouch
      else { g.fillRect(x, y, w, hh); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x + 3, y + 5, w - 6, 8); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + w - 3, y, 3, hh); }                                   // box
      g.fillStyle = 'rgba(255,230,190,.10)'; g.fillRect(x, y, w, 2);                                  // dust on the top edge
      gx += w + 2 + Math.floor(hash(k + 11 + i) * 5); k++;
    }
    g.fillStyle = '#5a4430'; g.fillRect(26, sy, 460, 6); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(26, sy + 6, 460, 5);   // shelf plank + shadow underneath
  }
}
function shopTex(i, zip) {
  const [en, hi, col] = zip ? ['ZIPDABBA DELIVERY HUB', 'डिलीवरी', '#e8461e'] : SHOPS[i % SHOPS.length];
  const c = document.createElement('canvas'); c.width = 512; c.height = 440; const g = c.getContext('2d');
  // opening with shelves
  g.fillStyle = '#1b1411'; g.fillRect(20, 120, 472, 320);
  drawInterior(g, i, en);
  const vg = g.createLinearGradient(0, 120, 0, 440); vg.addColorStop(0, 'rgba(10,6,4,.55)'); vg.addColorStop(.5, 'rgba(30,20,12,.18)'); vg.addColorStop(1, 'rgba(30,20,12,.38)'); g.fillStyle = vg; g.fillRect(20, 120, 472, 320);
  for (let n = 0; n < 900; n++) { g.fillStyle = `rgba(${hash(n) > .5 ? 255 : 0},${hash(n) > .5 ? 240 : 0},${hash(n) > .5 ? 220 : 0},.05)`; g.fillRect(20 + hash(n * 3.1 + i) * 472, 120 + hash(n * 5.7 + i) * 320, 2, 2); }   // film grain
  // rolled shutter box + half shutter
  const half = i % 3 === 0; if (half) { g.fillStyle = '#7d8088'; g.fillRect(20, 120, 472, 150); g.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 124; y < 270; y += 8) g.fillRect(20, y, 472, 2); }
  // counter
  g.fillStyle = '#8a6a4a'; g.fillRect(20, 400, 472, 40);
  // sign board
  g.fillStyle = col; g.fillRect(0, 8, 512, 100); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3; g.strokeRect(10, 16, 492, 84);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold ${en.length > 17 ? 33 : 40}px Arial, sans-serif`; g.fillText(en, 256, hi ? 46 : 58, 480);
  if (hi) { g.font = 'bold 30px "Noto Sans Devanagari","Nirmala UI","Mangal",sans-serif'; g.fillStyle = '#ffe9a8'; g.fillText(hi, 256, 82, 480); }
  if (zip) { g.fillStyle = '#fff'; g.beginPath(); g.arc(50, 58, 26, 0, 7); g.fill(); g.fillStyle = col; g.fillRect(36, 44, 28, 22); g.fillStyle = '#fff'; g.fillRect(40, 50, 20, 3); }
  // hanging snack packets / garlands
  for (let k = 0; k < 9; k++) { g.fillStyle = ['#e8c23a', '#d94a3a', '#46a05a', '#3a8ad0'][(k + i) % 4]; g.fillRect(40 + k * 50, 116, 22, 36); }
  // weathering: paint flaking, rust, dirt, rain streaks
  noiseWear(g, 512, 440, 500, .32); for (let k = 0; k < 8; k++) streaks(g, 20 + hash(k + i) * 470, 100, 60 + hash(k) * 60, 4 + hash(k + 3) * 5);
  g.fillStyle = 'rgba(40,30,20,.22)'; g.fillRect(0, 108, 512, 8);
  for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(210,200,180,.5)'; g.beginPath(); g.ellipse(hash(k) * 512, 8 + hash(k + 20) * 96, 3 + hash(k + 40) * 8, 2 + hash(k + 50) * 4, 0, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const shopMats = []; function shopMat(i, zip) { const k = zip ? 'z' : i % SHOPS.length; return shopMats[k] || (shopMats[k] = stdMat({ map: shopTex(i, zip), roughness: .85, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); }

// ---------- buildings ----------
const wallCache = {}; function wallMat(a, b) { const k = a + '_' + b; if (!wallCache[k]) { const m = plasterM[a].clone(); m.color.setHex(WALLTINT[b]); wallCache[k] = m; } return wallCache[k]; }
// face = outward normal direction of the street-facing facade: '+x' '-x' '+z' '-z'
function building(x0, z0, w, d, floors, face, opt) {
  opt = opt || {}; const h = floors * 3.3 + .3, i = Math.floor(hash(x0 * 7.1 + z0 * 3.3) * 1000);
  const geo = new THREE.BoxGeometry(w, h, d); metreUV(geo, 3);
  const body = new THREE.Mesh(geo, wallMat(i % plasterM.length, (i >> 2) % WALLTINT.length));
  body.position.set(x0 + w / 2, h / 2, z0 + d / 2); body.castShadow = body.receiveShadow = true; world.add(body);
  addColl(x0, x0 + w, z0, z0 + d);
  const cx = x0 + w / 2, cz = z0 + d / 2, rot = { '+x': Math.PI / 2, '-x': -Math.PI / 2, '+z': 0, '-z': Math.PI }[face];
  const fw = (face === '+x' || face === '-x') ? d : w, off = (face === '+x' || face === '-x') ? w / 2 : d / 2;
  const nx = { '+x': 1, '-x': -1, '+z': 0, '-z': 0 }[face], nz = { '+x': 0, '-x': 0, '+z': 1, '-z': -1 }[face];
  const bays = Math.max(1, Math.round(fw / 4)), bw = fw / bays;
  // upper floors: window overlay, one plane per bay-strip
  for (let b = 0; b < bays; b++) {
    const along = -fw / 2 + bw * (b + .5), fl = floors - 1;
    if (fl > 0) {
      const g = new THREE.PlaneGeometry(bw, fl * 3.3); const m = new THREE.Mesh(g, facadeMats[(i + b * 3) % 8]);
      const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setY(k, uv.getY(k) * fl);
      const tx = face === '+x' || face === '-x' ? 0 : along, tz = face === '+x' || face === '-x' ? along : 0;
      m.position.set(cx + nx * (off + .02) + tx, 3.6 + fl * 3.3 / 2, cz + nz * (off + .02) + tz); m.rotation.y = rot; world.add(m);
    }
    // ground floor shop
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(bw, bw * 440 / 512), shopMat(i + b * 5, opt.zip && b === 0));
    const tx = face === '+x' || face === '-x' ? 0 : along, tz = face === '+x' || face === '-x' ? along : 0;
    sm.position.set(cx + nx * (off + .03) + tx, bw * 440 / 512 / 2, cz + nz * (off + .03) + tz); sm.rotation.y = rot; world.add(sm);
    // awning (cloth) on some shops
    if (hash(i + b * 2.2) > .45) {
      const aw = new THREE.Mesh(new THREE.BoxGeometry(bw * .92, .06, 1.3), T([0xc9372c, 0x2f6fb0, 0xe0a82a, 0x2e8a5a][(i + b) % 4], { r: .95 }));
      aw.position.set(cx + nx * (off + .65) + tx, 3.05, cz + nz * (off + .65) + tz); aw.rotation.y = rot; aw.rotation.x = .0; aw.castShadow = true; world.add(aw);
      // tilt toward street
      aw.rotateX(.18);
    }
  }
  // roof: parapet, water tank, dish
  const roofY = h; const par = new THREE.Mesh(new THREE.BoxGeometry(w + .2, .6, d + .2), T(0xb9a48c, { r: .95 })); par.position.set(cx, roofY + .15, cz); par.castShadow = true; world.add(par);
  if (hash(i * 1.7) > .35) { const tk = M(new THREE.CylinderGeometry(.7, .7, 1.1, 14), T(0x1d1d1f, { r: .6 }), cx + (hash(i) - .5) * (w * .5), roofY + 1.0, cz + (hash(i + 4) - .5) * (d * .5), world); }
  if (hash(i * 2.9) > .6) { const ds = M(new THREE.SphereGeometry(.45, 12, 8, 0, 6.28, 0, 1.2), T(0xd9d9d6, { r: .5, m: .3 }), cx + w * .3, roofY + 1.0, cz - d * .2, world); ds.rotation.x = -.7; }
  return body;
}
// building rows along the streets
(function rows() {
  let seed = 3; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const hs = () => 3 + Math.floor(R() * 3);
  const row = (a, b, mk) => { let t = a; while (t < b - 4) { const w = Math.min(b - t, 8 + Math.floor(R() * 3) * 2); mk(t, w); t += w; } };
  // main road (x = +-(RW/2+SW)); south (z>8) and north (z<-8)
  for (const s of [-1, 1]) {
    const fx = s * (RW / 2 + SW);                               // frontage line
    for (const [za, zb] of [[CROSS / 2 + SW + .2, WORLD.R + 4], [-WORLD.R - 4, -CROSS / 2 - SW - .2]]) {
      row(za, zb, (z, w) => {
        const zip = (s === -1 && za > 0 && Math.abs(z - 22) < 6);
        if (zip) { SITES.hub = { x: fx - 0 + 1.2 * s * -1, z: z + w / 2 + 0, door: { x: fx + 1.2 * s * -1, z: z + w / 2 } }; }
        building(s === 1 ? fx : fx - 12, z, 12, w, hs(), s === 1 ? '-x' : '+x', { zip });
      });
    }
  }
  // cross road (z = +-(CROSS/2+SW)); east and west of x=+-(RW/2+SW+12)
  for (const s of [-1, 1]) for (const side of [-1, 1]) {
    const fz = side * (CROSS / 2 + SW), xa = RW / 2 + SW + 12.2, xb = WORLD.R + 4;
    if (s === 1 && side === -1) continue;                            // north-east is the maidan
    row(xa, xb, (xx, w) => { const x = s * xx - (s === -1 ? w : 0); building(x, side === 1 ? fz : fz - 12, w, 12, hs(), side === 1 ? '-z' : '+z'); });
  }
  // end walls so you cannot see out of the world
  for (const s of [-1, 1]) { building(-30, s * (WORLD.R + 6) - (s === 1 ? 0 : 14), 60, 14, 6, s === 1 ? '-z' : '+z'); }
  for (const s of [-1, 1]) { building(s * (WORLD.R + 6) - (s === 1 ? 0 : 14), -30, 14, 60, 6, s === 1 ? '-x' : '+x'); }
  // blocks behind frontage so the sides are not hollow
  // maidan boundary wall (low, weathered), with a gap facing the cross road
  const wall = photoMat('brick_wall_005', 3, { tint: 0xe0b9a0 });
  const bw = (x0, x1, z0, z1, hh) => { const g = new THREE.BoxGeometry(Math.abs(x1 - x0), hh, Math.abs(z1 - z0)); metreUV(g, 3); const m = new THREE.Mesh(g, wall); m.position.set((x0 + x1) / 2, hh / 2, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; world.add(m); addColl(x0, x1, z0, z1); };
  bw(20, 21, -60, -10, 1.6); bw(21, 64, -60.5, -59.5, 3.2); bw(64, 65, -60, -10, 3.2); bw(21, 34, -10.5, -9.5, 1.4); bw(50, 64, -10.5, -9.5, 1.4);
  for (const s of [-1, 1]) building(s === 1 ? 22 : 22, -75, 40, 14, 4, '+z');
})();

// ---------- props ----------
const poleMat = T(0x6b6560, { r: .9 });
const wireMat = new THREE.LineBasicMaterial({ color: 0x15130f, transparent: true, opacity: .85 });
function pole(x, z) {
  const m = M(new THREE.CylinderGeometry(.11, .16, 9, 8), poleMat, x, 4.5, z, world); m.castShadow = true;
  const arm = box(poleMat, 2.2, .12, .12, x, 8.4, z, world); const arm2 = box(poleMat, 1.6, .1, .1, x, 7.5, z, world); addColl(x - .15, x + .15, z - .15, z + .15);
  for (const dx of [-1, -.35, .35, 1]) box(T(0xe6e0d0, { r: .3 }), .1, .14, .1, x + dx, 8.52, z, world);
  return { x, z };
}
function wire(a, b, y, sag, n) {
  n = n || 14; const pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push(new THREE.Vector3(lerp(a.x, b.x, t), y - Math.sin(t * Math.PI) * sag, lerp(a.z, b.z, t))); }
  world.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
}
(function poles() {
  for (const s of [-1, 1]) {
    const px = s * (RW / 2 + .8), ps = []; for (let z = -WORLD.R + 6; z <= WORLD.R - 6; z += 22) { if (Math.abs(z) < 7) continue; ps.push(pole(px, z)); }
    for (let i = 0; i < ps.length - 1; i++) if (Math.abs(ps[i].z - ps[i + 1].z) < 30) for (let k = 0; k < 5; k++) wire({ x: px + (k - 2) * .45, z: ps[i].z }, { x: px + (k - 2) * .45, z: ps[i + 1].z }, 8.3 - (k % 2) * .8, .5 + hash(i * 3 + k) * .5);
  }
  // across the road
  for (let z = -WORLD.R + 6; z <= WORLD.R - 6; z += 22) { if (Math.abs(z) < 7) continue; for (let k = 0; k < 3; k++) wire({ x: -RW / 2 - .8, z: z + k * .4 }, { x: RW / 2 + .8, z: z + k * .4 }, 8.1 - k * .5, 1.0 + k * .3, 18); }
  // cross road poles
  for (const s of [-1, 1]) { const pz = s * (CROSS / 2 + .8), ps = []; for (let x = -WORLD.R + 6; x <= WORLD.R - 6; x += 22) { if (Math.abs(x) < 9) continue; ps.push(pole(x, pz)); }
    for (let i = 0; i < ps.length - 1; i++) if (Math.abs(ps[i].x - ps[i + 1].x) < 30) for (let k = 0; k < 4; k++) wire({ x: ps[i].x, z: pz + (k - 1.5) * .4 }, { x: ps[i + 1].x, z: pz + (k - 1.5) * .4 }, 8.3 - (k % 2) * .7, .5 + hash(i + k) * .5); }
})();

function autoRick(x, z, rot, col) {
  const g = grp(x, 0, z, world); g.rotation.y = rot; (window.AUTOS = window.AUTOS || []).push({ g, x, z, rot, col });
  const body = T(col, { r: .42, m: .1 }), blk = T(0x18171a, { r: .7 }), hood = T(0x2c2a26, { r: .9 }), glass = T(0x9db4bd, { r: .08, m: .4 }), seat = T(0x6a2a24, { r: .8 }), chrome = T(0xb8bcc2, { r: .25, m: .8 });
  box(blk, 1.1, .16, 2.3, 0, .36, -.05, g);                                   // chassis
  box(body, 1.28, .5, 1.05, 0, .72, .62, g);                                  // rear body
  const nose = M(new THREE.SphereGeometry(1, 14, 10), body, 0, .82, -.78, g); nose.scale.set(.5, .46, .72);   // rounded front cowl
  box(body, .7, .34, .5, 0, .64, -.4, g);
  hood.side = THREE.DoubleSide; const hd = M(new THREE.CylinderGeometry(.64, .64, 1.78, 16, 1, true, Math.PI / 2, Math.PI), hood, 0, 1.0, .5, g); hd.rotation.x = Math.PI / 2; box(body, .96, .1, .5, 0, .5, -1.18, g);   // curved canopy, front mudguard
  const wsw = box(glass, 1.06, .62, .035, 0, 1.28, -.38, g); wsw.rotation.x = -.38;                              // sloped windscreen
  for (const sx of [-.6, .6]) { box(blk, .05, .78, .05, sx, 1.0, -.3, g); box(blk, .05, .78, .05, sx, 1.0, 1.28, g); }
  box(seat, 1.06, .2, .52, 0, .98, .92, g); box(seat, 1.06, .42, .12, 0, 1.2, 1.2, g); box(seat, .5, .14, .34, 0, .86, -.1, g);   // seats
  const hb = M(new THREE.CylinderGeometry(.015, .015, .62, 6), chrome, 0, 1.0, -.82, g); hb.rotation.z = Math.PI / 2;              // handlebar
  box(T(0xf2e9c8, { r: .4, em: 0xf2e9c8 }), .16, .12, .05, 0, .82, -1.36, g);                                                      // headlamp
  const wheel = (wx, wz, r) => { const wh = M(new THREE.CylinderGeometry(r, r, .16, 16), blk, wx, r, wz, g); wh.rotation.z = Math.PI / 2; const hub = M(new THREE.CylinderGeometry(r * .45, r * .45, .18, 8), chrome, wx, r, wz, g); hub.rotation.z = Math.PI / 2; };
  wheel(0, -1.2, .26); wheel(-.64, .98, .26); wheel(.64, .98, .26); addColl(x - .9, x + .9, z - 1.4, z + 1.4);
  return g;
}
function cart(x, z, rot, fruit) {
  const g = grp(x, 0, z, world); g.rotation.y = rot; const wood = photoMat('brown_planks_03', 1.1, { tint: 0xd8c0a0 });
  box(wood, 1.5, .12, 2.4, 0, .75, 0, g); for (const s of [-1, 1]) { const w = M(new THREE.CylinderGeometry(.38, .38, .08, 14), T(0x2a2622), s * .8, .38, .5, g); w.rotation.z = Math.PI / 2; box(wood, .08, .3, 2.4, s * .7, .9, 0, g); }
  box(wood, 1.4, .3, .08, 0, .9, 1.2, g); box(wood, 1.4, .3, .08, 0, .9, -1.2, g);
  const cols = fruit === 0 ? [0xe8741a, 0xd9402a] : fruit === 1 ? [0xd22b25, 0x4a9a3a] : [0xe6c230, 0x3a8a3a];
  for (let i = 0; i < 38; i++) { const s = sph(T(cols[i % cols.length], { r: .55 }), .12, .12, .12, (hash(i + x) - .5) * 1.2, .98 + hash(i * 2) * .22, (hash(i + 30 + z) - .5) * 2.0, g); }
  const um = M(new THREE.ConeGeometry(1.6, .5, 8), T(0xd05a2e, { r: .9 }), 0, 2.6, 0, g); box(wood, .06, 1.8, .06, 0, 1.7, 0, g);
  addColl(x - .9, x + .9, z - 1.3, z + 1.3);
}
function stall(x, z, rot, tarp) {
  const g = grp(x, 0, z, world); g.rotation.y = rot = x < 0 ? Math.PI / 2 : -Math.PI / 2; (window.STALLS = window.STALLS || []).push({ g, x, z, rot, tarp }); const wood = photoMat('brown_planks_03', 1.1, { tint: 0xc8aa88 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(wood, .08, 2.3, .08, sx * 1.3, 1.15, sz * 1, g);
  const tp = new THREE.Mesh(new THREE.PlaneGeometry(3, 2.5, 6, 4), stdMat({ color: tarp, roughness: .9, side: THREE.DoubleSide })); tp.rotation.x = -Math.PI / 2 + .12; tp.position.y = 2.35; tp.castShadow = true;
  const pa = tp.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, pa.getZ(i) + Math.sin(pa.getX(i) * 2.2) * .07); tp.geometry.computeVertexNormals(); g.add(tp);
  box(wood, 2.4, .85, .9, 0, .43, .1, g); const cols = [0xe0a82a, 0xc9372c, 0x3a8a3a, 0xe8e0d0, 0xc05a9a];
  for (let i = 0; i < 22; i++) { sph(T(cols[i % 5], { r: .6 }), .11, .09, .11, (i % 11 - 5) * .2, .95, (i < 11 ? -.18 : .22), g); }
  addColl(x - 1.1, x + 1.1, z - 1.4, z + 1.4);
}
function scooter(x, z, rot, col) {
  const g = grp(x, 0, z, world); g.rotation.y = rot; const b = T(col, { r: .4 }), k = T(0x1d1d20);
  box(b, .45, .5, 1.1, 0, .6, 0, g); box(k, .4, .1, .7, 0, .95, -.1, g); box(b, .35, .5, .2, 0, .85, -.6, g); box(k, .7, .06, .06, 0, 1.15, -.55, g);
  for (const wz of [-.65, .65]) { const w = M(new THREE.CylinderGeometry(.26, .26, .12, 12), k, 0, .26, wz, g); w.rotation.z = Math.PI / 2; } addColl(x - .4, x + .4, z - .8, z + .8);
}
function drum(x, z, col) { M(metreUV(new THREE.CylinderGeometry(.3, .3, .9, 12), 1.2), photoMat('blue_metal_plate', 1.2, { ns: .8 }), x, .45, z, world); addColl(x - .3, x + .3, z - .3, z + .3); }
function garbage(x, z) { for (let i = 0; i < 12; i++) { const m = sph(T([0x6a5a4a, 0xc9c4b8, 0x3a4a3a, 0xa8453a, 0x2a2a30][i % 5], { r: .95 }), .12 + hash(i + x) * .14, .08 + hash(i) * .1, .12 + hash(i + 4) * .14, x + (hash(i * 3 + z) - .5) * 1.2, .08, z + (hash(i * 7 + x) - .5) * 1.0, world); } }
function cow(x, z, rot) {
  const g = grp(x, 0, z, world); g.rotation.y = rot; const hide = T(0xe9e2d3, { r: .8 }), dk = T(0x8a6a4a, { r: .8 });
  sph(hide, .38, .42, .85, 0, 1.1, 0, g); sph(hide, .24, .26, .3, 0, 1.3, -.95, g); sph(dk, .26, .18, .24, 0, 1.2, -1.15, g); sph(dk, .13, .1, .12, 0, 1.55, -.8, g);
  for (const sx of [-1, 1]) for (const sz of [-.55, .5]) box(hide, .13, .9, .13, sx * .22, .45, sz, g); sph(hide, .06, .06, .3, 0, 1.0, .95, g).rotation.x = .5;
  const hump = sph(hide, .2, .18, .25, 0, 1.55, -.35, g); addColl(x - .5, x + .5, z - 1, z + 1);
}
(function props() {
  const side = RW / 2 + SW;
  // stalls and carts along the sidewalks, autos at the kerb
  const tarps = [0x2f6fb0, 0xd9702a, 0x2e8a5a, 0xb8372c];
  let n = 0;
  for (const s of [-1, 1]) for (let z = -80; z <= 80; z += 13) {
    if (Math.abs(z) < 12) continue; const h = hash(z * .37 + s * 5.1);
    if (h < .22) stall(s * (RW / 2 + SW - .9), z, 0, tarps[n++ % 4]); else if (h < .42) cart(s * (RW / 2 + 1.6), z + 2, 0, n++ % 3); else if (h < .62) autoRick(s * (RW / 2 - 1.2), z, s > 0 ? Math.PI : 0, [0xf2c230, 0x3a8a4a, 0xf2c230][n++ % 3]);
    else if (h < .74) scooter(s * (RW / 2 + .5), z + 3, 0, [0xc9372c, 0x2f6fb0, 0xe8e0d0][n++ % 3]);
    if (hash(z + 7 + s) > .7) garbage(s * (RW / 2 + SW - .4), z - 3);
    if (hash(z + 19 + s) > .6) drum(s * (RW / 2 + SW - 1.2), z + 4, 0x2f6fb0);
  }
  window.COWS = [[3.4, -24, 1.2], [-2.2, 52, .4]];
  autoRick(-8, 0, Math.PI / 2, 0xf2c230); scooter(14, 6.5, 1.57, 0xc9372c);
  for (let x = -80; x <= 80; x += 15) { if (Math.abs(x) < 16) continue; const h = hash(x * .3); if (h < .3) cart(x, CROSS / 2 + 1.0, 1.57, 1); else if (h < .55) autoRick(x, -CROSS / 2 + .8, 1.57, 0xf2c230); }
  // site markers (activities)
  SITES.cricket = { x: 42, z: -36, name: 'Gully Cricket' };
  SITES.delivery = SITES.delivery || {};
})();
// stumps + pitch strip on the maidan
(function pitch() {
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(3, 20), stdMat({ color: 0xcfa876, roughness: 1 })); strip.rotation.x = -Math.PI / 2; strip.position.set(42, .03, -36); strip.receiveShadow = true; world.add(strip);
  // boundary: painted bricks as a boundary rope substitute
  for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; box(T(0xd8d0c0), .5, .12, .25, 42 + Math.cos(a) * 17, .06, -36 + Math.sin(a) * 19, world); }
})();
// drifting dust motes for haze
const dust = (() => {
  const n = 500, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - .5) * 60; pos[i * 3 + 1] = Math.random() * 12; pos[i * 3 + 2] = (Math.random() - .5) * 60; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffe6c0, size: .09, transparent: true, opacity: .35, depthWrite: false, sizeAttenuation: true })); p.frustumCulled = false; scene.add(p); return p;
})();
function updateDust(px, pz, t) { dust.position.set(Math.round(px / 30) * 30, 0, Math.round(pz / 30) * 30); dust.rotation.y = Math.sin(t * .05) * .05; }

// ---------- bake: merge the static world into a few chunked meshes (huge draw-call saving) ----------
const solidCache = {};
function solidMat(m) { const k = (m.metalness > .2 ? 'm' : 'd') + Math.round((m.roughness === undefined ? .8 : m.roughness) * 4); return solidCache[k] || (solidCache[k] = stdMat({ vertexColors: true, roughness: Math.round((m.roughness === undefined ? .8 : m.roughness) * 4) / 4, metalness: m.metalness > .2 ? .4 : 0 })); }
// vertical shop signboards that stick out over the street, like the real bazaar lanes
(function vsigns() {
  const names = ['NOVELTY CREATION', 'CHIKAN HOUSE', 'HOTEL ROYAL', 'MEDICAL STORE', 'SHREE SAREES', 'MOBILE ZONE', 'PURI SABZI', 'JAIN CLOTH', 'STUDIO FLASH', 'AGARWAL SWEETS'], cols = ['#b8372c', '#f2f0e6', '#1f5f8a', '#e0b030', '#2e8a5a', '#f0f0f0'], mats = [];
  names.forEach((nm, k) => { const c = document.createElement('canvas'); c.width = 96; c.height = 384; const g = c.getContext('2d'), bg = cols[k % cols.length], dark = bg === '#f2f0e6' || bg === '#f0f0f0' || bg === '#e0b030';
    g.fillStyle = bg; g.fillRect(0, 0, 96, 384); g.strokeStyle = dark ? '#7a2a20' : '#fff'; g.lineWidth = 4; g.strokeRect(6, 6, 84, 372);
    g.fillStyle = dark ? '#8a1f18' : '#fff'; g.font = 'bold 36px Arial'; g.textAlign = 'center'; const ch = nm.replace(/ /g, '').split(''), st = 360 / Math.max(ch.length, 9); ch.forEach((l, n) => g.fillText(l, 48, 44 + n * st, 70));
    for (let n = 0; n < 700; n++) { g.fillStyle = `rgba(${hash(n + k) > .5 ? 255 : 30},${hash(n + k) > .5 ? 240 : 20},${hash(n + k) > .5 ? 220 : 10},.07)`; g.fillRect(hash(n * 3.1 + k) * 96, hash(n * 5.7 + k) * 384, 2, 2); }
    g.fillStyle = 'rgba(60,40,20,.22)'; g.fillRect(0, 0, 96, 22);   // dirt at the top
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; mats.push(stdMat({ map: t, roughness: .8, side: THREE.DoubleSide })); });
  const sideX = RW / 2 + SW + .2; let n = 0;
  for (const sd of [-1, 1]) for (let z = -76; z <= 76; z += 8.5 + hash(z * 1.7 + sd) * 4) { if (Math.abs(z) < 8) continue; const h = hash(z * .91 + sd * 3.3); if (h < .35) continue;
    const m = mats[n++ % mats.length], hh = 2.8 + hash(z) * 1.2, w = 1.05, y = 2.9 + hash(z * 2) * 1.6;
    const b = M(new THREE.BoxGeometry(w, hh, .12), m, sd * (sideX - w / 2), y + hh / 2, z, world); b.castShadow = false;
  }
})();
// overhead clutter like the real bazaar: street-side billboards, tarps and awnings hung from the facades, dusty kerbs
(function clutter() {
  const sideX = RW / 2 + SW + .2;
  // dusty strips along both kerbs and drifts across the lane
  const dm = photoMat('dirt', 3, { tint: 0xeadcc0 }); const dmat = dm.clone(); dmat.transparent = true; dmat.opacity = .22; dmat.depthWrite = false; dmat.polygonOffset = true; dmat.polygonOffsetFactor = -3; dmat.polygonOffsetUnits = -3;
  for (const sd of [-1, 1]) { const m = new THREE.Mesh(metreUV(new THREE.PlaneGeometry(1.4, WORLD.R * 2).rotateX(-Math.PI / 2), 3), dmat); m.position.set(sd * (RW / 2 - .85), .006, 0); m.receiveShadow = true; world.add(m); }
  for (let z = -78; z <= 78; z += 11) { const h = hash(z * .77); const m = new THREE.Mesh(metreUV(new THREE.PlaneGeometry(2 + h * 2.5, 1.2 + h * 1.6).rotateX(-Math.PI / 2), 3, h, h * 2), dmat); m.position.set((hash(z * 1.3) - .5) * 7, .007, z); m.rotation.y = h * 3; world.add(m); }
  // billboards (an ad on a frame above the shop line), two faces
  const ads = [['SUNRISE SWEETS', 'Fresh mithai daily', '#c8362c', '#ffe9a8'], ['CITY BANK', 'Open an account today', '#1f5f8a', '#ffffff'], ['GLOW SOAP', 'Pure. Fresh. Bright.', '#e0b030', '#7a1a14'], ['TASTY MASALA', 'Swad ghar ghar ka', '#2e8a5a', '#fff2c8']];
  const adMats = ads.map((a, k) => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = a[2]; g.fillRect(0, 0, 512, 256);
    const gr = g.createLinearGradient(0, 0, 512, 256); gr.addColorStop(0, 'rgba(255,255,255,.25)'); gr.addColorStop(1, 'rgba(0,0,0,.25)'); g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
    g.fillStyle = a[3]; g.textAlign = 'center'; g.font = 'bold 54px Arial'; g.fillText(a[0], 256, 110, 480); g.font = '28px Arial'; g.fillText(a[1], 256, 160, 480); g.beginPath(); g.arc(90 + k * 90, 215, 22, 0, 7); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 10; g.strokeRect(5, 5, 502, 246); for (let n = 0; n < 1500; n++) { g.fillStyle = `rgba(${hash(n + k) > .5 ? 255 : 0},${hash(n + k) > .5 ? 235 : 0},${hash(n + k) > .5 ? 200 : 0},.06)`; g.fillRect(hash(n * 3.1 + k) * 512, hash(n * 5.7 + k) * 256, 2, 2); }
    g.fillStyle = 'rgba(70,50,30,.28)'; g.fillRect(0, 0, 512, 30);   // grime
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return stdMat({ map: t, roughness: .8, side: THREE.DoubleSide }); });
  const frame = T(0x3a3a3c, { r: .7 }); let n = 0;
  for (const sd of [-1, 1]) for (const z of [-58, -22, 30, 66]) { if (hash(z * 1.9 + sd * 4.4) < .2) continue; const m = adMats[n++ % adMats.length];
    const b = M(new THREE.BoxGeometry(6, 3, .2), m, sd * (sideX - 3.2), 10.5, z + sd * 2, world); b.castShadow = false;
    for (const px of [-2.6, 2.6]) box(frame, .12, 2.2, .12, sd * (sideX - 3.2) + px, 8.4, z + sd * 2, world); }
  // tarps and awnings pitched from the facades over the pavement and into the lane
  const cols = [0xd9702a, 0x2f6fb0, 0xb8372c, 0xe0b030, 0x2e8a5a, 0xf0e6d0, 0x7a3a8a];
  for (const sd of [-1, 1]) for (let z = -76; z <= 76; z += 9.5 + hash(z * 2.3 + sd) * 5) { if (Math.abs(z) < 8 || hash(z * 1.1 + sd * 2) < .3) continue; const w = 3.2 + hash(z) * 2.2, d = 2.4 + hash(z * 2.2) * 2.2, c = cols[Math.floor(hash(z * 3.1 + sd) * cols.length)];
    const tp = new THREE.Mesh(metreUV(new THREE.PlaneGeometry(w, d, 4, 3).rotateX(-Math.PI / 2), 1.2), stdMat({ color: c, roughness: .9, side: THREE.DoubleSide })); const pa = tp.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pa.setY(i, pa.getY(i) + Math.sin(pa.getX(i) * 2.4 + z) * .06);
    tp.geometry.computeVertexNormals(); tp.position.set(sd * (sideX - d / 2 + .1), 3.6 + hash(z * 4) * .7, z); tp.rotation.z = sd * -.16; tp.rotation.y = Math.PI / 2; tp.castShadow = false; world.add(tp); }
})();
function bakeWorld() {
  world.updateMatrixWorld(true); const buckets = new Map(), lineSeg = []; const CELL = 56;
  world.traverse(o => {
    if (o.isLine && !o.isLineSegments) { const a = o.geometry.attributes.position; for (let i = 0; i < a.count - 1; i++) lineSeg.push(a.getX(i), a.getY(i), a.getZ(i), a.getX(i + 1), a.getY(i + 1), a.getZ(i + 1)); o.userData.drop = 1; return; }
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material)) return; const g = o.geometry; if (!g.attributes.uv || !g.attributes.normal) return;
    const e = o.matrixWorld.elements; let m = o.material, solid = false;
    if (!m.map && !m.normalMap && !m.transparent && !(m.emissive && m.emissive.getHex() > 0)) { solid = true; m = solidMat(m); }
    const key = m.uuid + '|' + Math.floor(e[12] / CELL) + '|' + Math.floor(e[14] / CELL) + '|' + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0);
    let b = buckets.get(key); if (!b) buckets.set(key, b = { mat: m, c: o.castShadow, r: o.receiveShadow, list: [] }); b.list.push(o);
  });
  const drop = []; world.traverse(o => { if (o.userData.drop) drop.push(o); });
  const baked = new THREE.Group(); let n = 0;
  for (const b of buckets.values()) {
    const idx = b.list.every(o => o.geometry.index), geos = b.list.map(o => { let g = o.geometry.clone(); if (!idx && g.index) g = g.toNonIndexed(); for (const k of Object.keys(g.attributes)) if (!(k === 'color' && b.mat.vertexColors) && !['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); if (b.mat.vertexColors && !o.geometry.attributes.color) { const col = o.material.color, n = g.attributes.position.count, arr = new Float32Array(n * 3); for (let i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; } g.setAttribute('color', new THREE.BufferAttribute(arr, 3)); } g.applyMatrix4(o.matrixWorld); return g; });
    const mg = mergeGeometries(geos, false); if (!mg) continue; const m = new THREE.Mesh(mg, b.mat); m.castShadow = b.c; m.receiveShadow = b.r; baked.add(m); n++;
    for (const o of b.list) drop.push(o); geos.forEach(g => g.dispose());
  }
  for (const o of drop) { if (o.parent) o.parent.remove(o); if (o.geometry && !o.isLine) o.geometry.dispose(); }
  if (lineSeg.length) baked.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lineSeg, 3)), wireMat));
  scene.add(baked); return n;
}
