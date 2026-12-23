/* Traffic lights. Every junction of two main roads with three or more arms has a post with a mast over the lane for each way in, a white stop line and a
   zebra crossing. The posts are part of the city chunks; the lit lamps (and the brake and turning lamps of vehicles) are one small instanced mesh. */
const SIGNAL = (() => {
  const GREEN = 11, AMBER = 2.5, CLEAR = 1.5, HALF = GREEN + AMBER + CLEAR, STOP = 4.2; // seconds; metres from the kerb line of the crossing road to the stop line
  let clock = 0;
  // the ways into a junction. h: heading of the driver; along: half width of the road being crossed; lat: half width of the road driven on
  const arms = j => [['s', 0, j.hz, j.hw, 'z'], ['n', Math.PI, j.hz, j.hw, 'z'], ['w', -Math.PI / 2, j.hw, j.hz, 'x'], ['e', Math.PI / 2, j.hw, j.hz, 'x']].filter(a => j[a[0]]).map(([, h, along, lat, ax]) => ({ h, along, lat, ax }));
  const at = (j, h, u, v) => ({ x: j.x + Math.cos(h) * u + Math.sin(h) * v, z: j.z - Math.sin(h) * u + Math.cos(h) * v }); // u to the driver's right, v back towards the driver
  const masts = j => arms(j).map(a => at(j, a.h, -a.lat - .7, a.along + STOP));
  // what drivers on the 'z' (north-south) or 'x' road see: g, a or r, and the seconds until they have to stop or may go
  function state(j, ax) { const t = (clock + j.off + (ax === 'x' ? HALF : 0)) % (HALF * 2); return t < GREEN ? ['g', GREEN - t] : t < GREEN + AMBER ? ['a', GREEN + AMBER - t] : ['r', HALF * 2 - t]; }
  function build(j) { const K = KIT, U = K.U, white = K.uvT(U.white), flat = (u0, u1, v0, v1) => K.quad('ext', [u0, .014, v1], [u1, .014, v1], [u1, .014, v0], [u0, .014, v0], [0, 1, 0], white, 0xe9e6da);
    for (const a of arms(j)) { K.frame(j.x, j.z, a.h); const n = Math.floor((a.lat * 2 - .4) / 1.1), v = a.along + STOP, p = -a.lat - .7, c = -a.lat / 2;
      for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 1.1; flat(u - .29, u + .29, a.along + .5, a.along + 3.1); }
      flat(-a.lat + .15, -.12, v - .5, v - .1);
      K.cyl('ext', p, 0, v, .1, 5.7, U.metal, 0x8d9490, 6, .07); if (!LOW) K.cyl('ext', p, .1, v, .17, .9, U.white, 0xe8b820, 6, .17);
      K.bx('ext', (p + c) / 2, 5.5, v, c - p + .2, .1, .1, U.metal, 0x8d9490, 'fktb');
      for (const [u, y] of [[c, 4.4], [p, 2.3]]) { K.bx('ext', u, y, v + .16, .44, 1.2, .24, U.white, 0x17191a, 'flrktb'); if (!LOW) for (const k of [0, 1, 2]) K.bx('ext', u, y + .37 + k * .37, v + .33, .3, .04, .14, U.white, 0x0c0d0e, 'ftb'); } } }
  // ---- lamps ----
  const MAX = 96, RED = new THREE.Color(1, .1, .06), YEL = new THREE.Color(1, .62, .05), GRN = new THREE.Color(.1, 1, .42), ONE = new THREE.Vector3(), POS = new THREE.Vector3(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(); let mesh = null, n = 0;
  function make() { const c = document.createElement('canvas'); c.width = c.height = 32; c.getContext('2d').scale(.5, .5); const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.36, '#fff'); r.addColorStop(.42, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false, toneMapped: false }), MAX); mesh.frustumCulled = false; mesh.setColorAt(0, RED); scene.add(mesh); }
  function lamp(x, y, z, h, size, col) { if (n >= MAX) return; mesh.setMatrixAt(n, M.compose(POS.set(x, y, z), Q.setFromAxisAngle(UP, h), ONE.set(size, size, 1))); mesh.setColorAt(n++, col); }
  // brake and turning lamps of one vehicle; a.sig: -1 turning left, 1 turning right
  function tail(a, m) { const v = a.s.len / 2 + .03, s = Math.sin(a.h), c = Math.cos(a.h), y = m.position.y + (a.s.big ? .95 : a.s.ride ? .62 : .72), put = (u, col, d) => lamp(m.position.x + c * u + s * v, y, m.position.z - s * u + c * v, a.h, d, col), e = a.s.ride ? 0 : a.s.wid * .38;
    if (a.brk) { put(-e, RED, a.s.ride ? .34 : .42); if (e) put(e, RED, .42); } if (a.sig && clock % .7 < .4) put(a.sig * (e || .2), YEL, .46); }
  function update(dt, cars) { clock += dt; if (!mesh) make(); n = 0; const far = LOW ? 95 : 150;
    for (const j of TOWN.J) { if (!j.lit || Math.abs(j.x - P.x) > far || Math.abs(j.z - P.z) > far) continue;
      if (!j.lamps) j.lamps = arms(j).flatMap(a => [[-a.lat / 2, 4.4], [-a.lat - .7, 2.3]].map(([u, y]) => ({ ...at(j, a.h, u, a.along + STOP + .3), y: y + .21, h: a.h, ax: a.ax })));
      const of = { z: state(j, 'z')[0], x: state(j, 'x')[0] }; for (const l of j.lamps) { const s = of[l.ax]; lamp(l.x, l.y + (s === 'r' ? .74 : s === 'a' ? .37 : 0), l.z, l.h, .62, s === 'r' ? RED : s === 'a' ? YEL : GRN); } }
    for (const [a, m] of cars) if (Math.hypot(m.position.x - P.x, m.position.z - P.z) < 60) tail(a, m);
    mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; }
  return { STOP, HALF, arms, at, masts, state, build, update, set clock(v) { clock = v; }, get clock() { return clock; } };
})();
