/* ---- Carta ampliada ---- Al tocar la carta se ve lo más grande que entra en la pantalla; al tocarla otra vez se acerca a ese punto
   (se recorre con el dedo, la rueda o arrastrando). Las batallas y las cartas partidas se abren de costado, como se leen. */
const ZC={cara:0,giro:false,z:1};
function zcMedir(){
  const V=$('zcvis'),im=$('zcimg'),C=$('zccaja'),r=488/680,g=ZC.giro,W=V.clientWidth-16,H=V.clientHeight-16; if(W<1||H<1)return;
  const a=Math.min(W,H*(g?1/r:r)),an=(g?a*r:a)*ZC.z,al=an/r;   // an × al: la carta derecha; la caja es lo que ocupa ya girada
  C.style.width=(g?al:an)+'px'; C.style.height=(g?an:al)+'px'; im.style.width=an+'px'; im.style.height=al+'px'; im.style.transform='translate(-50%,-50%)'+(g?' rotate(90deg)':'');
  V.classList.toggle('cerca',ZC.z>1); $('zcz').querySelector('span').textContent=tx(ZC.z>1?'zcMenos':'zcMas'); $('zcz').setAttribute('aria-pressed',String(ZC.z>1))}
function zcAcercar(x,y){   // x, y: punto de la carta (0 a 1) que queda en el centro
  ZC.z=ZC.z>1?1:1.8; zcMedir(); const V=$('zcvis'),C=$('zccaja');
  if(ZC.z>1){V.scrollLeft=C.offsetLeft+x*C.offsetWidth-V.clientWidth/2; V.scrollTop=C.offsetTop+y*C.offsetHeight-V.clientHeight/2;
    const im=$('zcimg'),u=tamImg(im.dataset.chica,'png'); if(u!==im.src){const p=new Image(),de=im.dataset.chica; p.onload=()=>{if(im.dataset.chica===de)im.src=u}; p.src=u}}}
function zcPintar(){
  const F=[...document.querySelectorAll('#faces img')],f=F[ZC.cara]||F[0]; if(!f)return false; const im=$('zcimg'),u=f.getAttribute('src');
  im.dataset.chica=u; im.alt=f.alt; im.src=u; const G=tamImg(u,'large'); if(G!==u){const p=new Image(); p.onload=()=>{if(im.dataset.chica===u&&im.src===u)im.src=G}; p.src=G}
  $('zcnm').textContent=F.length>1&&f.alt||$('nm').textContent; $('zcv').hidden=F.length<2; zcMedir(); return true}
const zcAcostada=k=>{const c=actual&&(actual.vista||actual.c); return !!c&&(k===0&&esBatalla(c)||c.layout==='split'||/^(Plane|Phenomenon)\b/.test(c.type_line||''))};
function abrirZoom(){
  if(!actual)return; ZC.cara=CARA; ZC.z=1; ZC.giro=zcAcostada(CARA); const v=actual.vista||actual.c;
  $('zcinfo').textContent=v.set_name?v.set_name+' · #'+v.collector_number:''; LAMFIJA=-1; marcarParte(-1); globo(-1);
  if(!$('zcarta').open)$('zcarta').showModal(); if(!zcPintar())$('zcarta').close()}
$('faces').addEventListener('click',e=>{if(e.target.closest('img'))abrirZoom()});
$('lamzoom').onclick=abrirZoom; $('zcx').onclick=()=>$('zcarta').close(); addEventListener('resize',()=>{if($('zcarta').open)zcMedir()});
$('zcz').onclick=()=>zcAcercar(.5,.5); $('zcg').onclick=()=>{ZC.giro=!ZC.giro; ZC.z=1; zcMedir()};
$('zcv').onclick=()=>{ZC.cara=ZC.cara?0:1; ZC.z=1; ZC.giro=zcAcostada(ZC.cara); ponerCara(ZC.cara); zcPintar()};
{let a=null; const V=$('zcvis');   // arrastrar con el mouse cuando está cerca; un clic sin arrastrar acerca o aleja
  V.addEventListener('pointerdown',e=>{a={x:e.clientX,y:e.clientY,l:V.scrollLeft,t:V.scrollTop,m:false,raton:e.pointerType==='mouse'&&e.button===0}; if(a.raton)e.preventDefault()});
  addEventListener('pointermove',e=>{if(!a)return; if(Math.hypot(e.clientX-a.x,e.clientY-a.y)>6)a.m=true; if(a.m&&a.raton&&ZC.z>1){V.scrollLeft=a.l-(e.clientX-a.x); V.scrollTop=a.t-(e.clientY-a.y)}});
  addEventListener('pointerup',()=>setTimeout(()=>a=null,0)); addEventListener('pointercancel',()=>a=null);
  V.addEventListener('click',e=>{if(a&&a.m)return; const C=$('zccaja').getBoundingClientRect(),x=(e.clientX-C.left)/C.width,y=(e.clientY-C.top)/C.height; if(x<0||x>1||y<0||y>1){$('zcarta').close(); return} zcAcercar(x,y)})}
$('zcarta').addEventListener('close',()=>{$('zcimg').removeAttribute('src'); $('lamzoom').focus({preventScroll:true})});
// En el celular, la explicación va debajo de la carta (no la tapa) y el idioma de la imagen, junto al cambio de impresión
const FCEL=matchMedia('(max-width:720px)');
{const G=$('lamglobo'),I=$('fimg'),casa=[G.parentNode,G.nextSibling,I.parentNode,I.nextSibling],mover=()=>{if(FCEL.matches){$('lamina').after(G); document.querySelector('.fnav').after(I)} else{casa[0].insertBefore(G,casa[1]); casa[2].insertBefore(I,casa[3])}}; mover(); FCEL.addEventListener('change',()=>{LAMFIJA=-1; marcarParte(-1); globo(-1); mover()})}
// Globo: sale del número tocado y dice qué señala
function globo(i){
  const G=$('lamglobo'),b=i>=0?document.querySelector('#lammarcas .mk[data-i="'+i+'"]'):null;
  if(!b||!LAMIT[i]){G.hidden=true; document.querySelectorAll('#lammarcas .mk').forEach(x=>x.setAttribute('aria-expanded','false')); return}
  const [k,v0,ex]=LAMIT[i],v=CARA&&v0===tx('lamCaraGen')?tx('lamCaraDor'):v0,cel=FCEL.matches,izq=b.classList.contains('mi'),y=parseFloat(b.style.top);
  G.innerHTML='<span class="lgk"><i>'+(i+1)+'</i>'+esc(k)+'</span><b>'+esc(v)+'</b>'+(ex?'<p>'+esc(ex)+'</p>':'')+(cel?'<span class="lgnav"><button type="button" data-k="-1">'+esc(tx('lgAnt'))+'</button><button type="button" data-k="1">'+esc(tx('lgSig'))+'</button></span>':'')+'<button type="button" class="lgx" aria-label="'+esc(tx('cerrar2'))+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
  G.className='lamglobo '+(cel?'abajo':(izq?'gi':'gd')+(y>62?' arriba':'')); G.style.top=cel?'':y+'%'; G.hidden=false;
  if(cel)G.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});   // que no quede debajo del menú
  G.querySelectorAll('.lgnav button').forEach(x=>x.onclick=e=>{e.stopPropagation(); const M=[...document.querySelectorAll('#lammarcas .mk')].map(m=>+m.dataset.i).sort((a,b)=>a-b),n=M[(M.indexOf(i)+ +x.dataset.k+M.length)%M.length]; LAMFIJA=n; marcarParte(n); globo(n); $('lamglobo').querySelector('.lgnav [data-k="'+x.dataset.k+'"]').focus({preventScroll:true})});
  G.querySelector('.lgx').onclick=()=>{LAMFIJA=-1; marcarParte(-1); globo(-1); b.focus()};
  document.querySelectorAll('#lammarcas .mk').forEach(x=>x.setAttribute('aria-expanded',String(x===b)));
}
$('lammarcas').addEventListener('click',e=>{const b=e.target.closest('.mk'); if(!b)return; const i=+b.dataset.i; LAMFIJA=LAMFIJA===i?-1:i; marcarParte(LAMFIJA); globo(LAMFIJA)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('lamglobo').hidden){const i=LAMFIJA; LAMFIJA=-1; marcarParte(-1); globo(-1); const b=document.querySelector('#lammarcas .mk[data-i="'+i+'"]'); if(b)b.focus()}});
document.addEventListener('click',e=>{if(!$('lamglobo').hidden&&!e.target.closest('#lammarcas,#lamglobo,#lamlista')){LAMFIJA=-1; marcarParte(-1); globo(-1)}});
// Resalta la parte i sobre la carta (-1: ninguna). Con el mouse o el teclado se ve mientras se está en la fila;
// tocar o hacer clic en una fila la deja fija hasta tocarla otra vez.
function marcarParte(i){
  const Z=$('lamzona'),z=LAMACT&&i>=0?LAMACT[i]:null;
  document.querySelectorAll('#lamlista li[data-i]').forEach(li=>li.classList.toggle('on',+li.dataset.i===i));
  document.querySelectorAll('#lammarcas .mk').forEach(x=>{x.classList.toggle('on',+x.dataset.i===i); x.setAttribute('aria-expanded',String(+x.dataset.i===i&&!$('lamglobo').hidden))});
  if(!z){Z.hidden=true; return}
  Z.hidden=false; Z.className='lamzona'+(typeof z==='string'?' '+z:z[4]?' '+z[4]:'');
  Z.style.cssText=Array.isArray(z)?'left:'+z[0]+'%;top:'+z[1]+'%;width:'+z[2]+'%;height:'+z[3]+'%':'';
}
{const LL=$('lamlista'),fila=e=>{const li=e.target.closest&&e.target.closest('li[data-i]'); return li?+li.dataset.i:null};
  LL.addEventListener('pointerover',e=>{const i=fila(e); if(i!==null&&e.pointerType!=='touch')marcarParte(i)});
  LL.addEventListener('pointerleave',()=>marcarParte(LAMFIJA));
  LL.addEventListener('focusin',e=>{const i=fila(e); if(i!==null)marcarParte(i)});
  LL.addEventListener('focusout',()=>marcarParte(LAMFIJA));
  LL.addEventListener('click',e=>{const i=fila(e); if(i===null)return; LAMFIJA=LAMFIJA===i?-1:i; marcarParte(LAMFIJA)});
  LL.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return; const i=fila(e); if(i===null)return; e.preventDefault(); LAMFIJA=LAMFIJA===i?-1:i; marcarParte(LAMFIJA>=0?LAMFIJA:i)})}
// Precios: los trae Scryfall (el índice local no los tiene), guardados un día como el resto. En dos tiempos: la primera
// página (175 impresiones) enseguida; si hay más (tierras básicas, Sol Ring…), las otras dos recién cuando se mira la galería.
// p.ok: id → precios; p.lista: las impresiones inglesas traídas (con set, número e ids de compra); p.sig: la página que falta.
const PRE=new Map(),sigP=r=>r.has_more?r.next_page.replace('https://api.scryfall.com',''):null;
const sumarP=(p,M,r)=>{for(const x of r.data){if(x.prices)M.set(x.id,x.prices); p.lista.push(x)}};
const otraP=k=>{if(actual&&llave(actual.c)===k){pintarGaleria(); pintarPrecio(actual.c,actual.vista)}};
function precios(c){
  const k=llave(c); if(PRE.has(k))return PRE.get(k);
  const p=(async()=>{const M=new Map(),r=await conReintentos(()=>api(printsUrl(fname(c)))); sumarP(p,M,r); p.sig=sigP(r); return M})();
  p.lista=[]; p.pags=1;
  p.then(M=>{p.ok=M; otraP(k); if(galVis)preciosResto(c)},()=>{p.ok=null; otraP(k)});
  PRE.set(k,p); return p;
}
async function preciosResto(c){
  const k=llave(c),p=PRE.get(k); if(!p||!p.ok||!p.sig||p.cargando)return; p.cargando=true;
  while(p.sig&&p.pags<3){try{const r=await conReintentos(()=>api(p.sig)); sumarP(p,p.ok,r); p.sig=sigP(r); p.pags++}catch(e){break}}
  p.sig=null; p.cargando=false; otraP(k);   // con el tope de 3 páginas (525 impresiones) se da por completa, como antes
}
// La galería pide el resto de los precios cuando está en pantalla (y, si ya lo está, apenas llega la primera página)
let galVis=false;
if('IntersectionObserver' in window)new IntersectionObserver(es=>{galVis=es[es.length-1].isIntersecting; if(galVis&&actual)preciosResto(actual.c)},{rootMargin:'200px'}).observe($('galeria'));
else galVis=true;
const precioDe=(M,p)=>{const b=p._base||p; return (M&&M.get(b.id))||b.prices||null};
// Precio de referencia en dólares: el normal; si la impresión solo existe en foil (o foil grabado), ese.
const refUsd=q=>q?+q.usd||+q.usd_foil||+q.usd_etched||0:0;
const tienePr=q=>!!q&&['usd','eur','usd_foil','eur_foil','usd_etched'].some(k=>q[k]);
// Todos los precios de una impresión en orden: normal, después foil y foil grabado.
const listaPr=q=>[['usd','USD',''],['eur','EUR',''],['usd_foil','USD','prFoil'],['eur_foil','EUR','prFoil'],['usd_etched','USD','prGrab']].filter(([k])=>q&&q[k]).map(([k,m,t])=>(m==='USD'?plata(q[k]):m+' '+numP(q[k]))+(t?' '+tx(t):''));
// Enlace a Cardmarket sin los datos de seguimiento de Scryfall (con ellos Cardmarket bloquea la visita)
function enlaceCm(u,nombre){const id=String(u||'').match(/[?&]idProduct=(\d+)/),lg=LANG==='es'?'es':'en';
  return id?'https://www.cardmarket.com/'+lg+'/Magic/Products?idProduct='+id[1]:'https://www.cardmarket.com/'+lg+'/Magic/Products/Search?searchString='+encodeURIComponent(nombre)}
const numP=v=>(+v).toLocaleString(LANG,{minimumFractionDigits:2,maximumFractionDigits:2});
