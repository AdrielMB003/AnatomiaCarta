/* ---- Pasar a otro dispositivo ----
   Un solo archivo con todo lo que esta página guarda en el navegador: mazos, imágenes de «Mi versión», colección, intercambio y cartas de prueba.
   Traerlo suma y nunca borra; traerlo dos veces deja lo mismo. Las preferencias (idioma, tema, moneda) no van. */
const PASAR={run:0,f:null,J:null};
async function aTexto(v){   // las imágenes (Blob) van como texto dentro del JSON
  if(v instanceof Blob)return {$b:await blobAData(v)}; if(Array.isArray(v))return Promise.all(v.map(aTexto));
  if(v&&typeof v==='object'){const o={}; for(const k of Object.keys(v))o[k]=await aTexto(v[k]); return o} return v}
async function deTexto(v){
  if(Array.isArray(v))return Promise.all(v.map(deTexto)); if(!v||typeof v!=='object')return v;
  if(typeof v.$b==='string')return /^data:image\/[\w.+-]+;base64,/.test(v.$b)&&v.$b.length<4e7?(await fetch(v.$b)).blob():null;
  const o={}; for(const k of Object.keys(v))if(k!=='__proto__')o[k]=await deTexto(v[k]); return o}
const pasarLS=k=>{try{return JSON.parse(LS.get(k)||'null')}catch(e){return null}};
const juntar=L=>L.length>1?L.slice(0,-1).join(', ')+(LANG==='es'?' y ':' and ')+L[L.length-1]:L[0]||'';
async function pasarArmar(){return {app:'Anatomía de una Carta',tipo:'mis-datos',version:1,fecha:new Date().toISOString(),mazos:mazos(),mias:await miasDatos(),coleccion:pasarLS('mtg-coleccion'),intercambio:pasarLS('mtg-intercambio'),busco:pasarLS('mtg-busco'),historial:COL.L.length?await HIST.leer():[],cartas:await aTexto(await CRDB.todo())}}
function pasarCuenta(J){const L=x=>Array.isArray(x)?x:[],col=J.coleccion&&typeof J.coleccion==='object'?colLeer(J.coleccion).L.reduce((a,x)=>a+x.q,0):0,I=J.intercambio||{};
  return [['col',col],['maz',L(J.mazos).length],['cr',L(J.cartas).length],['mia',L(J.mias).length],['tq',L(I.d).length+L(I.r).length],['bus',J.busco?busN(busLim(J.busco.L)):0]].filter(x=>x[1]>0).map(([k,n])=>tx('paN')[k](n))}
function abrirPasar(J){if(!$('pasardlg').open)$('pasardlg').showModal(); $('pasarm').textContent=''; if(J)pasarVer(J); else pasarIni()}
async function pasarIni(){
  const id=++PASAR.run; PASAR.J=null; PASAR.f=null; $('pasar1').hidden=false; $('pasar2').hidden=true; $('pasargua').disabled=true; $('pasarenv').hidden=true; $('pasarhay').textContent=tx('paBusca');
  const J=await pasarArmar(); if(id!==PASAR.run)return; const C=pasarCuenta(J); $('pasarpie').hidden=!C.length; $('pasarhay').textContent=C.length?juntar(C)+'.':tx('paNada'); if(!C.length)return;
  const T=JSON.stringify(J),n=tx('paArch')+'-'+J.fecha.slice(0,10); PASAR.f=new File([T],n+'.json',{type:'application/json'}); PASAR.e=null; $('pasargua').disabled=false;
  for(const f of [PASAR.f,new File([T],n+'.txt',{type:'text/plain'})])try{if(!PASAR.e&&navigator.canShare&&navigator.canShare({files:[f]})&&matchMedia('(pointer:coarse)').matches)PASAR.e=f}catch(e){}   // Android solo deja compartir .txt
  $('pasarenv').hidden=!PASAR.e; $('pasargua').classList.toggle('alt',!!PASAR.e)}
function pasarHecho(){LS.set('mtg-copia',String(Date.now())); COPIA.t=Date.now(); COPIA.k=copiaK(); delete COPIA.calla; copiaGuardar(); pintarRecordatorio(); pedirPersistencia()}   // también vale como copia de seguridad
$('pasargua').onclick=()=>{if(!PASAR.f)return; dl(PASAR.f.name,PASAR.f,'application/json'); pasarHecho(); $('pasarm').textContent=tx('paGuaOk',PASAR.f.name)};
$('pasarenv').onclick=async()=>{if(!PASAR.e)return; try{await navigator.share({files:[PASAR.e]}); pasarHecho(); $('pasarm').textContent=tx('paEnvOk')}catch(e){if(e&&e.name!=='AbortError')$('pasarm').textContent=tx('paEnvNo')}};
$('pasarabr').onclick=()=>{$('pasararch').value=''; $('pasararch').click()};
$('pasararch').onchange=async()=>{const f=$('pasararch').files[0]; if(!f)return; $('pasarm').textContent=tx('paLee'); let J=null; try{if(f.size<=4e8)J=JSON.parse(await f.text())}catch(e){} $('pasararch').value='';
  if(!J||!/^mis-(datos|mazos)$/.test(J.tipo||'')||!pasarCuenta(J).length){$('pasarm').textContent=tx('paMal'); return} $('pasarm').textContent=''; pasarVer(J)};
function pasarVer(J){PASAR.run++; PASAR.J=J; $('pasar1').hidden=true; $('pasar2').hidden=false; $('pasarsi').disabled=false; $('pasarl').innerHTML=pasarCuenta(J).map(t=>'<li>'+esc(t)+'</li>').join(''); $('pasarsi').focus()}
$('pasarno').onclick=()=>{$('pasarm').textContent=''; pasarIni()}; $('pasarx').onclick=()=>$('pasardlg').close(); $('pasarb').onclick=()=>abrirPasar();
$('pasarsi').onclick=async()=>{const J=PASAR.J; if(!J)return; $('pasarsi').disabled=true; $('pasarm').textContent=tx('paSuma'); let mal=false; const C=[],N=tx('paN');
  try{
    if(Array.isArray(J.mazos)&&J.mazos.length||Array.isArray(J.mias)&&J.mias.length){const r=await restaurarMazos({...J,tipo:'mis-mazos'}); mal=mal||!!r.lleno; if(r.nuevos+r.act)C.push(N.maz(r.nuevos+r.act)); if(r.mias)C.push(N.mia(r.mias))}
    if(J.coleccion&&typeof J.coleccion==='object'){const antes=colFoto(),t0=COL.t; let n=0; for(const x of colLeer(J.coleccion).L){if(x.img&&!x.img.startsWith(IMGS)&&!/^https:\/\/cards\.scryfall\.io\//.test(x.img))x.img=''; const ya=COL.L.find(y=>y.n===x.n&&y.set===x.set&&y.num===x.num&&y.foil===x.foil); if(!ya){COL.L.push(x); n+=x.q} else if(x.q>ya.q){n+=x.q-ya.q; ya.q=x.q}}
      if(n){if(!COL.t)COL.t=+J.coleccion.t||Date.now(); if(colGuardar()){COL.antes=null; colCambio(); C.push(N.col(n))} else{COL.L=antes; COL.t=t0; mal=true}}}
    const I=J.intercambio; if(I&&typeof I==='object'&&!TQ.ajeno&&!TQ.d.length&&!TQ.r.length&&(I.d||[]).length+(I.r||[]).length){LS.set('mtg-intercambio',JSON.stringify(I)); const {d,r,T,ud,ur,md,mr,cd,cr,t}=tqEstado(); Object.assign(TQ,{d,r,T,ud,ur,md,mr,cd,cr,t}); tqGuardar(); tqPintar(); C.push(N.tq(d.length+r.length))}
    // Historial de precios: se suman los días que faltan y, en los repetidos, las cartas que faltan
    if(Array.isArray(J.historial)&&J.historial.length){const F=await HIST.leer(),pon=J.historial.slice(-400).filter(f=>f&&/^\d{4}-\d\d-\d\d$/.test(f.d)&&f.p&&typeof f.p==='object').map(f=>{const p={}; for(const k in f.p)if(k.length<40&&f.p[k]>0&&isFinite(f.p[k]))p[k]=Math.round(f.p[k]); const ya=F.find(y=>y.d===f.d); return {d:f.d,p:ya?{...p,...ya.p}:p}}); if(pon.length&&await HIST.guardar(pon)){HIST.F=null; histPintar()}}
    if(J.busco&&Array.isArray(J.busco.L)){let n=0; for(const x of busLim(J.busco.L).reverse()){const a=busDe(x.n),q=a?a.q:0; busSumar(x.n,x.v,x.q,x.de); n+=Math.max(0,x.q-q)} if(n){busCambio(); C.push(N.bus(n))}}
    if(Array.isArray(J.cartas)){const Y=new Map((await CRDB.todo()).map(v=>[v.id,v])); let n=0; for(const x of J.cartas.slice(0,2000)){if(!x||typeof x.id!=='string'||!/^[\w-]{1,60}$/.test(x.id)||x.id===BORR||!x.datos||typeof x.datos!=='object')continue; const ya=Y.get(x.id); if(ya&&(ya.fecha||0)>=(+x.fecha||0))continue; const v=await deTexto(x); if(!(v.img instanceof Blob))continue; try{await CRDB.poner(v); n++}catch(e){mal=true}} if(n){if(CRINI)await cargarListaCr(); C.push(N.cr(n))}}
  }catch(e){mal=true}
  pedirPersistencia(); if(typeof pintarInicio==='function')await pintarInicio(); await pasarIni(); $('pasarm').textContent=(C.length?tx('paListo',juntar(C)):mal?'':tx('paIgual'))+(mal?' '+tx('paLleno'):'')};
if(location.hash==='#pasar')setTimeout(()=>{tab(3); abrirPasar()},0);
