/* Physics. Two layers:
   1) Ground height field (kerbs, stoops, speed breakers) used by the hand-written character controller (step-up, slopes, falling).
   2) cannon-es rigid bodies for everything that must behave physically: pushable crates and drums, a kickable ball, the cricket ball and bat,
      the thrown parcel. Static AABB colliders of the street are mirrored as static bodies. Runs in all quality tiers (small body count). */
const HF = [];   // {x0,x1,z0,z1,h}  flat tops
const HUMPS = []; // speed breakers: {z, hw, h}
const STEP_MAX = .34;
function inSidewalk(x, z) {
  const ax = Math.abs(x), az = Math.abs(z);
  if (ax >= RW / 2 && ax <= RW / 2 + SW) return true;
  if (az >= CROSS / 2 && az <= CROSS / 2 + SW && ax > RW / 2) return true;
  return false;
}
function groundY(x, z) {
  if (Math.abs(x) > 110.8 || Math.abs(z) > 110.8) return CITYLIVE.height(x, z);
  let h = inSidewalk(x, z) ? .12 : 0;
  for (const b of HF) if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && b.h > h) h = b.h;
  for (const u of HUMPS) { const d = Math.abs(z - u.z); if (d < u.hw && Math.abs(x) < RW / 2) { const k = Math.cos(d / u.hw * Math.PI / 2); h = Math.max(h, u.h * k * k); } }
  return h;
}
// stoops (two steps up to a shop threshold) along both sidewalks, and speed breakers on the main road
(function stoops() {
  const stone = photoMat('concrete_wall_007', 2, { tint: 0xd9cdbd });
  const place = (x, z, dir) => {
    // dir = +1: wall on +x side. step 1 further from wall.
    const w = 2.6;
    const s1 = { x0: dir > 0 ? x - .7 : x - .0, x1: dir > 0 ? x + .0 : x + .7, z0: z - w / 2, z1: z + w / 2, h: .27 };
    const s2 = { x0: dir > 0 ? x : x - .8, x1: dir > 0 ? x + .8 : x, z0: z - w / 2, z1: z + w / 2, h: .42 };
    HF.push(s1, s2);
    for (const s of [s1, s2]) { const g = new THREE.BoxGeometry(s.x1 - s.x0, s.h, s.z1 - s.z0); metreUV(g, 2); const m = new THREE.Mesh(g, stone); m.position.set((s.x0 + s.x1) / 2, s.h / 2, (s.z0 + s.z1) / 2); m.castShadow = m.receiveShadow = true; world.add(m); }
  };
  for (const s of [-1, 1]) for (const z of [-62, -41, 33, 55, 75]) { const edge = s * (RW / 2 + SW - .05); place(edge - s * .8, z + (s > 0 ? 3 : -2), s); }
  const hc = document.createElement('canvas'); hc.width = 1024; hc.height = 160; { const x = hc.getContext('2d'); x.fillStyle = '#4a4845'; x.fillRect(0, 0, 1024, 160); // worn yellow bands on tar
    x.fillStyle = '#c9a544'; for (let i = 0; i < 1024; i += 128) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 64, 0); x.lineTo(i + 84, 160); x.lineTo(i + 20, 160); x.fill(); }
    for (let i = 0; i < 2600; i++) { const v = hash(i * 1.7) * 90 | 0; x.fillStyle = `rgba(${v + 30},${v + 28},${v + 25},${.25 + hash(i) * .5})`; x.fillRect(hash(i * 3.1) * 1024, hash(i * 5.3) * 160, 1 + hash(i * .7) * 6, 1 + hash(i * .9) * 3); } }
  const ht = new THREE.CanvasTexture(hc); ht.colorSpace = THREE.SRGBColorSpace; ht.anisotropy = LOW ? 1 : 8; const humpMat = stdMat({ map: ht, roughness: .95 });
  for (const z of [-17, 17, 47, -47]) {
    HUMPS.push({ z, hw: .9, h: .13 });
    const g = new THREE.PlaneGeometry(RW, 1.8, 1, 14); g.rotateX(-Math.PI / 2); const p = g.attributes.position; // same cos^2 profile as groundY(), running across the road
    for (let i = 0; i < p.count; i++) { const k = Math.cos(p.getZ(i) / .9 * Math.PI / 2); p.setY(i, .012 + .13 * k * k); } g.computeVertexNormals();
    const m = new THREE.Mesh(g, humpMat); m.position.set(0, 0, z); m.receiveShadow = true; world.add(m);
  }
})();

// ---------- rigid body world ----------
const PHYS = { w: null, props: [], player: null, mats: {}, t: 0 };
(function physInit() {
  const C = CANNON, w = PHYS.w = new C.World({ gravity: new C.Vec3(0, -9.82, 0) });
  w.broadphase = new C.SAPBroadphase(w); w.allowSleep = true; w.solver.iterations = LOW ? 6 : 10; w.defaultContactMaterial.friction = .5;
  const M = PHYS.mats = { ground: new C.Material('ground'), pitch: new C.Material('pitch'), wall: new C.Material('wall'), crate: new C.Material('crate'), ball: new C.Material('ball'), bat: new C.Material('bat'), body: new C.Material('body') };
  const cm = (a, b, f, r) => w.addContactMaterial(new C.ContactMaterial(M[a], M[b], { friction: f, restitution: r, contactEquationStiffness: 1e8, contactEquationRelaxation: 3 }));
  cm('ball', 'pitch', .75, .6); cm('ball', 'ground', .8, .48); cm('ball', 'wall', .4, .5); cm('ball', 'bat', .2, .82); cm('ball', 'crate', .4, .35); cm('ball', 'body', .5, .3);
  cm('crate', 'ground', .65, .05); cm('crate', 'wall', .5, .05); cm('crate', 'crate', .5, .05); cm('crate', 'body', .3, .0); cm('crate', 'pitch', .65, .05);
  // floor: road at y=0 and a raised slab for the pavements; the maidan is tagged as the pitch surface
  const mk = (hx, hy, hz, x, y, z, mat) => { const b = new C.Body({ mass: 0, material: mat, shape: new C.Box(new C.Vec3(hx, hy, hz)) }); b.position.set(x, y, z); w.addBody(b); return b; };
  const fl = new C.Body({ mass: 0, material: M.ground }); fl.addShape(new C.Plane()); fl.quaternion.setFromEuler(-Math.PI / 2, 0, 0); w.addBody(fl);
  for (const s of [-1, 1]) mk(SW / 2, .06, 110, s * (RW / 2 + SW / 2), .06, 0, M.ground);
  for (const s of [-1, 1]) for (const t of [-1, 1]) mk(55, .06, SW / 2, t * (RW / 2 + SW + 55), .06, s * (CROSS / 2 + SW / 2), M.ground);
  mk(22, .05, 25, 42, .05, -34, M.pitch);
  for (const c of COLL) { const hx = (c.x1 - c.x0) / 2, hz = (c.z1 - c.z0) / 2; const tall = (c.x1 - c.x0 > 3 || c.z1 - c.z0 > 3) ? 8 : 1.1; mk(hx, tall / 2, hz, (c.x0 + c.x1) / 2, tall / 2, (c.z0 + c.z1) / 2, M.wall); }
  for (const h of HF) mk((h.x1 - h.x0) / 2, h.h / 2, (h.z1 - h.z0) / 2, (h.x0 + h.x1) / 2, h.h / 2, (h.z0 + h.z1) / 2, M.ground);
  // the player as a kinematic body (pushes props, deflects the ball)
  const pb = PHYS.player = new C.Body({ mass: 0, type: C.Body.KINEMATIC, material: M.body, shape: new C.Box(new C.Vec3(.3, .85, .3)) }); pb.position.set(0, .85, 12); w.addBody(pb); pb.__prev = new C.Vec3(0, .85, 12);
})();
function addProp(kind, x, z, opt) {
  const C = CANNON; opt = opt || {}; let mesh, shape, mass, mat = PHYS.mats.crate, y = .5;
  if (kind === 'crate') { const s = .5 + Math.random() * .12; mesh = new THREE.Mesh(metreUV(new THREE.BoxGeometry(s, s, s), .6, Math.random(), Math.random()), photoMat('old_planks_02', .6, { tint: [0xffffff, 0xe8d0b0, 0xd0b898][(Math.random() * 3) | 0] })); shape = new C.Box(new C.Vec3(s / 2, s / 2, s / 2)); mass = 7; y = s / 2 + .13; }
  else if (kind === 'drum') { mesh = new THREE.Mesh(metreUV(new THREE.CylinderGeometry(.28, .28, .85, 14), 1.2), photoMat('blue_metal_plate', 1.2, { ns: .8 })); shape = new C.Box(new C.Vec3(.25, .425, .25)); mass = 14; y = .55; }
  else if (kind === 'ball') { mesh = new THREE.Mesh(new THREE.SphereGeometry(.11, 16, 12), T(0xd9402a, { r: .5 })); shape = new C.Sphere(.11); mass = .2; y = .3; mat = PHYS.mats.ball; }
  mesh.castShadow = !LOW; mesh.receiveShadow = true; scene.add(mesh); nearObj(mesh, LOW ? 24 : 70);
  const b = new C.Body({ mass, shape, material: mat, linearDamping: kind === 'ball' ? .25 : .4, angularDamping: kind === 'ball' ? .25 : .6, allowSleep: true, sleepSpeedLimit: .15, sleepTimeLimit: .6 });
  b.position.set(x, groundY(x, z) + y, z); b.quaternion.setFromEuler(0, Math.random() * 6, 0); PHYS.w.addBody(b); const p = { kind, mesh, body: b }; PHYS.props.push(p); return p;
}
(function spawnProps() {
  const spots = [[-5.6, 9, 'crate'], [-5.6, 9.6, 'crate'], [-5.8, 10.3, 'crate'], [5.6, 14, 'drum'], [5.9, -20, 'drum'], [-6.1, -26, 'crate'], [0.5, 26, 'ball'], [4, -6, 'ball'], [-5.6, 40, 'crate'], [-5.6, 40.6, 'crate'], [-5.7, 40.3, 'crate'], [5.6, 58, 'drum'], [-5.8, 66, 'crate'], [5.6, 30, 'crate'], [40, -18, 'ball'], [36, -22, 'crate'], [48, -24, 'drum']];
  for (const [x, z, k] of spots.slice(0, LOW ? 9 : spots.length)) addProp(k, x, z, k === 'drum' ? { col: [0x2f6fb0, 0xc9372c, 0x2e8a5a][(x | 0) % 3] } : null);
})();
// advance physics: sync player body, step, copy transforms
PHYS.addSlab = (x, z, hx, hz, top) => { const b = new CANNON.Body({ mass: 0, material: PHYS.mats.pitch, shape: new CANNON.Box(new CANNON.Vec3(hx, .05, hz)) }); b.position.set(x, (top || .02) - .05, z); b.updateAABB(); PHYS.w.addBody(b); }; // a pitch with the bounce of hard clay
function physStep(dt, px, py, pz) {
  const pb = PHYS.player, inv = 1 / Math.max(dt, 1e-3);
  pb.velocity.set((px - pb.__prev.x) * inv, (py + .85 - pb.__prev.y) * inv, (pz - pb.__prev.z) * inv);
  pb.position.copy(pb.__prev); pb.aabbNeedsUpdate = true; PHYS.w.step(1 / 180, dt, 8);
  pb.position.set(px, py + .85, pz); pb.__prev.set(px, py + .85, pz);
  for (const p of PHYS.props) { if (p.body.sleepState === 2 && !p.dirty) continue; p.mesh.position.copy(p.body.position); p.mesh.quaternion.copy(p.body.quaternion); p.dirty = false; }
}
