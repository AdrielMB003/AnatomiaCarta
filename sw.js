/* Hace instalable la página y la abre aunque no haya conexión.
   - La página: primero la red (así se ven los cambios al publicar) y, sin conexión, la última guardada.
   - indice_disenos.js / indice_es.js / indice_nombres.js y los pedazos de indice_partes/ ?v=…: se guardan una vez
     por versión (cambian de nombre al regenerarlos) y se borra la versión anterior de cada archivo.
   - indice_*_version.js y los .json (traducción, mecánicas, imágenes en español): primero la red; sin conexión, la última
     guardada (una sola copia por archivo).
   - aparte/*.js ?v=…: las partes de la página que se bajan al usarlas; una vez por versión.
   - Scryfall y otros sitios no pasan por aquí. */
const CACHE='mtg-v5';   // cambiar el número al modificar el manifiesto, los íconos o la imagen para compartir
const BASE=['./','index.html','manifest.webmanifest','favicon.ico','icono.svg','icono-192.png','icono-512.png','compartir.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(BASE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
async function redPrimero(req,clave){
  const c=await caches.open(CACHE);
  try{const r=await fetch(req); if(r.ok)c.put(clave||req,r.clone()); return r}
  catch(e){const g=await c.match(clave||req); if(g)return g; throw e}
}
async function unaVezPorVersion(req,url){
  const c=await caches.open(CACHE),g=await c.match(req); if(g)return g;
  const r=await fetch(req);
  if(r.ok){for(const k of await c.keys()){const u=new URL(k.url); if(u.pathname===url.pathname&&u.search!==url.search)c.delete(k)} c.put(req,r.clone())}
  return r;
}
self.addEventListener('fetch',e=>{
  const req=e.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==location.origin)return;
  if(url.pathname.startsWith('/c/'))return;   // enlaces compartidos: solo llevan a la carta, no hace falta guardarlos
  // La portada se guarda como index.html; las páginas de cartas (/carta/…), cada una con su dirección
  if(req.mode==='navigate'){e.respondWith(/^\/(index\.html)?$/.test(url.pathname)?redPrimero(req,'index.html'):redPrimero(req,url.pathname)); return}
  if(/\/(indice_(disenos|es|nombres)\.js|indice_partes\/[a-z]+_(cab|\d+)\.js)$/.test(url.pathname)&&url.searchParams.has('v')){e.respondWith(unaVezPorVersion(req,url)); return}
  if(/^\/aparte\/[\w-]+\.js$/.test(url.pathname)&&url.searchParams.has('v')){e.respondWith(unaVezPorVersion(req,url)); return}   // Creador y textos en inglés
  if(/\/indice(_es|_nombres|_partes)?_version\.js$/.test(url.pathname)){e.respondWith(redPrimero(req,url.pathname)); return}
  // traducción, mecánicas e imágenes en español (los cambia la tarea semanal o la comunidad): primero la red; sin conexión, la guardada
  if(/\.json$/.test(url.pathname)){e.respondWith(redPrimero(req,url.pathname)); return}
  e.respondWith(caches.match(req).then(g=>{const r=fetch(req).then(x=>{if(x.ok)caches.open(CACHE).then(c=>c.put(req,x.clone())); return x}).catch(()=>g); return g||r}));
});
