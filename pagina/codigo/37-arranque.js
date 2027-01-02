let SESION=null; try{SESION=JSON.parse(sessionStorage.getItem('mtg-sesion')||'null'); sessionStorage.removeItem('mtg-sesion'); const nv=performance.getEntriesByType('navigation')[0]; if(!nv||nv.type!=='reload')SESION=null}catch(e){SESION=null}   // solo al recargar: un enlace abierto en la misma pestaña manda
if(/^#mazo=/.test(location.hash)||!SESION||![-1,0,1,2,3].includes(SESION.tab))SESION=null;   // un enlace de mazo manda
{const conCarta=!!new URLSearchParams(location.search).get('carta'); let espera=null;
  if(SESION&&SESION.tab===1){tab(1); if(SESION.mazo&&mazos().some(m=>m.id===SESION.mazo)){const id=SESION.mazo; espera=new Promise(r=>setTimeout(()=>{try{abrirMazoIni(id,false)}finally{r()}},0))} else plegarLista(false)}
  else if(SESION&&SESION.tab>=2)tab(SESION.tab);
  else if(SESION&&SESION.tab===0&&conCarta)tab(0)
  else if((SESION&&SESION.tab<1)||(!conCarta&&!/^#mazo=/.test(location.hash))){tab(-1); espera=INI0}
  Promise.resolve(espera).catch(()=>{}).then(()=>requestAnimationFrame(()=>document.documentElement.classList.remove('arranque')))}
addEventListener('pagehide',()=>{try{const t=[-1,0,1,2,3].find(i=>!$('p'+(i+1)).hidden); sessionStorage.setItem('mtg-sesion',JSON.stringify({tab:t,mazo:t===1&&TL.length?DECKID:null}))}catch(e){}});
/* ---- Instalable (solo cuando la página está publicada en un sitio) ---- */
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
/* ---- cambio de idioma ---- */
async function ponerIdioma(L){if(L==='en'&&!window.TXEN){try{await aparte('textos-en')}catch(e){aviso2(tx('parteFalla')); return} TX.en=window.TXEN} LANG=L; LS.set('mtg-idioma',L); aplicarIdioma()}
function aplicarIdioma(){
  document.documentElement.lang=LANG; document.title=tx('pagTitulo');
  document.querySelectorAll('[data-i]').forEach(e=>e.textContent=tx(e.dataset.i));
  document.querySelectorAll('[data-ih]').forEach(e=>e.innerHTML=tx(e.dataset.ih));
  document.querySelectorAll('[data-ip]').forEach(e=>e.placeholder=tx(e.dataset.ip));
  document.querySelectorAll('[data-ia]').forEach(e=>e.setAttribute('aria-label',tx(e.dataset.ia)));
  document.querySelectorAll('[data-it]').forEach(e=>e.title=tx(e.dataset.it));
  document.querySelectorAll('[data-ialt]').forEach(e=>e.alt=tx(e.dataset.ialt));
  pintarMonb(); document.querySelectorAll('.idioma .ban').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.lang===LANG)); b.setAttribute('aria-haspopup','menu')});
  llenarDsg(); pintarIdx(); if(CRINI)idiomaCr(); if(typeof tqBarras==='function')setTimeout(()=>{try{tqBarras(); tqPintar(); colPintar(); busPintar(); colMazo(); colInicio()}catch(e){}},0)
  // Lo que ya está en pantalla se vuelve a escribir en el nuevo idioma
  if(actual&&$('res').style.display==='grid')show(actual.c,actual.local,'',++run,false,!!actual.soloEn);
  if($('dsg').value)pickDesign();
  pintarTrad(); TL.forEach(retraducirTile); pintarGrupos(); prog(); contar(); pintarRecientes(); pintarEstilos(); pintarMazos(); pintarStats(); pintarSubs(); pintarFranja(); pintarPrecioMazo(); pintarTema(); $('dherrest').textContent=''; if(!PDFVIVO)$('pdfest').textContent=''; if(!$('dpdf').hidden)pintarPdf();
  if(typeof descIdioma==='function')descIdioma();
  if(typeof pintarInicio==='function')pintarInicio(); if(ESTADO&&ESTADO.tipo!=='leyendo')estado(ESTADO.tipo,ESTADO.d);
  if(LANG==='es'&&TL.length)traducirMazo(); else ESTADOES='';
  if($('dmsg').dataset.k)$('dmsg').textContent=tx($('dmsg').dataset.k);
}
const IDCOMP=matchMedia('(min-width:721px) and (max-width:1199px)');
function idMenu(o){const m=$('idmenu'),b=document.querySelector('.idioma .ban[aria-pressed=true]'); m.hidden=!o; document.querySelectorAll('.idioma .ban').forEach(x=>x.setAttribute('aria-expanded',String(o&&x===b)));
  if(o){m.querySelectorAll('[data-lang]').forEach(x=>x.setAttribute('aria-checked',String(x.dataset.lang===LANG))); (m.querySelector('[aria-checked=true]')||m.firstElementChild).focus()}}
$('idmenu').onclick=e=>{const x=e.target.closest('[data-lang]'); if(!x)return; e.stopPropagation(); idMenu(false); document.querySelector('.idioma .ban[aria-pressed=true]').focus(); if(x.dataset.lang===LANG)return; ponerIdioma(x.dataset.lang)};
$('idmenu').onkeydown=e=>{const I=[...$('idmenu').querySelectorAll('[data-lang]')],k=I.indexOf(document.activeElement); if(e.key==='Escape'){idMenu(false); document.querySelector('.idioma .ban[aria-pressed=true]').focus()} else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault(); I[(k+(e.key==='ArrowDown'?1:I.length-1))%I.length].focus()}};
document.addEventListener('click',e=>{if(!$('idmenu').hidden&&!e.target.closest('.idioma'))idMenu(false)});
IDCOMP.addEventListener('change',()=>idMenu(false));
document.querySelector('.idioma').onclick=e=>{const b=e.target.closest('.ban'); if(!b)return; let L=b.dataset.lang; if(L===LANG){if(IDCOMP.matches){idMenu($('idmenu').hidden); return} if(!matchMedia('(max-width:720px)').matches)return; L=LANG==='es'?'en':'es'} ponerIdioma(L)};
aplicarIdioma();
if(MON.m!=='usd')traerDolar();
ponerVista(LS.get('mtg-vista')==='lista'?'lista':'galeria');
/* ---- Compartir el mazo por enlace: la lista (con los diseños elegidos) viaja comprimida en el propio enlace ----
   «#mazo=1z…»: versión 1, «z» = deflate (CompressionStream) o «t» = texto sin comprimir, en base64 apto para direcciones.
   Va después del «#», así no llega a ningún servidor. Las imágenes propias («Mía») no viajan. */
const b64u=u8=>{let s=''; for(let i=0;i<u8.length;i+=32768)s+=String.fromCharCode(...u8.subarray(i,i+32768)); return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const deB64u=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const flujo=(u8,f)=>new Response(new Blob([u8]).stream().pipeThrough(f)).arrayBuffer().then(b=>new Uint8Array(b));
async function enlaceMazo(txt){
  const d=new TextEncoder().encode(txt),base=location.href.split(/[?#]/)[0]+'#mazo=1';
  if(typeof CompressionStream!=='function')return base+'t'+b64u(d);
  return base+'z'+b64u(await flujo(d,new CompressionStream('deflate-raw')));
}
async function leerEnlaceMazo(h){
  const m=h.match(/^#mazo=1([zt])([A-Za-z0-9_-]+)$/); if(!m)throw new Error('roto');
  const d=deB64u(m[2]); if(m[1]==='t')return new TextDecoder().decode(d);
  if(typeof DecompressionStream!=='function')throw new Error('sincomp');
  return new TextDecoder().decode(await flujo(d,new DecompressionStream('deflate-raw')));
}
async function abrirCompartido(){
  if(!/^#mazo=/.test(location.hash))return; const h=location.hash;
  try{history.replaceState(null,'',location.href.split('#')[0])}catch(e){}
  tab(1); let txt;
  try{txt=await leerEnlaceMazo(h)}catch(e){plegarLista(false); $('dcuenta').textContent=tx(e.message==='sincomp'?'compSinComp':'compRoto'); return}
  $('deck').value=txt; contar(); const p=loadDeck(); estHerr(tx('compAbierto')); await p;
}
addEventListener('hashchange',abrirCompartido);
async function abrirCompartir(){
  if(!TL.length)return; const n=TL.filter(t=>t.c).length,mias=TL.some(t=>miaDe(t));
  $('compurl').value=''; $('compest').textContent=tx('compArmando'); $('compest').classList.remove('ok'); $('compnota').textContent=''; $('compsub').textContent=$('dnombre').textContent; $('compdlg').showModal();
  const u=await enlaceMazo(listaExportada()); $('compurl').value=u; $('compest').textContent='';
  $('compnota').textContent=tx('compLargo',u.length,TL.reduce((a,t)=>a+t.e.q,0)); $('compdlg').classList.toggle('conmias',mias);
  $('compcopiar').focus();
}
$('dcompartir').onclick=$('dcompartir2').onclick=abrirCompartir;
$('compx').onclick=()=>$('compdlg').close();
$('compurl').addEventListener('focus',e=>e.target.select());
$('compcopiar').onclick=async()=>{const u=$('compurl').value; if(!u)return; const ok=await copiarTexto(u); $('compest').textContent=tx(ok?'compCopiado':'compNoCopia'); $('compest').classList.toggle('ok',ok)};
$('compsis').onclick=async()=>{const u=$('compurl').value; if(!u)return; if(typeof navigator.share!=='function'){const ok=await copiarTexto(u); $('compest').textContent=ok?tx('compNoSistema'):tx('compNoCopia'); $('compest').classList.toggle('ok',ok); return} try{await navigator.share({title:$('dnombre').textContent,url:u})}catch(e){}};
$('compdlg').addEventListener('click',e=>{if(e.target===$('compdlg'))$('compdlg').close()});
abrirCompartido(); tqAbrirEnlace(); busAbrirEnlace();
if(!matchMedia('(max-width:720px)').matches)$('guia').open=true;
{const n=new URLSearchParams(location.search).get('carta'); if(n){if(!SESION||SESION.tab===0)tab(0); $('q').value=n; search(n)}}   // enlace compartido: …?carta=Nombre
if(history.state&&history.state.desc&&!history.state.ficha&&!new URLSearchParams(location.search).get('carta')&&!location.hash)abrirDesc('',true);
