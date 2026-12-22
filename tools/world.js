const puppeteer = require('puppeteer-core'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = '/home/user/toon-runner/dist';
const mime = { '.html': 'text/html', '.jpg': 'image/jpeg', '.hdr': 'application/octet-stream', '.js': 'text/javascript', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, res) => { try { const u = q.url.split('?')[0]; const f = path.join(ROOT, u === '/' ? 'index.html' : u); res.setHeader('content-type', mime[path.extname(f)] || 'application/octet-stream'); res.end(fs.readFileSync(f)); } catch (e) { res.statusCode = 404; res.end(); } }).listen(8124);
(async () => {
  const [, , w, h, out, script] = process.argv; const W = +w || 430, H = +h || 760;
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage(); await p.setViewport({ width: W, height: H });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (['error'].includes(m.type())) errs.push(m.text()); });
  await p.goto('http://localhost:8124/?manual'+(process.env.Q?'&q='+process.env.Q:'')); 
  try { await p.waitForFunction('window.__ready', { timeout: 90000 }); } catch (e) { console.log('NOT READY', errs.slice(0, 6)); await b.close(); srv.close(); return; }
  await p.evaluate(() => { __g.S = null; localStorage.setItem('ggr_warned', 'true'); document.getElementById('modal').classList.add('hidden'); __g.G.modalOpen = false; });
  const snap = async n => { await p.evaluate(() => __g.render()); await p.screenshot({ path: `${out}-${n}.png` }); };
  const shots = require(script || './world-shots.js');
  await shots(p, snap);
  console.log('errors:', errs.slice(0, 8)); await b.close(); srv.close();
})();
