/* Gully Rush open world - core: renderer, lights, PBR helpers, texture loading. */
'use strict';
const Q = new URLSearchParams(location.search);
const MANUAL = Q.has('manual');
const LANE_W = 2.6;
const laneX = l => (l - 1) * LANE_W;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const sstep = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
function hash(n) { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); }
let _seed = 1; const rnd = () => { _seed = (_seed * 1664525 + 1013904223) >>> 0; return _seed / 4294967296; };

const store = {
  get(k, d) { try { const v = localStorage.getItem('ggr_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('ggr_' + k, JSON.stringify(v)); } catch (e) {} }
};
const S = {
  reduce: store.get('reduce', !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)),
  sound: store.get('sound', true), best: store.get('best', 0), coins: store.get('coins', 0), warned: store.get('warned', false)
};

// quality tier: auto-detected from the device, or chosen in Settings (?q=low|med|high overrides)
function detectTier() {
  const o = Q.get('q'); if (o) return o; const sv = store.get('quality', 'auto'); if (sv !== 'auto') return sv; const eased = store.get('autoTier', null); if (eased) return eased; // Auto ran too slowly here before
  const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent), cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
  if (mobile || cores <= 4 || mem <= 4) return 'low'; if (cores <= 6) return 'med'; return 'high';
}
const TIER = detectTier(), LOW = TIER === 'low', MED = TIER === 'med';
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !LOW, preserveDrawingBuffer: MANUAL, powerPreference: 'high-performance' });
renderer.setPixelRatio(LOW ? Math.min(window.devicePixelRatio || 1, 1) * .8 : MED ? Math.min(window.devicePixelRatio || 1, 1.25) : Math.min(window.devicePixelRatio || 1, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = LOW ? 1.02 : 1;
renderer.shadowMap.enabled = !LOW; renderer.shadowMap.type = MED ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const FOG = LOW ? 0xd3cfc6 : 0xcfcbc2;
scene.fog = new THREE.FogExp2(FOG, LOW ? .016 : .0082);   // dust and haze
scene.background = new THREE.Color(0xc9b9a8);
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, LOW ? 190 : 420);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

// image-based light + sky from a real photographed HDRI (Poly Haven, CC0), loaded async
const ASSET = 'assets/';
function loadHDRI() {
  return new Promise(res => {
    if (LOW) { // a tiny painted sky dome instead of the photo: haze at the horizon, pale blue above
      const g = new THREE.SphereGeometry(150, 12, 8, 0, Math.PI * 2, 0, Math.PI * .56), p = g.attributes.position, c = new Float32Array(p.count * 3), a = new THREE.Color(FOG), b = new THREE.Color(0x5f97cf), q = new THREE.Color();
      for (let i = 0; i < p.count; i++) { q.copy(a).lerp(b, Math.min(1, Math.max(0, p.getY(i) / 150 - .03) * 2)).toArray(c, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      const sky = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false })); sky.renderOrder = -1; sky.frustumCulled = false; sky.onBeforeRender = (r, s, cam) => { sky.matrixWorld.setPosition(cam.position); sky.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, sky.matrixWorld); }; scene.add(sky);
      scene.background = new THREE.Color(FOG); return res(null); }
    // a small light map made from a photographed day sky (its sun is taken out, the game has its own), and the same sky as a sharp picture
    texLoader.load(ASSET + 'tex/sky_day.jpg', b => { b.mapping = THREE.EquirectangularReflectionMapping; b.colorSpace = THREE.SRGBColorSpace; scene.background = b; scene.backgroundIntensity = 1.6; });
    new RGBELoader().load(ASSET + 'tex/sky_day.hdr', t => {
      t.mapping = THREE.EquirectangularReflectionMapping;
      const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(t).texture; scene.environmentIntensity = 2.6; t.dispose(); res(t);
    }, undefined, () => res(null));
  });
}
// lights: warm low sun with soft shadows + sky fill
const hemi = new THREE.HemisphereLight(0xd8e4f0, LOW ? 0xb8a898 : 0xc09a80, LOW ? 2.5 : 1.3); scene.add(hemi);
const sun = new THREE.DirectionalLight(LOW ? 0xffdcb4 : 0xffe6c8, LOW ? 2.2 : 4.6); sun.position.set(-30, LOW ? 38 : 44, 26); scene.add(sun); scene.add(sun.target);
sun.castShadow = !LOW; sun.shadow.mapSize.set(MED ? 1024 : 2048, MED ? 1024 : 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .05; sun.shadow.radius = 3;
const sc = sun.shadow.camera; sc.left = -34; sc.right = 34; sc.top = 34; sc.bottom = -34; sc.near = 1; sc.far = 140; sc.updateProjectionMatrix();
function stdMat(p) {
  if (!LOW) return new THREE.MeshStandardMaterial(p);
  const q = {}; for (const k of ['color', 'map', 'transparent', 'opacity', 'side', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'depthWrite', 'emissive', 'vertexColors']) if (k in p) q[k] = p[k];
  return new THREE.MeshLambertMaterial(q);
}
const texLoader = new THREE.TextureLoader(); const texCache = {};
// photo material from Poly Haven set <name>: diffuse + normal + roughness. rep = metres per tile.
// a smaller copy of a picture, to save graphics memory on Low
function shrink(im, k) { const c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c; }
// Wear and dust on photo materials (not on Low): a second, turned copy of the photo hides the repeat, large soft patches vary the tone, walls get dirt at the foot and rain streaks,
// roads get dust along with darker, oily patches. Worked out from the place in the world, so every wall is different.
const WEAR = { asphalt_02: 'road', concrete_pavement_02: 'pave', dirt: 'soil', lawn: 'lawn', lane: 'pave', cotton_jersey: '', rough_linen: '', old_planks_02: '', brown_planks_03: '', blue_metal_plate: '', stone_ashlar: 'stone', sandstone_blocks_08: 'stone' };
const WEARGL = `varying vec3 vWp; varying vec3 vWn; float wh(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); } float wn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(wh(i), wh(i + vec2(1., 0.)), f.x), mix(wh(i + vec2(0., 1.)), wh(i + 1.), f.x), f.y); } float wf(vec2 p){ return wn(p) * .55 + wn(p * 2.13 + 7.) * .28 + wn(p * 4.7 + 3.) * .17; }\n`;
function wear(m, kind) { if (LOW || !kind || m.userData.wear) return m; m.userData.wear = kind; const flat = kind === 'road' || kind === 'pave' || kind === 'soil' || kind === 'lawn', turn = kind === 'road' || kind === 'soil' || kind === 'lawn', map = m.map;
  m.onBeforeCompile = s => { s.vertexShader = 'varying vec3 vWp; varying vec3 vWn;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vWp = (modelMatrix * vec4(transformed, 1.)).xyz; vWn = mat3(modelMatrix) * objectNormal;');
    const C = { road: 'float k = wf(q * .16), o = wf(q * .55 + 40.); w *= mix(.68, 1.12, k); w = mix(w, vec3(.30, .265, .21) * (.75 + .5 * o), smoothstep(.55, .85, wf(q * .09 + 11.)) * .4); w *= 1. - .35 * smoothstep(.66, .8, o);',
      pave: 'float k = wf(q * .3); w *= mix(.66, 1.2, k); w = mix(w, w * vec3(.55, .48, .42), smoothstep(.6, .78, wf(q * 1.3 + 20.)) * .7);',
      soil: 'float k = wf(q * .12); w *= mix(.7, 1.2, k); w = mix(w, w * vec3(.72, .86, .5), smoothstep(.55, .75, wf(q * .07 + 30.)) * .7);',
      lawn: 'float k = wf(q * .1); w *= mix(.72, 1.18, wf(q * .45 + 9.)); w = mix(w, vec3(.30, .24, .12) * (.7 + .6 * wn(q * 3.)), smoothstep(.6, .82, k) * .55);',
      wall: 'float u = abs(vWn.x) > .5 ? vWp.z : vWp.x, y = vWp.y, k = wf(vec2(u, y) * .33 + 5.); w *= mix(.78, 1.16, k); float s = wn(vec2(u * 1.7 + 1.5 * wn(vec2(u, y) * .7), y * .13)) * wf(vec2(u * 7., y * .35 + 9.)); w *= 1. - .3 * smoothstep(.34, .72, s); float f = 1. - smoothstep(.1, 1.1 + 1.3 * wn(vec2(u * .8, 2.)), y); w = mix(w, w * vec3(.52, .44, .36), f * .6);',
      paint: 'float u = abs(vWn.x) > .5 ? vWp.z : vWp.x, y = vWp.y; vec2 p = vec2(u, y); w *= mix(.72, 1.05, wf(p * .6 + 5.)); float h = wf(p * 1.7 + 3.) * .62 + wf(p * 9. + 1.) * .38; diffuseColor.a *= mix(.12, 1., smoothstep(.34, .44, h)) * (.82 + .18 * wn(p * 40.));',
      stone: 'float u = abs(vWn.x) > .5 ? vWp.z : vWp.x, y = vWp.y; w *= mix(.72, 1.15, wf(vec2(u, y) * .22 + 5.)); w *= 1. - .22 * smoothstep(.4, .75, wn(vec2(u * 1.3, y * .12)) * wf(vec2(u * 5., y * .3 + 9.)) * 1.6);' }[kind];
    s.fragmentShader = WEARGL + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n { ${flat ? 'vec2 q = vWp.xz;' : ''} vec3 w = diffuseColor.rgb; ${turn && map ? 'vec3 t2 = texture2D(map, mat2(.62, -.4, .4, .62) * vMapUv + .37).rgb * diffuse; w = mix(w, t2, smoothstep(.4, .6, wn(q * .23 + 3.)));' : ''} ${C} diffuseColor.rgb = w; }`); };
  m.customProgramCacheKey = () => 'wear' + kind + (map ? 1 : 0); return m; }
const photoTex = {}; // one GPU copy per photo, however many tints use it
function photoMat(name, rep, o) {
  o = o || {}; const key = name + rep + JSON.stringify(o); if (texCache[key]) return texCache[key];
  const ld = (suf, srgb) => { const id = name + '_' + suf; if (photoTex[id]) return photoTex[id]; const t = photoTex[id] = texLoader.load(ASSET + 'tex/' + (LOW || MED ? 'lo/' : '') + name + '_' + suf + '.jpg'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const m = stdMat(LOW ? { map: ld('diff', 1), color: o.tint === undefined ? 0xffffff : o.tint } : { map: ld('diff', 1), normalMap: ld('nor_gl'), roughnessMap: ld('rough'), roughness: 1, color: o.tint === undefined ? 0xffffff : o.tint });
  if (m.normalScale) m.normalScale.set(o.ns === undefined ? 1.1 : o.ns, o.ns === undefined ? 1.1 : o.ns); m.userData.rep = rep; if (!LOW) wear(m, WEAR[name] || 'wall'); return (texCache[key] = m);
}
// give a mesh UVs in metres so a photo tile repeats every `rep` metres (box faces handled individually)
function metreUV(geo, rep, ox, oy) {
  const uv = geo.attributes.uv, pos = geo.attributes.position, n = geo.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
    let u, v; if (ny > .6) { u = pos.getX(i); v = pos.getZ(i); } else if (nx > .6) { u = pos.getZ(i); v = pos.getY(i); } else { u = pos.getX(i); v = pos.getY(i); }
    uv.setXY(i, u / rep + (ox || 0), v / rep + (oy || 0));
  }
  return geo;
}

// PBR materials (kept the T() name so the world code stays the same)
const gradMap = null;
const matCache = {};
function T(color, o) {
  o = o || {}; const key = color + '|' + (o.r === undefined ? '' : o.r) + '|' + (o.m || 0) + '|' + (o.em || 0);
  if (matCache[key]) return matCache[key];
  const m = stdMat({ color, roughness: o.r === undefined ? .78 : o.r, metalness: o.m || 0 });
  if (o.em) { m.emissive = new THREE.Color(o.em); m.emissiveIntensity = 1.4; }
  return (matCache[key] = m);
}
function outline(mesh) { return mesh; }
function outlineBox(mesh) { return mesh; }
const G_SPH = new THREE.SphereGeometry(1, LOW ? 10 : 20, LOW ? 7 : 14);
const CAPSEG = LOW ? [3, 8] : [6, 12];
const G_BOX = new THREE.BoxGeometry(1, 1, 1);
const G_CYL = new THREE.CylinderGeometry(1, 1, 1, 16);
const G_CONE = new THREE.ConeGeometry(1, 1, 12);
function M(geo, mat, x, y, z, parent) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; m.position.set(x || 0, y || 0, z || 0); if (parent) parent.add(m); return m; }
function sph(mat, sx, sy, sz, x, y, z, parent, ol) { const m = M(G_SPH, mat, x, y, z, parent); m.scale.set(sx, sy, sz); if (ol) outline(m, ol); return m; }
function box(mat, w, h, d, x, y, z, parent, ol) { const geo = new THREE.BoxGeometry(w, h, d); if (mat.userData && mat.userData.rep) metreUV(geo, mat.userData.rep); return M(geo, mat, x, y, z, parent); }
function grp(x, y, z, parent) { const g = new THREE.Group(); g.position.set(x || 0, y || 0, z || 0); if (parent) parent.add(g); return g; }

// things that are only drawn within `r` metres of the player (measured to the edge of the mesh)
const NEAR = []; function nearOnly(m, r) { m.geometry.computeBoundingSphere(); m.visible = false; NEAR.push([m, m.geometry.boundingSphere, r]); }
const nearObj = (o, r) => NEAR.push([o, { center: o.position, radius: 0 }, r]);
function cullNear(x, z) { for (let i = NEAR.length; i--;) { const [m, s, r] = NEAR[i]; if (m.userData.gone) { NEAR.splice(i, 1); continue; } m.visible = Math.hypot(s.center.x - x, s.center.z - z) - s.radius < r; } }
