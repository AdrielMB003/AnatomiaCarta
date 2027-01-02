/* ---- Códigos QR ---- para compartir en persona la lista de «Busco» y el intercambio. El generador (pagina/aparte/qr) se baja la primera vez que se usa.
   Lo que llevan va escrito en números, que es lo que menos lugar ocupa en un QR: un código chico se lee más fácil. */
const qrNumeros=b=>BigInt('0x'+[...b].map(v=>v.toString(16).padStart(2,'0')).join('')).toString();   // el primer byte no puede ser 0
const qrBytes=t=>{let h=BigInt(t).toString(16); if(h.length%2)h='0'+h; return Uint8Array.from(h.match(/../g),v=>parseInt(v,16))};
let QRLUZ=null;
// partes(): [[texto,'Byte'|'Numeric'],…]; dice(módulos): lo que va debajo
async function abrirQr(titulo,aria,partes,dice){
  const C=$('busqrc'),t=$('busqrt'); $('busqrh').textContent=titulo; C.innerHTML=''; C.hidden=false; t.textContent=tx('busQrHace'); if(!$('busqr').open)$('busqr').showModal();
  try{const [P]=await Promise.all([partes(),aparte('qr')]); let q=null;
    for(const nivel of ['M','L'])try{const x=qrcode(0,nivel); P.forEach(p=>x.addData(...p)); x.make(); q=x; if(x.getModuleCount()<=61)break}catch(e){}
    if(!q)throw 0; const n=q.getModuleCount(); let d=''; for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x)){let w=1; while(x+w<n&&q.isDark(y,x+w))w++; d+='M'+(x+4)+' '+(y+4)+'h'+w+'v1h-'+w+'z'; x+=w}
    C.innerHTML='<svg viewBox="0 0 '+(n+8)+' '+(n+8)+'" role="img" aria-label="'+esc(aria)+'" shape-rendering="crispEdges"><path d="'+d+'"/></svg>'; C.dataset.n=n; t.textContent=dice+(n>93?' '+tx('busQrMucho'):'')}
  catch(e){C.hidden=true; t.textContent=tx('busQrNo')}
  if($('busqr').open)try{QRLUZ=await navigator.wakeLock.request('screen')}catch(e){}}   // que la pantalla no se apague mientras lo leen
$('busqrx').onclick=()=>$('busqr').close(); $('busqr').addEventListener('click',e=>{if(e.target===$('busqr'))$('busqr').close()});
$('busqr').addEventListener('close',()=>{try{QRLUZ&&QRLUZ.release()}catch(e){} QRLUZ=null});
