/* ---- Mi versión: la imagen propia de una carta (un archivo o una foto), guardada en este navegador ---- */
// Una por nombre de carta y por cara: se ve en todos los mazos que tengan esa carta. Va en su propia base de datos,
// así la limpieza diaria del caché de Scryfall no la borra.
const MIAS=new Map(); let MIAVER=0;
const MDB={db:null,
  open(){return this.db||(this.db=new Promise(ok=>{try{const r=indexedDB.open('mtg-mias',1); r.onupgradeneeded=()=>r.result.createObjectStore('img'); r.onsuccess=()=>ok(r.result); r.onerror=()=>ok(null)}catch(e){ok(null)}}))},
  async todo(){const d=await this.open(); if(!d)return []; return new Promise(ok=>{try{const out=[],c=d.transaction('img').objectStore('img').openCursor(); c.onsuccess=()=>{const x=c.result; if(!x)return ok(out); out.push([x.key,x.value]); x.continue()}; c.onerror=()=>ok(out)}catch(e){ok([])}})},
  async cambiar(f){const d=await this.open(); if(!d)throw new Error('db'); return new Promise((ok,ko)=>{try{const tr=d.transaction('img','readwrite'); f(tr.objectStore('img')); tr.oncomplete=()=>ok(); tr.onerror=tr.onabort=()=>ko(tr.error||new Error('db'))}catch(e){ko(e)}})},
  poner(k,v){return this.cambiar(o=>o.put(v,k))},
  quitar(k){return this.cambiar(o=>o.delete(k))}
};
const claveMia=t=>nkey(t.c?fname(t.c):t.e.name.split(' // ')[0]);
const miaDe=t=>{if(!MIAS.size||!t)return null; const m=MIAS.get(claveMia(t)); return m&&m.usar&&m.urls[0]?m:null};
function altaMia(k,v){const viejo=MIAS.get(k); if(viejo)viejo.urls.forEach(u=>u&&URL.revokeObjectURL(u)); MIAS.set(k,{...v,urls:v.caras.map(b=>b?URL.createObjectURL(b):null),ver:++MIAVER})}
function refrescarMia(k){TL.forEach(t=>{if(t.c&&claveMia(t)===k)showPrint(t,t.c)})}
function usarMia(t,si){
  const k=claveMia(t),m=MIAS.get(k); if(!m||m.usar===si)return; m.usar=si; m.ver=++MIAVER;
  MDB.poner(k,{caras:m.caras,usar:si,origen:m.origen,fecha:m.fecha}).catch(()=>{}); refrescarMia(k);
}
const opcionesMia=t=>{const m=MIAS.get(claveMia(t)); return (m?'<option value="mia">'+esc(tx('miOpcion'))+'</option>':'')+'<option value="miaedit">'+esc(m?tx('miCambiar'):tx('miNueva'))+'</option>'};
(async()=>{const L=await MDB.todo(); L.forEach(([k,v])=>{if(v&&Array.isArray(v.caras))altaMia(k,v)}); pintarRecordatorio(); if(L.length)TL.forEach(t=>{if(t.c&&MIAS.has(claveMia(t)))showPrint(t,t.c)})})();

// El diálogo: elegir la imagen, encontrar y enderezar la carta si es una foto, y ajustar el recuadro (proporción 63:88)
const RCARTA=63/88,MIV={t:null,cara:0,caras:[null,null],dobles:false,k:1};
function abrirMia(t){
  if(!t||!t.c)return; const m=MIAS.get(claveMia(t));
  Object.assign(MIV,{t,cara:0,caras:[null,null],dobles:caraUrls(t.vista||t.c).length>1});
  if(m)m.caras.forEach((b,i)=>{if(b)MIV.caras[i]={url:m.urls[i],origen:m.origen,modo:'libre',guardada:true}});
  $('mih').textContent=tx('miTitulo',nomCorto(t).split(' // ')[0]); $('mip').textContent=tx('miAyuda')+(MIV.dobles?tx('miAyudaDoble'):'');
  $('micaras').hidden=!MIV.dobles; $('miquitar').hidden=!m; $('miest').textContent=''; $('miest').dataset.t='';
  $('midlg').showModal(); pintarMiCara();
}
const fuenteMi=e=>e.modo==='enderezada'&&e.recta?e.recta:e.im;
const vistaMi=e=>e.im;
const dimsMi=e=>{const f=fuenteMi(e); return [f.naturalWidth||f.width,f.naturalHeight||f.height]};
function cajaInicial(e,llena){
  const [W,H]=dimsMi(e),f=llena?1:.86; let w=Math.min(W,H*RCARTA)*f; e.caja={x:(W-w)/2,y:(H-w/RCARTA)/2,w};
}
async function pintarMiCara(){
  const i=MIV.cara,e=MIV.caras[i];
  document.querySelectorAll('#micaras button').forEach(b=>{const k=+b.dataset.cara; b.setAttribute('aria-pressed',String(k===i)); b.querySelector('small').textContent=MIV.caras[k]?' · '+tx('miCaraLista'):''});
  $('miusar').disabled=!MIV.caras[0]||!MIV.caras.some(x=>x&&x.cambiada);
  if(e&&!e.im){try{e.im=await load(e.url)}catch(err){MIV.caras[i]=null; return pintarMiCara()} cajaInicial(e,true); if(MIV.caras[i]!==e)return}
  const nc=MIV.t?(i&&MIV.t.vista&&MIV.t.vista.card_faces&&MIV.t.vista.card_faces[1]?(MIV.t.vista.card_faces[1].printed_name||MIV.t.vista.card_faces[1].name):nomCorto(MIV.t).split(' // ')[0]):'';
  $('mivaciot').textContent=MIV.dobles?tx('miCaraN',i,nc):''; $('mivacios').textContent=tx('miSuelta',i);
  $('mivacio').hidden=!!e; $('micanvas').hidden=!e; const q=!!(e&&e.quad&&e.modo==='enderezada'); $('micaja').hidden=!e||q; $('miquad').toggleAttribute('hidden',!q); document.querySelectorAll('.miesq').forEach(b=>b.hidden=!q); if(!q)$('milupa').hidden=true;
  $('miasi').hidden=!e; $('mimodol').hidden=!(e&&e.quad); $('mimodo').checked=!!(e&&e.modo==='libre'); $('miasin').hidden=!(q&&e.manual); $('miesqayuda').hidden=!(q&&e.manual);
  $('mipie').textContent=MIV.dobles&&MIV.caras[0]&&i===1&&!e?tx('miFrenteListo'):'';
  if(e)dibujarMi();
}
function dibujarMi(){
  const e=MIV.caras[MIV.cara]; if(!e||!e.im)return;
  const cv=$('micanvas'),L=$('milienzo'),f=vistaMi(e),[W,H]=[f.naturalWidth||f.width,f.naturalHeight||f.height],maxW=Math.max(160,L.clientWidth-(e.quad&&e.modo==='enderezada'?36:0)),maxH=(innerWidth<=600?innerHeight*.4:Math.min(440,innerHeight*.55))-(e.quad&&e.modo==='enderezada'?36:0),k=Math.min(maxW/W,maxH/H),dpr=Math.min(2,devicePixelRatio||1);
  cv.width=Math.round(W*k*dpr); cv.height=Math.round(H*k*dpr); cv.style.width=Math.round(W*k)+'px'; cv.style.height=Math.round(H*k)+'px';
  const g=cv.getContext('2d'); g.imageSmoothingQuality='high'; g.drawImage(f,0,0,cv.width,cv.height); MIV.k=k; if(e.quad&&e.modo==='enderezada')pintarQuad(); else pintarCaja(); prevMi();
}
// Vista previa «Así queda» (63 × 88 mm)
function prevMi(){const e=MIV.caras[MIV.cara],cv=$('miprev'); if(!e||!cv)return; const g=cv.getContext('2d'),f=fuenteMi(e),c=e.caja; g.clearRect(0,0,cv.width,cv.height); if(!f||!c)return; g.imageSmoothingQuality='high'; try{g.drawImage(f,c.x,c.y,c.w,c.w/RCARTA,0,0,cv.width,cv.height)}catch(err){}}
// Cuatro esquinas sobre la foto original
function pintarQuad(){
  const e=MIV.caras[MIV.cara],cv=$('micanvas'),k=MIV.k,ox=cv.offsetLeft,oy=cv.offsetTop,[W,H]=[e.im.naturalWidth,e.im.naturalHeight],N=tx('miEsq');
  const sv=$('miquad'); sv.setAttribute('width',$('milienzo').clientWidth); sv.setAttribute('height',$('milienzo').clientHeight);
  sv.querySelector('polygon').setAttribute('points',e.quad.map(([x,y])=>(ox+x*k)+','+(oy+y*k)).join(' '));
  document.querySelectorAll('.miesq').forEach(b=>{const [x,y]=e.quad[+b.dataset.k]; b.style.left=(ox+x*k)+'px'; b.style.top=(oy+y*k)+'px'; b.setAttribute('aria-label',tx('miEsqA',N[+b.dataset.k],Math.round(100*x/W),Math.round(100*y/H)))});
}
let MIREC=0;
function moverEsq(i,x,y){const e=MIV.caras[MIV.cara],W=e.im.naturalWidth,H=e.im.naturalHeight; e.quad[i]=[Math.max(0,Math.min(W,x)),Math.max(0,Math.min(H,y))]; e.cambiada=true; $('miusar').disabled=!MIV.caras[0]; pintarQuad(); lupa(i);
  clearTimeout(MIREC); MIREC=setTimeout(()=>{try{e.recta=enderezar(e.im,e.quad); cajaInicial(e,true); prevMi()}catch(err){}},90)}
function lupa(i){const e=MIV.caras[MIV.cara],L=$('milupa'); if(!e||!e.quad){L.hidden=true; return} L.hidden=false; const g=L.getContext('2d'),[x,y]=e.quad[i],r=Math.max(e.im.naturalWidth,e.im.naturalHeight)*.05;
  g.clearRect(0,0,140,140); g.imageSmoothingQuality='high'; g.drawImage(e.im,x-r,y-r,2*r,2*r,0,0,140,140); g.strokeStyle='#d4a64a'; g.lineWidth=2; g.beginPath(); g.moveTo(70,52); g.lineTo(70,88); g.moveTo(52,70); g.lineTo(88,70); g.stroke()}
document.querySelectorAll('.miesq').forEach(b=>{
  const i=+b.dataset.k;
  b.addEventListener('pointerdown',ev=>{const e=MIV.caras[MIV.cara]; if(!e)return; ev.preventDefault(); b.focus(); b.setPointerCapture(ev.pointerId); const cv=$('micanvas').getBoundingClientRect();
    const mv=m=>moverEsq(i,(m.clientX-cv.left)/MIV.k,(m.clientY-cv.top)/MIV.k);
    const fin=()=>{b.removeEventListener('pointermove',mv); b.removeEventListener('pointerup',fin); b.removeEventListener('pointercancel',fin)};
    b.addEventListener('pointermove',mv); b.addEventListener('pointerup',fin); b.addEventListener('pointercancel',fin); lupa(i)});
  b.addEventListener('keydown',ev=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[ev.key]; if(!d)return; ev.preventDefault(); const e=MIV.caras[MIV.cara],p=(ev.shiftKey?10:1)/MIV.k,[x,y]=e.quad[i]; moverEsq(i,x+d[0]*p,y+d[1]*p)});
  b.addEventListener('focus',()=>lupa(i)); b.addEventListener('blur',()=>{setTimeout(()=>{if(!document.activeElement||!document.activeElement.classList.contains('miesq'))$('milupa').hidden=true},0)});
});
// Soltar una imagen sobre el recuadro
$('milienzo').addEventListener('dragover',e=>{e.preventDefault(); $('milienzo').classList.add('suelta')});
$('milienzo').addEventListener('dragleave',()=>$('milienzo').classList.remove('suelta'));
$('milienzo').addEventListener('drop',e=>{e.preventDefault(); $('milienzo').classList.remove('suelta'); const f=e.dataTransfer&&e.dataTransfer.files[0]; if(f)cargarMiArchivo(f,'archivo')});
function pintarCaja(){
  const e=MIV.caras[MIV.cara],c=e.caja,cv=$('micanvas'),b=$('micaja'),k=MIV.k; prevMi();
  Object.assign(b.style,{left:(cv.offsetLeft+c.x*k)+'px',top:(cv.offsetTop+c.y*k)+'px',width:(c.w*k)+'px',height:(c.w/RCARTA*k)+'px'});
}
function moverCaja(dx,dy,dw){
  const e=MIV.caras[MIV.cara],[W,H]=dimsMi(e),c=e.caja,min=Math.min(W,H*RCARTA)*.15; if(e.modo==='enderezada'&&e.quad)return;
  c.w=Math.max(min,Math.min(c.w+dw,W-c.x,(H-c.y)*RCARTA));
  c.x=Math.max(0,Math.min(W-c.w,c.x+dx)); c.y=Math.max(0,Math.min(H-c.w/RCARTA,c.y+dy)); e.cambiada=true; pintarCaja(); $('miusar').disabled=!MIV.caras[0];
}
async function cargarMiArchivo(f,origen){
  if(!f)return; const i=MIV.cara,url=URL.createObjectURL(f); $('miest').textContent=tx('miBuscando');
  let im; try{im=await load(url)}catch(err){URL.revokeObjectURL(url); $('miest').textContent=tx('miErrFormato'); return}
  const W=im.naturalWidth,H=im.naturalHeight,e={im,url,origen,cambiada:true,nueva:true}; let nota;
  // deja pintar el aviso antes de buscar la carta
  await new Promise(r=>setTimeout(r,30));
  if(Math.abs(Math.log(H/W/(1/RCARTA)))<.03){e.modo='libre'; nota=tx('miEscaneo')}
  else{let d=null; try{d=detectarCarta(im)[0]}catch(err){} if(d&&!(d.sc>=1))d=null;   // por debajo de 1 aparece también en fotos sin carta (mesa lisa, ruido)
    if(d)e.quad=girar(d.q,d.acostada?3:0); else{let w=Math.min(W,H*RCARTA)*.7,h=w/RCARTA,x0=(W-w)/2,y0=(H-h)/2; e.quad=[[x0,y0],[x0+w,y0],[x0+w,y0+h],[x0,y0+h]]; e.manual=true}
    try{e.recta=enderezar(im,e.quad)}catch(err){e.recta=null} e.modo=e.recta?'enderezada':'libre'; nota=tx(d?'miEnderezada':'miSinBordes')}
  const viejo=MIV.caras[i]; if(viejo&&viejo.nueva)URL.revokeObjectURL(viejo.url);
  MIV.caras[i]=e; cajaInicial(e,e.modo==='enderezada'||nota===tx('miEscaneo')); $('miest').textContent=nota; $('miest').dataset.t=e.manual?'aviso':'ok'; pintarMiCara();
}
function recortarMi(e){
  // 63 × 88 mm a 300 ppp
  const c=e.caja,cv=document.createElement('canvas'); cv.width=744; cv.height=1039;
  const g=cv.getContext('2d'); g.imageSmoothingQuality='high'; g.drawImage(fuenteMi(e),c.x,c.y,c.w,c.w/RCARTA,0,0,cv.width,cv.height);
  return new Promise(r=>cv.toBlob(r,'image/jpeg',.9));
}
async function guardarMia(){
  const t=MIV.t,k=claveMia(t),prev=MIAS.get(k),caras=[0,1].map(i=>prev&&prev.caras[i]||null);
  for(let i=0;i<2;i++){const e=MIV.caras[i]; if(e&&e.cambiada&&e.im)caras[i]=await recortarMi(e)}
  if(!caras[0]){$('miest').textContent=tx('miFalta'); return}
  const nueva=MIV.caras.find(e=>e&&e.nueva),v={caras:MIV.dobles?caras:[caras[0]],usar:true,origen:nueva?nueva.origen:prev?prev.origen:'archivo',fecha:Date.now()};
  try{await MDB.poner(k,v)}catch(err){$('miest').textContent=tx('miErrGuardar'); return}
  altaMia(k,v); refrescarMia(k); $('midlg').close(); pedirPersistencia(); pintarRecordatorio();
}
async function quitarMia(){
  const k=claveMia(MIV.t),m=MIAS.get(k); try{await MDB.quitar(k)}catch(err){$('miest').textContent=tx('miErrGuardar'); return}
  if(m)m.urls.forEach(u=>u&&URL.revokeObjectURL(u)); MIAS.delete(k); refrescarMia(k); $('midlg').close();
}
$('miarchb').onclick=()=>$('miarch').click(); $('mifotob').onclick=()=>$('mifoto').click();
$('miarch').onchange=e=>{cargarMiArchivo(e.target.files[0],'archivo'); e.target.value=''};
$('mifoto').onchange=e=>{cargarMiArchivo(e.target.files[0],'foto'); e.target.value=''};
$('micaras').onclick=e=>{const b=e.target.closest('button[data-cara]'); if(b){MIV.cara=+b.dataset.cara; $('miest').textContent=''; pintarMiCara()}};
$('mimodo').onchange=()=>{const e=MIV.caras[MIV.cara]; if(!e||!e.quad)return; e.modo=$('mimodo').checked?'libre':'enderezada'; if(e.modo==='enderezada'&&!e.recta){try{e.recta=enderezar(e.im,e.quad)}catch(err){}} cajaInicial(e,e.modo==='enderezada'); e.cambiada=true; pintarMiCara()};
$('miusar').onclick=guardarMia; $('miquitar').onclick=quitarMia;
$('mix').onclick=$('micancelar').onclick=()=>$('midlg').close();
$('midlg').addEventListener('close',()=>{clearTimeout(MIREC); $('milupa').hidden=true; if($('midlg').open)return; MIV.caras.forEach(e=>{if(e&&e.nueva)URL.revokeObjectURL(e.url)}); const t=MIV.t; MIV.t=null; MIV.caras=[null,null]; if(t&&t.el.isConnected)t.sel.focus({preventScroll:true})});
addEventListener('resize',()=>{if($('midlg').open)dibujarMi()});
// Recuadro: se arrastra (o se agranda desde la esquina) con el mouse o el dedo, y con el teclado
$('micaja').addEventListener('pointerdown',ev=>{
  const e=MIV.caras[MIV.cara]; if(!e)return; ev.preventDefault(); const b=$('micaja'),tir=ev.target.classList.contains('mitir'),x0=ev.clientX,y0=ev.clientY,c0={...e.caja}; b.setPointerCapture(ev.pointerId);
  const mv=m=>{const dx=(m.clientX-x0)/MIV.k,dy=(m.clientY-y0)/MIV.k; e.caja={...c0}; if(tir)moverCaja(0,0,Math.max(dx,dy*RCARTA)); else moverCaja(dx,dy,0)};
  const fin=()=>{b.removeEventListener('pointermove',mv); b.removeEventListener('pointerup',fin); b.removeEventListener('pointercancel',fin)};
  b.addEventListener('pointermove',mv); b.addEventListener('pointerup',fin); b.addEventListener('pointercancel',fin);
});
$('micaja').addEventListener('keydown',ev=>{
  const e=MIV.caras[MIV.cara],d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[ev.key]; if(!e||!d)return; ev.preventDefault();
  const [W]=dimsMi(e),p=W*.02; if(ev.shiftKey)moverCaja(0,0,(d[0]||-d[1])*p); else moverCaja(d[0]*p,d[1]*p,0);
});

