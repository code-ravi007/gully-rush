/* Gudu: the hero runner. Realistic proportions, PBR cloth and skin, jointed rig with a blended-pose animation system.
   Costume is deliberately plain (teal hoodie, khaki trousers, grey sneakers, brown bag): no team kit, brand or uniform. */
const SKIN = 0xa86f4c, HOOD = 0x2e8a82, TROU = 0xb09a70, SHOE = 0x8a8f96, BAG = 0x6b4a32, HAIR = 0x17110f;
function makeGudu() {
  const mk = (c, r, m) => T(c, { r: r === undefined ? .9 : r, m: m || 0 });
  const skin = mk(SKIN, .62), hood = mk(HOOD, .95), trou = mk(TROU, .92), shoe = mk(SHOE, .75), sole = mk(0xe8e4dc, .7), bag = mk(BAG, .85), hair = mk(HAIR, .55);
  const root = new THREE.Group();
  const J = {};
  const pelvis = J.pelvis = grp(0, .95, 0, root);
  sph(trou, .165, .11, .115, 0, 0, 0, pelvis);
  const spine = J.spine = grp(0, .06, 0, pelvis);
  sph(hood, .155, .17, .105, 0, .12, 0, spine);                 // abdomen
  const chest = J.chest = grp(0, .26, 0, spine);
  sph(hood, .2, .2, .125, 0, .06, 0, chest);                    // ribcage
  sph(hood, .22, .09, .12, 0, .18, 0, chest);                   // shoulders line
  // hood bunched at the back of the neck
  sph(hood, .13, .075, .075, 0, .24, .09, chest);
  const neck = J.neck = grp(0, .27, 0, chest);
  M(new THREE.CylinderGeometry(.05, .058, .1, 12), skin, 0, .03, 0, neck);
  const head = J.head = grp(0, .1, 0, neck);
  sph(skin, .092, .115, .1, 0, .09, -.005, head);               // skull
  sph(skin, .075, .07, .085, 0, .035, -.03, head);              // jaw
  sph(skin, .014, .028, .018, 0, .075, -.105, head);            // nose
  for (const s of [-1, 1]) {
    sph(skin, .014, .03, .02, s * .095, .085, 0, head);        // ears
    sph(mk(0xffffff, .3), .017, .01, .01, s * .04, .105, -.088, head);
    sph(mk(0x1a0f0a, .2), .009, .009, .01, s * .04, .105, -.097, head);
    sph(hair, .03, .006, .01, s * .042, .125, -.092, head);    // brows
  }
  sph(hair, .098, .105, .105, 0, .12, .012, head);              // hair
  sph(hair, .1, .06, .09, 0, .17, -.0, head);
  // arms
  const sh = [], el = [];
  for (const s of [-1, 1]) {
    const S = grp(s * .225, .15, 0, chest); sh.push(S);
    sph(hood, .06, .06, .06, 0, 0, 0, S);
    const up = M(new THREE.CapsuleGeometry(.05, .2, 6, 12), hood, 0, -.16, 0, S);
    const E = grp(0, -.31, 0, S); el.push(E);
    sph(hood, .05, .05, .05, 0, 0, 0, E);
    M(new THREE.CapsuleGeometry(.044, .2, 6, 12), hood, 0, -.14, 0, E);
    sph(skin, .042, .06, .028, 0, -.31, 0, E);                  // hand
    sph(skin, .014, .03, .012, s * -.035, -.3, -.012, E);       // thumb
    E.add(new THREE.Object3D());
  }
  // legs
  const hip = [], kn = [], an = [];
  for (const s of [-1, 1]) {
    const H = grp(s * .09, -.02, 0, pelvis); hip.push(H);
    M(new THREE.CapsuleGeometry(.082, .3, 6, 12), trou, 0, -.23, 0, H);
    const K = grp(0, -.45, 0, H); kn.push(K);
    sph(trou, .07, .07, .07, 0, 0, 0, K);
    M(new THREE.CapsuleGeometry(.064, .3, 6, 12), trou, 0, -.22, 0, K);
    const A = grp(0, -.44, 0, K); an.push(A);
    sph(shoe, .052, .05, .125, 0, -.035, -.045, A);
    sph(sole, .056, .022, .132, 0, -.075, -.045, A);
    sph(shoe, .048, .06, .06, 0, -.01, .02, A);
  }
  // backpack + straps
  const pack = J.pack = grp(0, .08, .15, chest);
  const bp = M(new THREE.CapsuleGeometry(.1, .2, 6, 12), bag, 0, 0, 0, pack); bp.scale.set(1.1, 1, .6);
  sph(mk(0x553823, .8), .11, .06, .07, 0, .1, .02, pack);
  for (const s of [-1, 1]) { const st = M(G_BOX, mk(0x3a2a1e, .9), s * .09, .09, -.1, chest); st.scale.set(.03, .26, .02); st.position.set(s * .1, .12, .115); st.rotation.x = -.15; }
  // contact shadow
  const sh2 = new THREE.Mesh(new THREE.CircleGeometry(.5, 24), new THREE.MeshBasicMaterial({ color: 0x1a0d10, transparent: true, opacity: .35, depthWrite: false }));
  sh2.rotation.x = -Math.PI / 2; sh2.position.y = .015; sh2.renderOrder = 1; sh2.castShadow = false; root.add(sh2);
  const stars = grp(0, 2.1, 0, root); stars.visible = false;
  for (let i = 0; i < 3; i++) M(new THREE.OctahedronGeometry(.06), T(0xffe45e, { em: 0x886600, r: .3 }), Math.cos(i * 2.1) * .3, 0, Math.sin(i * 2.1) * .3, stars);
  Object.assign(J, { sh, el, hip, kn, an });
  return { root, J, shadow: sh2, stars };
}
const gj = makeGudu(); scene.add(gj.root);

// ---------- pose blending ----------
// A pose is a flat object of joint angles. Every state owns one; the animator cross-fades all of them with eased weights,
// then passes the blend through a per-joint spring (follow-through), and adds the run cycle on top.
const KEYS = ['py', 'px', 'pyaw', 'pz', 'spx', 'spy', 'spz', 'chx', 'chy', 'chz', 'nkx', 'hdx', 'hdy', 'hdz',
  'shLx', 'shLz', 'shRx', 'shRz', 'elL', 'elR', 'hpLx', 'hpLz', 'hpRx', 'hpRz', 'knL', 'knR', 'anL', 'anR'];
const pose = o => { const p = {}; for (const k of KEYS) p[k] = o[k] || 0; if (o.py === undefined) p.py = .93; return p; };
const POSES = {
  idle: pose({ py: .93, spx: -.03, chx: .02, hdx: -.02, shLz: .1, shRz: .1, elL: .25, elR: .25, hpLz: .03, hpRz: .03 }),
  run: pose({ py: .88, spx: -.1, chx: -.06, hdx: .1, shLz: .12, shRz: .12, elL: 1.35, elR: 1.35, hpLz: .02, hpRz: .02, anL: .0, anR: .0 }),
  windup: pose({ py: .7, spx: -.55, chx: -.2, hdx: .45, shLx: -1.0, shRx: -1.0, shLz: .15, shRz: .15, elL: .35, elR: .35, hpLx: 1.15, hpRx: 1.15, knL: -1.7, knR: -1.7, anL: .5, anR: .5 }),
  land: pose({ py: .72, spx: -.5, chx: -.15, hdx: .4, shLx: -.2, shRx: -.2, shLz: .55, shRz: .55, elL: .7, elR: .7, hpLx: 1.0, hpRx: 1.0, hpLz: .12, hpRz: .12, knL: -1.55, knR: -1.55, anL: .4, anR: .4 }),
  up: pose({ py: .92, spx: -.12, chx: -.1, hdx: .05, shLx: -2.7, shRx: -.4, shLz: .2, shRz: .3, elL: .5, elR: 1.5, hpLx: 1.35, hpRx: -.45, knL: -1.55, knR: -.5, anL: .3, anR: .6 }),
  down: pose({ py: .92, spx: -.05, chx: .0, hdx: .08, shLx: -.9, shRx: -.6, shLz: .85, shRz: .85, elL: .6, elR: .6, hpLx: .55, hpRx: .2, hpLz: .08, hpRz: .08, knL: -.35, knR: -.15, anL: .25, anR: .5 }),
  slide: pose({ py: .3, px: 1.28, spx: -.28, chx: -.55, hdx: .55, shLx: -1.3, shRx: -1.0, shLz: .5, shRz: .8, elL: .2, elR: .3, hpLx: -.05, hpRx: -.1, knL: -.12, knR: -.35, anL: .6, anR: .6 }),
  roll: pose({ py: .58, spx: -1.0, chx: -.7, hdx: .8, shLx: -1.3, shRx: -1.3, shLz: .1, shRz: .1, elL: 1.9, elR: 1.9, hpLx: 2.0, hpRx: 2.0, knL: -2.3, knR: -2.3, anL: .6, anR: .6 }),
  dead: pose({ py: .22, px: 1.45, spx: -.2, chx: -.2, hdx: -.3, shLx: -1.0, shRx: -2.2, shLz: 1.0, shRz: .9, elL: .6, elR: .3, hpLx: .3, hpRx: -.3, hpLz: .35, hpRz: .2, knL: -.6, knR: -1.1 })
};
const W = { idle: 1, run: 0, windup: 0, land: 0, up: 0, down: 0, slide: 0, roll: 0, dead: 0 };
const RATE = { idle: 7, run: 8, windup: 34, land: 22, up: 16, down: 12, slide: 16, roll: 22, dead: 9 };
const cur = {}, vel = {}; for (const k of KEYS) { cur[k] = POSES.idle[k]; vel[k] = 0; }
const A = { phase: 0, t: 0, amp: 0, landW: 0, lean: 0, rollK: 0, pvy: 0, packV: 0, packA: 0, bobY: 0, s: 0, sv: 0, yawLag: 0 };
function kick(s) { if (s < 0) A.landW = Math.min(1, -s * 2.4); }   // landing impulse: briefly blends the soft-knees pose

function animateGajju(dt, mode, P, speed) {
  A.t += dt; if (dt <= 0) { applyPose(P); return; }
  // target weights by state
  const tw = { idle: 0, run: 0, windup: 0, land: 0, up: 0, down: 0, slide: 0, roll: 0, dead: 0 };
  if (mode === 'run') tw.run = 1; else if (mode === 'windup') tw.windup = 1; else if (mode === 'air') { if (P.vy > 1.2) tw.up = 1; else if (P.vy > -3) { tw.up = .35; tw.down = .65; } else tw.down = 1; }
  else if (mode === 'slide') tw.slide = 1; else if (mode === 'roll') tw.roll = 1; else if (mode === 'dead') tw.dead = 1; else tw.idle = 1;
  A.landW = damp(A.landW, 0, 9, dt);
  let sum = 0; for (const k in W) { W[k] = damp(W[k], tw[k], RATE[k], dt); sum += W[k]; }
  tw.land = 0; const lw = A.landW * (mode === 'run' ? 1 : 0);
  // blended static pose
  const tgt = {}; for (const k of KEYS) { let v = 0; for (const n in W) v += POSES[n][k] * W[n]; tgt[k] = v / Math.max(sum, .001); }
  if (lw > 0) for (const k of KEYS) tgt[k] = lerp(tgt[k], POSES.land[k], lw);
  // spring each joint toward the blended target (underdamped a little for follow-through)
  for (const k of KEYS) { const kk = 260, c = 22; vel[k] += ((tgt[k] - cur[k]) * kk - vel[k] * c) * dt; cur[k] += vel[k] * dt; }
  // run cycle
  A.amp = damp(A.amp, W.run / Math.max(sum, .001), 10, dt);
  const f = 2.15 + speed * .047; A.phase += dt * f * Math.PI * 2;
  const ph = A.phase, sw = Math.sin(ph), cs = Math.cos(ph), k = A.amp, big = clamp((speed - 12) / 20, 0, 1);
  const c = {};
  c.hpLx = (sw * (.85 + big * .25) + .12) * k; c.hpRx = (-sw * (.85 + big * .25) + .12) * k;
  c.knL = -(.45 + .65 * (.5 + .5 * Math.sin(ph + 1.9)) + .35 * big) * k; c.knR = -(.45 + .65 * (.5 + .5 * Math.sin(ph + 1.9 + Math.PI)) + .35 * big) * k;
  c.anL = (-(c.hpLx + c.knL) * .35 + .1) * k; c.anR = (-(c.hpRx + c.knR) * .35 + .1) * k;
  c.shLx = -sw * (.9 + big * .2) * k; c.shRx = sw * (.9 + big * .2) * k;
  c.elL = (.12 * Math.sin(ph + 1) - .1) * k; c.elR = (-.12 * Math.sin(ph + 1) - .1) * k;
  c.spy = sw * .2 * k; c.pyaw = -sw * .14 * k; c.hdy = -sw * .1 * k; c.chz = -sw * .03 * k; c.pz = sw * .05 * k; c.hdx = .0; c.py = Math.cos(2 * ph) * .035 * k;
  const v = {}; for (const key of KEYS) v[key] = cur[key] + (c[key] || 0);
  // lane-change lean and turn, with its own smoothing
  A.lean = damp(A.lean, clamp(-P.vx / 30, -.5, .5), 9, dt);
  v.chz += A.lean * .55; v.pz += -A.lean * .35; v.spz += A.lean * .3; v.hdz += -A.lean * .5; v.pyaw += A.lean * 1.2 * (mode === 'run' ? 1 : 0);
  // roll rotation
  A.rollK = mode === 'roll' ? 1 - P.rollT / .5 : 0;
  const rollAng = mode === 'roll' ? -(A.rollK * A.rollK * (3 - 2 * A.rollK)) * Math.PI * 2 : 0;
  // secondary motion: backpack / hair lag vertical acceleration
  const ay = (P.vy - A.pvy) / dt; A.pvy = P.vy;
  A.packV += ((-ay * .004 - A.packA * 120) - A.packV * 9) * dt; A.packA += A.packV * dt;
  A.v = v; A.rollAng = rollAng; applyPose(P);
}
function applyPose(P) {
  const v = A.v; if (!v) return; const J = gj.J;
  J.pelvis.rotation.set(v.px + (A.rollAng || 0), v.pyaw, v.pz);
  J.spine.rotation.set(v.spx, v.spy, v.spz); J.chest.rotation.set(v.chx, v.chy, v.chz); J.neck.rotation.set(v.nkx, 0, 0); J.head.rotation.set(v.hdx, v.hdy, v.hdz);
  J.sh[0].rotation.set(v.shLx, 0, -v.shLz); J.sh[1].rotation.set(v.shRx, 0, v.shRz);
  J.el[0].rotation.set(v.elL, 0, 0); J.el[1].rotation.set(v.elR, 0, 0);
  J.hip[0].rotation.set(v.hpLx, 0, -v.hpLz); J.hip[1].rotation.set(v.hpRx, 0, v.hpRz);
  J.kn[0].rotation.set(v.knL, 0, 0); J.kn[1].rotation.set(v.knR, 0, 0); J.an[0].rotation.set(v.anL, 0, 0); J.an[1].rotation.set(v.anR, 0, 0);
  J.pack.rotation.x = clamp(A.packA, -.35, .35);
  J.pelvis.position.y = v.py; J.pelvis.position.z = 0;
  // ground the feet: lift the pelvis so the lowest sole touches the floor (only for grounded states)
  gj.root.updateMatrixWorld(true);
  const ground = (W.idle + W.run + W.windup + W.land + W.slide + W.dead) / Math.max(1e-3, Object.values(W).reduce((a, b) => a + b, 0));
  const base = gj.root.position.y; let low = 9;
  for (const a of J.an) { _p.set(0, -.075, -.045).applyMatrix4(a.matrixWorld); low = Math.min(low, _p.y - base); }
  if (W.roll < .5 && W.slide < .6 && W.dead < .6) J.pelvis.position.y = v.py - low * ground;
  gj.root.rotation.y = P.turnTo;
  gj.shadow.scale.setScalar(clamp(1 - P.y * .15, .4, 1)); gj.shadow.position.y = .015 - P.y; gj.shadow.material.opacity = clamp(.35 - P.y * .06, .1, .35);
  gj.stars.visible = W.dead > .6; gj.stars.rotation.y = A.t * 4;
}
