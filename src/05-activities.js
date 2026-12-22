/* Activities. Each registers a marker in the world; walking in and pressing E (or tapping the prompt) enters it. */

// ===== Gully cricket: timing game on the maidan. Generic street cricket: tape-ball, plain clothes, no teams, brands or real players. =====
(function () {
  const PITCH = { x: 42, z: -36 }, BAT_Z = PITCH.z + 8.4, BOWL_Z = PITCH.z - 9, STUMP_Z = BAT_Z + 1.0;
  let st = null, bowler = null, fielders = [], ball = null, bat = null, stumpsM = [];
  const ACT = {
    id: 'cricket', name: 'Gully Cricket', blurb: 'Hit the over', color: '#ffb547', site: { x: 40, z: -14 },
    lockMove: true, hideHero: false,
    enter(api) {
      st = { ball: 0, runs: 0, wk: 0, phase: 'wait', t: 0, swing: -1, swingT: 0, result: '', log: [], target: 14, bowlT: 0, flight: null, hitAt: null, pressT: -9 };
      hero.root.position.set(PITCH.x - .35, 0, BAT_Z); hero.root.rotation.y = 0; P.x = PITCH.x - .35; P.z = BAT_Z; P.heading = 0; P.vx = P.vz = 0;
      if (!bowler) {
        bowler = new Human(HUMAN_PRESETS.bhai); scene.add(bowler.root);
        for (const [i, p] of [[0, [PITCH.x - 12, PITCH.z + 12]], [1, [PITCH.x + 13, PITCH.z - 2]], [2, [PITCH.x - 9, PITCH.z - 14]]]) { const f = new Human(HUMAN_PRESETS[['santu', 'bholu', 'gudu'][i]]); f.root.position.set(p[0], 0, p[1]); scene.add(f.root); fielders.push(f); }
        const bg = new THREE.Group(); const blade = M(G_BOX, T(0xcaa46a, { r: .6 }), 0, -.5, 0, bg); blade.scale.set(.11, .62, .04); const hnd = M(new THREE.CylinderGeometry(.018, .018, .3, 8), T(0x2a2a30), 0, -.1, 0, bg); bat = bg; hero.handR().add(bat); bat.position.set(0, -.3, -.03); bat.rotation.x = 0;
        ball = sph(T(0xd9402a, { r: .55 }), .055, .055, .055, 0, 0, 0, scene); ball.castShadow = true;
      }
      bat.visible = true; bowler.root.visible = true; fielders.forEach(f => f.root.visible = true); ball.visible = false;
      bowler.root.position.set(PITCH.x, 0, BOWL_Z - 3); bowler.root.rotation.y = Math.PI;
      for (const f of fielders) { f.root.rotation.y = Math.atan2(f.root.position.x - PITCH.x, f.root.position.z - PITCH.z) + Math.PI; }
      api.camera(() => ({ x: PITCH.x - 1.1, y: 1.75, z: BAT_Z + 3.6, lx: PITCH.x + st.cx * .0, ly: 1.15, lz: BAT_Z - 9, k: 6, fov: 54 }));
      st.cx = 0; api.hud(`<b>Gully Cricket</b><span class="big">0 / 0</span>Press <b>Space</b> or tap to swing. Ball 1 of 6`); st.phase = 'wait'; st.t = 1.6;
      toast('OVER: 6 BALLS. TARGET 14');
    },
    update(dt, api) {
      st.t -= dt; const ph = st.phase;
      let heroMode = 'stance', ex = {};
      // swing animation
      if (st.swingT > 0) { st.swingT -= dt; const k = 1 - clamp(st.swingT / .28, 0, 1); const e = k * k * (3 - 2 * k); ex = { pyaw: -e * 1.9, spy: -e * .7, chy: -e * .5, shLx: -e * .55, shRx: -e * .55, hdy: e * .3, spx: e * .12 }; }
      hero.root.rotation.y = 0; hero.animate(dt, heroMode, { y: 0, lean: 0 }, 0, ex);
      const brun = ph === 'run';
      if (ph === 'wait') { bowler.animate(dt, 'idle', {}, 0); if (st.t <= 0) { st.phase = 'run'; st.t = 1.15; st.run0 = bowler.root.position.z; SFX.bowl(); } }
      else if (ph === 'run') { const u = 1 - st.t / 1.15; bowler.root.position.z = lerp(BOWL_Z - 3.5, BOWL_Z, u); bowler.animate(dt, 'run', {}, 4.2); if (st.t <= 0) { st.phase = 'ball'; st.t = 0; releaseBall(); } }
      else { bowler.root.position.z = BOWL_Z; bowler.animate(dt, 'bowl', {}, 0); }
      for (const f of fielders) f.animate(dt, 'idle', {}, 0);
      if (ph === 'ball') {
        const b = st.flight; b.t += dt; const u = b.t / b.dur;
        if (!b.hit) {
          const z = lerp(b.z0, b.z1, u), x = lerp(b.x0, b.x1, u); let y;
          const ub = b.bounceU; if (u < ub) { const w = u / ub; y = lerp(b.y0, 0.04, w * w) + Math.sin(w * Math.PI) * 0; } else { const w = (u - ub) / (1 - ub); y = .04 + Math.sin(w * Math.PI * .5) * (b.y1 - .04) * w * 1; y = lerp(.04, b.y1, w) + Math.sin(w * Math.PI) * .18; }
          ball.position.set(x, y, z); ball.visible = true;
          // swing timing: contact plane is at BAT_Z - .55
          if (st.swing >= 0 && !b.resolved) {
            const tHit = b.dur * ((b.z0 - (BAT_Z - .55)) / (b.z0 - b.z1)); const tc = st.swing + .12, off = tc - tHit; b.resolved = true; b.off = off;
            if (Math.abs(off) < .2 && Math.abs(x - hero.root.position.x) < .9) { b.hitPending = tHit; }
          }
          if (b.hitPending !== undefined && b.t >= b.hitPending) { doHit(b); }
          else if (b.t >= b.dur && !b.hit) { // reached stumps
            if (!b.resolved || b.hitPending === undefined) { wicket('BOWLED!'); }
          }
        } else {
          const a = b.after; a.t += dt; const u2 = clamp(a.t / a.dur, 0, 1);
          ball.position.set(a.x0 + a.dx * u2, Math.max(.05, a.y0 + a.vy * a.t - 4.9 * a.t * a.t * (a.six ? 1.3 : 1)), a.z0 + a.dz * u2);
          if (a.t >= a.dur + .6) { endBall(); }
        }
      }
      if (ph === 'next' && st.t <= 0) { if (st.ball >= 6 || st.wk >= 2) finishInnings(api); else { st.phase = 'wait'; st.t = 1.4; ball.visible = false; bowler.root.position.set(PITCH.x, 0, BOWL_Z - 3.5); st.swing = -1; refreshHud(); } }
      if (st.swing >= 0) st.swing += 0; if (st.phase === 'ball') { /* st.swing is the flight-time stamp of the press */ }
    },
    input(a, api) { if (!st || st.phase !== 'ball' && st.phase !== 'run') return; if (a !== 'action' && a !== 'tap') return; if (st.swingT > 0) return; st.swingT = .28; SFX.bowl(); if (st.phase === 'ball' && st.flight && st.swing < 0) st.swing = st.flight.t; },
    exit() { if (bowler) { bowler.root.visible = false; fielders.forEach(f => f.root.visible = false); ball.visible = false; bat.visible = false; } P.x = ACT.site.x; P.z = ACT.site.z + 2.5; }
  };
  function refreshHud() { const el = document.getElementById('objective'); el.innerHTML = `<b>Gully Cricket</b><span class="big">${st.runs} / ${st.wk}</span>Target 14 · Ball ${Math.min(6, st.ball + 1)} of 6${st.result ? '<br><b>' + st.result + '</b>' : ''}`; }
  function releaseBall() {
    const sp = 11 + Math.random() * 7, x1 = PITCH.x + (Math.random() - .5) * .9, dist = (BOWL_Z + 1) - (BAT_Z - .55); const d = Math.abs(dist);
    st.flight = { t: 0, dur: d / sp, x0: PITCH.x + (Math.random() - .5) * .3, z0: BOWL_Z + 1, y0: 1.9, x1, z1: BAT_Z - .55, y1: .55 + Math.random() * .5, bounceU: .62, speed: sp };
    st.swing = -1; st.ball++; st.result = ''; bowlerSound();
  }
  function bowlerSound() { SFX.bowl(); }
  function doHit(b) {
    const off = b.off, ad = Math.abs(off); let runs, six = false, power;
    if (ad < .035) { runs = 6; six = true; power = 1; } else if (ad < .075) { runs = 4; power = .75; } else if (ad < .12) { runs = 2; power = .45; } else { runs = 1; power = .25; }
    if (b.hitPending === undefined) return; const pos = ball.position; const dirA = -off * 6 + (pos.x - PITCH.x) * .6 - .2;   // early = leg side, late = off side
    const ang = clamp(dirA, -1.1, 1.1), dist = six ? 30 : runs === 4 ? 22 : runs === 2 ? 11 : 5, dur = six ? 2.0 : runs === 4 ? 1.5 : 1.1;
    b.hit = true; st.runs += runs; st.result = six ? 'SIX!' : runs === 4 ? 'FOUR!' : runs === 1 ? 'Single' : runs + ' runs'; SFX[six ? 'six' : 'hit']();
    b.after = { t: 0, dur, x0: pos.x, y0: pos.y, z0: pos.z, dx: Math.sin(ang) * dist, dz: -Math.cos(ang) * dist * .9, vy: six ? 12 : runs === 4 ? 3 : 2.2, six };
    if (six) toast('SIX!'); else if (runs === 4) toast('FOUR!'); else toast(st.result); b.hitPending = undefined; refreshHud();
  }
  function wicket(msg) { st.wk++; st.result = msg; SFX.out(); toast(msg); st.flight.hit = true; st.flight.after = { t: 0, dur: .01, x0: ball.position.x, y0: .3, z0: STUMP_Z, dx: 0, dz: 1.2, vy: 0 }; ball.visible = true; refreshHud(); st.phase = 'ball'; }
  function endBall() { st.phase = 'next'; st.t = 1.0; refreshHud(); }
  function finishInnings(api) {
    const won = st.runs >= st.target, coins = st.runs * 6 + (won ? 40 : 0);
    api.finish({ title: won ? 'Target chased!' : 'Over finished', lines: [`Runs: ${st.runs} (target ${st.target})`, `Wickets lost: ${st.wk}`, won ? 'Mohalla cheers for Gudu' : 'Maa says: practice again'], coins, best: st.runs });
  }
  registerActivity(ACT);
})();

// ===== Delivery job: pick a parcel at the ZipDabba hub, drop three orders before time runs out. Fictional company, original logo. =====
(function () {
  const DROPS = [
    { x: -9.6, z: -30, name: 'Flat 2, Maa Durga Sweets lane' }, { x: 9.6, z: 44, name: 'Gate 5, Hari Om Stationers' }, { x: -9.6, z: 62, name: 'Ground floor, Raju Tea Stall' },
    { x: 9.6, z: -52, name: 'Shop 7, City Mobile Point' }, { x: 27, z: 3.3 + 0, name: 'Flat 9, Lucky Cycle Mart' }, { x: -34, z: -3.2, name: 'House 14, Annapurna Bhojnalaya' }, { x: 9.6, z: 16, name: 'Flat 3, Gupta Medical Hall' }
  ];
  let st = null, parcel = null, cust = null;
  const ACT = {
    id: 'delivery', name: 'ZipDabba Delivery', blurb: 'Deliver 3 orders', color: '#ff5a2a', site: { x: 0, z: 0 }, carrying: true,
    targets() { return st && st.cur ? [st.cur] : []; },
    enter(api) {
      const pick = []; const pool = DROPS.slice(); while (pick.length < 3) pick.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
      st = { drops: pick, i: 0, time: 150, cur: pick[0], earned: 0, done: 0, tips: 0 };
      if (!parcel) { parcel = box(T(0xc8a06a, { r: .9 }), .42, .32, .34, 0, .18, -.28, null); box(T(0xe8461e, { r: .6 }), .44, .06, .1, 0, .0, 0, parcel); box(T(0xffffff, { r: .7 }), .14, .1, .01, .05, .06, -.17, parcel); }
      hero.J.chest.add(parcel); parcel.position.set(0, .0, -.27); parcel.visible = true;
      if (!cust) { cust = new Human(HUMAN_PRESETS.meena); scene.add(cust.root); }
      placeCust(); toast('ORDER #1 PICKED UP'); update_hud();
    },
    update(dt, api) {
      st.time -= dt; const d = st.cur; const dist = Math.hypot(P.x - d.x, P.z - (d.z)); cust.animate(dt, dist < 6 ? 'wave' : 'idle', {}, 0);
      cust.root.rotation.y = Math.atan2(P.x - cust.root.position.x, P.z - cust.root.position.z);
      if (st.time <= 0) return finish(api, true);
      if (dist < 2.2) { const speedBonus = Math.round(clamp(st.time / 150, 0, 1) * 25); st.earned += 30 + speedBonus; st.done++; SFX.coin(); toast('DELIVERED  +' + (30 + speedBonus)); st.i++; if (st.i >= 3) return finish(api, false); st.cur = st.drops[st.i]; placeCust(); }
      update_hud(); this.__m = (this.__m || 0);
      // marker beam at target
      beam.position.set(st.cur.x, 0, st.cur.z); beam.visible = true; beam.children[0].scale.setScalar(1 + Math.sin(G.t * 4) * .06);
    },
    exit() { if (parcel) parcel.visible = false; if (cust) cust.root.visible = false; beam.visible = false; }
  };
  const beam = new THREE.Group(); { const col = new THREE.Color('#ffe45e'); const r = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.5, 36), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.position.y = .08; beam.add(r);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 12, 20, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); b.position.y = 6; beam.add(b); beam.visible = false; scene.add(beam); }
  function placeCust() { cust.root.visible = true; const d = st.cur; cust.root.position.set(d.x + (d.x < 0 ? 1.2 : -1.2), 0, d.z); }
  function update_hud() { const m = Math.max(0, Math.ceil(st.time)); document.getElementById('objective').innerHTML = `<b>ZipDabba</b> · order ${st.i + 1} of 3<span class="big">${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}</span>${st.cur.name}<br>Distance: ${Math.round(Math.hypot(P.x - st.cur.x, P.z - st.cur.z))} m`; document.getElementById('objective').classList.remove('hidden'); }
  function finish(api, late) { const coins = st.earned + (st.done === 3 ? 30 : 0); api.finish({ title: late ? 'Time is up' : 'All orders delivered', lines: [`Orders delivered: ${st.done} of 3`, `Time left: ${Math.max(0, Math.round(st.time))} s`, late ? 'Customers are hungry. Try a shortcut next time.' : 'Five stars from everyone'], coins, best: st.done * 100 + Math.max(0, Math.round(st.time)) }); }
  ACT.site = { x: SITES.hub ? SITES.hub.door.x : -9.6, z: SITES.hub ? SITES.hub.door.z : 22 };
  registerActivity(ACT);
})();

// ===== boot =====
Promise.race([loadHDRI(), new Promise(r => setTimeout(r, 12000))]).then(() => {
  setTimeout(() => { begin(); if (MANUAL) window.__ready = true; }, 300);
});
if (MANUAL) {
  window.__g = { THREE, G, P, hero, CAM, camera, scene, renderer, ACTIVITIES, startActivity, tick(dt) { update(dt); }, ticks(n, dt) { for (let i = 0; i < n; i++) update(dt || 1 / 30); }, render() { renderer.render(scene, camera); }, tp(x, z, yaw) { P.x = x; P.z = z; CAM.yaw = yaw || 0; CAM.x = x; CAM.z = z + 5; hero.root.position.set(x, 0, z); }, keys, COLL, NPCS, actAPI };
} else requestAnimationFrame(frame);
