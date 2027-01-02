/* ---- Mi mazo: agrupado por tipo de carta (dentro del grupo «Mazo») ---- */
const TORD=['Commander','Creature','Planeswalker','Battle','Instant','Sorcery','Artifact','Enchantment','Land','otros'];
// Tipo principal (cara frontal): las tierras primero, así una tierra artefacto o criatura va con las tierras
const tipoCarta=c=>{const tl=((c&&c.type_line)||'').split(' // ')[0]; if(/\bLand\b/.test(tl))return 'Land'; return ['Creature','Planeswalker','Battle','Instant','Sorcery','Artifact','Enchantment'].find(x=>new RegExp('\\b'+x+'\\b').test(tl))||'otros'};
const esComandante=e=>e.grupo==='Mazo'&&/^(commander|comandante)\b/i.test(e.cat);
// Lleva la tarjeta a su subgrupo (se crea al hacer falta); mientras no se sabe el tipo espera al final del grupo
function ubicar(t){
  if(t.e.grupo!=='Mazo'||!t.el.parentNode)return;
  const sec=t.el.closest('.dgrupo'),k=esComandante(t.e)?'Commander':t.c?tipoCarta(t.c):t.perdida?'otros':null;
  let box=sec.querySelector('.dpend');
  if(k){
    let sub=sec.querySelector('.dsub[data-tipo="'+k+'"]');
    if(!sub){
      sub=document.createElement('div'); sub.className='dsub'; sub.dataset.tipo=k; sub.id='sub-'+k; sub.innerHTML='<h4><button type="button" class="dsubt" aria-expanded="true"><span class="pt" aria-hidden="true"></span><span class="nm"></span><span class="n"></span><span class="res" aria-hidden="true"><span class="resim"></span><span class="resn"></span></span><span class="usd"></span><svg class="dchev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg></button></h4><div class="dg4"></div>';
      const subs=sec.querySelector('.dsubs'),sig=[...subs.children].find(x=>TORD.indexOf(x.dataset.tipo)>TORD.indexOf(k)); subs.insertBefore(sub,sig||null);
      if(k!=='Commander'&&TL.filter(x=>x.e.grupo==='Mazo').reduce((a,x)=>a+x.e.q,0)>30)plegarSub(sub,true);
    }
    box=sub.querySelector('.dg4');
  }
  if(t.el.parentNode===box)return;
  const sig=[...box.children].find(x=>x._t&&x._t.ord>t.ord); box.insertBefore(t.el,sig||null); subsPronto();
}
function pintarSubs(){
  const N=tx('TIPOSN');
  document.querySelectorAll('.dsub').forEach(s=>{
    const T=[...s.querySelectorAll('.tile')].map(x=>x._t); if(!T.length){s.remove(); return}
    const k=s.dataset.tipo,nm=k==='Commander'&&T.length>1?N.Commander2:N[k],b=s.querySelector('.dsubt'); b.dataset.n=nm;
    b.querySelector('.nm').textContent=nm; b.querySelector('.n').textContent=T.reduce((a,t)=>a+t.e.q,0); s.style.setProperty('--n',Math.min(5,T.length)); s.dataset.cols=Math.min(5,T.length); {const nd=Math.min(5,T.reduce((a,t)=>a+(t.el.classList.contains('doble')?2:1),0)); s.style.setProperty('--nd',nd); s.dataset.colsd=nd}
    b.querySelector('.resim').innerHTML=T.slice(0,8).map(t=>{const u=t.img&&t.img.getAttribute('src'); return '<i>'+(u?'<img src="'+esc(u)+'" alt="">':'')+'</i>'}).join('');
    const C=T.filter(t=>t.vista); b.querySelector('.resn').textContent=C.length?tx('yMas',C.slice(0,2).map(nomCorto),T.length-Math.min(2,C.length)):tx('nCartas',T.reduce((a,t)=>a+t.e.q,0));
    b.setAttribute('aria-label',tx(s.classList.contains('plegado')?'desplegarG':'plegarG',nm)); usdSub(s);
    let m=s.querySelector('.dsubmas'); const resto=T.length-2; if(resto>0&&!s.classList.contains('todas')){if(!m){m=document.createElement('button'); m.type='button'; m.className='alt dsubmas'; s.appendChild(m)} m.textContent=tx('masGrupo',resto)} else if(m)m.remove();
  });
  pintarIrA();
}
let subsT=0; const subsPronto=()=>{if(!subsT)subsT=setTimeout(()=>{subsT=0; pintarSubs()},60)};

/* ---- Mi mazo: etiqueta corta del selector de diseño («TRC #499 · ES») ---- */
function pintarSelc(t){
  const [b,r,l]=t.selc.children,v=t.vista||t.c,m=v&&miaDe(t),o=t.sel.selectedOptions&&t.sel.selectedOptions[0];
  if(!v){b.textContent=t.perdida?tx('noEncontrada'):tx('tileCargando'); r.textContent=''}
  else if(m){b.textContent=tx('miOpcion').split(' (')[0]; r.textContent='· '+tx('miOrigen')[m.origen==='foto'?'foto':'archivo']}
  else{b.textContent=v.set_name||String(v.set||'').toUpperCase(); const ds=dsgn(v).split(' · ').map(x=>x.replace(/\s*\([^)]*\)/g,'').trim()).filter(Boolean).map((x,i)=>i?x.charAt(0).toLowerCase()+x.slice(1):x); r.innerHTML=esc([(v.released_at||'').slice(0,4),'#'+v.collector_number].filter(Boolean).join(' · '))+(ds.length?'<em class="sdis"> · '+esc(ds.join(' · '))+'</em>':'')}
  l.textContent=t.flat&&o&&!m?o.text:'';
  t.selc.disabled=!!t.perdida; t.selc.setAttribute('aria-label',tx('disenoDe',t.e.name)+': '+b.textContent+', '+r.textContent.replace(/ · /g,', ')+(v&&!m&&v.lang?', '+(tx('LENG')[v.lang]||v.lang):''));
}
// Nombre de la carta en la tarjeta; la etiqueta de la lista (Ramp, Removal…) se ve en la vista Lista
function capExtra(t){const v=t.vista,ci=t.cap.querySelector('.cidi'),ct=t.cap.querySelector('.ctipo'),idi=t.el.querySelector('.idi'); if(!ci)return;
  ci.textContent=idi.textContent; ci.hidden=idi.hidden||!idi.textContent; ci.classList.toggle('es',idi.classList.contains('es'));
  const en=v?String((v.card_faces&&v.card_faces[0].type_line)||v.type_line||'').split(' // ')[0].split(/ [—–-] /)[0]:'',es=v&&LANG==='es'?(v.lang==='es'&&String(tipoImpreso(v)||'').split(' // ')[0].split(/ [—–-] /)[0])||tipoEsCorto(en):'',tl=LANG==='es'?es:en;
  ct.textContent=tl?tl+(t.el.classList.contains('doble')?' · '+tx('dosCaras'):''):''}
// Tipo en español sin subtipos, para la lista: «Legendary Artifact Creature» → «Criatura artefacto legendaria»
const TIPES={Creature:['Criatura','f'],Artifact:['Artefacto','m'],Enchantment:['Encantamiento','m'],Instant:['Instantáneo','m'],Sorcery:['Conjuro','m'],Land:['Tierra','f'],Planeswalker:['Planeswalker','m'],Battle:['Batalla','f'],Kindred:['Tribal','m'],Tribal:['Tribal','m'],Token:['Ficha','f'],Emblem:['Emblema','m'],Plane:['Plano','m'],Phenomenon:['Fenómeno','m'],Dungeon:['Mazmorra','f']};
const SUPES={Legendary:['legendario','legendaria'],Basic:['básico','básica'],Snow:['nevado','nevada'],World:['mundial','mundial'],Ongoing:['continuo','continua']};
function tipoEsCorto(en){const W=en.split(/ +/).filter(Boolean),T=W.filter(w=>TIPES[w]),S=W.filter(w=>SUPES[w]); if(!T.length)return en;
  T.sort((a,b)=>(b==='Creature')-(a==='Creature')); const g=TIPES[T[0]][1],n=T.map((w,i)=>i?TIPES[w][0].toLowerCase():TIPES[w][0]);
  return n.concat(S.map(w=>SUPES[w][g==='f'?1:0])).join(' ')}
function ponerCap(t,nombre,extra){t.cap.innerHTML='<span class="cnom"><b>'+esc(nombre)+'</b><span class="cidi" hidden></span></span><span class="cat"> · '+esc(extra||t.e.cat)+'</span><span class="ctipo"></span><span class="tusd">'+(t.usd?plata(t.usd):'')+'</span>'; capExtra(t); t.cap.title=nombre+(extra||t.e.cat?' · '+(extra||t.e.cat):''); t.cap.classList.toggle('aviso',!!extra)}

/* ---- Mi mazo: franja de estadísticas y revisión de Commander ---- */
// Cartas que permiten más de una copia (el texto de reglas lo dice; si no está guardado, esta lista lo cubre)
const LIBRES={'relentless rats':1/0,'rat colony':1/0,'shadowborn apostle':1/0,'persistent petitioners':1/0,"dragon's approach":1/0,'slime against humanity':1/0,'hare apparent':1/0,'templar knight':1/0,'tempest hawk':1/0,'cid, timeless artificer':1/0,'seven dwarves':7,'nazgûl':9};
function copiasPermitidas(t){
  if(esBasica(t))return 1/0; const n=(t.c?fname(t.c):t.e.name.split(' // ')[0]).toLowerCase(); if(n in LIBRES)return LIBRES[n];
  const m=((t.c&&t.c.oracle_text)||'').match(/A deck can have (any number|up to (\w+)) cards named/i); return m?(m[2]?{seven:7,nine:9}[m[2].toLowerCase()]||1/0:1/0):1;
}
const nomCorto=t=>(t.vista?nombreVisto(t.vista):t.e.name).split(' // ')[0];
const unos=L=>L.slice(0,3).join(', ')+(L.length>3?' +'+(L.length-3):'');
let franjaT=0; const franjaPronto=()=>{if(!franjaT)franjaT=setTimeout(()=>{franjaT=0; pintarFranja()},250)};
function pintarFranja(){
  if(!TL.length||$('dfranja').hidden)return;
  const T=TL.filter(t=>t.e.grupo==='Mazo'),curva=new Array(8).fill(0),col={W:0,U:0,B:0,R:0,G:0,C:0},tipos={},listo=deckMsg&&deckMsg.t==='listo'; let sum=0,n=0;
  for(const t of T){
    const q=t.e.q,k=esComandante(t.e)?'Commander':t.c?tipoCarta(t.c):null; if(k)tipos[k]=(tipos[k]||0)+q;
    if(!t.c||tipoCarta(t.c)==='Land'||esBasica(t))continue;
    if(t.c.cmc!=null){curva[Math.min(7,Math.floor(t.c.cmc))]+=q; sum+=t.c.cmc*q; n+=q}
    const ci=t.c.color_identity; if(Array.isArray(ci)){if(!ci.length)col.C+=q; else ci.forEach(x=>{if(x in col)col[x]+=q})}
  }
  const vm=Math.max(1,...curva),CN=tx('COLN'),TC=tx('TIPOSC');
  const CAT={W:'var(--m-w)',U:'var(--m-u)',B:'var(--m-b)',R:'var(--m-r)',G:'var(--m-g)',M:'#d4a64a',C:'#a9a39b'},catN={...CN,M:tx('fMulti'),C:tx('fIncol')},pila=[...Array(8)].map(()=>({})),usadas=new Set();
  for(const t of T){if(!t.c||tipoCarta(t.c)==='Land'||esBasica(t)||t.c.cmc==null)continue; const cs=t.c.colors||(t.c.card_faces&&t.c.card_faces[0].colors)||t.c.color_identity||[],k=cs.length>1?'M':cs.length?cs[0]:'C',i=Math.min(7,Math.floor(t.c.cmc)); pila[i][k]=(pila[i][k]||0)+t.e.q; usadas.add(k)}
  const ORDC=['W','U','B','R','G','M','C'];
  $('fcurva').innerHTML=curva.map((v,i)=>'<div><span class="fn">'+(v||'')+'</span><span class="h">'+(v?'<span class="hp" style="height:'+Math.round(100*v/vm)+'%">'+ORDC.filter(k=>pila[i][k]).map(k=>'<i style="flex:'+pila[i][k]+';background:'+CAT[k]+'"></i>').join('')+'</span>':'<span class="h0"></span>')+'</span><span class="fx">'+(i===7?'7+':i)+'</span></div>').join('');
  $('fcurva').setAttribute('role','img'); $('fcurva').setAttribute('aria-label',tx('fCurvaAria')+': '+curva.map((v,i)=>v?(i===7?'7+':i)+': '+v:'').filter(Boolean).join(', '));
  $('fleyenda').innerHTML=ORDC.filter(k=>usadas.has(k)).map(k=>'<span><i style="background:'+CAT[k]+'"></i>'+esc(catN[k])+'</span>').join('');
  $('fcurva').title=n?tx('fCurvaT',(sum/n).toLocaleString(LANG,{maximumFractionDigits:2}),n):'';
  const ck=Object.keys(col).filter(k=>col[k]),CB={...COLORES,W:'var(--m-w)',C:'#a9a39b'},cN=k=>k==='C'?tx('fIncol'):CN[k];
  $('fcolores').innerHTML=ck.length?'<div class="fcbar" role="img" aria-label="'+esc(ck.map(k=>cN(k)+': '+col[k]).join(', '))+'">'+ck.map(k=>'<i style="flex:'+col[k]+';background:'+CB[k]+'"></i>').join('')+'</div><ul aria-hidden="true">'+ck.map(k=>'<li><img class="ms" src="https://svgs.scryfall.io/card-symbols/'+k+'.svg" alt=""><span>'+esc(cN(k))+'</span><b>'+col[k]+'</b></li>').join('')+'</ul>':esc(tx('fCargando'));
  const tv=TORD.filter(k=>tipos[k]),TN=tx('TIPOSN'); $('ftipos').innerHTML=tv.length?'<ul>'+tv.map(k=>'<li><span>'+esc(k==='Commander'&&tipos[k]>1?TN.Commander2:TN[k])+'</span><b>'+tipos[k]+'</b></li>').join('')+'</ul>':esc(tx('fCargando'));
  // Revisión de Commander: solo si la lista marca un comandante
  puntosPronto(); const cmd=T.filter(t=>esComandante(t.e)); $('frevb').hidden=!cmd.length; $('dfranja').classList.toggle('sinrev',!cmd.length); (cmd.length?$('frevb'):document.querySelector('.fbtipos')).appendChild($('fver')); if(!cmd.length){avisoGraf(); return}
  $('frevb').title=tx('revAyuda');
  const tot=T.reduce((a,t)=>a+t.e.q,0),li=(c,s)=>'<li class="'+c+'">'+esc(s)+'</li>',cu=new Map();
  for(const t of T){const k=nkey(t.c?fname(t.c):t.e.name.split(' // ')[0]),x=cu.get(k)||{t,q:0}; x.q+=t.e.q; cu.set(k,x)}
  const rep=[...cu.values()].filter(x=>x.q>copiasPermitidas(x.t)).map(x=>nomCorto(x.t));
  const ciDe=t=>t.c&&Array.isArray(t.c.color_identity)?t.c.color_identity:null;
  let idl;
  if(cmd.some(t=>!ciDe(t))||(!listo&&T.some(t=>!t.perdida&&!ciDe(t))))idl=li('esp',tx('revIdEsp'));
  else{const id=new Set(cmd.flatMap(ciDe)),fuera=T.filter(t=>ciDe(t)&&ciDe(t).some(x=>!id.has(x))).map(nomCorto); idl=fuera.length?li('mal',tx('revIdMal',unos(fuera))):li('ok',tx('revIdOk'))}
  $('frev').innerHTML=li(tot===100?'ok':'mal',tx('revCartas',tot))+(rep.length?li('mal',tx('revRep',unos(rep))):li('ok',tx('revSinRep')))+idl; avisoGraf();
}

/* ---- Mi mazo: precio total (diseños elegidos y versión más barata de cada carta) ---- */
// Unas 5 consultas por cada 100 cartas: el precio de las impresiones elegidas (de a 75) y la más barata de cada nombre (de a ~40)
let PRECIORUN=0,PRECIO=null,precioT=0; const PRC=new Map(),BARATO=new Map();
const precioPronto=()=>{if(deckMsg&&deckMsg.t==='listo'){clearTimeout(precioT); precioT=setTimeout(calcularPrecio,700)}};
async function calcularPrecio(){
  const run0=++PRECIORUN,vivo=()=>run0===PRECIORUN,T=TL.filter(t=>t.e.grupo==='Mazo'&&t.c),k=c=>dkey(c.set,c.collector_number);
  if(!T.length){$('dprecio').hidden=true; return}
  if(!PRECIO){$('dprecio').hidden=false; $('dprecio').classList.add('calc'); $('dprecioT').textContent='…'; $('dprecioS').textContent=tx('precioCalc')}
  const falta=[...new Map(TL.filter(t=>t.c&&!t.c.prices&&!PRC.has(k(t.c))).map(t=>[k(t.c),t.c])).values()];
  for(let i=0;i<falta.length;i+=75){
    const part=falta.slice(i,i+75);
    try{const j=await api('/cards/collection',true,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({identifiers:part.map(c=>({set:c.set,collector_number:c.collector_number}))})}); (j.data||[]).forEach(c=>PRC.set(k(c),c.prices||{})); part.forEach(c=>{if(!PRC.has(k(c)))PRC.set(k(c),{})})}catch(e){}
    if(!vivo())return;
  }
  const ns=[...new Set(T.map(t=>fname(t.c)))].filter(n=>!BARATO.has(n));
  for(let i=0;i<ns.length;){
    const lote=[]; let len=0;
    while(i<ns.length&&(!lote.length||len+ns[i].length+8<=880)){lote.push(ns[i]); len+=ns[i].length+8; i++}
    const q='('+lote.map(n=>'!"'+n.replace(/"/g,'')+'"').join(' or ')+') prefer:usd-low game:paper';
    try{
      const j=await api('/cards/search?unique=cards&q='+encodeURIComponent(q));
      for(const c of j.data||[]){const v=refUsd(c.prices); if(v)for(const n of lote)if((c.name===n||fname(c)===n)&&!(BARATO.get(n)<=v))BARATO.set(n,v)}
      lote.forEach(n=>{if(!BARATO.has(n))BARATO.set(n,0)});
    }catch(e){if(e.message==='404')lote.forEach(n=>BARATO.set(n,0))}
    if(!vivo())return;
  }
  PRECIO=true; pintarPrecioMazo();
}
function usdSub(s){const T=[...s.querySelectorAll('.tile')].map(x=>x._t),v=T.reduce((a,t)=>a+(t.usd||0)*t.e.q,0),u=s.querySelector('.dsubt .usd'); if(u)u.textContent=v?plata(v):''}
function avisoRed(){const a=$('dred'); if(a)a.hidden=!(RED.caida&&TL.length&&!$('dcab').hidden)}
addEventListener('redcambio',()=>{avisoRed(); if(!RED.caida&&PRECIO)pintarPrecioMazo()});
$('dredb').onclick=()=>{$('dred').hidden=true; loadDeck()};
function pintarPrecioMazo(){
  if(!PRECIO||!TL.length)return;
  let tot=0,bar=0,sin=0;
  for(const t of TL){
    if(t.e.grupo!=='Mazo'||!t.c)continue;
    const p=refUsd(t.c.prices||PRC.get(dkey(t.c.set,t.c.collector_number))),b=BARATO.get(fname(t.c))||0;
    if(p)tot+=p*t.e.q; else sin++;
    bar+=(p&&b?Math.min(p,b):p||b)*t.e.q;
  }
  for(const t of TL){const p=t.c?refUsd(t.c.prices||PRC.get(dkey(t.c.set,t.c.collector_number))):0; t.usd=p||0; const u=t.cap.querySelector('.tusd'); if(u)u.textContent=p?plata(p):''}
  document.querySelectorAll('.dsub').forEach(usdSub);
  document.querySelectorAll('.dfuera .dgrupo').forEach(s=>{const T=[...s.querySelectorAll('.tile')].map(x=>x._t),v=T.reduce((a,t)=>a+(t.usd||0)*t.e.q,0),u=s.querySelector('.dgusd'); if(u)u.textContent=v?plata(v):''});
  const d=$('dprecio'); d.hidden=false; d.classList.remove('calc'); d.title=tx('precioAyuda');
  const nada=!tot&&sin>0; d.classList.toggle('sinp',nada);
  $('dprecioT').textContent=nada?tx('sinPrecioT'):plata(tot); $('dprecioS').textContent=nada&&RED.caida?tx('sinPrecioRed'):''; if(!(nada&&RED.caida))$('dprecioS').innerHTML=(tasa()?'<span class="dpusd">USD '+numP(tot)+'. </span>':'')+esc(tx('precioS',plata(bar),sin)); precioMazo(Math.round(tot*100)/100); avisoRed(); colMazo();
}

