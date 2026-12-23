/* Graphics setting: Auto, Low, Medium or High in plain words, on the start screen, in the pause menu and in Settings.
   On Auto the game also watches its own frame rate and eases off when the phone cannot keep up. */
const GFX = (() => {
  const NAME = { low: 'Low', med: 'Medium', high: 'High' }, chosen = () => store.get('quality', 'auto');
  const OPT = [['auto', 'Auto', `The game picks for your device (now ${NAME[TIER]}) and turns things down by itself if it runs slowly.`], ['low', 'Low', 'For cheap or older phones. Smallest download, shorter view, fewer people and autos, no shadows.'],
    ['med', 'Medium', 'For newer phones. Shadows, longer view, more people and autos.'], ['high', 'High', 'For strong phones and computers. Sharpest pictures, longest view, busiest streets.']];
  const label = () => { const c = chosen(); return c === 'auto' ? `Auto (${NAME[TIER]})` : NAME[c]; };
  function pick(v) { // the choice needs a restart, so remember where the player stands
    if (v === chosen()) return; store.set('quality', v); store.set('autoTier', null);
    try { if (G.loaded && !PICK.open) sessionStorage.setItem('ggr_back', JSON.stringify([P.x, P.z, CAM.yaw])); } catch (e) {}
    const u = new URL(location.href); u.searchParams.delete('q'); if (u.href === location.href) location.reload(); else location.replace(u.href); }
  function open(back) { const c = chosen();
    modal(`<h2>Graphics</h2><div class="gopts" role="radiogroup" aria-label="Graphics">${OPT.map(([id, n, t]) => `<button class="gopt${id === c ? ' on' : ''}" role="radio" aria-checked="${id === c}" data-g="${id}"><b>${n}</b><span>${t}</span></button>`).join('')}</div><p class="gnote">The game restarts for a moment when you change this${G.act ? ', and the job you are on will end' : ''}. Coins are kept.</p><div class="row" style="justify-content:center"><button class="btn" id="gBack">Back</button></div>`, { noClose: 1 });
    $('modalCard').querySelectorAll('.gopt').forEach(b => b.onclick = () => pick(b.dataset.g)); $('gBack').onclick = back; }
  // after a restart: go back to the same spot
  const spot = (() => { try { const s = JSON.parse(sessionStorage.getItem('ggr_back')); sessionStorage.removeItem('ggr_back'); return Array.isArray(s) && s.every(Number.isFinite) ? s : null; } catch (e) { return null; } })();
  function restore() { if (!spot) return; [P.x, P.z, CAM.yaw] = spot; toast('GRAPHICS: ' + label().toUpperCase()); }
  // ---- easing off ----
  const E = { step: 0, warm: 8, t: 0, n: 0, few: false }, SPAN = 6, SLOW = 24;
  function watch(dt) { // dt = real seconds since the last frame
    if (chosen() !== 'auto' || Q.get('q') || G.paused || G.modalOpen || document.hidden || dt > .5) return;
    if (E.warm > 0) { E.warm -= dt; return; } E.t += dt; E.n++; if (E.t < SPAN) return; const fps = E.n / E.t; E.t = E.n = 0; if (fps < SLOW) ease(); }
  function ease() { if (E.step > 2) return; E.step++; E.warm = 3;
    if (E.step === 1) { if (!LOW) store.set('autoTier', MED ? 'low' : 'med'); toast('GRAPHICS TURNED DOWN TO RUN SMOOTHLY'); } // the next start begins one level lower
    if (E.step === 2) { sun.castShadow = false; E.few = true; POST.off(); }
    renderer.setPixelRatio(Math.max(.5, renderer.getPixelRatio() * .82)); resize(); }
  return { open, label, watch, restore, spot, ease, E };
})();
