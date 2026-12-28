// Meu Ritmo: guarda só os arquivos do próprio app (casca). Dados pessoais nunca passam por aqui:
// qualquer pedido para outro endereço (Supabase) segue direto para a internet, sem cache.
const CACHE = "meu-ritmo-0.1.0-beta-202612282051";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (e) => {
  const r = e.request;
  const url = new URL(r.url);
  if (r.method !== "GET" || url.origin !== location.origin || !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  if (r.mode === "navigate") {
    // página: tenta a internet primeiro (pega versão nova), sem internet usa a última guardada
    e.respondWith(fetch(r).then((res) => {
      if (res.ok) { const copia = res.clone(); caches.open(CACHE).then((c) => c.put("./", copia)); }
      return res;
    }).catch(async () => (await caches.match("./")) || Response.error()));
    return;
  }
  // arquivos com nome fixo por versão (assets/, ícones): cache primeiro
  e.respondWith(caches.match(r).then((achou) => achou || fetch(r).then((res) => {
    if (res.ok && res.type === "basic") { const copia = res.clone(); caches.open(CACHE).then((c) => c.put(r, copia)); }
    return res;
  })));
});
