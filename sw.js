<<<<<<< Updated upstream
/* App shell is available offline. Remote Math.js is optional and is not pre-cached. */
const CACHE='calclab-v14-20261216';
const ASSETS=['./','./index.html','./ui11.css','./ui11.js','./foundation.js','./foundation-bridge.js','./mathview13.js','./interaction13.js','./interface13.css','./parameters13.js','./offline-core.js','./editor.js','./core.js','./enhancements.js','./graph.js','./graph14.js','./advanced.js','./icon.svg','./manifest.webmanifest'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(names=>Promise.all(names.filter(n=>n.startsWith('calclab-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
=======
/* CalcLab 1.5: offline shell + opportunistic cache of the advanced Math.js script.
   Pyodide/SymPy are large, opt-in downloads and are NOT guaranteed offline. */
const CACHE='calclab-v15-20261216';
const LOCAL=['./','./index.html','./ui11.css','./ui11.js','./foundation.js','./foundation-bridge.js','./mathview13.js','./interaction13.js','./interface13.css','./parameters13.js','./offline-core.js','./editor.js','./core.js','./enhancements.js','./graph.js','./graph14.js','./advanced.js','./engine15.js','./engine15.css','./upgrade15.js','./symbolic15.py','./cas15.worker.js','./icon.svg','./manifest.webmanifest','./sw.js'];
const MATH='https://cdnjs.cloudflare.com/ajax/libs/mathjs/13.2.0/math.min.js';
self.addEventListener('install',event=>event.waitUntil(
 caches.open(CACHE).then(cache=>cache.addAll(LOCAL)).then(()=>self.skipWaiting())
));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith('calclab-')&&k!==CACHE).map(k=>caches.delete(k)));
 await self.clients.claim();
 // Best effort only; never prevent activation because of an offline/CDN failure.
 try{const req=new Request(MATH,{mode:'no-cors'}),cache=await caches.open(CACHE);
   if(!await cache.match(req)){
     const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),8000);
     try{const response=await fetch(req,{signal:controller.signal});
       if(response&&(response.ok||response.type==='opaque'))await cache.put(req,response.clone())
     }finally{clearTimeout(timer)}
   }
 }catch{}
})()));
>>>>>>> Stashed changes
self.addEventListener('fetch',event=>{
 const req=event.request;if(req.method!=='GET')return;
 if(req.url===MATH){event.respondWith((async()=>{
   const cache=await caches.open(CACHE),stored=await cache.match(req);
   if(stored)return stored;
   const response=await fetch(req);if(response.ok||response.type==='opaque')cache.put(req,response.clone()).catch(()=>{});
   return response
 })());return}
 const url=new URL(req.url);if(url.origin!==self.location.origin)return;
 if(req.mode==='navigate'){
   event.respondWith(fetch(req).then(response=>{
     if(response.ok){const copy=response.clone();caches.open(CACHE).then(c=>c.put(req,copy)).catch(()=>{});}
     return response
   }).catch(()=>caches.match(req).then(r=>r||caches.match('./index.html'))));return
 }
 event.respondWith(caches.match(req).then(stored=>stored||fetch(req).then(response=>{
   if(response.ok){const copy=response.clone();caches.open(CACHE).then(c=>c.put(req,copy)).catch(()=>{});}
   return response
 })))
});
