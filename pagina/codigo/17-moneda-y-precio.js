/* ---- Moneda de los precios ---- Scryfall los da en dólares. En pesos se muestran con la cotización de venta elegida (blue por defecto para
   quien navega desde Argentina; el resto los ve en dólares). La cotización sale de dolarapi.com (respaldo: criptoya.com) y se guarda en el navegador. */
const MONS=['blue','oficial','tarjeta','bolsa'];
const MON=(()=>{let J={},D={}; try{J=JSON.parse(LS.get('mtg-moneda')||'{}')||{}}catch(e){} try{D=JSON.parse(LS.get('mtg-dolar')||'{}')||{}}catch(e){}
  let ar=false; try{ar=/^America\/(Argentina\/|Buenos_Aires|Cordoba|Rosario|Mendoza|Jujuy|Catamarca)/.test(Intl.DateTimeFormat().resolvedOptions().timeZone||'')}catch(e){} ar=ar||/^es-AR$/i.test(navigator.language||'');
  const r={}; for(const k of MONS)if(D.r&&+D.r[k]>0)r[k]=+D.r[k];
  return {m:[...MONS,'propio','usd'].includes(J.m)?J.m:ar?'blue':'usd',propio:+J.propio>0?+J.propio:0,r,t:+D.t||0,act:+D.act||0,f:String(D.f||''),pide:null,falla:false}})();
const tasa=()=>MON.tmp?MON.tmp:MON.m==='usd'?0:MON.m==='propio'?MON.propio:MON.r[MON.m]||0;   // pesos por dólar; 0: los precios van en dólares
const signoP=()=>LANG==='es'?'$ ':'ARS ';
const numE=(v,d)=>(+v).toLocaleString(LANG==='es'?'es-AR':'en',{minimumFractionDigits:d&&+v%1?d:0,maximumFractionDigits:d||0,useGrouping:'always'});
const redP=p=>p>=1000?Math.round(p/10)*10:Math.round(p);   // los miles, de a 10 pesos
const plata=v=>{const T=tasa(); return T?signoP()+numE(redP(v*T)):'USD '+numP(v)};
async function traerDolar(){
  if(MON.pide)return MON.pide; if(Date.now()-MON.t<18e5)return true;
  const pedir=async u=>{const c=new AbortController(),k=setTimeout(()=>c.abort(),7000); try{const r=await fetch(u,{signal:c.signal}); if(!r.ok)throw 0; return await r.json()}finally{clearTimeout(k)}};
  const bien=r=>{for(const k of MONS)if(!(r[k]>50&&r[k]<1e6))delete r[k]; return r.blue||r.oficial?r:null};   // un dato roto no cambia los precios
  return MON.pide=(async()=>{let r=null,act=0,f='';
    try{const L=await pedir('https://dolarapi.com/v1/dolares'),x={}; for(const d of L)if(MONS.includes(d.casa)){x[d.casa]=+d.venta; act=Math.max(act,Date.parse(d.fechaActualizacion)||0)} r=bien(x); f='DolarApi'}catch(e){}
    if(!r)try{const J=await pedir('https://criptoya.com/api/dolar'),v=o=>+(o&&(o.ask||o.price))||0,M=J.mep&&J.mep.al30; r=bien({blue:v(J.blue),oficial:v(J.oficial),tarjeta:v(J.tarjeta),bolsa:v(M&&(M['24hs']||M.ci))}); f='CriptoYa'; act=(+(J.blue&&J.blue.timestamp)||0)*1000}catch(e){}
    MON.falla=!r; MON.pide=null; if(!r)return false;
    const antes=tasa(); MON.r=r; MON.t=Date.now(); MON.act=act||MON.t; MON.f=f; LS.set('mtg-dolar',JSON.stringify({r,t:MON.t,act:MON.act,f})); if(tasa()!==antes)repintarMoneda(); else pintarMonb(); return true})()}
const nomTasa=()=>{const T=tasa(),v=signoP()+numE(T,2); return !T?tx(MON.m!=='usd'&&MON.pide?'monCarga':'monBu'):MON.tmp?tx('monBt',v):MON.m==='propio'?tx('monBp',v):tx('monB',tx('monC')[MON.m],v)};
function pintarMonb(){document.querySelectorAll('.monb').forEach(b=>b.innerHTML='<span>'+esc(nomTasa())+'</span><u>'+esc(tx('monCambiar'))+'</u>')}
function repintarMoneda(){pintarMonb(); if(actual&&PR.length)pintarGaleria(); if(actual)pintarPrecio(actual.c,actual.vista,run); if(TL.length)pintarPrecioMazo(); pintarMazos(); if(typeof pintarInicio==='function')pintarInicio(); if(typeof tqPintar==='function')tqPintar(); if(typeof colPintar==='function'){colPintar(); busPintar(); colMazo(); colInicio()}}
function pintarMonedas(){
  const op=(k,t,d,v)=>'<label class="monop"><input type="radio" name="mon" value="'+k+'"'+(MON.m===k&&!MON.tmp?' checked':'')+(v===''?' disabled':'')+'><span><b>'+esc(t)+'</b>'+(d?'<small>'+esc(d)+'</small>':'')+'</span>'+(v===undefined?'':'<em>'+esc(v||tx('monSin'))+'</em>')+'</label>';
  $('monl').innerHTML=MONS.map(k=>op(k,tx('monOp')[k],'',MON.r[k]?signoP()+numE(MON.r[k],2):'')).join('')
    +'<div class="monpr">'+op('propio',tx('monOp').propio,tx('monPropioD'))+'<label class="monin"><span aria-hidden="true">$</span><input type="text" inputmode="decimal" id="monpropio" autocomplete="off" aria-label="'+esc(tx('monPropioL'))+'" value="'+(MON.propio?numE(MON.propio,2):'')+'" placeholder="'+numE(MON.r.blue||1500)+'"></label></div>'+op('usd',tx('monUsd'),tx('monUsdD'));
  $('monn').textContent=MON.pide?tx('monCarga'):MON.r.blue||MON.r.oficial?tx('monNota',MON.f,new Date(MON.act).toLocaleString(LANG==='es'?'es-AR':'en',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hour12:LANG!=='es'})):tx('monNo')}
function elegirMoneda(m){if($('tqdlg').open){MON.tmp=0; TQ.T=0; tqGuardar()} MON.m=m; LS.set('mtg-moneda',JSON.stringify({m,propio:MON.propio})); repintarMoneda()}
document.addEventListener('click',e=>{if(!e.target.closest('.monb'))return; pintarMonedas(); $('mondlg').showModal(); const r=$('monl').querySelector('input:checked'); if(r)r.focus(); traerDolar().then(()=>{if($('mondlg').open&&document.activeElement!==$('monpropio')){pintarMonedas(); const r=$('monl').querySelector('input:checked'); if(r)r.focus()}})});
$('monl').addEventListener('change',e=>{if(e.target.name==='mon'){if(e.target.value==='propio'&&!MON.propio){$('monpropio').focus(); return} elegirMoneda(e.target.value)}});
$('monl').addEventListener('input',e=>{if(e.target.id!=='monpropio')return; const v=tqNum(e.target.value,1e7); if(v>0){MON.propio=v; $('monl').querySelector('[value=propio]').checked=true; clearTimeout(MON.esp); MON.esp=setTimeout(()=>elegirMoneda('propio'),500)}});
$('monx').onclick=()=>$('mondlg').close(); $('mondlg').addEventListener('click',e=>{if(e.target===$('mondlg'))$('mondlg').close()});
$('mondlg').addEventListener('close',()=>{const b=[...document.querySelectorAll('.monb')].find(x=>{const D=[...document.querySelectorAll('dialog[open]')].pop(); return x.offsetParent&&(!D||D.contains(x))}); if(b)b.focus({preventScroll:true})});
async function pintarPrecio(c,vista,id=run){
  const box=$('precio'); if(!box.innerHTML)box.innerHTML='<span class="prlbl">'+esc(tx('prBuscando'))+'</span>';
  // El precio es siempre el de la impresión que se ve en pantalla (t). Scryfall pone precio y enlace de compra solo en la
  // impresión en inglés: para otro idioma se usa la inglesa del mismo set y número (la elegida, si es esa misma impresión;
  // si no, primero entre las impresiones que ya trajo el precio, sin otra consulta; si todavía no llegaron, se repinta al llegar).
  const t=vista||c; if($('prtira').dataset.k!==String(t.id))$('prtira').hidden=true;   // que no quede el precio de la carta anterior junto al nombre nuevo
  const igual=x=>x&&x.set===t.set&&String(x.collector_number)===String(t.collector_number)&&x.lang!=='es';
  let P=PRE.get(llave(c)),en=null,full=null;
  if(!t.lang||t.lang==='en')en=t; else if(igual(c))en=c;
  else{if(!P&&ptab()==='imp')P=precios(c);
    en=P&&P.lista.find(igual)||null;
    if(!en&&!(P&&P.ok===undefined)){try{en=await api('/cards/'+t.set+'/'+encodeURIComponent(t.collector_number))}catch(e){} if(en&&en.lang!=='en')en=null}}
  if(en)try{full=await conTextoDe(en)}catch(e){}
  if(id!==run||!actual||actual.c!==c)return;
  P=PRE.get(llave(c)); const M=P&&P.ok||null;
  const pr=[full&&full.prices,en&&en.prices,en&&precioDe(M,en)].find(tienePr)||{};
  const id2=(t.lang||'en').toUpperCase(),deIngles=tienePr(pr)&&t.lang&&t.lang!=='en';
  const lbl=tx('prEsta',id2,t.set_name+' ('+(t.released_at||'').slice(0,4)+') #'+t.collector_number);
  const lp=listaPr(pr),prin=lp[0]||'',otros=tasa()&&refUsd(pr)?['USD '+numP(refUsd(pr)),...lp.slice(1,2)]:lp.slice(1,3);
  let h='<span class="prlbl">'+esc(lbl)+'</span>';
  if(prin)h+='<div class="prmain"><b>'+esc(prin)+'</b>'+(otros.length?'<span>'+esc(otros.join(' · '))+'</span>':'')+'<button type="button" class="prver" aria-expanded="'+PLG.pr+'" aria-label="'+esc(tx('prMas'))+'"></button></div><div class="prmas">'+(deIngles?'<p class="prnota">'+esc(tx('prEn'))+'</p>':'');
  else h+='<div class="prmas"><p class="prnota">'+esc(tx('prSin'))+'</p>';
  const us=M&&!P.sig?[...M.values()].map(refUsd).filter(x=>x>0):[],ru=refUsd(pr);   // el rango, con todas las páginas
  if(us.length>1&&ru){const mn=Math.min(...us),mx=Math.max(...us),f=mx>mn?Math.log(ru/mn)/Math.log(mx/mn):0;
    h+='<div class="prrango" aria-hidden="true"><i style="left:'+Math.max(0,Math.min(100,f*100)).toFixed(1)+'%"></i></div><div class="prextremos"><span>'+esc(tx('prBarata',plata(mn)))+'</span><span>'+esc(tx('prCara',plata(mx)))+'</span></div>'}
  // enlaces exactos: los de la carta inglesa entera o, si vino de la lista de precios, sus ids de compra
  const pu=(full&&full.purchase_uris)||(en&&en.purchase_uris)||(en&&{tcgplayer:en.tcgplayer_id&&'https://www.tcgplayer.com/product/'+en.tcgplayer_id,cardmarket:en.cardmarket_id&&'?idProduct='+en.cardmarket_id})||{},nom=encodeURIComponent(c.name);
  const tcg=pu.tcgplayer||'https://www.tcgplayer.com/search/magic/product?q='+nom,cm=enlaceCm(pu.cardmarket,c.name);
  h+='<div class="prcomprar"><a class="btnenl lleno" target="_blank" rel="noopener" href="'+esc(tcg)+'">TCGplayer</a><a class="btnenl" target="_blank" rel="noopener" href="'+esc(cm)+'">Cardmarket</a></div><p class="prnota">'+esc(tx('prNota'))+'</p></div>';
  box.innerHTML=h; box.classList.toggle('plegable',false); box.classList.toggle('plegada',false);
  // En el celular el detalle queda más abajo: una franja con el precio debajo del nombre lleva hasta él
  const ti=$('prtira'); ti.hidden=!prin; ti.dataset.k=t.id; if(prin)ti.innerHTML='<b>'+esc(prin)+'</b><small>'+(tasa()&&refUsd(pr)?'USD '+numP(refUsd(pr)):esc(tx('prEsteD')))+'</small><span>'+esc(tx('prTodos'))+'</span>';
}
// En el celular la composición y el precio se pliegan; se recuerda si los dejaste abiertos
const PLG={lam:LS.get('mtg-abre-lam')==='1',pr:LS.get('mtg-abre-pr')==='1'};
function plegarLam(abre,guarda){abre=true; PLG.lam=abre; $('lamina').classList.toggle('plegada',!abre); $('lamver').setAttribute('aria-expanded',String(abre)); if(!abre){LAMFIJA=-1; marcarParte(-1)} if(guarda)LS.set('mtg-abre-lam',abre?'1':'0')}
function plegarPr(abre,guarda){PLG.pr=abre; const b=$('precio'); if(!b.classList.contains('plegable'))return; b.classList.toggle('plegada',!abre); const v=b.querySelector('.prver'); if(v)v.setAttribute('aria-expanded',String(abre)); if(guarda)LS.set('mtg-abre-pr',abre?'1':'0')}
plegarLam(PLG.lam);
$('lamver').onclick=()=>plegarLam(!PLG.lam,true);
$('precio').addEventListener('click',e=>{if(e.target.closest('.prver')||(e.target.closest('.prmain')&&matchMedia('(max-width:820px)').matches))plegarPr(!PLG.pr,true)});
$('prtira').onclick=()=>{abrirImpv(); plegarPr(true); return; $('precio').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'})};
