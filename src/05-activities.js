/* Activities. Each registers a marker in the world; walking in and pressing E (or tapping the prompt) enters it. */

// ===== Gully cricket: a swing-timing game on real rigid-body physics (cannon-es). Generic street cricket: tape-ball, plain clothes, no teams, brands or real players. =====
function cricket(cfg) { // cfg: where, how big, and (for the stadium) a two-innings match
  const C = CANNON, PITCH = { x: cfg.x, z: cfg.z }, MATCH = !!cfg.match, BALLS = MATCH ? 12 : 6, WKTS = MATCH ? 3 : 2, BAT_Z = PITCH.z + 8.4, BOWL_Z = PITCH.z - 9, STUMP_Z = PITCH.z + 9.55, BOWL_STUMP_Z = PITCH.z - 9.55;
  const RAD = .055, ROPE = cfg.rope;
  let st = null, bowler = null, fielders = [], ballM = null, bat = null, ballB = null, batB = null, stumps = [], ready = false;
  const prevBat = { p: new THREE.Vector3(), q: new THREE.Quaternion(), set: false }, _v = new THREE.Vector3(), _q2 = new THREE.Quaternion();
  const FIELD0 = cfg.field.map(q => [PITCH.x + q[0], PITCH.z + q[1]]), YOU = 'CP XI', OPP = 'West Colony Tigers'; let batter = null, bat2 = null; // the other side's batter, for the innings you bowl
  if (MANUAL) window[cfg.dbg] = { get st() { return st; }, get ball() { return ballB; }, get bat() { return batB; } };
  function build() {
    if (ready) return; ready = true;
    bowler = makeHuman('bhai'); scene.add(bowler.root);
    FIELD0.forEach((p, i) => { const f = makeHuman(['santu', 'bholu', 'kaka', 'bhai'][i % 4]); f.root.position.set(p[0], 0, p[1]); scene.add(f.root); fielders.push(f); });
    const bg = new THREE.Group(); M(G_BOX, T(0xcaa46a, { r: .6 }), 0, -.5, 0, bg).scale.set(.11, .62, .04); M(new THREE.CylinderGeometry(.018, .018, .3, 8), T(0x2a2a30), 0, -.1, 0, bg); bat = bg; hero.handR().add(bat); bat.position.set(0, hero.hold ? .08 : -.3, hero.hold ? 0 : -.03);
    if (MATCH) { batter = makeHuman('santu'); scene.add(batter.root); bat2 = bg.clone(); batter.handR().add(bat2); bat2.position.set(0, batter.hold ? .08 : -.3, batter.hold ? 0 : -.03); }
    if (cfg.slab) PHYS.addSlab(PITCH.x, PITCH.z, 1.7, 11.6, cfg.slab);
    ballM = sph(T(0xd9402a, { r: .55 }), RAD, RAD, RAD, 0, 0, 0, scene); ballM.castShadow = !LOW; ballM.visible = false;
    ballB = new C.Body({ mass: .16, shape: new C.Sphere(RAD), material: PHYS.mats.ball, linearDamping: .03, angularDamping: .1 }); ballB.allowSleep = false; PHYS.w.addBody(ballB); ballB.position.set(0, -50, 0); ballB.type = C.Body.STATIC; ballB.updateMassProperties();
    batB = new C.Body({ mass: 0, type: C.Body.KINEMATIC, material: PHYS.mats.bat, shape: new C.Box(new C.Vec3(.1, .42, .12)) }); batB.allowSleep = false; PHYS.w.addBody(batB); batB.position.set(0, -50, 0);
    // stumps are real bodies: three thin boxes at each end, knocked over by the ball
    for (const z of [STUMP_Z, BOWL_STUMP_Z]) for (const dx of [-.11, 0, .11]) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(.035, .72, .035), T(0xe9d9b0, { r: .6 })); mesh.castShadow = !LOW; scene.add(mesh);
      const b = new C.Body({ mass: .12, shape: new C.Box(new C.Vec3(.0175, .36, .0175)), material: PHYS.mats.crate, linearDamping: .2, angularDamping: .3, sleepSpeedLimit: .2, sleepTimeLimit: .2 });
      b.position.set(PITCH.x + dx, .05 + .36, z); PHYS.w.addBody(b); b.updateAABB(); b.sleep(); stumps.push({ mesh, body: b, home: new C.Vec3(PITCH.x + dx, .41, z), end: z === STUMP_Z ? 'bat' : 'bowl' });
      mesh.position.copy(b.position);
    }
    ballB.addEventListener('collide', e => {
      if (!st || !st.live) return; const o = e.body;
      if (o === batB && !st.hit) { st.hit = true; st.hitT = st.liveT; st.bounced = false; SFX.hit(); }
      else if (o.material === PHYS.mats.ground || o.material === PHYS.mats.pitch) { if (st.hit) st.bounced = true; else st.pre++; }
      else if (stumps.some(q => q.body === o)) st.stumpHit = true;
    });
  }
  function resetStumps() { for (const q of stumps) { q.body.velocity.setZero(); q.body.angularVelocity.setZero(); q.body.position.copy(q.home); q.body.quaternion.set(0, 0, 0, 1); q.body.sleep(); q.mesh.position.copy(q.home); q.mesh.quaternion.set(0, 0, 0, 1); } }
  function setBall(active) { if (active) { ballB.type = C.Body.DYNAMIC; ballB.mass = .16; ballB.updateMassProperties(); ballB.wakeUp(); ballM.visible = true; } else { ballB.type = C.Body.STATIC; ballB.mass = 0; ballB.updateMassProperties(); ballB.velocity.setZero(); ballB.angularVelocity.setZero(); ballB.position.set(0, -50, 0); ballM.visible = false; } }
  function releaseBall() { const mine = st.inn === 1, q = st.q;
    const g = 9.82, y0 = 1.95, x0 = PITCH.x + (Math.random() - .5) * .3, z0 = BOWL_Z + 1, vh = mine ? 11 + q * 4 : 9 + Math.random() * 4 + Math.min(3, (st.ball % 6) * .5);
    const bz = z0 + ((BAT_Z - .4) - z0) * (.58 + Math.random() * .1), bx = PITCH.x + (mine ? (Math.random() - .5) * (.75 - .6 * q) : .05 + (Math.random() - .5) * .5), d = Math.hypot(bx - x0, bz - z0), tb = d / vh, vy = (RAD - y0 + .5 * g * tb * tb) / tb;
    setBall(true); ballB.position.set(x0, y0, z0); ballB.velocity.set((bx - x0) / tb, vy, (bz - z0) / tb); ballB.angularVelocity.set(-18 + Math.random() * 36, (Math.random() - .5) * 12, 0); ballB.quaternion.set(0, 0, 0, 1);
    st.live = true; st.liveT = 0; st.hit = false; st.bounced = false; st.pre = 0; st.stumpHit = false; st.res = null; st.ball++; st.swing = -1; st.aiDone = false; SFX.bowl();
  }
  function syncBat(dt) {
    hero.root.updateMatrixWorld(true); bat.updateMatrixWorld(true);
    _v.set(0, -.56, 0); bat.localToWorld(_v); bat.getWorldQuaternion(_q2);
    if (prevBat.set && dt > 0) {
      const inv = 1 / dt; batB.velocity.set((_v.x - prevBat.p.x) * inv, (_v.y - prevBat.p.y) * inv, (_v.z - prevBat.p.z) * inv);
      const dq = _q2.clone().multiply(prevBat.q.clone().invert()); let ang = 2 * Math.acos(clamp(dq.w, -1, 1)); if (ang > Math.PI) ang -= 2 * Math.PI; const sn = Math.sqrt(Math.max(1e-8, 1 - dq.w * dq.w));
      batB.angularVelocity.set(dq.x / sn * ang * inv, dq.y / sn * ang * inv, dq.z / sn * ang * inv);
      batB.position.set(prevBat.p.x, prevBat.p.y, prevBat.p.z); batB.quaternion.set(prevBat.q.x, prevBat.q.y, prevBat.q.z, prevBat.q.w);
    } else { batB.position.set(_v.x, _v.y, _v.z); batB.quaternion.set(_q2.x, _q2.y, _q2.z, _q2.w); batB.velocity.setZero(); batB.angularVelocity.setZero(); }
    batB.aabbNeedsUpdate = true; prevBat.p.copy(_v); prevBat.q.copy(_q2); prevBat.set = true;
  }
  const ACT = {
    id: cfg.id, name: cfg.name, blurb: cfg.blurb, color: cfg.color, site: cfg.site, lockMove: true,
    enter(api) {
      build(); if (hero.J.chest.children[0]) hero.J.chest.children[0].visible = false; st = { inn: MATCH ? 1 : 2, q: .5, them: null, ball: 0, runs: 0, wk: 0, phase: 'wait', t: 1.6, sa: -1, swing: -1, live: false, liveT: 0, result: '', target: 14, over: false };
      if (MATCH) { startInnings(api); return; }
      P.x = PITCH.x - .3; P.z = BAT_Z; P.y = groundY(P.x, P.z); P.heading = 0; P.vx = P.vz = 0; hero.root.position.set(P.x, P.y, P.z);
      hero.handR().add(bat); bat.position.set(0, hero.hold ? .08 : -.3, hero.hold ? 0 : -.03); bat.visible = true; prevBat.set = false; resetStumps(); setBall(false);
      bowler.root.visible = true; fielders.forEach((f, i) => { f.root.visible = true; f.root.position.set(FIELD0[i][0], 0, FIELD0[i][1]); });
      bowler.root.position.set(PITCH.x, 0, BOWL_Z - 3.5); bowler.root.rotation.y = Math.PI;
      api.camera(() => ({ x: PITCH.x - 1.1, y: 1.85, z: BAT_Z + 3.7, lx: PITCH.x, ly: 1.1, lz: BAT_Z - 9, k: 6, fov: 54 }));
      refreshHud(); toast('OVER: 6 BALLS. TARGET 14');
    },
    update(dt, api) {
      const swingPose = () => { let ex = {}; if (st.sa >= 0) { st.sa += dt; const sm = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }; const e = st.sa < .2 ? sm(st.sa / .2) : 1 - sm((st.sa - .26) / .4); if (st.sa > .68) st.sa = -1; ex = { pyaw: e * 1.2, spy: e * .3, shLx: -e * .4, shRx: -e * .55, hdy: -e * .25, spx: e * .1 }; } return ex; };
      const ph = st.phase, mine = st.inn === 1, bw = mine ? hero : bowler; st.t -= dt;
      if (mine) { batter.animate(dt, 'stance', { y: 0, lean: 0 }, 0, swingPose()); }
      else { hero.root.rotation.y = 0; hero.animate(dt, 'stance', { y: 0, lean: 0 }, 0, swingPose()); if (!MATCH) syncBat(dt); }
      if (ph === 'break') { bw.animate(dt, 'idle', {}, 0); if (st.t <= 0) startInnings(api); return; }
      if (ph === 'aim') { bw.animate(dt, 'idle', {}, 0); st.mt = (st.mt || 0) + dt; st.m = .5 + .5 * Math.sin(st.mt * (3 + st.ball * .12)); meter(st.m); if (st.t <= 0) bowlNow(.25); }
      else if (ph === 'wait') { bw.animate(dt, 'idle', {}, 0); if (st.t <= 0) { st.phase = 'run'; st.t = 1.15; } }
      else if (ph === 'run') { const u = 1 - st.t / 1.15; bw.root.position.z = lerp(BOWL_Z - 3.5, BOWL_Z, u); bw.animate(dt, 'run', {}, 4.2); if (st.t <= 0) { st.phase = 'live'; releaseBall(); } }
      else bw.animate(dt, 'bowl', {}, 0);
      for (const f of fielders) if (!st.live || !st.hit) f.animate(dt, 'idle', {}, 0);
      if (MATCH && st.live && !st.aiDone) (mine ? aiBat : yourBat)();
      if (st.live) { st.liveT += dt; liveUpdate(dt, api); }
      for (const q of stumps) { if (q.body.sleepState !== 2 || q.body.position.distanceTo(q.home) > .01) { q.mesh.position.copy(q.body.position); q.mesh.quaternion.copy(q.body.quaternion); } }
      if (ballB.type === C.Body.DYNAMIC) { ballM.position.copy(ballB.position); ballM.quaternion.copy(ballB.quaternion); }
      if (ph === 'next' && st.t <= 0) { if (st.ball >= BALLS || st.wk >= WKTS || (MATCH && !mine && st.runs >= st.target)) { if (MATCH && mine) breakTime(api); else finish(api); } else { st.phase = mine ? 'aim' : 'wait'; st.t = mine ? 7 : 1.3; st.mt = Math.random() * 6; setBall(false); resetStumps(); bw.root.position.set(PITCH.x, 0, BOWL_Z - 3.5); fielders.forEach((f, i) => f.root.position.set(FIELD0[i][0], 0, FIELD0[i][1])); st.result = ''; refreshHud(); } }
    },
    input(a) { if (st && st.inn === 1) { if (st.phase === 'aim' && (a === 'action' || a === 'tap') && st.mt > 0) bowlNow(1 - Math.abs(st.m - .5) * 2); return; } if (!st || a !== 'action' && a !== 'tap' || st.sa >= 0 || st.phase === 'next') return; st.sa = 0; SFX.bowl(); if (st.live && st.swing < 0) st.swing = st.liveT; },
    exit() { if (!ready) return; meter(null); if (hero.J.chest.children[0]) hero.J.chest.children[0].visible = true; if (batter) batter.root.visible = false; if (MATCH) STADIUM.board(); bowler.root.visible = false; fielders.forEach(f => f.root.visible = false); setBall(false); bat.visible = false; batB.position.set(0, -50, 0); batB.velocity.setZero(); P.x = ACT.site.x; P.z = ACT.site.z + 2.5; P.y = groundY(P.x, P.z); }
  };
  // ---- the stadium match: you bowl two overs, then chase ----
  function startInnings(api) { const mine = st.inn === 1; setBall(false); resetStumps(); st.sa = -1; st.result = ''; st.live = false; st.phase = mine ? 'aim' : 'wait'; st.t = mine ? 9 : 2; st.mt = 0;
    fielders.forEach((f, i) => { f.root.visible = true; f.root.position.set(FIELD0[i][0], 0, FIELD0[i][1]); f.root.rotation.y = Math.atan2(FIELD0[i][0] - PITCH.x, FIELD0[i][1] - BAT_Z); });
    P.vx = P.vz = 0; P.y = 0; bat.visible = !mine; bowler.root.visible = !mine; batter.root.visible = mine; prevBat.set = false; hero.handR().add(bat); bat.position.set(0, hero.hold ? .08 : -.3, hero.hold ? 0 : -.03);
    if (mine) { batter.root.position.set(PITCH.x - .3, 0, BAT_Z); batter.root.rotation.y = 0; batB.position.set(0, -50, 0); P.x = PITCH.x; P.z = BOWL_Z - 3.5; P.heading = Math.PI; } else { P.x = PITCH.x - .3; P.z = BAT_Z; P.heading = 0; bowler.root.position.set(PITCH.x, 0, BOWL_Z - 3.5); bowler.root.rotation.y = Math.PI; }
    hero.root.position.set(P.x, 0, P.z); hero.root.rotation.y = P.heading;
    api.camera(() => { const b = ballB.position, far = st.live && st.hit && st.liveT - st.hitT > .25; if (mine) return far ? { x: PITCH.x + 1.5, y: 6, z: BOWL_Z - 9, lx: b.x, ly: b.y * .7 + .5, lz: b.z, k: 3.2, fov: 50 } : { x: PITCH.x + 1.5, y: 2.5, z: BOWL_Z - 7.5, lx: PITCH.x, ly: .9, lz: BAT_Z, k: 4, fov: 40 }; return far ? { x: PITCH.x - 1.4, y: 4.6, z: BAT_Z + 7.5, lx: b.x, ly: b.y * .7 + .5, lz: b.z, k: 3.2, fov: 52 } : { x: PITCH.x - 1.1, y: 1.85, z: BAT_Z + 3.7, lx: PITCH.x, ly: 1.5, lz: BAT_Z - 9, k: 6, fov: 54 }; });
    refreshHud(); toast(mine ? 'YOU BOWL FIRST: 2 OVERS' : 'YOUR TURN: SCORE ' + st.target + ' TO WIN'); }
  function bowlNow(q) { st.q = clamp(q, 0, 1); st.phase = 'run'; st.t = 1.15; meter(null); toast(st.q > .85 ? 'PERFECT LENGTH' : st.q > .55 ? 'GOOD BALL' : 'LOOSE BALL'); }
  function meter(m) { let e = document.getElementById('meter'); if (m === null) { if (e) e.style.display = 'none'; return; } if (!e) { e = document.createElement('div'); e.id = 'meter'; e.innerHTML = '<i></i><span>Tap or press Space in the green</span>'; document.getElementById('hud').appendChild(e); } e.style.display = 'block'; e.firstChild.style.left = (m * 100).toFixed(1) + '%'; }
  function strike(pw, up, a) { ballB.velocity.set(Math.sin(a) * pw, up, -Math.cos(a) * pw); ballB.angularVelocity.setZero(); st.hit = true; st.hitT = st.liveT; st.bounced = false; SFX.hit(); }
  // your shot in the match: the closer the swing is to the ball's arrival, the harder and cleaner the hit; early goes to the left, late to the right
  function yourBat() { const b = ballB.position; if (b.z < BAT_Z - .45) return; st.aiDone = true; if (st.swing < 0 || Math.abs(b.x - PITCH.x) > 1.3) return; const err = st.liveT - st.swing - .2, e = Math.abs(err), a = clamp(err * -6, -1.3, 1.3) + (Math.random() - .5) * .9;
    if (e < .045) { toast('PERFECT TIMING'); strike(24 + Math.random() * 5, 9 + Math.random() * 3, a); } else if (e < .11) { const loft = Math.random() < .3; strike(12 + Math.random() * 9, loft ? 5 + Math.random() * 4 : 1 + Math.random(), a); } else if (e < .19) strike(6 + Math.random() * 8, .6 + Math.random() * 3, a * 1.3); else if (st.swing > 0) toast(err > 0 ? 'TOO EARLY' : 'TOO LATE'); }
  function aiBat() { // decides when the ball reaches the batter; a better ball is missed more often and hit less far
    const b = ballB.position; if (st.sa < 0 && b.z > BAT_Z - 2.6 && !st.aiSw) { st.sa = 0; st.aiSw = true; } if (b.z < BAT_Z - .45) return; st.aiDone = true; st.aiSw = false; const q = st.q; if (Math.random() < .08 + .5 * q * q) return; // beaten: the ball runs on, perhaps into the stumps
    const loft = Math.random() < .42, pw = lerp(23, 11, q) * (.55 + Math.random() * .6), a = (Math.random() - .5) * 3.4; strike(pw, loft ? 5 + Math.random() * 7 : .8 + Math.random(), a); }
  function breakTime(api) { st.them = { runs: st.runs, wk: st.wk }; st.target = st.runs + 1; st.inn = 2; st.ball = 0; st.runs = 0; st.wk = 0; st.over = false; st.phase = 'break'; st.t = 2.2; setBall(false); toast(`${OPP}: ${st.them.runs}/${st.them.wk}`); refreshHud(); }
  function liveUpdate(dt, api) {
    const bp = ballB.position, v = ballB.velocity;
    // fielders chase after a hit
    if (st.hit) {
      const lead = clamp(v.length() * .12, 0, 2); const tx = bp.x + v.x * .25, tz = bp.z + v.z * .25;
      let nearest = null, nd = 1e9; if (MATCH) { for (const f of fielders) f.d2 = Math.hypot(tx - f.root.position.x, tz - f.root.position.z); } const cut = MATCH ? fielders.map(f => f.d2).sort((a, b) => a - b)[1] : 1e9; // on the big ground only the two nearest chase
      for (const f of fielders) { if (f.d2 > cut) { f.animate(dt, 'idle', {}, 0); continue; } const q = f.root.position, dx = tx - q.x, dz = tz - q.z, d = Math.hypot(dx, dz); if (d < nd) { nd = d; nearest = f; } if (d > .4) { const sp = MATCH ? 6.6 : 5.5; q.x += dx / d * sp * dt; q.z += dz / d * sp * dt; f.root.rotation.y = damp(f.root.rotation.y, Math.atan2(-dx, -dz), 10, dt); f.animate(dt, 'run', {}, sp); } else f.animate(dt, 'idle', {}, 0);
        const d3 = Math.hypot(bp.x - q.x, bp.z - q.z, (bp.y - 1.1) * .8);
        if (!st.res && d3 < .75 && !st.bounced && bp.y > .25 && bp.y < 2.3 && v.y < 4) return result('OUT', 'CAUGHT!');
        if (!st.res && st.bounced && d3 < .9 && bp.y < 1.0) return result('STOP');
      }
    }
    if (MATCH && st.hit && bp.y < .25) { const k = 1 - Math.min(.5, dt * .55); v.x *= k; v.z *= k; } // grass slows a ball along the ground
    // boundary rope
    const ex = (bp.x - PITCH.x) / ROPE.rx, ez = (bp.z - PITCH.z) / ROPE.rz;
    if (st.hit && !st.res && ex * ex + ez * ez > 1) return result(st.bounced ? 'FOUR' : 'SIX');
    if (!st.res && !st.hit && (st.stumpHit || stumps.some(q => q.end === 'bat' && (q.body.position.distanceTo(q.home) > .12)))) return result('OUT', 'BOWLED!');
    if (!st.res && st.hit && stumps.some(q => q.end === 'bat' && q.body.position.distanceTo(q.home) > .12)) return result('OUT', 'HIT WICKET!');
    const stopped = v.length() < .9 && bp.y < .2;
    if (!st.res && (stopped || st.liveT > (MATCH ? 9 : 7) || (!st.hit && bp.z > STUMP_Z + (MATCH ? 7 : 4)) || bp.y < -3)) return result(st.hit ? 'STOP' : 'DOT');
  }
  function result(kind, msg) {
    const bp = ballB.position; let runs = 0, text = '';
    const good = st.inn === 2; if (MATCH) { if (kind === 'SIX' || kind === 'FOUR' || kind === 'OUT') STADIUM.cheer(good === (kind !== 'OUT') ? 2.6 : 1.1); }
    if (kind === 'SIX') { runs = 6; text = 'SIX!'; SFX.six(); } else if (kind === 'FOUR') { runs = 4; text = 'FOUR!'; SFX.six(); }
    else if (kind === 'OUT') { st.wk++; text = msg; SFX.out(); }
    else if (kind === 'STOP') { const d = Math.hypot(bp.x - PITCH.x, bp.z - BAT_Z); runs = MATCH ? (d < 9 ? 0 : d < 26 ? 1 : d < 40 ? 2 : 3) : d < 3 ? 0 : d < 8 ? 1 : d < 14 ? 2 : 3; text = runs ? runs + (runs === 1 ? ' run' : ' runs') : 'Defended'; }
    else text = 'Dot ball';
    st.res = kind; st.runs += runs; st.result = text; st.live = false; st.phase = 'next'; st.t = 1.6; toast(text); refreshHud();
  }
  function refreshHud() { const el = document.getElementById('objective'), n = Math.min(BALLS, st.ball + (st.phase === 'wait' || st.phase === 'run' || st.phase === 'aim' ? 1 : 0)), last = st.result ? '<br><b>' + st.result + '</b>' : '';
    if (!MATCH) el.innerHTML = `<b>${cfg.name}</b><span class="big">${st.runs} / ${st.wk}</span>Target 14 · Ball ${n} of 6${last || '<br>Space or tap to swing'}`;
    else { const mine = st.inn === 1, team = mine ? OPP : YOU, ov = `${Math.floor(st.ball / 6)}.${st.ball % 6}`, left = BALLS - st.ball, need = Math.max(0, st.target - st.runs), sub = mine ? `Overs ${ov} of 2 · you are bowling` : `Overs ${ov} of 2 · need ${need} from ${left}`; el.innerHTML = `<b>${team}</b><span class="big">${st.runs} / ${st.wk}</span>${sub}${last || (mine ? '<br>Stop the marker in the green' : '<br>Space or tap to swing')}`; STADIUM.board({ a: team.toUpperCase(), big: `${st.runs} / ${st.wk}`, b: `OVERS ${ov}`, c: st.result ? st.result.toUpperCase() : mine ? 'FIRST INNINGS' : `NEED ${need} FROM ${left}` }); } el.classList.remove('hidden'); }
  function finish(api) {
    if (!MATCH) { const won = st.runs >= st.target, coins = st.runs * 6 + (won ? 40 : 0); api.finish({ title: won ? 'Target chased!' : 'Over finished', lines: [`Runs: ${st.runs} (target ${st.target})`, `Wickets lost: ${st.wk}`, won ? 'The mohalla cheers for Gudu' : 'Maa says: practice again'], coins, best: st.runs }); return; }
    const won = st.runs >= st.target, tie = st.runs === st.target - 1, coins = st.runs * 5 + (won ? 120 : tie ? 50 : 0); if (won) STADIUM.cheer(5); api.finish({ title: won ? 'You won the match!' : tie ? 'Match tied' : 'You lost the match', lines: [`${OPP}: ${st.them.runs} / ${st.them.wk}`, `${YOU}: ${st.runs} / ${st.wk}`, won ? 'The whole stadium is on its feet' : 'Tighter bowling keeps the target small'], coins, best: st.runs });
  }
  ACT.__dbg = () => ({ st, ballB, batB, bat });
  registerActivity(ACT);
}
cricket({ id: 'cricket', dbg: '__ck', name: 'Gully Cricket', blurb: 'Hit the over', color: '#ffb547', x: 42, z: -36, rope: { rx: 17, rz: 19 }, field: [[-12, 12], [13, -2], [-9, -14]], site: { x: 40, z: -14 } });
cricket({ id: 'cricket_cp', slab: .1, dbg: '__cp', name: 'Lawn Cricket', blurb: 'Hit the over', color: '#ffb547', x: LIFE.cp.cx + 19, z: LIFE.cp.cz, rope: { rx: 13, rz: 15 }, field: [[-9, 7], [9, -2], [-6, -11]], site: { x: LIFE.cp.cx + 30, z: LIFE.cp.cz - 13 } });
cricket({ id: 'stadium', slab: .08, dbg: '__cs', match: true, name: 'Stadium Match', blurb: 'Play 2 overs a side', color: '#2fb35c', x: STADIUM.x, z: STADIUM.z, rope: { rx: STADIUM.ROPE, rz: STADIUM.ROPE }, field: [[-24, -8], [25, -4], [-14, -36], [16, -34], [-34, 18], [33, 22], [.2, 14.5]].slice(LOW ? 2 : 0), site: { x: STADIUM.x - 7, z: STADIUM.z + 2 } });

// ===== Delivery job: pick a parcel at the ZipDabba hub, drop three orders before time runs out. Fictional company, original logo. =====
(function () {
  const DROPS = [
    { x: -9.6, z: -30, name: 'Flat 2, Sunrise Sweets lane' }, { x: 9.6, z: 44, name: 'Gate 5, Vidya Stationers' }, { x: -9.6, z: 62, name: 'Ground floor, Raju Tea Stall' },
    { x: 9.6, z: -52, name: 'Shop 7, City Mobile Point' }, { x: 27, z: 3.3 + 0, name: 'Flat 9, Lucky Cycle Mart' }, { x: -34, z: -3.2, name: 'House 14, Apna Bhojnalaya' }, { x: 9.6, z: 16, name: 'Flat 3, Gupta Medical Hall' }
  ];
  let st = null, parcel = null, cust = null; const tossed = [];
  function toss(fx, fz, tx, tz) {
    const C = CANNON, g = 9.82, t = .7, y0 = P.y + 1.2, y1 = 1.0; const mesh = new THREE.Mesh(new THREE.BoxGeometry(.42, .32, .34), T(0xc8a06a, { r: .9 })); mesh.castShadow = !LOW; scene.add(mesh);
    const b = new C.Body({ mass: 1.2, shape: new C.Box(new C.Vec3(.21, .16, .17)), material: PHYS.mats.crate, linearDamping: .2, angularDamping: .3 }); b.position.set(fx, y0, fz);
    b.velocity.set((tx - fx) / t, (y1 - y0 + .5 * g * t * t) / t, (tz - fz) / t); b.angularVelocity.set(Math.random() * 6, Math.random() * 6, 0); PHYS.w.addBody(b); tossed.push({ mesh, b, life: 3.2 });
  }
  function updateTossed(dt) { for (let i = tossed.length - 1; i >= 0; i--) { const o = tossed[i]; o.mesh.position.copy(o.b.position); o.mesh.quaternion.copy(o.b.quaternion); o.life -= dt; if (o.life <= 0) { scene.remove(o.mesh); PHYS.w.removeBody(o.b); tossed.splice(i, 1); } } }
  const ACT = {
    id: 'delivery', name: 'ZipDabba Delivery', blurb: 'Deliver 3 orders', color: '#ff5a2a', site: { x: 0, z: 0 }, carrying: true,
    targets() { return st && st.cur ? [st.cur] : []; },
    enter(api) {
      const cp = LIFE.inCP(), at = LIFE.cp && Math.atan2(P.z - LIFE.cp.cz, P.x - LIFE.cp.cx) + (Math.random() < .5 ? -1 : 1) * (1.3 + Math.random() * .9), door = LIFE.onRing(at, 60), cust0 = LIFE.onRing(at, 58.6); const pick = [cp ? { x: cust0.x, z: cust0.z, cx: door.x, cz: door.z, name: `Shop ${1 + Math.floor(Math.random() * 60)}, Connaught Place` } : DROPS[Math.floor(Math.random() * DROPS.length)]], far = TOWN.lots.filter(l => l.style === 'shop' && l.b); // first order close by, the next two across the city
      while (pick.length < 3) { const l = far[Math.floor(Math.random() * far.length)], b = l.b, q = pick[pick.length - 1], n = l.face, x = n === 'w' ? b.x0 - .9 : n === 'e' ? b.x1 + .9 : (b.x0 + b.x1) / 2, z = n === 'n' ? b.z0 - .9 : n === 's' ? b.z1 + .9 : (b.z0 + b.z1) / 2, d = Math.hypot(x - q.x, z - q.z); if (d < 130 || d > 330) continue; pick.push({ x, z, cx: x, cz: z, name: `Shop ${1 + Math.floor(Math.random() * 90)}, ${CITY.roadAt(x, z) || CITY.area(x, z)}<br>near ${CITY.landmark(x, z)}` }); }
      let total = 70, px = P.x, pz = P.z; for (const q of pick) { total += LIFE.route(px, pz, q.x, q.z).len / 4.2; px = q.x; pz = q.z; } total = Math.round(total);
      st = { drops: pick, i: 0, time: total, total, cur: pick[0], earned: 0, done: 0, tips: 0 };
      if (!parcel) { parcel = box(T(0xc8a06a, { r: .9 }), .42, .32, .34, 0, .18, -.28, null); box(T(0xe8461e, { r: .6 }), .44, .06, .1, 0, .0, 0, parcel); box(T(0xffffff, { r: .7 }), .14, .1, .01, .05, .06, -.17, parcel); }
      hero.J.chest.add(parcel); parcel.position.set(0, .0, -.27); parcel.visible = true;
      if (!cust) { cust = makeHuman('meena'); scene.add(cust.root); }
      placeCust(); toast('ORDER #1 PICKED UP. AN AUTO IS FASTER'); update_hud();
    },
    update(dt, api) {
      st.time -= dt; const d = st.cur; const dist = Math.hypot(P.x - d.x, P.z - (d.z)); cust.animate(dt, dist < 6 ? 'wave' : 'idle', {}, 0);
      cust.root.rotation.y = Math.atan2(P.x - cust.root.position.x, P.z - cust.root.position.z);
      if (st.time <= 0) return finish(api, true);
      if (dist < 2.2) { const speedBonus = Math.round(clamp(st.time / st.total, 0, 1) * 25); st.earned += 30 + speedBonus; st.done++; SFX.coin(); toss(P.x, P.z, cust.root.position.x, cust.root.position.z); toast('DELIVERED  +' + (30 + speedBonus)); st.i++; if (st.i >= 3) return finish(api, false); st.cur = st.drops[st.i]; placeCust(); }
      updateTossed(dt); update_hud();
      // marker beam at target
      beam.position.set(st.cur.x, 0, st.cur.z); beam.visible = true; beam.children[0].scale.setScalar(1 + Math.sin(G.t * 4) * .06);
    },
    exit() { if (parcel) parcel.visible = false; if (cust) cust.root.visible = false; beam.visible = false; }
  };
  const beam = new THREE.Group(); { const col = new THREE.Color('#ffe45e'); const r = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.5, 36), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.position.y = .08; beam.add(r);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 12, 20, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: LOW ? .2 : .09, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); b.position.y = 6; beam.add(b); beam.visible = false; scene.add(beam); }
  function placeCust() { cust.root.visible = true; const d = st.cur; if (d.cx !== undefined) cust.root.position.set(d.cx, groundY(d.cx, d.cz), d.cz); else cust.root.position.set(d.x + (d.x < 0 ? 1.2 : -1.2), 0, d.z); }
  function update_hud() { const m = Math.max(0, Math.ceil(st.time)); document.getElementById('objective').innerHTML = `<b>ZipDabba</b> · order ${st.i + 1} of 3<span class="big">${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}</span>${st.cur.name}<br>Distance: ${Math.round(Math.hypot(P.x - st.cur.x, P.z - st.cur.z))} m`; document.getElementById('objective').classList.remove('hidden'); }
  function finish(api, late) { const coins = st.earned + (st.done === 3 ? 30 : 0); api.finish({ title: late ? 'Time is up' : 'All orders delivered', lines: [`Orders delivered: ${st.done} of 3`, `Time left: ${Math.max(0, Math.round(st.time))} s`, late ? 'Customers are hungry. Try a shortcut next time.' : 'Five stars from everyone'], coins, best: st.done * 100 + Math.max(0, Math.round(st.time)) }); }
  ACT.site = { x: SITES.hub ? SITES.hub.door.x : -9.6, z: SITES.hub ? SITES.hub.door.z : 22 };
  registerActivity(ACT);
  registerActivity({ ...ACT, id: 'delivery_cp', site: LIFE.onRing(-.27, 58) }); // the same job from Connaught Place
})();

// ===== boot =====
function swapChai() { // replace the procedural stalls with the Blender-made chai stall (same footprint and facing)
  if (!RB.chai || !RB.chai.body || !window.STALLS) return; const tp = [0x2f6fb0, 0xd9702a, 0x2e8a5a, 0xb8372c];
  for (const s of STALLS) { world.remove(s.g);
    for (const [geo, mat] of [[RB.chai.body.geo, RB.chai.body.mat], [RB.chai.tarp.geo, RB.chai.tarp.mats[Math.max(0, tp.indexOf(s.tarp))]]]) { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.position.set(s.x, 0, s.z); m.rotation.y = s.rot; world.add(m); } }
}
function swapAutos() { // swap the code-built three-wheelers for a real auto-rickshaw model (CC-BY, see THIRD_PARTY.md), else the Blender one
  if (!window.AUTOS) return; const T = window.TUK; let two = 0, four = 0;
  for (const a of AUTOS) {
    if (T) { if (a.g) world.remove(a.g); const w = new THREE.Group(); w.position.set(a.x, 0, a.z); w.rotation.y = a.rot; scene.add(w); a.meshes = [w]; a.s = VEH.SPEC.tuk; VEH.dress(a, !VEH.NEW ? 'tuk' : a.two ? ['scooter', 'bike'][two++ % 2] : ['tuk', 'ambassador', 'tuk', 'maruti'][four++ % 4], VEH.job()); continue; }
    if (!RB.veh || a.two) continue; const v = RB.veh[a.col === 0xf2c230 ? 'yellow' : 'green'] || RB.veh.yellow; if (!v) continue; world.remove(a.g);
    const b = new THREE.Mesh(v.body, v.bodyMat); b.castShadow = b.receiveShadow = true; const gl = new THREE.Mesh(v.glass, v.glassMat);
    for (const m of [b, gl]) { m.position.set(a.x, 0, a.z); m.rotation.y = a.rot; scene.add(m); } a.meshes = [b, gl]; }
}
function addPaan() { // pan-shop kiosks (CC-BY model) along the shop fronts
  const P2 = window.PAAN; if (!P2) return; for (const [x, z] of PAAN_SPOTS) { const w = P2.instance(); w.position.set(x, 0, z); w.rotation.y = x < 0 ? 0 : Math.PI; world.add(w); addColl(x - 1.1, x + 1.1, z - 1.2, z + 1.2); }
}
const PAAN_SPOTS = [[-7.3, -17], [-7.3, 43], [7.3, -17], [7.3, 62], [-7.3, -34]];
function swapPeople() {
  try { swapAutos(); } catch (e) { console.warn('swapAutos', e); }
  try { addPaan(); } catch (e) { console.warn('addPaan', e); }
  try { swapChai(); } catch (e) { console.warn('swapChai', e); } // replace the procedural placeholders with the Rocketbox people once they are loaded
  if (!RB.ok) { COWS.forEach(q => cow(q[0], q[1], q[2])); return; }
  const was = hero.root; scene.remove(was); hero = new RBHuman('gudu'); scene.add(hero.root); hero.root.visible = was.visible;
  for (const n of NPCS) { const key = n.key; scene.remove(n.h.root); n.h = new RBHuman(key, n.i); n.h.root.scale.setScalar(.94 + hash(n.i * 5.7) * .1); scene.add(n.h.root); }
  const cows = []; COWS.forEach((q, i) => { const a = makeAnimal(i ? 'Cow_Black_01' : 'Cow_Brown_01', q[0], q[1], q[2]); if (a) { cows.push(a); addColl(q[0] - .55, q[0] + .55, q[1] - .55, q[1] + .55); } });
  makeAnimal('Dog_Beagle_01', 7.5, 18, 2.2); makeAnimal('Goat_White_01', -7.5, -33, -.6, 1); makeAnimal('Goat_White_01', -6.6, -32, 1.1, .85);
  if (window.__g) window.__g.hero = hero;
}
const q = k => /[?&]old(veh|props)/.test(location.search) ? null : k;
Promise.all([Promise.race([loadHDRI(), new Promise(r => setTimeout(r, 12000))]), RB.load(), !Q.has('noscans') && SCAN.load().catch(e => console.warn('street props', e)), q(1) && loadProp('tuk', { length: 2.7, lod: 1 }).then(p => { window.TUK = p; return VEH.load('tuk'); }).catch(e => { console.warn('tuk', e); return RB.loadRick(); }), q(1) && loadProp('paan', { length: 2.4 }).then(p => window.PAAN = p).catch(e => console.warn('paan', e))]).then(() => {
  setTimeout(() => { try { swapPeople(); } catch (e) { console.warn('swapPeople', e); RB.ok = false; } SCAN.bazaar(); const n = bakeWorld(); window.__baked = n; begin(); if (MANUAL) window.__ready = true; }, 300);
});
if (MANUAL) {
  window.__g = { THREE, G, P, hero, CAM, camera, scene, renderer, ACTIVITIES, startActivity, tick(dt) { update(dt); }, ticks(n, dt) { for (let i = 0; i < n; i++) update(dt || 1 / 30); }, render() { POST.render(); }, tp(x, z, yaw) { P.x = x; P.z = z; CAM.yaw = yaw || 0; CAM.x = x; CAM.z = z + 5; hero.root.position.set(x, 0, z); }, keys, COLL, NPCS, actAPI, PHYS, groundY };
} else requestAnimationFrame(frame);
