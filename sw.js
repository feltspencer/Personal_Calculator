/* CalcLab 1.5.1 recovery: versioned files prevent old/new script mixtures.
   The local application is cached; the Math.js CDN remains optional; SymPy/Pyodide
   requires connectivity for first use. All cache replacements preserve localStorage. */
'use strict';
const CACHE = 'calclab-v170-20261216';
const REV = '?v=151'; // Unchanged 1.5.1 assets retain their hashes
const SCRIPT_FILES = [
  'offline-core.js','editor.js','graph.js','advanced.js','core.js',
  'enhancements.js','ui11.js','foundation.js','foundation-bridge.js',
  'mathview13.js','interaction13.js','parameters13.js','graph14.js',
  'engine15.js','upgrade15.js'
];
const STYLE_FILES = ['ui11.css','interface13.css','engine15.css'];
const LOCAL = [
  './','./index.html','./repair.html','./manifest.webmanifest','./icon.svg',
  './symbolic15.py','./cas15.worker.js','./sw.js',
  ...SCRIPT_FILES.map(f => './' + f + REV),
  ...STYLE_FILES.map(f => './' + f + REV),
  './design16.css?v=160','./design16.js?v=160',
  './design17.css?v=170','./editor17.js?v=170'
];
const MATH = 'https://cdnjs.cloudflare.com/ajax/libs/mathjs/13.2.0/math.min.js';

self.addEventListener('install', event => event.waitUntil((async () => {
  // The new service worker won't activate if some required file wasn't uploaded.
  // This prevents a partially populated offline cache from being advertised as ready.
  const cache = await caches.open(CACHE);
  await cache.addAll(LOCAL);
  await self.skipWaiting();
})()));

self.addEventListener('activate', event => event.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(k => k.startsWith('calclab-') && k !== CACHE)
    .map(k => caches.delete(k)));
  await self.clients.claim();
})()));

async function storeIfValid(request, response) {
  if (response && response.ok) {
    const copy = response.clone();
    try { await (await caches.open(CACHE)).put(request, copy); } catch (_) {}
  }
  return response;
}
async function onlineFirst(request, isNavigation) {
  try { return await storeIfValid(request, await fetch(request)); }
  catch (_) {
    const cache = await caches.open(CACHE);
    return await cache.match(request) || (isNavigation ? await cache.match('./index.html') : undefined)
      || Response.error();
  }
}
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  if (request.url === MATH) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const old = await cache.match(request);
      if (old) return old;
      const response = await fetch(request);
      if (response && (response.ok || response.type === 'opaque')) {
        cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    })());
    return;
  }
  if (new URL(request.url).origin !== self.location.origin) return;
  // On a connection, prefer the files from the active GitHub Pages deployment;
  // offline, use the exact versioned files cached during installation.
  event.respondWith(onlineFirst(request, request.mode === 'navigate'));
});
