/* ---- Intercambio: lo que das y lo que recibes ----
   Cada carta guarda nombre, edición y precio; se conserva en este navegador (mtg-intercambio). Con más de un día, los precios se vuelven a pedir. */
const tqEstado=()=>{let J=null; try{J=JSON.parse(LS.get('mtg-intercambio')||'null')}catch(e){}
  const lim=L=>(Array.isArray(L)?L:[]).filter(x=>x&&typeof x.n==='string'&&typeof x.v==='string').slice(0,200).map(x=>({...x,q:Math.min(99,Math.max(1,x.q|0)),foil:!!x.foil,man:typeof x.man==='number'&&isFinite(x.man)?x.man:null}));
  return {d:lim(J&&J.d),r:lim(J&&J.r),T:J&&+J.T>0&&+J.T<1e7?+J.T:0,ud:J&&+J.ud||0,ur:J&&+J.ur||0,md:J&&J.md,mr:J&&J.mr,cd:J&&+J.cd||0,cr:J&&+J.cr||0,t:J&&+J.t||0,espera:null,antes:null,imp:new Map()}}, TQ=tqEstado();
const tqGuardar=()=>TQ.ajeno?0:LS.set('mtg-intercambio',JSON.stringify({T:TQ.T,d:TQ.d,r:TQ.r,ud:TQ.ud,ur:TQ.ur,md:TQ.md,mr:TQ.mr,cd:TQ.cd,cr:TQ.cr,t:TQ.t}));
const tqEnUsd=(v,mon,tc)=>mon==='ars'?v/(tasa()||tc||MON.r.blue||1e9):v;   // «$ 5.000» sigue siendo $ 5.000 aunque cambie el dólar
const tqRef=x=>{const a=+x.usd||0,f=+x.usdf||0; return x.foil?f:a}, tqPrecio=x=>x.man!==null&&x.man!==undefined?tqEnUsd(x.man,x.mon,x.tc):tqRef(x);
const tqCampo=v=>tasa()?numE(redP(v*tasa())):numP(v), tqUnidad=()=>tasa()?(LANG==='es'?'$':'ARS'):'USD', tqExtra=l=>TQ['u'+l]?tqEnUsd(TQ['u'+l],TQ['m'+l],TQ['c'+l]):0;
const tqEscrito=(v,mon,usd)=>mon==='ars'&&tasa()?numE(v,2):tqCampo(usd);
const tqNum=(t,max=1e9)=>{t=String(t).replace(/[^\d.,]/g,''); if(/,\d{1,2}$/.test(t))t=t.replace(/\./g,'').replace(',','.'); else if(/^\d{1,3}(\.\d{3})+$/.test(t))t=t.replace(/\./g,''); else t=t.replace(/,/g,''); const n=parseFloat(t); return isFinite(n)?Math.min(max,Math.round(n*100)/100):null};
const tqTotal=l=>TQ[l].reduce((a,x)=>a+x.q*tqPrecio(x),0)+tqExtra(l);
async function tqImpresiones(n){
  if(TQ.imp.has(n))return TQ.imp.get(n);
  let r=await conReintentos(()=>api(printsUrl(n))),T=r.data; for(let i=2;r.has_more&&i<=6;i++){r=await conReintentos(()=>api(printsUrl(n)+'&page='+i)); T=T.concat(r.data)}
  const P=T.filter(p=>p.lang==='en'&&!p.digital&&(!p.games||p.games.includes('paper')));
  TQ.imp.set(n,P); return P}
function tqPoner(x,p){x.set=p.set; x.num=String(p.collector_number); x.sn=p.set_name; x.y=(p.released_at||'').slice(0,4); const pr=p.prices||{}; x.usd=pr.usd||null; x.usdf=pr.usd_foil||pr.usd_etched||null; x.img=(img0(p)||'').replace('/normal/','/small/');
  if(!x.usd&&x.usdf)x.foil=true; else if(x.usd&&!x.usdf)x.foil=false}
// Suma una carta. c: datos de Scryfall. exacta: respeta su set y número (viene de la ficha); si no, una edición normal que tenga precio
async function tqElegir(c,exacta){
  const n=c.name,P=await tqImpresiones(n); if(!P.length)throw 0;
  const igual=p=>p.set===c.set&&String(p.collector_number)===String(c.collector_number); let p=P.find(igual)||(exacta&&!c.digital?c:null);
  if(!p||(!exacta&&!refUsd(p.prices)))p=(!exacta&&P.find(q=>q.prices&&q.prices.usd&&!q.promo&&!(q.frame_effects||[]).length&&!q.full_art))||P.find(q=>refUsd(q.prices))||p||P[0]; return p}
async function tqSumar(l,c,nombre,exacta){
  const n=c.name,p=await tqElegir(c,exacta),x={n,v:nombre||n,q:1,foil:false,man:null}; tqPoner(x,p);
  const ya=TQ[l].find(y=>y.n===n&&y.set===x.set&&y.num===x.num&&y.foil===x.foil&&y.man===null); if(ya)ya.q=Math.min(99,ya.q+1); else TQ[l].unshift(x);
  if(!TQ.t)TQ.t=Date.now(); TQ.antes=null; tqGuardar(); return ya||x}
function tqFila(l,x,i){
  const nom=esc(x.v),P=TQ.imp.get(x.n),k=x.set+'|'+x.num,op=(set,num,sn,y,pr)=>'<option value="'+esc(set+'|'+num)+'"'+(set+'|'+num===k?' selected':'')+'>'+esc(sn+(!y||String(sn).endsWith(y)?'':' '+y)+' · #'+num+(pr?' · '+plata(pr):''))+'</option>';
  const ops=P?P.map(p=>op(p.set,String(p.collector_number),p.set_name,(p.released_at||'').slice(0,4),refUsd(p.prices))).join(''):op(x.set,x.num,x.sn,x.y,0);
  const pr=tqPrecio(x),man=x.man!==null&&x.man!==undefined;
  return '<li data-i0="'+i+'">'+(x.img?'<img src="'+esc(x.img)+'" alt="" width="52" height="72">':'<span class="tqsi"></span>')+'<div class="tqm"><b>'+nom+'</b><select class="tqed" aria-label="'+esc(tx('tqEd',x.v))+'">'+ops+'</select>'+
    '<div class="tqf"><span class="tqq"><button type="button" class="tqmenos" aria-label="'+esc(tx('tqMenos',x.v))+'"'+(x.q<2?' disabled':'')+'>−</button><b>'+x.q+'</b><button type="button" class="tqmas" aria-label="'+esc(tx('tqMas',x.v))+'">+</button></span>'+
    (x.usd&&x.usdf?'<label class="tqfo"><input type="checkbox"'+(x.foil?' checked':'')+'>'+esc(tx('tqFoil'))+'</label>':x.usdf?'<span class="tqfo">'+esc(tx('tqFoil'))+'</span>':'')+
    '<label class="tqp'+(pr?'':' falta')+'"><span>'+tqUnidad()+'</span><input type="text" inputmode="decimal" value="'+(man?tqEscrito(x.man,x.mon,pr):pr?tqCampo(pr):'')+'" placeholder="0" aria-label="'+esc(tx('tqPr',x.v,tasa()))+'"></label></div>'+
    (man?'<small>'+esc(tx(x.de?'tqAjPr':'tqTuyo'))+'. <button type="button" class="lnk tqre">'+esc(tx('tqRef'))+'</button></small>':pr?'':'<small class="falta">'+esc(tx('tqSinP'))+'</small>')+
    '</div><button type="button" class="tqqu" aria-label="'+esc(tx('tqQuitar',x.v))+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></li>'}
function tqPintar(l){
  tqAviso();
  for(const k of l?[l]:['d','r'])$('tqs'+k).innerHTML=TQ[k].length?TQ[k].map((x,i)=>tqFila(k,x,i)).join(''):'<li class="tqnada">'+esc(tx('tqVacia'))+'</li>';
  tqResumen()}
function tqResumen(){
  const D=tqTotal('d'),A=tqTotal('r'),f=[...TQ.d,...TQ.r].filter(x=>!tqPrecio(x)&&x.man===null).length,hay=TQ.d.length+TQ.r.length>0||TQ.ud||TQ.ur,dos=D>0&&A>0;
  for(const [k,v] of [['d',D],['r',A]])$('tqtot'+k).innerHTML=esc(plata(v))+(tasa()&&v?'<small>USD '+numP(v)+'</small>':''); document.querySelectorAll('.tqun').forEach(u=>u.textContent=tqUnidad());
  for(const k of ['d','r'])if(document.activeElement!==$('tqd'+k))$('tqd'+k).value=TQ['u'+k]?tqEscrito(TQ['u'+k],TQ['m'+k],tqExtra(k)):'';
  // Parejo: hasta USD 0,50 o el 5 % del lado más caro
  const dif=Math.round((A-D)*100)/100,par=dos&&Math.abs(dif)<=Math.max(.5,Math.max(A,D)*.05),e=!dos?'':par?'par':dif>0?'gana':'pierde',R=$('tqres'); R.dataset.e=e;
  R.querySelector('b').textContent=!dos?tx('tqR0'):par?tx('tqPar'):tx(dif>0?'tqGana':'tqPier',plata(Math.abs(dif)));
  R.querySelector('span').textContent=(!dos?tx('tqR0s'):par?tx('tqParS',dif?plata(Math.abs(dif)):''):tx(dif>0?'tqGanaS':'tqPierS'))+(f?' '+tx('tqFalta',f):'');
  R.querySelector('.tqbar i').style.width=(D+A?100*D/(D+A):50)+'%';
  const v=$('tqvac'); v.textContent=tx(TQ.antes?'tqDes':'tqVac'); v.disabled=!hay&&!TQ.antes; $('tqcomp').disabled=$('tqqrb').disabled=!hay}
async function tqActualizar(){   // precios de más de un día y lista de ediciones de lo guardado
  const viejo=Date.now()-TQ.t>864e5,de=TQ.ajeno; let ok=true;
  for(const n of new Set([...TQ.d,...TQ.r].map(x=>x.n))){if(TQ.imp.has(n)&&!viejo)continue;
    try{if(viejo)TQ.imp.delete(n); const P=await tqImpresiones(n); for(const x of [...TQ.d,...TQ.r])if(x.n===n){const p=P.find(p=>p.set===x.set&&String(p.collector_number)===x.num),fo=x.foil; if(p){tqPoner(x,p); if(x.usd&&x.usdf)x.foil=fo}}}catch(e){ok=false} if(TQ.ajeno!==de)return}   // se cambió de intercambio mientras llegaban los precios
  if(ok)TQ.t=Date.now(); tqGuardar(); const a=document.activeElement; if($('tqdlg').open&&!(a&&a.closest&&a.closest('.tqlis')))tqPintar()}
/* ---- Compartir el intercambio por enlace ---- «#cambio=1z…», igual que el de los mazos: viaja entero en el enlace, sin pasar por ningún servidor.
   Quien lo abre lo ve desde su lado (lo que uno da, el otro lo recibe) y con el mismo dólar. El suyo no se toca hasta que elige guardarlo. */
async function tqEnlace(){
  const L=l=>TQ[l].map(x=>[x.n,x.v===x.n?0:x.v,x.set,x.num,x.q,x.foil?1:0,+x.usd||0,+x.usdf||0,...(x.man!==null&&x.man!==undefined?[x.man,x.mon==='ars'?1:0,x.tc||0]:[])]),P=l=>TQ['u'+l]?[TQ['u'+l],TQ['m'+l]==='ars'?1:0,TQ['c'+l]||0]:0;
  const d=new TextEncoder().encode(JSON.stringify({T:tasa(),d:L('d'),r:L('r'),pd:P('d'),pr:P('r')})),b='https://anatomiadeunacarta.com/#cambio=1';
  return typeof CompressionStream==='function'?b+'z'+b64u(await flujo(d,new CompressionStream('deflate-raw'))):b+'t'+b64u(d)}
/* El QR («#cambio=2…», en números) lleva solo edición, número y cantidad de cada carta; nombre, imagen y precio los pide quien lo abre, así que los dos ven el precio del día.
   Sí viajan el dólar usado, el dinero extra y los precios puestos a mano. Texto: dólar|extra que da|extra que recibe|cartas que da|cartas que recibe. Primer byte: 1 comprimido, 2 no */
async function tqCodigo(){
  const P=l=>TQ['u'+l]?[TQ['u'+l],TQ['m'+l]==='ars'?1:'',TQ['c'+l]||''].join().replace(/,+$/,''):'',L=l=>TQ[l].map(x=>[x.set,x.num,x.q>1?x.q:'',x.foil?1:'',...(x.man!==null&&x.man!==undefined?[x.man,x.mon==='ars'?1:'',x.tc||'']:[])].join().replace(/,+$/,'')).join(';');
  const d=new TextEncoder().encode([tasa()||'',P('d'),P('r'),L('d'),L('r')].join('|')),z=typeof CompressionStream==='function'?await flujo(d,new CompressionStream('deflate-raw')):null; return z&&z.length<d.length?qrNumeros([1,...z]):qrNumeros([2,...d])}
async function tqDeCodigo(t){
  const b=qrBytes(t),u=b.slice(1); if(b[0]!==1&&b[0]!==2)throw new Error('roto'); if(b[0]===1&&typeof DecompressionStream!=='function')throw new Error('sincomp');
  const S=new TextDecoder().decode(b[0]===2?u:await flujo(u,new DecompressionStream('deflate-raw'))).split('|'); if(S.length!==5)throw new Error('roto');
  const P=s=>{const a=s.split(','); return s?[+a[0],+a[1]||0,+a[2]||0]:0},L=s=>s?s.split(';').slice(0,100).map(c=>{const a=c.split(','); return {set:a[0],num:a[1]||'',q:+a[2]||1,foil:a[3]==='1',man:a[4]===undefined||a[4]===''?null:+a[4],ars:+a[5]||0,tc:+a[6]||0}}).filter(x=>/^[a-z0-9]{2,8}$/i.test(x.set)&&x.num.length<=12&&!/[\s\/]/.test(x.num)):[];
  const d=L(S[3]),r=L(S[4]),T=[...d,...r],M=new Map(); for(let i=0;i<T.length;i+=75){let j; try{j=await api('/cards/collection',true,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({identifiers:T.slice(i,i+75).map(x=>({set:x.set,collector_number:x.num}))})})}catch(e){throw new Error('red')} for(const c of j.data||[])M.set(c.set+'|'+c.collector_number,c)}
  await cargarNombres().catch(()=>{}); const F=X=>X.map(x=>{const c=M.get(x.set+'|'+x.num); if(!c)return null; const p=c.prices||{}; return [c.name,colEs(c.name),c.set,String(c.collector_number),x.q,x.foil?1:0,+p.usd||0,+(p.usd_foil||p.usd_etched)||0,...(x.man!==null&&isFinite(x.man)?[x.man,x.ars,x.tc]:[])]}).filter(Boolean);
  if(T.length&&!M.size)throw new Error('roto'); return {T:+S[0]||0,pd:P(S[1]),pr:P(S[2]),d:F(d),r:F(r)}}
$('tqqrb').onclick=()=>{medirUso('intercambio-qr'); abrirQr(tx('tqT'),tx('tqQrA'),async()=>[['https://anatomiadeunacarta.com/#cambio=2','Byte'],[await tqCodigo(),'Numeric']],tx('tqQrD'))};
async function tqLeer(h){   // lo que llega en el enlace lo pudo escribir cualquiera: se revisa campo por campo
  const k=h.match(/^#cambio=2(\d{4,7000})$/),m=k||h.match(/^#cambio=1([zt])([A-Za-z0-9_-]{4,40000})$/); if(!m)throw new Error('roto'); if(!k&&m[1]==='z'&&typeof DecompressionStream!=='function')throw new Error('sincomp');
  const u=k?null:deB64u(m[2]),J=k?await tqDeCodigo(k[1]):JSON.parse(new TextDecoder().decode(m[1]==='t'?u:await flujo(u,new DecompressionStream('deflate-raw'))));
  const nu=(v,mx=1e9)=>typeof v==='number'&&isFinite(v)&&v>0&&v<=mx?v:0,tx0=(v,n)=>typeof v==='string'&&v.length>0&&v.length<=n?v:'';
  const C=L=>(Array.isArray(L)?L:[]).slice(0,100).map(a=>{if(!Array.isArray(a))return null; const n=tx0(a[0],200),set=tx0(a[2],8),num=tx0(a[3],12); if(!n||!/^[a-z0-9]+$/i.test(set)||!num||/[\s\/|]/.test(num))return null;
    const x={n,v:tx0(a[1],200)||n,set,num,sn:set.toUpperCase(),y:'',img:'',q:Math.min(99,Math.max(1,a[4]|0)),foil:!!a[5],usd:nu(a[6])||null,usdf:nu(a[7])||null,man:null};
    if(typeof a[8]==='number'&&a[8]>=0&&a[8]<=1e9){x.man=a[8]; x.mon=a[9]?'ars':'usd'; x.tc=nu(a[10],1e7); x.de=1} return x}).filter(Boolean);
  const P=a=>Array.isArray(a)?{u:nu(a[0]),m:a[1]?'ars':'usd',c:nu(a[2],1e7)}:{u:0},a=P(J.pd),b=P(J.pr),d=C(J.r),r=C(J.d); if(!d.length&&!r.length&&!a.u&&!b.u)throw new Error('roto');
  return {T:nu(J.T,1e7),d,r,ud:b.u,md:b.m,cd:b.c,ur:a.u,mr:a.m,cr:a.c}}
const TQK=['T','d','r','ud','ur','md','mr','cd','cr','t'],tqCopia=()=>Object.fromEntries(TQK.map(k=>[k,TQ[k]])),tqSinHash=()=>{if(/^#cambio=/.test(location.hash))try{history.replaceState(null,'',location.href.split('#')[0])}catch(e){}};
async function tqAbrirEnlace(){
  if(!/^#cambio=/.test(location.hash))return; let X; if(/^#cambio=2/.test(location.hash))aviso2(tx('tqAbreQ')); try{X=await tqLeer(location.hash)}catch(e){tqSinHash(); aviso2(tx(e.message==='sincomp'?'compSinComp':e.message==='red'?'tqRed':'tqAjRoto')); return}
  const mio=TQ.ajeno?TQ.ajeno.mio:tqCopia(); TQ.ajeno={mio}; for(const k of TQK)TQ[k]=X[k]; TQ.t=0; TQ.antes=null; medirUso('intercambio-recibido'); abrirTrueque()}
function tqPropio(guardar){   // termina de mirar el compartido: queda guardado como propio o vuelve el que había
  const A=TQ.ajeno; if(!A)return; const mio=A.mio; TQ.ajeno=null; tqSinHash();
  if(guardar){TQ.antes=mio.d.length+mio.r.length||mio.ud||mio.ur?mio:null; tqGuardar()} else{Object.assign(TQ,mio); TQ.antes=null}
  MON.tmp=TQ.T||0;
  repintarMoneda(); tqAviso(); if(TQ.d.length+TQ.r.length)tqActualizar(); $('tqqd').focus({preventScroll:true})}
function tqAviso(){const A=TQ.ajeno,B=$('tqaj'); B.hidden=!A; if(!A)return; const hay=A.mio.d.length+A.mio.r.length>0||A.mio.ud||A.mio.ur;
  B.querySelector('b').textContent=tx('tqAjT'); B.querySelector('span').textContent=tx('tqAjD'); $('tqajq').textContent=tx(hay?'tqAjQ2':'tqAjQ'); $('tqajv').textContent=tx(hay?'tqAjV':'tqAjV2')}
$('tqajq').onclick=()=>tqPropio(true); $('tqajv').onclick=()=>tqPropio(false);
$('tqdlg').addEventListener('close',()=>{tqSinHash(); if(MON.tmp){MON.tmp=0; repintarMoneda()}});   // el dólar de un intercambio recibido vale solo dentro de él
addEventListener('hashchange',tqAbrirEnlace);
function abrirTrueque(){medirUso('intercambio'); TQ.espera=null; if((TQ.T||0)!==(MON.tmp||0)){MON.tmp=TQ.T||0; repintarMoneda()} tqAviso(); tqBarras(); tqPintar(); if(!$('tqdlg').open)$('tqdlg').showModal(); cargarNombres().catch(()=>{}); if(TQ.d.length+TQ.r.length)tqActualizar()}
$('initq').onclick=abrirTrueque; $('tqx').onclick=()=>$('tqdlg').close();
if(location.hash==='#intercambio')setTimeout(abrirTrueque,0); addEventListener('hashchange',()=>{if(location.hash==='#intercambio')abrirTrueque()});
// Buscador con sugerencias (intercambio y colección). hecho(carta, nombre): qué hacer con la elegida; puede devolver un aviso
function tqBuscador(q,S,M,l,hecho){
  let L=[],I=-1,n=0,ocupado=false;
  const cerrar=()=>{S.hidden=true; I=-1; q.setAttribute('aria-expanded','false'); q.removeAttribute('aria-activedescendant')};
  const pintar=()=>{if(!L.length){cerrar(); return} S.innerHTML=L.map((x,i)=>'<li role="option" id="tqo'+l+i+'" aria-selected="'+(i===I)+'">'+esc(x.t)+(x.t!==x.n?' <small>'+esc(x.n)+'</small>':'')+'</li>').join(''); S.hidden=false; q.setAttribute('aria-expanded','true'); if(I>=0)q.setAttribute('aria-activedescendant','tqo'+l+I); else q.removeAttribute('aria-activedescendant')};
  const sumar=async(t,en)=>{t=t.trim(); if(!t||ocupado)return; n++; ocupado=true; cerrar(); L=[]; M.textContent=tx('tqBusc');
    try{let c=en?await api('/cards/named?exact='+encodeURIComponent(en.split(' // ')[0])):await find(t); if(!c)throw 0; c=await impresionNormal(c);
      let v=null; if(LANG==='es')try{const e=await versionEs(c); if(e)v=nombreVisto(e.c)}catch(e){} const dice=await hecho(c,v||c.name); q.value=''; M.textContent=dice||''}
    catch(e){M.textContent=e&&e.red||RED.caida?tx('tqRed'):tx('tqNo',t)} ocupado=false; q.focus({preventScroll:true})};
  q.addEventListener('input',()=>{M.textContent=''; const t=q.value.trim(),id=++n; if(t.length<2){L=[]; cerrar(); return} setTimeout(async()=>{if(id!==n)return; const R=await sugerencias(t); if(id!==n)return; L=R.slice(0,6); I=-1; pintar()},120)});
  q.addEventListener('keydown',e=>{const ab=!S.hidden&&L.length; if(e.key==='ArrowDown'&&ab){e.preventDefault(); I=(I+1)%L.length; pintar()} else if(e.key==='ArrowUp'&&ab){e.preventDefault(); I=I<=0?L.length-1:I-1; pintar()} else if(e.key==='Escape'&&ab){e.preventDefault(); e.stopPropagation(); cerrar()} else if(e.key==='Enter'){e.preventDefault(); if(ab&&I>=0)sumar(L[I].t,L[I].n); else sumar(q.value)}});
  q.addEventListener('blur',()=>setTimeout(cerrar,150));
  S.addEventListener('pointerdown',e=>e.preventDefault()); S.addEventListener('click',e=>{const o=e.target.closest('li'); if(o){const x=L[+o.id.slice(3+l.length)]; if(x)sumar(x.t,x.n)}});
}
document.querySelectorAll('#tqdlg .tqlis').forEach(U=>{const l=U.id.slice(3);
  const de=e=>{const li=e.target.closest('li[data-i0]'); return li?TQ[l][+li.dataset.i0]:null},fin=(i,q)=>{tqGuardar(); tqPintar(l); const li=U.children[i],b=li&&li.querySelector(q); if(b)(b.disabled?li.querySelector('.tqmas'):b).focus()};
  U.addEventListener('click',e=>{const b=e.target.closest('button'),x=b&&de(e); if(!x)return; const i=TQ[l].indexOf(x); TQ.antes=null;
    if(b.matches('.tqmenos')){x.q=Math.max(1,x.q-1); fin(i,'.tqmenos')} else if(b.matches('.tqmas')){x.q=Math.min(99,x.q+1); fin(i,'.tqmas')}
    else if(b.matches('.tqre')){x.man=null; fin(i,'.tqp input')} else if(b.matches('.tqqu')){TQ[l].splice(i,1); tqGuardar(); tqPintar(l); $('tqq'+l).focus({preventScroll:true})}});
  U.addEventListener('change',e=>{const x=de(e); if(!x)return; const i=TQ[l].indexOf(x);
    if(e.target.matches('.tqed')){const p=(TQ.imp.get(x.n)||[]).find(p=>p.set+'|'+p.collector_number===e.target.value); if(p){x.man=null; tqPoner(x,p)} fin(i,'.tqed')}
    else if(e.target.matches('.tqfo input')){x.foil=e.target.checked; x.man=null; fin(i,'.tqfo input')}
    else if(e.target.matches('.tqp input')){const v=tqNum(e.target.value); x.man=v===null||v===tqNum(tqCampo(tqRef(x)))&&tqRef(x)>0?null:v; x.mon=tasa()?'ars':'usd'; x.tc=tasa(); delete x.de; tqGuardar(); tqResumen();
      // Solo se retoca esta fila: si se redibujara la lista, se perdería el toque o el foco siguiente
      const li=U.children[i],T=document.createElement('ul'); T.innerHTML=tqFila(l,x,i); const no=T.querySelector('.tqm>small'),vi=li.querySelector('.tqm>small'); if(vi)vi.remove(); if(no)li.querySelector('.tqm').appendChild(no); e.target.value=T.querySelector('.tqp input').value; e.target.closest('.tqp').className=T.querySelector('.tqp').className}});
  $('tqd'+l).addEventListener('input',()=>{TQ['u'+l]=tqNum($('tqd'+l).value)||0; TQ['m'+l]=tasa()?'ars':'usd'; TQ['c'+l]=tasa(); TQ.antes=null; tqGuardar(); tqResumen()}); $('tqd'+l).addEventListener('blur',()=>setTimeout(tqResumen,0));
  tqBuscador($('tqq'+l),$('tql'+l),$('tqm'+l),l,async(c,v)=>{await tqSumar(l,c,v); tqPintar(l)});
});
// Con foto: se abre el escáner de siempre; en la ficha se confirma la carta y la edición antes de sumarla
document.querySelectorAll('.tqfoto[data-l]').forEach(b=>b.onclick=()=>{TQ.espera=b.dataset.l; $('tqdlg').close(); tqBarras(); tab(0); escanear()});
function tqBarras(txt){document.querySelectorAll('.tqbarra').forEach(B=>{B.classList.toggle('espera',!!TQ.espera); B.classList.toggle('dice',!!txt); B.querySelector('span span').textContent=txt||tx(TQ.espera?'tqElige':'tqSumar'); B.querySelectorAll('[data-tq]').forEach(b=>b.classList.toggle('pri',b.dataset.tq===TQ.espera))}); colFicha()}
document.querySelectorAll('.tqbarra').forEach(B=>B.addEventListener('click',async e=>{const b=e.target.closest('button'); if(!b||!actual)return; if(b.matches('.tqver')){b.dataset.c?abrirCol():abrirTrueque(); return} if(b.matches('.colme')){colMenos(); return}
  const l=b.dataset.tq,vuelve=!!TQ.espera; B.querySelectorAll('button').forEach(x=>x.disabled=true);
  try{const col=l==='c',x=col?await colSumar(actual.c,actual.vistaNombre||actual.c.name,true):await tqSumar(l,actual.c,actual.vistaNombre||actual.c.name,true); if(vuelve&&col){TQ.espera=null; tqBarras(); abrirCol(); colAviso(tx('colSumada',x.v,x.q))} else if(vuelve)abrirTrueque(); else{tqBarras((col?tx('colSumadaC'):tx('tqSumada',l))+(x.q>1?' (×'+x.q+')':'')); document.querySelectorAll('.tqbarra').forEach(W=>{let v=W.querySelector('.tqver'); if(!v){v=document.createElement('button'); v.type='button'; v.className='tqver lnk'; W.querySelector('.colfila').before(v)} v.textContent=tx(col?'colVerC':'tqVer'); v.dataset.c=col?'1':''})}}
  catch(err){tqBarras(err===0?tx('tqNo',actual.c.name):tx('tqRed'))} B.querySelectorAll('button').forEach(x=>x.disabled=false)}));
new MutationObserver(()=>{document.querySelectorAll('.tqver').forEach(b=>b.remove()); tqBarras()}).observe($('nm'),{childList:true,characterData:true,subtree:true});
$('tqvac').onclick=()=>{if(TQ.antes){Object.assign(TQ,TQ.antes); TQ.antes=null} else{TQ.antes={T:TQ.T,d:TQ.d,r:TQ.r,ud:TQ.ud,ur:TQ.ur,md:TQ.md,mr:TQ.mr,cd:TQ.cd,cr:TQ.cr}; TQ.d=[]; TQ.r=[]; TQ.ud=TQ.ur=TQ.T=0} tqGuardar(); if((TQ.T||0)!==(MON.tmp||0)){MON.tmp=TQ.T||0; repintarMoneda()} tqPintar()};
function tqTexto(){const L=(l,t)=>[t+': '+plata(tqTotal(l))+(tasa()?' (USD '+numP(tqTotal(l))+')':''),...TQ[l].map(x=>'- '+x.q+' '+x.v+' ['+x.set.toUpperCase()+' #'+x.num+(x.foil?', '+tx('tqFoil'):'')+']: '+(tqPrecio(x)?plata(x.q*tqPrecio(x)):tx('sinPrecioT'))),...(TQ['u'+l]?['- '+tx('tqDinero')+': '+plata(tqExtra(l))]:[])].join('\n');
  return L('d',tx('tqDoy'))+'\n\n'+L('r',tx('tqRec'))+'\n\n'+$('tqres').querySelector('b').textContent+(tasa()?'\n'+tx('tqTc',MON.tmp||MON.m==='propio'?tx('tqTcU'):tx('monC')[MON.m],signoP()+numE(tasa(),2)):'')}
$('tqcomp').onclick=async()=>{const t=tqTexto()+'\n\n'+tx('tqAbre')+'\n'+await tqEnlace(); if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({text:t})}catch(e){} return}
  const ok=await copiarTexto(t),b=$('tqcomp'); b.textContent=tx(ok?'tqCopia':'tqNoCopia'); setTimeout(()=>b.textContent=tx('tqComp'),2500)};

