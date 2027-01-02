/* ---- pestañas y carga del mazo ---- */
// -1 es Inicio; 0 es la ficha de una carta, que se abre desde Inicio y no tiene pestaña propia; 1, 2 y 3 son Mazos, Creador y Mis cartas
const PEST={'-1':'tab0',0:'tab0',1:'tab2',2:'tab3',3:'tab4'};
// Una sola búsqueda: el campo de Inicio o el que queda arriba de la ficha. Las sugerencias acompañan al que está a la vista
const enIni=()=>!$('p0').hidden,qa=()=>$(enIni()?'iq':'q'),qbarra=()=>$(enIni()?'iniform':'qbar');
// «Describir la carta» es una segunda pantalla de Inicio (pagina/aparte/describir); recuerda por dónde iba al volver de una ficha
const DES={on:false,y:0};
function verDesc(on){DES.on=on; $('ini').hidden=on; $('desc').hidden=!on}
async function abrirDesc(t,volviendo){
  try{await aparte('describir')}catch(e){aviso2(tx('parteFalla')); return}
  if(!volviendo){const d=history.state&&history.state.ficha; try{const u=new URL(location.href); u.searchParams.delete('carta'); history[d?'replaceState':'pushState']({desc:1},'',u.pathname+u.search)}catch(e){} medirUso('describir')}
  const y=volviendo?DES.y:0; inicioIdent(true); verDesc(true); tab(-1); descMostrar(t||'',volviendo); scrollTo({top:y})}
function irInicio(){const s=history.state||{},v=!!(s.ficha||s.desc); inicioIdent(v); verDesc(false); tab(-1); pintarInicio(); if(v)history.go(s.ficha&&s.desc?-2:-1)}
// «Atrás» en una carta abierta desde Inicio vuelve a Inicio, en vez de salir de la página
addEventListener('popstate',e=>{if(location.hash)return; const n=new URLSearchParams(location.search).get('carta'); document.querySelectorAll('dialog[open]').forEach(d=>d.close());
  if(n&&e.state&&e.state.ficha){tab(0,true); $('q').value=n; search(n)} else if(!n&&e.state&&e.state.desc&&!e.state.ficha)abrirDesc('',true); else if(!n&&(!enIni()||DES.on)){inicioIdent(true); verDesc(false); tab(-1); pintarInicio()}});
// Deja la ficha vacía
function inicioIdent(sinUrl){
  run++; if(typeof salirImpv==='function')salirImpv(); cerrarCmp(); FOTOAV=null; estado(null); quitarFoto(); msg(''); cerrarAc();
  $('q').value=$('iq').value=''; $('qx').hidden=true; $('fotoaviso').hidden=true; verRes(false); pintarRecientes();
  if(!sinUrl)try{const u=new URL(location.href); if(u.searchParams.has('carta')){u.searchParams.delete('carta'); history.replaceState(null,'',u.pathname+(u.search||'')+u.hash)}}catch(e){}
  scrollTo({top:0});
}
function tab(n,volviendo){if(n===0&&enIni()&&!volviendo)try{history.pushState(DES.on?{ficha:1,desc:1}:{ficha:1},'',location.href)}catch(e){} cerrarAc(); if(n>=0)medirUso(['identificador','mazos','creador','mis-cartas'][n]); callar(); document.body.classList.toggle('enini',n===-1); [-1,0,1,2,3].forEach(i=>$('p'+(i+1)).hidden=i!==n); for(const id of new Set(Object.values(PEST))){const b=$(id),s=PEST[n]===id; b.setAttribute('aria-selected',s); b.tabIndex=s?0:-1} if(n<1)qbarra().append($('qdrop')); document.querySelectorAll('#navcel [data-t]').forEach(b=>{if(b.dataset.t==='esc')return; if(+b.dataset.t===(n||-1))b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current')}); if(n===1){cargarIndice(); if(LANG==='es')cargarIndiceEs()} if(n===2)abrirCrear(); if(typeof mcTab==='function')mcTab(n)}
$('tab0').onclick=irInicio; $('tab2').onclick=()=>tab(1); $('tab3').onclick=()=>tab(2); $('tab4').onclick=()=>tab(3);
/* ---- Mis cartas ---- La colección, lo que se busca y el intercambio son las partes de una misma sección. Conservan el trato de una ventana (open, showModal, close y el
   aviso «close»), porque el escáner, los enlaces y la ficha las abren y las cierran así. */
const MC={s:['t','b'].includes(LS.get('mtg-mis'))?LS.get('mtg-mis'):'c',de:{c:'coldlg',b:'busdlg',t:'tqdlg'},abre:{c:()=>abrirCol(),b:()=>abrirBusco(),t:()=>abrirTrueque()}};
for(const k of ['c','b','t']){const e=$(MC.de[k]); Object.defineProperty(e,'open',{get:()=>e.hasAttribute('open')});
  e.close=()=>{if(!e.open)return; e.removeAttribute('open'); e.dispatchEvent(new Event('close'))};
  e.showModal=()=>{for(const o in MC.de)if(o!==k)$(MC.de[o]).close(); MC.s=k; LS.set('mtg-mis',k); e.setAttribute('open',''); document.querySelectorAll('.mcseg button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.s===k))); if($('p4').hidden){tab(3); scrollTo({top:0})}}}
function mcTab(n){const D=Object.values(MC.de).map(i=>$(i)); if(n!==3)D.forEach(d=>d.close()); else if(!D.some(d=>d.open))MC.abre[MC.s]()}
document.querySelector('.mcseg').onclick=e=>{const b=e.target.closest('button'); if(b&&!$(MC.de[b.dataset.s]).open)MC.abre[b.dataset.s]()};
$('cablogo').onclick=e=>{e.preventDefault(); irInicio(); $('tab0').focus()};
document.querySelectorAll('#navcel [data-t]').forEach(b=>b.onclick=()=>{const t=b.dataset.t; if(t==='esc'){escanear(); return} if(t==='-1')irInicio(); else tab(+t); scrollTo({top:0})});
document.querySelector('#navcel [data-t="-1"]').setAttribute('aria-current','page');
$('tabs').onkeydown=e=>{const O=[-1,1,3,2],p=Math.max(0,O.findIndex(i=>$(PEST[i]).getAttribute('aria-selected')==='true')),k=e.key==='ArrowRight'?O[Math.min(3,p+1)]:e.key==='ArrowLeft'?O[Math.max(0,p-1)]:e.key==='Home'?-1:e.key==='End'?2:null; if(k!==null){e.preventDefault(); k<0?irInicio():tab(k); $(PEST[k]).focus()}};
