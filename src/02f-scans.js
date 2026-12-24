/* Street props photographed from real objects: photo-textured models from Poly Haven (CC0), cut to 200-500 triangles each in Blender
   (tools/blender/street_props.py) and sharing one picture, so all the props of a street corner cost a single draw call. ?noscans turns them off. */
const SCAN = (() => {
  const geo = {}; let mat = null; const H = (a, b) => hash(a * 7.3 + b * 3.1);
  function load() {
    const ld = new GLTFLoader(), dir = ASSET + 'models/street'; ld.setMeshoptDecoder(MeshoptDecoder);
    return Promise.all([new Promise((res, rej) => ld.load(dir + '.glb', res, undefined, rej)), new Promise((res, rej) => new THREE.TextureLoader().load(dir + (LOW ? '.lo' : '') + '.jpg', res, undefined, rej))]).then(([g, t]) => {
      t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = LOW ? 1 : 4; mat = stdMat({ map: t, roughness: .8 }); if (LOW) { mat.vertexColors = true; mat.needsUpdate = true; }
      g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (!o.isMesh) return; const q = RB.cleanGeo(o.geometry, o.matrixWorld), n = o.name.replace(/_0\d$/, ''); if (LOW) q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 3).fill(1), 3)); geo[n] = q; });
    });
  }
  // what stands outside one shop. b = { x, z, rot, w, sd, tr, shut, free }, u along the shopfront, v out over the pavement
  function outside(b, out, solid) {
    if (LOW && H(b.sd, 9) < .5) return; // Low: every other shop
    const q = H(b.sd, 1), side = b.sd % 2 ? -1 : 1, e = b.w / 2, c = Math.cos(b.rot), s = Math.sin(b.rot);
    const put = (n, u, v, a, y, k) => out.push([n, b.x + u * c + v * s, .12 + (y || 0), b.z - u * s + v * c, b.rot + (a || 0), k || 1]);
    const block = (u, v, r) => solid && solid(b.x + u * c + v * s, b.z - u * s + v * c, r);
    if (/CYCLE/.test(b.tr)) { for (let i = 0; i < 2; i++) put('old_tyre', side * (e - .5 - i * .25), .5 + i * .12, .3 + i * .2); put('metal_stool', -side * (e - .6), .75, q * 3); return; }
    if (/TEA|PAN/.test(b.tr)) { put('painted_wooden_bench', side * (e - .85), 1.35, Math.PI + (q - .5) * .3); block(side * (e - .85), 1.35, .5); put('wooden_stool', -side * (e - .55), 1.05, q * 6); put('brass_pot', -side * (e - .4), .45, q * 4); return; }
    if (b.free) { // empty pavement: a small pile
      if (q < .3) { put('wooden_crate', side * (e - .6), .55, .1); put('wooden_crate', side * (e - .66), .55, -.12, .35); put('cardboard_box', side * (e - 1.25), .55, .4); }
      else if (q < .5) { put('cardboard_box', side * (e - .5), .5, .2); put('cardboard_box', side * (e - .95), .6, 1.4); put('cardboard_box', side * (e - .6), .5, .7, .34); }
      else if (q < .7) { put('plastic_jerrycan', side * (e - .4), .5, q * 5); put('plastic_jerrycan', side * (e - .78), .55, q * 9); put('planter_pot_clay', -side * (e - .4), .45, 0, 0, 1.3); }
      else { put('utility_box', side * (e - .45), .32, 0); block(side * (e - .45), .32, .35); } }
    const r = H(b.sd, 2); if (!b.shut && r < .32) put('plastic_monobloc_chair', -side * (e - .55), .95 + r, (r - .16) * 5); else if (r > .82) put('planter_pot_clay', -side * (e - .35), .42, r * 9, 0, 1.4);
  }
  function mesh(list) { const parts = list.filter(p => geo[p[0]]).map(([n, x, y, z, a, k]) => geo[n].clone().applyMatrix4(_m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, a, 0)), _s.set(k, k, k)))); if (!parts.length) return null; const m = new THREE.Mesh(mergeGeometries(parts), mat); parts.forEach(g => g.dispose()); m.castShadow = !LOW; m.receiveShadow = true; nearOnly(m, LOW ? 16 : 80); return m; }
  function cells(solid) { const c = {}; for (const b of KIT.bays.splice(0)) { const k = Math.floor(b.x / 40) + '|' + Math.floor(b.z / 40); outside(b, c[k] || (c[k] = []), solid); } return mat ? Object.values(c).map(mesh).filter(Boolean) : []; }
  // the bazaar is built before the props arrive, so it gets them in one go; the rest of the city gets them street by street
  function bazaar() { for (const m of cells((x, z, r) => addColl(x - r, x + r, z - r, z + r))) scene.add(m); }
  function chunk(group) { for (const m of cells()) group.add(m); }
  return { load, bazaar, chunk, geo, mesh };
})();
