// Meu Ritmo: guarda só uma lista fechada de arquivos do próprio app (casca), gerada na montagem.
// Dados pessoais nunca passam por aqui: pedidos ao Supabase (outro endereço) seguem direto, sem cache.
// O endereço é dividido com outro app: só mexemos em caches com o prefixo "meu-ritmo-".
const PREFIXO = "meu-ritmo-";
const CACHE = PREFIXO + "0.2.0-beta-202612282145";
const ARQUIVOS = ["assets/index-BwXkTWvM.js","assets/index-D4nmszbW.css","favicon.svg","icones/apple-touch-icon.png","icones/icone-192.png","icones/icone-512.png","icones/icone-maskable-512.png","manifest.webmanifest"]; // caminhos relativos ao escopo, ex.: "assets/index-xxx.js"

const escopo = new URL(self.registration.scope);
const LISTA = new Set(ARQUIVOS.map((a) => new URL(a, escopo).pathname));
const PAGINA = new URL("./", escopo).pathname;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll([PAGINA, ...LISTA])).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith(PREFIXO) && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET") return;
  const url = new URL(r.url);
  if (url.origin !== location.origin) return;
  if (r.mode === "navigate" && url.pathname.startsWith(escopo.pathname)) {
    // página: internet primeiro (pega versão nova); sem internet, a última guardada
    e.respondWith(fetch(r).then((res) => {
      if (res.ok) { const copia = res.clone(); caches.open(CACHE).then((c) => c.put(PAGINA, copia)); }
      return res;
    }).catch(async () => (await caches.match(PAGINA, { cacheName: CACHE })) || Response.error()));
    return;
  }
  if (!LISTA.has(url.pathname)) return; // fora da lista: nem guarda, nem responde
  e.respondWith(caches.match(url.pathname, { cacheName: CACHE }).then((achou) => achou || fetch(r)));
});
