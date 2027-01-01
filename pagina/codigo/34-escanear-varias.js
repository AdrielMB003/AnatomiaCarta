/* ---- Escanear varias cartas seguidas ----
   La cámara queda abierta: cada disparo entra en una cola y se lee mientras se encuadra la próxima. Al terminar se revisa todo junto y recién ahí
   se suma a la colección o al intercambio. SER.L: [{est:'lee'|'ok'|'duda', url: la foto, ops: nombres posibles, x: la tarjeta}] */
const serOks=()=>SER.L.filter(i=>i.est==='ok'),serX=()=>serOks().map(i=>i.x);
function serModo(on){SER.on=on; document.querySelectorAll('.sermodo button').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.m==='1')===on))); if(on&&TQ.espera)SER.dest=TQ.espera; serPintarCam()}
document.querySelector('.sermodo').onclick=e=>{const b=e.target.closest('button'); if(b)serModo(b.dataset.m==='1')};
function serPintarCam(){
  const n=SER.L.reduce((a,i)=>a+(i.est==='ok'?i.x.q:1),0); $('serbar').hidden=!SER.on||!SER.L.length; $('camayuda').textContent=tx(SER.on?'serAyuda':'camAyuda'); $('camx').textContent=SER.on&&n?tx('serListo',n):tx('cancelar'); $('camx').classList.toggle('listo',!!(SER.on&&n));
  $('serch').innerHTML=SER.L.slice(-6).reverse().map(i=>'<li class="'+i.est+'"><img src="'+esc(i.est==='ok'&&i.x.img||i.url)+'" alt=""><span><b>'+esc(i.est==='ok'?i.x.v+(i.x.q>1?' ×'+i.x.q:''):tx(i.est==='lee'?'serLee':'serNoLeida'))+'</b>'+(i.est==='ok'?'<small>'+esc(colPrecio(i.x)?plata(colPrecio(i.x)):tx('sinPrecioT'))+'</small>':'')+'</span></li>').join('')}
function serSumar(f,guia){SER.L.push({est:'lee',url:URL.createObjectURL(f),f,guia,ops:[]}); serPintar(); serLeer()}
async function serLeer(){
  if(SER.lee)return; SER.lee=true; medirUso('escanear-varias');
  for(let i;i=SER.L.find(i=>i.est==='lee');){let hecho=false; const f=i.f; i.f=null;
    try{await leerFoto(f,i.guia,{url:i.url,duda(ops){hecho=true; i.est='duda'; i.ops=ops},async carta(c,av){await serCarta(i,c,!av||av.tipo!=='leido',!av||av.tipo!=='leido'||av.visual); hecho=true}})}catch(e){}
    if(!hecho){i.est='duda'; i.ops=[]} serPintar()}
  SER.lee=false}
async function serCarta(i,c,segura,exacta){   // segura: la edición se leyó de la línea de colección; exacta: se reconoció por la imagen
  const p=await tqElegir(c,exacta),x={n:p.name,v:c.lang==='es'?nombreVisto(c):colEs(p.name),q:1,foil:false,a:Date.now(),seg:segura?1:0}; tqPoner(x,p);
  const ya=serX().find(y=>y.set===x.set&&y.num===x.num&&y.foil===x.foil); if(ya&&SER.L.includes(i)){ya.q++; serQuitar(i); return} i.x=x; i.est='ok'}
const serQuitar=i=>{const k=SER.L.indexOf(i); if(k>=0)SER.L.splice(k,1); URL.revokeObjectURL(i.url)};
function serPintar(){serPintarCam(); if(!$('serdlg').open)return;
  const O=serX(),n=O.reduce((a,x)=>a+x.q,0),T=O.reduce((a,x)=>a+x.q*colPrecio(x),0),l=SER.L.filter(i=>i.est==='lee').length,D=SER.L.filter(i=>i.est==='duda'),U=$('sers'),act=document.activeElement,esc0=act&&act.matches&&act.matches('.serin')?[act.closest('li').dataset.s,act.value]:null,vals=new Map([...U.querySelectorAll('.serin')].map(e=>[e.closest('li').dataset.s,e.value]));
  SER.L.forEach(i=>i.k=i.k||++SER.n); $('serres').textContent=tx('serRes',n,l,D.length); $('sertot').innerHTML=T?esc(plata(T))+(tasa()?'<small>USD '+numP(T)+'</small>':''):''; $('sernota').hidden=!SER.L.length;
  U.innerHTML=!SER.L.length?'<li class="tqnada">'+esc(tx('serVacia'))+'</li>':D.map(i=>'<li class="serdu" data-s="'+i.k+'"><img src="'+esc(i.url)+'" alt="" width="72" height="100"><div class="tqm"><b>'+esc(tx('serNo'))+'</b><small>'+esc(tx(i.ops.length?'serNoD':'serNoD2'))+'</small>'+(i.ops.length?'<div class="serops">'+i.ops.map(o=>'<button type="button" data-o="'+esc(o)+'">'+esc(o)+'</button>').join('')+'</div>':'')+'<form class="serfo"><input type="text" class="serin" autocomplete="off" aria-label="'+esc(tx('serEsc'))+'" placeholder="'+esc(tx('serEsc'))+'" value="'+esc(vals.get(String(i.k))||'')+'"><button>'+esc(tx('serOk'))+'</button></form></div><button type="button" class="tqqu" aria-label="'+esc(tx('tqQuitar',tx('serNo')))+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></li>').join('')
    +SER.L.filter(i=>i.est==='lee').map(i=>'<li class="serle"><img src="'+esc(i.url)+'" alt="" width="52" height="72"><div class="tqm"><b>'+esc(tx('serLee'))+'</b></div></li>').join('')+O.map((x,i)=>colFila(x,i,{duda:!x.seg,foto:serOks()[i].url})).reverse().join('');
  U.classList.toggle('vacia',!SER.L.length); if(esc0){const e=U.querySelector('li[data-s="'+esc0[0]+'"] .serin'); if(e)e.focus({preventScroll:true})}
  document.querySelectorAll('.seracc button').forEach(b=>{b.hidden=!!SER.dest&&b.dataset.d!==SER.dest; b.disabled=!O.length||l>0; b.classList.toggle('alt',!SER.dest&&b.dataset.d!=='c')})}
function abrirSer(){if(!$('serdlg').open)$('serdlg').showModal(); cargarNombres().catch(()=>{}); serPintar()}
function serCerroCam(){if(!SER.on)return; const falla=SER.falla; SER.falla=false; SER.on=false; TQ.espera=null; tqBarras();
  if(SER.L.length||falla){abrirSer(); if(falla)$('serres').textContent=tx('serSinCam')} else serVolver('')}
function serVolver(t){const d=SER.dest; SER.dest=''; if(d==='c'){abrirCol(); colAviso(t)} else if(d){abrirTrueque(); if(t)$('tqm'+d).textContent=t}}   // a la ventana desde donde se empezó
document.querySelector('.seracc').onclick=e=>{const b=e.target.closest('button[data-d]'); if(!b)return; const d=b.dataset.d,O=serX(),n=O.reduce((a,x)=>a+x.q,0); if(!n)return;
  const limpia=x=>{const y={...x}; delete y.seg; delete y.abre; return y};
  if(d==='c'){COL.antes=colFoto(); O.forEach(x=>{const ya=COL.L.find(y=>y.set===x.set&&y.num===x.num&&y.foil===x.foil); if(ya){ya.q=Math.min(9999,ya.q+x.q); ya.a=x.a} else COL.L.push(limpia(x))}); if(!COL.t)COL.t=Date.now(); if(!colGuardar()){COL.L=COL.antes; COL.antes=null; return} colPersistir(); colCambio()}
  else{O.forEach(x=>{const ya=TQ[d].find(y=>y.n===x.n&&y.set===x.set&&y.num===x.num&&y.foil===x.foil&&y.man===null); if(ya)ya.q=Math.min(99,ya.q+x.q); else TQ[d].unshift({...limpia(x),q:Math.min(99,x.q),man:null})}); if(!TQ.t)TQ.t=Date.now(); TQ.antes=null; tqGuardar()}
  serOks().forEach(serQuitar); const q=SER.L.length,t=tx('serSumo',n,q); if(q){serPintar(); $('serres').textContent=t} else{SER.hecho=true; $('serdlg').close(); SER.dest=d; serVolver(t)}};
$('serx').onclick=()=>$('serdlg').close(); $('serdlg').addEventListener('close',()=>{if(SER.hecho){SER.hecho=false; return} if(SER.calla){SER.calla=false; return} if(SER.L.length)aviso2(tx('serQueda')); serVolver('')});
$('sercam').onclick=()=>{if(!camSoportada()){$('serfot').click(); return} SER.sigue=true; SER.calla=true; $('serdlg').close(); abrirCamara()};
$('serfotb').onclick=()=>$('serfot').click(); $('colif2').onclick=()=>{SER.dest='c'; $('colimp').close(); abrirSer(); $('serfot').click()};
$('serfot').onchange=()=>{const F=[...$('serfot').files].slice(0,60); $('serfot').value=''; F.forEach(f=>serSumar(f,null))};
colTarjetas($('sers'),{L:serX,quitarSolo(x){serQuitar(SER.L.find(i=>i.x===x))},cambio:serPintar,aviso:t=>{$('serres').textContent=t},quitar(x){serQuitar(SER.L.find(i=>i.x===x)); serPintar()}});
{const U=$('sers'),de=e=>{const li=e.target.closest('li[data-s]'); return li&&SER.L.find(i=>String(i.k)===li.dataset.s)};
  const usar=async(i,t)=>{const li=U.querySelector('li[data-s="'+i.k+'"]'),m=li.querySelector('small'); m.textContent=tx('tqBusc'); try{const c=await find(t); if(!c)throw 0; await serCarta(i,c,false,false); serPintar()}catch(e){m.textContent=RED.caida?tx('tqRed'):tx('tqNo',t)}};
  U.addEventListener('click',e=>{const i=de(e),b=e.target.closest('button'); if(!i||!b)return; if(b.dataset.o)usar(i,b.dataset.o); else if(b.matches('.tqqu')){serQuitar(i); serPintar()}});
  U.addEventListener('submit',e=>{e.preventDefault(); const i=de(e),t=e.target.querySelector('.serin').value.trim(); if(i&&t)usar(i,t)})}
