const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage(); await p.setViewport({ width: 220, height: 300 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file:///home/user/toon-runner/dist/index.html?manual'); await new Promise(r => setTimeout(r, 700));
  await p.evaluate(() => { __g.S.warned = true; __g.startRun(); document.getElementById("hud").style.display="none"; __g.G.nextRowZ = -9999; __g.ticks(60); });
  const shots = [];
  const cap = async (name, side) => { await p.evaluate((side) => { const g = __g, P = g.P, c = g.camera; if (side) c.position.set(P.x + 3.6, P.y + 1.1, P.z - .2); else c.position.set(P.x + 1.2, P.y + 1.7, P.z + 3.2); c.lookAt(P.x, P.y + .95, P.z); c.fov = 40; c.updateProjectionMatrix(); g.render(); }, side); const f = `/tmp/a-${name}.png`; await p.screenshot({ path: f }); shots.push(f); };
  // run cycle: 6 phases, side view
  for (let i = 0; i < 6; i++) { await p.evaluate(() => __g.ticks(4, 1 / 60)); await cap('run' + i, true); }
  await p.evaluate(() => { __g.act('jump'); __g.ticks(5, 1 / 60); }); await cap('windup', true);
  await p.evaluate(() => __g.ticks(14, 1 / 60)); await cap('up', true);
  await p.evaluate(() => __g.ticks(14, 1 / 60)); await cap('top', true);
  await p.evaluate(() => __g.ticks(12, 1 / 60)); await cap('down', true);
  await p.evaluate(() => __g.ticks(30, 1 / 60)); await p.evaluate(() => { __g.act('down'); __g.ticks(12, 1 / 60); }); await cap('slide', true);
  await p.evaluate(() => { __g.ticks(60, 1 / 60); __g.act('jump'); __g.ticks(20, 1 / 60); __g.act('down'); __g.ticks(14, 1 / 60); }); await cap('roll', true);
  await p.evaluate(() => { __g.ticks(60, 1 / 60); __g.act('jump'); __g.ticks(52, 1 / 60); }); await cap('land', true);
  console.log(shots.length, errs);
  await b.close();
})();
