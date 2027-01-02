/* ---- Cartas que busco ----
   Lista guardada en este navegador (mtg-busco). Vale cualquier edición: se guarda el nombre y, como referencia, el precio de la más barata.
   Se comparte entera en el enlace («#busco=1z…»), sin pasar por ningún servidor. Quien la abre marca las que tiene y responde. */
const busLim=L=>{const M=new Map(); for(const x of Array.isArray(L)?L:[])if(x&&typeof x.n==='string'&&x.n&&x.n.length<=200&&M.size<300&&!M.has(colK(x.n)))M.set(colK(x.n),{n:x.n,v:typeof x.v==='string'&&x.v||x.n,q:Math.min(99,Math.max(1,x.q|0)),de:typeof x.de==='string'?x.de.slice(0,120):'',usd:+x.usd||0,img:/^https:\/\/cards\.scryfall\.io\//.test(x.img)?x.img:'',a:+x.a||0}); return [...M.values()]};
const busLeer=()=>{let J=null; try{J=JSON.parse(LS.get('mtg-busco')||'null')}catch(e){} return {L:busLim(J&&J.L),t:J&&+J.t||0}};
const BUS={...busLeer(),antes:null,aj:null,pide:0};
const busGuardar=()=>LS.set('mtg-busco',JSON.stringify({t:BUS.t,L:BUS.L})),busDe=n=>BUS.L.find(x=>colK(x.n)===colK(n)),busN=L=>L.reduce((a,x)=>a+x.q,0),busT=L=>L.reduce((a,x)=>a+x.q*x.usd,0);
addEventListener('storage',e=>{if(e.key==='mtg-busco'){Object.assign(BUS,busLeer(),{antes:null}); busPintar(); busFicha()}});
// Pedir dos veces lo mismo no lo duplica: queda la cantidad mayor
function busSumar(n,v,q,de){const ya=busDe(n); BUS.antes=null; if(ya){ya.q=Math.max(ya.q,q); if(de)ya.de=de; return ya} const x={n:n.split(' // ')[0],v:(v||n).split(' // ')[0],q:Math.min(99,q),de:de||'',usd:0,img:'',a:Date.now()}; BUS.L.unshift(x); if(BUS.L.length>300)BUS.L.length=300; return x}
function busCambio(){busGuardar(); busPintar(); busFicha(); busCompletar()}
async function busCompletar(){   // imagen y precio más barato, de a tandas; los precios se renuevan una vez por día
  if(BUS.pide)return; BUS.pide=1; const L=BUS.aj?BUS.aj.L:BUS.L,viejo=!BUS.aj&&Date.now()-BUS.t>864e5; let F=L.filter(x=>viejo||!x.img),bien=true;
  try{for(let i=0;i<F.length;){const B=[]; let len=0; while(i<F.length&&(!B.length||len+F[i].n.length+8<=880)){B.push(F[i]); len+=F[i].n.length+8; i++}
    try{const j=await api('/cards/search?unique=cards&q='+encodeURIComponent('('+B.map(x=>'!"'+x.n.replace(/"/g,'')+'"').join(' or ')+') prefer:usd-low game:paper'));
      for(const c of j.data||[])for(const x of B)if(colK(c.name)===colK(x.n)){x.usd=refUsd(c.prices)||0; x.img=(img0(c)||'').replace('/normal/','/small/')}}
    catch(e){if(e.message!=='404')bien=false}
    if(L===BUS.L)busGuardar(); busPintar()}}finally{BUS.pide=0}
  if(bien&&L===BUS.L){if(viejo)BUS.t=Date.now(); busGuardar()}
  if((BUS.aj?BUS.aj.L:BUS.L)!==L||(bien&&BUS.L.some(x=>!x.img&&!F.includes(x))))busCompletar()}
const busX='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
function busFila(x,i){const A=BUS.aj,t=colTiene(x.n),pr=x.usd?tx('busDesde',plata(x.usd)):x.img?tx('sinPrecioT'):'',img=x.img?'<img src="'+esc(x.img)+'" alt="" width="52" height="72" loading="lazy">':'<span class="tqsi"></span>',nom='<button type="button" class="busnom">'+esc(x.v)+'</button>',hay=t?'<small class="bushay">'+esc(tx('busHay',t))+'</small>':'';
  if(A)return '<li data-i0="'+i+'"'+(A.si.has(i)?' class="si"':'')+'>'+img+'<div class="tqm"><b>'+nom+'</b><small>'+esc(tx('busPide',x.q)+(pr?' · '+pr:''))+'</small>'+hay+'</div><label class="bussi"><input type="checkbox"'+(A.si.has(i)?' checked':'')+' aria-label="'+esc(tx('busTengo')+': '+x.v)+'"><span>'+esc(tx('busTengo'))+'</span></label></li>';
  return '<li data-i0="'+i+'">'+img+'<div class="tqm"><b>'+nom+'</b>'+(x.de?'<small>'+esc(tx('busPara',x.de))+'</small>':'')+hay+'<div class="tqf"><span class="tqq"><button type="button" class="tqmenos" aria-label="'+esc(tx('tqMenos',x.v))+'"'+(x.q<2?' disabled':'')+'>−</button><b>'+x.q+'</b><button type="button" class="tqmas" aria-label="'+esc(tx('tqMas',x.v))+'">+</button></span><span class="colpr"><b>'+esc(pr)+'</b></span></div></div><button type="button" class="tqqu" aria-label="'+esc(tx('tqQuitar',x.v))+'">'+busX+'</button></li>'}
const busYa=()=>BUS.L.filter(x=>colTiene(x.n)>=x.q);
function busPintar(){
  if(!$('busdlg').open)return; const A=BUS.aj,L=A?A.L:BUS.L,n=busN(L),T=busT(L);
  $('busdlg').classList.toggle('ajena',!!A); $('bush').textContent=tx(A?'busAjT':'busT'); $('busres').textContent=n?tx('busRes',n,T?plata(T):''):'';
  $('busaj').hidden=!A; $('busher').hidden=!!A; $('busini').hidden=!!A||n>0||!!BUS.antes; $('bus').hidden=!n;
  if(A){$('busaj').querySelector('b').textContent=tx('busAjN',A.si.size,L.length); $('busaj').querySelector('span').textContent=tx(COL.L.length?'busAjD':'busAjD0')}
  const Y=A?[]:busYa(); $('busya').hidden=!Y.length; if(Y.length)$('busyat').textContent=tx('busYa',Y.length);
  // En la lista de otra persona van primero las que uno tiene; el orden no cambia al marcar
  $('bus').innerHTML=(A?A.orden:L.map((x,i)=>i)).map(i=>busFila(L[i],i)).join('');
  $('busdlg').querySelector('.tqpie').hidden=!n&&!BUS.antes; $('busvac').hidden=!!A; $('busvac').textContent=tx(BUS.antes?'tqDes':'colVac'); $('busvac').disabled=!n&&!BUS.antes; for(const b of [$('buscomp'),$('busqrb')]){b.hidden=!!A; b.disabled=!n}
  for(const b of [$('busdoy'),$('busavisa')]){b.hidden=!A; b.disabled=!A||!A.si.size} $('busavisa').textContent=tx('busAvisa',A?A.si.size:0)}
function busFicha(){if(!actual)return; const s=!!busDe(actual.c.name); document.querySelectorAll('.busb').forEach(b=>{b.setAttribute('aria-pressed',String(s)); b.textContent=tx(s?'busBsi':'busB')})}
document.querySelectorAll('.busb').forEach(b=>b.onclick=e=>{e.stopPropagation(); if(!actual)return; const n=actual.c.name,x=busDe(n); if(x)BUS.L.splice(BUS.L.indexOf(x),1); else{busSumar(n,actual.vistaNombre||n,1); medirUso('busco'); colPersistir()} busCambio(); tqBarras(tx(x?'busFuera':'busDentro'))});
function abrirBusco(){if(!$('busdlg').open)$('busdlg').showModal(); $('busm').textContent=''; busPintar(); cargarNombres().then(()=>{const L=BUS.aj?BUS.aj.L:[]; let c=0; L.forEach(x=>{const v=colEs(x.n).split(' // ')[0]; if(v!==x.v){x.v=v; c=1}}); if(c)busPintar()}).catch(()=>{}); busCompletar()}
tqBuscador($('busq'),$('busl'),$('busm'),'bus',async(c,v)=>{const x=busSumar(c.name,v,1); colPersistir(); medirUso('busco'); busCambio(); return tx('busSumada',x.v)});
$('bus').addEventListener('click',e=>{const b=e.target.closest('button'),li=b&&b.closest('li[data-i0]'); if(!li)return; const i=+li.dataset.i0,x=(BUS.aj?BUS.aj.L:BUS.L)[i];
  if(b.matches('.busnom')){tab(0); $('q').value=x.v; search(x.n); scrollTo({top:0}); return}
  BUS.antes=null; if(b.matches('.tqqu')){BUS.antes=BUS.L.slice(); BUS.L.splice(i,1); busCambio(); $('busm').textContent=tx('busQuitada',x.v); $('busvac').focus({preventScroll:true}); return}
  x.q=Math.min(99,Math.max(1,x.q+(b.matches('.tqmas')?1:-1))); busCambio(); const d=$('bus').querySelector('li[data-i0="'+i+'"]'),f=d.querySelector(b.matches('.tqmas')?'.tqmas':'.tqmenos'); (f.disabled?d.querySelector('.tqmas'):f).focus({preventScroll:true})});
$('bus').addEventListener('change',e=>{const A=BUS.aj,li=e.target.closest('li[data-i0]'); if(!A||!li)return; const i=+li.dataset.i0; e.target.checked?A.si.add(i):A.si.delete(i); busPintar(); $('bus').querySelector('li[data-i0="'+i+'"] input').focus({preventScroll:true})});
$('busvac').onclick=()=>{if(BUS.antes){BUS.L=BUS.antes; BUS.antes=null} else{BUS.antes=BUS.L; BUS.L=[]} $('busm').textContent=''; busCambio()};
$('busyaq').onclick=()=>{const Y=busYa(); BUS.antes=BUS.L.slice(); BUS.L=BUS.L.filter(x=>!Y.includes(x)); busCambio(); $('busvac').focus({preventScroll:true})};
$('busmz').onclick=()=>{tab(1); scrollTo({top:0})};
/* Compartir y responder */
const busNom=x=>x.v===x.n?x.n:x.v+' ('+x.n+')',busTexto=L=>L.slice(0,40).map(x=>'- '+x.q+' '+busNom(x)).join('\n')+(L.length>40?'\n'+tx('busY',L.length-40):'');
async function busEnlace(){const d=new TextEncoder().encode(JSON.stringify(BUS.L.map(x=>x.q>1?[x.n,x.q]:[x.n]))),b='https://anatomiadeunacarta.com/#busco=1'; return typeof CompressionStream==='function'?b+'z'+b64u(await flujo(d,new CompressionStream('deflate-raw'))):b+'t'+b64u(d)}
async function busEnviar(t,b,dice){if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({text:t})}catch(e){} return} const ok=await copiarTexto(t); b.textContent=tx(ok?dice:'tqNoCopia'); setTimeout(()=>{$('buscomp').textContent=tx('tqComp'); busPintar()},2500)}
$('buscomp').onclick=async()=>{medirUso('busco-compartir'); busEnviar(tx('busMsg')+'\n'+busTexto(BUS.L)+'\n\n'+tx('busMsg2')+'\n'+await busEnlace(),$('buscomp'),'tqCopia')};
$('busavisa').onclick=()=>{const A=BUS.aj; if(A)busEnviar(tx('busResp')+'\n'+busTexto(A.orden.filter(i=>A.si.has(i)).map(i=>A.L[i])),$('busavisa'),'busCop')};
/* Código QR: el enlace «#busco=2…» lleva 4 bytes por carta (una huella de su nombre) en vez del nombre, escritos en números, que es lo que menos lugar ocupa en un QR.
   Con 60 cartas queda un código chico y fácil de leer. Quien lo abre recupera los nombres con el índice de nombres de la página. */
const busHuella=n=>{const k=colK(n); let h=2166136261; for(let i=0;i<k.length;i++){const c=k.charCodeAt(i); h=Math.imul(h^(c&255),16777619); h=Math.imul(h^(c>>8),16777619)} h^=h>>>15; h=Math.imul(h,2246822507); h^=h>>>13; return h>>>0};
let BUSH=null,BUSHL=null;
async function busNombres(){await cargarNombres(); await prepararNombres(); const L=nombresLocales(); if(!L||!L.length)throw new Error('red'); if(BUSHL!==L||BUSH.de!==L.length){BUSH=new Map(); for(const x of L){if(x.es)continue; const h=busHuella(x.n),y=BUSH.get(h); if(y===undefined)BUSH.set(h,x.n); else if(y&&colK(y)!==colK(x.n))BUSH.set(h,'')} BUSHL=L; BUSH.de=L.length} return BUSH}
async function busCodigo(L){   // null si alguna carta no está en el índice: en ese caso el QR lleva el enlace común
  const M=await busNombres(),n=L.length,b=[1,n>>8,n&255]; for(const x of L){const h=busHuella(x.n); if(!M.get(h))return null; b.push(h>>>24,h>>>16&255,h>>>8&255,h&255)}
  L.forEach((x,i)=>{if(x.q>1)b.push(i>>8,i&255,x.q)}); return BigInt('0x'+b.map(v=>v.toString(16).padStart(2,'0')).join('')).toString()}
async function busDeCodigo(t){
  let h=BigInt(t).toString(16); if(h.length%2)h='0'+h; const b=h.match(/../g).map(v=>parseInt(v,16)),n=b[1]*256+b[2]; if(b[0]!==1||!n||n>300||b.length<3+4*n||(b.length-3-4*n)%3)throw new Error('roto');
  const M=await busNombres(),L=[]; let no=0; for(let i=0;i<n;i++){const p=3+4*i; L.push([M.get(((b[p]<<24)|(b[p+1]<<16)|(b[p+2]<<8)|b[p+3])>>>0),1])} for(let p=3+4*n;p<b.length;p+=3){const x=L[b[p]*256+b[p+1]]; if(x)x[1]=b[p+2]}
  const V=L.filter(x=>x[0]||!++no); if(!V.length)throw new Error('roto'); const R=busLim(V.map(x=>({n:x[0],q:x[1]}))); R.no=no; return R}
let BUSLUZ=null;
async function busQr(){
  const C=$('busqrc'),t=$('busqrt'); medirUso('busco-qr'); C.innerHTML=''; C.hidden=false; t.textContent=tx('busQrHace'); if(!$('busqr').open)$('busqr').showModal();
  try{await aparte('qr'); const L=BUS.L; let cod=null; try{cod=await busCodigo(L)}catch(e){} let q=null;
    for(const nivel of ['M','L'])try{const x=qrcode(0,nivel); if(cod){x.addData('https://anatomiadeunacarta.com/#busco=2','Byte'); x.addData(cod,'Numeric')} else x.addData(await busEnlace(),'Byte'); x.make(); q=x; if(nivel==='L'||x.getModuleCount()<=61)break}catch(e){}
    if(!q)throw 0; const n=q.getModuleCount(); let d=''; for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x)){let w=1; while(x+w<n&&q.isDark(y,x+w))w++; d+='M'+(x+4)+' '+(y+4)+'h'+w+'v1h-'+w+'z'; x+=w}
    C.innerHTML='<svg viewBox="0 0 '+(n+8)+' '+(n+8)+'" role="img" aria-label="'+esc(tx('busQrA'))+'" shape-rendering="crispEdges"><path d="'+d+'"/></svg>'; C.dataset.n=n; t.textContent=tx('busQrD',L.length)+(n>93?' '+tx('busQrMucho'):'')}
  catch(e){C.hidden=true; t.textContent=tx('busQrNo')}
  try{BUSLUZ=await navigator.wakeLock.request('screen')}catch(e){}}   // que la pantalla no se apague mientras lo leen
$('busqrb').onclick=busQr; $('busqrx').onclick=()=>$('busqr').close(); $('busqr').addEventListener('click',e=>{if(e.target===$('busqr'))$('busqr').close()});
$('busqr').addEventListener('close',()=>{try{BUSLUZ&&BUSLUZ.release()}catch(e){} BUSLUZ=null});
async function busLeerEnlace(h){   // lo pudo escribir cualquiera: solo se aceptan nombres y cantidades
  const d=h.match(/^#busco=2(\d{8,3200})$/); if(d)return busDeCodigo(d[1]);
  const m=h.match(/^#busco=1([zt])([A-Za-z0-9_-]{4,40000})$/); if(!m)throw new Error('roto'); if(m[1]==='z'&&typeof DecompressionStream!=='function')throw new Error('sincomp');
  const u=deB64u(m[2]),J=JSON.parse(new TextDecoder().decode(m[1]==='t'?u:await flujo(u,new DecompressionStream('deflate-raw')))); const L=busLim((Array.isArray(J)?J:[]).map(a=>Array.isArray(a)?{n:a[0],q:a[1]||1}:null)); if(!L.length)throw new Error('roto'); return L}
const busSinHash=()=>{if(/^#busco=/.test(location.hash))try{history.replaceState(history.state,'',location.href.split('#')[0])}catch(e){}};
async function busAbrirEnlace(){
  if(!/^#busco=/.test(location.hash))return; let L; if(/^#busco=2/.test(location.hash))aviso2(tx('busAbre')); try{L=await busLeerEnlace(location.hash)}catch(e){busSinHash(); aviso2(tx(e.message==='sincomp'?'compSinComp':e.message==='red'?'tqRed':'busRoto')); return} if(L.no)aviso2(tx('busNoEsta',L.no));
  const si=new Set(L.map((x,i)=>colTiene(x.n)?i:-1).filter(i=>i>=0)); BUS.aj={L,si,orden:L.map((x,i)=>i).sort((a,b)=>si.has(b)-si.has(a)||a-b)}; medirUso('busco-recibido'); abrirBusco()}
$('busajv').onclick=()=>{BUS.aj=null; busSinHash(); abrirBusco()};
// Las marcadas pasan a «Lo que das»: la copia de la colección si está; si no, una edición normal con precio
$('busdoy').onclick=async()=>{const A=BUS.aj,b=$('busdoy'); if(!A||b.disabled)return; b.disabled=true; let mal=0;
  for(const i of A.orden.filter(i=>A.si.has(i))){const x=A.L[i],c=COL.L.find(y=>colK(y.n)===colK(x.n)); if(c){if(!TQ.d.some(y=>y.n===c.n&&y.set===c.set&&y.num===c.num&&y.foil===c.foil))TQ.d.push({n:c.n,v:c.v,q:1,foil:c.foil,man:null,set:c.set,num:c.num,sn:c.sn,y:c.y,usd:c.usd,usdf:c.usdf,img:c.img})}
    else if(!TQ.d.some(y=>colK(y.n)===colK(x.n)))try{await tqSumar('d',{name:x.n,set:'',collector_number:''},x.v)}catch(e){mal++}}
  if(!TQ.t)TQ.t=Date.now(); TQ.antes=null; tqGuardar(); abrirTrueque(); if(mal)$('tqmd').textContent=tx('tqRed')};
$('busdlg').addEventListener('close',busSinHash);
addEventListener('hashchange',busAbrirEnlace);
