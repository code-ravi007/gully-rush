const puppeteer = require('puppeteer-core'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = '/home/user/toon-runner/dist';
const mime = { '.html': 'text/html', '.jpg': 'image/jpeg', '.png': 'image/png', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, res) => { try { const u = q.url.split('?')[0]; const f = path.join(ROOT, u === '/' ? 'index.html' : u); res.setHeader('content-type', mime[path.extname(f)] || 'application/octet-stream'); res.end(fs.readFileSync(f)); } catch (e) { res.statusCode = 404; res.end(); } }).listen(8125);
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const q of ['low', 'med', 'high']) {
    const ctx = await b.createBrowserContext(); const p = await ctx.newPage(); await p.setViewport({ width: 800, height: 400 });
    let bytes = 0, n = 0; p.on('response', async r => { try { const l = +r.headers()['content-length'] || (await r.buffer()).length; bytes += l; n++; } catch (e) {} });
    const t0 = Date.now(); await p.goto('http://localhost:8125/?q=' + q + '&manual');
    await p.waitForFunction('window.__ready', { timeout: 120000 }); const t = Date.now() - t0;
    const m = await p.evaluate(() => { __g.ticks(30, 1 / 30); __g.render(); const i = __g.renderer.info; let tb = 0, seen = new Set(); __g.scene.traverse(o => { const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) if (m) for (const k in m) { const t = m[k]; if (t && t.isTexture && t.image && !seen.has(t.uuid)) { seen.add(t.uuid); tb += (t.image.width || 0) * (t.image.height || 0) * 4 * 1.33; } } });
      return { calls: i.render.calls, tris: i.render.triangles, tex: i.memory.textures, geo: i.memory.geometries, texMB: +(tb / 1048576).toFixed(1), heapMB: +(performance.memory.usedJSHeapSize / 1048576).toFixed(0) }; });
    console.log(q, 'download', (bytes / 1048576).toFixed(1) + ' MB in ' + n + ' files', JSON.stringify(m), 'load(swiftshader)', t + ' ms');
    await ctx.close();
  }
  // offline test: real (non-manual) page, SW installs, then reload with network off
  const ctx = await b.createBrowserContext(); const p = await ctx.newPage(); await p.goto('http://localhost:8125/?q=low'); await new Promise(r => setTimeout(r, 25000));
  const sw = await p.evaluate(async () => { const r = await navigator.serviceWorker.ready; const ks = await caches.keys(); const c = await caches.open(ks[0]); return { active: !!r.active, cached: (await c.keys()).length }; });
  await p.setOfflineMode(true); await p.reload(); await new Promise(r => setTimeout(r, 8000));
  const off = await p.evaluate(() => ({ title: document.title, canvas: !!document.querySelector('canvas'), loadingHidden: document.getElementById('loading').classList.contains('hidden') }));
  console.log('offline', JSON.stringify(sw), JSON.stringify(off));
  await b.close(); srv.close();
})();
