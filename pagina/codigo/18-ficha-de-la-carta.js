/* ---- Ficha nueva (etapa 1): cabecera de la carta, ficha técnica, vista previa de impresiones ---- */
const TOAST={t:0};
function aviso2(t){const e=$('toast'); e.textContent=t; e.classList.add('ve'); clearTimeout(TOAST.t); TOAST.t=setTimeout(()=>e.classList.remove('ve'),4000)}
const COLHEX={W:'#e8dcb0',U:'#2f6fb2',B:'#3a2e2a',R:'#c4442e',G:'#2f7d4a'};
function chipsCarta(c,vista){
  const f=facesDe(vista)[0]||vista,ch=[],tipo=(tipoImpreso(vista)||c.type_line||'').split(/\s+[—–-]\s+/)[0].split(' // ')[0];
  if(tipo)ch.push(esc(LANG==='es'&&/^Token /.test(tipo)?tipoEsCorto(tipo):tipo));
  const mc=(c.mana_cost||(c.card_faces&&c.card_faces[0].mana_cost)||vista.mana_cost||(vista.card_faces&&vista.card_faces[0].mana_cost)||(actual&&actual.vEs&&actual.vEs.c&&actual.vEs.c.mana_cost)||((PR.find(p=>(p._base||p).mana_cost)||{})._base||PR.find(p=>p.mana_cost)||{}).mana_cost||'');
  if(mc){const sim=mc.match(/\{[^}]+\}/g)||[],gen=sim.filter(x=>/^\{\d+\}$/.test(x)).reduce((a,x)=>a+ +x.slice(1,-1),0),
      cnt={}; sim.forEach(x=>{const m=x.slice(1,-1).match(/[WUBRG]/g); if(m&&!/^\{\d+\}$/.test(x))[...new Set(m)].forEach(l=>cnt[l]=(cnt[l]||0)+1/new Set(m).size)});
    const cols='WUBRG'.split('').filter(l=>cnt[l]),nc=cols.reduce((a,l)=>a+cnt[l],0),tot=Math.round(gen+nc),dots=cols.map(l=>'<i class="cdot" style="background:'+COLHEX[l]+'"></i>').join('');
    let t;
    if(!cols.length)t=tx('costeDe',tot,'');
    else if(cols.length===1)t=gen?tx('costeMas',gen,Math.round(nc),tx('costeCol')[cols[0]]):tx('costeDe',Math.round(nc),'').replace(/,?\s*$/,'')+' '+tx('costeCol')[cols[0]];
    else{const k=cnt[cols[0]],igual=cols.every(l=>cnt[l]===k)&&!gen&&k>1&&tx('costeCada')[k]; t=tx('costeDe',tot,igual?tx('costeCadaTx',tx('costeCada')[k]):tx('costeMulti'))}
    ch.push('<span class="cdots">'+dots+'</span>'+esc(t))}
  if(c.card_faces&&c.card_faces.length>1&&facesDe(c).length>1)ch.push(esc(esBatalla(c)?tx('dobleCara'):tx('dobleCara')));
  ch.push(esc(tx('RAR')[vista.rarity]||vista.rarity));
  const m=marco(vista.frame); if(m&&m.nombre)ch.push(esc(m.nombre));
  return ch.map(x=>'<span class="fchip">'+x+'</span>').join('');
}
const ICI='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.6" r="1.1" fill="currentColor" stroke="none"/></svg>';
function cerrarAv(foco){const P=$('fpop'); if(!P||P.hidden)return; P.hidden=true; $('forig').setAttribute('aria-expanded','false'); if(foco)$('forig').focus()}
function abrirAv(){
  const O=$('forig'),P=$('fpop'),v=actual&&actual.vEs; if(!O.dataset.av)return;
  const X='<button type="button" class="lgx" aria-label="'+esc(tx('cerrar2'))+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
  if(O.dataset.av==='no')P.innerHTML='<b>'+esc(tx('avNoT'))+'</b><span>'+esc(tx('avNoD'))+'</span>'+X;
  else P.innerHTML='<b>'+esc(tx('avOtraT',v.c.set_name,(v.c.released_at||'').slice(0,4)))+'</b><span>'+esc(tx('avOtraD',actual.c.set_name))+'</span><button type="button" class="fplink" id="fpver">'+esc(tx('avOtraL',actual.c.set_name.replace(/^Limited Edition /,'')))+'</button>'+X;
  P.setAttribute('aria-label',P.querySelector('b').textContent); P.hidden=false; O.setAttribute('aria-expanded','true');
  P.querySelector('.lgx').onclick=()=>cerrarAv(true);
  if($('fpver'))$('fpver').onclick=()=>{cerrarAv(); show(actual.c,actual.local,'',++run,true,true)};
  (P.querySelector('#fpver')||P.querySelector('.lgx')).focus();
}
$('forig').onclick=e=>{e.stopPropagation(); if($('fpop').hidden)abrirAv(); else cerrarAv()};
document.addEventListener('click',e=>{if(!$('fpop').hidden&&!e.target.closest('#fpop,#forig'))cerrarAv()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('fpop').hidden)cerrarAv(true)});
// El nombre; si tiene dos partes («Fuego // Hielo»), la segunda va aparte para poder achicarla
function ponerNombre(n){const [a,b]=n.split(' // '); $('nm').innerHTML=esc(a)+(b?'<span class="nmdos"><i> // </i>'+esc(b)+'</span>':''); $('nm').classList.toggle('doscaras',!!b)}
function pintarCabF(c,vista,d){
  const nom=nombreVisto(vista)||d.nombre,en=fname(c);
  ponerNombre(nom); $('nm').classList.toggle('largo',nom.length>=11); $('nm').classList.toggle('muylargo',nom.length>=20); $('nm').style.setProperty('--pl',Math.max(...nom.split(/[\s-]+/).map(p=>p.length)));
  $('fen').textContent=en&&en!==nom&&LANG==='es'?tx('enIngles',en):'';
  $('fchips').innerHTML=chipsCarta(c,vista);
  if(!/Coste|Cost/.test($('fchips').textContent)&&!/Land|Tierra/.test(c.type_line||'')){const ac=actual; conTextoDe(vista).then(r=>{if(r&&actual===ac&&r.mana_cost!=null)$('fchips').innerHTML=chipsCarta(r,vista)})}
  const fila=LANG==='es'&&c.lang!=='es',v=actual.vEs,enIng=!!actual.soloEn||!v;
  $('fimg').hidden=!fila; cerrarAv();
  if(fila){
    $('fimg').querySelectorAll('button[data-l]').forEach(b=>{b.setAttribute('aria-pressed',String((b.dataset.l==='en')===enIng)); b.disabled=b.dataset.l==='es'&&!v});
    const O=$('forig'),otra=v&&v.tipo!=='exacta'&&!actual.soloEn;
    if(!v){O.className='forig fav solo'; O.innerHTML=ICI; O.setAttribute('aria-label',tx('avInfo')); O.dataset.av='no'; O.hidden=false}
    else if(otra){O.className='forig fav'; O.innerHTML=ICI+'<span>'+esc(tx('deSet',v.c.set_name))+'</span>'; O.removeAttribute('aria-label'); O.dataset.av='otra'; O.hidden=false}
    else{O.className='forig'; O.textContent=tx(vista._img==='wizards'?'origWiz':vista._img?'origCom':'origScry'); O.removeAttribute('aria-label'); delete O.dataset.av}
    O.disabled=!O.dataset.av; O.setAttribute('aria-expanded','false');
    if(!v){$('fen').textContent=tx('sinNombreEs');
      if(esToken(c)){const ac=actual; cargarTrad().then(J=>{const T=entradaTrad(J,c.name,oidDe(c)),F=facesDe(c).map((f,i)=>T&&T.f&&T.f[i]&&T.f[i][2]||f.name||c.name),n=[...new Set(F)].join(' // ');
        if(!T||actual!==ac||n===c.name||!F.length)return; ponerNombre(n); $('fen').textContent=tx('fichaEn',en)})}}
    const q=$('lnote').textContent.trim(); if([tx('esExacta'),tx('esNo'),v&&v.tipo!=='exacta'?tx('esOtra',v.c.set_name,(v.c.released_at||'').slice(0,4)):'#'].some(x=>x&&q.startsWith(String(x).trim())))$('lnote').textContent='';
  }
  $('enlaceurl').textContent=enlaceCompartir(c.name).replace(/^https?:\/\//,'');
  // la nota de idioma solo queda si explica algo que no dicen los botones
}
$('fimg').addEventListener('click',e=>{const b=e.target.closest('button[data-l]'); if(!b||b.disabled||!actual||b.getAttribute('aria-pressed')==='true')return;
  show(actual.c,actual.local,'',++run,true,b.dataset.l==='en')});
function pintarFicha(c,vista,d){
  const dl='<dl class="ftec">'+d.ficha.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(String(v==null?'':v).replace(/<[^>]+>/g,''))+'</dd></div>').join('')+'</dl>';
  const ICP='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>';
  const idV=String(vista.id||'').includes('|')?((vista._base&&vista._base.id)||c.id):vista.id;
  const ids=[[tx('idScry'),tx('idScrySub'),idV],[tx('idOra'),tx('idOraSub'),vista.oracle_id||(vista.card_faces&&vista.card_faces[0].oracle_id)]].filter(x=>x[2]);
  const idh=ids.length?'<div class="fids"><h3>'+esc(tx('idsH'))+'</h3>'+ids.map(([k,sb,v])=>'<div class="fid"><span><span class="fidk">'+esc(k)+' <span>· '+esc(sb)+'</span></span><code>'+esc(v)+'</code></span><button type="button" class="fcopy" data-v="'+esc(v)+'" data-k="'+esc(k)+'" aria-label="'+esc(tx('copiarId',k))+'" title="'+esc(tx('copiar'))+'">'+ICP+'</button></div>').join('')+'<p class="fidnota">'+esc(tx('idsNota'))+'</p></div>':'';
  $('fficha').innerHTML=dl+idh+'<div class="facc"><button type="button" class="fbtn fosc" id="fcsv"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>'+esc(tx('descCsv'))+'</button><button type="button" class="fbtn" id="fdatos">'+ICP+esc(tx('copiarDatos'))+'</button></div>';
  $('fficha').querySelectorAll('.fcopy').forEach(b=>b.onclick=async()=>aviso2(await copiarTexto(b.dataset.v)?tx('copiado',b.dataset.k):tx('noCopia')));
  $('fcsv').onclick=()=>$('csv').click();
  $('fdatos').onclick=async()=>aviso2(await copiarTexto(d.ficha.map(([k,v])=>k+': '+String(v==null?'':v).replace(/<[^>]+>/g,'')).join('\n'))?tx('copiadoDatos'):tx('noCopia'));
}
// Navegación entre impresiones debajo de la carta: anterior, el menú de todas y siguiente
function navImp(){
  const s=$('dpr'),i=s?s.selectedIndex:-1,p=s&&PR[+s.value];
  $('fant').disabled=!s||i<=0; $('fsig').disabled=!s||!p||+s.value>=PR.length-1;
  if(p){$('fselt').textContent=p.set_name+' · '+(p.released_at||'').slice(0,4); s.setAttribute('aria-label',tx('cambiarImpA',p.set_name,(p.released_at||'').slice(0,4)))}
  else $('fselt').textContent='';
}
function pasoImp(k){const s=$('dpr'); if(!s)return; const v=+s.value+k; if(v<0||v>=PR.length)return; s.value=String(v); s.dispatchEvent(new Event('change')); navImp()}
$('fant').onclick=()=>pasoImp(-1); $('fsig').onclick=()=>pasoImp(1);
// Nombre corto del marco: «M15 (2015)», «Moderno (2003)»…
const mcorto=p=>{const m=marco((p._base||p).frame),n=String(m&&m.nombre||'').replace(/^Marco\s+/i,'').replace(/^frame\s+|\s+frame$/i,''),a=(p._base||p).frame; return n?(n.charAt(0).toUpperCase()+n.slice(1))+(/^\d{4}$/.test(a)?' ('+a+')':''):''};
// Vista previa: la que ves y las tres más nuevas; «Ver las N impresiones» abre la galería completa con el precio
function pintarPrev(M,pr){
  const box=$('fprev'); if(!PR.length||!actual){box.innerHTML=''; $('fcuenta').textContent=''; return}
  const cur=CMP.cur,L=PR.map((p,i)=>({p,i})).filter(x=>x.i!==cur).sort((a,b)=>(b.p.released_at||'').localeCompare(a.p.released_at||'')).slice(0,3);
  if(PR[cur])L.unshift({p:PR[cur],i:cur});
  const bil=LANG==='es';
  box.innerHTML=L.map(({p,i})=>{const u=img0(p)||'',sm=u.replace('/normal/','/small/'),q=pr(p),v=M?(listaPr(q)[0]||'—'):'',yo=i===cur,y=(p.released_at||'').slice(0,4);
    return '<button type="button" class="fpc" data-k="'+i+'"'+(yo?' aria-current="true"':'')+' aria-label="'+esc(p.set_name+', '+y+', #'+p.collector_number+(v?'. '+v:'')+(yo?'. '+tx('enPantalla'):''))+'"><span class="fpimg">'+(u?'<img src="'+esc(sm)+'" alt="" loading="lazy" decoding="async">':'')+'</span>'
      +'<span class="fppr">'+(v?'<b>'+esc(v)+'</b>':'<i class="fgris"></i>')+'<span>'+esc(mcorto(p))+'</span></span>'
      +'<span class="fpset"><b title="'+esc(p.set_name)+'">'+esc(p.set_name)+'</b><span>'+esc(y+' · #'+p.collector_number+(bil?' · '+(esEs(p)?'ES':'EN'):''))+'</span>'+(yo?'<span class="fpya"><i></i>'+esc(tx('enPantalla'))+'</span>':'')+'</span></button>'}).join('');
  box.querySelectorAll('.fpc').forEach(b=>b.onclick=()=>{const s=$('dpr'); if(!s||b.getAttribute('aria-current'))return; s.value=b.dataset.k; s.dispatchEvent(new Event('change')); navImp()});
  $('fcuenta').innerHTML=esc(String(PR.length))+'<span class="fclargo">'+esc(tx('nImp',PR.length).replace(/^[\d.,\s]+/,' '))+'</span>';
  $('fvertodas').textContent=tx('verTodas',PR.length); $('fvertodas').removeAttribute('aria-expanded'); $('fvertodas').setAttribute('aria-haspopup','false');
}
$('fvertodas').onclick=()=>abrirImpv();
// En el celular cada sección se pliega desde su título. Formatos y Ficha técnica empiezan plegadas.
document.querySelectorAll('.fplg').forEach(b=>{const S=$(b.getAttribute('aria-controls')); const set=o=>{S.classList.toggle('secpleg',!o); b.setAttribute('aria-expanded',String(o))};
  if(S.classList.contains('plegCel'))set(false); b.onclick=e=>{e.stopPropagation(); set(S.classList.contains('secpleg'))};
  S.querySelector('.fh').addEventListener('click',e=>{if(!matchMedia('(max-width:720px)').matches||e.target.closest('button:not(.fplg),a'))return; b.click()})});
// Pestañas de detalle (la elegida se recuerda)
const ptab=()=>{const b=document.querySelector('#ptabs [aria-selected=true]'); return b?b.dataset.p:'imp'};
function elegirPtab(n,foco){
  document.querySelectorAll('#ptabs [role=tab]').forEach(b=>{const s=b.dataset.p===n; b.setAttribute('aria-selected',s); b.tabIndex=s?0:-1; $('pp-'+b.dataset.p).hidden=!s; if(s&&foco)b.focus()});
  LS.set('mtg-ptab',n); if(n==='imp'&&actual){precios(actual.c); if(colsGal($('galeria'))!==GAL.cols)pintarGaleria()}
}
document.querySelectorAll('#ptabs [role=tab]').forEach(b=>b.onclick=()=>elegirPtab(b.dataset.p));
$('ptabs').onkeydown=e=>{const B=[...document.querySelectorAll('#ptabs [role=tab]')],i=B.findIndex(b=>b.getAttribute('aria-selected')==='true');
  const k=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0; if(k){e.preventDefault(); elegirPtab(B[(i+k+B.length)%B.length].dataset.p,true)}};
// (las pestañas de detalle se reemplazaron por secciones que se ven a la vez)
// Galería: miniaturas chicas que se bajan recién al acercarse (loading=lazy) y de a 10
const GAL={f:'nuevas',paso:12,n:12,filas:1,cols:0,dorso:new Set()};
// Cuántas tarjetas entran en una fila de la galería (con la pestaña oculta se estima por el ancho de la ventana)
function colsGal(box){
  if(box&&box.clientWidth){const g=document.createElement('div'); g.className='galgrid'; g.style.visibility='hidden'; box.appendChild(g);
    const n=getComputedStyle(g).gridTemplateColumns.split(' ').filter(Boolean).length; g.remove(); if(n)return n}
  return innerWidth<=520?2:Math.max(2,Math.floor((Math.min(innerWidth,1180)-80+14)/164));
}
{let t=0; addEventListener('resize',()=>{clearTimeout(t); t=setTimeout(()=>{const b=$('galeria'); if(GAL.f==='baratas'&&b&&b.clientWidth&&colsGal(b)!==GAL.cols)pintarGaleria()},150)})}
function pintarGaleria(){
  const box=$('galeria'); if(!PR.length||!actual){box.innerHTML=''; pintarPrev(null,()=>({})); navImp(); return}
  const P=PRE.get(llave(actual.c)),M=P&&P.ok||null,falla=!!P&&P.ok===null;
  // Las impresiones en otro idioma no traen precio en Scryfall: se usa el de la inglesa del mismo set y número
  const K=p=>p.set+'|'+p.collector_number,EN=new Map(); for(const p of PR){const b=p._base||p; if(!b.lang||b.lang==='en'){const q=(M&&M.get(b.id))||b.prices; if(tienePr(q))EN.set(K(b),q)}}
  const pr=p=>{const q=precioDe(M,p); return tienePr(q)?q:EN.get(K(p))||q||{}},usd=p=>refUsd(pr(p)),foil=p=>+(pr(p).usd_foil||0),cur=CMP.cur;
  let L=PR.map((p,i)=>({p,i}));
  if(GAL.f==='es')L=L.filter(x=>esEs(x.p));
  if(GAL.f==='foil')L=L.filter(x=>foil(x.p)>0);
  const fecha=x=>x.p.released_at||'';
  if(GAL.f==='baratas'&&M)L.sort((a,b)=>(usd(a.p)||1e9)-(usd(b.p)||1e9)||fecha(b).localeCompare(fecha(a)));
  else if(GAL.f==='foil')L.sort((a,b)=>foil(a.p)-foil(b.p));
  else L.sort((a,b)=>fecha(b).localeCompare(fecha(a)));
  const F=[['baratas','galBaratas2'],['nuevas','galNuevas2'],['es','galEs'],['foil','galFoil']].filter(([f])=>f!=='es'||LANG==='es');
  let h='<div class="galbar" role="group" aria-labelledby="gallbl"><span class="gallbl" id="gallbl">'+esc(tx('galLbl'))+'</span><div class="galchips">'+F.map(([f,t])=>'<button type="button" class="fchip" data-f="'+f+'" aria-pressed="'+(GAL.f===f)+'">'+esc(tx(t))+'</button>').join('')+'</div></div>';
  const bil=LANG==='es',VOLT='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.3-4.9L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16"/><path d="M20 20v-4h-4"/></svg>';
  const tarjeta=({p,i})=>{const dos=!!(p.card_faces&&p.card_faces[1]&&p.card_faces[1].image_uris),dor=dos&&GAL.dorso.has(i);
    const u=(dor?p.card_faces[1].image_uris.normal:img0(p))||'',sm=u.replace('/normal/','/small/'),q=pr(p),v=M?(listaPr(q)[0]||'—'):'',y=(p.released_at||'').slice(0,4),yo=i===cur;
    return '<li class="gimp'+(yo?' yo':'')+(dor?' dor':'')+'"><button type="button" class="gsel" data-k="'+i+'"'+(yo?' aria-current="true"':'')+' aria-label="'+esc(p.set_name+', '+y+', #'+p.collector_number+(v?'. '+v:'')+(yo?'. '+tx('enPantalla'):''))+'">'
      +'<span class="gimg'+(esBatalla(p)&&!dor?' apa':'')+'">'+(u?'<img src="'+esc(sm)+'" alt="" loading="lazy" decoding="async">':'')+(dor?'<span class="gdor">'+esc(tx('dorso'))+'</span>':'')+'</span>'
      +'<span class="gpr">'+(v?'<b>'+esc(v)+'</b>':'<i class="fgris"></i>')+'<span>'+esc(mcorto(p))+'</span></span>'
      +'<span class="gset">'+esc(p.set_name)+'</span><span class="gmeta">'+esc(y+' · #'+p.collector_number+(bil?' · '+(esEs(p)?'ES':'EN'):''))+'</span>'
      +(yo?'<span class="gya"><i></i>'+esc(tx('enPantalla'))+'</span>':'')+'</button>'
      +(dos?'<button type="button" class="gvolt" data-k="'+i+'" aria-pressed="'+dor+'" aria-label="'+esc(tx(dor?'verFrente':'verDorso')+': '+p.set_name)+'">'+VOLT+'</button>':'')+'</li>'};
  const cel=matchMedia('(max-width:720px)').matches,c=cel?2:4,ini=cel?2:12,paso=cel?6:12;
  if(GAL.n<ini)GAL.n=ini;
  const vis=L.slice(0,GAL.n),nomC=actual?nombreVisto(actual.vista||actual.c)||actual.c.name:'';
  if(vis.length)h+='<ul class="galgrid">'+vis.map(tarjeta).join('')+'</ul>';
  else{const fl=GAL.f==='es'?'es':'foil',nf=tx(fl==='es'?'galEs':'galFoil');
    h+='<div class="galvacio"><span class="gvico" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 6h16M7 12h10M10 18h4"/></svg></span><b>'+esc(tx(fl==='es'?'sinFiltroEs':'sinFiltroFoil',nomC))+'</b><p>'+esc(tx(GAL.fprev?'sinFiltroPrev':'sinFiltroD',nf))+'</p><button type="button" class="fbtn fosc" id="galquitar">'+esc(tx('quitarFiltro',nf))+'</button></div>'}
  if(L.length>vis.length)h+='<div class="galcorte"><button type="button" class="fpill galmas" id="galmas">'+esc(tx('galVerMas',Math.min(paso,L.length-vis.length)))+'</button></div>';
  else if(vis.length&&(GAL.f==='nuevas'||GAL.f==='baratas'))h+='<div class="galcorte"><span class="galtodas">'+esc(tx('sonTodas',PR.length))+'</span></div>';
  if(falla)h+='<p class="galnota">'+esc(tx('galSinPrecios'))+'</p>';
  box.innerHTML=h; pintarPrev(M,pr); navImp(); pintarIvLado(M,pr,usd,L.length);
  box.querySelectorAll('.fchip').forEach(b=>b.onclick=()=>{GAL.f=b.dataset.f; GAL.fde=actual&&oid(actual.c); GAL.fprev=false; GAL.n=0; pintarGaleria(); const x=box.querySelector('.fchip[data-f="'+GAL.f+'"]'); if(x)x.focus()});
  box.querySelectorAll('.gsel').forEach(b=>b.onclick=()=>{const s=$('dpr'); if(!s||b.getAttribute('aria-current'))return; s.value=b.dataset.k; s.dispatchEvent(new Event('change'))});
  box.querySelectorAll('.gvolt').forEach(b=>b.onclick=()=>{const k=+b.dataset.k; GAL.dorso.has(k)?GAL.dorso.delete(k):GAL.dorso.add(k); pintarGaleria(); const x=box.querySelector('.gvolt[data-k="'+k+'"]'); if(x)x.focus()});
  if($('galquitar'))$('galquitar').onclick=()=>{GAL.f='nuevas'; GAL.n=0; pintarGaleria(); const x=box.querySelector('.fchip[data-f="nuevas"]'); if(x)x.focus()};
  if($('galmas'))$('galmas').onclick=()=>{GAL.n+=paso; pintarGaleria()};
}

