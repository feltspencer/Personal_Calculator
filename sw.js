/* Cow-culator: release-scoped, cache-first app shell. Updates wait for old clients to close. */
'use strict';
const REV='2300', PREFIX='cow-'+encodeURIComponent(self.registration.scope)+'-', CACHE=PREFIX+REV;
const MATH='https://cdnjs.cloudflare.com/ajax/libs/mathjs/13.2.0/math.min.js';
const absolute=u=>new URL(u,self.registration.scope).href;
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const manifest=await fetch(absolute('asset-manifest.json'),{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Asset manifest missing');return r.json()});
 if(manifest.revision!==REV)throw Error('Mixed deployment revision');
 const cache=await caches.open(CACHE);
 try{
   await cache.addAll(manifest.assets.map(u=>new Request(absolute(u),{cache:'reload'})));
   // Verify content, not just successful URLs; catches partially deployed old files.
   for(const u of manifest.assets){if(u==='./asset-manifest.json')continue;const expected=manifest.sha256?.[u];if(!expected)throw Error('Missing asset checksum: '+u);const response=await cache.match(absolute(u));if(!response)throw Error('Missing cached asset: '+u);const bytes=await response.arrayBuffer();const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');if(digest!==expected)throw Error('Mixed or corrupted deployment: '+u)}
 }catch(e){await caches.delete(CACHE);throw e}
 // Best-effort CDN cache; local vendor is mandatory when configured in manifest.
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5000);try{const r=await fetch(MATH,{mode:'cors',cache:'no-store',signal:controller.signal});if(r.ok)await cache.put(MATH,r)}catch{}finally{clearTimeout(timer)}
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 // Old tabs have closed before normal activation. Keep previous scope caches for recovery.
 const keys=(await caches.keys()).filter(k=>k.startsWith(PREFIX)&&k!==CACHE).sort().reverse();
 await Promise.all(keys.slice(1).map(k=>caches.delete(k)));await self.clients.claim();
})()));

// Optional CAS cache is independent of app revision and uses a pinned runtime.
const CAS_BASE=new URL('cas-runtime/',self.registration.scope).href;
const CAS_CACHE='cow-cas-runtime-'+encodeURIComponent(self.registration.scope)+'-0.29.2';
const CAS_CDN='https://cdn.jsdelivr.net/pyodide/v0.29.2/full/';
async function casAsset(request){
 const rest=request.url.slice(CAS_BASE.length),m=/^(online|offline)\/([A-Za-z0-9_.+-]+)$/.exec(rest);
 if(!m||!(/^(pyodide(?:\.asm)?\.(?:js|wasm|mjs)|pyodide-lock\.json|python_stdlib\.zip)$/.test(m[2])||/^[A-Za-z0-9_.+-]+\.(?:whl|zip|metadata)$/.test(m[2])))return new Response('Unknown CAS asset',{status:404});
 const [,mode,file]=m,key=CAS_BASE+'files/'+file,cache=await caches.open(CAS_CACHE),hit=await cache.match(key);
 if(hit)return hit;
 if(mode==='offline')return new Response('CAS runtime is not fully cached',{status:503});
 try{const r=await fetch(CAS_CDN+file,{mode:'cors',cache:'no-store'});if(!r.ok)return new Response('CAS download failed',{status:r.status});
 const mime=file.endsWith('.wasm')?'application/wasm':/\.(?:js|mjs)$/.test(file)?'application/javascript':file.endsWith('.json')?'application/json':r.headers.get('content-type')||'application/octet-stream';
 // Use a same-origin response; the JS/WASM loader resolves subsequent resources relative to this path.
 const response=new Response(await r.arrayBuffer(),{headers:{'Content-Type':mime}});await cache.put(key,response.clone());return response;
 }catch(e){return new Response('CAS download/storage failed: '+String(e.message||e),{status:503});}
}

self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET')return;
 if(r.url.startsWith(CAS_BASE)){e.respondWith(casAsset(r));return;}
 const url=new URL(r.url);if(r.url!==MATH&&!r.url.startsWith(self.registration.scope))return;
 e.respondWith((async()=>{
 const cache=await caches.open(CACHE);
 if(r.mode==='navigate'&&(url.searchParams.has('recovery')||url.searchParams.has('fresh')))return await fetch(r,{cache:'no-store'});
 if(r.mode==='navigate'&&url.pathname===new URL('repair.html',self.registration.scope).pathname){try{return await fetch(r,{cache:'no-store'})}catch{return await cache.match(absolute('repair.html'))||Response.error()}}
 if(r.mode==='navigate'&&url.pathname===new URL('index.html',self.registration.scope).pathname)return await cache.match(absolute('index.html'))||fetch(r);
 if(r.mode==='navigate'&&url.pathname===new URL(self.registration.scope).pathname)return await cache.match(absolute('index.html'))||fetch(r);
 
 const hit=await cache.match(r);if(hit)return hit;
 // Older versioned requests use only their exact cached responses when available.
 if(url.searchParams.has('v')){for(const key of (await caches.keys()).filter(k=>k.startsWith(PREFIX)&&k!==CACHE)){const old=await (await caches.open(key)).match(r);if(old)return old}}
 const response=await fetch(r);if(r.url===MATH&&response.ok)try{await cache.put(r,response.clone())}catch{}return response;
 })());
});
