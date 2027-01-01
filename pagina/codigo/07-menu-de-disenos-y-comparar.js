/* ---- menú de diseños ---- */
let drun=0;
function llenarDsg(){
  const sel=$('dsg'),v=sel.value,g=new Map(); DB.disenos.filter(d=>d.consulta).map(disL).forEach(d=>{if(!g.has(d.grupo))g.set(d.grupo,[]); g.get(d.grupo).push(d)});
  sel.innerHTML='<option value="">'+esc(tx('dsg0'))+'</option>'+[...g].map(([n,l])=>'<optgroup label="'+esc(n)+'">'+l.map(d=>'<option value="'+esc(d.clave)+'">'+esc(d.nombre)+'</option>').join('')+'</optgroup>').join('');
  sel.value=v;
}
// Cartas con un diseño: lista (una por arte) y cuántas hay en total
const tryQ=async q=>{try{const r=await api('/cards/search?unique=art&order=released&q='+encodeURIComponent(q)); const L=r&&r.data||[]; return {L,n:r&&r.total_cards||L.length}}catch(e){return {L:[],n:0}}};
const figDis=c=>'<figure><img loading="lazy" src="'+esc(img0(c))+'" alt="'+esc(fname(c))+'"><figcaption>'+esc(fname(c))+' · '+esc(c.set.toUpperCase())+' · '+esc(c.released_at.slice(0,4))+'</figcaption></figure>';
// Siempre se ven ejemplos del estilo; si hay una carta en pantalla, sus versiones con ese estilo van aparte, debajo.
async function pickDesign(){
  const o0=DB.disenos.find(d=>d.clave===$('dsg').value),box=$('dres');
  if(!o0){box.style.display='none';return}
  const o=disL(o0),id=++drun; box.style.display='block';
  box.innerHTML='<h3>'+esc(tx('disSel'))+esc(o.nombre)+' <span class="tag">'+esc(o.grupo)+'</span></h3><p>'+esc(o.descripcion)+'</p><p class="tag">'+esc(tx('consulta'))+esc(o.consulta)+'</p><p id="dcap">'+esc(tx('buscandoCartas'))+'</p><div class="exs" id="dex"></div><div id="dtuya"></div>';
  const nm=last&&last.faces[0].n;
  const [ej,tu]=await Promise.all([tryQ(o.consulta),nm?tryQ('!"'+nm.replace(/"/g,'')+'" '+o.consulta):null]);
  if(id!==drun)return;
  $('dcap').textContent=!ej.L.length?tx('sinEjemplos'):ej.n<8?tx('pocosDis',ej.n):tx('ejemplosDis');
  $('dex').innerHTML=ej.L.slice(0,8).map(figDis).join('');
  if(nm)$('dtuya').innerHTML=tu.L.length?'<h4>'+esc(tx('conEste',nm))+'</h4><div class="exs">'+tu.L.slice(0,8).map(figDis).join('')+'</div>':'<p class="tag">'+esc(tx('sinEste',nm).trim())+'</p>';
}
$('dsg').onchange=pickDesign;

/* ---- menú con los diseños de la carta identificada ---- */
let PR=[];
const conReintentos=async(fn,n=3)=>{for(let i=0;;i++){try{return await fn()}catch(e){if(i>=n-1||/^(400|404)$/.test(e.message))throw e; await sleep(Math.min(8000,600*2**i)+Math.random()*400)}}};
async function allPrints(c,paginas=CFG.paginas){
  const h=PCACHE.get(llave(c)); if(h)return {all:h.all,next:h.next,total:h.total};
  if(IDXP){await IDXP; await asegurarPartes(IX,[fname(c)]); const x=idxPrints(c); if(x){PCACHE.set(llave(c),x); return x}}
  let u=printsUrl(fname(c)),all=[],total=0;
  for(let i=0;u&&i<paginas;i++){
    let r;
    try{r=await conReintentos(()=>api(u))}
    catch(e){if(i===0){if(e.message==='404')return {all:[],next:null,total:0}; throw e} break}
    if(!i)total=r.total_cards||0;
    all.push(...r.data); u=r.has_more?r.next_page.replace('https://api.scryfall.com',''):null;
  }
  return {all,next:u,total};
}
async function restoPrints(u){
  const all=[];
  for(let i=0;u&&i<11;i++){
    let r; try{r=await conReintentos(()=>api(u))}catch(e){break}
    all.push(...r.data); u=r.has_more?r.next_page.replace('https://api.scryfall.com',''):null;
  }
  return {all,next:u};
}
const PCACHE=new Map(),llave=c=>fname(c).toLowerCase();
const withCur=(all,c)=>all.some(p=>p.id===c.id)?all:[...all,c];
/* Menú de diseños. Con la página en español es bilingüe: están las impresiones en español y las inglesas,
   cada una con su etiqueta («ES · …», «EN · …»), y dentro de cada diseño van primero las de español.
   Con la página en inglés, solo las inglesas y sin etiqueta. */
const esEs=p=>p.lang==='es';
function groupPrints(all,bil){
  const G=new Map();
  for(const p of all.filter(img0)){const k=dsgn(p); if(!G.has(k))G.set(k,[]); G.get(k).push(p)}
  if(bil)for(const [k,l] of G)G.set(k,[...l.filter(esEs),...l.filter(p=>!esEs(p))]);
  return {G,flat:[...G.values()].flat()};
}
// Lista para el menú bilingüe: las inglesas (que fijan el orden de los diseños) y después las de español que falten.
const listaBil=(base,Les)=>{const ids=new Set(base.map(p=>p.id)); return [...base,...(Les||[]).filter(p=>!ids.has(p.id))]};
const etiquetaImp=(p,bil)=>(bil?(esEs(p)?'ES':'EN')+' · ':'')+p.set_name+' ('+p.released_at.slice(0,4)+') #'+p.collector_number+(p._img?' · '+tx(p._img==='wizards'?'imgWiz':'imgCom'):'');
const cuentaGrupo=(l,bil)=>{if(!bil)return String(l.length); const e=l.filter(esEs).length,n=l.length-e; return [e&&e+' ES',n&&n+' EN'].filter(Boolean).join(' · ')};
// Menú de diseños: nombres cortos (sin la aclaración entre paréntesis) y, en cada grupo, solo lo que lo distingue de los demás;
// lo que comparten todos va una vez arriba del menú («Todos tienen: …»). El detalle completo sigue en la ficha y la lámina.
const partesDis=c=>[...new Set(['frame:'+c.frame,'border:'+c.border_color,...(c.frame_effects||[]).map(e=>'fx:'+e),c.full_art&&'full_art',c.textless&&'textless'].filter(k=>k&&k!=='border:black').map(k=>(DBD.has(k)?disL(DBD.get(k)).nombre:k).replace(/\s*\([^)]*\)/g,'')))];
function menuInfo(G){
  const P=[...G.values()].map(l=>partesDis(l[0])),comun=P.length>1?P[0].filter(x=>P.every(p=>p.includes(x))):[];
  return {comun:comun.join(' · '),rot:new Map([...G.keys()].map((k,i)=>[k,P[i].filter(x=>!comun.includes(x)).join(' · ')||tx('disEstandar')]))};
}
function optionsHtml(G,cur,bil,MI){
  let n=0; const R=(MI||menuInfo(G)).rot;
  return [...G].map(([k,l])=>'<optgroup label="◆ '+esc(R.get(k))+' ('+cuentaGrupo(l,bil)+')">'+l.map(p=>{const i=n++; return '<option value="'+i+'"'+(i===cur?' selected':'')+'>'+esc(etiquetaImp(p,bil))+'</option>'}).join('')+'</optgroup>').join('');
}
const menuHtml=(G,cur,next,total,n,bil,MI)=>optionsHtml(G,cur,bil,MI)+(next?'<option value="mas">'+esc(tx('masDis',n,total))+'</option>':'');
async function fillDesigns(c0,id){
  const box=$('dcard'); box.innerHTML='<p class="tag">'+esc(tx('cargandoDis'))+'</p>'; $('iacc').innerHTML='';
  try{
    const r=await allPrints(c0); if(id!==run)return;
    pintarDpr({c:c0,all:r.all,next:r.next,total:r.total},(actual&&actual.vista||c0).id,id);
  }catch(e){
    if(id!==run)return;
    box.innerHTML='<p class="tag">'+esc(tx('errDis'))+' <button class="alt" id="dretry">'+esc(tx('reintentar'))+'</button></p>';
    $('dretry').onclick=()=>fillDesigns(c0,id);
  }
}
const box0=()=>{$('dcard').innerHTML=''; $('iacc').innerHTML=''; cerrarCmp()};
/* ---- Comparar dos diseños lado a lado: el que se muestra y otro del mismo menú, con las diferencias resaltadas ---- */
const CMP={G:null,bil:false,cur:0,otro:-1,carta:''};
function abrirCmp(ir=true){
  if(PR.length<2)return;
  if(CMP.otro<0||CMP.otro>=PR.length||CMP.otro===CMP.cur){const i=PR.findIndex((p,k)=>k!==CMP.cur&&dsgn(p)!==dsgn(PR[CMP.cur])); CMP.otro=i>=0?i:(CMP.cur+1)%PR.length}
  $('cmp').hidden=false; if($('dcmp'))$('dcmp').setAttribute('aria-expanded','true'); pintarCmp();
  if(ir){$('cmp').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'}); $('cmpsel').focus()}
}
function cerrarCmp(foco){const c=$('cmp'); if(!c||c.hidden)return; c.hidden=true; if($('dcmp')){$('dcmp').setAttribute('aria-expanded','false'); if(foco)$('dcmp').focus()}}
function pintarCmp(){
  const A=PR[CMP.cur],B=PR[CMP.otro]; if(!A||!B){cerrarCmp();return}
  const sel=$('cmpsel'); sel.innerHTML=menuHtml(CMP.G,CMP.otro,0,0,PR.length,CMP.bil); [...sel.options].forEach(o=>{if(o.value==='mas')o.remove()}); sel.value=String(CMP.otro);
  const dA=build(A),dB=build(B),lab=p=>(CMP.bil?(esEs(p)?'ES · ':'EN · '):'')+p.set_name+' ('+(p.released_at||'').slice(0,4)+') #'+p.collector_number;
  const col=(t,p,d)=>'<div class="cmpcol"><h4>'+esc(t)+'<br><span class="tag">'+esc(lab(p))+'</span></h4><div class="cmpimgs">'+d.faces.map(f=>'<img src="'+esc(f.img)+'" alt="'+esc(f.p)+'" loading="lazy">').join('')+'</div></div>';
  const limpio=v=>String(v==null?'':v).replace(/<[^>]+>/g,'').trim();
  const filas=[...dA.dis,...dA.ficha.filter(([k])=>[tx('fIdioma'),tx('fFecha'),tx('fSet'),tx('fRareza'),tx('fArtista')].includes(k))];
  const deB=Object.fromEntries([...dB.dis,...dB.ficha].map(([k,v])=>[k,v]));
  let n=0;
  const tr=filas.map(([k,v])=>{const w=deB[k],d=limpio(v)!==limpio(w); n+=d; return '<tr'+(d?' class="dif"':'')+'><th scope="row">'+esc(k)+'</th><td>'+esc(limpio(v))+'</td><td>'+esc(limpio(w))+'</td></tr>'}).join('');
  $('cmpgrid').innerHTML=col(tx('cmpA'),A,dA)+col(tx('cmpB'),B,dB)+'<table class="cmptab"><tbody>'+tr+'</tbody></table>';
  $('cmpnota').textContent=CMP.otro===CMP.cur?tx('cmpIgual'):tx('cmpNota',n);
}
$('cmpsel').onchange=e=>{CMP.otro=+e.target.value; pintarCmp()};
$('cmpx').onclick=()=>cerrarCmp(true);
function pintarDpr(S,curId,id,aviso){
  const bil=LANG==='es',en=S.all.filter(p=>!esEs(p)),base=esEs(S.c)?en:withCur(en,S.c),Les=bil?esListaDe(fname(S.c)):null;
  const {G,flat}=groupPrints(bil?listaBil(base,Les):base,bil); PR=flat; if(!PR.length){box0();return}
  let cur=PR.findIndex(p=>p.id===curId); if(cur<0)cur=Math.max(0,PR.findIndex(p=>dsgn(p)===dsgn(S.c)));
  const box=$('dcard'),nEs=PR.filter(esEs).length;
  const MI=menuInfo(G),comun=MI.comun;
  box.innerHTML='<label class="tag" for="dpr">'+esc(tx('disLabel',tx('resumenDis',G.size,PR.length,S.next,S.total)+(bil?tx('deEllasEs',nEs):'')))+'</label>'+(comun?'<p class="tag dcomun">'+esc(tx('disComun',comun))+'</p>':'')+'<select id="dpr">'+menuHtml(G,cur,S.next,S.total,PR.length,bil,MI)+'</select><p class="tag" id="dnote"></p>'; $('iacc').innerHTML=PR.length>1?'<button class="mini" id="dcmp" aria-controls="cmp" aria-expanded="false">'+esc(tx('cmpBtn'))+'</button>':'';
  if(CMP.carta!==fname(S.c)){CMP.carta=fname(S.c); CMP.otro=-1}   // otra carta: se vuelve a elegir con qué comparar
  GAL.n=GAL.paso; GAL.filas=1; pintarGaleria(); if(ptab()==='imp')precios(S.c);
  CMP.G=G; CMP.bil=bil; CMP.cur=cur;
  if($('dcmp'))$('dcmp').onclick=()=>abrirCmp(); $('cmcomparar').hidden=!$('dcmp');
  if(!$('cmp').hidden){if(PR.length>1)abrirCmp(false); else cerrarCmp()}
  const note=i=>{const p=PR[i]; $('dnote').textContent=tx('impNote',i+1,PR.length)+' · '+(bil?(esEs(p)?'ES':'EN')+' · ':'')+dsgn(p)+' · '+p.set_name+' · '+p.released_at+(p._img?' · '+tx(p._img==='wizards'?'imgWiz':'imgCom'):'')};
  let shown=curId; note(cur); if(aviso)$('dnote').textContent=aviso;
  $('dpr').onchange=async e=>{
    if(e.target.value==='mas'){
      e.target.disabled=true; $('dnote').textContent=tx('cargandoMas');
      let msg; try{const r=await restoPrints(S.next); if(!r.all.length&&r.next)throw 0; S.all=[...S.all,...r.all]; S.next=r.next}catch(err){msg=tx('errMas')}
      if(id===run)pintarDpr(S,shown,id,msg); return;
    }
    const i=+e.target.value; shown=PR[i].id; note(i); CMP.cur=i; if(!$('cmp').hidden)pintarCmp(); pintarGaleria(); navImp();
    await show(PR[i],null,'',run,true,bil&&!esEs(PR[i]));   // elegir una «EN» la deja en inglés
  };
}

