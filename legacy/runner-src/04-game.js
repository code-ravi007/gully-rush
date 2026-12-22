/* Game logic, camera, input, audio, UI. */
const $ = id => document.getElementById(id);
const G = { state: 'menu', t: 0, speed: 0, dist: 0, coins: 0, bonus: 0, nextRowZ: -45, safe: 1, nextSafe: 1, rows: 0, camK: 0, shake: 0, fovKick: 0, deadT: 0, sessionStart: Date.now(), over: false };
const P = { lane: 1, x: 0, y: 0, vy: 0, vx: 0, z: 0, windup: 0, slideT: 0, rollT: 0, rollOnLand: false, turnTo: 0, dead: false, buf: null, bufT: 0 };
const JUMP_V = 10.6, GRAV = 27;

// ---------- audio ----------
const AU = { ctx: null, master: null, step: 0, next: 0, on: false };
function audioInit() {
  if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
  try { AU.ctx = new (window.AudioContext || window.webkitAudioContext)(); AU.master = AU.ctx.createGain(); AU.master.gain.value = S.sound ? .5 : 0; AU.master.connect(AU.ctx.destination); AU.on = true; } catch (e) {}
}
function tone(f, d, type, vol, slide, when) {
  if (!AU.on || !S.sound) return; const c = AU.ctx, t0 = when || c.currentTime, o = c.createOscillator(), g = c.createGain();
  o.type = type || 'square'; o.frequency.setValueAtTime(f, t0); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t0 + d);
  g.gain.setValueAtTime(vol || .08, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + d); o.connect(g); g.connect(AU.master); o.start(t0); o.stop(t0 + d + .02);
}
function noise(d, vol, f0, f1) {
  if (!AU.on || !S.sound) return; const c = AU.ctx, n = c.sampleRate * d, b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(f0, c.currentTime); f.frequency.exponentialRampToValueAtTime(f1, c.currentTime + d);
  const g = c.createGain(); g.gain.value = vol; s.connect(f); f.connect(g); g.connect(AU.master); s.start();
}
const SFX = {
  coin() { tone(988, .07, 'square', .06); tone(1319, .12, 'square', .06, 1, AU.ctx && AU.ctx.currentTime + .06); },
  jump() { tone(280, .18, 'triangle', .12, 2.2); noise(.14, .12, 600, 2400); },
  land() { tone(110, .1, 'sine', .22, .5); },
  slide() { noise(.3, .16, 2500, 500); },
  near() { tone(660, .08, 'square', .06, 2); noise(.25, .18, 400, 3000); },
  hit() { noise(.5, .45, 900, 80); tone(160, .4, 'sawtooth', .16, .3); },
  ui() { tone(520, .06, 'square', .05); }
};
const MEL = [0, 4, 7, 9, 7, 4, 7, 12, 9, 7, 4, 2, 4, 7, 4, 0], BASS = [0, 0, 7, 7, 5, 5, 7, 7];
function musicTick() {
  if (!AU.on || !S.sound || G.state === 'paused') return; const c = AU.ctx; const bpm = 128 + Math.min(30, G.speed - 14) * 1.5, st = 60 / bpm / 2;
  if (AU.next < c.currentTime) AU.next = c.currentTime + .05;
  while (AU.next < c.currentTime + .25) {
    const i = AU.step++, f = 261.63 * Math.pow(2, MEL[i % 16] / 12), play = G.state === 'play' || G.state === 'menu';
    if (play) { tone(f * 2, st * .9, 'triangle', .045, 1, AU.next); if (i % 2 === 0) tone(65.4 * Math.pow(2, BASS[(i >> 1) % 8] / 12), st * 1.8, 'sine', .15, 1, AU.next); if (i % 4 === 2 && G.state === 'play') tone(900, .03, 'square', .02, 1, AU.next); }
    AU.next += st;
  }
}
setInterval(musicTick, 90);

// ---------- HUD ----------
let lastScore = -1;
function hud() {
  const sc = Math.floor(G.dist) + G.coins * 5 + G.bonus;
  if (sc !== lastScore) { lastScore = sc; $('scoreN').textContent = sc; $('scoreM').textContent = Math.floor(G.dist) + ' m'; }
  $('coinN').textContent = G.coins + S.coins;
}
let toastT = 0;
function toast(msg) { const e = $('toast'); e.textContent = msg; e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); }
function popCoin() { const e = $('coinpill'); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }

// ---------- game flow ----------
function resetRun() {
  for (const o of obs) freeOb(o); obs.length = 0; for (const c of coins) c.alive = false;
  Object.assign(G, { t: 0, speed: 15, dist: 0, coins: 0, bonus: 0, nextRowZ: -48, safe: 1, nextSafe: 1, rows: 0, deadT: 0, over: false, shake: 0 });
  Object.assign(P, { lane: 1, x: 0, y: 0, vy: 0, vx: 0, z: 0, windup: 0, slideT: 0, rollT: 0, rollOnLand: false, dead: false, buf: null, turnTo: 0 });
  _seed = 12345 + ((Math.random() * 1e6) | 0); lastScore = -1;
}
function startRun() {
  audioInit(); resetRun(); G.state = 'play'; G.speed = 15; $('menu').classList.add('hidden'); $('over').classList.add('hidden'); $('hud').classList.remove('hidden'); hud(); SFX.ui();
}
function toMenu() { resetRun(); G.state = 'menu'; $('over').classList.add('hidden'); $('hud').classList.add('hidden'); $('menu').classList.remove('hidden'); $('best').textContent = S.best ? 'Best score: ' + S.best : ''; }
function die(why) {
  if (P.dead) return; P.dead = true; G.state = 'dead'; G.deadT = 0; SFX.hit(); G.shake = S.reduce ? 0 : 1; if (!S.reduce) G.fovKick = 1;
  emit(14, P.x, P.y + 1, P.z, { speed: 5, up: 5, life: .8, size: .18, col: [0xffe45e, 0xff6fa5, 0x5fd6ff] });
  S.coins += G.coins; store.set('coins', S.coins);
  const sc = Math.floor(G.dist) + G.coins * 5 + G.bonus; if (sc > S.best) { S.best = sc; store.set('best', S.best); }
  G.final = sc;
}
function showOver() {
  G.over = true; $('hud').classList.add('hidden'); $('over').classList.remove('hidden');
  $('oScore').textContent = G.final; $('oDist').textContent = Math.floor(G.dist) + ' m'; $('oCoins').textContent = G.coins; $('oBest').textContent = S.best;
  const n = $('oNote'); if (Date.now() - G.sessionStart > 20 * 60000) { n.textContent = 'You have been playing for over 20 minutes. Time for a stretch, some water and a look at something far away!'; n.classList.remove('hidden'); } else n.classList.add('hidden');
}
function pause(on) {
  if (on && G.state === 'play') { G.state = 'paused'; modal('<h2>Paused</h2><div class="row" style="justify-content:center"><button class="btn big" id="mResume">RESUME</button></div><div class="row" style="justify-content:center"><button class="btn alt sm" id="mSet">Settings</button><button class="btn alt sm" id="mQuit">Quit to menu</button></div>', { noClose: 1 });
    $('mResume').onclick = () => pause(false); $('mSet').onclick = () => settings(true); $('mQuit').onclick = () => { closeModal(); toMenu(); }; }
  else if (!on && G.state === 'paused') { closeModal(); G.state = 'play'; }
}

// ---------- obstacle rows ----------
function spawnRow() {
  const z = G.nextRowZ, sp = Math.max(G.speed, 15), easy = G.t < 6 || G.rows < 2;
  const safe = G.safe, nxt = clamp(safe + (rnd() < .45 ? 0 : rnd() < .5 ? -1 : 1), 0, 2); G.nextSafe = nxt;
  const types = [null, null, null];
  const diff = clamp(G.t / 70, 0, 1);
  for (let l = 0; l < 3; l++) {
    if (l === safe) { const r = rnd(); types[l] = r < .12 + diff * .26 ? (rnd() < .5 ? 'low' : 'high') : null; continue; }
    const r = rnd();
    if (easy) types[l] = r < .5 ? 'low' : r < .75 ? 'high' : null;
    else types[l] = r < .46 ? 'train' : r < .66 ? 'low' : r < .82 ? 'high' : null;
  }
  // do not allow three identical empty edges: keep rows readable
  const long = !easy && rnd() < .2 + diff * .15 && types.includes('train');
  let depth = 1;
  for (let l = 0; l < 3; l++) {
    const t = types[l]; if (!t) continue;
    if (t === 'train') { spawnOb('train', l, z, (G.rows + l) | 0); depth = Math.max(depth, TRAIN_L); if (long) { spawnOb('train', l, z - TRAIN_L - .3, (G.rows + l + 2) | 0); depth = TRAIN_L * 2 + .3; } }
    else spawnOb(t, l, z - (t === 'low' ? 0 : 0), 0);
  }
  // coin trail
  const clear = Math.max(15, sp * .95) + rnd() * 4;
  const st = types[safe];
  if (st === 'low') { for (let i = 0; i < 5; i++) { const u = i / 4; addCoin(laneX(safe), .8 + Math.sin(u * Math.PI) * 1.6, z + 3.2 - u * 6.4); } }
  else if (st === 'high') { for (let i = 0; i < 4; i++) addCoin(laneX(safe), .7, z + 2 - i * 1.4); }
  const n = Math.floor(clear / 1.8) - 2, z0 = z - depth - 1;
  if (rnd() < .85) for (let i = 0; i < n; i++) { const u = i / Math.max(1, n - 1); addCoin(lerp(laneX(safe), laneX(nxt), sstep(.55, .95, u)), .8, z0 - i * 1.8 + 0); }
  // bonus coins on a danger lane sometimes
  if (rnd() < .3 && !easy) { const l = [0, 1, 2].find(x => x !== safe && !types[x]); if (l !== undefined) for (let i = 0; i < 4; i++) addCoin(laneX(l), .8, z - 3 - i * 1.6); }
  G.safe = nxt; G.rows++; G.nextRowZ = z - depth - clear;
}

// ---------- actions ----------
function act(a) {
  if (G.state === 'dead' && G.deadT > .25 && (a === 'jump' || a === 'retry')) { startRun(); return; }
  if (G.state !== 'play' || P.dead) return;
  const ground = P.y <= .001 && P.windup <= 0;
  if (a === 'left' || a === 'right') {
    const nl = clamp(P.lane + (a === 'left' ? -1 : 1), 0, 2); if (nl === P.lane) { P.vx = 0; return; }
    // near miss: dodged a train late
    for (const o of obs) if (o.type === 'train' && o.lane === P.lane) { const d = P.z - o.z0; if (d > 0 && d < 5.5 && !o.nm) { o.nm = true; nearMiss('CLOSE CALL!'); break; } }
    P.lane = nl;
  } else if (a === 'jump') {
    if (ground) { P.windup = .09; P.slideT = 0; P.rollT = 0; } else P.buf = 'jump', P.bufT = .15;
  } else if (a === 'down') {
    if (!ground) { P.vy = Math.min(P.vy, -26); P.rollOnLand = true; } else { P.slideT = .65; P.rollT = 0; SFX.slide(); emit(5, P.x, .1, P.z + .3, { speed: 2, up: 1.5, life: .4, size: .14, col: 0xffe3cf }); }
  }
}
function nearMiss(msg) { G.bonus += 25; toast(msg + ' +25'); SFX.near(); if (!S.reduce) G.fovKick = Math.max(G.fovKick, .6); }

// ---------- update ----------
function playerStep(dt) {
  if (P.windup > 0) { P.windup -= dt; if (P.windup <= 0) { P.vy = JUMP_V; P.y = .001; kick(.3); SFX.jump(); emit(6, P.x, .1, P.z, { speed: 2.5, up: 1.2, life: .35, size: .16, col: 0xffe3cf }); } }
  if (P.y > 0 || P.vy > 0) {
    P.vy -= GRAV * dt; P.y += P.vy * dt;
    if (P.y <= 0) { // land
      const hard = clamp(-P.vy / 22, 0, 1.2); P.y = 0; P.vy = 0; kick(-.34 * hard - .06); SFX.land(); emit(8, P.x, .1, P.z, { speed: 3.2, up: 1.5, life: .45, size: .18, col: 0xffe3cf });
      if (P.rollOnLand) { P.rollOnLand = false; P.rollT = .5; SFX.slide(); }
      if (P.buf === 'jump' && P.bufT > 0) { P.buf = null; P.windup = .04; }
    }
  }
  if (P.bufT > 0) P.bufT -= dt;
  if (P.slideT > 0) { P.slideT -= dt; if (P.y > 0) P.slideT = 0; }
  if (P.rollT > 0) P.rollT -= dt;
  const tx = laneX(P.lane), w = 19; P.vx += ((tx - P.x) * w * w - 2 * w * P.vx) * dt; P.x += P.vx * dt;
  P.turnTo = damp(P.turnTo, clamp(P.vx * -.02, -.45, .45), 10, dt);
}
function hitbox() { return P.slideT > 0 || P.rollT > 0 ? .7 : 1.45; }
function collide() {
  const top = P.y + hitbox(); let near = null;
  for (const o of obs) {
    if (!o.active) continue;
    const zo = P.z + .3 > o.z1 && P.z - .3 < o.z0, dx = Math.abs(P.x - laneX(o.lane));
    if (zo && dx < o.hw + .12) {
      if (o.type === 'train') return die('train');
      if (o.type === 'low') { o.minClear = Math.min(o.minClear, P.y - .9); if (P.y < .88) return die('low'); }
      if (o.type === 'high') { if (P.y < 1.75 && top > 1.15) return die('high'); }
    }
    if (o.type === 'low' && !o.nm && P.z < o.z1 - .3 && o.minClear < .3 && o.minClear > -1 && o.minClear < 9) { o.nm = true; nearMiss('CLOSE SHAVE!'); }
  }
}
function update(dt) {
  G.t += dt; A.t = A.t;
  if (G.state === 'play') {
    const target = Math.min(31, 15 + G.t * .24); G.speed = damp(G.speed, target, 2, dt);
    P.z -= G.speed * dt; G.dist += G.speed * dt; playerStep(dt); collide();
    while (G.nextRowZ > P.z - 150) spawnRow();
    for (let i = obs.length - 1; i >= 0; i--) if (obs[i].z1 > P.z + 16) { freeOb(obs[i]); obs.splice(i, 1); }
    if (Math.random() < dt * 14 && P.y <= 0 && !S.reduce) emit(1, P.x, .1, P.z + .4, { speed: .6, up: .8, life: .35, size: .1, g: 2, col: 0xffe3cf });
  } else if (G.state === 'dead') {
    G.deadT += dt; P.z -= Math.max(0, 6 - G.deadT * 14) * dt; P.vy -= GRAV * dt; P.y = Math.max(0, P.y + P.vy * dt); if (P.y === 0) P.vy = 0;
    P.vx = 0; if (G.deadT > .9 && !G.over) showOver();
  }
  // camera
  const kT = (G.state === 'menu') ? 0 : 1; G.camK = damp(G.camK, kT, 3.2, dt);
  G.shake = Math.max(0, G.shake - dt * 2.5); G.fovKick = Math.max(0, G.fovKick - dt * 2.2);
  const px = P.x, ph = P.y;
  const asp = camera.aspect, fovV = clamp(2 * Math.atan(.74 / asp) * 180 / Math.PI, 56, 86);
  const sk = G.shake * .35;
  const cx = lerp(px * .5 + 1.2, px * .6, G.camK), cy = lerp(1.6, 3.2 + ph * .3, G.camK), cz = lerp(P.z - 3.4, P.z + 5.4 + (fovV > 70 ? 1.8 : 0), G.camK);
  if (!G.cam) G.cam = { x: cx, y: cy, lx: 0, ly: 1.2, roll: 0 };
  const C = G.cam; C.x = damp(C.x, cx, 6.5, dt); C.y = damp(C.y, cy, 5, dt);
  C.lx = damp(C.lx, lerp(0, px * .4, G.camK), 7, dt); C.ly = damp(C.ly, lerp(1.2, 1.3 + ph * .3, G.camK), 5, dt);
  camera.position.set(C.x + (Math.random() - .5) * sk, C.y + (Math.random() - .5) * sk, cz);
  camera.lookAt(C.lx, C.ly, lerp(P.z, P.z - 9, G.camK));
  C.roll = damp(C.roll, S.reduce ? 0 : clamp(P.vx * .0035, -.07, .07), 6, dt); camera.rotateZ(C.roll);
  const speedFov = S.reduce ? 0 : clamp((G.speed - 15) / 16, 0, 1) * 5 + G.fovKick * 5;
  camera.fov = fovV + speedFov; camera.updateProjectionMatrix();
  sun.position.set(P.x - 9, 19, P.z - 6 + 14); sun.target.position.set(P.x, 0, P.z - 6); sun.target.updateMatrixWorld();
  // character
  gj.root.position.set(P.x, P.y, P.z);
  let mode = 'idle';
  if (G.state === 'play') mode = P.rollT > 0 ? 'roll' : P.slideT > 0 ? 'slide' : P.y > .02 ? 'air' : P.windup > 0 ? 'windup' : 'run';
  else if (G.state === 'dead') mode = 'dead'; else if (G.state === 'paused') mode = 'run';
  animateGajju(G.state === 'paused' ? 0 : dt, mode, P, G.speed);
  if (G.state === 'menu') gj.root.rotation.y = Math.PI * .86 + Math.sin(G.t * .7) * .12;
  updateWorld(P.z, G.t);
  updateCoins(G.t, P.z, G.state === 'play' ? (c => {
    if (Math.abs(c.x - P.x) < 1.0 && Math.abs(c.z - P.z) < 1.0 && c.y > P.y - .5 && c.y < P.y + hitbox() + .4) {
      c.alive = false; G.coins++; SFX.coin(); popCoin(); emit(6, c.x, c.y, c.z, { speed: 2.5, up: 3, life: .45, size: .1, g: 5, col: [0xffe45e, 0xffffff, 0xff9d00] });
    }
  }) : null);
  updateParticles(dt);
  if (G.state === 'play') hud();
}

// ---------- modals ----------
function modal(html, o) { $('modalCard').innerHTML = html; $('modal').classList.remove('hidden'); $('modal').dataset.noclose = o && o.noClose ? '1' : ''; }
function closeModal() { $('modal').classList.add('hidden'); }
function toggleRow(id, label, sub, on) { return `<div class="tog"><div>${label}<small>${sub}</small></div><div class="sw ${on ? 'on' : ''}" id="${id}" role="switch" aria-checked="${on}"></div></div>`; }
function safety(after) {
  modal(`<h2>Before you play</h2><ul>
  <li><b>Photosensitivity:</b> the game has quick camera moves and bright sparkles. Turn on <b>Reduce effects</b> in Settings to remove flashes, camera shake and zoom effects. Stop playing if you feel unwell.</li>
  <li><b>Take breaks:</b> rest your eyes and stretch about every 20 minutes.</li>
  <li><b>Do not imitate stunts:</b> this is a cartoon. Jumping, sliding and rolling around real roads, tracks and trains is dangerous. Never play near or on railway lines.</li>
  <li><b>Sound:</b> the game makes sounds and music. Check your volume, or mute in Settings.</li>
  <li><b>Privacy:</b> your best score, coins and settings are saved only in this browser (local storage). Nothing is sent anywhere. No accounts, no ads, no tracking.</li></ul>
  <div class="row" style="justify-content:center"><button class="btn alt sm" id="mRe">Reduce effects: ${S.reduce ? 'ON' : 'OFF'}</button><button class="btn" id="mOk">I understand</button></div>`);
  $('mRe').onclick = () => { S.reduce = !S.reduce; store.set('reduce', S.reduce); $('mRe').textContent = 'Reduce effects: ' + (S.reduce ? 'ON' : 'OFF'); };
  $('mOk').onclick = () => { S.warned = true; store.set('warned', true); closeModal(); if (after) after(); };
}
function settings(fromPause) {
  modal(`<h2>Settings</h2>${toggleRow('sRe', 'Reduce effects', 'No flashes, camera shake, zoom or extra particles', S.reduce)}${toggleRow('sSnd', 'Sound and music', 'Generated in your browser', S.sound)}
  <div class="row" style="justify-content:center"><button class="btn alt sm" id="sSafe">Safety notes</button><button class="btn alt sm" id="sClr">Erase saved data</button></div>
  <div class="row" style="justify-content:center"><button class="btn" id="sBack">Back</button></div>`, fromPause ? { noClose: 1 } : null);
  $('sRe').onclick = e => { S.reduce = !S.reduce; store.set('reduce', S.reduce); e.currentTarget.classList.toggle('on', S.reduce); };
  $('sSnd').onclick = e => { S.sound = !S.sound; store.set('sound', S.sound); if (AU.master) AU.master.gain.value = S.sound ? .5 : 0; e.currentTarget.classList.toggle('on', S.sound); };
  $('sSafe').onclick = () => safety(() => settings(fromPause));
  $('sClr').onclick = () => { try { Object.keys(localStorage).filter(k => k.startsWith('ggr_')).forEach(k => localStorage.removeItem(k)); } catch (e) {} S.best = 0; S.coins = 0; $('sClr').textContent = 'Erased'; $('best').textContent = ''; };
  $('sBack').onclick = () => { if (fromPause) { closeModal(); pause(true) && 0; G.state = 'paused'; pause(false); } else closeModal(); };
}
function howto() { modal(`<h2>How to play</h2><ul><li><b>Left / Right</b> (A, D or swipe): change lane.</li><li><b>Up / Space</b> (swipe up): jump over crates.</li><li><b>Down</b> (swipe down): slide under beams. In the air it drops you into a roll.</li><li>Trains block a lane: go around them. Grab coins. Dodge late for <b>close call</b> bonuses. The street gets faster the longer you run.</li><li>Press <b>P</b> to pause, <b>M</b> to mute.</li></ul><div class="row" style="justify-content:center"><button class="btn" id="hBack">Got it</button></div>`); $('hBack').onclick = closeModal; }
function credits() {
  modal(`<h2>Credits</h2><p><b>Gully Rush</b> is an original game. Gudu, Sharmaji's mohalla, every character, street, train and building in it are fictional and made for this game. Any resemblance to real people, places, brands or other games is a coincidence. Not affiliated with any other game or company.</p>
  <p>All 3D art is generated by code at run time. Music and sound effects are synthesised in your browser. No fonts or images are loaded from outside.</p>
  <p><b>Library:</b> three.js r160, MIT licence.</p><pre>The MIT License

Copyright © 2010-2023 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.</pre>
  <div class="row" style="justify-content:center"><button class="btn" id="cBack">Back</button></div>`); $('cBack').onclick = closeModal;
}

// ---------- input ----------
addEventListener('keydown', e => {
  if (e.repeat) return; const k = e.key; audioInit();
  if (!$('modal').classList.contains('hidden')) { if (k === 'Escape' && $('modal').dataset.noclose !== '1') closeModal(); return; }
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') act('left'); else if (k === 'ArrowRight' || k === 'd' || k === 'D') act('right');
  else if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ') { e.preventDefault(); if (G.state === 'menu') startFlow(); else act('jump'); }
  else if (k === 'ArrowDown' || k === 's' || k === 'S') act('down');
  else if (k === 'Enter' || k === 'r' || k === 'R') { if (G.state === 'dead') act('retry'); else if (G.state === 'menu') startFlow(); }
  else if (k === 'p' || k === 'P' || k === 'Escape') pause(G.state === 'play');
  else if (k === 'm' || k === 'M') { S.sound = !S.sound; store.set('sound', S.sound); if (AU.master) AU.master.gain.value = S.sound ? .5 : 0; }
});
let tp = null;
addEventListener('pointerdown', e => { audioInit(); if (e.target.closest('.btn,.card,.sw')) return; tp = { x: e.clientX, y: e.clientY, d: false }; if (G.state === 'dead' && G.deadT > .25) act('retry'); });
addEventListener('pointermove', e => {
  if (!tp || tp.d) return; const dx = e.clientX - tp.x, dy = e.clientY - tp.y;
  if (Math.hypot(dx, dy) > 26) { tp.d = true; if (Math.abs(dx) > Math.abs(dy)) act(dx < 0 ? 'left' : 'right'); else act(dy < 0 ? 'jump' : 'down'); }
});
addEventListener('pointerup', () => { tp = null; }); addEventListener('pointercancel', () => { tp = null; });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });
function startFlow() { audioInit(); if (!S.warned) safety(startRun); else startRun(); }
$('play').onclick = startFlow; $('retry').onclick = () => startRun(); $('toMenu').onclick = toMenu; $('pause').onclick = () => pause(true);
$('bHow').onclick = howto; $('bSet').onclick = () => settings(false); $('bCred').onclick = credits;
$('modal').addEventListener('pointerdown', e => { if (e.target === $('modal') && $('modal').dataset.noclose !== '1') closeModal(); });

// ---------- loop ----------
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now; update(dt); renderer.render(scene, camera);
}
resetRun(); toMenu();
if (MANUAL) { window.__g = { tick(dt) { update(dt); }, render() { renderer.render(scene, camera); }, G, P, obs, coins, act, startRun, toMenu, S, THREE, camera, scene, gj, ticks(n, dt) { for (let i = 0; i < n; i++) update(dt || 1 / 60); } }; }
else requestAnimationFrame(frame);
