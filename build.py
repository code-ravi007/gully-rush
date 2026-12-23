import re,pathlib
r=pathlib.Path(__file__).parent
css=(r/'src/style.css').read_text(); body=(r/'src/body.html').read_text()
three=(r/'vendor/three.min.js').read_text().replace('</script','<\\/script'); ext=(r/'vendor/ext.js').read_text().replace('</script','<\\/script')
js='\n'.join((r/'src'/f).read_text() for f in sorted(p.name for p in (r/'src').glob('0*.js')))
html=f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><title>Gully Rush</title><meta name="claude:search" content="Gully Rush is a 3D open-world game set in a fictional Indian neighbourhood. You walk, run and jump through lanes with shops, wires, stalls and rickshaws, and join activities such as gully cricket and a parcel delivery job. Realistic photo-textured look, third-person camera, similar to a small GTA-style sandbox."><link rel="manifest" href="assets/manifest.webmanifest"><meta name="theme-color" content="#14110f"><meta name="mobile-web-app-capable" content="yes"><link rel="icon" href="assets/icon-192.png"><link rel="apple-touch-icon" href="assets/icon-192.png"><style>{css}</style></head><body>{body}<script>{three}</script><script>{ext}</script><script>{js}</script><script>if('serviceWorker' in navigator&&!/[?&]manual/.test(location.search)&&location.protocol!=='file:')addEventListener('load',()=>navigator.serviceWorker.register('sw.js').then(r=>{{r.update().catch(()=>{{}});return navigator.serviceWorker.ready}}).then(r=>setTimeout(()=>r.active&&r.active.postMessage({{urls:performance.getEntriesByType('resource').map(e=>e.name)}}),6000)).catch(()=>{{}}));</script></body></html>'''
d=r/'dist'; d.mkdir(exist_ok=True); (d/'index.html').write_text(html)
import shutil; shutil.copytree(r/'assets',d/'assets',dirs_exist_ok=True); print(len(html)//1024,'KB')

import hashlib
ver=hashlib.sha1(html.encode()).hexdigest()[:10]
(d/'sw.js').write_text(f"""const V='gully-rush-{ver}';
self.addEventListener('install',e=>{{e.waitUntil(caches.open(V).then(c=>c.addAll(['./','assets/manifest.webmanifest','assets/icon-192.png','assets/icon-512.png'].map(u=>new Request(u,{{cache:'reload'}})))).then(()=>self.skipWaiting()))}});
self.addEventListener('activate',e=>{{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))}});
self.addEventListener('message',e=>{{const u=(e.data&&e.data.urls||[]).filter(x=>x.startsWith(location.origin));e.waitUntil(caches.open(V).then(c=>Promise.all(u.map(x=>c.match(x).then(h=>h||c.add(x).catch(()=>0))))))}});
self.addEventListener('fetch',e=>{{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
if(r.mode==='navigate'){{e.respondWith(caches.open(V).then(c=>c.match('./')).then(old=>new Promise(ok=>{{const t=old&&setTimeout(()=>ok(old),2500);fetch(r,{{cache:'no-cache'}}).then(res=>{{clearTimeout(t);if(res.ok){{const cp=res.clone();caches.open(V).then(c=>c.put('./',cp))}}ok(res.ok||!old?res:old)}}).catch(()=>{{clearTimeout(t);ok(old||Response.error())}})}})));return}}
e.respondWith(caches.match(r,{{ignoreSearch:true}}).then(h=>h||fetch(r).then(res=>{{if(res.ok){{const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}}return res}}).catch(()=>caches.match('./'))))}});
""")
# a page the old installed app has never cached: opening it drops the saved copy and loads the newest game (saved coins stay)
(d/'update.html').write_text("""<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Updating Gully Rush</title><body style="background:#14110f;color:#fff;font:18px system-ui;display:grid;place-items:center;min-height:90vh"><p>Getting the newest version…</p><script>
(async()=>{try{const r=await navigator.serviceWorker.getRegistration('./');if(r)await r.unregister();for(const k of await caches.keys())if(k.startsWith('gully-rush'))await caches.delete(k);await fetch('./',{cache:'reload'})}catch(e){}location.replace('./')})()</script></body></html>
""")
