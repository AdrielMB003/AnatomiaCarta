// Encabezados de sección conocidos (en las listas de Moxfield, Archidekt, Arena, MTGO…), para no confundirlos con una carta sin cantidad
const SECCION=/^(commanders?|deck|main ?(board|deck)?|side ?board|maybe ?board|companions?|banquillo|comandantes?|mazo|tokens?|fichas|lands?|tierras|creatures?|criaturas|instants?|instantáneos|sorcer(y|ies)|conjuros|artifacts?|artefactos|enchantments?|encantamientos|planeswalkers?|battles?|batallas|others?|otros|considering|about|name\b.*)$/i;
function parseDeck(txt){
  const out=[]; let sec='',secLinea=-1,secCartas=0;
  const LIN=txt.split(/\r?\n/);
  // Una «sección» sin ninguna carta debajo era en realidad una carta escrita sin cantidad («Sol Ring»)
  const cerrar=()=>{if(secLinea<0||secCartas)return; const n=sec.trim();
    if(!/^\/\/|^#|[:)]$/.test(n)&&!SECCION.test(n))out.push({q:1,name:n,set:'',num:'',cat:'',grupo:'Mazo',linea:secLinea})};
  for(let linea=0;linea<LIN.length;linea++){
    let l=LIN[linea].trim().replace(/\s*\^[^^]*\^/g,'').trim(); if(!l)continue;
    // «SB: 2 Pyroblast» (formato de MTGO): carta del banquillo
    const sb=/^SB:\s*/i.test(l); if(sb)l=l.replace(/^SB:\s*/i,'');
    // cantidad, nombre, «(SET) número» o «[SET] número», marcas *F* *E* *CMDR*, etiquetas [Ramp] y #Etiqueta
    const m=l.match(/^(\d+)\s*x?\s+(.+?)(?:\s+\(([A-Za-z0-9]+)\)(?:\s+(\S+))?|\s+\[([A-Za-z0-9]{2,6})\]\s+(#?\d\S*))?(?:\s+\*\w+\*)*(?:\s+\[(.*)\])?((?:\s+#[^\s#]\S*)*)$/);
    if(!m){cerrar(); sec=l; secLinea=linea; secCartas=0; continue}
    secCartas++;
    // nombre de la sección sin «//», sin la cuenta «(20)» ni los dos puntos: «// Sideboard (15):» → «Sideboard»
    const secN=sec.replace(/^\/\/\s*/,'').replace(/\s*\(\d+\)\s*:?$/,'').replace(/:$/,'').trim();
    const tags=(m[7]||'').split(',').map(x=>x.trim()).filter(Boolean).concat((m[8]||'').trim().split(/\s+/).filter(Boolean).map(x=>x.slice(1)));
    const cat=tags.map(x=>x.replace(/\{[^}]*\}/g,'').trim()).filter(Boolean).join(' · ')||secN;
    // Fuera del mazo: etiqueta con {noDeck} (Archidekt) o sección Maybeboard. Las fichas y extras van en su propio grupo.
    // Planos de Planechase: etiqueta «Planar Deck{noDeck}» o sección «Planar Deck»; tienen su propio grupo.
    const nd=tags.find(x=>/\{noDeck\}/i.test(x)),plano=/^planar/i.test(nd||'')||/^planar/i.test(secN),fuera=sb||!!nd||plano||/^(maybe ?board|side ?board|banquillo|considering|tokens?|fichas)$/i.test(secN);
    const grupo=!fuera?'Mazo':plano?'Mazo planar':(/token|extra/i.test(nd||'')||/^(tokens?|fichas)$/i.test(secN))?'Fichas y extras':(sb||/^(side ?board|banquillo)$/i.test(secN)||/^side ?board/i.test(nd||''))?'Sideboard':'Maybeboard';
    const set=m[3]||m[5]||'',num=String(m[4]||m[6]||'').replace(/^#/,'');
    out.push({q:+m[1],name:m[2],set:set.toLowerCase(),num:set?num:'',cat,grupo,linea});
  }
  cerrar();
  return out.sort((x,y)=>x.linea-y.linea);
}
const dkey=(set,num)=>set+'|'+String(num).toLowerCase();
async function fetchDeck(E,id,on){
  const hit=(i,c)=>{if(id===deckRun&&!E[i].got){E[i].got=true; on(i,c)}};
  // Una línea sin set que el índice no reconoció (nombre en español, sin tildes, «Fire/Ice»…) y resolvió Scryfall
  // también va a la impresión «normal», como las demás, y no a la que Scryfall elige (a veces una Secret Lair)
  const normal=async(e,c)=>{if(!c||(e.set&&e.num)||!IX)return c; try{await asegurarPartes(IX,[fname(c)]); const v=ixEntry(fname(c)); return v&&v[6].length?ixCard(v,impNormal(v)):c}catch(err){return c}};
  await cargarIndice(); await asegurarPartes(IX,E.map(e=>e.name.split(' // ')[0])); if(id!==deckRun)return;
  if(IX){const pausa=reloj(); for(let i=0;i<E.length;i++){const c=ixFind(E[i]); if(c)hit(i,c); await pausa(); if(id!==deckRun)return}}
  // Líneas sin set con el nombre en español («Relámpago»): se pasan al nombre en inglés con el índice de nombres
  for(let i=0;i<E.length&&id===deckRun;i++){const e=E[i]; if(e.got||(e.set&&e.num))continue;
    const en=await nombreIngles(e.name.split(' // ')[0]); if(!en)continue; e.en=en;
    if(IX){await asegurarPartes(IX,[en]); const c=ixFind({name:en}); if(c)hit(i,c)}}
  if(id!==deckRun)return;
  const pend=E.map((e,i)=>i).filter(i=>!E[i].got);
  try{
    for(let i=0;i<pend.length;i+=75){
      const idx=pend.slice(i,i+75),part=idx.map(k=>E[k]);
      const j=await api('/cards/collection',true,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({identifiers:part.map(e=>e.set&&e.num?{set:e.set,collector_number:e.num}:{name:e.en||e.name.split(' // ')[0]})})});
      const M=new Map(); j.data.forEach(c=>{M.set(dkey(c.set,c.collector_number),c); M.set('n|'+fname(c).toLowerCase(),c)});
      const pausa=reloj();
      for(let k=0;k<part.length;k++){const e=part[k],c=M.get(e.set&&e.num?dkey(e.set,e.num):'n|'+(e.en||e.name.split(' // ')[0]).toLowerCase()); if(c)hit(idx[k],await normal(e,c)); await pausa(); if(id!==deckRun)return}
    }
  }catch(err){}
  for(let i=0;i<E.length&&id===deckRun;i++){
    if(E[i].got)continue; const e=E[i];
    try{hit(i,await normal(e,await api(e.set&&e.num?'/cards/'+e.set+'/'+encodeURIComponent(e.num):'/cards/named?fuzzy='+encodeURIComponent(e.en||e.name.split(' // ')[0]))))}catch(err){}
  }
}
let deckRun=0,deckMsg='',active=0; const TL=[],HI=[],LO=[];
// Ceder el turno al navegador: entre tanda y tanda pinta y responde a los toques (celulares lentos y mazos grandes)
const ceder=()=>window.scheduler&&typeof scheduler.yield==='function'?scheduler.yield():new Promise(r=>setTimeout(r,0));
function reloj(ms=30){let t=performance.now(); return async()=>{if(performance.now()-t>ms){await ceder(); t=performance.now()}}}
function enqueue(t,pri){
  if(!t.c||t.state==='done'||t.state==='loading'||t.state==='failed')return;
  const l=HI.indexOf(t),k=LO.indexOf(t);
  if(pri===0){if(l<0&&k<0)LO.push(t)}
  else{if(k>=0)LO.splice(k,1); if(l>=0)HI.splice(l,1); pri===2?HI.unshift(t):HI.push(t)}
  pump();
}
const GRANDES=n=>/^(Snow-Covered )?(Plains|Island|Swamp|Mountain|Forest)$|^Wastes$/.test(n);
const valido=t=>t.c&&t.run===deckRun&&t.state!=='done'&&t.state!=='loading'&&t.state!=='failed';
const sacar=(q,ok)=>{const i=q.findIndex(t=>valido(t)&&ok(t)); return i<0?null:q.splice(i,1)[0]};
const siguiente=(ok=()=>true)=>sacar(HI,ok)||sacar(LO,ok);
function pump(){
  while(active<1){
    const t=siguiente(); if(!t)return;
    const grande=GRANDES(fname(t.c)),lote=[t]; let len=fname(t.c).length;
    if(!grande)while(lote.length<CFG.lote&&len<CFG.maxq){
      const n=siguiente(x=>!GRANDES(fname(x.c))&&!lote.some(y=>llave(y.c)===llave(x.c))); if(!n)break;
      lote.push(n); len+=fname(n.c).length+8;
    }
    active++; (grande?loadPrints(t):loadLote(lote)).finally(()=>{active--; pump()});
  }
}
const io=typeof IntersectionObserver==='function'?new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){io.unobserve(en.target); enqueue(en.target._t,1)}}),{rootMargin:'400px'}):{observe:el=>enqueue(el._t,1),unobserve(){}};
function mkTile(e){
  const d=document.createElement('div'); d.className='tile';
  d.innerHTML='<div class="caras" tabindex="0" role="button"><div class="cw"><img alt="" loading="lazy" decoding="async" hidden><span class="ph"></span><span class="qty"></span><span class="lado" hidden></span><span class="idi" hidden></span></div><div class="cw dorso" hidden><img alt="" loading="lazy" decoding="async"><span class="lado"></span></div></div><div class="cap"></div><div class="selw"><button type="button" class="selc" aria-haspopup="listbox" aria-expanded="false"><b></b><span></span><i></i></button><select tabindex="-1" aria-hidden="true"><option></option></select></div><button type="button" class="girar" hidden aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg></button><button type="button" class="voltea" hidden aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 0 1-14.3 4.9M4 12a8 8 0 0 1 14.3-4.9"/><path d="M18.5 3v4.2h-4.2M5.5 21v-4.2h4.2"/></svg></button><button class="alt retry" hidden></button><label class="impchk"><input type="checkbox"><span data-i="impMarca"></span></label>';
  const t={e,run:deckRun,state:'idle',el:d,img:d.querySelector('img'),dorso:d.querySelector('.dorso'),sel:d.querySelector('select'),selc:d.querySelector('.selc'),cap:d.querySelector('.cap'),ph:d.querySelector('.ph'),rt:d.querySelector('.retry')};
  d.querySelector('.impchk span').textContent=tx('impMarca'); d.querySelector('.qty').textContent='×'+e.q; d.querySelector('.qty').dataset.q=e.q+'×'; t.ph.textContent=e.name; ponerCap(t,e.name);
  retraducirTile(t);
  d._t=t; return t;
}
/* Escuchas de las tarjetas: una sola por tipo de evento para toda la galería, en vez de varias por tarjeta.
   «change», «load» y «error» no suben hasta la galería, así que se escuchan en la fase de captura (la que baja). */
const tileDe=x=>{const el=x&&x.closest&&x.closest('.tile'); return el&&el._t};
async function cambioDiseno(t){
  if(!t.flat)return; const v=t.sel.value;
  if(v==='mas'){await masTile(t); return}
  if(v==='mia'){usarMia(t,true); return}
  if(v==='miaedit'){t.sel.value=miaDe(t)?'mia':String(t.cur); abrirMia(t); return}
  if(MIAS.has(claveMia(t)))usarMia(t,false,true); elegirEnMenu(t,t.flat[+v]);
}
$('dgrid').addEventListener('change',e=>{if(e.target.matches&&e.target.matches('.selw select')){const t=tileDe(e.target); if(t)cambioDiseno(t)}},true);
$('dgrid').addEventListener('click',e=>{const g=e.target.closest('.girar'); if(!g)return; const t=tileDe(g); if(t){const si=t.el.classList.toggle('girada'); g.setAttribute('aria-pressed',String(si))}});
$('dgrid').addEventListener('click',e=>{const v=e.target.closest('.voltea'); if(v){const t=tileDe(v); if(t){const si=t.el.classList.toggle('volteada'); v.setAttribute('aria-pressed',String(si))} return}});
$('dgrid').addEventListener('click',e=>{const r=e.target.closest('.retry'); const t=r&&tileDe(r); if(t){t.state='idle'; enqueue(t,2)}});
// Al acercarse a una tarjeta (mouse o foco en su selector) se adelanta la carga de sus diseños
let HOVER=null;
$('dgrid').addEventListener('pointerover',e=>{const t=tileDe(e.target); if(t&&t!==HOVER){HOVER=t; enqueue(t,2); armarMenu(t)}});
$('dgrid').addEventListener('focusin',e=>{if(e.target.classList.contains('selc')){const t=tileDe(e.target); if(t){enqueue(t,2); armarMenu(t)}}});
function alCargarImg(e){
  const im=e.target; if(im.tagName!=='IMG')return; const t=tileDe(im); if(!t)return;
  if(im===t.img)t.el.classList.add('img-ok'); sinImagen(t,im,e.type==='error');
  if(e.type==='load')im.classList.toggle('apaisada',im.naturalWidth>im.naturalHeight);
}
function sinImagen(t,im,fallo){const cw=im.closest('.cw'); if(!cw)return; if(!fallo||!im.getAttribute('src')){cw.classList.remove('sinimg'); return}
  let ph=cw.querySelector('.simg'); if(!ph){ph=document.createElement('span'); ph.className='simg'; ph.setAttribute('aria-hidden','true'); cw.appendChild(ph)}
  const i=cw.classList.contains('dorso')?1:0,v=t.vista||t.c||{},F=v.card_faces&&v.card_faces.length>1?v.card_faces[i]||v.card_faces[0]:null;
  const nom=F?(F.printed_name||F.name):nombreVisto(v)||t.e.name,tl=String(v.printed_type_line||v.type_line||'').split(' // ')[F?i:0]||'';
  const col=(F&&F.colors)||v.colors||(t.c&&t.c.color_identity)||[];
  ph.innerHTML='<span class="simgc">'+(col.length?col:['C']).map(k=>'<i class="cd-'+esc(k)+'"></i>').join('')+'</span><b>'+esc(nom)+'</b>'+(tl?'<span class="simgt">'+esc(tl)+'</span>':'')+'<small>'+esc(tx('sinImg'))+'</small>';
  cw.classList.add('sinimg')}
$('dgrid').addEventListener('load',alCargarImg,true); $('dgrid').addEventListener('error',alCargarImg,true);
for(const id of ['dcmini','mazolista']){$(id).addEventListener('error',e=>{if(e.target.tagName==='IMG')e.target.classList.add('imgfallo')},true); $(id).addEventListener('load',e=>{if(e.target.tagName==='IMG')e.target.classList.remove('imgfallo')},true)}
// Cartas con una imagen por cara (transformables, modales, reversibles…): se muestran las dos.
const carasImg=c=>(c.card_faces||[]).filter(f=>f.image_uris&&f.image_uris.normal).map(f=>({img:f.image_uris.normal,n:f.name}));
// t.c es la impresión elegida (el diseño, en inglés); t.vista es la que se ve, que puede ser su versión en español.
// Nombre impreso de la cara i. Algunas impresiones en español traen en Scryfall el nombre inglés (Delver of Secrets de MID):
// entonces se usa el nombre en español que más se repite entre las otras impresiones en español de la misma carta.
const NOMESCACHE=new WeakMap();
function nombreImpreso(c,i=0){
  const fs=c.card_faces,en=(fs&&fs[i]&&fs[i].name)||String(c.name||'').split(' // ')[i]||'',
    pn=(fs&&fs[i]&&fs[i].printed_name)||(fs?String(c.printed_name||'').split(' // ')[i]:i===0?c.printed_name:'')||'';
  if(c.lang!=='es'||(pn&&pn!==en))return pn;
  const L=esListaDe(fname(c)); if(!L||!L.length)return pn;
  let M=NOMESCACHE.get(L); if(!M){M=[]; NOMESCACHE.set(L,M)}
  if(M[i]===undefined){const cnt=new Map(); let mejor='',n=0;
    for(const x of L){if(x._img)continue; const xf=x.card_faces&&x.card_faces[i],xe=(xf&&xf.name)||String(x.name||'').split(' // ')[i]||en,
      xs=(xf&&xf.printed_name)||(x.card_faces?String(x.printed_name||'').split(' // ')[i]:i===0?x.printed_name:'')||'';
      if(xs&&xs!==xe){const k=(cnt.get(xs)||0)+1; cnt.set(xs,k); if(k>n){n=k; mejor=xs}}}
    M[i]=mejor}
  return M[i]||pn;
}
const nombreVisto=c=>{const fs=c.card_faces;
  if(fs&&fs.length>1){const N=fs.map((f,i)=>nombreImpreso(c,i)); if(N.every(Boolean))return N.join(' // ')}
  return (!fs||fs.length<2?nombreImpreso(c,0):'')||c.printed_name||(fs&&fs.every(f=>f.printed_name)?fs.map(f=>f.printed_name).join(' // '):c.name)};
// Marca las imágenes que llegan más anchas que altas para girarlas dentro del marco vertical
const ponerSrc=(img,u)=>{if(img.getAttribute('src')!==u){const tl=img.closest('.tile'); if(tl&&tl._t&&tl._t.img===img)tl.classList.remove('img-ok'); img.src=u}};   // reasignar la misma dirección vuelve a decodificar
// Carta apaisada (batallas, planos): si la imagen ya está, se mira ahora; si no, al cargar (alCargarImg)
function orientar(img){if(img.complete&&img.naturalWidth)img.classList.toggle('apaisada',img.naturalWidth>img.naturalHeight)}
function showPrint(t,c){
  if(LANG!=='es'&&c.lang==='es'&&t.S){const en=t.S.all.find(x=>mismaImp(x,c)); if(en)c=en}
  if(t.c&&t.c.id!==c.id)precioPronto(); t.c=c; let v=c,esq=null,L=null;
  if(LANG==='es'){
    L=esListaDe(fname(c)); const k=nkey(fname(c));
    if(L&&ESPARC.has(k)&&!ESX.has(c.set+'|'+String(c.collector_number).toLowerCase()))asegurarBasica(c).then(()=>{if(t.c===c)showPrint(t,c)});
    if(L&&!t.soloEn){esq=elegirEs(c,L,TRAD); if(esq)v=esq.c}
  }
  // Si nada de lo que se ve cambió (misma impresión elegida y mostrada, idioma y lista en español), no se rehace la tarjeta
  const m=miaDe(t),clave=c.id+'|'+v.id+'|'+LANG+'|'+(esq?esq.tipo:'')+'|'+(L?L.length:-1)+'|'+!!t.soloEn+'|'+(m?m.ver:0);
  if(t.clave===clave)return; t.clave=clave;
  const idi=t.el.querySelector('.idi'); idi.hidden=!L&&!m; idi.classList.remove('mia');
  if(L){idi.textContent=v.lang==='es'?'ES':'EN'; idi.classList.toggle('es',v.lang==='es');
    idi.title=t.soloEn?tx('bEnElegida'):!esq?(L.length?tx('bEnNoExacta'):tx('bEnNo')):(esq.tipo==='exacta'?tx('bExacta'):tx('bOtra',v.set_name,(v.released_at||'').slice(0,4)))+(v._img?' · '+tx(v._img==='wizards'?'imgWiz':'imgCom'):'')}
  t.vista=v; const F=carasImg(v),dos=F.length>1,F2=v.card_faces||[];
  ponerSrc(t.img,(m&&m.urls[0])||(dos?F[0].img:img0(v))||''); t.img.alt=dos?tx('altFrente',F2[0].printed_name||F[0].n):nombreVisto(v); t.img.hidden=false; t.ph.hidden=true;
  t.el.classList.toggle('doble',dos); t.dorso.hidden=!dos; queueMicrotask(()=>{capExtra(t); subsPronto()}); {const vb=t.el.querySelector('.voltea'); vb.hidden=!dos; vb.setAttribute('aria-label',tx('voltear')+': '+t.e.name); vb.title=tx('voltear'); if(!dos){t.el.classList.remove('volteada'); vb.setAttribute('aria-pressed','false')}} {const bt=esBatalla(v),g=t.el.querySelector('.girar'); t.el.classList.toggle('batalla',bt); g.hidden=!bt; g.setAttribute('aria-label',tx('girar')+': '+t.e.name); g.title=tx('girar'); if(!bt){t.el.classList.remove('girada'); g.setAttribute('aria-pressed','false')} const l0=t.el.querySelector('.cw .lado'); l0.hidden=!dos&&!bt; l0.textContent=tx(bt?'lBatalla':'frente')}
  const im2=t.dorso.querySelector('img'); if(dos){ponerSrc(im2,(m&&m.urls[1])||F[1].img); im2.alt=tx('altReverso',F2[1].printed_name||F[1].n); orientar(im2)}else im2.removeAttribute('src');
  orientar(t.img);
  if(m){idi.textContent=tx('miMia'); idi.classList.remove('es'); idi.classList.add('mia'); idi.title=tx('miMiaT')}
  ponerCap(t,v.lang==='es'||dos?nombreVisto(v):fname(v)); pintarSelc(t);
  if(t.S&&t.state==='done')pintarTile(t);   // el menú sigue al idioma y a lo que se muestra
}
/* Interruptor: verdadero (por defecto) = traducción sobre diseño; falso = diseño sobre traducción */
let TRAD=LS.get('mtg-traduccion')!=='0';
function pintarTrad(){
  const ver=LANG!=='en'; $('trad').hidden=!ver; if(!ver)return;
  const l=tx('LENGmin')[LANG]; $('tradtxt').textContent=tx('tradCorto',l); $('tradtxt').title=tx('tradTxt',l); $('tradayuda').textContent=tx('tradTxt',l)+'. '+tx('tradAyuda',l); $('tradchk').checked=TRAD;
}
$('tradchk').addEventListener('change',e=>{TRAD=e.target.checked; LS.set('mtg-traduccion',TRAD?'1':'0'); TL.forEach(t=>{t.soloEn=false; if(t.c)showPrint(t,t.c)}); prog()});   // el interruptor vuelve a aplicarse a todas
// Distancia de una tarjeta a la zona visible (0 = en pantalla); las ocultas por el buscador van al final
function cercania(t){if(!t.el.offsetParent)return 1e9; const r=t.el.getBoundingClientRect(),h=innerHeight; return r.bottom<0?-r.bottom:r.top>h?r.top-h:0}
// Tierras básicas: cientos de impresiones. En vez de traerlas todas, se pide la primera página en español
// (para elegir otra impresión si hace falta) y la impresión exacta con una consulta rápida.
const ESX=new Set(),ESPARC=new Set();   // impresiones básicas ya consultadas (set|número) · nombres con lista parcial
const mismaImp=(p,c)=>p.set===c.set&&String(p.collector_number).toLowerCase()===String(c.collector_number).toLowerCase();
async function asegurarBasica(c){
  const n=fname(c),k=nkey(n),key=c.set+'|'+String(c.collector_number).toLowerCase();
  if(ESN.has(k)&&!ESPARC.has(k))return;
  if(!ESN.has(k)){
    let L=[];
    try{const r=await conReintentos(()=>api('/cards/search?unique=prints&include_multilingual=true&order=released&dir=desc&q='+encodeURIComponent('!"'+n+'" lang:es'))); L=r.data.filter(p=>p.lang==='es')}
    catch(e){if(e.message!=='404')return}
    ESN.set(k,L.sort(fechaDesc)); ESPARC.add(k);
  }
  if(ESX.has(key))return; ESX.add(key);
  const L=ESN.get(k); if(L.some(p=>mismaImp(p,c)))return;
  try{const x=await api('/cards/'+c.set+'/'+encodeURIComponent(c.collector_number)+'/es'); if(x&&x.lang==='es'&&!L.some(p=>p.id===x.id))L.unshift(x)}catch(e){}
}
// Busca las versiones en español de las cartas del mazo: con el índice local al instante; si no, por lotes en Scryfall,
// empezando por las cartas que están en pantalla. Las tierras básicas se resuelven al final.
async function traducirMazo(){
  if(LANG!=='es'||!TL.length)return; const run0=deckRun,vivo=()=>run0===deckRun&&LANG==='es';
  ESTADOES='pendiente'; prog();
  await cargarIndiceEs(); if(!vivo())return;
  if(IXES&&IXES.parcial){const ns=[...new Set(TL.filter(t=>t.c).map(t=>fname(t.c)))]; await Promise.all([asegurarPartes(IXES,ns),asegurarPartes(IX,ns)]); if(!vivo())return}
  if(!IXES){
    const refrescar=ks=>{TL.forEach(t=>{if(t.c&&ks.has(nkey(fname(t.c))))showPrint(t,t.c)}); prog()};
    const intentos=new Map(),fallidas=new Set();
    for(;;){
      const pend=TL.filter(t=>{if(!t.c)return false; const n=fname(t.c),k=nkey(n); return !GRANDES(n)&&!ESN.has(k)&&!fallidas.has(k)}).sort((a,b)=>cercania(a)-cercania(b));
      if(!pend.length)break;
      const lote=[],vistos=new Set(); let len=0;
      for(const t of pend){const n=fname(t.c),k=nkey(n); if(vistos.has(k))continue; if(lote.length&&(lote.length>=CFG.lote||len+n.length>CFG.maxq))break; lote.push(n); vistos.add(k); len+=n.length+8}
      try{await pedirEs(lote)}catch(e){}
      if(!vivo())return;
      for(const n of lote){const k=nkey(n); if(!ESN.has(k)){const v=(intentos.get(k)||0)+1; intentos.set(k,v); if(v>=2||lote.length===1)fallidas.add(k)}}   // no se reintenta sin fin
      refrescar(new Set(lote.map(nkey)));
    }
    for(const t of TL.filter(t=>t.c&&GRANDES(fname(t.c))).sort((a,b)=>cercania(a)-cercania(b))){
      await asegurarBasica(t.c); if(!vivo())return; refrescar(new Set([nkey(fname(t.c))]));
    }
  }
  {const pausa=reloj(); for(const t of TL.slice()){if(t.c)showPrint(t,t.c); await pausa(); if(!vivo())return}} ESTADOES='listo'; prog(); pintarIdx();
}
// Textos de una tarjeta en el idioma actual (al crearla y al cambiar de idioma)
function retraducirTile(t){
  t.rt.textContent=tx('reintentarDis'); t.sel.setAttribute('aria-label',tx('disenoDe',t.e.name)); t.el.querySelector('.caras').setAttribute('aria-label',tx('verGrande',t.e.name));
  const L=t.el.querySelectorAll('.lado'); L[0].textContent=tx(t.el.classList.contains('batalla')?'lBatalla':'frente'); L[1].textContent=tx('ladoDorso');
  if(!t.c){if(t.perdida)ponerCap(t,t.e.name,tx('noEncontrada')); else t.sel.innerHTML='<option>'+esc(tx('tileCargando'))+'</option>'; pintarSelc(t); return}
  showPrint(t,t.c);
  if(!t.flat)setOpt(t,t.state==='failed'?tx('errOpt'):tx('cargandoOpt'));
}
const setOpt=(t,s)=>{t.sel.innerHTML='<option>'+esc(dsgn(t.c))+' — '+esc(t.c.set_name)+' ('+t.c.released_at.slice(0,4)+')'+esc(s)+'</option>'};
function fillTile(t,c){if(!t.orig)t.orig=c; showPrint(t,c); setOpt(t,tx('cargandoOpt')); io.observe(t.el); enqueue(t,0)}
function prog(){
  if(!TL.length||!deckMsg)return;
  const ok=TL.filter(t=>t.c),done=ok.filter(t=>t.state==='done').length,bad=ok.filter(t=>t.state==='failed').length,resto=Math.ceil((ok.length-done-bad)/CFG.lote)*3*CFG.gap/1000;
  const listo=done+bad>=ok.length;
  const esN=ok.filter(t=>t.vista&&t.vista.lang==='es').length;
  $('dmsg').textContent=(deckMsg.t==='listo'&&RED.caida&&(deckMsg.miss||bad)?tx('sinRedMazo'):'')+resumenMazo()+tx('disCargados',done,ok.length,resto,bad)+(LANG==='es'&&ESTADOES&&deckMsg.t==='listo'?tx('enIdioma',esN,ok.length,ESTADOES==='pendiente'):'');
  $('dmsg').classList.toggle('cargando',!listo); pintarRes(ok,done,bad,esN);
  if(typeof resumenPdf==='function')resumenPdf();
  $('dbar').hidden=listo; $('dbar').firstChild.style.width=(ok.length?Math.round(100*(done+bad)/ok.length):0)+'%';
}
function pintarRes(ok,done,bad,esN){
  const el=$('dresumen'); if(!deckMsg||deckMsg.t!=='listo'){el.textContent=$('dmsg').textContent; return}
  const P=['<b>'+esc(tx('rCartas',deckMsg.q))+'</b>','<span class="rdist">'+esc(tx('rDistintas',deckMsg.n))+'</span>'];
  if(LANG==='es'&&ESTADOES)P.push(esc(tx('rEs',esN,ESTADOES==='pendiente')));
  {const sq=TL.filter(t=>t.e.grupo==='Sideboard').reduce((a,t)=>a+t.e.q,0); if(sq)P.push('<span class="rsb">Sideboard: '+sq+'</span>')}
  P.push('<span class="rdis">'+esc(tx('rDis',done,ok.length))+'</span>');
  if(TL.some(t=>esComandante(t.e)))P.push('<span class="rcmd">'+esc(tx('chipCmd'))+'</span>');
  if(bad)P.push('<span class="mal">'+esc(tx('rErr',bad))+'</span>'); if(deckMsg.miss)P.push('<span class="mal">'+esc(tx('rMiss',deckMsg.miss))+'</span>');
  el.innerHTML=(RED.caida&&(deckMsg.miss||bad)?'<span class="mal">'+esc(tx('sinRedMazo'))+'</span>':'')+P.map((x,i)=>'<span class="rp">'+(i?'<span class="rs"> · </span>':'')+x+'</span>').join('');
}
// deckMsg guarda el estado del mazo, no el texto, para poder escribirlo en cualquier idioma
const resumenMazo=()=>deckMsg.t==='cargando'?tx('cargandoN',deckMsg.n):tx('resumenMazo',deckMsg.n,deckMsg.q,deckMsg.ap.map(([g,k])=>tx('GR')[g]+' '+k),deckMsg.miss);
// El menú se muestra con una sola opción (la impresión elegida) y se arma completo recién cuando el usuario
// se acerca o lo abre: con cientos de impresiones por carta, armar todos de entrada es lo más costoso de la página.
// Qué impresiones ofrece el menú: en inglés, todas las inglesas; en español, además, las que existen en español.
function fuenteMenu(t){
  const base=withCur(t.S.all,t.c);
  if(LANG!=='es')return {L:base,bil:false};
  const Les=esListaDe(fname(t.c)),v=t.vista||t.c,L=listaBil(base,Les);   // Les: null = todavía se está buscando · [] = no tiene
  if(!L.some(p=>p.id===v.id))L.push(v);
  return {L,bil:true,sinEs:!!Les&&!Les.length};
}
function pintarTile(t){
  const S=t.S,f=fuenteMenu(t),g=groupPrints(f.L,f.bil),vid=(t.vista||t.c).id;
  t.flat=g.flat; t.G=g.G; t.bil=f.bil; t.menuListo=false;
  t.cur=g.flat.findIndex(p=>p.id===vid); if(t.cur<0)t.cur=Math.max(0,g.flat.findIndex(p=>p.id===t.c.id));
  const p=g.flat[t.cur],comun=menuInfo(g.G).comun; t.sel.innerHTML=miaDe(t)?'<option value="mia" selected>'+esc(tx('miOpcion'))+'</option>':p?'<option value="'+t.cur+'" selected>'+esc(partesDis(p).join(' · '))+' — '+esc(etiquetaImp(p,f.bil))+'</option>':''; t.sel.disabled=false;
  pintarSelc(t); t.selc.title=t.sel.title=(f.sinEs?tx('sinEsMenu'):tx('resumenDis',g.G.size,g.flat.length,S.next,S.total)+(f.bil?tx('deEllasEs',g.flat.filter(esEs).length):''))+(comun?'\n'+tx('disComun',comun):'');
}
function armarMenu(t){
  if(!t.flat||t.menuListo)return; t.menuListo=true;
  t.sel.innerHTML=menuHtml(t.G,t.cur,t.S.next,t.S.total,t.flat.length,t.bil)+opcionesMia(t); t.sel.value=miaDe(t)?'mia':String(t.cur);
}
// Elegir en el menú: una impresión en español se muestra a través de su original en inglés (mismo set y número), si existe
// Desde el menú: elegir una «EN» con la página en español la deja en inglés, aunque exista en español.
function elegirEnMenu(t,p){elegirDelMenu(t,p,LANG==='es'&&!esEs(p))}
function elegirDelMenu(t,p,soloEn=false){
  t.soloEn=soloEn;
  const en=p.lang==='es'&&t.S?t.S.all.find(x=>mismaImp(x,p)):null;
  showPrint(t,en||p); if(typeof guardarMazoLuego==='function')guardarMazoLuego();
}
async function masTile(t){
  const id=t.c.id; t.sel.disabled=true; t.sel.title=tx('cargandoMas');
  try{const r=await restoPrints(t.S.next); if(t.run!==deckRun)return; if(!r.all.length&&r.next)throw 0; t.S.all=[...t.S.all,...r.all]; t.S.next=r.next; pintarTile(t,id)}
  catch(e){pintarTile(t,id); t.sel.title=tx('errMas')}
}
const marcarFallo=t=>{if(t.run===deckRun){t.state='failed'; setOpt(t,tx('errOpt')); t.rt.hidden=false}};
async function cargarUno(t){
  try{const r=await allPrints(t.c); if(t.run!==deckRun)return; t.S={all:r.all,next:r.next,total:r.total}; t.state='done'; pintarTile(t,t.c.id)}
  catch(e){marcarFallo(t)}
}
async function loadPrints(t){t.state='loading'; t.rt.hidden=true; setOpt(t,tx('cargandoOpt')); await cargarUno(t); prog()}
const batchUrl=ns=>'/cards/search?unique=prints&include_variations=true&include_extras=true&order=name&q='+encodeURIComponent('('+ns.map(n=>'!"'+n.replace(/"/g,'')+'"').join(' or ')+') -layout:art_series');
async function pedirLote(ns){
  let u=batchUrl(ns),all=[],cortado=false;
  for(let i=0;u&&i<CFG.paginasLote;i++){
    let r;
    try{r=await conReintentos(()=>api(u))}
    catch(e){if(i===0){if(e.message==='404')return {all:[],cortado:false}; throw e} cortado=true; break}
    all.push(...r.data); u=r.has_more?r.next_page.replace('https://api.scryfall.com',''):null;
  }
  return {all,cortado:cortado||!!u};
}
async function cartaEnCache(c){
  const k=llave(c); if(PCACHE.has(k))return PCACHE.get(k);
  if(IDXP){await IDXP; const x=idxPrints(c); if(x){PCACHE.set(k,x); return x}}
  const rec=await IDB.get('p|'+k); if(rec&&Date.now()-rec.t<CFG.ttl){PCACHE.set(k,rec.v); return rec.v}
  return null;
}
async function loadLote(ts){
  ts.forEach(t=>{t.state='loading'; t.rt.hidden=true; setOpt(t,tx('cargandoOpt'))});
  const listo=(t,S)=>{if(t.run===deckRun){t.S=S; t.state='done'; pintarTile(t,t.c.id)}},pend=[],sueltas=[];
  for(const t of ts){const S=await cartaEnCache(t.c); if(S)listo(t,S); else pend.push(t)}
  async function lote(g){
    const ns=[...new Set(g.map(t=>fname(t.c)))]; let r;
    try{r=await pedirLote(ns)}
    catch(e){
      if(e.message==='400'&&ns.length>1){const A=ns.slice(0,ns.length>>1); await lote(g.filter(t=>A.includes(fname(t.c)))); await lote(g.filter(t=>!A.includes(fname(t.c)))); return}
      g.forEach(marcarFallo); return;
    }
    const L=new Map(); for(const p of r.all){const k=llave(p); if(!L.has(k))L.set(k,[]); L.get(k).push(p)}
    const ult=r.cortado&&r.all.length?llave(r.all[r.all.length-1]):null;
    for(const t of g){
      const k=llave(t.c),l=L.get(k);
      if(!l||k===ult){sueltas.push(t); continue}
      l.sort((a,b)=>b.released_at.localeCompare(a.released_at));
      const S={all:l,next:null,total:l.length}; PCACHE.set(k,S); IDB.set('p|'+k,{t:Date.now(),v:{all:l.map(slimC),next:null,total:l.length}}); listo(t,S);
    }
  }
  if(pend.length)await lote(pend);
  for(const t of sueltas)if(t.state==='loading')await cargarUno(t);
  prog();
}
// Cuenta el uso de cada parte (medir.js); si el contador no cargó, no hace nada
function medirUso(n){try{if(window.anotarUsoWeb)window.anotarUsoWeb(n); else addEventListener('load',()=>window.anotarUsoWeb&&window.anotarUsoWeb(n),{once:true})}catch(e){}}
async function loadDeck(){medirUso('cargar-mazo');
  const GR=['Mazo','Sideboard','Mazo planar','Maybeboard','Fichas y extras'];
  DECKTXT=$('deck').value; DESHACER=null; $('estilodes').hidden=true; $('dherrest').textContent='';
  const E=parseDeck(DECKTXT).map((e,i)=>[e,i]).sort((a,b)=>GR.indexOf(a[0].grupo)-GR.indexOf(b[0].grupo)||a[1]-b[1]).map(x=>x[0]);   // primero el mazo
  $('colmazo').hidden=true; const id=++deckRun,g=$('dgrid'); $('dherrinfo').prepend($('dsaltos')); g.innerHTML=''; PDFJOB++; $('pdfest').textContent=''; $('pdfdespues').hidden=true; PDFULT=null; VPAG=0; TL.length=0; HI.length=0; LO.length=0; deckMsg=''; delete $('dmsg').dataset.k;
  $('dherr').hidden=true; $('dherrinfo').hidden=true; $('dfranja').hidden=true; $('dprecio').hidden=true; PRECIORUN++; PRECIO=null; clearTimeout(precioT); $('dvacio').hidden=true; $('dfiltro').value=''; $('dbar').hidden=true; $('dmsg').classList.remove('cargando');
  $('dcab').hidden=false; $('dnombre').textContent=E.length?nombreDeMazo(E):''; $('dnombre').hidden=!E.length;
  if(!E.length){$('dmsg').textContent=$('dresumen').textContent=tx('noCartasMazo'); $('dmsg').dataset.k='noCartasMazo'; plegarLista(false); return}
  plegarLista(true); $('daviso').hidden=true;
  deckMsg={t:'cargando',n:E.length}; $('dmsg').textContent=$('dresumen').textContent=resumenMazo(); $('dmsg').classList.add('cargando'); $('dbar').hidden=false; $('dbar').firstChild.style.width='0%';
  const cuenta=gr=>{const l=E.filter(e=>e.grupo===gr); return {n:l.length,q:l.reduce((a,e)=>a+e.q,0)}};
  const cajas=new Map(GR.filter(gr=>cuenta(gr).n).map(gr=>{
    const c=cuenta(gr),sec=document.createElement('section'); sec.className='dgrupo'; sec.dataset.grupo=gr; sec.dataset.n=c.n; sec.dataset.q=c.q;
    sec.id='grupo-'+GR.indexOf(gr); sec.innerHTML='<h3></h3>'+(gr==='Mazo'?'<div class="dlcab" aria-hidden="true"><span class="r"></span><span></span><span></span><span></span><span></span><span class="r"></span></div><div class="dsubs"></div><div class="dg4 dpend"></div>':'<div class="dg4"></div>');
    g.appendChild(sec); return [gr,sec.querySelector('.dg4')]}));
  const fu=document.createElement('section'); fu.className='dfuera'; fu.setAttribute('aria-labelledby','dfueraH'); fu.innerHTML='<div class="dfcab"><h2 id="dfueraH"></h2><span></span></div><div class="dfcol"></div>';
  g.querySelectorAll('.dgrupo:not([data-grupo="Mazo"])').forEach(x=>fu.querySelector('.dfcol').appendChild(x)); if(fu.querySelector('.dgrupo'))g.appendChild(fu);
  pintarGrupos();
  E.forEach((e,i)=>{const t=mkTile(e); t.ord=i; TL.push(t); cajas.get(e.grupo).appendChild(t.el); ubicar(t)});
  if(!$('dpdf').hidden)pintarPdf();
  $('dherr').hidden=false; $('dherrinfo').hidden=false; $('dfranja').hidden=false; pintarFranja(); guardarMazo(DECKTXT,E);
  await fetchDeck(E,id,(i,c)=>{fillTile(TL[i],c); ubicar(TL[i]); franjaPronto()});
  if(id!==deckRun)return;
  coloresMazo(); const miss=TL.filter(t=>!t.c); miss.forEach(t=>{t.perdida=true; t.el.classList.add('perdida'); ponerCap(t,t.e.name,tx('noEncontrada')); t.sel.disabled=true; pintarSelc(t); ubicar(t)}); marcarPerdidas(miss);
  const M=cuenta('Mazo');
  deckMsg={t:'listo',n:M.n,q:M.q,ap:GR.slice(1).filter(gr=>cuenta(gr).n).map(gr=>[gr,cuenta(gr).n]),miss:miss.length}; ESTADOES=''; prog(); pintarStats(); pintarFranja(); calcularPrecio(); colMazo();
  traducirMazo();
}
// Encabezados de cada grupo y enlaces para saltar entre ellos
const PDFG={};
// Barra compacta del celular: aparece cuando la cabecera del mazo sale de la pantalla
const CELM=matchMedia('(max-width:720px)'); let BCVIS=false;
function barraCel(){
  const b=$('dbarcel'),ok=CELM.matches&&BCVIS&&!$('dcab').hidden&&!$('p2').hidden; b.hidden=!ok; document.body.classList.toggle('conbarcel',ok); if(!ok)return;
  $('dbcnom').textContent=$('dnombre').textContent; const n=TL.filter(t=>t.e.grupo==='Mazo').reduce((a,t)=>a+t.e.q,0),p=$('dprecioT').textContent;
  $('dbcres').textContent=tx('rCartas',n)+(p&&!/…/.test(p)?' · '+p:''); $('dbcmini').innerHTML=$('dcmini').innerHTML;
  const S=[...document.querySelectorAll('.dsub,.dfuera .dgrupo')].filter(s=>s.querySelector('.tile')); let act=null; for(const s of S){if(s.getBoundingClientRect().top<150)act=s}
  $('dbcira').querySelectorAll('a').forEach(a=>{const on=!!act&&a.getAttribute('href')==='#'+act.id; a.classList.toggle('on',on); if(on&&a.dataset.on!=='1')a.scrollIntoView({inline:'nearest',block:'nearest'}); a.dataset.on=on?'1':''});
}
new IntersectionObserver(E=>{BCVIS=!E[0].isIntersecting&&E[0].boundingClientRect.top<0; barraCel()}).observe($('dcab'));
CELM.addEventListener('change',barraCel);
addEventListener('scroll',()=>{if(!$('dbarcel').hidden)requestAnimationFrame(barraCel)},{passive:true});
/* «Más» (celular): lo que no se usa todo el tiempo, en una ventana que sube desde abajo. Cada renglón usa el botón de siempre */
function abrirMasMazo(barra){
  $('mzmas').classList.toggle('debarra',!!barra); const G=$('mmgraf'),n=$('fplegav').textContent; G.hidden=!n; G.textContent=n; $('mzmas').querySelector('[data-a=mazos]').hidden=$('dmazosbtn').hidden;
  $('mmpleg').textContent=$('dplegar').textContent; $('mmtradl').hidden=$('trad').hidden; $('mmtradt').textContent=$('tradtxt').textContent; $('mmtrad').checked=TRAD;
  const c=!$('colmazo').hidden; $('mmcol').closest('.mmi').hidden=!c; if(c){$('mmcol').textContent=$('colms').textContent; $('mmcold').textContent=$('colmazo').querySelector('b').textContent} $('mmbus').closest('.mmi').hidden=!c||$('colmf').hidden; $('mmbus').textContent=$('colmf').textContent
  $('mmmon').textContent=((document.querySelector('.monb')||{}).firstChild||{}).textContent||''; $('mzmas').showModal()}
$('dmasbtn').onclick=()=>abrirMasMazo(false); $('dbcmas').onclick=()=>abrirMasMazo(true); $('mzmasx').onclick=()=>$('mzmas').close(); $('mmtrad').onchange=()=>$('tradchk').click();
$('mzmas').onclick=e=>{if(e.target===$('mzmas')){$('mzmas').close(); return} const b=e.target.closest('[data-a]'); if(!b)return; $('mzmas').close(); const a=b.dataset.a; if(a==='busco'){$('colmf').click(); return}
  if(a==='disenos')abrirMenuMazo('destilomenu'); else if(a==='graf')verGraf(); else if(a==='arriba')scrollTo({top:0,behavior:'smooth'}); else if(a==='moneda')document.querySelector('.monb').click();
  else $({editar:'deditar',mazos:'dmazosbtn',compartir:'dcompartir',plegar:'dplegar',copiar:'dexport',txt:'dexptxt',col:'colms'}[a]).click()};
function verGraf(){if(!$('dpanel').classList.contains('grafab'))$('fpleg').click(); requestAnimationFrame(()=>scrollTo({top:Math.max(0,$('fpleg').getBoundingClientRect().top+scrollY-120),behavior:'smooth'}))}
$('davcmd').onclick=verGraf;
const abrirMenuMazo=id=>{scrollTo({top:Math.max(0,$('dherr').getBoundingClientRect().top+scrollY-16),behavior:'smooth'}); setTimeout(()=>{const d=$(id); d.open=true; d.querySelector('summary').focus()},350)};
$('dbcpdf').onclick=()=>{$('dpdfbtn').click(); setTimeout(()=>{if(!$('dpdf').hidden)$('dpdf').scrollIntoView({behavior:'smooth',block:'start'})},60)};
function pintarIrA(){
  const N=tx('TIPOSN'),G=tx('GR'),subs=[...document.querySelectorAll('.dgrupo[data-grupo="Mazo"] .dsub')].filter(s=>s.querySelector('.tile')),ap=[...document.querySelectorAll('.dfuera .dgrupo')];
  const nav=$('dira'); nav.hidden=!subs.length&&!ap.length;
  const q=s=>[...s.querySelectorAll('.tile')].reduce((a,x)=>a+x._t.e.q,0);
  nav.innerHTML=(subs.length?'<span class="dirt">'+esc(tx('irA'))+'</span>'+subs.map(s=>{const k=s.dataset.tipo; return '<a href="#'+s.id+'">'+esc(k==='Commander'&&s.querySelectorAll('.tile').length>1?N.Commander2:N[k])+'<span>'+q(s)+'</span></a>'}).join(''):'')
    +(ap.length?(subs.length?'<span class="dirsep" aria-hidden="true"></span>':'')+'<span class="dirt">'+esc(tx('fueraMazo'))+'</span>'+ap.map(s=>'<a class="fuera" href="#'+s.id+'">'+esc(G[s.dataset.grupo])+'<span>'+(+s.dataset.q)+'</span></a>').join(''):'');
  $('dbcira').innerHTML=nav.innerHTML; barraCel();
  const f=$('dgfila'); f.hidden=!subs.length; $('dgfilan').textContent=tx('grFila',subs.length,subs.reduce((a,s)=>a+q(s),0));
  $('dplegar').textContent=tx(subs.length&&subs.every(s=>s.classList.contains('plegado'))?'desplegarTodo':'plegarTodo');
}
$('dgrid').addEventListener('click',e=>{const b=e.target.closest('.dsubt'); if(!b)return; const s=b.closest('.dsub'); plegarSub(s,!s.classList.contains('plegado')); pintarIrA()});
$('dgrid').addEventListener('click',e=>{const b=e.target.closest('.dsubmas'); if(!b)return; const s=b.closest('.dsub'); s.classList.add('todas'); b.remove()});
$('dvaciob').onclick=()=>{$('dfiltro').value=''; $('dfiltro').dispatchEvent(new Event('input')); $('dfiltro').focus()};
$('davisob').onclick=()=>$('deditar').click();
// Cartas sin encontrar: aviso arriba, recuadro punteado con la línea, «¿Quisiste decir…?» y «Quitar de la lista»
const lineaDe=t=>String((DECKTXT||'').split(/\r?\n/)[t.e.linea]||t.e.name).trim();
function cambiarLinea(t,nueva){const L=String(DECKTXT||$('deck').value).split(/\r?\n/); if(t.e.linea==null||t.e.linea>=L.length)return; if(nueva==null)L.splice(t.e.linea,1); else L[t.e.linea]=nueva; $('deck').value=L.join('\n'); loadDeck()}
// «¿Quisiste decir…?»: primero la búsqueda aproximada de Scryfall; si no encuentra, los nombres que empiezan como
// alguna palabra de la línea, y se queda con el más parecido (distancia de edición chica)
function distEd(a,b){a=norm(a); b=norm(b); const d=[...Array(b.length+1).keys()]; for(let i=1;i<=a.length;i++){let p=d[0]; d[0]=i; for(let j=1;j<=b.length;j++){const t=d[j]; d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]===b[j-1]?0:1)); p=t}} return d[b.length]}
async function sugerirNombre(n){
  try{const c=await api('/cards/named?fuzzy='+encodeURIComponent(n)); if(c&&c.name)return c.name}catch(e){}
  const W=n.split(/\s+/).filter(w=>w.length>=3).slice(0,2),C=new Set();
  for(const w of W){try{const r=await api('/cards/autocomplete?q='+encodeURIComponent(w)); (r&&r.data||[]).forEach(x=>C.add(x))}catch(e){}}
  let mejor=null,dm=1/0; for(const x of C){const d=distEd(n,x); if(d<dm){dm=d; mejor=x}}
  return mejor&&dm<=Math.max(2,Math.floor(n.length*.3))?mejor:null}
async function marcarPerdidas(miss){
  const a=$('daviso'); a.hidden=!miss.length; if(!miss.length)return;
  $('davisot').textContent=tx('missT',miss.length); $('davisod').textContent=miss.length===1?tx('missD1',lineaDe(miss[0])):tx('missDn');
  for(const t of miss.slice(0,6)){
    t.ph.innerHTML='<i aria-hidden="true">!</i><b>'+esc(tx('noEncontrada'))+'</b><code>'+esc(lineaDe(t))+'</code>';
    let x=t.el.querySelector('.dperd'); if(!x){x=document.createElement('div'); x.className='dperd'; t.el.appendChild(x)}
    x.innerHTML='<button type="button" class="alt dperdq">'+esc(tx('quitarLinea'))+'</button>';
    x.querySelector('.dperdq').onclick=()=>cambiarLinea(t,null);
    try{const n=await sugerirNombre(t.e.name); if(!n||!t.el.isConnected)continue; t.sug=n; if($('p2').classList.contains('editando'))avisoEdicion();
      t.cap.innerHTML='<span class="dquis">'+esc(tx('quisiste',n)).replace(esc(n),'<b>'+esc(n)+'</b>')+'</span>';
      const u=document.createElement('button'); u.type='button'; u.className='dperdu'; u.textContent=tx('usarX',n); x.prepend(u);
      u.onclick=()=>cambiarLinea(t,lineaDe(t).replace(t.e.name,n));
    }catch(e){}
  }
}
function irAGrupo(e){const a=e.target.closest('a[href^="#"]'); if(!a)return; const s=document.getElementById(a.getAttribute('href').slice(1)); if(!s)return; e.preventDefault();
  if(s.classList.contains('dsub')&&s.classList.contains('plegado')){plegarSub(s,false); pintarIrA()}
  const f=s.querySelector('.dsubt')||s.querySelector('h3'); if(f&&f.tagName==='H3')f.tabIndex=-1;
  s.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'}); if(f)f.focus({preventScroll:true})}
$('dira').addEventListener('click',irAGrupo); $('dbcira').addEventListener('click',irAGrupo);
$('dplegar').onclick=()=>{const S=[...document.querySelectorAll('.dsub')],todo=S.every(s=>s.classList.contains('plegado')); S.forEach(s=>plegarSub(s,!todo)); pintarIrA()};
function plegarSub(s,si){s.classList.toggle('plegado',si); const b=s.querySelector('.dsubt'); if(b){b.setAttribute('aria-expanded',String(!si)); b.setAttribute('aria-label',tx(si?'desplegarG':'plegarG',b.dataset.n||''))}}
function pintarGrupos(){
  const G=tx('GR'),secs=[...document.querySelectorAll('.dgrupo')];
  secs.forEach(s=>{const gr=s.dataset.grupo;
    if(gr==='Mazo'){s.querySelector('h3').innerHTML=esc(G[gr])+' <span class="tag">'+esc(tx('grupoInfo',+s.dataset.n,+s.dataset.q,false))+'</span>'; return}
    s.querySelector('h3').innerHTML='<span class="pt" aria-hidden="true"></span>'+esc(G[gr])+'<span class="n">'+(+s.dataset.q)+'</span>';
    let c=s.querySelector('.dgcab'); if(!c){c=document.createElement('div'); c.className='dgcab'; c.innerHTML='<p></p><div class="dgctl"><span class="dgusd"></span><label class="dgpdf"><input type="checkbox" role="switch"><span class="pista" aria-hidden="true"></span><span class="t"></span><span class="v"></span></label></div>'; s.querySelector('h3').after(c);
      c.querySelector('input').addEventListener('change',e=>{PDFG[gr]=e.target.checked; const i=[...document.querySelectorAll('#pdfgrupos input')].find(x=>x.value===gr); if(i&&i.checked!==e.target.checked){i.checked=e.target.checked; i.dispatchEvent(new Event('change',{bubbles:true}))} pintarGrupos()})}
    c.querySelector('p').textContent=(tx('grDesc')||{})[gr]||''; const on=gr in PDFG?PDFG[gr]:gr!=='Maybeboard',i=c.querySelector('input'); i.checked=on; i.setAttribute('aria-label',tx('enPdfA',G[gr]));
    c.querySelector('.t').textContent=tx('enPdf'); c.querySelector('.v').textContent=tx(on?'si':'no');
  });
  document.querySelectorAll('.dlcab').forEach(c=>{const S=c.children; ['lCant','','lCarta','lTipo','lDiseno','lPrecio'].forEach((k,i)=>S[i].textContent=k?tx(k):'')});
  const fu=document.querySelector('.dfuera'); if(fu){fu.querySelector('h2').textContent=tx('fueraMazo'); fu.querySelector('.dfcab span').textContent=tx('fueraNota')}
  pintarIrA();
  const ap=secs.filter(s=>s.dataset.grupo!=='Mazo');
  $('dsaltos').innerHTML=ap.length?ap.map(s=>'<span><a href="#'+s.id+'">'+esc(G[s.dataset.grupo])+'</a> '+(+s.dataset.q)+'</span>').join('')+'<span>'+esc(tx('aparteNo'))+'</span>':'';
}
$('dload').onclick=()=>{if(mazos().length)pedirPersistencia(); loadDeck()};
/* Ayudas de la pestaña del mazo */
const EJEMPLO=`Commander
1x Captain America, First Avenger (sld) 1726 [Commander{top}]

Mainboard
1x Sol Ring (msc) 214 [Ramp]
1x Arcane Signet (msc) 191 [Ramp]
1x Swords to Plowshares (frc) 37 [Removal]
1x Halvar, God of Battle // Sword of the Realms (khm) 299 [Protection]
1x Command Tower (msc) 233 [Land]
8x Plains (msh) 277 [Land]

Maybeboard
1x Lightning Greaves (msc) 202 [Maybeboard{noDeck}{noPrice},Protection]
3x Soldier (t2x2) 7 [Tokens & Extras{noDeck}]`;
function contar(){
  const E=parseDeck($('deck').value),m=E.filter(e=>e.grupo==='Mazo'),n=L=>L.reduce((a,e)=>a+e.q,0),q=n(m);   // copias, no renglones: «2 Lightning Bolt» son 2
  $('dcuenta').textContent=E.length?tx('contar',q,n(E)-q):'';
}
$('deck').addEventListener('input',contar);
$('dejemplo').onclick=()=>{DECKID=null; $('deck').value=EJEMPLO; contar(); loadDeck()};
$('dborrar').onclick=()=>{DECKID=null; $('deck').value=''; contar(); $('deck').focus()};
$('dfiltro').addEventListener('input',()=>{
  const q=norm($('dfiltro').value.trim()); let vis=0;
  for(const t of TL){const ok=!q||norm(t.e.name).includes(q)||(t.c&&norm(fname(t.c)).includes(q))||(t.vista&&norm(nombreVisto(t.vista)).includes(q)); t.el.hidden=!ok; if(ok)vis++}
  document.querySelectorAll('.dsub,.dgrupo').forEach(s=>{s.hidden=!!q&&!s.querySelector('.tile:not([hidden])')});
  $('dvacio').hidden=vis>0;
});
function dl(name,text,type){const u=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),4e3)}
$('go').onclick=()=>search($('q').value);
for(const id of ['enlace','csv','dfc','dbj'])$(id).addEventListener('click',()=>setTimeout(()=>{$('compartir').open=false},0));
$('compartir').addEventListener('keydown',e=>{if(e.key==='Escape'&&$('compartir').open){$('compartir').open=false; $('compartir').querySelector('summary').focus()}});
document.addEventListener('click',e=>{if($('compartir').open&&!e.target.closest('#compartir'))$('compartir').open=false});
$('csv').onclick=()=>{if(!last)return;const k=DB.campos;dl('carta.csv',csvRow(k)+'\n'+csvRow(k.map(x=>last.csv[x])),'text/csv')};
$('dfc').onclick=loadDFC;
$('dbj').onclick=()=>dl('mtg_diseno_base.json',JSON.stringify(DB,null,2),'application/json');
function loadScript(src){return new Promise((ok,ko)=>{if(window.Tesseract)return ok();const s=document.createElement('script');s.integrity='sha384-GJqSu7vueQ9qN0E9yLPb3Wtpd7OrgK8KmYzC8T1IysG1bcvxvIO4qtYR/D3A991F';s.crossOrigin='anonymous';s.src=src;s.onload=ok;s.onerror=ko;document.head.appendChild(s)})}
let WK=null;
const worker=()=>WK||(WK=(async()=>{
  await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js');
  const w=await Tesseract.createWorker('eng+spa'); await w.setParameters({tessedit_pageseg_mode:'7'}); return w;
})().catch(e=>{WK=null;throw e}));
$('file').onclick=()=>worker().catch(()=>{});
