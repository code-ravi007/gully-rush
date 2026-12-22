const puppeteer = require('puppeteer-core'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = '/home/user/toon-runner/dist'; const mime = { '.html': 'text/html', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, res) => { try { const u = q.url.split('?')[0]; const f = path.join(ROOT, u === '/' ? 'index.html' : u); res.setHeader('content-type', mime[path.extname(f)] || 'application/octet-stream'); res.end(fs.readFileSync(f)); } catch (e) { res.statusCode = 404; res.end(); } }).listen(8125);
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage(); await p.setViewport({ width: 520, height: 520 }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8125/?manual' + (process.env.Q ? '&q=' + process.env.Q : '')); await p.waitForFunction('window.__ready', { timeout: 90000 });
  await p.evaluate(() => { localStorage.setItem('ggr_warned', 'true'); document.getElementById('modal').classList.add('hidden'); document.getElementById('hud').classList.add('hidden'); });
  const cap = async (n, yaw, mode, speed, dist, h, fov) => { await p.evaluate((yaw, mode, speed, dist, h, fov) => { const g = __g; g.tp(-1.5, 12, 0); for (let i = 0; i < 40; i++) g.hero.animate(1 / 60, mode, { y: 0, lean: 0 }, speed); g.hero.root.rotation.y = yaw; const c = g.camera; c.position.set(-1.5 + Math.sin(yaw) * -dist, h, 12 - Math.cos(yaw) * dist + 0); c.position.set(-1.5 + Math.sin(yaw + Math.PI) * dist * -1 * -1, h, 12 + Math.cos(yaw) * -dist); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(-1.5, h - .15, 12); g.render(); }, yaw, mode, speed, dist, h, fov); await p.screenshot({ path: `/tmp/hm-${n}.png` }); };
  await cap('front', 0, 'idle', 0, -2.6, 1.55, 30); await cap('face', 0, 'idle', 0, -1.1, 1.62, 28); await cap('back', 0, 'walk', 1.5, 2.8, 1.3, 40);
  console.log(errs); await b.close(); srv.close();
})();
