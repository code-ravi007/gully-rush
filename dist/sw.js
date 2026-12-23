const V='gully-rush-a1bac0a2cd';
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(['./','assets/manifest.webmanifest','assets/icon-192.png','assets/icon-512.png'].map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{const u=(e.data&&e.data.urls||[]).filter(x=>x.startsWith(location.origin));e.waitUntil(caches.open(V).then(c=>Promise.all(u.map(x=>c.match(x).then(h=>h||c.add(x).catch(()=>0))))))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
if(r.mode==='navigate'){e.respondWith(caches.open(V).then(c=>c.match('./')).then(old=>new Promise(ok=>{const t=old&&setTimeout(()=>ok(old),2500);fetch(r,{cache:'no-cache'}).then(res=>{clearTimeout(t);if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put('./',cp))}ok(res.ok||!old?res:old)}).catch(()=>{clearTimeout(t);ok(old||Response.error())})})));return}
e.respondWith(caches.match(r,{ignoreSearch:true}).then(h=>h||fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match('./'))))});
