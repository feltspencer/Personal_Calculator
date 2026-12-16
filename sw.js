/* App shell is available offline. Remote Math.js is optional and is not pre-cached. */
const CACHE='calclab-v14-20261216';
const ASSETS=['./','./index.html','./ui11.css','./ui11.js','./foundation.js','./foundation-bridge.js','./mathview13.js','./interaction13.js','./interface13.css','./parameters13.js','./offline-core.js','./editor.js','./core.js','./enhancements.js','./graph.js','./graph14.js','./advanced.js','./icon.svg','./manifest.webmanifest'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(names=>Promise.all(names.filter(n=>n.startsWith('calclab-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const r=event.request;if(r.method!=='GET'||new URL(r.url).origin!==self.location.origin)return;
 if(r.mode==='navigate'){
  event.respondWith(fetch(r).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(r,copy))}return res}).catch(()=>caches.match(r).then(cached=>cached||caches.match('./index.html'))));return
 }
 event.respondWith(caches.match(r).then(cached=>cached||fetch(r).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(r,copy))}return res})))
});
