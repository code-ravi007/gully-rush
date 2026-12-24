/* Open-world game loop: movement, camera, minimap, audio, UI, and the activity system. */
const $ = id => document.getElementById(id);
const G = { t: 0, mode: 'boot', paused: false, coinsRun: 0, act: null, camOverride: null, prompt: null, loaded: false };
let hero = new Human(HUMAN_PRESETS.gudu); scene.add(hero.root);
const START = (() => { const b = CITY.blocks.find(q => q.k === 'cp'), a = -.63; return { x: b.cx + Math.cos(a) * 58, z: b.cz + Math.sin(a) * 58, yaw: Math.atan2(-Math.cos(a + 1.72), -Math.sin(a + 1.72)) }; })(); // every game starts at Connaught Place, on the pavement in front of the shops, looking along the colonnade
const P = { x: START.x, z: START.z, y: 0, vy: 0, vx: 0, vz: 0, heading: START.yaw, speed: 0, lean: 0, onGround: true, jumpBuf: 0 };
const CAM = { yaw: 0, pitch: .3, dist: 4.4, x: 0, y: 3, z: 0, lx: 0, ly: 1.4, lz: 0, targetYaw: 0 };
const keys = {}; const STICK = { x: 0, y: 0, active: false, id: null, ox: 0, oy: 0 };

// ---------- audio (generated) ----------
const AU = { ctx: null, master: null, on: false };
function audioInit() {
  if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
  try { AU.ctx = new (window.AudioContext || window.webkitAudioContext)(); AU.master = AU.ctx.createGain(); AU.master.gain.value = S.sound ? .5 : 0; AU.master.connect(AU.ctx.destination); AU.on = true; startAmbience(); } catch (e) {}
}
function tone(f, d, type, vol, slide, when) {
  if (!AU.on || !S.sound) return; const c = AU.ctx, t0 = when || c.currentTime, o = c.createOscillator(), g = c.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t0 + d);
  g.gain.setValueAtTime(vol || .08, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + d); o.connect(g); g.connect(AU.master); o.start(t0); o.stop(t0 + d + .02);
}
function noise(d, vol, f0, f1) {
  if (!AU.on || !S.sound) return; const c = AU.ctx, n = c.sampleRate * d, b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(f0, c.currentTime); f.frequency.exponentialRampToValueAtTime(f1, c.currentTime + d);
  const g = c.createGain(); g.gain.value = vol; s.connect(f); f.connect(g); g.connect(AU.master); s.start();
}
function startAmbience() { // soft street hum: filtered noise + distant horn now and then
  const c = AU.ctx, n = c.sampleRate * 3, b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { l = l * .97 + (Math.random() * 2 - 1) * .03; a[i] = l; }
  const s = c.createBufferSource(); s.buffer = b; s.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700; const g = c.createGain(); g.gain.value = .5; s.connect(f); f.connect(g); g.connect(AU.master); s.start();
  setInterval(() => { if (!G.paused && Math.random() < .35) { const f0 = 380 + Math.random() * 120; tone(f0, .35, 'square', .012, 1); tone(f0 * 1.25, .35, 'square', .01, 1); } }, 5000);
}
const SFX = {
  coin() { tone(988, .07, 'square', .05); tone(1319, .12, 'square', .05, 1, AU.ctx && AU.ctx.currentTime + .06); }, ui() { tone(520, .06, 'square', .04); },
  step() { noise(.07, .05, 500, 200); }, jump() { tone(220, .15, 'triangle', .08, 1.8); }, land() { noise(.1, .09, 300, 100); },
  hit() { noise(.12, .3, 2500, 900); tone(180, .1, 'square', .08, .5); }, six() { noise(.3, .25, 3000, 1200); tone(440, .3, 'triangle', .08, 2); }, out() { noise(.35, .3, 800, 120); tone(120, .3, 'sawtooth', .1, .5); }, bowl() { noise(.2, .06, 600, 1800); }
};

// ---------- toasts / modals ----------
function toast(msg) { const e = $('toast'); e.textContent = msg; e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); }
function fade() { const e = $('fade'); e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); } // hides a jump of the camera
function popCoin() { const e = $('coinpill'); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }
function addCoins(n) { S.coins += n; store.set('coins', S.coins); $('coinN').textContent = S.coins; popCoin(); }
function modal(html, o) { $('modalCard').innerHTML = html; $('modal').classList.remove('hidden'); $('modal').dataset.noclose = o && o.noClose ? '1' : ''; G.modalOpen = true; }
function closeModal() { $('modal').classList.add('hidden'); G.modalOpen = false; }
function toggleRow(id, label, sub, on) { return `<div class="tog"><div>${label}<small>${sub}</small></div><div class="sw ${on ? 'on' : ''}" id="${id}" role="switch" aria-checked="${on}"></div></div>`; }
function safety(after) {
  modal(`<h2>Before you play</h2><ul>
  <li><b>Photosensitivity:</b> the game has camera moves, bright flares and sparkles. Turn on <b>Reduce effects</b> in Settings to remove flashes, camera shake and sway. Stop playing if you feel unwell.</li>
  <li><b>Take breaks:</b> rest your eyes and stretch about every 20 minutes.</li>
  <li><b>Do not imitate stunts:</b> this is a game. Do not run, jump or play cricket on real roads, and never go near railway lines or moving vehicles.</li>
  <li><b>Sound:</b> the game makes sounds. Check your volume, or mute in Settings.</li>
  <li><b>Privacy:</b> your coins, best scores and settings are saved only in this browser (local storage). Nothing is sent anywhere. No accounts, no ads, no tracking.</li></ul>
  <div class="row" style="justify-content:center"><button class="btn alt sm" id="mRe">Reduce effects: ${S.reduce ? 'ON' : 'OFF'}</button><button class="btn" id="mOk">I understand</button></div>`, { noClose: 1 });
  $('mRe').onclick = () => { S.reduce = !S.reduce; store.set('reduce', S.reduce); $('mRe').textContent = 'Reduce effects: ' + (S.reduce ? 'ON' : 'OFF'); };
  $('mOk').onclick = () => { S.warned = true; store.set('warned', true); closeModal(); if (after) after(); };
}
function settings(fromPause) {
  modal(`<h2>Settings</h2>${toggleRow('sRe', 'Reduce effects', 'No flashes, camera sway or dust motes', S.reduce)}${toggleRow('sSnd', 'Sound', 'Generated in your browser', S.sound)}
  <div class="tog"><div>Graphics<small>How detailed the city looks. Lower is smoother.</small></div><button class="btn alt sm" id="sQ">${GFX.label()}</button></div>
  <div class="row" style="justify-content:center"><button class="btn alt sm" id="sSafe">Safety notes</button><button class="btn alt sm" id="sClr">Erase saved data</button></div>
  <div class="row" style="justify-content:center"><button class="btn" id="sBack">Back</button></div>`, { noClose: 1 });
  $('sRe').onclick = e => { S.reduce = !S.reduce; store.set('reduce', S.reduce); e.currentTarget.classList.toggle('on', S.reduce); };
  $('sSnd').onclick = e => { S.sound = !S.sound; store.set('sound', S.sound); if (AU.master) AU.master.gain.value = S.sound ? .5 : 0; e.currentTarget.classList.toggle('on', S.sound); };
  $('sQ').onclick = () => GFX.open(() => settings(fromPause));
  $('sSafe').onclick = () => safety(() => settings(fromPause));
  $('sClr').onclick = () => { try { Object.keys(localStorage).filter(k => k.startsWith('ggr_')).forEach(k => localStorage.removeItem(k)); } catch (e) {} S.coins = 0; S.best = {}; $('coinN').textContent = 0; $('sClr').textContent = 'Erased'; };
  $('sBack').onclick = () => { if (fromPause) pauseMenu(); else closeModal(); };
}
function pauseMenu() { G.paused = true; modal('<h2>Paused</h2><div class="row" style="justify-content:center"><button class="btn big" id="mResume">RESUME</button></div><div class="row" style="justify-content:center"><button class="btn alt sm" id="mCity">City map</button><button class="btn alt sm" id="mIndia">India map</button><button class="btn alt sm" id="mAlb">Photo album</button></div><div class="row" style="justify-content:center"><button class="btn alt sm" id="mGfx">Graphics</button><button class="btn alt sm" id="mSet">Settings</button><button class="btn alt sm" id="mHow">Controls</button><button class="btn alt sm" id="mCred">Credits</button></div>', { noClose: 1 });
  $('mResume').onclick = () => { closeModal(); G.paused = false; }; $('mCity').onclick = () => { closeModal(); G.paused = false; openMap(); }; $('mIndia').onclick = () => { closeModal(); indiaMap(true); }; $('mAlb').onclick = () => PHOTOS.show(pauseMenu); $('mGfx').onclick = () => GFX.open(pauseMenu); $('mSet').onclick = () => settings(true); $('mHow').onclick = () => { howto(true); }; $('mCred').onclick = () => credits(true); }
function howto(fromPause) { modal(`<h2>Controls</h2><ul><li><b>W A S D</b> / arrows or the left thumb stick: walk. Push gently to walk, fully to jog, hold <b>Shift</b> to sprint.</li><li><b>Mouse drag</b>, <b>Q / E</b> or the right side of the screen: look around.</li><li><b>Space</b>: jump. <b>E</b> or the action button: start an activity when you stand in a glowing marker.</li><li><b>M</b> or tap the small map: open the city map. Tap a place on it to get a route.</li><li><b>Vehicles</b>: walk up to a parked or stopped auto, car, scooter, motorcycle, truck or bus and press <b>E</b> or the action button. Turn the steering wheel on the screen (or <b>A D</b>), hold <b>GO</b> (or <b>W</b>) and <b>BRAKE</b> (or <b>S</b>). When you have stopped, press the brake again to go backwards.</li><li><b>Road rules</b>: keep left, stop behind the white line at a red light. Every junction you cross safely earns coins, a red light costs a fine.</li><li><b>In the lanes</b>: lost kites are waiting to be picked up (coloured diamonds on the small map), and the bikes and scooters parked outside houses can be ridden too.</li><li><b>N</b>: mute. <b>P</b>: pause.</li></ul><div class="row" style="justify-content:center"><button class="btn" id="hBack">Got it</button></div>`, { noClose: 1 }); $('hBack').onclick = () => { if (fromPause) pauseMenu(); else closeModal(); }; }
function credits(fromPause) {
  modal(`<h2>Credits</h2><p><b>Gully Rush</b> is an original game. Gudu, every shop name, sign, character and company in it (including ZipDabba) are fictional. Delhi here is a small, simplified version made for play, inspired by the real city; it is not an accurate map or a copy of real buildings or businesses. Any resemblance to real people, brands or other games is a coincidence. Not affiliated with any other game or company.</p>
  <p><b>Photo textures and sky:</b> asphalt_02, concrete_pavement_02, grey_plaster_02, damaged_plaster, clay_plaster, blue_plaster_weathered, concrete_wall_007, brick_wall_005, sandstone_blocks_08 (recoloured, for the monuments), dirt, cotton_jersey and rough_linen (clothing), brick_pavement_03 (recoloured, for the lanes), leafy_grass (recoloured), island_tree_02 leaves and the kloofendal_48d_partly_cloudy_puresky sky, from Poly Haven (polyhaven.com), released under CC0. Shop signs, windows, props and music are made by the game.</p>
  <p><b>Models (CC BY 4.0):</b> "Autorikshaw - Indian Tuk Tuk" by bhagathartworks (sketchfab.com/3d-models/autorikshaw-indian-tuk-tuk-5775d012693741008acff9dad410e92d), "Hindustan Ambassador" by rSquare (sketchfab.com/3d-models/hindustan-ambassador-a84ef7126b2b43adb7b4b28a4d42e5fb), "PS1-Style Maruti 800 - Game Ready" by PROJEKTSANSSTUDIOS (sketchfab.com/3d-models/ps1-style-maruti-800-game-ready-07af5bfb6f484e3d93d97743ef04dfd0), "Old Scooter" by Nadia Ribitis (sketchfab.com/3d-models/old-scooter-5e9b5072b2224ba982366490ad5f31d9), "Red motorcycle" by Chenzoss (sketchfab.com/3d-models/red-motorcycle-94cbc0051ad6490b94a99ad4e047a9eb) and "Indian street shop" by nayan pachori (sketchfab.com/3d-models/indian-street-shop-a7476a895cb841709ccbd5d9d8b96f36), all on Sketchfab, licensed under Creative Commons Attribution 4.0 (creativecommons.org/licenses/by/4.0). Changed for the game: resized, simplified and compressed; on the four vehicles brand badges and number plates were painted out and the paint colours changed. The city bus and the goods truck are the game's own.</p>
  <p><b>India map:</b> outline from Natural Earth (naturalearthdata.com), India point of view, public domain, simplified. For play only, not for navigation or legal use.</p>
  <p><b>People and animals:</b> avatars, animals and motion-capture clips from the Microsoft Rocketbox Avatar Library (github.com/microsoft/Microsoft-Rocketbox), MIT licence, Copyright (c) 2020 Microsoft. Textures were resized and one jacket logo was painted out. The characters in this game are fictional.</p>
  <p><b>Street props:</b> chair, stools, bench, crate, box, tyre, pots, jerrycan and utility box from photo-textured Poly Haven models (polyhaven.com), CC0, simplified.</p>
  <p><b>Libraries:</b> three.js r160 (MIT, text below) and cannon-es physics (MIT, Copyright (c) 2015 cannon.js authors and Pedro Sousa).</p><pre>The MIT License

Copyright © 2010-2023 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.</pre>
  <div class="row" style="justify-content:center"><button class="btn" id="cBack">Back</button></div>`, { noClose: 1 }); $('cBack').onclick = () => { if (fromPause) pauseMenu(); else closeModal(); };
}

// ---------- NPC pedestrians ----------
(function npcs() {
  const defs = [['bholu', 'x', 6.2, -70, 70, 1.25], ['kaka', 'x', -6.4, 10, 80, 1.1], ['meena', 'x', 6.6, 10, 60, 1.0], ['santu', 'x', -6.0, -80, -14, 1.3], ['bhai', 'z', -6.3, 12, 70, 1.4], ['ritu', 'z', 6.3, -70, -14, 1.2]];
  // a busy bazaar: many more people on the pavements and in the lane, each on their own beat
  const keys = LOW ? ['bholu', 'kaka', 'meena', 'santu', 'bhai', 'ritu'] : ['mohan', 'neha', 'bholu', 'vicky', 'kaka', 'kavya', 'arjun', 'santu', 'meena', 'bhai', 'ritu']; const extra = LOW ? 0 : MED ? 5 : 18;
  for (let k = 0; k < extra; k++) { const side = k % 3 === 0 ? 0 : (k % 2 ? 1 : -1), off = side === 0 ? (hash(k * 2.3) - .5) * 4 : side * (4.4 + hash(k * 1.9) * 2.2), a = -80 + hash(k * 3.7) * 100, b = a + 30 + hash(k * 5.1) * 50;
    defs.push([keys[k % keys.length], 'x', off, a, Math.min(b, 84), .8 + hash(k * 7.7) * .6]); }
  defs.slice(0, LOW ? 3 : defs.length).forEach((d, i) => {
    const h = makeHuman(d[0]); h.root.visible = true; scene.add(h.root);
    NPCS.push({ h, key: d[0], axis: d[1], off: d[2], a: d[3], b: d[4], t: hash(i) * (d[4] - d[3]), dir: i % 2 ? 1 : -1, sp: d[5], wait: 0, i });
  });
  // shopkeepers behind their counters and customers at the front, on the streets the player walks most
  const open = KIT.spots.filter(q => !q.shut && !/SALON|CYCLE|FRUITS/.test(q.tr) && Math.abs(q.x) < 60 && Math.abs(q.z) < 82), want = LOW ? 5 : MED ? 10 : 20, step = Math.max(1, open.length / want);
  for (let k = 0; k < want; k++) { const q = open[Math.floor(k * step)]; if (!q) break; const nx = Math.sin(q.rot), nz = Math.cos(q.rot), rx = Math.cos(q.rot), rz = -Math.sin(q.rot), side = (hash(k * 3.3) - .5) * 1.4;
    const put = (key, v, y, face, u) => { const h = makeHuman(key); scene.add(h.root); NPCS.push({ h, key, still: 1, x: q.x + nx * v + rx * u, z: q.z + nz * v + rz * u, y, face, sp: 0, i: 100 + NPCS.length }); };
    put((LOW ? ['bhai', 'kaka', 'santu', 'bholu'] : ['bhai', 'mohan', 'kaka', 'arjun', 'santu', 'bholu', 'vicky'])[k % (LOW ? 4 : 7)], -1.35, .2, q.rot + Math.PI, side); if (!LOW && k % 2 === 0) put(['neha', 'vicky', 'kavya', 'santu', 'meena', 'mohan', 'arjun', 'ritu', 'kaka', 'bholu'][k / 2 % 10], .8, .12, q.rot + (hash(k) - .5) * .7, side * .6); }
})();
const inView = (x, z) => { const dx = x - CAM.x, dz = z - CAM.z, d = Math.hypot(dx, dz); return d < 6 || (-dx * Math.sin(CAM.yaw) - dz * Math.cos(CAM.yaw)) > d * .25; }; // people behind the camera hold their pose
function updateNPCs(dt) {
  KIT.cull(P.x, P.z); cullNear(P.x, P.z);
  for (const n of NPCS) {
    if (n.still) { const near = Math.hypot(n.x - P.x, n.z - P.z) < (LOW ? 20 : 34); n.h.root.visible = near; if (near && inView(n.x, n.z)) { n.h.root.position.set(n.x, n.y, n.z); n.h.root.rotation.y = n.face; n.h.animate(dt, 'idle', {}, 0); } continue; }
    let sp = n.sp;
    if (n.wait > 0) { n.wait -= dt; sp = 0; } sp = n.v = damp(n.v || 0, sp, 3.5, dt); if (sp > .02 && !(n.wait > 0 && (n.t >= n.b || n.t <= n.a))) { n.t += (n.wait > 0 ? -n.dir : n.dir) * sp * dt; if (n.t > n.b || n.t < n.a) { n.dir *= -1; n.t = clamp(n.t, n.a, n.b); n.wait = 1.5 + Math.random() * 3; } }
    let x, z, hd; if (n.axis === 'x') { x = n.off; z = n.t; hd = n.dir > 0 ? 0 : Math.PI; hd = n.dir > 0 ? Math.PI : 0; } else if (n.axis === 'o') { const t = n.t / n.off; x = LIFE.cp.cx + Math.cos(t) * n.off; z = LIFE.cp.cz + Math.sin(t) * n.off; hd = Math.atan2(Math.sin(t) * n.dir, -Math.cos(t) * n.dir); } else { x = n.t; z = n.off; hd = n.dir > 0 ? -Math.PI / 2 : Math.PI / 2; }
    if (n.axis === 'x') { x = n.off; z = n.t; }
    n.h.root.position.set(x, groundY(x, z), z); const ty = hd; let d = ty - n.h.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); n.h.root.rotation.y += d * (1 - Math.exp(-6 * dt));
    const far = Math.hypot(x - P.x, z - P.z); n.h.root.visible = far < (GFX.E.few ? 24 : LOW ? 38 : 60); if (n.h.root.visible && inView(x, z)) n.h.animate(dt, sp > .1 ? 'walk' : 'idle', {}, sp);
  }
}

// ---------- activity system ----------
// An activity = a place in the world + a mini-game. Register one and it gets a marker, a minimap blip, an enter prompt and a reward flow.
//   { id, name, blurb, site:{x,z}, color, enter(api), update(dt, api), input(action, api), exit() }   api.finish({title, lines, coins})
const ACTIVITIES = {};
function registerActivity(a) {
  ACTIVITIES[a.id] = a;
  const g = new THREE.Group(); g.position.set(a.site.x, groundY(a.site.x, a.site.z), a.site.z);
  const col = new THREE.Color(a.color);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.85, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .85, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = .06; g.add(ring);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 14, 24, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: LOW ? .16 : .035, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); beam.position.y = 7; g.add(beam);
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); x.fillStyle = 'rgba(20,16,30,.78)'; x.beginPath(); x.roundRect(0, 16, 512, 96, 48); x.fill(); x.fillStyle = a.color; x.beginPath(); x.arc(64, 64, 34, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = 'bold 40px sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(a.name, 116, 66, 380);
  const tex = new THREE.CanvasTexture(LOW ? shrink(c, .5) : c); tex.colorSpace = THREE.SRGBColorSpace; const lab = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, fog: false })); lab.scale.set(5, 1.25, 1); lab.position.y = 4.2; g.add(lab);
  scene.add(g); a.marker = { g, ring, beam, lab };
}
function nearMarker() { let best = null, bd = 1e9; for (const id in ACTIVITIES) { const a = ACTIVITIES[id]; if (!a.site || a.disabled) continue; const d = Math.hypot(a.site.x - P.x, a.site.z - P.z); if (d < bd) { bd = d; best = a; } } return best && bd < 2.6 ? best : null; }
function startActivity(id) {
  const a = ACTIVITIES[id]; if (!a || G.act) return; G.act = a; G.mode = 'activity'; a.marker.g.visible = false; $('prompt').classList.add('hidden'); if (a.fade) fade(); a.enter(actAPI); SFX.ui();
}
const actAPI = {
  hero, P, toast, addCoins, SFX, hud(html) { const e = $('objective'); if (html) { e.innerHTML = html; e.classList.remove('hidden'); } else e.classList.add('hidden'); },
  camera(c) { G.camOverride = c; },
  finish(res) {
    const a = G.act; if (!a) return; if (a.exit) a.exit(actAPI); G.act = null; G.mode = 'free'; G.camOverride = null; this.hud(null); a.marker.g.visible = true; hero.root.visible = !G.veh;
    P.vx = P.vz = 0; if (res.coins) addCoins(res.coins);
    if (res.best !== undefined) { S.best = S.best || {}; const prev = S.best[a.id] || 0; if (res.best > prev) { S.best[a.id] = res.best; store.set('best', S.best); res.lines.push('New best!'); } }
    G.paused = true; modal(`<h2>${res.title}</h2>${res.html || ''}${res.lines.map(l => `<div class="stat"><span>${l}</span></div>`).join('')}<div class="stat"><span>Coins earned</span><b>+${res.coins || 0}</b></div><div class="row" style="justify-content:center"><button class="btn big" id="rOk">BACK TO THE STREET</button></div>`, { noClose: 1 });
    $('rOk').onclick = () => { closeModal(); G.paused = false; if (a.fade) fade(); };
  }
};

// ---------- player update ----------
function inputVec() {
  let ix = (keys.d || keys.ArrowRight ? 1 : 0) - (keys.a || keys.ArrowLeft ? 1 : 0), iz = (keys.w || keys.ArrowUp ? 1 : 0) - (keys.s || keys.ArrowDown ? 1 : 0);
  ix += STICK.x; iz += -STICK.y; const m = Math.hypot(ix, iz); if (m > 1) { ix /= m; iz /= m; } return { ix, iz, m: Math.min(1, m) };
}
function resolve(x, z, r) {
  for (let k = 0; k < 2; k++) {
    for (const c of TOWN.near(x, z)) {
      if (x + r < c.x0 || x - r > c.x1 || z + r < c.z0 || z - r > c.z1) continue;
      const cx = clamp(x, c.x0, c.x1), cz = clamp(z, c.z0, c.z1); let dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
      if (d < r) { if (d < 1e-4) { const pl = [x - c.x0, c.x1 - x, z - c.z0, c.z1 - z], mi = pl.indexOf(Math.min(...pl)); if (mi === 0) x = c.x0 - r; else if (mi === 1) x = c.x1 + r; else if (mi === 2) z = c.z0 - r; else z = c.z1 + r; } else { x = cx + dx / d * r; z = cz + dz / d * r; } }
    }
    for (const n of NPCS) { const q = n.h.root.position; if (!n.h.root.visible) continue; const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz), rr = r + .32; if (d < rr && d > 1e-4) { x = q.x + dx / d * rr; z = q.z + dz / d * rr; } }
  }
  [x, z] = STADIUM.resolve(x, z, r);
  [x, z] = LIFE.hit(x, z, r);
  return [clamp(x, TOWN.B.x0, TOWN.B.x1), clamp(z, TOWN.B.z0, TOWN.B.z1)];
}
let stepSide = 0;
function updatePlayer(dt, locked) {
  const { ix, iz, m } = locked ? { ix: 0, iz: 0, m: 0 } : inputVec();
  const fx = -Math.sin(CAM.yaw), fz = -Math.cos(CAM.yaw), rx = -fz, rz = fx;
  let dx = fx * iz + rx * ix, dz = fz * iz + rz * ix; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
  const top = keys.Shift ? 6.8 : 4.2, tgt = m < .08 ? 0 : m < .5 ? 1.7 : top * Math.min(1, .55 + m * .45);
  // slower on the way up a slope, a little quicker down; less control in the air
  const air = P.onGround ? 1 : .35;
  const grip = (tgt ? 5.2 : 8) * air; P.vx = damp(P.vx, dx * tgt, grip, dt); P.vz = damp(P.vz, dz * tgt, grip, dt); // gathers speed, stops a bit quicker
  const sp = Math.hypot(P.vx, P.vz); P.speed = sp;
  if (sp > .25) { const ty = Math.atan2(-P.vx, -P.vz); let d = ty - P.heading; d = Math.atan2(Math.sin(d), Math.cos(d)); P.av = damp(P.av || 0, clamp(d * 12, -10, 10), 16, dt); const turn = Math.abs(P.av * dt) > Math.abs(d) ? d : P.av * dt; P.heading += turn; /* the body swings round instead of snapping */ P.lean = damp(P.lean, clamp(turn / dt * .09 * clamp(sp / 4, .3, 1.4), -.5, .5), 10, dt); } else { P.lean = damp(P.lean, 0, 8, dt); P.av = 0; }
  // move per axis so a tall step blocks only the axis that runs into it (slides along it instead of sticking)
  let nx = P.x + P.vx * dt, nz = P.z;
  if (P.onGround && groundY(nx, nz) - P.y > STEP_MAX) { nx = P.x; P.vx = 0; }
  nz = P.z + P.vz * dt; if (P.onGround && groundY(nx, nz) - P.y > STEP_MAX) { nz = P.z; P.vz = 0; }
  [nx, nz] = resolve(nx, nz, .44); P.x = nx; P.z = nz;
  // vertical: follow the ground, jump, fall
  P.jumpBuf = Math.max(0, P.jumpBuf - dt); const gy = groundY(P.x, P.z);
  if (P.onGround) {
    if (P.jumpBuf > 0 && !locked) { P.vy = 5.4; P.onGround = false; P.jumpBuf = 0; hero.kick(.3); SFX.jump(); }
    else if (gy > P.y) P.y = Math.min(gy, P.y + 5 * dt + (gy - P.y) * Math.min(1, 16 * dt));
    else if (P.y - gy > .26) { P.onGround = false; P.vy = 0; }
    else P.y = damp(P.y, gy, 22, dt);
  }
  if (!P.onGround) { P.vy -= 15 * dt; P.y += P.vy * dt; if (P.y <= gy && P.vy <= 0) { P.y = gy; hero.kick(-clamp(-P.vy / 9, .1, .6)); P.vy = 0; P.onGround = true; SFX.land(); } }
  const hy = P.y - gy;
  hero.root.position.set(P.x, P.y, P.z); hero.root.rotation.y = P.heading;
  const carry = G.act && G.act.carrying;
  const mode = !P.onGround ? 'air' : sp < .12 ? 'idle' : sp > 2.6 ? 'run' : 'walk';
  const ex = carry && P.onGround ? { holdArms: true, shLx: -1.0, shRx: -1.0, elL: .95, elR: .95, shLz: -.05, shRz: -.05 } : null;
  let pace = mode === 'idle' ? 0 : sp, gait = mode; const so = G.stepOff; if (so) { so.t -= dt / .4; if (so.t <= 0 || sp > .6) G.stepOff = null; else { const e = so.t * so.t * (3 - 2 * so.t); hero.root.position.x += so.x * e; hero.root.position.z += so.z * e; gait = 'walk'; pace = 1.5; } } // the last step out of a vehicle
  hero.animate(dt, gait, { vy: P.vy, y: hy, lean: P.lean }, pace, ex);
  const ph = Math.sin(hero.A.phase); if (mode !== 'idle' && P.onGround && Math.sign(ph) !== stepSide) { stepSide = Math.sign(ph); if (sp > 1) SFX.step(); }
}

// ---------- camera ----------
function camBlocked(x, y, z) { if (STADIUM.solid(x, y, z)) return true; if (y > 10) return false; for (const c of TOWN.near(x, z)) if (y < (c.h === 0 ? 1.5 : 10) && x > c.x0 - .25 && x < c.x1 + .25 && z > c.z0 - .25 && z < c.z1 + .25) return true; return false; }
function updateCamera(dt) {
  const asp = camera.aspect, fov = clamp(2 * Math.atan(.62 / asp) * 180 / Math.PI + 12, 52, 78);
  if (G.camOverride) {
    const o = typeof G.camOverride === 'function' ? G.camOverride(dt) : G.camOverride;
    CAM.x = damp(CAM.x, o.x, o.k || 5, dt); CAM.y = damp(CAM.y, o.y, o.k || 5, dt); CAM.z = damp(CAM.z, o.z, o.k || 5, dt); CAM.lx = damp(CAM.lx, o.lx, o.k || 6, dt); CAM.ly = damp(CAM.ly, o.ly, o.k || 6, dt); CAM.lz = damp(CAM.lz, o.lz, o.k || 6, dt);
    camera.position.set(CAM.x, CAM.y, CAM.z); camera.lookAt(CAM.lx, CAM.ly, CAM.lz); camera.fov = o.fov || fov; camera.updateProjectionMatrix(); return;
  }
  const vs = G.veh ? G.veh.s : 0, py = 1.5 + (CAM.up || 0) + (P.onGround ? 0 : P.y * .5), cp = Math.cos(CAM.pitch), sp = Math.sin(CAM.pitch);
  CAM.far = damp(CAM.far || 0, vs.cam || 0, 3, dt); CAM.up = damp(CAM.up || 0, vs.eye || 0, 3, dt); let dist = CAM.dist + CAM.far; const ox = P.x, oz = P.z;
  const dirx = Math.sin(CAM.yaw) * cp, diry = sp, dirz = Math.cos(CAM.yaw) * cp;
  for (let d = dist; d > 1.2; d -= .35) { if (!camBlocked(ox + dirx * d, py + diry * d, oz + dirz * d)) { dist = d; break; } dist = d - .35; }
  CAM.now = CAM.now === undefined || dist < CAM.now ? dist : damp(CAM.now, dist, 3.5, dt); dist = CAM.now; // comes in at once in front of a wall, eases back out
  const tx = ox + dirx * dist, ty = py + diry * dist, tz = oz + dirz * dist;
  CAM.x = damp(CAM.x, tx, 11, dt); CAM.y = damp(CAM.y, ty, 11, dt); CAM.z = damp(CAM.z, tz, 11, dt);
  CAM.lx = damp(CAM.lx, ox - dirx * .6, 14, dt); CAM.ly = damp(CAM.ly, py - .15, 12, dt); CAM.lz = damp(CAM.lz, oz - dirz * .6, 14, dt);
  const bob = S.reduce ? 0 : Math.sin(hero.A.phase * 2) * .012 * clamp(P.speed / 4, 0, 1.4);
  DRV.shake = Math.max(0, DRV.shake - dt * 3); const sh = DRV.shake * DRV.shake * .12; camera.position.set(CAM.x + Math.sin(G.t * 71) * sh, CAM.y + bob + Math.sin(G.t * 57) * sh, CAM.z); camera.lookAt(CAM.lx, CAM.ly, CAM.lz);
  camera.fov = damp(camera.fov, fov + (S.reduce ? 0 : G.veh ? clamp(P.speed - 5, 0, 9) * .9 : clamp(P.speed - 4, 0, 3) * 1.2), 3, dt); camera.updateProjectionMatrix();
}

// on-screen arrow to the current objective (delivery drop, activity marker) with the distance
function updateNav() {
  const el = $('nav'), t = navTarget();
  if (!t) { el.classList.add('hidden'); return; }
  let dx = t.x - P.x, dz = t.z - P.z, d = Math.hypot(dx, dz), run = d; if (d < 4) { el.classList.add('hidden'); return; }
  if (NAV.route && d > 25) { run = Math.max(d, NAV.route.len); const q = NAV.route.pts; let left = 14, i = 1, x = P.x, z = P.z; for (; i < q.length; i++) { const l = Math.hypot(q[i][0] - x, q[i][1] - z); if (l > left) { x += (q[i][0] - x) / l * left; z += (q[i][1] - z) / l * left; break; } left -= l; [x, z] = q[i]; } dx = x - P.x; dz = z - P.z; } // point along the streets, not through the houses
  const fx = -Math.sin(CAM.yaw), fz = -Math.cos(CAM.yaw), fwd = dx * fx + dz * fz, right = dx * -fz + dz * fx;   // target in camera space
  el.classList.remove('hidden'); $('navA').style.transform = `rotate(${Math.atan2(right, fwd)}rad)`; $('navT').textContent = Math.round(run) + ' m';
}


// ---------- driving ----------
// Steering wheel and pedals on the screen, or the keyboard. DRV.st is the smoothed steering (-1 left .. 1 right); the wheel on the screen always shows it.
const DRV = { st: 0, held: false, wheel: 0, gas: 0, brake: 0, bk: 0, rev: false, was: false, exit: false, enter: 0, step: null, dash: 0, in: null, jumped: 0, clean: 0, wrong: 0, told: -99, crash: -9, log: null, shake: 0 };
function nearAuto() { return G.veh || DRV.enter > 0 ? null : LIFE.nearest(P.x, P.z); }
function mount(a) {
  LIFE.take(a); G.veh = a; a.used = 1; a.v = 0; a.h = a.meshes[0].rotation.y; for (const o of a.meshes) { o.rotation.order = 'YXZ'; o.rotation.x = 0; }
  const q = a.meshes[0].position; Object.assign(DRV, { st: 0, held: false, wheel: 0, gas: 0, brake: 0, bk: 0, rev: false, was: false, exit: false, in: null, clean: 0, wrong: 0, enter: .5, step: { x: P.x - q.x, z: P.z - q.z } });
  if (a.rider) a.rider.visible = false; P.vx = P.vz = 0; P.speed = 0; SFX.ui(); $('prompt').classList.add('hidden'); $('drive').classList.remove('hidden'); $('hud').classList.add('driving'); STICK.x = STICK.y = 0; toast(a.s.name.toUpperCase());
}
// the short walk to the door; the vehicle waits meanwhile
function entering(dt) {
  const a = G.veh, q = a.meshes[0].position, t = DRV.enter = Math.max(0, DRV.enter - dt), k = t / .5, e = k * k * (3 - 2 * k), x = q.x + DRV.step.x * e, z = q.z + DRV.step.z * e; P.x = q.x; P.z = q.z; P.y = groundY(q.x, q.z); P.heading = a.h;
  const gap = VEH.gap(a, x, z); hero.root.visible = t > 0 && gap > .12; if (hero.root.visible) { hero.root.position.set(x, groundY(x, z), z); const y = Math.atan2(DRV.step.x, DRV.step.z); hero.root.rotation.y += Math.atan2(Math.sin(y - hero.root.rotation.y), Math.cos(y - hero.root.rotation.y)) * (1 - Math.exp(-14 * dt)); hero.animate(dt, 'walk', {}, 1.6); }
  if (t > 0) return; hero.root.visible = false; if (a.s.seat) { if (!a.rider) { a.rider = LIFE.sitter(4, a.kind); a.meshes[0].add(a.rider); } a.rider.visible = true; } noise(.09, .16, 420, 140);
}
function dismount() {
  const a = G.veh; if (!a) return; const m = a.meshes[0], f = a.s.seat ? 0 : a.s.len * .3, o = a.s.wid / 2 + .5; G.veh = null; a.v = 0; m.rotation.z = m.rotation.x = 0; a.brk = a.sig = 0; if (a.rider) a.rider.visible = false; DRV.exit = false; DRV.enter = 0; $('drive').classList.add('hidden'); $('hud').classList.remove('driving'); ENGINE.set(0);
  // cars in India have the wheel on the right, so step off on that side; next to a wall try the other side, then behind and in front
  const sn = Math.sin(a.h), cs = Math.cos(a.h), L = a.s.len / 2 + .5; let nx, nz; for (const [u, v] of [[f, o], [f, -o], [-L, 0], [L, 0], [0, o], [0, -o]]) { [nx, nz] = resolve(m.position.x - sn * u + cs * v, m.position.z - cs * u - sn * v, .38); const g = VEH.gap(a, nx, nz); if (g > .3 && g < 1.2) break; }
  P.x = nx; P.z = nz; P.y = groundY(nx, nz); P.vx = P.vz = 0; P.heading = a.h; P.onGround = true; hero.root.visible = true; hero.root.position.set(P.x, P.y, P.z); G.stepOff = { x: (m.position.x - nx) * .6, z: (m.position.z - nz) * .6, t: 1 }; noise(.09, .16, 420, 140);
}
function driveInput() { const { ix, iz } = inputVec(); return { ix: DRV.held ? DRV.wheel : ix, gas: Math.max(DRV.gas, iz > .1 ? iz : 0), brake: Math.max(DRV.brake, iz < -.1 ? -iz : 0, keys[' '] ? 1 : 0, DRV.exit ? 1 : 0) }; }
function updateVehicle(dt) {
  if (DRV.enter > 0) { entering(dt); return; }
  const a = G.veh, m = a.meshes[0], s = a.s, q = m.position, { ix, gas, brake } = driveInput(), v0 = a.v, boost = keys.Shift ? 1.4 : 1, top = s.vmax * boost;
  DRV.st = damp(DRV.st, ix, DRV.held ? 16 : ix ? 5 : 7, dt); DRV.bk = damp(DRV.bk, brake, brake ? 9 : 14, dt);
  if (brake && !DRV.was) DRV.rev = Math.abs(a.v) < .4 && !DRV.exit; else if (!brake) DRV.rev = false; DRV.was = brake > 0; // braking stops you and holds you; press the brake again to go backwards
  if (gas && !DRV.exit) a.v += (a.v < 0 ? 8 : s.acc * boost * Math.max(0, 1 - Math.pow(Math.max(0, a.v) / top, 2.2))) * gas * dt; else if (!brake) a.v = damp(a.v, 0, .55, dt);
  if (DRV.rev) a.v = Math.max(-3.2, a.v - 3 * brake * dt); else if (brake) { const d = (4 + 7 * DRV.bk) * brake * dt; a.v = Math.abs(a.v) <= d ? 0 : a.v - Math.sign(a.v) * d; }
  if (!gas && !brake && Math.abs(a.v) < .12) a.v = 0; if (a.v > top) a.v = damp(a.v, top, 2, dt);
  if (DRV.exit && Math.abs(a.v) < .5) { dismount(); return; }
  a.brk = brake > 0 && !DRV.rev; a.sig = Math.abs(DRV.st) > .35 && Math.abs(a.v) < 9 ? Math.sign(DRV.st) : 0;
  const steer = -DRV.st * clamp(Math.abs(a.v) / 2.5, 0, 1) * (a.v < 0 ? -1 : 1), h0 = a.h; a.h += steer * s.turn / (1 + Math.max(0, Math.abs(a.v) - 8) * .06) * dt;
  // long vehicles turn about the rear axle: the middle swings out
  const back = s.len * .3; let nx = q.x + Math.sin(h0) * back, nz = q.z + Math.cos(h0) * back; const fx = -Math.sin(a.h), fz = -Math.cos(a.h); nx += fx * (a.v * dt + back); nz += fz * (a.v * dt + back);
  const r = s.wid / 2 + .12, reach = Math.max(0, s.len / 2 - r), n = Math.max(1, Math.ceil(reach / r)); const rise = u => groundY(nx + fx * u, nz + fz * u) - groundY(q.x, q.z); let bump = 0;
  if (rise(Math.sign(a.v) * reach) > .2) { nx = q.x; nz = q.z; a.h = h0; bump = Math.abs(a.v); a.v *= -.2; }   // kerbs stop the wheels
  // a row of circles from nose to tail keeps the whole length out of walls, people and other vehicles
  let hit = 0; const ex = -Math.sin(a.h), ez = -Math.cos(a.h); for (let i = -n; i <= n; i++) { const u = reach * i / n, x = nx + ex * u, z = nz + ez * u, [rx, rz] = resolve(x, z, r), px = rx - x, pz = rz - z, d = Math.hypot(px, pz); if (d < .002) continue; hit = Math.max(hit, d); nx += px; nz += pz; if (reach) a.h += clamp((px * ez - pz * ex) * u / (reach * reach + 1), -.03, .03); }
  if (hit > .05) { bump = Math.max(bump, Math.abs(a.v)); a.v *= Math.max(0, 1 - dt * 14); }
  if (bump > 3 && G.t - DRV.crash > 1.6) { DRV.crash = G.t; DRV.shake = S.reduce ? 0 : 1; noise(.25, .4, 900, 120); tone(90, .2, 'square', .1, .5); DRV.clean = 0; if (DRV.log) DRV.log.hits++; toast('CAREFUL!'); }
  const gy = groundY(nx, nz), pull = clamp((a.v - v0) / dt, -11, 8);
  for (const o of a.meshes) { o.position.set(nx, damp(o.position.y, gy, 18, dt), nz); o.rotation.y = a.h; o.rotation.z = damp(o.rotation.z, steer * (s.lean || -.05) * Math.min(1, Math.abs(a.v) / 6), 6, dt); o.rotation.x = damp(o.rotation.x, pull * (s.ride ? .003 : s.big ? .002 : .005), 7, dt); } // leans in turns, dips its nose under braking
  P.x = nx; P.z = nz; P.y = gy; P.heading = a.h; P.vx = fx * a.v; P.vz = fz * a.v; P.speed = Math.abs(a.v); P.onGround = true;
  hero.root.position.set(nx, gy, nz); ENGINE.set(1, Math.abs(a.v) / s.vmax, gas, s); rules(dt, a);
  // chase camera swings in behind the vehicle and looks a little into the turn, unless the player is looking around
  if (drags.size === 0 && Math.abs(a.v) > .8) { let d = a.h - DRV.st * .16 * Math.min(1, a.v / 5) - CAM.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); CAM.yaw += d * (1 - Math.exp(-2.4 * Math.min(1, Math.abs(a.v) / 3) * dt)); if (a.v > 2) CAM.pitch = damp(CAM.pitch, .27, .8, dt); }
}
// ---- rules of the road: red lights, keeping left, and a little reward for every junction crossed properly ----
function ahead(a) { // the next traffic light on the road being driven, and the metres from the nose to its stop line
  const zed = Math.abs(Math.cos(a.h)) > .8 ? 'z' : Math.abs(Math.sin(a.h)) > .8 ? 'x' : ''; if (!zed) return null; const d = zed === 'z' ? -Math.sign(Math.cos(a.h)) : -Math.sign(Math.sin(a.h)); let best = null;
  for (const j of TOWN.J) { if (!j.lit) continue; const along = zed === 'z' ? j.hz : j.hw, lat = zed === 'z' ? j.hw : j.hz, side = zed === 'z' ? P.x - j.x : P.z - j.z, m = ((zed === 'z' ? j.z - P.z : j.x - P.x) * d) - along - SIGNAL.STOP - a.s.len / 2; if (Math.abs(side) > lat + 1 || m < -1.2 || m > 110) continue; if (!best || m < best.m) best = { j, m, ax: zed }; } return best; }
function rules(dt, a) {
  const nx = P.x - Math.sin(a.h) * a.s.len / 2, nz = P.z - Math.cos(a.h) * a.s.len / 2, inside = (j, e) => Math.abs(nx - j.x) < j.hw + e && Math.abs(nz - j.z) < j.hz + e;
  if (DRV.in) { if (!inside(DRV.in, 5)) { if (!DRV.jumped) { DRV.clean++; if (DRV.log) DRV.log.ok++; addCoins(2); toast(DRV.clean > 1 ? `SAFE DRIVING X${DRV.clean}  +2` : 'SAFE DRIVING  +2'); } DRV.in = null; } }
  else if (a.v > 1) for (const j of TOWN.J) if (j.lit && inside(j, 2.4)) { DRV.in = j; const [s, left] = SIGNAL.state(j, Math.abs(Math.cos(a.h)) > .7 ? 'z' : 'x'), late = SIGNAL.HALF + 1.5 - left; DRV.jumped = s === 'r' && late > .5 ? 1 : 0; // half a second of grace after amber
      if (DRV.jumped) { const fine = Math.min(10, S.coins); DRV.clean = 0; if (DRV.log) DRV.log.reds++; if (fine) addCoins(-fine); toast(fine ? `RED LIGHT!  FINE ${fine}` : 'RED LIGHT!'); tone(740, .16, 'square', .07); tone(560, .3, 'square', .07, 1, AU.ctx && AU.ctx.currentTime + .18); } break; }
  // traffic keeps left
  let wrong = false; if (a.v > 3 && !DRV.in) for (const r of TOWN.all) if (r.main) { const z = r.ax === 'z', off = z ? P.x - r.c : P.z - r.c, t = z ? P.z : P.x, c = z ? Math.cos(a.h) : Math.sin(a.h); if (Math.abs(off) < r.w / 2 && t > r.a && t < r.b && Math.abs(c) > .92) { wrong = off * (z ? -Math.sign(c) : Math.sign(c)) < -.9; break; } }
  DRV.wrong = wrong ? DRV.wrong + dt : 0; if (DRV.wrong > 2.2 && G.t - DRV.told > 7) { DRV.told = G.t; if (DRV.log) DRV.log.wrong++; toast('KEEP LEFT'); tone(480, .15, 'square', .05); }
  if ((DRV.dash += dt) > .08) { DRV.dash = 0; const n = ahead(a), box = $('sig'); $('kmh').textContent = Math.round(Math.abs(a.v) * 3.6); $('gear').textContent = a.v < -.1 || DRV.rev ? 'R' : 'D'; box.classList.toggle('off', !n); if (n) { const [s, left] = SIGNAL.state(n.j, n.ax); box.dataset.s = s; $('sigT').textContent = s === 'r' ? 'STOP ' + Math.ceil(left) : s === 'a' ? 'SLOW' : 'GO ' + Math.ceil(left); $('sigM').textContent = Math.max(0, Math.round(n.m)) + ' m'; } }
}
function drawWheel() { $('wheelIn').style.transform = `rotate(${DRV.st * 125}deg)`; $('gas').classList.toggle('on', DRV.gas > 0 || !!keys.w || !!keys.ArrowUp); $('brake').classList.toggle('on', DRV.was); }
// a quiet engine note that follows the speed
const ENGINE = { o: null, g: null, set(on, v, gas, s) { if (!AU.on) return; const c = AU.ctx; if (!this.o) { if (!on) return; this.o = c.createOscillator(); this.o.type = 'sawtooth'; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260; this.g = c.createGain(); this.g.gain.value = 0; this.o.connect(f); f.connect(this.g); this.g.connect(AU.master); this.o.start(); }
  this.g.gain.setTargetAtTime(on && S.sound && !G.paused ? .035 + (gas || 0) * .035 : 0, c.currentTime, .12); if (on) this.o.frequency.setTargetAtTime((s.big ? 38 : s.ride ? 62 : 50) + (v * 2.6 % 1 * .55 + v) * 70, c.currentTime, .1); } };
(function pedals() {
  const w = $('wheel'), ang = e => { const r = w.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); }; let id = null, last = 0;
  w.addEventListener('pointerdown', e => { id = e.pointerId; last = ang(e); DRV.wheel = DRV.st; DRV.held = true; try { w.setPointerCapture(id); } catch (_) {} });
  w.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const a = ang(e), d = Math.atan2(Math.sin(a - last), Math.cos(a - last)); last = a; DRV.wheel = clamp(DRV.wheel + d / 1.75, -1, 1); });
  const up = e => { if (e.pointerId === id) { id = null; DRV.held = false; } }; w.addEventListener('pointerup', up); w.addEventListener('pointercancel', up); w.addEventListener('lostpointercapture', up);
  for (const k of ['gas', 'brake']) { const b = $(k), off = () => { DRV[k] = 0; }; b.addEventListener('pointerdown', e => { DRV[k] = 1; try { b.setPointerCapture(e.pointerId); } catch (_) {} }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, off); b.addEventListener('contextmenu', e => e.preventDefault()); }
  addEventListener('blur', () => { DRV.gas = DRV.brake = 0; DRV.held = false; });
})();

// ---------- main update ----------
function update(dt) {
  G.t += dt; if (!G.loaded) return;
  if (!G.paused) {
    const locked = G.act && G.act.lockMove;
    if (G.veh) updateVehicle(dt); else if (!(G.act && G.act.hideHero)) updatePlayer(dt, locked);
    updateNPCs(dt); LIFE.update(dt); STADIUM.update(dt); KITES.update(dt);
    physStep(dt, P.x, P.y, P.z);
    if (G.act && G.act.update) G.act.update(dt, actAPI);
    // markers
    for (const id in ACTIVITIES) { const a = ACTIVITIES[id]; const k = a.marker; if (!k.g.visible) continue; const far = Math.hypot(a.site.x - P.x, a.site.z - P.z), by = k.beam.visible = far < (LOW ? 90 : 260); k.ring.visible = k.lab.visible = by && (!LOW || far < 36); if (!by) continue; k.ring.scale.setScalar(1 + Math.sin(G.t * 3) * .05); k.beam.material.opacity = (LOW ? .13 : .045) + Math.sin(G.t * 2) * (LOW ? .03 : .01); k.lab.position.y = 4.2 + Math.sin(G.t * 1.5) * .12; }
    let nm = G.act ? null : nearMarker(); const pr = $('prompt');
    if (G.veh) nm = DRV.enter > 0 || DRV.exit ? null : { id: '__off', name: 'Get off' }; else if (!nm) { const na = nearAuto(); if (na) nm = { id: '__ride', name: na.s.name, blurb: 'drive it', auto: na }; }
    if (nm) { pr.classList.remove('hidden'); $('promptT').textContent = nm.name + (nm.blurb ? ' - ' + nm.blurb : '');  G.prompt = nm; } else { pr.classList.add('hidden'); G.prompt = null; }
  }
  if (G.veh) drawWheel(); if (G.paused) ENGINE.set(0);
  CITYLIVE.update(P.x, P.z);
  updateCamera(G.paused ? 0 : dt);
  sun.position.set(P.x - 30, LOW ? 38 : 44, P.z + 26); sun.target.position.set(P.x, 0, P.z); sun.target.updateMatrixWorld();
  updateDust(P.x, P.z, G.t);
  dust.visible = !S.reduce && !LOW;
  if ((G.frame = (G.frame || 0) + 1) % 4 === 0) { drawMinimap(); updateNav(); }
}

// ---------- input ----------
addEventListener('keydown', e => {
  if (e.repeat && e.key !== 'q' && e.key !== 'e') return; const k = e.key; audioInit();
  if (BIG.open) { if (k === 'Escape' || k === 'm' || k === 'M') closeMap(); return; }
  if (G.modalOpen) { if (k === 'Escape' && $('modal').dataset.noclose !== '1') closeModal(); return; }
  keys[k.length === 1 ? k.toLowerCase() : k] = true;
  if (k === ' ') { e.preventDefault(); P.jumpBuf = .15; if (G.act && G.act.input) G.act.input('action', actAPI); }
  else if ((k === 'e' || k === 'E' || k === 'Enter') && G.prompt) usePrompt();
  else if (k === 'p' || k === 'P' || k === 'Escape') { if (!G.paused) pauseMenu(); }
  else if (k === 'm' || k === 'M') openMap();
  else if (k === 'n' || k === 'N') { S.sound = !S.sound; store.set('sound', S.sound); if (AU.master) AU.master.gain.value = S.sound ? .5 : 0; }
  else if (k.startsWith('Arrow') || k === 'Shift') e.preventDefault();
});
addEventListener('keyup', e => { const k = e.key; keys[k.length === 1 ? k.toLowerCase() : k] = false; if (k === 'Shift') keys.Shift = false; });
const drags = new Map(); // one entry per finger/mouse that is rotating the camera
function lookStart(e) { drags.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { e.target.setPointerCapture && e.target.setPointerCapture(e.pointerId); } catch (_) {} }
addEventListener('pointerdown', e => {
  audioInit(); if (e.target.closest('.btn,.card,.sw,#prompt,#minimap,.ctl')) return; if (G.modalOpen) return;
  // left 45% of the screen = move stick (touch only); a second finger anywhere else, or any finger on the right, rotates the camera
  const left = e.clientX < innerWidth * .45 && e.pointerType === 'touch' && !STICK.active && !G.veh && !(G.act && G.act.lockMove);
  if (left) { STICK.active = true; STICK.id = e.pointerId; STICK.ox = e.clientX; STICK.oy = e.clientY; $('stick').style.cssText = `left:${e.clientX - 55}px;top:${e.clientY - 55}px`; $('stick').classList.remove('hidden'); }
  else { lookStart(e); if (G.act && G.act.input) G.act.input('tap', actAPI); }
});
addEventListener('pointermove', e => {
  if (STICK.active && e.pointerId === STICK.id) { let dx = e.clientX - STICK.ox, dy = e.clientY - STICK.oy; const m = Math.hypot(dx, dy), r = 55; if (m > r) { dx *= r / m; dy *= r / m; } STICK.x = dx / r; STICK.y = dy / r; $('knob').style.transform = `translate(${dx}px,${dy}px)`; return; }
  const d = drags.get(e.pointerId); if (!d) return; if (e.pointerType === 'mouse' && !e.buttons) { drags.delete(e.pointerId); return; }
  const k = e.pointerType === 'touch' ? 1.25 : 1; // touch needs a bit more turn per pixel
  CAM.yaw -= (e.clientX - d.x) * .0055 * k; CAM.pitch = clamp(CAM.pitch + (e.clientY - d.y) * .004 * k, .02, 1.1); d.x = e.clientX; d.y = e.clientY;
});
const endPtr = e => { if (STICK.active && e.pointerId === STICK.id) { STICK.active = false; STICK.x = STICK.y = 0; $('stick').classList.add('hidden'); $('knob').style.transform = ''; } drags.delete(e.pointerId); };
addEventListener('pointerup', endPtr); addEventListener('pointercancel', endPtr); addEventListener('blur', () => { drags.clear(); if (STICK.active) endPtr({ pointerId: STICK.id }); });
// stop the browser from stealing touch drags (pull-to-refresh, back swipe, page zoom) while playing
addEventListener('touchmove', e => { if (!G.modalOpen) e.preventDefault(); }, { passive: false });
addEventListener('wheel', e => { if (G.modalOpen || e.target.closest('.card,.sw')) return; e.preventDefault();
  const k = e.deltaMode === 1 ? 16 : 1; CAM.yaw -= e.deltaX * k * .0045; CAM.pitch = clamp(CAM.pitch + e.deltaY * k * .003, .02, 1.1); }, { passive: false });
document.addEventListener('visibilitychange', () => { if (document.hidden && !G.paused && !G.modalOpen) pauseMenu(); });
function qeLoop(dt) { if (keys.q) CAM.yaw += 1.8 * dt; if (keys.e && !G.prompt) CAM.yaw -= 1.8 * dt; }
$('pause').onclick = () => { if (!G.paused) pauseMenu(); };
$('actBtn').onclick = () => { if (G.prompt) startActivity(G.prompt.id); };
function usePrompt() { const p = G.prompt; if (!p) return; if (p.id === '__ride') mount(p.auto); else if (p.id === '__off') { if (Math.abs(G.veh.v) < 1) dismount(); else DRV.exit = true; } else startActivity(p.id); }
$('prompt').onclick = usePrompt;
$('jumpBtn').onclick = () => { P.jumpBuf = .15; if (G.act && G.act.input) G.act.input('action', actAPI); };

// ---------- loop ----------
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
let last = performance.now();
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); GFX.watch((now - last) / 1000); last = now; qeLoop(dt); update(dt); POST.render(); }
function begin() {
  G.loaded = true; G.mode = 'free'; $('loading').classList.add('hidden'); $('coinN').textContent = S.coins; $('hud').classList.remove('hidden');
  CAM.yaw = START.yaw; GFX.restore(); CAM.x = P.x + Math.sin(CAM.yaw) * 5; CAM.z = P.z + Math.cos(CAM.yaw) * 5; CAM.y = 3; CITYLIVE.settle(P.x, P.z); if (PICK.open) { G.paused = true; return; } if (!S.warned) safety();
}
$('hud').classList.add('hidden');
G.begin = begin;
