/* The Cow-culator 1.35: versioned files prevent old/new script mixtures.
   The local application is cached; the Math.js CDN remains optional; SymPy/Pyodide
   requires connectivity for first use. All cache replacements preserve localStorage. */
'use strict';
const CACHE = 'calclab-v1350';
const REV = '?v=1350';
const SCRIPT_FILES = [
  'offline-core.js','editor.js','graph.js','advanced.js','core.js',
  'enhancements.js','workspace.js','foundation.js','foundation-bridge.js',
  'mathview.js','interaction.js','parameters.js','graph-interactions.js',
  'engine.js','engine-integration.js','experience.js','refinement.js'
];
const STYLE_FILES = ['workspace.css','interface.css','engine.css'];
const LOCAL = [
  './','./index.html','./repair.html','./manifest.webmanifest','./icon.svg','./apple-touch-icon.png','./apple-touch-icon.png?v=1350',
  './symbolic.py','./cas.worker.js','./sw.js',
  ...SCRIPT_FILES.map(f => './' + f + REV),
  ...STYLE_FILES.map(f => './' + f + REV),
  './design-system.css?v=1350','./design-system.js?v=1350',
  './function-editor.css?v=1350','./function-editor.js?v=1350'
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
