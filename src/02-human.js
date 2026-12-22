/* Human: jointed PBR character + blended-pose animation. One instance per person (hero, NPCs, bowler...).
   Costumes are plain civilian clothes: no uniforms, team kits, logos or brands. */
const KEYS = ['py', 'px', 'pyaw', 'pz', 'spx', 'spy', 'spz', 'chx', 'chy', 'chz', 'nkx', 'hdx', 'hdy', 'hdz',
  'shLx', 'shLz', 'shRx', 'shRz', 'elL', 'elR', 'hpLx', 'hpLz', 'hpRx', 'hpRz', 'knL', 'knR', 'anL', 'anR'];
const pose = o => { const p = {}; for (const k of KEYS) p[k] = o[k] || 0; if (o.py === undefined) p.py = .93; return p; };
const POSES = {
  idle: pose({ py: .93, spx: -.03, chx: .02, hdx: -.02, shLz: .1, shRz: .1, elL: .25, elR: .25, hpLz: .03, hpRz: .03 }),
  walk: pose({ py: .91, spx: -.04, chx: -.02, hdx: .03, shLz: .1, shRz: .1, elL: .35, elR: .35, hpLz: .02, hpRz: .02 }),
  run: pose({ py: .88, spx: -.12, chx: -.07, hdx: .1, shLz: .12, shRz: .12, elL: 1.35, elR: 1.35, hpLz: .02, hpRz: .02 }),
  windup: pose({ py: .72, spx: -.5, chx: -.2, hdx: .4, shLx: -.9, shRx: -.9, shLz: .15, shRz: .15, elL: .35, elR: .35, hpLx: 1.1, hpRx: 1.1, knL: -1.6, knR: -1.6, anL: .5, anR: .5 }),
  land: pose({ py: .75, spx: -.45, chx: -.15, hdx: .35, shLx: -.2, shRx: -.2, shLz: .5, shRz: .5, elL: .7, elR: .7, hpLx: .95, hpRx: .95, hpLz: .12, hpRz: .12, knL: -1.45, knR: -1.45, anL: .4, anR: .4 }),
  up: pose({ py: .92, spx: -.12, chx: -.1, hdx: .05, shLx: -2.4, shRx: -.4, shLz: .2, shRz: .3, elL: .5, elR: 1.5, hpLx: 1.3, hpRx: -.4, knL: -1.5, knR: -.5, anL: .3, anR: .6 }),
  down: pose({ py: .92, spx: -.05, hdx: .08, shLx: -.9, shRx: -.6, shLz: .85, shRz: .85, elL: .6, elR: .6, hpLx: .5, hpRx: .2, hpLz: .08, hpRz: .08, knL: -.35, knR: -.15, anL: .25, anR: .5 }),
  // cricket
  stance: pose({ py: .84, spx: -.28, chx: -.1, hdx: .22, hdy: -.55, pyaw: .6, shLx: -.7, shRx: -.8, shLz: .15, shRz: .05, elL: .95, elR: .85, hpLx: .22, hpRx: .12, hpLz: .2, hpRz: .2, knL: -.5, knR: -.45 }),
  bowl: pose({ py: .9, spx: -.15, chx: -.1, hdx: .05, shLx: -1.5, shRx: -2.8, shLz: .35, shRz: .1, elL: .2, elR: .1, hpLx: .5, hpRx: -.3, knL: -.5, knR: -.2 }),
  carry: pose({ py: .91, spx: -.05, chx: -.02, hdx: .04, shLx: -1.0, shRx: -1.0, shLz: -.08, shRz: -.08, elL: 1.15, elR: 1.15 }),
  wave: pose({ py: .93, spx: -.03, shLz: .1, shRx: -.3, shRz: 2.3, elL: .25, elR: .5 }),
};
const RATE = { idle: 7, walk: 8, run: 8, windup: 34, land: 22, up: 16, down: 12, stance: 9, bowl: 18, carry: 8, wave: 8 };
const HUMAN_PRESETS = {
  gudu: { skin: 0xa86f4c, top: 0x2e8a82, trou: 0xb09a70, shoe: 0x8a8f96, hair: 0x17110f, bag: 0x6b4a32 },
  bholu: { skin: 0x8f5a3b, top: 0x7a5fa8, trou: 0xcfc6b0, shoe: 0x4a4038, hair: 0x1c1410, stache: 1 },
  kaka: { skin: 0x9a6a48, top: 0xd8c9a8, trou: 0x6e665a, shoe: 0x3a3430, hair: 0x2a2220, stache: 1, longTop: 1 },
  meena: { skin: 0xb27a55, top: 0xc2185b, trou: 0xc2185b, shoe: 0x5a3a30, hair: 0x1c1410, longTop: 1, long: 1 },
  santu: { skin: 0x7e4f35, top: 0x8a8f6a, trou: 0x39332e, shoe: 0x2f2a26, hair: 0x120d0b },
  bhai: { skin: 0xb98159, top: 0xc9a14a, trou: 0x3b4a6a, shoe: 0x6a6a6a, hair: 0x1a1210, bag: 0xe0e0e0 },
};
let skinNormal = null;
function makeSkinNormal() { // fine pore noise as a normal map (cheap, procedural)
  const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), im = g.createImageData(n, n), h = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) h[i] = Math.random(); const at = (x, y) => h[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = (at(x + 1, y) - at(x - 1, y)) * .6, dy = (at(x, y + 1) - at(x, y - 1)) * .6, i = (y * n + x) * 4; im.data[i] = 128 + dx * 60; im.data[i + 1] = 128 + dy * 60; im.data[i + 2] = 255; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6); return t;
}
class Human {
  constructor(o) {
    o = Object.assign({ skin: 0xa86f4c, top: 0x2e8a82, trou: 0xb09a70, shoe: 0x8a8f96, hair: 0x17110f }, o);
    const mk = (c, r) => T(c, { r: r === undefined ? .9 : r });
    const fab = (c, name) => { const k = 'fab' + c + name; if (matCache[k]) return matCache[k]; const ld = suf => { const t = texLoader.load(ASSET + 'tex/' + name + '_' + suf + '.jpg'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.anisotropy = 4; return t; };
      return (matCache[k] = LOW ? stdMat({ color: c }) : stdMat({ color: c, roughness: 1, normalMap: ld('nor_gl'), roughnessMap: ld('rough'), normalScale: new THREE.Vector2(.9, .9) })); };
    const skin = mk(o.skin, .55), top = fab(o.top, 'cotton_jersey'), trou = fab(o.trou, 'rough_linen'), shoe = mk(o.shoe, .75), sole = mk(0xe8e4dc, .7), hair = mk(o.hair, .45), lip = mk(0x7a3b30, .5), white = mk(0xf4f1ea, .3), dark = mk(0x1a0f0a, .2);
    if (!LOW && !skinNormal) skinNormal = makeSkinNormal(); if (!LOW) skin.normalMap = skinNormal;
    const root = this.root = new THREE.Group(); const J = this.J = {};
    const lathe = (pts, sx, sz, mat, parent, x, y, z) => { const g = new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(q[0], q[1])), LOW ? 10 : 20); g.scale(sx || 1, 1, sz || 1); const m = new THREE.Mesh(g, mat); m.position.set(x || 0, y || 0, z || 0); if (parent) parent.add(m); return m; };
    const limb = (r0, rm, r1, len, mat, parent, x, y, z, sx, sz) => lathe([[0.001, 0], [r0 * .75, -.012], [r0, -.04], [rm, -len * .4], [r1 * 1.05, -len * .85], [r1, -len + .03], [r1 * .6, -len + .006], [0.001, -len]], sx || 1, sz || 1, mat, parent, x, y, z);
    const pelvis = J.pelvis = grp(0, .95, 0, root);
    lathe([[0.001, -.14], [.1, -.13], [.165, -.06], [.175, .02], [.155, .1], [.001, .11]], 1, .72, trou, pelvis);
    if (o.longTop) lathe([[.001, -.34], [.17, -.34], [.185, -.2], [.17, -.05], [.12, .02], [.001, .02]], 1, .76, top, pelvis);
    const spine = J.spine = grp(0, .06, 0, pelvis);
    lathe([[0.001, -.2], [.17, -.2], [.178, -.12], [.15, -.02], [.138, .08], [.135, .17], [.16, .26], [.001, .27]], 1, .72, top, spine);   // hoodie from hem to ribs
    const chest = J.chest = grp(0, .26, 0, spine);
    lathe([[0.001, -.02], [.16, 0], [.195, .1], [.21, .2], [.185, .245], [.1, .28], [.001, .29]], 1.0, .68, top, chest);   // ribcage into shoulders
    sph(top, .05, .045, .07, -.1, .26, .02, chest); sph(top, .05, .045, .07, .1, .26, .02, chest);                       // trapezius slope
    sph(top, .14, .08, .1, 0, .27, .09, chest);                                                                           // bunched hood
    const neck = J.neck = grp(0, .29, 0, chest); lathe([[.046, 0], [.052, .05], [.056, .1]], 1, 1, skin, neck, 0, -.02, 0);
    const head = J.head = grp(0, .1, 0, neck);
    sph(skin, .092, .118, .1, 0, .09, -.004, head);                                     // cranium
    sph(skin, .074, .075, .086, 0, .03, -.025, head);                                    // jaw and cheeks
    sph(skin, .034, .028, .03, 0, -.012, -.075, head);                                   // chin
    sph(skin, .013, .036, .02, 0, .08, -.098, head); sph(skin, .022, .016, .02, 0, .052, -.106, head);   // nose bridge and tip
    sph(skin, .075, .018, .03, 0, .128, -.082, head);                                    // brow ridge
    for (const sd of [-1, 1]) {
      sph(skin, .014, .032, .02, sd * .094, .085, 0, head);                              // ear
      sph(white, .017, .011, .012, sd * .04, .104, -.085, head); sph(mk(0x3a2418, .25), .0095, .0095, .01, sd * .04, .104, -.093, head); sph(dark, .005, .005, .006, sd * .04, .104, -.097, head);
      sph(skin, .022, .007, .016, sd * .04, .113, -.088, head);                          // upper eyelid
      sph(hair, .029, .006, .01, sd * .042, .131, -.088, head);                          // brow
      sph(skin, .03, .028, .022, sd * .05, .028, -.087, head);                           // cheek
    }
    sph(lip, .024, .006, .012, 0, .013, -.088, head); sph(lip, .02, .005, .011, 0, .002, -.087, head);
    if (o.stache) sph(hair, .036, .009, .014, 0, .026, -.097, head);
    sph(hair, .098, .104, .106, 0, .125, .013, head); sph(hair, .1, .05, .09, 0, .175, 0, head);   // hair cap
    sph(hair, .085, .03, .03, .01, .165, -.075, head);                                  // fringe
    if (o.long) { sph(hair, .1, .24, .07, 0, -.005, .075, head); }
    const sh = this.sh = [], el = this.el = [];
    for (const sd of [-1, 1]) {
      const S = grp(sd * .225, .15, 0, chest); sh.push(S); sph(top, .06, .062, .06, 0, 0, 0, S);
      limb(.056, .05, .043, .31, top, S, 0, 0, 0);
      const E = grp(0, -.31, 0, S); el.push(E); sph(top, .045, .045, .045, 0, 0, 0, E);
      limb(.046, .04, .031, .27, o.sleeve === 'short' ? skin : top, E, 0, 0, 0);
      lathe([[.034, -.27], [.036, -.29], [.034, -.3]], 1, 1, o.sleeve === 'short' ? skin : top, E);                  // cuff
      const hand = grp(0, -.3, 0, E); sph(skin, .038, .052, .016, 0, -.045, 0, hand);                                 // palm
      for (let f = 0; f < 4; f++) { const fg = M(new THREE.CapsuleGeometry(.0075, .05 - Math.abs(f - 1.5) * .006, 2, 5), skin, (f - 1.5) * .0125, -.1, -.006, hand); fg.rotation.x = .25; }
      const th = M(new THREE.CapsuleGeometry(.009, .04, 2, 5), skin, sd * -.033, -.065, -.012, hand); th.rotation.z = sd * .5; th.rotation.x = .2;
    }
    const hip = this.hip = [], kn = this.kn = [], an = this.an = [];
    for (const sd of [-1, 1]) {
      const H = grp(sd * .09, -.02, 0, pelvis); hip.push(H); limb(.098, .088, .068, .46, trou, H, 0, 0, 0);
      const K = grp(0, -.45, 0, H); kn.push(K); sph(trou, .067, .067, .067, 0, 0, 0, K); limb(.07, .066, .043, .43, trou, K, 0, -.01, 0);
      lathe([[.05, -.4], [.06, -.43], [.055, -.45]], 1, 1, trou, K);                                                   // trouser hem
      const A = grp(0, -.44, 0, K); an.push(A);
      sph(shoe, .054, .05, .13, 0, -.035, -.045, A); sph(sole, .058, .02, .137, 0, -.075, -.045, A); sph(shoe, .05, .06, .06, 0, -.012, .022, A); sph(mk(0xdad7d0, .6), .056, .034, .06, 0, -.045, -.1, A);
    }
    if (o.bag) {
      const pack = J.pack = grp(0, .08, .15, chest); const bp = M(new THREE.CapsuleGeometry(.1, .2, ...CAPSEG), mk(o.bag, .85), 0, 0, 0, pack); bp.scale.set(1.1, 1, .6);
      sph(mk(o.bag, .8), .11, .05, .06, 0, .13, .03, pack);
      for (const sd of [-1, 1]) { const st = M(G_BOX, mk(0x3a2a1e, .9), 0, 0, 0, chest); st.scale.set(.032, .3, .02); st.position.set(sd * .1, .14, .125); st.rotation.x = -.15; }
    } else J.pack = grp(0, 0, 0, chest);
    const sh2 = this.shadow = new THREE.Mesh(new THREE.CircleGeometry(.5, 24), new THREE.MeshBasicMaterial({ color: 0x1a0d10, transparent: true, opacity: .3, depthWrite: false }));
    sh2.rotation.x = -Math.PI / 2; sh2.position.y = .015; sh2.renderOrder = 1; root.add(sh2);
    const mergeLocal = grpN => {
      const by = new Map(); for (const ch of grpN.children.slice()) if (ch.isMesh && ch !== sh2 && !ch.children.length) { const k = ch.material.uuid; if (!by.has(k)) by.set(k, []); by.get(k).push(ch); }
      for (const [, list] of by) { if (list.length < 2) continue; const geos = list.map(m => { m.updateMatrix(); let g = m.geometry.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); g.applyMatrix4(m.matrix); return g; });
        const mg = mergeGeometries(geos, false); if (!mg) continue; const nm = new THREE.Mesh(mg, list[0].material); grpN.add(nm); list.forEach(m => { grpN.remove(m); }); }
    };
    root.traverse(g => { if (g.isGroup || g === root) mergeLocal(g); });
    root.traverse(m => { if (m.isMesh && m !== sh2) { m.castShadow = !LOW; } });
    this.W = {}; for (const k in POSES) this.W[k] = k === 'idle' ? 1 : 0;
    this.cur = {}; this.vel = {}; for (const k of KEYS) { this.cur[k] = POSES.idle[k]; this.vel[k] = 0; }
    this.A = { phase: Math.random() * 6, t: Math.random() * 9, amp: 0, landW: 0, lean: 0, pvy: 0, packV: 0, packA: 0, ri: 0 };
    this.v = null;
  }
  kick(s) { if (s < 0) this.A.landW = Math.min(1, -s * 2.4); }
  handR() { return this.el[1]; }
  // mode: idle | walk | run | windup | air | stance | bowl | carry | wave.  P: {vy,y,vx(lat),lean}. extra: per-joint additive deltas
  animate(dt, mode, P, speed, extra) {
    const A = this.A, W = this.W, cur = this.cur, vel = this.vel; A.t += dt; P = P || {}; speed = speed || 0;
    if (dt > 0) {
      const tw = {}; for (const k in W) tw[k] = 0;
      const air = mode === 'air'; const vy = P.vy || 0;
      if (mode === 'walk' || mode === 'run') { const ri = clamp((speed - 2.2) / 3.2, 0, 1); tw.walk = 1 - ri; tw.run = ri; }
      else if (air) { if (vy > 1.2) tw.up = 1; else if (vy > -3) { tw.up = .35; tw.down = .65; } else tw.down = 1; }
      else tw[mode] = 1;
      let sum = 0; A.landW = damp(A.landW, 0, 9, dt);
      for (const k in W) { W[k] = damp(W[k], tw[k] || 0, RATE[k] || 10, dt); sum += W[k]; }
      const tgt = {}; for (const k of KEYS) { let v = 0; for (const n in W) v += POSES[n][k] * W[n]; tgt[k] = v / Math.max(sum, .001); }
      const lw = A.landW; if (lw > 0) for (const k of KEYS) tgt[k] = lerp(tgt[k], POSES.land[k], lw);
      for (const k of KEYS) { vel[k] += ((tgt[k] - cur[k]) * 260 - vel[k] * 22) * dt; cur[k] += vel[k] * dt; }
      A.ri = damp(A.ri, (mode === 'walk' || mode === 'run') ? clamp((speed - 2.2) / 3.2, 0, 1) : 0, 8, dt);
      const loco = (W.walk + W.run) / Math.max(sum, .001); A.amp = damp(A.amp, (mode === 'walk' || mode === 'run') ? 1 : 0, 9, dt);
      const f = .4 + speed * .36; A.phase += dt * f * Math.PI * 2;
    }
    const ph = A.phase, sw = Math.sin(ph), k = A.amp, ri = A.ri, big = clamp((speed - 5) / 3, 0, 1);
    const sp = clamp(speed / 1.4, 0, 1), swing = lerp(.38 * sp, .95 + big * .2, ri), c = {};
    c.hpLx = (sw * swing + lerp(0, .12, ri)) * k; c.hpRx = (-sw * swing + lerp(0, .12, ri)) * k;
    const kneeBase = lerp(.12, .45, ri), kneeAmp = lerp(.5, .65, ri) + .3 * big;
    c.knL = -(kneeBase + kneeAmp * (.5 + .5 * Math.sin(ph + 1.9))) * k; c.knR = -(kneeBase + kneeAmp * (.5 + .5 * Math.sin(ph + 1.9 + Math.PI))) * k;
    c.anL = (-(c.hpLx + c.knL) * .35 + .06) * k; c.anR = (-(c.hpRx + c.knR) * .35 + .06) * k;
    const armS = lerp(.32 * sp, .95 + big * .2, ri);
    if (!(extra && extra.holdArms)) { c.shLx = -sw * armS * k; c.shRx = sw * armS * k; c.elL = (.1 * Math.sin(ph + 1) - .05) * k * ri; c.elR = (-.1 * Math.sin(ph + 1) - .05) * k * ri; }
    c.spy = sw * lerp(.06, .2, ri) * k; c.pyaw = -sw * lerp(.05, .14, ri) * k; c.hdy = -sw * .08 * k; c.chz = -sw * .03 * k; c.pz = sw * .04 * k; c.py = Math.cos(2 * ph) * lerp(.012, .035, ri) * k;
    const v = {}; for (const key of KEYS) v[key] = cur[key] + (c[key] || 0);
    A.lean = damp(A.lean, clamp(P.lean || 0, -.5, .5), 9, dt || .016);
    v.chz += A.lean * .55; v.pz += -A.lean * .35; v.spz += A.lean * .3; v.hdz += -A.lean * .5;
    if (extra) for (const key in extra) if (key in v) v[key] += extra[key];
    const ay = ((P.vy || 0) - A.pvy) / Math.max(dt, 1e-3); A.pvy = P.vy || 0;
    A.packV += ((-ay * .004 - A.packA * 120) - A.packV * 9) * (dt || 0); A.packA += A.packV * (dt || 0);
    this.v = v; this.apply(P);
  }
  apply(P) {
    const v = this.v, J = this.J, W = this.W; if (!v) return;
    J.pelvis.rotation.set(v.px, v.pyaw, v.pz); J.spine.rotation.set(v.spx, v.spy, v.spz); J.chest.rotation.set(v.chx, v.chy, v.chz); J.neck.rotation.set(v.nkx, 0, 0); J.head.rotation.set(v.hdx, v.hdy, v.hdz);
    this.sh[0].rotation.set(v.shLx, 0, -v.shLz); this.sh[1].rotation.set(v.shRx, 0, v.shRz); this.el[0].rotation.set(v.elL, 0, 0); this.el[1].rotation.set(v.elR, 0, 0);
    this.hip[0].rotation.set(v.hpLx, 0, -v.hpLz); this.hip[1].rotation.set(v.hpRx, 0, v.hpRz); this.kn[0].rotation.set(v.knL, 0, 0); this.kn[1].rotation.set(v.knR, 0, 0); this.an[0].rotation.set(v.anL, 0, 0); this.an[1].rotation.set(v.anR, 0, 0);
    J.pack.rotation.x = clamp(this.A.packA, -.35, .35);
    J.pelvis.position.y = v.py;
    // plant the feet: lift the pelvis until the lowest sole is on the floor (grounded states only)
    this.root.updateMatrixWorld(true);
    let air = W.up + W.down; const tot = Object.values(W).reduce((a, b) => a + b, 0) || 1; const ground = 1 - air / tot;
    let low = 9; const base = this.root.position.y;
    for (const a of this.an) { _p.set(0, -.075, -.045).applyMatrix4(a.matrixWorld); low = Math.min(low, _p.y - base); }
    J.pelvis.position.y = v.py - low * ground;
    this.shadow.position.y = .015 - (P.y || 0); this.shadow.scale.setScalar(clamp(1 - (P.y || 0) * .15, .4, 1));
  }
}
