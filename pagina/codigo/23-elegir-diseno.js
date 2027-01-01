/* ---- Menú de diseños propio: lista que se desplaza, con «Usar mi imagen» fijo abajo ----
   El <select> de cada tarjeta sigue siendo el modelo (valores y evento «change»); este menú lo muestra y lo maneja.
   Va en el <body> y no dentro de la tarjeta, porque la tarjeta recorta lo que sale de ella (content-visibility). */
const POP={t:null,el:null};
/* ---- Elegir el diseño de una carta: ventana con la que usas ahora, «Mi versión», orden, filtros y grupos por estilo ---- */
const DSSUB='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V9M7 13l5-5 5 5M5 4h14"/></svg>';
const DS={t:null,sel:null,orden:'nuevas',f:null,agr:true,abiertos:new Set(),mas:false,esp:0};
const dsImg=p=>String(img0(p)||'').replace('/normal/','/small/').replace('/large/','/small/');
const dsUsd=p=>refUsd(p&&p.prices||PRC.get(dkey(p.set,p.collector_number)));
const dsFoil=p=>(p.finishes||[]).includes('foil')||p.foil===true;
const TRATS=[['border:borderless',p=>p.border_color==='borderless'],['full_art',p=>!!p.full_art],['fx:extendedart',p=>(p.frame_effects||[]).includes('extendedart')],['fx:showcase',p=>(p.frame_effects||[]).includes('showcase')],['textless',p=>!!p.textless],['border:*',p=>['white','silver','gold'].includes(p.border_color)]];
const FRORD=['future','2015','2003','1997','1993'];
const nomDis=k=>(DBD.has(k)?disL(DBD.get(k)).nombre:k.replace(/^frame:/,(LANG==='es'?'Marco ':'Frame '))).replace(/\s*\([^)]*\)/g,'');
function claveEstilo(p){const f='frame:'+p.frame; for(let i=0;i<TRATS.length;i++){const [k,fn]=TRATS[i]; if(fn(p)){const kk=k==='border:*'?'border:'+p.border_color:k; return {k:f+'|'+kk,f:String(p.frame),i,nom:nomDis(f)+' · '+nomDis(kk)}}} return {k:f,f:String(p.frame),i:-1,nom:nomDis(f)}}
function gruposEstilo(P,cur){
  const G=new Map(); for(const p of P){const e=claveEstilo(p); if(!G.has(e.k))G.set(e.k,{...e,l:[]}); G.get(e.k).l.push(p)}
  const fo=f=>{const i=FRORD.indexOf(f); return i<0?99:i};
  let L=[...G.values()].sort((a,b)=>fo(a.f)-fo(b.f)||a.i-b.i);
  const ic=L.findIndex(g=>g.l.some(p=>p.id===cur)); if(ic>0)L.unshift(L.splice(ic,1)[0]);
  if(L.length>6){const sueltos=L.filter((g,i)=>i>0&&g.l.length===1); if(sueltos.length){L=L.filter(g=>!sueltos.includes(g)); L.push({k:'otros',nom:tx('otrosEstilos'),l:sueltos.flatMap(g=>g.l),otros:sueltos.length})}}
  return L}
const fxMenores=p=>(p.frame_effects||[]).filter(e=>e!=='extendedart'&&e!=='showcase').map(e=>nomDis('fx:'+e)).filter(x=>!/^fx:/.test(x));
function abrirSel(t){
  if(!t||!t.c||t.perdida)return; DS.t=t; DS.orden='nuevas'; DS.f=null; DS.mas=false; DS.abiertos=new Set();
  DS.sel=miaDe(t)?'mia':(t.vista||t.c).id; if(!t.flat){enqueue(t,2); clearInterval(DS.esp); DS.esp=setInterval(()=>{if(t.flat||!$('dsdlg').open){clearInterval(DS.esp); if($('dsdlg').open&&DS.t===t){DS.agr=t.flat.length>8&&gruposEstilo(t.flat).length>1; pintarSel()}}},400)}
  DS.agr=!!(t.flat&&t.flat.length>8&&gruposEstilo(t.flat).length>1);
  pintarSel(); if(!$('dsdlg').open)$('dsdlg').showModal(); const ch=$('dslista').querySelector('input:checked')||$('dsmia').querySelector('input:checked'); (ch||$('dsx')).focus();
}
function dsCard(p,cuenta,enGrupo){
  const t=DS.t,act=(t.vista||t.c).id===p.id&&!miaDe(t),u=dsUsd(p),yr=(p.released_at||'').slice(0,4),extras=[];
  if(!enGrupo)extras.push(claveEstilo(p).nom); if(dsFoil(p)&&!(p.finishes||[]).includes('nonfoil'))extras.push(tx('dsSoloFoil')); if(carasImg(p).length>1)extras.push(tx('dsDosCaras'));
  return '<label class="dsop"><input type="radio" name="dsop" value="'+esc(p.id)+'"'+(DS.sel===p.id?' checked':'')+' aria-label="'+esc(tx('dsOpcion',p.set_name,yr,p.collector_number,p.lang,act))+'"><span class="dsopc"><span class="dsopi"><img src="'+esc(dsImg(p))+'" alt="" loading="lazy"></span>'
    +'<span class="dsopf"><span class="dsopu">'+(u?plata(u):'')+'</span><span class="dsl'+(p.lang==='es'?' es':'')+'">'+(p.lang==='es'?'ES':'EN')+'</span></span>'
    +'<span class="dsopt"><b>'+esc(p.set_name)+'</b><span>'+esc([yr,'#'+p.collector_number,...extras].filter(Boolean).join(' · '))+'</span>'+(fxMenores(p).length?'<span class="dsfx">'+fxMenores(p).slice(0,3).map(x=>'<i>'+esc(x)+'</i>').join('')+'</span>':'')+(act?'<span class="dsen">'+esc(tx('dsEnMazo'))+'</span>':'')+'</span></span></label>';
}
function pintarSel(){
  const t=DS.t; if(!t)return; const v=t.vista||t.c,m=miaDe(t),nm=nomCorto(t),total=(t.S&&t.S.total)||(t.flat||[]).length;
  $('dsh').textContent=tx('dsTit',nm); $('dss').textContent=tx('dsSub',fname(t.c),total||((t.flat||[]).length),carasImg(t.c).length>1);
  $('dsmini').innerHTML=m?'<img src="'+esc(m.urls[0])+'" alt="">':'<img src="'+esc(dsImg(v))+'" alt="">';
  const u=dsUsd(v); $('dsact').innerHTML='<span class="dsacti"><img src="'+esc(m?m.urls[0]:dsImg(v))+'" alt=""></span><span class="dsactt"><b>'+esc(m?tx('dsMiaTu'):v.set_name)+'</b><span>'+esc(m?tx('dsMiaGuardada'):[(v.released_at||'').slice(0,4),'#'+v.collector_number,...partesDis(v).slice(0,1)].join(' · '))+'</span><span class="dsactf">'+(u&&!m?'<span class="dsopu">'+plata(u)+'</span>':'')+(m?'':'<span class="dsl'+(v.lang==='es'?' es':'')+'">'+(v.lang==='es'?'ES':'EN')+'</span>')+'</span></span>';
  const mm=MIAS.get(claveMia(t));
  $('dsmia').innerHTML=mm?'<label class="dsmiaop"><input type="radio" name="dsop" value="mia"'+(DS.sel==='mia'?' checked':'')+'><span class="dsmiac2"><span class="dsacti"><img src="'+esc(mm.urls[0])+'" alt=""><i>'+esc(LANG==='es'?'Mía':'Mine')+'</i></span><span class="dsactt"><b>'+esc(tx('dsMiaTu'))+'</b><span>'+esc(tx('dsMiaGuardada'))+'</span>'+(m?'<span class="dsen">'+esc(tx('dsEnMazo'))+'</span>':'')+'</span></span></label><button type="button" class="alt dsmiab" data-a="editar">'+DSSUB+esc(tx('dsMiaCambiar'))+'</button><button type="button" class="dsquitar" data-a="quitar">✕ '+esc(tx('dsMiaQuitar'))+'</button>'
    :'<p>'+esc(tx('dsMiaTxt'))+'</p><button type="button" class="alt dsmiab" data-a="nueva">'+DSSUB+esc(tx('dsMiaUsar'))+'</button>';
  document.querySelectorAll('#dsdlg .dschip[data-o]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.o===DS.orden)));
  document.querySelectorAll('#dsdlg .dschip[data-f]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.f===DS.f)));
  $('dsagr').checked=DS.agr; $('dsnota').hidden=DS.f!=='es'; $('dsnota').textContent=tx('dsNotaEs');
  const q=t.e.q; $('dspien').textContent=tx('dsPie',q); $('dsok').textContent=tx(DS.sel==='mia'?'dsUsarMia':'dsUsar');
  const L=$('dslista');
  if(!t.flat){L.innerHTML='<p class="dsvacio">'+esc(tx('dsCargando'))+'</p>'; return}
  let P=t.flat.slice(); if(DS.f==='es')P=P.filter(esEs); if(DS.f==='foil')P=P.filter(dsFoil);
  const fecha=p=>p.released_at||''; if(DS.orden==='nuevas')P.sort((a,b)=>fecha(b).localeCompare(fecha(a))); else P.sort((a,b)=>(dsUsd(a)||1e9)-(dsUsd(b)||1e9));
  if(!P.length){L.innerHTML='<p class="dsvacio">'+esc(tx('dsNada'))+'</p>'; return}
  const mas=(t.S&&t.S.next)?'<button type="button" class="alt dsmas" data-a="mas">'+esc(tx('dsVerMas'))+'</button>':'';
  const GE=DS.agr?gruposEstilo(P,(t.vista||t.c).id):[];
  if(GE.length>1){
    if(!DS.abiertos.size){const g=GE.find(g=>g.l.some(p=>p.id===DS.sel))||GE[0]; if(g)DS.abiertos.add(g.k)}
    L.className='dslista agr'; const enMazo=(t.vista||t.c).id;
    L.innerHTML=GE.map(g=>'<details class="dsg'+(g.otros?' otros':'')+'" data-k="'+esc(g.k)+'"'+(DS.abiertos.has(g.k)?' open':'')+'><summary><span class="pt" aria-hidden="true"></span><span class="dsgn">'+esc(g.nom)+'</span>'+(g.l.some(p=>p.id===enMazo)&&!miaDe(t)?'<span class="dsgab">'+esc(tx('abiertoMazo'))+'</span>':'')+'<span class="dsgc">'+esc(g.otros?tx('otrosN',g.otros):tx('dsImp',g.l.length))+'</span><svg class="dchev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary><div class="dsgrid">'+g.l.map(p=>dsCard(p,0,!g.otros)).join('')+'</div></details>').join('')+mas;
  }else{
    const lim=DS.mas?P.length:8; L.className='dslista';
    L.innerHTML='<div class="dsgrid plano">'+P.slice(0,lim).map(p=>dsCard(p,0,false)).join('')+'</div>'+(P.length>lim?'<button type="button" class="alt dsmas" data-a="vermas">'+esc(tx('dsVerMas'))+'</button>':mas);
  }
}
$('dsdlg').addEventListener('change',e=>{const i=e.target; if(i.name==='dsop'){DS.sel=i.value; $('dsok').textContent=tx(DS.sel==='mia'?'dsUsarMia':'dsUsar')} else if(i.id==='dsagr'){DS.agr=i.checked; pintarSel()}});
$('dsdlg').addEventListener('toggle',e=>{const d=e.target; if(d.classList&&d.classList.contains('dsg')){if(d.open)DS.abiertos.add(d.dataset.k); else DS.abiertos.delete(d.dataset.k)}},true);
$('dsdlg').addEventListener('click',async e=>{
  const o=e.target.closest('[data-o]'),f=e.target.closest('[data-f]'),a=e.target.closest('[data-a]'),t=DS.t;
  if(o){DS.orden=o.dataset.o; pintarSel(); return}
  if(f){DS.f=DS.f===f.dataset.f?null:f.dataset.f; pintarSel(); return}
  if(!a||!t)return;
  if(a.dataset.a==='vermas'){DS.mas=true; pintarSel()}
  else if(a.dataset.a==='mas'){a.disabled=true; await masTile(t); DS.mas=true; pintarSel()}
  else if(a.dataset.a==='nueva'||a.dataset.a==='editar'){$('dsdlg').close(); abrirMia(t)}
  else if(a.dataset.a==='quitar'){const k=claveMia(t),m=MIAS.get(k); try{await MDB.quitar(k)}catch(err){return} if(m)m.urls.forEach(u=>u&&URL.revokeObjectURL(u)); MIAS.delete(k); refrescarMia(k); DS.sel=(t.vista||t.c).id; pintarSel()}
});
$('dsx').onclick=$('dscan').onclick=()=>$('dsdlg').close();
$('dsdlg').addEventListener('click',e=>{if(e.target===$('dsdlg'))$('dsdlg').close()});
$('dsok').onclick=()=>{const t=DS.t; if(!t)return; $('dsdlg').close();
  if(DS.sel==='mia'){usarMia(t,true); return}
  const p=(t.flat||[]).find(x=>x.id===DS.sel); if(!p)return; if(miaDe(t))usarMia(t,false); if(p.id!==(t.vista||t.c).id||miaDe(t))elegirEnMenu(t,p)};
$('dsdlg').addEventListener('close',()=>{clearInterval(DS.esp); const t=DS.t; DS.t=null; if(t&&t.el.isConnected)t.selc.focus({preventScroll:true})});
function posPop(){
  const d=POP.el,t=POP.t; if(!t)return;
  if(innerWidth<=600){d.classList.add('hoja'); d.style.left=d.style.top=d.style.width=''; return}
  d.classList.remove('hoja');
  const r=t.selc.getBoundingClientRect(),w=Math.max(r.width,320),x=Math.min(Math.max(8,r.left),innerWidth-w-8);
  d.style.width=w+'px'; d.style.left=(x+scrollX)+'px';
  const h=d.offsetHeight,abajo=innerHeight-r.bottom,arriba=r.top;
  d.style.top=((abajo<h+12&&arriba>abajo?r.top-h-6:r.bottom+6)+scrollY)+'px';
}
function cerrarPop(foco){const t=POP.t; if(!t)return; POP.t=null; POP.el.hidden=true; t.selc.setAttribute('aria-expanded','false'); if(foco&&t.el.isConnected)t.selc.focus({preventScroll:true})}
function elegirPop(v){
  const t=POP.t; cerrarPop(true); if(!t)return;
  if(v===null){abrirMia(t); return}
  if(t.sel.value===v&&v!=='mas')return; t.sel.value=v; t.sel.dispatchEvent(new Event('change'));
}
$('dgrid').addEventListener('click',e=>{const b=e.target.closest('.selc'); if(b){const t=b.closest('.tile')._t; if(t)abrirSel(t)}});
document.addEventListener('pointerdown',e=>{if(POP.t&&!POP.el.contains(e.target)&&!POP.t.selc.contains(e.target))cerrarPop()});
addEventListener('resize',()=>{if(POP.t&&innerWidth>600)cerrarPop()});

