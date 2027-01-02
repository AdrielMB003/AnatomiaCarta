// Búsqueda por nombre: en vez de la impresión que devuelve Scryfall (suele ser la última, aunque sea especial), la «normal»,
// con la misma regla que el mazo (impNormal). En español, entre las normales se prefiere una que exista en español,
// para que la imagen, la ficha y el precio sean de la misma impresión. Sin índice, queda la de Scryfall.
async function impresionNormal(c){
  try{
    if(!await cargarIndice()||!IX)return c; const n=fname(c); await asegurarPartes(IX,[n]);
    const v=ixEntry(n); if(!v||!v[6].length)return c;
    let p=null;
    if(LANG==='es'){cargarIndiceEs(); await versionEs(c); const L=esListaDe(n)||[];
      const S=new Set(L.map(x=>x.set+'|'+String(x.collector_number).toLowerCase()));
      const v2=v.slice(); v2[6]=v[6].filter(q=>S.has(q[1]+'|'+String(q[2]).toLowerCase()));
      if(v2[6].length){const q=impNormal(v2),T=IX.T; if(T.border[q[5]]==='black'&&!q[7]&&q[8].every(i=>FXNORMAL.has(T.fx[i])))p=q}}
    p=p||impNormal(v); if(!p)return c;
    const id=ixUuid(p[0]); if(id===c.id)return c;
    return await api('/cards/'+id);
  }catch(e){return c}
}
// «Soldado», «Trasgo»…: las fichas no tienen impresiones en español, así que su nombre sale de traduccion_es.json
async function fichaPorNombre(n){const J=await cargarTrad(),F=J&&J.fichas; if(!F)return ''; const k=norm(n); for(const t in F)if(norm(t)===k&&norm(F[t])!==k)return F[t]; return ''}
const pedirFicha=async en=>((await api('/cards/search?order=released&q='+encodeURIComponent('!"'+en.replace(/"/g,'')+'" layout:token'))).data||[])[0]||null;
const hayNombreEs=n=>{const L=nombresLocales(),k=norm(n); return !!L&&L.some(x=>norm(x.t)===k)};
function avisoFicha(n,en){const S=$('sug'); S.innerHTML='<button type="button" class="alt mini" id="verficha"></button>'; $('verficha').textContent=tx('verFicha',n,en); $('verficha').onclick=async()=>{const id=++run; S.innerHTML=''; try{const c=await pedirFicha(en); if(id===run&&c)await show(c,false,'',id)}catch(e){msg(tx('tqRed'))}}}
async function search(n,local){
  n=n.trim(); if(!n){msg(tx('buscaVacio'));return}
  const id=++run; if(!local){quitarFoto(); FOTOAV=null} estado(null); msg(tx('buscando',n)); verRes(false); $('note').textContent='';
  // Desde «Impresiones y precios» (o justo después de un aviso que salió de ahí) la carta nueva se abre en esa pantalla
  const enImp=IMPV.on||IMPV.retomar; IMPV.retomar=false; if(IMPV.on)cambiandoImp(true);
  const FT=!local&&LANG==='es'?await fichaPorNombre(n):''; if(FT)await cargarNombres().catch(()=>{}); if(id!==run)return;
  try{let c=FT&&!hayNombreEs(n)?await pedirFicha(FT).catch(()=>null):null; if(!c)c=await find(n); if(!c)throw 0; if(!local&&esToken(c)&&c.name.includes(' // ')&&norm(c.name)!==norm(n)){const f=await pedirFicha(n).catch(()=>null); if(f)c=f}   /* «Treasure» devolvía «Dinosaur // Treasure» */ if(!local&&id===run)c=await impresionNormal(c); if(id===run){IMPV.sigue=enImp&&IMPV.on; try{await show(c,local,'',id)}finally{IMPV.sigue=false} if(id===run&&FT&&!esToken(c))avisoFicha(n,FT); if(id===run&&enImp){cerrarIvBusca(); abrirImpv()} if(id===run)cambiandoImp(false); if(id===run&&!local){agregarReciente(c.name,actual.vistaNombre||c.name,(c.colors||(c.card_faces&&c.card_faces[0].colors)||c.color_identity||[]).join('')); marcarUrl(c.name)}}}
  catch(e){if(id!==run)return; msg(''); cambiandoImp(false); if(enImp){salirImpv(); IMPV.retomar=true; $('q').focus({preventScroll:true})}
    if(e&&e.red||RED.caida)estado('red',{q:n});
    else{let L=[]; if(e&&e.ambiguo)try{L=(await api('/cards/search?unique=cards&order=edhrec&q='+encodeURIComponent('name:"'+n+'"'))).data.map(c=>({t:c.name,n:c.name}))}catch(er){}
      if(L.length<2)try{L=await sugerencias(n)}catch(er){} L=L.filter((x,i,A)=>A.findIndex(y=>y.n===x.n||y.t===x.t)===i); if(id!==run)return;
      if(e&&e.ambiguo&&L.length>1)estado('ambiguo',{q:n,L:L.slice(0,8)}); else if(L.length>1)estado('ambiguo',{q:n,L:L.slice(0,8)}); else estado('nada',{q:n})}}
}
/* ---- Estados de la búsqueda y de la foto (lienzo «Estados de la búsqueda») ---- */
const ICO={info:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 11v6M12 7.5v.5"/></svg>',
  alerta:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 7v6M12 16.5v.5"/></svg>',
  duda:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.5v.4M12 17v.3"/></svg>',
  flecha:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
  foto:'<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2.5"/><circle cx="12" cy="13.5" r="3.6"/><path d="M8.5 7l1.6-2.5h3.8L15.5 7"/></svg>',
  reint:'<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>',
  lapiz:'<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z"/></svg>',
  ok:'<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 12.5l4 4L18 8.5"/></svg>',
  alerta24:'<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 7v6M12 16.5v.5"/></svg>',
  logo:'<svg class="aroCarga" viewBox="0 0 64 64" width="30" height="30" aria-hidden="true"><rect x="9" y="3" width="36" height="50" rx="5" fill="#12302a" stroke="var(--logo-borde)" stroke-width="1.5"/><rect x="13.5" y="7.5" width="27" height="41" rx="2.5" fill="none" stroke="#d4a64a" stroke-width="2"/><line x1="50" y1="50" x2="59" y2="59" stroke="#d4a64a" stroke-width="6" stroke-linecap="round"/><circle cx="40" cy="40" r="12.5" fill="#fbf7ee"/><g class="aroGiro"><g transform="rotate(-99 40 40)" fill="none" stroke-width="4.2"><circle cx="40" cy="40" r="12.5" stroke="#d9c98a" stroke-dasharray="13.7 64.84"/><circle cx="40" cy="40" r="12.5" stroke="#2f6fb2" stroke-dasharray="13.7 64.84" stroke-dashoffset="-15.71"/><circle cx="40" cy="40" r="12.5" stroke="#3a2e2a" stroke-dasharray="13.7 64.84" stroke-dashoffset="-31.42"/><circle cx="40" cy="40" r="12.5" stroke="#c4442e" stroke-dasharray="13.7 64.84" stroke-dashoffset="-47.12"/><circle cx="40" cy="40" r="12.5" stroke="#2f7d4a" stroke-dasharray="13.7 64.84" stroke-dashoffset="-62.83"/></g></g><path d="M34 35a8 8 0 0 1 6-3" fill="none" stroke="#c9d3cf" stroke-width="2" stroke-linecap="round"/></svg>'};
let FOTOAV=null,ESTADO=null;
const resaltar=(t,q)=>{const k=norm(q),j=norm(t).indexOf(k); return j>=0&&k?esc(t.slice(0,j))+'<strong>'+esc(t.slice(j,j+k.length))+'</strong>'+esc(t.slice(j+k.length)):esc(t)};
const fotoMini=(url,g,borrosa)=>'<span class="efoto'+(g?' g':'')+(borrosa?' borrosa':'')+'" aria-hidden="true">'+(url?'<img src="'+esc(url)+'" alt="">':'')+'</span>';
const eBtn=(id,t,ico,osc)=>'<button type="button" class="ebtn'+(osc?' osc':'')+'" id="'+id+'">'+(ico||'')+'<span>'+esc(t)+'</span></button>';
function aviso(tono,ico,tit,txt,extra,foto){return '<div class="eav '+tono+'">'+(foto||'<span class="eico">'+ico+'</span>')+'<div class="ecuerpo"><b class="etit">'+tit+'</b><span class="etxt">'+txt+'</span>'+(extra||'')+'</div></div>'}
// tipo: null (ninguno), nada, ambiguo, red, formato, leyendo, noleer, duda
function estado(tipo,d){
  const E=$('estado'); ESTADO=tipo?{tipo,d}:null; $('p1').classList.toggle('conestado',!!tipo);
  if(!tipo){E.hidden=true; E.innerHTML=''; E.className='estado'; return}
  let h='';
  if(tipo==='nada')h=aviso('azul',ICO.info,esc(tx('eNada',d.q)),esc(tx('eNadaD')),'<div class="eacc">'+eBtn('edesc',tx('eDesc'),ICO.lapiz,true)+eBtn('efoto',tx('eConFoto'),ICO.foto)+'</div>');
  else if(tipo==='ambiguo')h=aviso('oro',ICO.duda,esc(tx('eAmb',d.q)),esc(tx('eAmbD')),'<div class="eops">'+d.L.map(x=>'<button type="button" class="eop" data-n="'+esc(x.n)+'" data-t="'+esc(x.t)+'"><span>'+resaltar(x.t,d.q)+'</span>'+ICO.flecha+'</button>').join('')+'</div>');
  else if(tipo==='red')h=aviso('rojo',ICO.alerta,esc(tx('eRed')),esc(tx('eRedD')),'<div class="eacc">'+eBtn('ereint',tx('eReint'),ICO.reint,true)+'</div>');
  else if(tipo==='formato')h='<label class="eformato" for="file"><span class="eico g">'+ICO.alerta24+'</span><span class="ecol" role="alert"><b>'+esc(tx('eFormato',d.nombre||''))+'</b><span>'+esc(tx('eFormatoD'))+'</span></span></label>';
  else if(tipo==='leyendo'){const P=[tx('ePaso1'),tx('ePaso2'),tx('ePaso3')],k=d.paso||2;
    h='<div class="eleer">'+fotoMini(d.url,true)+'<div class="ecol"><ol aria-live="polite">'+P.map((t,i)=>{const n=i+1,st=n<k?'hecho':n===k?'ahora':'luego';
      return '<li class="'+st+'"><span class="epaso">'+(st==='hecho'?'<span class="eok">'+ICO.ok+'</span>':st==='ahora'?ICO.logo:'<span class="eluego"></span>')+'</span>'+esc(t)+'</li>'}).join('')+'</ol><div>'+eBtn('ecancel',tx('cancelar'))+'</div></div></div>'}
  else if(tipo==='noleer')h=aviso('rojo','',esc(tx('eNoLeer')),esc(tx('eNoLeerD'))+'<ul>'+tx('eNoLeerL').map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>','<div class="eacc">'+eBtn('eotra',tx('eOtraFoto'),ICO.foto,true)+eBtn('eescribir',tx('eEscribir'),ICO.lapiz)+'</div>',fotoMini(d.url,false,true));
  else if(tipo==='duda')h=aviso('oro','',esc(tx('eDuda')),esc(tx('eDudaD')),'<div class="eops">'+d.L.map(n=>'<button type="button" class="eop" data-n="'+esc(n)+'"><span>'+esc(n)+'</span>'+ICO.flecha+'</button>').join('')+'</div><div class="eacc">'+eBtn('eotra',tx('eOtraFoto'),ICO.foto)+'</div>',fotoMini(d.url));
  E.className='estado e-'+tipo; E.innerHTML=h; E.hidden=false; E.setAttribute('role',tipo==='leyendo'?'group':'status');
  E.querySelectorAll('.eop').forEach(b=>b.onclick=()=>{$('q').value=b.dataset.t||b.dataset.n; $('qx').hidden=false; if(tipo==='duda'){const u=d.url; estado(null); search(b.dataset.n,u)} else search(b.dataset.n)});
  if($('edesc'))$('edesc').onclick=()=>abrirDesc(d.q);
  if($('efoto'))$('efoto').onclick=()=>$('file').click();
  if($('ereint'))$('ereint').onclick=()=>search($('q').value||d.q);
  if($('ecancel'))$('ecancel').onclick=()=>{run++; FOTOAV=null; quitarFoto(); irInicio(); $('iq').focus()};
  if($('eotra'))$('eotra').onclick=()=>$('file').click();
  if($('eescribir'))$('eescribir').onclick=()=>{irInicio(); $('iq').focus()};
}
// Aviso sobre la ficha después de leer una foto: qué leyó, qué impresión eligió y cómo cambiarla
function pintarAvisoFoto(){
  const A=$('fotoaviso'),F=FOTOAV; if(!F||!actual){A.hidden=true; A.innerHTML=''; return}
  const c=actual.vista||actual.c,imp='<b>'+esc(c.set_name+', #'+c.collector_number)+'</b>',lin='<b>'+esc(c.set.toUpperCase()+' · '+c.collector_number)+'</b>',nom=esc(nombreVisto(c)||c.name);
  let h;
  if(F.tipo==='solonum')h=aviso('oro','',esc(tx('eSoloNum')),tx('eSoloNumD',lin,nom,esc(c.set_name)),'<div class="eacc">'+eBtn('eesta',tx('eEsEsta'),'',true)+eBtn('eotra2',tx('eOtraFoto'),ICO.foto)+'</div>',fotoMini(F.url));
  else h=aviso('verde','',esc(tx('eEncontre',nom)),F.tipo==='num'?tx('eLeidoNum',F.p,lin):F.visual?tx('eLeidoVis',F.p,imp):tx('eLeidoDef',F.p,imp),'<div class="eacc">'+eBtn('everficha',tx('eVerFicha'),'',true)+eBtn('eotraimp',tx('eOtraImp'))+'</div>',fotoMini(F.url));
  A.innerHTML=h; A.hidden=false; $('q').value=nombreVisto(c)||c.name; $('qx').hidden=false;
  const cerrar=()=>{FOTOAV=null; A.hidden=true; A.innerHTML=''};
  if($('everficha'))$('everficha').onclick=()=>{cerrar(); $('nm').setAttribute('tabindex','-1'); $('nm').focus()};
  if($('eesta'))$('eesta').onclick=()=>{cerrar(); $('nm').setAttribute('tabindex','-1'); $('nm').focus()};
  if($('eotraimp'))$('eotraimp').onclick=()=>{cerrar(); abrirImpv()};
  if($('eotra2'))$('eotra2').onclick=()=>$('file').click();
}
$('qx').onclick=()=>{$('q').value=''; $('qx').hidden=true; cerrarAc(); if(ESTADO&&/nada|ambiguo|red/.test(ESTADO.tipo))estado(null); $('q').focus()};
async function loadDFC(){
  const q='(layout:transform OR layout:modal_dfc OR layout:reversible_card)', R=[];
  let u='/cards/search?unique=cards&order=name&q='+encodeURIComponent(q);
  try{
    while(u){
      msg(tx('dfcCargando',R.length));
      const r=await api(u,false); R.push(...r.data);
      u=r.has_more?r.next_page.replace('https://api.scryfall.com',''):null;
    }
    const k=['nombre_carta','scryfall_id','oracle_id','cara_frontal','cara_trasera','disposicion','tipo','rareza','set','fecha_lanzamiento'];
    const lines=R.map(c=>{const f=c.card_faces||[{},{}];return csvRow([c.name,c.id,oid(c),f[0].name,f[1]&&f[1].name,c.layout,c.type_line,c.rarity,c.set_name,c.released_at])});
    dl('cartas_doble_cara.csv',csvRow(k)+'\n'+lines.join('\n'),'text/csv');
    msg(tx('dfcOk',R.length));
  }catch(e){msg(tx('dfcError'))}
}


