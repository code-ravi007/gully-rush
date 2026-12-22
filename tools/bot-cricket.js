module.exports = async (p, snap) => {
  const ds = [0.7,1.0,1.3,1.6,1.9,2.2,2.5,2.8,1.1,1.4,1.7,2.0];
  const res = await p.evaluate(async (ds) => {
    __g.tp(40, -28, 0); __g.ticks(5); __g.startActivity('cricket'); const out = []; let md = 99, mp = ''; let bi = 0, pressed = false, lastBall = 0, guard = 0;
    while (out.length < ds.length && guard++ < 60000) {
      __g.ticks(1, 1 / 60); const st = __ck.st; if (!st) break;
      if (st.ball !== lastBall) { lastBall = st.ball; pressed = false; }
      if (st.live && pressed) { const b = __ck.ball.position, q = __ck.bat.position, d = Math.hypot(b.x - q.x, b.y - q.y, b.z - q.z); if (d < md) { md = d; mp = [b.x, b.y, b.z, q.x, q.y, q.z].map(v => v.toFixed(2)).join(','); } }
      if (st.live && !pressed) { const bz = __ck.ball.position.z; if (bz > -27.6 - ds[bi] * 0.8) { __g.ACTIVITIES.cricket.input('action'); pressed = true; } }
      if (st.phase === 'next' && st.result && st._rec !== st.ball) { st._rec = st.ball; out.push(ds[bi] + ' md ' + md.toFixed(2) + ' [' + mp + '] ' + st.result + (st.hit ? ' hit' : '')); bi++; md = 99; st.wk = 0; st.ball = Math.min(st.ball, 4); lastBall = st.ball; }
      if (st.over || document.querySelector('#modal:not(.hidden)') && st.ball >= 6) { break; }
    }
    return out;
  }, ds);
  console.log(res.join('\n'));
};
