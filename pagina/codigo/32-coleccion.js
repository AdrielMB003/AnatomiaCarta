/* ---- Mi colección ----
   Las cartas que tiene la persona, guardadas en este navegador (mtg-coleccion) en listas compactas: entran unas 20.000 distintas.
   Precios e imágenes se vuelven a pedir de a 75 cartas cuando tienen más de un día. */
const IMGS='https://cards.scryfall.io/small/';
const colLeer=J0=>{let J=J0||null; if(!J)try{J=JSON.parse(LS.get('mtg-coleccion')||'null')}catch(e){}
  const L=(J&&Array.isArray(J.L)?J.L:[]).filter(a=>Array.isArray(a)&&typeof a[0]==='string'&&a[0]&&typeof a[2]==='string').map(a=>({n:a[0],v:a[1]||a[0],set:a[2],num:String(a[3]),sn:String(a[4]||''),y:String(a[5]||''),q:Math.min(9999,Math.max(1,a[6]|0)),foil:!!a[7],usd:a[8]||null,usdf:a[9]||null,img:a[10]?(/^https:/.test(a[10])?a[10]:IMGS+a[10]):'',a:+a[11]||0}));
  return {L,t:J&&+J.t||0}};
const COL={...colLeer(),antes:null,f:'',orden:'nuevas',rep:false,tope:60,act:false,es:null,mazo:0};
function colGuardar(){
  const J=JSON.stringify({t:COL.t,L:COL.L.map(x=>[x.n,x.v===x.n?0:x.v,x.set,x.num,x.sn,x.y,x.q,x.foil?1:0,x.usd||0,x.usdf||0,x.img.startsWith(IMGS)?x.img.slice(IMGS.length):x.img,x.a])});
  try{localStorage.setItem('mtg-coleccion',J); return true}catch(e){aviso2(tx('colLlena')); return false}}
addEventListener('storage',e=>{if(e.key==='mtg-coleccion'){Object.assign(COL,colLeer(),{antes:null}); colCambio()}});   // otra pestaña la cambió
const colK=n=>norm(String(n).split(' // ')[0]),colPrecio=x=>tqRef(x),colTotal=()=>COL.L.reduce((a,x)=>a+x.q*colPrecio(x),0),colN=()=>COL.L.reduce((a,x)=>a+x.q,0);
function colTiene(n){const k=colK(n); return COL.L.reduce((a,x)=>a+(colK(x.n)===k?x.q:0),0)}
function colCambio(){colPintar(); busPintar(); colFicha(); colMazo(); colInicio()}
const colFoto=()=>COL.L.map(x=>({...x}));   // copia para «Deshacer»
function colPoner(p,o={}){   // suma una impresión concreta
  const x={n:p.name,v:o.v||p.name,q:o.q||1,foil:!!o.foil,a:Date.now()}; tqPoner(x,p); if(x.usd&&x.usdf)x.foil=!!o.foil;
  const ya=COL.L.find(y=>y.set===x.set&&y.num===x.num&&y.foil===x.foil); if(ya){ya.q=Math.min(9999,ya.q+x.q); ya.a=x.a; return ya}
  COL.L.push(x); if(!COL.t)COL.t=Date.now(); return x}
const colPersistir=()=>{try{if(navigator.storage&&navigator.storage.persist&&!COL.pers){COL.pers=1; navigator.storage.persist().catch(()=>{})}}catch(e){}};
async function colSumar(c,nombre,exacta){const x=colPoner(await tqElegir(c,exacta),{v:nombre}); COL.antes=null; colGuardar(); colPersistir(); medirUso('coleccion'); colCambio(); return x}
const colDe=()=>{const v=actual&&(actual.vista||actual.c); return v?COL.L.filter(x=>x.set===v.set&&x.num===String(v.collector_number)):[]};
function colMenos(){const x=colDe()[0]; if(!x)return; if(x.q>1)x.q--; else COL.L.splice(COL.L.indexOf(x),1); colGuardar(); colCambio()}
function colFicha(){if(!actual)return; const a=colDe().reduce((s,x)=>s+x.q,0),b=colTiene(actual.c.name); document.querySelectorAll('.colfila').forEach(F=>{F.querySelector('.colt span').textContent=b?tx('colSiT',a,b):tx('colNoT'); F.querySelector('.colme').hidden=!a}); busFicha()}
function colInicio(){const n=colN(); $('inicol').classList.toggle('sin',!n); $('inicolt').textContent=n?tx('colIniN',n,plata(colTotal())):tx('colIni0')}
function colVer(){   // lo que se muestra: búsqueda, repetidas y orden
  const q=norm(COL.f); let V=COL.L.map((x,i)=>[x,i]); if(q)V=V.filter(([x])=>norm(x.v+' '+x.n+' '+x.sn+' '+x.set).includes(q));
  if(COL.rep){const c=new Map(); COL.L.forEach(x=>c.set(colK(x.n),(c.get(colK(x.n))||0)+x.q)); V=V.filter(([x])=>c.get(colK(x.n))>1)}
  const o={nuevas:(a,b)=>b[0].a-a[0].a||b[1]-a[1],valor:(a,b)=>colPrecio(b[0])*b[0].q-colPrecio(a[0])*a[0].q,nombre:(a,b)=>a[0].v.localeCompare(b[0].v,LANG),edicion:(a,b)=>b[0].y.localeCompare(a[0].y)||a[0].sn.localeCompare(b[0].sn)||a[0].num.localeCompare(b[0].num,'en',{numeric:true})}[COL.orden];
  return V.sort(o)}
const colEd=x=>x.sn+(!x.y||x.sn.endsWith(x.y)?'':' '+x.y)+' · #'+x.num;
function colFila(x,i,rev){const p=colPrecio(x),P=TQ.imp.get(x.n);
  return '<li data-i0="'+i+'">'+(rev&&rev.duda?'<span class="serpar">':'')+(x.img?'<img src="'+esc(x.img)+'" alt="" width="52" height="72" loading="lazy">':'<span class="tqsi"></span>')+(rev&&rev.duda?'<img src="'+esc(rev.foto)+'" alt="'+esc(tx('serTuFoto'))+'" width="52" height="72"></span>':'')+'<div class="tqm"><b>'+esc(x.v)+'</b>'+
    (x.abre&&P?'<select class="tqed" aria-label="'+esc(tx('tqEd',x.v))+'">'+P.map(c=>{const k=c.set+'|'+c.collector_number; return '<option value="'+esc(k)+'"'+(k===x.set+'|'+x.num?' selected':'')+'>'+esc(c.set_name+' '+(c.released_at||'').slice(0,4)+' · #'+c.collector_number+(refUsd(c.prices)?' · '+plata(refUsd(c.prices)):''))+'</option>'}).join('')+'</select>'
      :'<button type="button" class="tqed coled" aria-label="'+esc(tx('tqEd',x.v)+': '+colEd(x))+'"><span>'+esc(colEd(x))+'</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>')+
    '<div class="tqf"><span class="tqq"><button type="button" class="tqmenos" aria-label="'+esc(tx('tqMenos',x.v))+'"'+(x.q<2?' disabled':'')+'>−</button><b>'+x.q+'</b><button type="button" class="tqmas" aria-label="'+esc(tx('tqMas',x.v))+'">+</button></span>'+
    (x.usd&&x.usdf?'<label class="tqfo"><input type="checkbox"'+(x.foil?' checked':'')+'>'+esc(tx('tqFoil'))+'</label>':x.usdf?'<span class="tqfo">'+esc(tx('tqFoil'))+'</span>':'')+
    '<span class="colpr"><b>'+esc(p?plata(p*x.q):tx('sinPrecioT'))+'</b>'+(p&&x.q>1?'<small>'+esc(tx('colCada',plata(p)))+'</small>':'')+'</span></div>'+(rev?(rev.duda?'<small class="falta">'+esc(tx('serEdD'))+'</small>':''):'<button type="button" class="lnk coldoy">'+esc(tx('colDoy'))+'</button>')+'</div><button type="button" class="tqqu" aria-label="'+esc(tx('tqQuitar',x.v))+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></li>'}
function colPintar(){
  if(!$('coldlg').open)return; const n=colN(),hay=n>0,T=colTotal(),V=colVer(),U=$('cols');
  $('colres').textContent=COL.act?tx('colAct',...COL.act):tx('colRes',n,COL.L.length); $('coltot').innerHTML=hay?esc(plata(T))+(tasa()&&T?'<small>USD '+numP(T)+'</small>':''):'';
  $('colfil').hidden=!hay; $('colo').innerHTML=Object.entries(tx('colOrd')).map(([k,t])=>'<option value="'+k+'"'+(k===COL.orden?' selected':'')+'>'+esc(t)+'</option>').join(''); $('colrep').setAttribute('aria-pressed',String(COL.rep));
  U.innerHTML=V.length?V.slice(0,COL.tope).map(([x,i])=>colFila(x,i)).join(''):'<li class="tqnada">'+esc(tx(hay?'colNada':'colVacia'))+'</li>'; U.classList.toggle('vacia',!V.length);
  const ini=!hay&&!COL.antes; $('colini').hidden=!ini; $('coldlg').classList.toggle('sincartas',ini); copiaAviso();
  histPintar(); const r=V.length-COL.tope; $('colmasb').hidden=r<=0; if(r>0)$('colmasb').textContent=tx('colMas',Math.min(60,r));
  $('colvac').textContent=tx(COL.antes?'tqDes':'colVac'); $('colvac').disabled=!hay&&!COL.antes; $('colexp').disabled=!hay}
const colAviso=t=>{$('colm').textContent=t};
async function colActualizar(){
  if(COL.act)return; const viejo=Date.now()-COL.t>864e5,F=[...new Map(COL.L.filter(x=>viejo||!x.img).map(x=>[x.set+'|'+x.num,x])).values()]; if(!F.length)return; let bien=true;
  COL.act=[0,F.length]; colPintar();
  for(let i=0;i<F.length;i+=75){const B=F.slice(i,i+75);
    try{const j=await api('/cards/collection',true,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({identifiers:B.map(x=>({set:x.set,collector_number:x.num}))})});
      const M=new Map((j.data||[]).map(c=>[c.set+'|'+c.collector_number,c])); for(const x of COL.L){const c=M.get(x.set+'|'+x.num),fo=x.foil; if(c){tqPoner(x,c); if(x.usd&&x.usdf)x.foil=fo}}}catch(e){bien=false}
    COL.act=[Math.min(i+75,F.length),F.length]; if($('coldlg').open)$('colres').textContent=tx('colAct',...COL.act)}
  COL.act=false; if(bien&&viejo)COL.t=Date.now(); colGuardar(); histFoto(); const a=document.activeElement; if(!(a&&a.closest&&a.closest('#cols')))colPintar(); colInicio(); colMazo()}
function abrirCol(){medirUso('coleccion'); COL.tope=60; colAviso(''); if(!$('coldlg').open)$('coldlg').showModal(); pintarMonb(); colPintar(); cargarNombres().catch(()=>{}); colActualizar()}
$('inicol').onclick=abrirCol; $('colx').onclick=()=>$('coldlg').close(); if(location.hash==='#coleccion')setTimeout(abrirCol,0); addEventListener('hashchange',()=>{if(location.hash==='#coleccion')abrirCol()});
for(const id of ['colimp','faltdlg','pasardlg'])$(id).addEventListener('click',e=>{if(e.target===$(id))$(id).close()});
$('colfoto').onclick=()=>{TQ.espera='c'; $('coldlg').close(); tqBarras(); tab(0); escanear()};
$('colf').addEventListener('input',()=>{COL.f=$('colf').value.trim(); COL.tope=60; colPintar()}); $('colo').onchange=()=>{COL.orden=$('colo').value; COL.tope=60; colPintar(); $('colo').focus()};
$('colrep').onclick=()=>{COL.rep=!COL.rep; COL.tope=60; colPintar()}; $('colmasb').onclick=()=>{const k=COL.tope; COL.tope+=60; colPintar(); const li=$('cols').children[k],b=li&&li.querySelector('button'); if(b)b.focus({preventScroll:true})};
$('colvac').onclick=()=>{if(COL.antes){COL.L=COL.antes; COL.antes=null} else{COL.antes=COL.L; COL.L=[]} colAviso(''); colGuardar(); colCambio()};
// Edición, cantidad, foil y quitar: iguales en la colección y en la revisión de lo escaneado. G: {L(): lista, cambio(): guardar y repintar, quitar(x), aviso(t)}
function colTarjetas(U,G){const de=e=>{const li=e.target.closest('li[data-i0]'); return li?G.L()[+li.dataset.i0]:null},fin=(x,q)=>{G.cambio(); const li=U.querySelector('li[data-i0="'+G.L().indexOf(x)+'"]'),b=li&&li.querySelector(q); if(b)(b.disabled?li.querySelector('.tqmas'):b).focus({preventScroll:true})};
  U.addEventListener('click',async e=>{const b=e.target.closest('button'),x=b&&de(e); if(!x)return;
    if(b.matches('.tqmenos')){x.q=Math.max(1,x.q-1); fin(x,'.tqmenos')} else if(b.matches('.tqmas')){x.q=Math.min(9999,x.q+1); fin(x,'.tqmas')}
    else if(b.matches('.tqqu'))G.quitar(x)
    else if(b.matches('.coled')){b.disabled=true; try{await tqImpresiones(x.n); G.L().forEach(y=>delete y.abre); x.abre=1; fin(x,'.tqed'); const s=U.querySelector('select.tqed'); try{s.showPicker()}catch(e){}}catch(err){b.disabled=false; G.aviso(tx('tqRed'))}}
    else if(b.matches('.coldoy')){const L=TQ.d,ya=L.find(y=>y.n===x.n&&y.set===x.set&&y.num===x.num&&y.foil===x.foil); if(ya)ya.q=Math.min(99,x.q,ya.q+1); else L.unshift({n:x.n,v:x.v,q:1,foil:x.foil,man:null,set:x.set,num:x.num,sn:x.sn,y:x.y,usd:x.usd,usdf:x.usdf,img:x.img}); if(!TQ.t)TQ.t=Date.now(); TQ.antes=null; tqGuardar(); b.textContent=tx('colEnT')+(ya&&ya.q>1?' (×'+ya.q+')':'')}});
  U.addEventListener('change',e=>{const x=de(e); if(!x)return;
    if(e.target.matches('.tqed')){const p=(TQ.imp.get(x.n)||[]).find(p=>p.set+'|'+p.collector_number===e.target.value); delete x.abre; x.seg=1; if(p){const fo=x.foil; tqPoner(x,p); if(x.usd&&x.usdf)x.foil=fo}}
    else if(e.target.matches('.tqfo input'))x.foil=e.target.checked; else return;
    const ya=G.L().find(y=>y!==x&&y.set===x.set&&y.num===x.num&&y.foil===x.foil); if(ya){ya.q=Math.min(9999,ya.q+x.q); G.quitarSolo(x); fin(ya,'.coled')} else fin(x,e.target.matches('.tqed')?'.coled':'.tqfo input')})}
colTarjetas($('cols'),{L:()=>COL.L,quitarSolo(x){COL.L.splice(COL.L.indexOf(x),1)},cambio(){colGuardar(); colCambio()},aviso:colAviso,quitar(x){COL.antes=colFoto(); COL.L.splice(COL.L.indexOf(x),1); colGuardar(); colCambio(); colAviso(tx('colQuitada',x.v)); $('colvac').focus({preventScroll:true})}});
// Suma una carta escrita: mismas sugerencias que el intercambio
tqBuscador($('colq'),$('coll'),$('colm'),'colo',async(c,v)=>{const x=await colSumar(c,v); return tx('colSumada',x.v,x.q)});
/* Importar: lista de mazo o CSV (Moxfield, Archidekt, ManaBox y similares) */
function colCsv(t){
  const F=[]; let f=[''],c=false; const l1=t.split(/\r?\n/)[0],d=['\t',';',','].sort((a,b)=>l1.split(b).length-l1.split(a).length)[0];
  for(let i=0;i<t.length;i++){const k=t[i]; if(c){if(k==='"'){if(t[i+1]==='"'){f[f.length-1]+='"'; i++} else c=false} else f[f.length-1]+=k} else if(k==='"')c=true; else if(k===d)f.push(''); else if(k==='\n'){F.push(f); f=['']} else if(k!=='\r')f[f.length-1]+=k}
  F.push(f); const H=F.shift().map(x=>norm(x)),col=(...N)=>{for(const n of N){const i=H.indexOf(n); if(i>=0)return i} return -1};
  const n=col('name','card name','nombre','card'),q=col('count','quantity','qty','cantidad','amount'),s=col('set code','edition code','edition','set','edicion'),m=col('collector number','card number','number','numero'),o=col('foil','finish','printing'),id=col('scryfall id');
  if(n<0)return null; return F.filter(r=>r[n]&&r[n].trim()).map(r=>{const st=s>=0?(r[s]||'').trim().toLowerCase():'',fo=o>=0?norm(r[o]||''):''; return {name:r[n].trim(),q:Math.max(1,parseInt(r[q],10)||1),set:/^[a-z0-9]{2,6}$/.test(st)?st:'',num:m>=0?(r[m]||'').trim():'',foil:/^(foil|etched|true|yes|si|1)$/.test(fo),id:id>=0&&/^[0-9a-f-]{36}$/i.test((r[id]||'').trim())?r[id].trim():''}})}
async function colImportar(t){
  let E=null; if(/[,;\t]/.test(t.split(/\r?\n/)[0]))E=colCsv(t); if(!E)E=parseDeck(t).map(e=>({name:e.name,q:e.q,set:e.set,num:e.num,foil:/\*F\*/i.test(t.split(/\r?\n/)[e.linea]||''),id:''}));
  if(!E.length)return null; const falta=[],antes=colFoto(); let n=0; const L=nombresLocales&&nombresLocales(),es=new Map(); if(L){const en=new Set(L.filter(x=>!x.es).map(x=>norm(x.t))); L.forEach(x=>{const k=norm(x.t); if(x.es&&!en.has(k)&&!es.has(k))es.set(k,x.n)})}   // un nombre que existe en inglés es esa carta, no la cara en español de otra
  const ident=e=>e.id?{id:e.id}:e.set&&e.num?{set:e.set,collector_number:e.num}:e.set?{name:e.name.split(' // ')[0],set:e.set}:{name:(es.get(norm(e.name))||e.name).split(' // ')[0]};
  const pedirT=async(E,f,base)=>{const mal=[]; for(let i=0;i<E.length;i+=75){const B=E.slice(i,i+75); $('colim').textContent=tx('colLeyendo',Math.min(base+i,base+E.length),base+E.length);
      const j=await conReintentos(()=>api('/cards/collection',true,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({identifiers:B.map(f)})})),D=j.data||[];
      for(const e of B){const k=f(e),c=D.find(c=>k.id?c.id===k.id:k.collector_number?c.set===k.set&&String(c.collector_number)===k.collector_number:colK(c.name)===colK(k.name)&&(!k.set||c.set===k.set)); if(c&&(k.id||!k.collector_number||colK(c.name)===colK(es.get(norm(e.name))||e.name)||!e.name)){colPoner(c,{q:Math.min(9999,e.q),foil:e.foil,v:colEs(c.name)}); n+=e.q} else mal.push(e)}} return mal};
  const mal=await pedirT(E,ident,0),otra=mal.filter(e=>e.id||e.set); let sin=mal.filter(e=>!e.id&&!e.set); if(otra.length)sin=sin.concat(await pedirT(otra,e=>({name:(es.get(norm(e.name))||e.name).split(' // ')[0]}),0));
  falta.push(...sin.map(e=>e.name)); if(n){COL.antes=antes; if(!colGuardar()){COL.L=antes; COL.antes=null; return {n:0,falta:[]}} colPersistir(); colCambio()} return {n,falta}}
function colEs(n){if(LANG!=='es')return n; if(!COL.es){const L=nombresLocales(); if(!L)return n; COL.es=new Map(); L.forEach(x=>{if(x.es&&!COL.es.has(colK(x.n)))COL.es.set(colK(x.n),x.t)})} return COL.es.get(colK(n))||n}
$('colimpb').onclick=()=>{$('colim').textContent=''; $('colimp').showModal(); cargarNombres().catch(()=>{}); $('colit').focus()}; $('colix').onclick=()=>$('colimp').close(); $('colia').onclick=()=>$('colif').click();
$('colif').onchange=async()=>{const f=$('colif').files[0]; $('colif').value=''; if(!f)return; if(f.size>5e6){$('colim').textContent=tx('colNoLista'); return} $('colit').value=(await f.text()).replace(/^\ufeff/,''); $('colig').focus()};
$('colig').onclick=async()=>{const t=$('colit').value.trim(); if(!t||$('colig').disabled)return; $('colig').disabled=true; await cargarNombres().catch(()=>{});
  try{const r=await colImportar(t); $('colim').textContent=r?tx('colListo',r.n,r.falta):tx('colNoLista'); if(r&&r.n){$('colit').value=r.falta.join('\n'); COL.orden='nuevas'; colPintar(); if(!r.falta.length){$('colimp').close(); colAviso(tx('colListo',r.n,[]))}}}catch(e){$('colim').textContent=tx('tqRed')} $('colig').disabled=false};
$('cigo').onclick=()=>{if(camSoportada())$('colfoto').click(); else{SER.dest='c'; abrirSer(); $('serfot').click()}}; $('ciimp').onclick=()=>$('colimpb').click(); $('cimz').onclick=()=>{tab(1); scrollTo({top:0})};
// Copia de la colección: se avisa cuando hay 20 cartas o más que no están en la última copia, o cuando cambió y pasó un mes. «Más tarde» calla una semana
const COPIA=(()=>{try{return JSON.parse(LS.get('mtg-copia-col')||'null')||{}}catch(e){return {}}})(),copiaK=()=>COL.L.map(x=>x.set+'-'+x.num+(x.foil?'f':'')+'='+x.q).join('|');
function copiaFaltan(){const V=new Map((COPIA.k?COPIA.k.split('|'):[]).map(k=>{const i=k.lastIndexOf('='); return [k.slice(0,i),+k.slice(i+1)]})); return COL.L.reduce((a,x)=>a+Math.max(0,x.q-(V.get(x.set+'-'+x.num+(x.foil?'f':''))||0)),0)}
function copiaAviso(){const n=colN()?copiaFaltan():0,ver=n>0&&(n>=20||(COPIA.t&&Date.now()-COPIA.t>2592e6))&&!(COPIA.calla>Date.now()); $('colav').hidden=!ver; $('coldlg').classList.toggle('conaviso',ver); if(ver)$('colavt').textContent=tx('avCopT',n)}
function copiaGuardar(){LS.set('mtg-copia-col',JSON.stringify(COPIA)); copiaAviso()}
$('colavsi').onclick=()=>$('colexp').click(); $('colavno').onclick=()=>{COPIA.calla=Date.now()+6048e5; copiaGuardar(); $('colq').focus({preventScroll:true})};
$('colexp').onclick=()=>{const c=t=>/[",\n]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t;
  dl('mi-coleccion.csv','\ufeff'+['Count,Name,Edition,Condition,Language,Foil,Collector Number'].concat(COL.L.map(x=>[x.q,c(x.n),x.set,'Near Mint','English',x.foil?'foil':'',c(x.num)].join(','))).join('\r\n'),'text/csv;charset=utf-8'); COPIA.t=Date.now(); COPIA.k=copiaK(); delete COPIA.calla; copiaGuardar(); colAviso(tx('avCopOk'))};
