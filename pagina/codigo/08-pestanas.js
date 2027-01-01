/* ---- pestañas y carga del mazo ---- */
// -1 es Inicio; 0, 1 y 2 son Identificador, Mazos y Creador (como antes)
// Pantalla de inicio del Identificador: sin carta, con el buscador vacío y lo buscado hace poco
function inicioIdent(){
  run++; if(typeof salirImpv==='function')salirImpv(); cerrarCmp(); FOTOAV=null; estado(null); quitarFoto(); msg(''); cerrarAc();
  $('q').value=''; $('qx').hidden=true; $('fotoaviso').hidden=true; verRes(false); pintarRecientes();
  try{const u=new URL(location.href); if(u.searchParams.has('carta')){u.searchParams.delete('carta'); history.replaceState(null,'',u.pathname+(u.search||'')+u.hash)}}catch(e){}
  scrollTo({top:0});
}
function tab(n){if(n>=0)medirUso(['identificador','mazos','creador','mis-cartas'][n]); callar(); document.body.classList.toggle('enini',n===-1); [-1,0,1,2,3].forEach(i=>{const b=$('tab'+(i+1)); b.setAttribute('aria-selected',i===n); b.tabIndex=i===n?0:-1; $('p'+(i+1)).hidden=i!==n}); document.querySelectorAll('#navcel [data-t]').forEach(b=>{if(b.dataset.t==='esc')return; if(+b.dataset.t===n)b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current')}); if(n===1){cargarIndice(); if(LANG==='es')cargarIndiceEs()} if(n===2)abrirCrear(); if(typeof mcTab==='function')mcTab(n)}
$('tab0').onclick=()=>{tab(-1); pintarInicio()}; $('tab1').onclick=()=>{tab(0); inicioIdent()}; $('tab2').onclick=()=>tab(1); $('tab3').onclick=()=>tab(2); $('tab4').onclick=()=>tab(3);
/* ---- Mis cartas ---- La colección y el intercambio son dos partes de una misma sección. Conservan el trato de una ventana (open, showModal, close y el
   aviso «close»), porque el escáner, los enlaces y la ficha las abren y las cierran así. */
const MC={s:LS.get('mtg-mis')==='t'?'t':'c',de:{c:'coldlg',t:'tqdlg'}};
for(const k of ['c','t']){const e=$(MC.de[k]); Object.defineProperty(e,'open',{get:()=>e.hasAttribute('open')});
  e.close=()=>{if(!e.open)return; e.removeAttribute('open'); e.dispatchEvent(new Event('close'))};
  e.showModal=()=>{$(MC.de[k==='c'?'t':'c']).close(); MC.s=k; LS.set('mtg-mis',k); e.setAttribute('open',''); document.querySelectorAll('.mcseg button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.s===k))); if($('p4').hidden){tab(3); scrollTo({top:0})}}}
function mcTab(n){if(n!==3){$('coldlg').close(); $('tqdlg').close()} else if(!$('coldlg').open&&!$('tqdlg').open)MC.s==='t'?abrirTrueque():abrirCol()}
document.querySelector('.mcseg').onclick=e=>{const b=e.target.closest('button'); if(b&&!$(MC.de[b.dataset.s]).open)b.dataset.s==='t'?abrirTrueque():abrirCol()};
document.querySelectorAll('.ini-b').forEach(b=>b.onclick=()=>{tab(+b.dataset.ir); $('tab'+(+b.dataset.ir+1)).focus()});
$('cablogo').onclick=e=>{e.preventDefault(); tab(-1); pintarInicio(); $('tab0').focus()};
document.querySelectorAll('#navcel [data-t]').forEach(b=>b.onclick=()=>{const t=b.dataset.t; if(t==='esc'){tab(0); escanear(); return} tab(+t); if(t==='0')inicioIdent(); if(t==='-1')pintarInicio(); scrollTo({top:0})});
document.querySelector('#navcel [data-t="0"]').setAttribute('aria-current','page');
$('tabs').onkeydown=e=>{const O=[-1,0,1,3,2],p=Math.max(0,O.findIndex(i=>$('tab'+(i+1)).getAttribute('aria-selected')==='true')),k=e.key==='ArrowRight'?O[Math.min(4,p+1)]:e.key==='ArrowLeft'?O[Math.max(0,p-1)]:e.key==='Home'?-1:e.key==='End'?2:null; if(k!==null){e.preventDefault(); tab(k); $('tab'+(k+1)).focus()}};
