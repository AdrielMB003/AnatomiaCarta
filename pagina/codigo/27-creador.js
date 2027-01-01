/* ---- Creador: lo que hace falta antes de abrirlo ----
   El Creador (dibujo, glosario y editor) está en pagina/aparte/creador y se baja la primera vez que se usa.
   Aquí quedan sus cartas guardadas, que también leen Inicio y «Pasar a otro dispositivo». */
const CRDB={db:null,
  open(){return this.db||(this.db=new Promise(ok=>{try{const r=indexedDB.open('mtg-cartas',1); r.onupgradeneeded=()=>r.result.createObjectStore('c'); r.onsuccess=()=>ok(r.result); r.onerror=()=>ok(null)}catch(e){ok(null)}}))},
  async todo(){const d=await this.open(); if(!d)return []; return new Promise(ok=>{try{const out=[],q=d.transaction('c').objectStore('c').openCursor(); q.onsuccess=()=>{const x=q.result; if(!x)return ok(out); if(x.key!==BORR)out.push(x.value); x.continue()}; q.onerror=()=>ok(out)}catch(e){ok([])}})},
  async cambiar(f){const d=await this.open(); if(!d)throw new Error('db'); return new Promise((ok,ko)=>{try{const t=d.transaction('c','readwrite'); f(t.objectStore('c')); t.oncomplete=()=>ok(); t.onerror=t.onabort=()=>ko(t.error||new Error('db'))}catch(e){ko(e)}})},
  poner(v){return this.cambiar(o=>o.put(v,v.id))},quitar(id){return this.cambiar(o=>o.delete(id))},
  async uno(id){const d=await this.open(); if(!d)return null; return new Promise(ok=>{try{const q=d.transaction('c').objectStore('c').get(id); q.onsuccess=()=>ok(q.result||null); q.onerror=()=>ok(null)}catch(e){ok(null)}})}
};
const BORR='_borrador';
let CRINI=false;   // ¿ya se abrió?
// Devuelve si se pudo cargar. Mientras baja, la pantalla se ve pero no se puede tocar
async function cargarCreador(){
  const P=$('p3'); if(typeof iniciarCr!=='function'){P.setAttribute('aria-busy','true'); try{await aparte('creador')}catch(e){aviso2(tx('parteFalla')); return false}finally{P.removeAttribute('aria-busy')}}
  return true}
async function abrirCrear(){if(await cargarCreador())iniciarCr()}
// Desde el Identificador: el botón ⓘ del texto y «Crear carta de prueba» con la carta que está en pantalla
{const mq=matchMedia('(max-width:720px)'),mover=()=>{const v=$('txvoz'); if(mq.matches)$('txinfo').after(v); else{const fh=$('secTexto').querySelector('.fh'); fh.insertBefore(v,fh.querySelector('.fplg'))}}; mover(); mq.addEventListener('change',mover)}
new MutationObserver(()=>{const v=!$('txnota').textContent.trim(); $('txinfo').hidden=v; if(v){$('txnota').hidden=true; $('txinfo').setAttribute('aria-expanded','false')}}).observe($('txnota'),{childList:true,characterData:true,subtree:true});
$('txinfo').onclick=()=>{const b=$('txinfo'),o=b.getAttribute('aria-expanded')!=='true'; b.setAttribute('aria-expanded',String(o)); $('txnota').hidden=!o};
$('cmprueba').onclick=()=>{$('compartir').open=false; $('txprueba').click()};
$('cmcomparar').onclick=()=>{$('compartir').open=false; if($('dcmp'))abrirCmp()};
$('txprueba').onclick=async()=>{if(!actual)return; const c=actual.c; tab(2); $('crbase').value=actual.vistaNombre||fname(c); scrollTo({top:0,behavior:'smooth'}); if(await cargarCreador())traerCr(c)};
