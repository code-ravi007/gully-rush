/* Gajju: original mascot. A chubby elephant calf with huge ears, a tiny backpack and bright orange sneakers. */
const GAJ = { skin: 0x8da6ff, belly: 0xfff1d8, pink: 0xff8db4, shorts: 0xffc23a, shoe: 0xff5a45, sole: 0xfff4e0, pack: 0x20c7b0, packD: 0x14907f, tuft: 0x4b3a9e };
function makeGajju() {
  const root = new THREE.Group();
  const skin = T(GAJ.skin, { rim: 1 }), belly = T(GAJ.belly, { rim: 1 }), pink = T(GAJ.pink), shorts = T(GAJ.shorts, { rim: 1 });
  const body = grp(0, 0.66, 0, root);
  sph(skin, .40, .42, .36, 0, .3, 0, body, .03);
  sph(belly, .27, .29, .1, 0, .27, -.28, body);
  sph(shorts, .41, .21, .38, 0, .03, 0, body, .03);
  // backpack
  const pack = grp(0, .3, .36, body);
  sph(T(GAJ.pack, { rim: 1 }), .27, .31, .15, 0, 0, 0, pack, .03);
  sph(T(GAJ.packD), .2, .13, .17, 0, .06, .04, pack);
  sph(T(GAJ.packD), .14, .13, .08, 0, -.13, .1, pack);
  sph(T(0xffe45e), .05, .05, .05, 0, .18, .08, pack);
  // head
  const head = grp(0, .94, 0, body);
  sph(skin, .5, .46, .47, 0, 0, 0, head, .03);
  const trunk = grp(0, -.04, -.43, head);
  const tr = M(new THREE.CapsuleGeometry(.1, .32, 6, 12), skin, 0, -.17, -.04, trunk); tr.rotation.x = .35; outline(tr, .025);
  sph(T(GAJ.pink), .1, .06, .06, 0, -.37, -.16, trunk);
  // eyes (front)
  const wh = T(0xffffff);
  for (const s of [-1, 1]) {
    sph(wh, .12, .14, .08, s * .18, .08, -.4, head, .015);
    sph(T(0x241347), .065, .085, .05, s * .18, .07, -.47, head);
    sph(wh, .022, .022, .02, s * .2, .11, -.505, head);
    sph(pink, .07, .045, .03, s * .3, -.07, -.37, head);
  }
  sph(T(0x241347), .06, .02, .02, 0, -.0, -.0, head).visible = false;
  // ears
  const ears = [];
  for (const s of [-1, 1]) {
    const e = grp(s * .42, .03, .04, head);
    const o = sph(skin, .055, .38, .34, s * .06, 0, 0, e, .03);
    sph(pink, .062, .27, .23, s * .06, -.02, 0, e);
    e.rotation.y = s * .55; e.userData.s = s; ears.push(e);
  }
  // tuft
  for (let i = -1; i <= 1; i++) { const c = M(G_CONE, T(GAJ.tuft), i * .07, .47, .02, head); c.scale.set(.05, .2, .05); c.rotation.z = -i * .45; }
  // arms
  const arms = [];
  for (const s of [-1, 1]) {
    const a = grp(s * .42, .5, 0, body);
    const m = M(new THREE.CapsuleGeometry(.085, .2, 5, 10), skin, 0, -.2, 0, a); outline(m, .025);
    sph(belly, .11, .11, .11, 0, -.4, 0, a, .02);
    a.rotation.z = s * .12; arms.push(a);
  }
  // legs
  const legs = [];
  for (const s of [-1, 1]) {
    const l = grp(s * .17, 0, 0, body);
    const m = M(new THREE.CapsuleGeometry(.1, .2, 5, 10), skin, 0, -.2, 0, l); outline(m, .025);
    sph(T(GAJ.sole), .13, .06, .22, 0, -.58, -.05, l, .02);
    sph(T(GAJ.shoe, { rim: 1 }), .125, .1, .2, 0, -.53, -.06, l, .025);
    legs.push(l);
  }
  // soft shadow blob
  const sh = new THREE.Mesh(new THREE.CircleGeometry(.62, 20), new THREE.MeshBasicMaterial({ color: 0x5a2a55, transparent: true, opacity: .32, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = .02; sh.renderOrder = 1; root.add(sh);
  // dizzy stars
  const stars = grp(0, 1.95, 0, root); stars.visible = false;
  for (let i = 0; i < 3; i++) { const s = M(new THREE.OctahedronGeometry(.12), T(0xffe45e, { em: 0x886600 }), Math.cos(i * 2.1) * .5, 0, Math.sin(i * 2.1) * .5, stars); }
  return { root, body, head, trunk, ears, arms, legs, pack, shadow: sh, stars };
}

const gj = makeGajju(); scene.add(gj.root);
// animation state
const A = { phase: 0, s: 0, sv: 0, lean: 0, turn: 0, tuck: 0, t: 0 };
function kick(s) { A.s = s; A.sv = 0; }
function animateGajju(dt, mode, P, speed) {
  A.t += dt;
  // squash/stretch spring toward target
  const tgt = mode === 'windup' ? -.26 : 0;
  A.sv += ((tgt - A.s) * 240 - A.sv * 13) * dt; A.s += A.sv * dt;
  const s = clamp(A.s, -.5, .5);
  gj.root.scale.set(1 - s * .55, 1 + s, 1 - s * .55);
  const b = gj.body, L = gj.legs, R = gj.arms;
  let bodyY = .66, brx = 0, hx = 0, armZ = .12, ph = A.phase;
  const reset = () => { b.rotation.set(0, 0, 0); gj.head.rotation.set(0, 0, 0); gj.pack.rotation.set(0, 0, 0); gj.trunk.rotation.set(0, 0, 0); };
  reset(); gj.stars.visible = false;
  const lean = damp(A.lean, clamp(-P.vx / 38, -.45, .45), 14, dt); A.lean = lean;
  gj.root.rotation.z = lean * .7; gj.root.rotation.y = P.turnTo;
  if (mode === 'run' || mode === 'land') {
    A.phase += dt * (2.3 + speed * .1) * Math.PI * 2; ph = A.phase;
    const sw = Math.sin(ph);
    L[0].rotation.x = sw * 1.05; L[1].rotation.x = -sw * 1.05;
    R[0].rotation.x = -sw * .95; R[1].rotation.x = sw * .95;
    R[0].rotation.z = .12; R[1].rotation.z = -.12;
    bodyY = .66 + Math.abs(Math.cos(ph)) * .09; b.rotation.z = sw * .06; b.rotation.x = -.14;
    gj.head.rotation.x = .1; gj.head.rotation.z = -sw * .04;
    gj.pack.rotation.x = Math.cos(ph) * .1;
    gj.trunk.rotation.x = Math.sin(ph + 1) * .22;
  } else if (mode === 'windup') {
    L[0].rotation.x = .5; L[1].rotation.x = .3; R[0].rotation.x = .9; R[1].rotation.x = .9; bodyY = .5; b.rotation.x = -.35;
  } else if (mode === 'air') {
    const up = P.vy > 0;
    L[0].rotation.x = up ? -.9 : -.35; L[1].rotation.x = up ? .6 : .25;
    R[0].rotation.x = up ? -2.6 : -1.5; R[1].rotation.x = up ? -2.6 : -1.5; R[0].rotation.z = up ? .25 : 1.0; R[1].rotation.z = up ? -.25 : -1.0;
    b.rotation.x = up ? -.12 : -.04; bodyY = .66; gj.trunk.rotation.x = up ? -.5 : .5;
  } else if (mode === 'slide') {
    b.rotation.x = 1.15; bodyY = .5; L[0].rotation.x = .25; L[1].rotation.x = .1; R[0].rotation.x = -1.7; R[1].rotation.x = -1.5; gj.head.rotation.x = -.8;
  } else if (mode === 'roll') {
    const k = 1 - P.rollT / .5; b.rotation.x = -k * Math.PI * 2; bodyY = .62 + Math.sin(k * Math.PI) * .25;
    L[0].rotation.x = 1.7; L[1].rotation.x = 1.7; R[0].rotation.x = -1.2; R[1].rotation.x = -1.2; gj.head.rotation.x = .5;
  } else if (mode === 'dead') {
    b.rotation.x = 1.25; bodyY = .45; L[0].rotation.x = -.3; L[1].rotation.x = .4; R[0].rotation.x = -1.2; R[1].rotation.x = -2.3;
    R[0].rotation.z = .8; R[1].rotation.z = -.8; gj.head.rotation.x = -.5; gj.stars.visible = true; gj.stars.rotation.y = A.t * 4;
  } else { // idle / menu wave
    const br = Math.sin(A.t * 3) * .015; gj.root.scale.y *= 1 + br;
    L[0].rotation.x = 0; L[1].rotation.x = 0; R[0].rotation.x = 0; R[0].rotation.z = .15;
    R[1].rotation.z = -2.5 + Math.sin(A.t * 9) * .35; R[1].rotation.x = 0; gj.head.rotation.z = Math.sin(A.t * 2) * .06;
    gj.trunk.rotation.x = Math.sin(A.t * 4) * .25; bodyY = .66;
  }
  b.position.y = bodyY;
  const fl = mode === 'dead' ? .1 : Math.sin(A.t * (mode === 'run' ? 13 : 5)) * .12 + (mode === 'air' ? .3 : 0);
  for (const e of gj.ears) e.rotation.y = e.userData.s * (.55 + fl + (mode === 'run' ? Math.abs(P.vx) * .004 : 0));
  gj.shadow.scale.setScalar(clamp(1 - P.y * .18, .35, 1)); gj.shadow.position.y = .02 - P.y / Math.max(gj.root.scale.y, .5);
  gj.shadow.material.opacity = clamp(.32 - P.y * .05, .1, .32);
}
