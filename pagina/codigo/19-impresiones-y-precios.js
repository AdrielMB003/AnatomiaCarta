/* ---- Pantalla «Impresiones y precios»: abrir, volver, «La que ves» y la lista del costado ---- */
const IMPV={on:false,nom:'',en:'',sigue:false,retomar:false};
// Mientras llega la carta buscada, «Impresiones y precios» se atenúa y avisa que está cargando
function cambiandoImp(si){const v=$('impv'); if(!v)return; v.classList.toggle('cambiando',si); v.setAttribute('aria-busy',si?'true':'false')}
function pintarIvLado(M,pr,usd,nFil){
  if(!actual)return; const c=actual.c,v=actual.vista||c,cur=PR[CMP.cur]||v;
  // cabecera
  const nom=IMPV.nom||nombreVisto(v)||c.name,en=IMPV.en||fname(c);
  $('ivnom').textContent=nom; $('iven').textContent=LANG==='es'?(actual.vEs===null&&c.lang!=='es'?tx('sinVersionEs'):en&&en!==nom?tx('enIngles',en):''):'';
  const u0=img0(cur)||img0(v)||''; $('ivmini').innerHTML=u0?'<img src="'+esc(u0.replace('/normal/','/small/'))+'" alt="">':'';
  $('ivcuenta').textContent=GAL.f==='es'&&!nFil?tx('ningunaEs'):GAL.f==='foil'&&!nFil?tx('ningunaFoil'):tx('nImp',PR.length);
  // «La que ves»
  const fs=cur.card_faces&&cur.card_faces[1]&&cur.card_faces[1].image_uris?[img0(cur),cur.card_faces[1].image_uris.normal]:[img0(cur)];
  const y=(cur.released_at||'').slice(0,4);
  if(!$('ivnota')){const n=document.createElement('p'); n.className='fnota ivnota'; n.id='ivnota'; $('precio').after(n)} $('ivnota').textContent=tx('ivNota');
  $('ivvesc').innerHTML='<div class="ivth'+(fs.length>1?' dos':'')+'">'+fs.map((u,k)=>'<figure'+(k===0&&esBatalla(cur)?' class="apa"':'')+'><span class="ivimg"><img src="'+esc(String(u||'').replace('/normal/','/small/'))+'" alt=""></span>'+(fs.length>1?'<figcaption>'+esc(tx(k?'dorso':'frente'))+'</figcaption>':'')+'</figure>').join('')+'</div>'
    +'<div class="ivvt"><b>'+esc(cur.set_name)+'</b><span>'+esc(y+' · #'+cur.collector_number+' · '+(tx('RAR')[cur.rarity]||cur.rarity||''))+'</span></div>';
  // las más antiguas (por fecha) o las más buscadas (por precio)
  const fo=p=>+(pr(p).usd_foil||0),fecha=(a,b)=>(a.p.released_at||'').localeCompare(b.p.released_at||''),num=v=>(+v).toLocaleString(LANG,{minimumFractionDigits:2,maximumFractionDigits:2});
  const modo=GAL.f==='baratas'&&M?'caro':GAL.f==='foil'&&M?'foil':GAL.f==='es'?'es':'viejo',caro=modo==='caro'||modo==='foil',L=PR.map((p,i)=>({p,i}));
  const T=modo==='caro'?L.filter(x=>usd(x.p)>0).sort((a,b)=>usd(b.p)-usd(a.p)).slice(0,4)
    :modo==='foil'?L.filter(x=>fo(x.p)>0).sort((a,b)=>fo(b.p)-fo(a.p)).slice(0,4)
    :modo==='es'?L.filter(x=>esEs(x.p)).sort(fecha).slice(0,4):L.slice().sort(fecha).slice(0,4);
  const box=$('ivtop'); box.hidden=!T.length||(modo==='viejo'&&PR.length<=4); if(box.hidden){box.innerHTML=''; return}
  const prim=(PR.slice().sort((a,b)=>(a.released_at||'').localeCompare(b.released_at||''))[0]||{}).released_at||'';
  const TIT={caro:['masBuscadas','masBuscadasN'],foil:['foilBuscadas','foilBuscadasN'],es:['antiguasEs','antiguasEsN'],viejo:['masAntiguas','masAntiguasN']}[modo];
  box.innerHTML='<h3>'+esc(tx(TIT[0]))+'</h3><ul>'+T.map(({p,i})=>{const v=modo==='foil'?plata(fo(p))+' '+tx('prFoil'):M?(listaPr(pr(p))[0]||'—'):'';
      return '<li><button type="button" data-k="'+i+'"'+(i===CMP.cur?' aria-current="true"':'')+'><img src="'+esc((img0(p)||'').replace('/normal/','/small/'))+'" alt="" loading="lazy"><span><b>'+esc(p.set_name)+'</b><small>'+esc((p.released_at||'').slice(0,4)+' · #'+p.collector_number)+'</small></span>'+(v?'<em>'+esc(v)+'</em>':'<i class="fgris"></i>')+'</button></li>'}).join('')+'</ul>'
    +'<p class="fnota">'+esc(modo==='viejo'?tx('masAntiguasN',prim.slice(0,4)):tx(TIT[1]))+'</p>';
  box.querySelectorAll('button[data-k]').forEach(b=>b.onclick=()=>{const s=$('dpr'); if(!s)return; s.value=b.dataset.k; s.dispatchEvent(new Event('change'))});
}
function abrirImpv(){
  if(!actual)return; medirUso('impresiones-y-precios'); IMPV.on=true; IMPV.nom=$('nm').textContent.trim().split(' // ')[0]; IMPV.en=fname(actual.c); $('p1').classList.add('vimp'); document.body.classList.add('envimp'); if(GAL.fde!==oid(actual.c))GAL.fprev=GAL.f!=='nuevas'&&GAL.f!=='baratas'; $('impv').hidden=false; GAL.n=0;
  precios(actual.c); preciosResto(actual.c); pintarGaleria(); pintarPrecio(actual.c,actual.vista,run);
  scrollTo({top:0}); $('impvH').focus({preventScroll:true});
}
function salirImpv(foco){
  if(!IMPV.on)return; cerrarIvBusca(); IMPV.on=false; $('p1').classList.remove('vimp'); document.body.classList.remove('envimp'); $('impv').hidden=true;
  if(foco){$('fimp').scrollIntoView({block:'start'}); $('fvertodas').focus({preventScroll:true})}
}
// «Buscar otra carta»: el mismo buscador de siempre se muestra en la barra de arriba
function abrirIvBusca(){const B=document.querySelector('.barfila .bar')||document.querySelector('#ivbusca .bar'); if(!B)return; $('ivbusca').appendChild(B); $('impv').classList.add('buscando'); $('ivcancel').hidden=false; $('q').focus(); $('q').select()}
function cerrarIvBusca(){if(!$('impv').classList.contains('buscando'))return; const B=document.querySelector('#ivbusca .bar'); if(B)document.querySelector('.barfila').prepend(B); $('impv').classList.remove('buscando'); $('ivcancel').hidden=true}
$('ivvolver').onclick=()=>salirImpv(true);
$('ivbuscar').onclick=abrirIvBusca;
$('ivcancel').onclick=()=>{cerrarIvBusca(); $('ivbuscar').focus()};
document.addEventListener('keydown',e=>{if(!IMPV.on)return;
  if(e.key==='/'&&!e.target.closest('input,textarea,select,[contenteditable]')){e.preventDefault(); abrirIvBusca()}
  else if(e.key==='Escape'&&$('impv').classList.contains('buscando')&&!document.querySelector('#ivbusca [role=listbox]:not([hidden]) [role=option]')){cerrarIvBusca(); $('ivbuscar').focus()}});

