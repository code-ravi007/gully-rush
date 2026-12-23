/* Every vehicle of the city: size, handling, seat and paint. Shapes come from tools/vehicles (make.py, pack.sh); each one is a single mesh with one picture,
   plus two lighter shapes for further away, and is only downloaded when the first one of its kind is about to appear. */
const VEH = (() => {
  // len, wid: metres. cam, eye: how much further back and higher the camera sits. sides: the paint jobs [body, roof]. big: main roads only. ride: driver sits astride and in the open
  const SPEC = {
    tuk: { name: 'Auto-rickshaw', len: 2.7, wid: 1.3, vmax: 8.5, acc: 5.5, turn: 1.7, seat: [.72, -.02], far: 1 },
    scooter: { name: 'Scooter', len: 1.8, wid: .6, vmax: 11, acc: 6.5, turn: 1.9, lean: .3, seat: [.84, .16], ride: 1, far: .6 },
    bike: { name: 'Motorcycle', len: 1.95, wid: .7, vmax: 15, acc: 8, turn: 1.7, lean: .42, seat: [.86, .2], ride: 1, far: .6 },
    maruti: { name: 'Small hatchback', len: 3.34, wid: 1.45, vmax: 15, acc: 7, turn: 1.35, cam: 1.2, eye: .2, sides: [[0xffffff], [0xb3201c], [0x9fb4c4], [0x24406e]], far: 1 },
    ambassador: { name: 'Old sedan', len: 4.32, wid: 1.7, vmax: 13, acc: 5.5, turn: 1.15, cam: 1.8, eye: .3, sides: [[0x1b1b1e, 0xf0b81c], [0xf4f2ea], [0x1b1b1e, 0xf0b81c], [0xd9cfae]], far: 1 },
    truck: { name: 'Goods truck', len: 7.79, wid: 2.5, vmax: 10, acc: 3.6, turn: .7, cam: 5, eye: 1.4, big: 1, far: 1.5 },
    bus: { name: 'City bus', len: 10.3, wid: 2.55, vmax: 11, acc: 3.4, turn: .55, cam: 6.5, eye: 1.6, big: 1, far: 1.6 },
  }, ready = {}, D = LOW ? [11, 30, 85] : MED ? [24, 55, 150] : [38, 85, 230], NEW = !/[?&]old(veh|props)/.test(location.search);
  function load(kind) { return loadProp(kind, { length: SPEC[kind].len, lod: 1 }).then(p => { if (p.lod) ready[kind] = ready[kind] || skin(p, SPEC[kind]); }).catch(e => console.warn(kind, e)); }
  // the vertex colours of a model are a mask (white as pictured, red body, green roof, blue glass): turn them into real paint, one colour list per paint job
  function skin(p, s) {
    const geos = [p.meshes[0].geo, ...p.lod], mat = p.meshes[0].mat, jobs = s.sides || [null]; if (!s.sides) { geos.forEach(g => g.deleteAttribute('color')); if (mat.vertexColors) { mat.vertexColors = false; mat.needsUpdate = true; } return { p, mat, jobs: [geos] }; }
    const glass = new THREE.Color(0x0b1013).toArray(); mat.vertexColors = true; mat.needsUpdate = true;
    return { p, mat, jobs: jobs.map(j => { const c = [new THREE.Color(j[0]).toArray(), new THREE.Color(j[1] === undefined ? j[0] : j[1]).toArray(), glass]; return geos.map(g => { const m = g.attributes.color, n = m.count, a = new Uint8Array(n * 3), v = [0, 0, 0]; for (let i = 0; i < n; i++) { v[0] = m.getX(i); v[1] = m.getY(i); v[2] = m.getZ(i); const w = Math.min(...v); for (let k = 0; k < 3; k++) { let q = w; for (let t = 0; t < 3; t++) q += (v[t] - w) * c[t][k]; a[i * 3 + k] = Math.round(clamp(q, 0, 1) * 255); } } const o = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) if (g.attributes[k]) o.setAttribute(k, g.attributes[k]); o.setIndex(g.index); o.setAttribute('color', new THREE.BufferAttribute(a, 3, true)); return o; }); }) };
  }
  const still = o => { o.traverse(q => { q.updateMatrix(); q.matrixAutoUpdate = false; }); return o; };   // parts never move inside the vehicle, so don't rebuild their matrices every frame
  function body(kind, job) { const s = SPEC[kind], r = ready[kind], l = new THREE.LOD(), put = g => { const m = new THREE.Mesh(g, r.mat); m.scale.setScalar(r.p.scale); m.position.copy(r.p.offset); m.castShadow = !LOW; m.receiveShadow = true; return m; }; r.jobs[job % r.jobs.length].forEach((g, i) => l.addLevel(put(g), i ? D[i - 1] * s.far : 0, i ? .08 : 0)); l.addLevel(new THREE.Object3D(), D[2] * s.far, .05); return still(l); }
  // turn vehicle a (its group is a.meshes[0]) into another kind; false while that model is still on its way
  function dress(a, kind, job) { if (!ready[kind]) { a.want = [kind, job]; load(kind); return false; } a.want = null; job = (job || 0) % ready[kind].jobs.length; if (a.kind === kind && a.job === job) return true; const g = a.meshes[0]; if (a.body) g.remove(a.body); for (const k of ['rider', 'driver']) if (a[k]) { g.remove(a[k]); a[k] = null; } a.kind = kind; a.job = job; a.s = SPEC[kind]; g.add(a.body = body(kind, job)); return true; }
  // keep a circle (x, z, r) out of the vehicle's box
  function push(a, x, z, r) {
    const g = a.meshes[0], q = g.position, h = g.rotation.y, s = a.s, fx = -Math.sin(h), fz = -Math.cos(h), dx = x - q.x, dz = z - q.z, L = s.len / 2, W = s.wid / 2; if (Math.abs(dx) + Math.abs(dz) > L + W + r * 1.5) return null;
    const u = dx * fx + dz * fz, v = dx * -fz + dz * fx, cu = clamp(u, -L, L), cv = clamp(v, -W, W); let eu = u - cu, ev = v - cv, d = Math.hypot(eu, ev); if (d >= r) return null; let nu, nv;
    if (d > 1e-4) { nu = cu + eu / d * r; nv = cv + ev / d * r; } else if (W - Math.abs(v) < L - Math.abs(u)) { nu = u; nv = (v < 0 ? -1 : 1) * (W + r); } else { nu = (u < 0 ? -1 : 1) * (L + r); nv = v; }
    return [q.x + nu * fx - nv * fz, q.z + nu * fz + nv * fx];
  }
  const gap = (a, x, z) => { const g = a.meshes[0], q = g.position, h = g.rotation.y, fx = -Math.sin(h), fz = -Math.cos(h), dx = x - q.x, dz = z - q.z; return Math.hypot(Math.max(0, Math.abs(dx * fx + dz * fz) - a.s.len / 2), Math.max(0, Math.abs(dx * -fz + dz * fx) - a.s.wid / 2)); };
  // a shuffled bag, so a handful of cars still shows every kind
  const MIX = ['tuk', 'ambassador', 'bike', 'bus', 'maruti', 'tuk', 'scooter', 'truck', 'maruti', 'tuk', 'bike', 'ambassador', 'bus']; let bag = [], turn = 0;
  function draw(big) { if (!NEW) return 'tuk'; if (bag.length < 3) bag = bag.concat(MIX.slice().sort(() => Math.random() - .5)); const i = bag.findIndex(k => big || !SPEC[k].big); return bag.splice(Math.max(0, i), 1)[0]; }
  return { SPEC, NEW, still, ready, load, dress, push, gap, draw, job: () => turn++ };
})();
