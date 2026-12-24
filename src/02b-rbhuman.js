/* Realistic people: Microsoft Rocketbox avatars (MIT) played with Rocketbox motion-capture clips through an AnimationMixer.
   RBHuman mirrors the small interface of the procedural Human (root, animate, kick, handR, J.chest, A.phase) so the game can swap one for the other. */
const RB = {
  ok: false, av: {}, clips: {}, tex: {}, V: { walk: 1.49, jog: 3.07, sprint: 5.86 },
  ids: { gudu: 'Male_Adult_17', bhai: 'Male_Adult_07', santu: 'Male_Adult_08', bholu: 'Male_Adult_05', kaka: 'Male_Adult_14', meena: 'Female_Adult_11', ritu: 'Female_Adult_03' },
};
if (!LOW) Object.assign(RB.ids, { mohan: 'Male_Adult_13', vicky: 'Male_Adult_06', arjun: 'Male_Adult_02', neha: 'Female_Adult_05', kavya: 'Female_Adult_09' }); // more faces for the crowd; Low keeps to seven people to save memory
RB.animals = ['Cow_Brown_01', 'Cow_Black_01', 'Dog_Beagle_01', 'Goat_White_01'];
RB.cleanGeo = function (geo, mw) { // un-quantize / de-interleave Meshopt attributes, bake the node matrix in, keep only what the world baker can merge
  if (geo.attributes.color_1) geo.setAttribute('color', geo.attributes.color_1);
  for (const k of Object.keys(geo.attributes)) { const a = geo.attributes[k]; if (!['position', 'normal', 'uv', 'color'].includes(k)) { geo.deleteAttribute(k); continue; } const n = k === 'color' ? 3 : a.itemSize, f = new Float32Array(a.count * n);
    for (let i = 0; i < a.count; i++) for (let j = 0; j < n; j++) f[i * n + j] = [a.getX, a.getY, a.getZ][j].call(a, i); geo.setAttribute(k, new THREE.BufferAttribute(f, n)); }
  geo.applyMatrix4(mw); return geo;
};
RB.load = function () {
  const dir = ASSET + 'people/', gl = new GLTFLoader(), tl = new THREE.TextureLoader();
  const pgl = u => new Promise((res, rej) => gl.load(dir + u, res, undefined, rej));
  const ptex = (u, srgb) => RB.tex[u] || (RB.tex[u] = new Promise((res, rej) => tl.load(dir + u, t => { if (LOW && !u.includes(RB.ids.gudu)) t.image = shrink(t.image, .5); t.flipY = false; t.anisotropy = LOW ? 1 : 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; res(t); }, undefined, rej)));
  const jobs = [];
  for (const n of ['idle', 'walk', 'jog', 'sprint']) jobs.push(pgl('clip_' + n + '.glb').then(g => { RB.clips[n] = RB.prepClip(g.animations[0]); }));
  for (const id of new Set(Object.values(RB.ids))) jobs.push(pgl((LOW && id !== RB.ids.gudu ? 'lo/' : '') + id + '.glb').then(async g => {
    const [bc, hc, bn, hn] = await Promise.all([ptex((LOW || MED ? 'lo/' : '') + id + '_body_color.jpg', 1), ptex((LOW || MED ? 'lo/' : '') + id + '_head_color.jpg', 1), LOW ? null : ptex((MED ? 'lo/' : '') + id + '_body_normal.jpg').catch(() => null), LOW ? null : ptex((MED ? 'lo/' : '') + id + '_head_normal.jpg').catch(() => null)]);
    const mk = (map, nm) => LOW ? new THREE.MeshLambertMaterial({ map }) : new THREE.MeshStandardMaterial({ map, normalMap: nm, normalScale: new THREE.Vector2(.8, .8), roughness: .62, metalness: 0 });
    g.mats = { body: mk(bc, bn), head: mk(hc, hn) }; RB.av[id] = g;
  }));
  for (const n of RB.animals) jobs.push(pgl(n + '.glb').then(async g => { const t = await ptex(n + '_color.jpg', 1); const m = LOW ? new THREE.MeshLambertMaterial({ map: t }) : new THREE.MeshStandardMaterial({ map: t, roughness: .85, metalness: 0 }); g.mat = m; RB.av[n] = g; }).catch(e => console.warn('animal skipped', n, e)));  // a missing animal must never knock out the humans
  // Blender-made chai stall: vertex-colour albedo + one baked AO texture, Meshopt-compressed; optional, falls back to the procedural stall
  if (!/[?&]oldstall/.test(location.search)) { const mg = new GLTFLoader(); mg.setMeshoptDecoder(MeshoptDecoder); RB.chai = {};
    jobs.push(new Promise((res, rej) => mg.load(ASSET + 'chai_stall.glb', res, undefined, rej)).then(async g => {
      const ao = await new Promise((res, rej) => tl.load(ASSET + 'chai_ao.jpg', res, undefined, rej)); ao.flipY = false; ao.colorSpace = THREE.SRGBColorSpace; ao.anisotropy = LOW ? 1 : 4;
      const geos = []; g.scene.updateMatrixWorld(true);
      g.scene.traverse(o => { if (!o.isMesh) return; const geo = o.geometry, mw = o.matrixWorld.clone(); if (geo.attributes.color_1) geo.setAttribute('color', geo.attributes.color_1); // Blender exports its default white set as COLOR_0 and ours as COLOR_1
        // meshopt quantization keeps the dequantize scale on the node: un-quantize and bake it in so the world baker can merge the geometry
        for (const k of Object.keys(geo.attributes)) { const a = geo.attributes[k]; if (!['position', 'normal', 'uv', 'color'].includes(k)) { geo.deleteAttribute(k); continue; } const n = k === 'color' ? 3 : a.itemSize, f = new Float32Array(a.count * n);
          for (let i = 0; i < a.count; i++) for (let j = 0; j < n; j++) f[i * n + j] = [a.getX, a.getY, a.getZ][j].call(a, i); geo.setAttribute(k, new THREE.BufferAttribute(f, n)); }
        geo.applyMatrix4(mw); geos.push(geo); });
      const mk = o => LOW ? new THREE.MeshLambertMaterial(o) : new THREE.MeshStandardMaterial(Object.assign({ roughness: .85, metalness: 0 }, o));
      RB.chai.body = { geo: geos[0], mat: mk({ map: ao, vertexColors: true }) };
      RB.chai.tarp = { geo: geos[1], mats: [0x2f6fb0, 0xd9702a, 0x2e8a5a, 0xb8372c].map(c => mk({ map: ao, vertexColors: false, color: c, side: THREE.DoubleSide })) }; }).catch(e => { console.warn('chai load failed', e); RB.chai = null; })); }
  // Blender-made auto-rickshaws (yellow and green variants): vertex colours + baked AO, glass as its own transparent mesh
  RB.veh = {};
  return Promise.all(jobs).then(() => { RB.ok = true; }).catch(e => { console.warn('RB load failed', e); RB.ok = false; });
};
RB.loadRick = function () { // only fetched when the real auto-rickshaw model could not be loaded
  const tl = new THREE.TextureLoader(), jobs = [];
  for (const v of ['yellow', 'green']) { const vg = new GLTFLoader(); vg.setMeshoptDecoder(MeshoptDecoder);
    jobs.push(new Promise((res, rej) => vg.load(ASSET + 'rick_' + v + '.glb', res, undefined, rej)).then(async g => {
      const ao = await new Promise((res, rej) => tl.load(ASSET + 'rick_ao_' + v + '.jpg', res, undefined, rej)); ao.flipY = false; ao.colorSpace = THREE.SRGBColorSpace; ao.anisotropy = LOW ? 1 : 4;
      const parts = {}; g.scene.updateMatrixWorld(true);
      g.scene.traverse(o => { if (o.isMesh) parts[o.name.startsWith('glass') ? 'glass' : 'body'] = RB.cleanGeo(o.geometry, o.matrixWorld); });
      const mk = o => LOW ? new THREE.MeshLambertMaterial(o) : new THREE.MeshStandardMaterial(Object.assign({ roughness: .5, metalness: 0 }, o));
      RB.veh[v] = { body: parts.body, glass: parts.glass, bodyMat: mk({ map: ao, vertexColors: true }), glassMat: mk({ color: 0xbcd8e4, transparent: true, opacity: .38, depthWrite: false, side: THREE.DoubleSide }) }; }).catch(e => { console.warn('rickshaw load failed', e); delete RB.veh[v]; })); }
  return Promise.all(jobs);
};
// the same clothes in a few washes, so two people with one body don't look like twins. The picture is shared
RB.WASH = [0xffffff, 0xc9d6ee, 0xf0d2bc, 0xc6d6bc, 0xb4b0bc]; RB.dress = function (src, look) { const i = look === undefined ? 0 : look % 5; if (!i) return src.mats.body; const w = src.mats.wash = src.mats.wash || {}; if (!w[i]) { w[i] = src.mats.body.clone(); w[i].color.setHex(RB.WASH[i]); } return w[i]; };
RB.bound = function (o) { // a roomy sphere round the standing body, so people outside the view are not drawn (the engine's own test ignores the pose)
  o.skeleton.update(); o.computeBoundingSphere(); o.boundingSphere.radius *= 1.7; o.frustumCulled = true;
};
RB.bag = function () { // insulated delivery backpack: soft rounded box, fabric + piping + zip drawn on canvas, front pocket and carry handle
  const round = (w, h, d, r) => { const g = new THREE.BoxGeometry(w, h, d, 8, 8, 6), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3(), L = [w / 2 - r, h / 2 - r, d / 2 - r];
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(Math.max(-L[0], Math.min(L[0], v.x)), Math.max(-L[1], Math.min(L[1], v.y)), Math.max(-L[2], Math.min(L[2], v.z))); v.sub(c); if (v.lengthSq() > 0) v.normalize().multiplyScalar(r); v.add(c); v.z += v.z > 0 ? .012 * Math.cos(v.x / w * Math.PI) * Math.cos(v.y / h * Math.PI) : 0; p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; };
  const draw = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#b8401c'; x.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) { x.fillStyle = y % 4 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.035)'; x.fillRect(0, y, w, 1); } for (let q = 0; q < 260; q++) { x.fillStyle = q % 3 ? 'rgba(40,20,10,.05)' : 'rgba(255,225,190,.05)'; x.beginPath(); x.arc(hash(q) * w, hash(q + 9.3) * h, 3 + hash(q * 2.1) * 20, 0, 7); x.fill(); }
    fn(x); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = LOW ? 1 : 8; return stdMat({ map: t, roughness: .88 }); };
  const stitch = (x, a, b, w, h) => { x.strokeStyle = '#1c1a1c'; x.lineWidth = 9; x.strokeRect(a, b, w, h); x.strokeStyle = 'rgba(255,220,190,.55)'; x.lineWidth = 1.5; x.setLineDash([6, 4]); x.strokeRect(a + 9, b + 9, w - 18, h - 18); x.setLineDash([]); };
  const body = draw(256, 300, x => { stitch(x, 8, 8, 240, 284); x.fillStyle = '#2a2628'; x.fillRect(12, 74, 232, 9); x.fillStyle = '#a8a29a'; for (let i = 14; i < 242; i += 5) x.fillRect(i, 77, 2.5, 3); x.fillStyle = '#d8d6cc'; x.fillRect(12, 92, 232, 10); x.fillStyle = '#f4e8d4'; x.font = 'bold 26px Arial'; x.textAlign = 'center'; x.fillText('ZipDabba', 128, 52); });
  const pocket = draw(220, 150, x => { stitch(x, 6, 6, 208, 138); x.fillStyle = '#2a2628'; x.fillRect(12, 28, 196, 8); x.fillStyle = '#c8c2b8'; x.fillRect(168, 30, 7, 20); });
  const g = new THREE.Group(), add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = !LOW; g.add(o); return o; }, k = T(0x1d1b1d, { r: .9 });
  add(round(.31, .38, .16, .04), body, 0, 0, 0); add(round(.25, .15, .05, .022), pocket, 0, -.09, .085);
  const strap = [new THREE.TorusGeometry(.035, .008, 6, 12, Math.PI).scale(1, .9, 1).translate(0, .185, -.03)];
  for (const s of [-1, 1]) strap.push(new THREE.TorusGeometry(.13, .017, 6, 14, Math.PI * .95).scale(.6, 1.05, 1.5).rotateY(Math.PI / 2).translate(s * .105, .03, -.1));
  add(mergeGeometries(strap), k, 0, 0, 0); // handle and straps in one piece
  return g;
};
RB.blob = function () { if (RB._b) return RB._b; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(0,0,0,.9)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (RB._b = new THREE.CanvasTexture(c)); };
RB.prepClip = function (clip) { // keep the hip height, drop the forward root motion (the game moves the body)
  for (const t of clip.tracks) if (t.name === 'Bip01.position') { const v = t.values; for (let i = 3; i < v.length; i += 3) { v[i] = v[0]; v[i + 2] = v[2]; } }
  clip.tracks = clip.tracks.filter(t => !/Footsteps|ExposeTransform|MotionExtraction/.test(t.name));
  return clip;
};
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _v5 = new THREE.Vector3(), _v6 = new THREE.Vector3(), _v7 = new THREE.Vector3();
const _rq = new THREE.Quaternion(), _rq2 = new THREE.Quaternion(), _ra = new THREE.Vector3(), _qa = new THREE.Quaternion(), _qp = new THREE.Quaternion(), _qd = new THREE.Quaternion();
class RBHuman {
  constructor(key, look) {
    const id = RB.ids[key] || RB.ids.bhai, src = RB.av[id];
    this.key = key; const root = this.root = new THREE.Group(); const model = this.model = SkeletonUtils.clone(src.scene); root.add(model);
    model.rotation.y = Math.PI; // Rocketbox faces +Z; the game faces -Z
    const cards = []; model.traverse(o => { if (o.isSkinnedMesh && /opacity/i.test(o.material.name)) cards.push(o); }); cards.forEach(o => o.removeFromParent());   // loose hair strands need a see-through picture we don't load
    this.bone = {}; model.traverse(o => {
      if (o.isBone) this.bone[o.name] = o;
      if (o.isSkinnedMesh) { RB.bound(o); o.castShadow = !LOW; o.receiveShadow = !LOW; const nm = (o.material.name || '').toLowerCase(); o.material = nm.includes('head') ? src.mats.head : RB.dress(src, look); }
    });
    const b = n => this.bone[THREE.PropertyBinding.sanitizeNodeName('Bip01 ' + n)];
    this.B = { pelvis: b('Pelvis'), spine: b('Spine'), spine1: b('Spine1'), spine2: b('Spine2'), neck: b('Neck'), head: b('Head'), uaL: b('L UpperArm'), uaR: b('R UpperArm'), faL: b('L Forearm'), faR: b('R Forearm'), haL: b('L Hand'), haR: b('R Hand'), thL: b('L Thigh'), thR: b('R Thigh'), caL: b('L Calf'), caR: b('R Calf') };
    this.mix = new THREE.AnimationMixer(model); this.act = {}; this.w = { idle: 1, walk: 0, jog: 0, sprint: 0 };
    for (const n of ['idle', 'walk', 'jog', 'sprint']) { const a = this.act[n] = this.mix.clipAction(RB.clips[n]); a.play(); a.setEffectiveWeight(n === 'idle' ? 1 : 0); a.time = Math.random() * RB.clips[n].duration; }
    this.mix.timeScale = 1;
    // hand-held items sit in a holder that follows the right hand
    this.hold = new THREE.Group(); this.B.haR.add(this.hold); this.holdTilt = 0;
    this.chest = this.J = { chest: new THREE.Group() }; root.add(this.J.chest);
    if (key === 'gudu') { const bag = RB.bag(); bag.position.set(0, -.05, .17); this.J.chest.add(bag); }
    const sh = this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: RB.blob(), transparent: true, opacity: LOW ? .55 : .4, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = .02; sh.renderOrder = 1; root.add(sh);
    this.A = { phase: Math.random() * 6, t: 0, landW: 0, bw: 0, lean: 0 };
    this._calib();
  }
  _calib() { // orient the holder so an item hangs straight down in the idle pose
    this.mix.update(0); this.root.updateMatrixWorld(true);
    _rq.copy(this.B.haR.getWorldQuaternion(_rq2)).invert(); this.root.getWorldQuaternion(_rq2); this.hold.quaternion.copy(_rq).multiply(_rq2); this.holdBase = this.hold.quaternion.clone(); this.hold.position.set(0, 0, 0);
  }
  kick(s) { if (s < 0) this.A.landW = Math.min(1, -s * 2.4); }
  handR() { return this.hold; }
  // rotate a bone about an axis given in the character's frame (x right, y up, -z forward), whatever the bone's own axes are
  rot(bone, ax, ay, az, ang) {
    if (!bone || Math.abs(ang) < 1e-4) return;
    _qa.copy(this.model.quaternion).invert(); _ra.set(ax, ay, az).applyQuaternion(_qa); _qd.setFromAxisAngle(_ra, ang); // delta, in model space
    bone.parent.getWorldQuaternion(_qp); this.model.getWorldQuaternion(_qa).invert(); _qp.premultiply(_qa); // parent orientation in model space
    _qa.copy(_qp).invert(); bone.quaternion.premultiply(_qp).premultiply(_qd).premultiply(_qa);
  }
  // two-bone reach: bend the elbow and swing the shoulder so the hand lands on a world-space target (used so both hands stay on the bat)
  reach(up, fo, ha, T) {
    const S = _v1, E = _v2, H = _v3; up.getWorldPosition(S); fo.getWorldPosition(E); ha.getWorldPosition(H);
    const l1 = S.distanceTo(E), l2 = E.distanceTo(H), d = clamp(S.distanceTo(T), .06, l1 + l2 - .002);
    this.root.getWorldQuaternion(_qa).invert();
    const phi0 = Math.acos(clamp(_v4.copy(S).sub(E).normalize().dot(_v5.copy(H).sub(E).normalize()), -1, 1)), phi = Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1));
    _v4.copy(E).sub(S); _v5.copy(H).sub(E); _v6.crossVectors(_v4, _v5); if (_v6.lengthSq() < 1e-6) _v6.set(0, 1, 0).cross(_v4); _v6.normalize().applyQuaternion(_qa);
    this.rot(fo, _v6.x, _v6.y, _v6.z, phi0 - phi);
    ha.getWorldPosition(H); _v4.copy(H).sub(S).normalize(); _v5.copy(T).sub(S).normalize(); _v6.crossVectors(_v4, _v5);
    const sl = _v6.length(); if (sl < 1e-5) return; const ang = Math.atan2(sl, _v4.dot(_v5)); _v6.normalize().applyQuaternion(_qa.copy(_qa)); // _qa still the inverse root rotation
    this.rot(up, _v6.x, _v6.y, _v6.z, ang);
  }
  fwd(bone, a) { this.rot(bone, 1, 0, 0, a); }   // swing forward (rotation about the character's right axis)
  animate(dt, mode, P, speed, ex) {
    const A = this.A, w = this.w; P = P || {}; A.t += dt; ex = ex || null; speed = speed || 0;
    const moving = mode === 'walk' || mode === 'run' || mode === 'air', s = (mode === 'idle' || !moving) ? 0 : speed, V = RB.V;
    const tw = { idle: 0, walk: 0, jog: 0, sprint: 0 };
    if (s < V.walk) { tw.walk = s / V.walk; tw.idle = 1 - tw.walk; } else if (s < V.jog) { const u = (s - V.walk) / (V.jog - V.walk); tw.walk = 1 - u; tw.jog = u; } else if (s < V.sprint) { const u = (s - V.jog) / (V.sprint - V.jog); tw.jog = 1 - u; tw.sprint = u; } else tw.sprint = 1;
    let main = 'idle', mx = 0;
    for (const n in w) { w[n] += (tw[n] - w[n]) * (1 - Math.exp(-12 * dt)); const a = this.act[n]; a.setEffectiveWeight(w[n]); a.timeScale = n === 'idle' ? 1 : clamp(s / V[n], .55, 1.6); if (n !== 'idle' && w[n] > mx) { mx = w[n]; main = n; } }
    this.mix.update(dt);
    if (mx > .05) A.phase = (this.act[main].time / RB.clips[main].duration) * Math.PI * 2; else A.phase += dt * 1.5;
    const B = this.B; A.landW *= Math.exp(-7 * dt);
    // --- additive pose layers on top of the mocap ---
    const air = mode === 'air', yw = P.vy || 0;
    if (air) { const up = clamp(yw / 5, -1, 1); this.fwd(B.thL, .55 + .15 * up); this.fwd(B.thR, -.1); this.fwd(B.caL, -.9); this.fwd(B.caR, -.55); this.fwd(B.uaL, -.5); this.fwd(B.uaR, .5); }
    if (A.landW > .02) { const l = A.landW; this.fwd(B.thL, .5 * l); this.fwd(B.thR, .5 * l); this.fwd(B.caL, -.9 * l); this.fwd(B.caR, -.9 * l); this.fwd(B.spine, -.25 * l); }
    let crouch = 0; // set below by poses that bend the knees
    const hold = mode === 'stance' || mode === 'windup' || mode === 'bowl' || mode === 'wave' || (ex && ex.holdArms);
    let ho = 0; // 1 when the arms are posed by hand
    if (ex && ex.holdArms) { this.fwd(B.uaL, 1.0); this.fwd(B.uaR, 1.0); this.fwd(B.faL, 1.0); this.fwd(B.faR, 1.0); ho = 1; }
    this.gripL = (mode === 'stance' || mode === 'windup'); this.holdTilt = this.gripL ? -.9 : 0; if (mode === 'stance') { this.fwd(B.uaL, .38); this.fwd(B.uaR, .38); this.fwd(B.faL, .8); this.fwd(B.faR, .8); this.fwd(B.thL, .38); this.fwd(B.thR, .38); this.fwd(B.caL, -.62); this.fwd(B.caR, -.62); crouch = .085; this.rot(B.uaL, 0, 0, 1, .42); this.rot(B.uaR, 0, 0, -1, .42); this.fwd(B.spine, -.2); ho = 1; }
    if (mode === 'bowl') { A.bw = Math.min(1, A.bw + dt * 2.2); const b = A.bw; this.fwd(B.uaR, 3.0 * b); this.fwd(B.uaL, -.4 * b); this.rot(B.spine1, 0, 1, 0, -.35 * b); }
    else A.bw = 0;
    if (mode === 'wave') { this.rot(B.uaR, 0, 0, 1, 2.5); this.fwd(B.faR, .7 + Math.sin(A.t * 9) * .45); }
    if (ex) {
      if (ex.pyaw) this.rot(B.pelvis, 0, 1, 0, -ex.pyaw); if (ex.spy) this.rot(B.spine1, 0, 1, 0, -ex.spy); if (ex.hdy) this.rot(B.head, 0, 1, 0, -ex.hdy);
      if (ex.spx) this.fwd(B.spine, -ex.spx);
      if (!ex.holdArms) { if (ex.shLx) this.fwd(B.uaL, -ex.shLx); if (ex.shRx) this.fwd(B.uaR, -ex.shRx); }
    }
    this.model.position.y = -.16 * A.landW - crouch;
    if (this.gripL) { this.hold.quaternion.copy(this.holdBase); this.hold.rotateX(this.holdTilt); this.hold.updateWorldMatrix(true, false); _v7.set(0, .13, 0); this.hold.localToWorld(_v7); this.reach(B.uaL, B.faL, B.haL, _v7); }
    // lean into turns
    A.lean += ((P.lean || 0) - A.lean) * (1 - Math.exp(-8 * dt)); this.model.rotation.z = -A.lean * .5;
    // item holder follows the hand; tilt keeps a bat angled sensibly
    this.hold.quaternion.copy(this.holdBase); this.hold.rotateX(this.holdTilt);
    // chest anchor for carried parcels
    this.root.updateMatrixWorld(true); B.spine2.getWorldPosition(_ra); this.root.worldToLocal(_ra); this.J.chest.position.copy(_ra);
    this.shadow.position.y = .02 - (P.y || 0); this.shadow.scale.setScalar(clamp(1 - (P.y || 0) * .15, .4, 1));
  }
}
function makeHuman(key) { return RB.ok ? new RBHuman(key) : new Human(HUMAN_PRESETS[key] || HUMAN_PRESETS.bhai); }

function makeAnimal(name, x, z, rot, scale) {
  const g = RB.av[name]; if (!g) return null; const o = SkeletonUtils.clone(g.scene); const wrap = new THREE.Group(); wrap.add(o); o.rotation.y = Math.PI;
  o.traverse(c => { if (c.isSkinnedMesh) { c.material = g.mat; RB.bound(c); c.castShadow = !LOW; c.receiveShadow = !LOW; } });
  wrap.position.set(x, groundY(x, z), z); wrap.rotation.y = rot; wrap.scale.setScalar(scale || 1); scene.add(wrap); nearObj(wrap, LOW ? 42 : 90); return wrap;
}
