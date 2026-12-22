const puppeteer = require('puppeteer-core');
(async () => {
  const [,, w, h, out] = process.argv; const W = +w, H = +h;
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage(); await p.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file:///home/user/toon-runner/dist/index.html?manual'); await new Promise(r => setTimeout(r, 800)); if(errs.length) console.log('ERRS',errs);
  const snap = async n => { await p.evaluate(() => __g.render()); await p.screenshot({ path: `${out}-${n}.png` }); };
  await p.evaluate(() => { __g.S.warned = true; __g.ticks(30); }); await snap('menu');
  await p.evaluate(() => { __g.startRun(); __g.ticks(120); }); await snap('run1');
  // bot
  const bot = `(()=>{const g=__g;const P=g.P;for(let i=0;i<1;i++){ }})()`;
  for (let k = 0; k < 4; k++) {
    await p.evaluate(() => { const g = __g; for (let i = 0; i < 90 && g.G.state === 'play'; i++) { const P = g.P; const ahead = o => o.active && o.z0 < P.z + 3 && o.z1 < P.z; 
      const near = g.obs.filter(o => o.active && o.z1 < P.z && o.z0 - P.z > -30 && o.z0 < P.z + 0.1 || false);
      // lookahead: obstacles with z0 between P.z-4 and P.z-24
      const look = g.obs.filter(o => o.z0 < P.z + 1 && o.z0 > P.z - 26 || (o.z1 < P.z && o.z0 >= P.z));
      const blocked = l => look.some(o => o.lane === l && o.type === 'train');
      if (blocked(P.lane)) { const c = [P.lane - 1, P.lane + 1].filter(l => l >= 0 && l <= 2 && !blocked(l)); if (c.length) g.act(c[0] < P.lane ? 'left' : 'right'); }
      const nx = look.filter(o => o.lane === P.lane && o.z0 < P.z - 0 && o.z0 > P.z - 9).sort((a, b) => b.z0 - a.z0)[0];
      if (nx && nx.type === 'low' && P.y === 0 && P.windup <= 0) g.act('jump'); if (nx && nx.type === 'high' && P.y === 0 && nx.z0 > P.z - 6) g.act('down');
      g.ticks(1, 1 / 60); } });
    await snap('bot' + k);
  }
  console.log(JSON.stringify(await p.evaluate(() => ({ s: __g.G.state, d: __g.G.dist, c: __g.G.coins, t: __g.G.t }))), errs.slice(0, 5));
  await b.close();
})();
