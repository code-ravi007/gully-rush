/* Photo spots: stand in front of a monument, catch the moment it is centred in the frame, and collect the picture with a short fact. */
const PHOTOS = (() => {
  const at = k => CITY.blocks.find(b => b.k === k), F = at('fort'), G1 = at('gate'), Q = at('qutub'), J = at('mosque'), C = at('cp'), T = at('temple');
  // where the player stands, what the camera looks at, camera distance behind the photographer's subject, field of view
  const SPOTS = [
    { id: 'fort', name: 'Red Fort', x: F.x0 + 1.5, z: F.cz + 1, look: [F.x0 + 24, 9.5, F.cz], back: 6.5, fov: 62, fact: 'Emperor Shah Jahan had the Red Fort built between 1638 and 1648. Every Independence Day, 15 August, the Prime Minister raises the flag here above the Lahori Gate.' },
    { id: 'gate', name: 'India Gate', x: G1.cx - 34, z: G1.cz + 1, look: [G1.cx, 15, G1.cz], back: 6, fov: 60, fact: 'India Gate is 42 metres high and was completed in 1931. The names of more than 13,000 soldiers are cut into its stone.' },
    { id: 'qutub', name: 'Qutub Minar', x: Q.cx + 27, z: Q.cz + 27, look: [Q.cx, 22, Q.cz], back: 6, fov: 68, fact: 'At 72.5 metres, Qutub Minar is one of the tallest brick towers in the world. Qutb ud-Din Aibak began it around 1199.' },
    { id: 'jama', name: 'Jama Masjid', x: J.x0 + 71, z: J.cz + 9, look: [J.x0 + 22, 12, J.cz], back: 6, fov: 62, fact: 'Shah Jahan also built Jama Masjid, finished in 1656. Its courtyard has room for 25,000 people.' },
    { id: 'cp', name: 'Connaught Place', x: C.cx + 42.5, z: C.cz + 17.6, look: [C.cx + 56.4, 4.6, C.cz + 23.3], back: 7, fov: 62, fact: 'Connaught Place opened in the early 1930s. Its rings of white columns were laid out by the architect Robert Tor Russell.' },
    { id: 'temple', name: 'Laxmi Narayan Mandir', x: T.cx + 3, z: T.cz + 25, look: [T.cx, 9, T.cz - 2], back: 5.5, fov: 60, fact: 'This temple, also called Birla Mandir, was opened by Mahatma Gandhi in 1939 on the condition that people of every caste could enter.' }];
  const album = store.get('album', {}); let st = null;
  const el = document.createElement('div'); el.id = 'vf'; el.className = 'hidden'; el.innerHTML = '<i class="a"></i><i class="b"></i><i class="c"></i><i class="d"></i><u></u><span></span><em></em>'; $('hud').appendChild(el); const fl = document.createElement('div'); fl.id = 'flash'; document.body.appendChild(fl);
  function shoot() { // draw one frame and copy it in the same step, before the browser clears the canvas
    renderer.render(scene, camera); const s = renderer.domElement, w = Math.min(480, s.width), h = Math.round(w * .66), k = Math.min(s.width / w, s.height / h), c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(s, (s.width - w * k) / 2, (s.height - h * k) / 2, w * k, h * k, 0, 0, w, h);
    const t = document.createElement('canvas'); t.width = 240; t.height = 158; t.getContext('2d').drawImage(c, 0, 0, 240, 158); return [c.toDataURL('image/jpeg', .85), t.toDataURL('image/jpeg', .72)]; }
  for (const s of SPOTS) {
    const dx = s.look[0] - s.x, dz = s.look[2] - s.z, D = Math.hypot(dx, dz), fx = dx / D, fz = dz / D, rx = -fz, rz = fx; // f: towards the monument, r: to the right in the picture
    registerActivity({ id: 'photo_' + s.id, name: s.name, blurb: 'Take a photo', color: '#4fb3ff', site: { x: s.x, z: s.z }, lockMove: true,
      enter(api) { st = { t: 0, s: 0, phase: 'aim', ph: Math.random() * 6 }; P.vx = P.vz = 0; P.x = s.x - rx * 1.15; P.z = s.z - rz * 1.15; P.y = groundY(P.x, P.z); P.heading = Math.atan2(fx, fz); hero.root.position.set(P.x, P.y, P.z); hero.root.rotation.y = P.heading; el.classList.remove('hidden'); el.querySelector('span').textContent = 'Tap or press Space when it lines up';
        api.hud(`<b>${s.name}</b><br>Photo ${Object.keys(album).length} of ${SPOTS.length} collected`);
        api.camera(() => { const a = st.phase === 'aim' ? st.s * .5 : st.hold * .5, ca = Math.cos(a), sa = Math.sin(a), ex = s.x - fx * s.back, ez = s.z - fz * s.back, vx = fx * ca + rx * sa, vz = fz * ca + rz * sa, L = D + s.back; return { x: ex, y: 1.55, z: ez, lx: ex + vx * L, ly: s.look[1], lz: ez + vz * L, k: st.t < .6 ? 7 : 30, fov: s.fov }; }); },
      update(dt, api) { st.t += dt; hero.root.position.set(P.x, P.y, P.z); hero.root.rotation.y = P.heading; hero.animate(dt, 'wave', {}, 0); if (st.phase === 'aim') { st.s = Math.sin(st.t * 1.5 + st.ph) * Math.min(1, st.t); el.querySelector('u').style.left = 50 - st.s * 34 + '%'; const ok = Math.abs(st.s) < .16; el.classList.toggle('ok', ok); }
        else if (st.phase === 'snap') { st.phase = 'show'; st.t2 = .7; const [big, small] = shoot(), stars = Math.abs(st.hold) < .1 ? 3 : Math.abs(st.hold) < .3 ? 2 : 1, first = !album[s.id]; if (first || stars >= album[s.id].stars) { album[s.id] = { stars, img: small }; store.set('album', album); }
          st.res = { title: s.name, html: `<img class="shot" alt="Your photo of ${s.name}" src="${big}"><p class="fact">${s.fact}</p>`, lines: [`Framing: ${['', 'A bit off centre', 'Good', 'Perfect'][stars]}`, `Album: ${Object.keys(album).length} of ${SPOTS.length} places`], coins: first ? 30 + stars * 20 : stars * 5 }; if (!S.reduce) { fl.style.transition = 'none'; fl.style.opacity = .85; requestAnimationFrame(() => { fl.style.transition = 'opacity .5s'; fl.style.opacity = 0; }); } }
        else if (st.phase === 'show' && (st.t2 -= dt) <= 0) api.finish(st.res); },
      input(a) { if (st && st.phase === 'aim' && st.t > .7 && (a === 'tap' || a === 'action')) { st.hold = st.s; st.phase = 'snap'; if (AU.on && S.sound) { noise(.05, .3, 3000, 1500); } } },
      exit() { el.classList.add('hidden'); st = null; P.x = s.x; P.z = s.z; P.y = groundY(P.x, P.z); } });
  }
  function show(back) { modal(`<h2>Photo album</h2><div class="album">${SPOTS.map(s => `<div>${album[s.id] ? `<img alt="${s.name}" src="${album[s.id].img}">` : '<div class="none">Not yet</div>'}<small>${s.name}${album[s.id] ? ' ' + '★'.repeat(album[s.id].stars) : ''}</small></div>`).join('')}</div><p class="fact">Blue rings on the city map mark the photo spots.</p><div class="row" style="justify-content:center"><button class="btn" id="aBack">Back</button></div>`, { noClose: 1 }); $('aBack').onclick = back; }
  return { SPOTS, album, show };
})();
