// Loader for ready-made external models (glTF/GLB, e.g. CC0 / CC-BY downloads). Drop the file in assets/models/ and call:
//   loadProp('autorikshaw').then(p => { const m = p.instance(); m.position.set(x, 0, z); world.add(m); });
// Low-end phones get '<name>.lo.glb' when it exists (made by tools/optimize-model.sh), otherwise the normal file.
// Meshopt/quantised files are decoded and flattened so bakeWorld() can merge them into the street chunks.
const PROPS = {};
function loadProp(name, opt) {
  opt = opt || {}; if (PROPS[name]) return PROPS[name];
  const ld = new GLTFLoader(); ld.setMeshoptDecoder(MeshoptDecoder);
  const get = u => new Promise((res, rej) => ld.load(u, res, undefined, rej));
  const base = ASSET + 'models/' + name;
  const first = LOW ? get(base + '.lo.glb').catch(() => get(base + '.glb')) : get(base + '.glb');
  return PROPS[name] = first.then(g => {
    g.scene.updateMatrixWorld(true); const meshes = [];
    g.scene.traverse(o => { if (!o.isMesh) return; const geo = o.geometry; for (const k of Object.keys(geo.attributes)) { const a = geo.attributes[k]; if (a.isInterleavedBufferAttribute || a.normalized) { const f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = [a.getX, a.getY, a.getZ, a.getW][j].call(a, i); geo.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize)); } }
      geo.applyMatrix4(o.matrixWorld); let m = o.material; if (m.transparent && !opt.glass) { m.transparent = false; m.depthWrite = true; m.alphaTest = 0; m.opacity = 1; m.alphaMap = null; } /* many downloads are exported as BLEND, which drops depth writes and shows the inside through the body */ if (LOW && m.isMeshStandardMaterial) { m = new THREE.MeshLambertMaterial({ map: m.map, color: m.color, transparent: m.transparent, opacity: m.opacity, side: m.side, vertexColors: m.vertexColors }); } meshes.push({ geo, mat: m }); });
    // normalise size/orientation: scale to the wanted length (metres) and drop the model on the ground
    const box = new THREE.Box3(); meshes.forEach(q => { q.geo.computeBoundingBox(); box.union(q.geo.boundingBox); }); const size = box.getSize(new THREE.Vector3()), want = opt.length || 3, k = want / Math.max(size.x, size.z), c = box.getCenter(new THREE.Vector3());
    return { meshes, scale: k, offset: new THREE.Vector3(-c.x * k, -box.min.y * k, -c.z * k), instance() { const grp = new THREE.Group(); for (const q of meshes) { const m = new THREE.Mesh(q.geo, q.mat); m.scale.setScalar(k); m.position.copy(this.offset); m.castShadow = !LOW; m.receiveShadow = true; grp.add(m); } return grp; } };
  });
}
