/* Taxi Ride: pick up a passenger at Connaught Place in an auto-rickshaw and take them to a landmark. The passenger gives stars for how safely you drive. */
(function () {
  const PLACES = ['Railway Station', 'Red Fort', 'Dilli Town Hall', 'India Gate', 'City Lake', 'City Maidan', 'Gulmohar Park', 'Metro Station', 'Jantar Mantar', 'Dilli College'];
  let st = null, auto = null, fare = null, last = '';
  // the kerbside spot on a main road closest to a landmark
  function stop(p) { let b = null, bd = 1e9; for (const r of TOWN.all) if (r.main) { const u = clamp(r.ax === 'z' ? p.z : p.x, r.a + 30, r.b - 30), x = r.ax === 'z' ? r.c : u, z = r.ax === 'z' ? u : r.c, d = Math.hypot(x - p.x, z - p.z) - (r.w > 10 ? 6 : 0); if (TOWN.J.some(j => j.lit && Math.hypot(j.x - x, j.z - z) < 26)) continue; if (d < bd) { bd = d; b = { x, z }; } } return b; }
  const stars = () => Math.max(1, 5 - DRV.log.reds * 1.5 - DRV.log.hits * .5 - DRV.log.wrong * .5), show = n => '★'.repeat(Math.floor(n)) + (n % 1 ? '½' : '') + '<span style="opacity:.3">' + '★'.repeat(Math.floor(5 - n)) + '</span>';
  function hud(api) { const m = Math.max(0, Math.ceil(st.time)); api.hud(`<b>Taxi Ride</b><span class="big">${show(stars())}</span>${G.veh === auto ? 'To ' + st.name : 'Get back in the auto'}<br>${st.time > 0 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} to be on time` : 'Running late'}`); }
  const ACT = {
    id: 'taxi', name: 'Taxi Ride', blurb: 'Drive a passenger safely', color: '#f6c343', site: LIFE.onRing(-1, 58), fade: 1,
    targets() { return !st ? [] : G.veh === auto ? [st.to] : [auto.meshes[0].position]; },
    enter(api) {
      auto = AUTOS.find(a => a.slot && a.kind === 'tuk' && LIFE.inCP(a.meshes[0].position.x, a.meshes[0].position.z)) || AUTOS.find(a => a.meshes && a.body); VEH.dress(auto, 'tuk', 0);
      const a = Math.atan2(P.z - LIFE.cp.cz, P.x - LIFE.cp.cx), o = LIFE.onRing(a, 52.6), m = auto.meshes[0]; m.position.set(o.x, groundY(o.x, o.z), o.z); m.rotation.y = Math.atan2(Math.sin(a), -Math.cos(a)); auto.moved = 1; auto.slot = null;
      const far = PLACES.map(n => { const p = CITY.SITES.find(s => s.name === n), to = p && stop(p); return to && { name: n, to, len: LIFE.route(o.x, o.z, to.x, to.z, true).len }; }).filter(q => q && q.name !== last && q.len > 260 && q.len < 900), g = far[Math.floor(Math.random() * far.length)]; last = g.name;
      st = { ...g, time: Math.round(35 + g.len / 5.2), t: 0, wait: 0 }; DRV.log = { reds: 0, hits: 0, wrong: 0, ok: 0 };
      mount(auto); DRV.enter = .01; CAM.yaw = auto.h; if (!fare) { fare = LIFE.sitter(1, 'tuk'); fare.position.z += .62; fare.position.y += .04; fare.updateMatrix(); } m.add(fare); fare.visible = true; toast('TO ' + g.name.toUpperCase()); hud(api);
    },
    update(dt, api) {
      st.time -= dt; st.t += dt; const m = auto.meshes[0].position, d = Math.hypot(m.x - st.to.x, m.z - st.to.z); if ((st.wait += dt) > .2) { st.wait = 0; hud(api); }
      beam.visible = true; beam.position.set(st.to.x, 0, st.to.z);
      if (d < 9 && G.veh === auto) { if (Math.abs(auto.v) < .6) return done(api); if (!st.near) { st.near = 1; toast('STOP HERE'); } } else if (d > 20) st.near = 0;
    },
    exit() { beam.visible = false; if (fare) { fare.visible = false; fare.removeFromParent(); } DRV.log = null; }
  };
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 12, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe45e, transparent: true, opacity: LOW ? .2 : .09, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); beam.geometry.translate(0, 6, 0); beam.visible = false; scene.add(beam);
  function done(api) { const l = DRV.log, n = stars(), late = st.time <= 0, coins = Math.round(st.len / 12 + n * 10 + (late ? 0 : 20)); api.finish({ title: n >= 5 ? 'Perfect ride!' : n >= 3 ? 'Ride complete' : 'A bumpy ride', html: `<div style="text-align:center;font-size:34px;color:#ffc766">${show(n)}</div>`, lines: [`Junctions crossed safely: ${l.ok}`, `Red lights jumped: ${l.reds}`, `Bumps: ${l.hits}`, l.wrong ? `Wrong side of the road: ${l.wrong}` : 'Kept left all the way', late ? 'A little late' : 'On time'], coins, best: Math.round(n * 20) }); }
  registerActivity(ACT);
})();
