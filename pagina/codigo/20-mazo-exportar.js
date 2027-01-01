/* ---- Carga Tu Mazo: exportar la lista con los diseños elegidos ---- */
let DECKTXT='';
// Reescribe una línea de la lista con el set y número elegidos; conserva cantidad, nombre, foil, etiquetas y ^…^
function reescribirLinea(raw,c){
  const car=(raw.match(/\s*\^[^^]*\^/g)||[]).join(''),l=raw.replace(/\s*\^[^^]*\^/g,'').trim(),lead=raw.match(/^\s*/)[0];
  const m=l.match(/^(\d+\s*x?\s+)(.+?)(?:\s+\(([A-Za-z0-9]+)\)(?:\s+(\S+))?)?((?:\s+\*\w+\*)?(?:\s+\[.*\])?)$/); if(!m)return raw;
  const mayus=m[3]&&/[A-Z]/.test(m[3])&&m[3]===m[3].toUpperCase();
  return lead+m[1]+m[2]+' ('+(mayus?c.set.toUpperCase():c.set)+') '+c.collector_number+m[5]+car;
}
function listaExportada(){
  const P=new Map(TL.filter(t=>t.c).map(t=>[t.e.linea,t]));
  return DECKTXT.split(/\r?\n/).map((raw,i)=>{const t=P.get(i); return t?reescribirLinea(raw,t.c):raw}).join('\n');
}
const slugMazo=()=>{const cmd=TL.filter(t=>/^(commander|comandante)\b/i.test(t.e.cat)).slice(0,2).map(t=>t.e.name.split(' // ')[0]).join('+')||tx('pdfMazo');
  return cmd.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9+]+/g,'_').replace(/^_+|_+$/g,'').slice(0,60)||'mazo'};
const estHerr=t=>{$('dherrest').textContent=t};
$('dexport').onclick=async()=>{
  const n=TL.filter(t=>t.c).length,txt=listaExportada();
  $('dexpmenu').open=false; if(await copiarTexto(txt))estHerr(tx('exportOk',n)); else {dl(slugMazo()+'.txt',txt,'text/plain'); estHerr(tx('exportErr'))}
};
$('dexptxt').onclick=()=>{$('dexpmenu').open=false; dl(slugMazo()+'.txt',listaExportada(),'text/plain'); estHerr(tx('exportArch',TL.filter(t=>t.c).length))};

/* ---- Carga Tu Mazo: un mismo criterio de diseño para todas las cartas ---- */
let DESHACER=null;
function pintarEstilos(){
  const E=tx('ESTILOS'),v=$('estilosel').value;
  $('estilosel').innerHTML=Object.keys(E).filter(k=>k!=='espanol'||LANG==='es').map(k=>'<option value="'+k+'">'+esc(E[k])+'</option>').join('');
  $('estilosel').value=[...$('estilosel').options].some(o=>o.value===v)?v:'';
  $('estradios').innerHTML=[...$('estilosel').options].filter(o=>o.value).map(o=>'<label class="estr"><input type="radio" name="estr" value="'+esc(o.value)+'"'+(o.value===$('estilosel').value?' checked':'')+'><span>'+esc(o.text)+'</span></label>').join('');
}
document.querySelectorAll('#dacc details.dmenu').forEach(d=>d.addEventListener('keydown',e=>{if(!d.open)return; if(e.key==='Escape'){e.preventDefault(); d.open=false; d.querySelector('summary').focus(); return} if(d.id==='dexpmenu'&&(e.key==='ArrowDown'||e.key==='ArrowUp')){const B=[...d.querySelectorAll('.dexpi')],k=B.indexOf(document.activeElement); e.preventDefault(); B[(k+(e.key==='ArrowDown'?1:B.length-1)+B.length)%B.length].focus()}}));
document.querySelectorAll('#dacc details.dmenu').forEach(d=>d.addEventListener('toggle',()=>{if(d.open)setTimeout(()=>{const f=d.id==='dexpmenu'?d.querySelector('.dexpi'):(d.querySelector('.estr input:checked')||d.querySelector('.estr input')); if(f&&matchMedia('(hover:none)').matches===false&&document.activeElement===d.querySelector('summary')&&d.dataset.tecla)f.focus(); d.dataset.tecla=''},0)}));
document.querySelectorAll('#dacc details.dmenu>summary').forEach(s=>s.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')s.parentNode.dataset.tecla='1'}));
document.querySelectorAll('#dacc details.dmenu').forEach(d=>d.addEventListener('focusout',e=>{if(d.open&&e.relatedTarget&&!d.contains(e.relatedTarget)&&!matchMedia('(max-width:720px)').matches)d.open=false}));
document.querySelectorAll('#dacc details.dmenu').forEach(d=>d.addEventListener('click',e=>{if(e.target===d&&d.open){d.open=false; d.querySelector('summary').focus()}})); document.querySelectorAll('#dacc details.dmenu').forEach(d=>d.addEventListener('toggle',()=>{if(d.open)document.querySelectorAll('#dacc details.dmenu').forEach(o=>{if(o!==d)o.open=false}); document.body.classList.toggle('conhoja',!!document.querySelector('#dacc details.dmenu[open]'))}));
$('estradios').addEventListener('change',e=>{if(e.target.name==='estr')$('estilosel').value=e.target.value});
$('estilocan').onclick=()=>{$('destilomenu').open=false; $('destilomenu').querySelector('summary').focus()};
document.querySelectorAll('#dacc .dmx').forEach(b=>b.onclick=()=>{const d=b.closest('details'); d.open=false; d.querySelector('summary').focus()});
const masNueva=L=>L.reduce((a,p)=>!a||(p.released_at||'')>(a.released_at||'')?p:a,null);
function elegirPorEstilo(t,regla,cmd){
  const L=t.S.all;
  if(regla==='nueva')return masNueva(L);
  if(regla==='antigua')return L.reduce((a,p)=>!a||(p.released_at||'')<(a.released_at||'')?p:a,null);
  if(regla==='sinborde')return masNueva(L.filter(p=>p.border_color==='borderless'));
  if(regla==='setcmd')return cmd?L.find(p=>p.set===cmd.set)||null:null;
  if(regla==='lista')return t.orig||null;
  if(regla==='espanol'){const Les=esListaDe(fname(t.c)); if(!Les||!Les.length)return null; if(Les.some(p=>mismaImp(p,t.c)))return t.c;
    for(const e of [...Les].sort(fechaDesc)){const en=L.find(p=>mismaImp(p,e)); if(en)return en} return null}
  return null;
}
$('estiloap').onclick=()=>{
  const regla=$('estilosel').value; if(!regla){estHerr(tx('estiloElegir')); return}
  const cmdT=TL.find(t=>t.c&&/^(commander|comandante)\b/i.test(t.e.cat)),cmd=cmdT&&cmdT.c,antes=new Map(); let sin=0,pend=0;
  for(const t of TL){
    if(!t.c)continue; if(!t.S||t.state!=='done'){pend++; continue}
    if(regla==='setcmd'&&t===cmdT)continue;
    const p=elegirPorEstilo(t,regla,cmd); if(!p){sin++; continue}
    if(p.id===t.c.id)continue;
    antes.set(t,[t.c,t.soloEn]); elegirDelMenu(t,p);
  }
  DESHACER=antes.size?antes:null; $('estilodes').hidden=!DESHACER;
  estHerr(tx('estiloRes',antes.size,sin,pend)); guardarMazoLuego(); pintarStats(); $('destilomenu').open=false;
};
$('estilodes').onclick=()=>{
  if(!DESHACER)return; let n=0; for(const [t,[c,s]] of DESHACER)if(t.run===deckRun){t.soloEn=s; showPrint(t,c); n++}
  DESHACER=null; $('estilodes').hidden=true; estHerr(tx('estiloDes',n)); guardarMazoLuego();
};

/* ---- Carga Tu Mazo: carta en grande ---- */
let VISOR=null;
const grande=u=>u.replace('/normal/','/large/');
function visibles(){return TL.filter(t=>t.vista&&!t.el.hidden&&!t.el.closest('.dgrupo').hidden)}
function abrirVisor(t){
  VISOR=t; const v=t.vista,caras=carasDe(t);
  $('visornm').textContent=nombreVisto(v);
  $('visorimg').className='visorimg'+(caras.length>1?' dos':'');
  $('visorimg').innerHTML=caras.map(c=>'<img alt="'+esc(c.n)+'" src="'+esc(grande(c.u))+'" data-chica="'+esc(c.u)+'">').join('');
  $('visorimg').querySelectorAll('img').forEach(im=>im.onerror=()=>{if(im.src!==im.dataset.chica)im.src=im.dataset.chica});
  $('visorinfo').textContent=tx('visorInfo',v.set_name,(v.released_at||'').slice(0,4),v.collector_number,dsgn(t.c));
  const V=visibles(),i=V.indexOf(t); $('visorant').disabled=i<=0; $('visorsig').disabled=i<0||i>=V.length-1;
  if(!$('visor').open)$('visor').showModal();
}
function moverVisor(d){const V=visibles(),i=V.indexOf(VISOR); if(i>=0&&V[i+d])abrirVisor(V[i+d])}
$('dgrid').addEventListener('click',e=>{const c=e.target.closest('.caras'); if(!c)return; const t=c.closest('.tile')._t; if(t&&t.vista)abrirVisor(t)});
$('dgrid').addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return; const c=e.target.closest('.caras'); if(!c)return; e.preventDefault(); const t=c.closest('.tile')._t; if(t&&t.vista)abrirVisor(t)});
$('visorx').onclick=()=>$('visor').close();
$('visorant').onclick=()=>moverVisor(-1); $('visorsig').onclick=()=>moverVisor(1);
$('visor').addEventListener('click',e=>{if(e.target===$('visor'))$('visor').close()});   // clic en el fondo
$('visor').addEventListener('keydown',e=>{if(e.key==='ArrowLeft')moverVisor(-1); else if(e.key==='ArrowRight')moverVisor(1)});
$('visor').addEventListener('close',()=>{const t=VISOR; VISOR=null; if(t&&t.el.isConnected)t.el.querySelector('.caras').focus({preventScroll:true})});

