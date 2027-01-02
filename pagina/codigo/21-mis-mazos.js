/* ---- Carga Tu Mazo: mis mazos (en este navegador) ---- */
let DECKID=null,GUARDAT=0,QUITADOS=[];
// Hasta 50 mazos. Los fijados van primero, en el orden en que se fijaron y nunca se quitan solos; los demás, del más usado al más antiguo.
const MAXMAZOS=50,PIN='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l-1.2 6.2L18 13v2h-5v5.5L12 22l-1-1.5V15H6v-2l4.2-3.8z"/></svg>';
const ordenarMazos=M=>M.filter(m=>m.fijo).sort((a,b)=>a.fijo-b.fijo).concat(M.filter(m=>!m.fijo));
// Colores del mazo (identidad de color de sus cartas), para los puntos del Inicio
function coloresMazo(){try{if(!DECKID)return; const M=mazos(),m=M.find(x=>x.id===DECKID); if(!m)return; const S=new Set(); TL.forEach(t=>t.c&&(t.c.color_identity||[]).forEach(k=>S.add(k))); const col='WUBRG'.split('').filter(k=>S.has(k)).join('');
  const cm=TL.find(t=>t.c&&esComandante(t.e))||TL.find(t=>t.c&&t.e.grupo==='Mazo'),F=cm&&carasImg(cm.vista||cm.c),img=String((F&&F.length>1?F[0].img:cm&&img0(cm.vista||cm.c))||'').replace('/normal/','/small/').replace('/large/','/small/');
  pintarCabMazo(); if(m.col===col&&m.img===img)return; m.col=col; m.img=img; LS.set('mtg-mazos',JSON.stringify(M)); pintarMazos()}catch(e){}}
function pintarCabMazo(){
  const cm=TL.find(t=>t.c&&esComandante(t.e))||TL.find(t=>t.c&&t.e.grupo==='Mazo'),F=cm&&carasImg(cm.vista||cm.c),u=String((F&&F.length>1?F[0].img:cm&&img0(cm.vista||cm.c))||'');
  $('dcmini').innerHTML=u?'<img src="'+esc(u)+'" alt="">':''; $('dcmini').classList.toggle('con',!!u);
  const S=new Set(); TL.forEach(t=>t.c&&t.e.grupo==='Mazo'&&(t.c.color_identity||[]).forEach(k=>S.add(k))); const col='WUBRG'.split('').filter(k=>S.has(k)),CN=tx('COLN');
  const chip=h=>'<span class="dchip">'+h+'</span>';
  $('dchips').innerHTML=(TL.some(t=>esComandante(t.e))?chip(esc(tx('chipCmd'))):'')+(TL.some(t=>t.c)?chip('<span class="dchipsim">'+(col.length?col:['C']).map(k=>'<img class="ms" src="https://svgs.scryfall.io/card-symbols/'+k+'.svg" alt="">').join('')+'</span><span>'+esc(col.length?tx('coloresY',col.map((k,i)=>i?CN[k].toLowerCase():CN[k])):tx('sinColor'))+'</span>'):'');
}
function precioMazo(v){try{if(!DECKID)return; const M=mazos(),m=M.find(x=>x.id===DECKID); if(!m||m.usd===v)return; m.usd=v; LS.set('mtg-mazos',JSON.stringify(M)); pintarMazos()}catch(e){}}
function mazos(){try{return JSON.parse(LS.get('mtg-mazos')||'[]')||[]}catch(e){return []}}
let MZTODOS=false;
function resumenMazos(){const M=mazos(),f=M.filter(m=>m.fijo).length,a=TL.length&&M.find(m=>m.id===DECKID);
  $('mzplgn').textContent=M.length||''; $('mzplgs').textContent=[f?tx('mzFijados',f):'',a?tx('mzAbiertoN',a.nombre):''].filter(Boolean).join(' · ');
  $('mzbusca').hidden=M.length<6; const q=norm($('mzfiltro').value||''); let n=0,vis=0; const cel=matchMedia('(max-width:720px)').matches,lim=cel&&!MZTODOS&&!q?6:1/0;
  $('mazolista').querySelectorAll('li').forEach(li=>{if(li.classList.contains('mzsec'))return; const b=li.querySelector('.mazoabrir'),ok=!q||norm(b.textContent).includes(q); n++; li.hidden=!ok||vis>=lim; if(ok&&!li.hidden)vis++});
  $('mazolista').querySelectorAll('li.mzsec').forEach(li=>{let x=li.nextElementSibling,v=false; while(x&&!x.classList.contains('mzsec')){if(!x.hidden)v=true; x=x.nextElementSibling} li.hidden=!v});
  $('mznada').hidden=!q||vis>0; requestAnimationFrame(()=>{const l=$('mazolista'); l.classList.toggle('desliza',l.scrollHeight>l.clientHeight+4&&l.scrollTop+l.clientHeight<l.scrollHeight-4)}); const tot=M.length; $('mzvertodos').hidden=!(cel&&!MZTODOS&&!q&&tot>6); $('mzvertodos').textContent=tx('mzVerTodos',tot);
}
$('mzplg').onclick=()=>{const a=$('mzplg').getAttribute('aria-expanded')!=='true'; $('mzplg').setAttribute('aria-expanded',String(a)); $('mismazos').classList.toggle('abierto',a)};
$('mzfiltro').addEventListener('input',resumenMazos);
{let tm=0; $('mzfiltro').addEventListener('input',()=>{clearTimeout(tm); tm=setTimeout(()=>{const q=$('mzfiltro').value.trim(),L=[...$('mazolista').querySelectorAll('li:not(.mzsec)')]; $('mzest').textContent=q?tx('mzN',L.filter(li=>!li.hidden).length,L.length):''},600)})}
try{$('mzorden').value=LS.get('mtg-mazos-orden')||'rec'}catch(e){}
$('mzorden').addEventListener('change',()=>{try{LS.set('mtg-mazos-orden',$('mzorden').value)}catch(e){} pintarMazos()});
$('mzavx').onclick=()=>{$('mazoaviso').hidden=true};
$('mazolista').addEventListener('scroll',()=>{const l=$('mazolista'); l.classList.toggle('desliza',l.scrollTop+l.clientHeight<l.scrollHeight-4)},{passive:true});
$('mzvertodos').onclick=()=>{MZTODOS=true; resumenMazos()};
function pintarMazos(){
  queueMicrotask(pintarRecordatorio); const M=mazos(); $('dmazosbtn').hidden=!M.length; $('mazovacio').hidden=!!M.length; $('mazolista').hidden=$('mazoexp').hidden=$('mazocopianota').hidden=!M.length; if(!M.length){$('mazolista').innerHTML=''; return}
  $('mazolista').innerHTML=M.map(m=>'<li'+(m.fijo?' class="fijo"':'')+(m.id===DECKID&&TL.length?' aria-current="true"':'')+'><button class="mazoabrir" data-id="'+esc(m.id)+'" title="'+esc(tx('mazoInfo',m.n,new Date(m.fecha).toLocaleDateString(LANG,{day:'numeric',month:'short'})))+'">'
    +'<span class="mzmini" aria-hidden="true">'+(m.img?'<img src="'+esc(m.img)+'" alt="" loading="lazy">':'')+'</span>'
    +'<span class="mzt"><b>'+esc(m.nombre)+'</b><span class="mzmeta">'+(m.col?'<span class="mzcol">'+m.col.split('').map(k=>'<img class="ms" src="https://svgs.scryfall.io/card-symbols/'+k+'.svg" alt="{'+k+'}">').join('')+'</span>':'')
    +'<span>'+esc(tx('mzCartas',m.n))+(m.id===DECKID&&TL.length?' · <b class="mzab">'+esc(tx('mzAbierto'))+'</b>':'')+'</span></span></span>'
    +'<span class="mzusd">'+(m.usd?esc(plata(m.usd)):'')+'</span></button>'+
    '<button class="alt mini mazofijar" data-id="'+esc(m.id)+'" aria-pressed="'+!!m.fijo+'" aria-label="'+esc(tx(m.fijo?'desfijarMazo':'fijarMazo',m.nombre))+'" title="'+esc(tx(m.fijo?'desfijarMazo':'fijarMazo',m.nombre))+'">'+PIN+'</button><button class="alt mini mazoquitar" data-id="'+esc(m.id)+'" aria-label="'+esc(tx('quitarMazo',m.nombre))+'" title="'+esc(tx('quitarMazo',m.nombre))+'">×</button></li>').join('');
}
// La lista (y «Mis mazos») se pliega cuando hay un mazo cargado; «Editar lista» y «Mis mazos» la vuelven a abrir
const _pintarMazos=pintarMazos;
pintarMazos=function(){_pintarMazos(); const L=$('mazolista'),M=mazos(),D=new Map(M.map(m=>[m.id,m])),o=$('mzorden').value,dm=li=>D.get((li.querySelector('.mazoabrir')||{}).dataset?.id)||{};
  const cmp=o==='nom'?(a,b)=>String(dm(a).nombre||'').localeCompare(String(dm(b).nombre||''),LANG):o==='car'?(a,b)=>(dm(b).n||0)-(dm(a).n||0):null;
  let fij=[...L.children].filter(li=>li.classList.contains('fijo')),rec=[...L.children].filter(li=>!li.classList.contains('fijo')); if(cmp){fij.sort(cmp); rec.sort(cmp); [...fij,...rec].forEach(li=>L.appendChild(li))}
  $('mismazosH').dataset.n=M.length||''; const lleno=M.length>=MAXMAZOS; $('mazocopianota').innerHTML='<span>'+(lleno?'<b>'+esc(tx('mazoLleno',MAXMAZOS).split('. ')[0])+'.</b> '+esc(tx('mazoLleno',MAXMAZOS).split('. ').slice(1).join('. ')):esc(tx('mazoCopiaNota3')))+'</span>';
  if(fij.length){L.insertAdjacentHTML('afterbegin','<li class="mzsec" aria-hidden="true">'+esc(tx('mzSecFij'))+'<span>'+fij.length+'</span></li>'); if(rec.length)rec[0].insertAdjacentHTML('beforebegin','<li class="mzsec" aria-hidden="true">'+esc(tx(o==='rec'?'mzSecRec':'mzSecTodos'))+'<span>'+rec.length+'</span></li>')}
  resumenMazos()};
function plegarLista(si,editar){const p2=$('p2'),E=$('dentrada'); $('dentrada').hidden=si;
  const ed=!si&&!!editar&&TL.length>0; p2.classList.toggle('editando',ed); document.body.classList.toggle('conedicion',ed);
  if(ed){$('dcab').after(E); E.setAttribute('role','region'); E.setAttribute('aria-labelledby','edh'); document.querySelector('.edayuda').appendChild($('dcuenta')); avisoEdicion()}
  else{if(E.parentNode!==p2)$('dpanel').before(E); E.removeAttribute('role'); E.removeAttribute('aria-labelledby'); document.querySelector('#dentrada .dacciones').appendChild($('dcuenta')); $('edaviso').hidden=true; $('lmark').hidden=true}
  $('deditar').setAttribute('aria-expanded',String(ed)); $('deditar').setAttribute('aria-pressed',String(ed)); $('dmazosbtn').setAttribute('aria-expanded',String(!si&&!ed)); numerarLineas()}
// Números de línea y marca de la línea que no se encontró
function numerarLineas(){const n=$('deck').value.split('\n').length; let h=''; for(let i=1;i<=n;i++)h+='<span>'+i+'</span>'; $('lnum').innerHTML='<div>'+h+'</div>'; syncLineas()}
function syncLineas(){const d=$('deck'),ln=$('lnum').firstChild; if(ln)ln.style.transform='translateY('+(-d.scrollTop)+'px)'; const m=$('lmark'); if(!m.hidden){const lh=parseFloat(getComputedStyle(d).lineHeight)||25,pt=parseFloat(getComputedStyle(d).paddingTop)||0; m.style.transform='translateY('+(pt+(+m.dataset.i)*lh-d.scrollTop)+'px)'; m.style.height=lh+'px'}}
$('deck').addEventListener('input',numerarLineas); $('deck').addEventListener('scroll',syncLineas,{passive:true});
function avisoEdicion(){
  const t=TL.find(x=>x.perdida),a=$('edaviso'),m=$('lmark'); a.hidden=!t; m.hidden=!t; if(!t)return;
  const l=lineaDe(t); $('edavisot').innerHTML=tx('edLinea',t.e.linea+1,esc(l),t.sug?esc(t.sug):''); const u=$('edusar'); u.hidden=!t.sug; if(t.sug){u.textContent=tx('usarX',t.sug); u.onclick=()=>cambiarLinea(t,l.replace(t.e.name,t.sug))}
  m.dataset.i=t.e.linea; requestAnimationFrame(()=>{syncLineas(); const d=$('deck'),lh=parseFloat(getComputedStyle(d).lineHeight)||25; d.scrollTop=Math.max(0,t.e.linea*lh-d.clientHeight/2); d.scrollLeft=0})}
$('dcancelar').onclick=$('edx').onclick=()=>{plegarLista(true); $('deditar').focus()};
$('deditar').onclick=()=>{const abrir=$('dentrada').hidden||!$('p2').classList.contains('editando'); plegarLista(!abrir,true); if(abrir){const d=$('deck'); try{d.setSelectionRange(0,0)}catch(e){} d.focus({preventScroll:true}); d.scrollLeft=0}};
function puntosFranja(){const F=$('dfranja'),C=[...F.querySelectorAll('.fb')].filter(x=>!x.hidden),P=$('fdots').querySelector('.fpts'); if(!C.length)return; const w=C[0].getBoundingClientRect().width+12,i=Math.min(C.length-1,Math.round(F.scrollLeft/w));
  P.innerHTML=C.map((_,k)=>'<i'+(k===i?' class="on"':'')+'></i>').join('')}
let PFR=0; const puntosPronto=()=>{if(!PFR)PFR=requestAnimationFrame(()=>{PFR=0; puntosFranja()})};
$('dfranja').addEventListener('scroll',puntosPronto,{passive:true});
$('fver').onclick=()=>{const d=$('dstats'); d.open=!d.open; $('fver').setAttribute('aria-expanded',String(d.open)); if(d.open){pintarStats(); d.scrollIntoView({block:'nearest',behavior:'smooth'})}};
$('stx').onclick=()=>{$('dstats').open=false; $('fver').focus()};
document.addEventListener('click',e=>{if(e.target!==document.body)return; if($('dstats').open&&document.body.classList.contains('constats'))$('dstats').open=false; if(document.body.classList.contains('conedicion'))plegarLista(true)});
$('dstats').addEventListener('toggle',()=>{$('fver').setAttribute('aria-expanded',String($('dstats').open)); $('fver').textContent=tx($('dstats').open?'statsOcultar':'statsVer'); document.body.classList.toggle('constats',$('dstats').open); $('dpanel').classList.toggle('constats',$('dstats').open)});
// En el celular los gráficos empiezan plegados, para que las cartas queden más cerca; si se abren, se recuerda
function plegarGraf(ab){$('dpanel').classList.toggle('grafab',ab); $('fpleg').setAttribute('aria-expanded',String(ab)); if(ab)puntosPronto(); else $('dstats').open=false}
function avisoGraf(){const n=$('frevb').hidden?0:$('frev').querySelectorAll('.mal').length; $('fplegav').hidden=!n; $('fplegav').textContent=n?tx('fPlegAv',n):''; $('davcmd').hidden=!n; $('davcmd').textContent=$('fplegav').textContent}
$('fpleg').onclick=()=>{const ab=!$('dpanel').classList.contains('grafab'); plegarGraf(ab); LS.set('mtg-graficos',ab?'1':'0')}; if(LS.get('mtg-graficos')==='1')plegarGraf(true);
$('dfranjabtn').onclick=()=>{const si=$('dpanel').classList.toggle('verfranja'); $('dfranjabtn').setAttribute('aria-expanded',String(si))};
$('dmazosbtn').onclick=()=>{const abrir=$('dentrada').hidden||$('p2').classList.contains('editando'); plegarLista(!abrir); if(abrir){const b=$('mazolista').querySelector('[aria-current] .mazoabrir')||$('mazolista').querySelector('.mazoabrir'); if(b)b.focus()}};
function nombreDeMazo(E){const c=E.filter(e=>/^(commander|comandante)\b/i.test(e.cat)).slice(0,2).map(e=>e.name.split(' // ')[0]); return c.join(' + ')||(E[0]&&E[0].name)||tx('pdfMazo')}
// ¿La lista nueva es el mismo mazo que el abierto, editado? Sí, si comparten al menos la mitad de las cartas (de la lista más corta).
// Así «Editar lista» actualiza el mazo guardado, y pegar una lista distinta lo guarda aparte sin pisar el anterior.
function mismoMazo(m,E){
  if(!m)return false; const nom=L=>new Set(L.map(e=>norm(e.name)).filter(Boolean)),A=nom(E),B=nom(parseDeck((m.texto||'')+'\n'+(m.orig||'')));
  if(!A.size||!B.size)return false; let k=0; for(const x of A)if(B.has(x))k++; return k/Math.min(A.size,B.size)>=0.5;
}
function guardarMazo(texto,E){
  const M=mazos(),abierto=M.find(x=>x.id===DECKID); let m=M.find(x=>x.texto===texto||x.orig===texto)||(mismoMazo(abierto,E)?abierto:null);
  if(!m){m={id:'m'+Date.now().toString(36)}; M.unshift(m)} else if(!m.fijo){M.splice(M.indexOf(m),1); M.unshift(m)}   // un mazo fijado no se mueve
  Object.assign(m,{texto,orig:texto,nombre:nombreDeMazo(E),n:E.filter(e=>e.grupo==='Mazo').reduce((a,e)=>a+e.q,0),fecha:Date.now()}); DECKID=m.id;
  // Pasado el límite se quita el más antiguo sin fijar (nunca el que se acaba de guardar) y se avisa, con la opción de recuperarlo
  const L=ordenarMazos(M),fuera=[];
  while(L.length>MAXMAZOS){let i=-1; for(let j=L.length-1;j>=0;j--)if(!L[j].fijo&&L[j]!==m){i=j; break} if(i<0)break; fuera.push(L.splice(i,1)[0])}
  LS.set('mtg-mazos',JSON.stringify(L)); pintarMazos(); avisoMazos(fuera);
}
function avisoMazos(fuera,recuperados,texto){
  QUITADOS=fuera||[]; const a=$('mazoaviso'),b=$('mazorecup');
  a.hidden=!QUITADOS.length&&!recuperados&&!texto; b.hidden=!QUITADOS.length;
  $('mazoavisot').textContent=QUITADOS.length?tx('mazoQuitado',QUITADOS.map(m=>m.nombre)):recuperados?tx('mazoRecuperado',recuperados.map(m=>m.nombre)):texto||'';
  if(QUITADOS.length){b.textContent=tx('recuperar',QUITADOS.length); if(!$('dentrada').hidden)a.scrollIntoView({block:'nearest'})}
}
// Recuperar lo quitado: vuelve aunque se pase del límite (el próximo mazo nuevo vuelve a quitar el más antiguo, con aviso)
$('mazorecup').onclick=()=>{const M=mazos(),R=QUITADOS.filter(q=>!M.some(x=>x.id===q.id)); LS.set('mtg-mazos',JSON.stringify(ordenarMazos(M.concat(R)))); pintarMazos(); avisoMazos([],R); const ab=R[0]&&$('mazolista').querySelector('.mazoabrir[data-id="'+CSS.escape(R[0].id)+'"]'); if(ab)ab.focus()};
// Al cambiar diseños se guarda la lista con los sets y números elegidos, para reabrir el mazo tal como quedó
function guardarMazoLuego(){clearTimeout(GUARDAT); GUARDAT=setTimeout(()=>{if(!DECKID||!TL.length)return; const M=mazos(),m=M.find(x=>x.id===DECKID); if(!m)return; m.texto=listaExportada(); LS.set('mtg-mazos',JSON.stringify(M))},700)}
/* Copia de seguridad de Mis mazos: un archivo .json con todos los mazos (lista, nombre, fecha y si está fijado).
   Restaurar suma los mazos de la copia a los que ya hay: no borra nada. Un mazo que ya está queda con la versión más reciente. */
function pedirPersistencia(){try{if(!navigator.storage||!navigator.storage.persist)return; const u=+LS.get('mtg-persist')||0; if(u<0||Date.now()-u<30*864e5)return;
  navigator.storage.persisted().then(si=>si?LS.set('mtg-persist','-1'):navigator.storage.persist().then(ok=>LS.set('mtg-persist',ok?'-1':String(Date.now())))).catch(()=>{})}catch(e){}}
const blobAData=b=>new Promise(ok=>{try{const r=new FileReader(); r.onload=()=>ok(r.result); r.onerror=()=>ok(null); r.readAsDataURL(b)}catch(e){ok(null)}});
// La copia lleva los mazos y las imágenes de «Mi versión» (versión 2 del archivo; la 1 solo traía mazos)
async function miasDatos(){const I=[];
  for(const [k,m] of MIAS){const caras=[]; for(const b of m.caras)caras.push(b?await blobAData(b):null); if(caras[0])I.push({k,usar:m.usar!==false,origen:m.origen||'archivo',fecha:m.fecha||Date.now(),caras})}
  return I}
$('mazoexp').onclick=async()=>{const M=mazos(),I=await miasDatos(); if(!M.length&&!I.length)return;
  dl(tx('copiaArchivo')+'-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify({app:'Anatomía de una Carta',tipo:'mis-mazos',version:2,fecha:new Date().toISOString(),mazos:M,mias:I},null,1),'application/json');
  LS.set('mtg-copia',String(Date.now())); avisoMazos([],null,tx('copiaLista2',M.length,I.length)); pintarRecordatorio(); pedirPersistencia()};
// Recordatorio: hay algo guardado que no está en ninguna copia, y la última es de hace más de 14 días (o nunca hubo una y lo guardado tiene más de 3)
function pintarRecordatorio(){const el=$('mzrecord'); if(!el)return; const M=mazos(),V=[...MIAS.values()],dia=864e5,ahora=Date.now(),ult=+LS.get('mtg-copia')||0;
  const F=M.map(m=>m.fecha||0).concat(V.map(m=>m.fecha||0)),cambio=F.length?Math.max(...F):0,primero=F.length?Math.min(...F.map(f=>f||ahora)):ahora;
  const ver=F.length>0&&cambio>ult&&(ult?ahora-ult>14*dia:ahora-primero>3*dia); el.hidden=!ver;
  if(ver)el.querySelector('span').textContent=ult?tx('copiaHace',Math.floor((ahora-ult)/dia)):tx('copiaNunca')}
$('mazoimp').onclick=()=>{$('mazoarch').value=''; $('mazoarch').click()}; $('mazoimp2').onclick=()=>$('mazoimp').click();
function mazoDeCopia(x){
  if(!x||typeof x!=='object'||typeof x.texto!=='string'||!x.texto.trim()||x.texto.length>200000)return null;
  const E=parseDeck(x.texto); if(!E.length)return null;
  const num=v=>typeof v==='number'&&isFinite(v)&&v>0?v:null,m={
    id:typeof x.id==='string'&&/^[\w-]{1,40}$/.test(x.id)?x.id:'m'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),
    texto:x.texto,orig:typeof x.orig==='string'&&x.orig.length<=200000?x.orig:x.texto,
    nombre:typeof x.nombre==='string'&&x.nombre.trim()?x.nombre.trim().slice(0,200):nombreDeMazo(E),
    n:num(x.n)||E.filter(e=>e.grupo==='Mazo').reduce((a,e)=>a+e.q,0),fecha:num(x.fecha)||Date.now()};
  if(num(x.fijo))m.fijo=x.fijo; return m;
}
$('mazoarch').onchange=async()=>{
  const f=$('mazoarch').files[0]; if(!f)return; let J=null;
  try{if(f.size<=120e6)J=JSON.parse(await f.text())}catch(e){}
  if(J&&J.tipo==='mis-datos'){abrirPasar(J); return} await restaurarMazos(J)};
// Devuelve lo que se sumó: {nuevos, act, mias, lleno}
async function restaurarMazos(J){
  const L=(Array.isArray(J)?J:J&&J.tipo==='mis-mazos'&&Array.isArray(J.mazos)?J.mazos:[]).map(mazoDeCopia).filter(Boolean);
  const I=J&&J.tipo==='mis-mazos'&&Array.isArray(J.mias)?J.mias.filter(x=>x&&typeof x.k==='string'&&x.k&&x.k.length<=200&&Array.isArray(x.caras)&&x.caras.length>=1&&x.caras.length<=2&&x.caras.every((c,i)=>(c===null&&i>0)||(typeof c==='string'&&c.length<=12e6&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/]+=*$/.test(c)))).slice(0,1000):[];
  if(!L.length&&!I.length){avisoMazos([],null,tx('copiaMal')); return {nuevos:0,act:0,mias:0}}
  let nMias=0;
  for(const x of I){const ya=MIAS.get(x.k),fecha=typeof x.fecha==='number'&&isFinite(x.fecha)?x.fecha:Date.now(); if(ya&&(ya.fecha||0)>=fecha)continue;
    try{const caras=[]; for(const c of x.caras)caras.push(c?await (await fetch(c)).blob():null);
      const v={caras,usar:x.usar!==false,origen:x.origen==='foto'?'foto':'archivo',fecha}; await MDB.poner(x.k,v); altaMia(x.k,v); refrescarMia(x.k); nMias++}catch(e){}}
  if(!L.length){pintarMazos(); avisoMazos([],null,tx('copiaRestMias',nMias).trim()); return {nuevos:0,act:0,mias:nMias}}
  const M=mazos(); let nuevos=0,act=0,iguales=0;
  for(const m of L){const ya=M.find(x=>x.id===m.id)||M.find(x=>x.texto===m.texto);
    if(!ya){M.push(m); nuevos++}
    else if(m.fecha>ya.fecha&&m.texto!==ya.texto){Object.assign(ya,m,{id:ya.id}); act++}
    else iguales++}
  const T=JSON.stringify(ordenarMazos(M)); LS.set('mtg-mazos',T);
  if(LS.get('mtg-mazos')!==T){avisoMazos([],null,tx('copiaLleno')); return {nuevos:0,act:0,mias:nMias,lleno:true}}
  pintarMazos(); avisoMazos([],null,tx('copiaRest',nuevos,act,iguales)+(nMias?tx('copiaRestMias',nMias):'')+(M.length>MAXMAZOS?tx('copiaMas',M.length):''));
  return {nuevos,act,mias:nMias};
}
$('mazolista').onclick=e=>{const b=e.target.closest('button'); if(!b)return; const id=b.dataset.id;
  if(b.classList.contains('mazofijar')){const M=mazos(),m=M.find(x=>x.id===id); if(!m)return;
    // Al fijarlo pasa debajo de los ya fijados; al dejar de fijarlo queda primero entre los no fijados
    if(m.fijo)delete m.fijo; else{m.fijo=Date.now(); pedirPersistencia()}
    M.splice(M.indexOf(m),1); const k=M.findIndex(x=>!x.fijo); M.splice(k<0?M.length:k,0,m);
    LS.set('mtg-mazos',JSON.stringify(ordenarMazos(M))); pintarMazos(); const nb=$('mazolista').querySelector('.mazofijar[data-id="'+CSS.escape(id)+'"]'); if(nb){nb.focus(); nb.scrollIntoView({block:'nearest'})} return}
  if(b.classList.contains('mazoquitar')){LS.set('mtg-mazos',JSON.stringify(mazos().filter(x=>x.id!==id))); if(DECKID===id)DECKID=null; pintarMazos(); return}
  const m=mazos().find(x=>x.id===id); if(!m)return; DECKID=m.id; $('deck').value=m.texto; contar(); loadDeck()};
// Menús de la barra (Diseño para todo el mazo, Exportar, ayuda del interruptor): uno abierto a la vez; se cierran al tocar afuera o con Esc
document.addEventListener('click',e=>{for(const d of document.querySelectorAll('#dherr details[open],#dcab details[open]'))if(!d.contains(e.target))d.open=false});
$('dherr').addEventListener('toggle',e=>{if(e.target.open)for(const d of document.querySelectorAll('#dherr details[open]'))if(d!==e.target)d.open=false},true);
for(const z of ['dherr','dcab'])$(z).addEventListener('keydown',e=>{if(e.key==='Escape'){const d=e.target.closest('details[open]'); if(d){d.open=false; d.querySelector('summary').focus()}}});
for(const id of ['dexport','dexptxt','estiloap'])$(id).addEventListener('click',()=>{const d=$(id).closest('details'); if(d)setTimeout(()=>d.open=false,0)});

