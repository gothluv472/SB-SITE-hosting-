// Service worker: deixa a loja instalável como app e abrir rápido.
// Só guarda em cache arquivos estáticos. NUNCA guarda respostas da API (dados de clientes/pedidos).
const CACHE = 'sbm-v1';
const ASSETS = ['/', '/index.html', '/css/base.css', '/css/store.css', '/js/common.js', '/js/store.js', '/manifest.webmanifest', '/icons/icon-192.png'];

self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS))); self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/admin')) return; // sempre online
  // Rede primeiro (conteúdo sempre atualizado), cache se estiver sem internet
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok && (url.pathname.startsWith('/uploads/') || ASSETS.includes(url.pathname) || url.pathname.startsWith('/fonts/'))) {
      const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy));
    }
    return r;
  }).catch(() => caches.match(e.request).then((m) => m || caches.match('/index.html'))));
});
