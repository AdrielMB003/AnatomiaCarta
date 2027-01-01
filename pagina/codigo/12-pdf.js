/* ---- PDF para imprimir ----
   Todo se mide en mm desde la esquina superior izquierda de la hoja. Las cartas van centradas, con al menos 5 mm de margen;
   el ajuste de escala agranda o achica cartas, separación y regla (no la hoja). El PDF se arma en el navegador con pdf-lib,
   que se descarga solo al usarlo; las imágenes son las que se ven en el mazo, en tamaño grande de Scryfall. */
const HOJAS=[['A4',210,297],['A3',297,420],['A3+',329,483],['Carta',215.9,279.4],['Oficio',216,340],['Legal',215.9,355.6],['Tabloide',279.4,431.8]];
const TAMS={mtg:[63,88],poker:[63.5,88.9]},MARGEN=5;
const fmtMm=x=>String(+(+x).toFixed(1)).replace('.',LANG==='es'?',':'.');
const fmtMB=x=>x>=10?String(Math.round(x)):fmtMm(Math.max(.1,x));
const tamImg=(u,cal)=>cal==='png'?u.replace('/normal/','/png/').replace(/\.jpg(\?|$)/,'.png$1'):u.replace('/normal/','/large/');
const aWin=s=>String(s).normalize('NFC').replace(/[^\x20-\x7E\xA0-\xFF‘’“”–—…•€]/g,'');   // la letra del PDF solo tiene caracteres latinos
let PDFJOB=0,PDFVIVO=false,PDFULT=null,VPAG=0,OPCCARGADAS=false;
const hojaElegida=()=>HOJAS.find(h=>h[0]===$('pdfhoja').value)||HOJAS[0];

/* Opciones del panel; se recuerdan entre visitas */
const GUARDA=['pdfhoja','pdftam','pdfesc','pdfsep','pdfmarcas','pdfregla','pdfbasicas','pdfcant','pdforden','pdfdobles','pdfcal','pdfgris'];
function opcPdf(){
  const esc=Math.min(102,Math.max(98,parseFloat(String($('pdfesc').value).replace(',','.'))||100))/100,[cw0,ch0]=TAMS[$('pdftam').value]||TAMS.mtg,sep=+$('pdfsep').value||0;
  return {hoja:hojaElegida(),esc,cw0,ch0,cw:cw0*esc,ch:ch0*esc,g:sep*esc,b:sep/2*esc,bImg:sep/2,sep,
    marcas:$('pdfmarcas').value,regla:$('pdfregla').checked,modo:(document.querySelector('input[name=pdfmodo]:checked')||{}).value||'grupos',
    basicas:$('pdfbasicas').checked,cant:$('pdfcant').checked,orden:$('pdforden').value,dobles:$('pdfdobles').value,cal:$('pdfcal').value,gris:$('pdfgris').checked};
}
function guardarOpc(){const o={}; GUARDA.forEach(id=>{const e=$(id); o[id]=e.type==='checkbox'?e.checked:e.value}); LS.set('mtg-imp',JSON.stringify(o))}
function cargarOpc(){
  let o={}; try{o=JSON.parse(LS.get('mtg-imp')||'{}')||{}}catch(e){}
  GUARDA.forEach(id=>{if(!(id in o)||id==='pdfhoja')return; const e=$(id); if(e.type==='checkbox')e.checked=!!o[id]; else e.value=o[id]});
  return o.pdfhoja||LS.get('mtg-hoja')||(LANG==='en'?'Carta':'A4');
}

/* Disposición: orientación con más cartas, posición de cada lugar, largo de las marcas y la banda de la regla */
function maqueta(o,hoja=o.hoja){
  const [,W0,H0]=hoja,fit=(w,h)=>({c:Math.max(0,Math.floor((w-2*MARGEN+o.g)/(o.cw+o.g))),r:Math.max(0,Math.floor((h-2*MARGEN+o.g)/(o.ch+o.g)))});
  const v=fit(W0,H0),hz=fit(H0,W0),P=hz.c*hz.r>v.c*v.r?{W:H0,H:W0,c:hz.c,r:hz.r}:{W:W0,H:H0,c:v.c,r:v.r};
  P.porHoja=P.c*P.r; P.gw=P.c*o.cw+(P.c-1)*o.g; P.gh=P.r*o.ch+(P.r-1)*o.g; P.ox=(P.W-P.gw)/2; P.oy=(P.H-P.gh)/2; P.apaisada=P.W>P.H;
  P.x=col=>P.ox+col*(o.cw+o.g); P.y=row=>P.oy+row*(o.ch+o.g);
  const enMargen=o.marcas==='margen';
  P.L=enMargen?Math.max(0,Math.min(o.regla?2.5:4,Math.min(P.ox,P.oy)-o.b-1.5)):0;
  P.banda=null;
  if(o.regla){   // en el margen más ancho; la línea queda después de las marcas y el texto deja 2,5 mm para el borde que la impresora no imprime
    const lado=P.oy>=P.ox?'abajo':'izq',prof=lado==='abajo'?P.oy:P.ox,vR=o.b+1+P.L+2.5;
    if(prof>=vR+1+2.3+2.5)P.banda={lado,vR,u0:Math.max(lado==='abajo'?P.ox:P.oy,8)};
  }
  return P;
}

/* Qué cartas y en qué orden */
const caraUrls=v=>{const F=carasImg(v); return F.length>1?F.map(f=>({u:f.img,n:f.n})):[{u:img0(v),n:nombreVisto(v)}]};
// Caras de una tarjeta del mazo, con la imagen propia («Mi versión») en lugar de la impresión cuando la hay
const carasDe=t=>{const C=caraUrls(t.vista),m=miaDe(t); return m?C.map((c,i)=>m.urls[i]?{u:m.urls[i],n:c.n}:c):C};
const esBasica=t=>{const tl=(t.c&&t.c.type_line)||''; return GRANDES(t.c?fname(t.c):t.e.name)||/\bBasic\b/.test(tl)&&/\bLand\b/.test(tl)};
const TIPOS=['Creature','Planeswalker','Battle','Instant','Sorcery','Artifact','Enchantment','Land'];
function rangoTipo(t){if(esBasica(t))return 99; const tl=((t.c&&t.c.type_line)||'').split(' // ')[0],i=TIPOS.findIndex(x=>new RegExp('\\b'+x+'\\b').test(tl)); return i<0?TIPOS.length:i}
function listaPdf(o){
  const sel=new Set([...document.querySelectorAll('#pdfgrupos input:checked')].map(i=>i.value));
  let T=TL.filter(t=>o.modo==='elegidas'?t.imp:sel.has(t.e.grupo)&&!(o.basicas&&esBasica(t)));
  const ok=t=>t.vista&&carasDe(t)[0].u,fuera=T.filter(t=>!ok(t)).length; T=T.filter(ok);
  if(o.orden==='nombre'){const col=new Intl.Collator(LANG,{sensitivity:'base'}); T=[...T].sort((a,b)=>col.compare(nombreVisto(a.vista),nombreVisto(b.vista)))}
  else if(o.orden==='tipo')T=T.map((t,i)=>[t,i]).sort((a,b)=>rangoTipo(a[0])-rangoTipo(b[0])||a[1]-b[1]).map(x=>x[0]);
  const simples=[],pares=[]; let cartas=0;
  for(const t of T){
    const F=carasDe(t),q=o.cant?t.e.q:1; cartas+=q;
    for(let k=0;k<q;k++){if(F.length>1&&o.dobles==='detras'){pares.push(F.slice(0,2)); simples.push(...F.slice(2))} else simples.push(...F)}
  }
  return {simples,pares,cartas,fuera,caras:simples.length+pares.length*2};
}
// Hojas: primero las de una sola cara; después, por cada hoja de frentes, su dorso con las columnas en espejo
function paginasPdf(L,P){
  const pg=[],n=P.porHoja; if(!n)return pg;
  for(let i=0;i<L.simples.length;i+=n)pg.push({tipo:'simple',slots:L.simples.slice(i,i+n).map((c,k)=>({k,c}))});
  for(let i=0;i<L.pares.length;i+=n){
    const lote=L.pares.slice(i,i+n),fr=pg.length+1;
    pg.push({tipo:'frente',slots:lote.map((F,k)=>({k,c:F[0]}))});
    pg.push({tipo:'dorso',de:fr,slots:lote.map((F,k)=>({k:Math.floor(k/P.c)*P.c+(P.c-1-k%P.c),c:F[1]}))});
  }
  return pg;
}
const urlsDe=L=>[...new Set([...L.simples,...L.pares.flat()].map(c=>c.u))];
// Peso aproximado por imagen, medido: JPG grande sin tocar 0,17 MB; vuelta a comprimir (sangrado o grises) 0,22 MB; 300 ppp 0,28 MB
const estimarMB=(n,o)=>n*(o.cal==='png'?.28:o.bImg||o.gris?.22:.17)*(o.gris?.8:1)+.05;
function nombreMazo(){return TL.filter(t=>/^(commander|comandante)\b/i.test(t.e.cat)).slice(0,2).map(t=>t.vista?nombreVisto(t.vista):t.e.name)}
function nombreArchivo(o){
  const cmd=TL.filter(t=>/^(commander|comandante)\b/i.test(t.e.cat)).slice(0,2).map(t=>t.e.name.split(' // ')[0]).join('+')||tx('pdfMazo');
  const base=cmd.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z0-9+]+/g,'_').replace(/^_+|_+$/g,'').slice(0,60)||'mazo';
  return base+'_'+o.hoja[0].replace('+','mas')+(o.gris?'_'+tx('pdfBorrador'):'')+'.pdf';
}

/* Guías de corte y banda de la regla: se dibujan igual en el PDF y en la vista previa (dib.linea / dib.texto en mm) */
function guias(P,o,slots,dib){
  if(!slots.length||o.marcas==='no')return;
  const cols=[...new Set(slots.map(s=>s.k%P.c))],filas=[...new Set(slots.map(s=>Math.floor(s.k/P.c)))];
  const xs=[...new Set(cols.flatMap(c=>[P.x(c),P.x(c)+o.cw].map(v=>+v.toFixed(3))))],ys=[...new Set(filas.flatMap(r=>[P.y(r),P.y(r)+o.ch].map(v=>+v.toFixed(3))))];
  const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  if(o.marcas==='margen'){
    const L=P.L,d=o.b+1; if(L<=0)return;
    for(const x of xs){dib.linea(x,y0-d-L,x,y0-d,'marca'); dib.linea(x,y1+d,x,y1+d+L,'marca')}
    for(const y of ys){dib.linea(x0-d-L,y,x0-d,y,'marca'); dib.linea(x1+d,y,x1+d+L,y,'marca')}
  }else{
    const e=o.b+3; for(const x of xs)dib.linea(x,y0-e,x,y1+e,'guia'); for(const y of ys)dib.linea(x0-e,y,x1+e,y,'guia');
  }
}
function banda(P,o,partes,dib){
  const B=P.banda; if(!B)return;
  const pos=(u,v)=>B.lado==='abajo'?[u,P.oy+P.gh+v]:[P.ox-v,P.H-u],len=100*o.esc;
  const l=(u1,v1,u2,v2)=>{const a=pos(u1,v1),b=pos(u2,v2); dib.linea(a[0],a[1],b[0],b[1],'regla')};
  l(B.u0,B.vR,B.u0+len,B.vR);
  for(let i=0;i<=10;i++){const u=B.u0+i*len/10; l(u,B.vR,u,B.vR-(i%5?1:1.6))}
  const [x,y]=pos(B.u0,B.lado==='abajo'?B.vR+2.7:B.vR+1);
  dib.texto(x,y,B.lado==='abajo'?0:90,partes,(B.lado==='abajo'?P.W:P.H)-B.u0-8);
}
function partesBanda(o,p,i,n){
  const nom=nombreMazo().join(' + ');
  return [tx('pdfReglaTxt',fmtMm(o.cw0),fmtMm(o.ch0)),tx('pdfHojaTxt',i,n),p.tipo==='frente'?tx('pdfFrenteTxt',tx(maqueta(o).apaisada?'bordeCorto':'bordeLargo')):tx('pdfImprimir100'),nom].filter(Boolean);
}

/* Vista previa en el panel */
const VIMG=new Map(); let VPEND=0;
function imgVista(u){let i=VIMG.get(u); if(!i){i=new Image(); i.decoding='async'; i.onload=programarVista; i.src=u; VIMG.set(u,i)} return i.complete&&i.naturalWidth?i:null}
function programarVista(){if(VPEND)return; VPEND=requestAnimationFrame(()=>{VPEND=0; if(!$('dpdf').hidden)resumenPdf()})}
function dibujarVista(o,P,pg){
  const cv=$('pdfcanvas'),k=Math.min(253/P.W,330/P.H),dpr=Math.min(2,window.devicePixelRatio||1),W=Math.round(P.W*k),H=Math.round(P.H*k);
  if(cv.width!==W*dpr||cv.height!==H*dpr){cv.width=W*dpr; cv.height=H*dpr} cv.style.width=W+'px';
  const g=cv.getContext('2d'); g.setTransform(dpr*k,0,0,dpr*k,0,0); g.clearRect(0,0,P.W,P.H);
  g.fillStyle='#fff'; g.fillRect(0,0,P.W,P.H);
  const p=pg[VPAG];
  if(p){
    g.save(); if(o.gris)g.filter='grayscale(1)';
    for(const s of p.slots){
      const x=P.x(s.k%P.c),y=P.y(Math.floor(s.k/P.c)),im=imgVista(s.c.u);
      if(!im){g.fillStyle='#d6dbe6'; g.fillRect(x,y,o.cw,o.ch); continue}
      if(im.naturalWidth>im.naturalHeight){g.save(); g.translate(x+o.cw,y); g.rotate(Math.PI/2); g.drawImage(im,0,0,o.ch,o.cw); g.restore()}
      else g.drawImage(im,x,y,o.cw,o.ch);
    }
    g.restore();
    g.strokeStyle='rgba(0,0,0,.28)'; g.lineWidth=.35; for(const s2 of p.slots)g.strokeRect(P.x(s2.k%P.c),P.y(Math.floor(s2.k/P.c)),o.cw,o.ch);   // contorno de cada carta en la vista
    const dib={linea:(x1,y1,x2,y2,t)=>{g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2); g.lineWidth=t==='guia'?.35:.45; g.strokeStyle=t==='guia'?'#8a8f9c':'#000'; g.stroke()},
      texto:(x,y,rot,partes)=>{g.save(); g.translate(x,y); g.rotate(-rot*Math.PI/180); g.fillStyle='#555'; g.font='2.3px sans-serif'; g.fillText(partes.join(' · '),0,0); g.restore()}};
    guias(P,o,p.slots,dib); if(p.tipo!=='dorso')banda(P,o,partesBanda(o,p,VPAG+1,pg.length),dib);
  }
  const n=Math.max(1,pg.length),nom=tx('HOJAS')[o.hoja[0]];
  $('pdfvistapie').textContent=tx('pdfVistaPie',Math.min(VPAG+1,n),n); cv.setAttribute('aria-label',tx('pdfVistaAlt',Math.min(VPAG+1,n),n,nom));
  $('pdfant').disabled=VPAG<=0; $('pdfsig').disabled=VPAG>=pg.length-1;
}

/* Panel */
function pintarHojas(o){
  const hs=$('pdfhoja'),v=hs.value,N=tx('HOJAS');
  const html=HOJAS.map(h=>{const [k,w,hh]=h,P=maqueta(o,h); return '<option value="'+k+'">'+esc(tx('hojaOpt',N[k],fmtMm(w),fmtMm(hh),P.porHoja))+'</option>'}).join('');
  if(hs.dataset.html!==html){hs.innerHTML=html; hs.dataset.html=html; hs.value=v||hs.dataset.ini||'A4'}
}
$('pdfgrupos').addEventListener('change',e=>{const i=e.target; if(i.matches&&i.matches('input')&&PDFG[i.value]!==i.checked){PDFG[i.value]=i.checked; pintarGrupos()}});
function pintarPdf(){
  if(!OPCCARGADAS){$('pdfhoja').dataset.ini=cargarOpc(); OPCCARGADAS=true}
  const G=tx('GR'),prev=new Map([...document.querySelectorAll('#pdfgrupos input')].map(i=>[i.value,i.checked]));
  $('pdfgrupos').innerHTML=[...new Set(TL.map(t=>t.e.grupo))].map(g=>{const n=TL.filter(t=>t.e.grupo===g).reduce((a,t)=>a+t.e.q,0),on=g in PDFG?PDFG[g]:prev.has(g)?prev.get(g):g!=='Maybeboard';
    return '<label class="chk"><input type="checkbox" value="'+esc(g)+'"'+(on?' checked':'')+'><span>'+esc(G[g])+' ('+n+')</span></label>'}).join('');
  resumenPdf();
  if(!PDFVIVO)$('pdfgo').textContent=tx('pdfGo');
}
function resumenPdf(){
  if($('dpdf').hidden)return;
  pintarHojas(opcPdf());
  const o=opcPdf(),listo=deckMsg&&deckMsg.t==='listo',L=listaPdf(o),P=maqueta(o),pg=paginasPdf(L,P),n=urlsDe(L).length,eleg=o.modo==='elegidas';
  const cal=$('pdfcal'); cal.options[0].textContent=tx('pdfCalN',fmtMB(estimarMB(n,{...o,cal:'large'}))); cal.options[1].textContent=tx('pdfCalM',fmtMB(estimarMB(n,{...o,cal:'png'})));
  $('pdfelegir').hidden=!eleg; $('dgrid').classList.toggle('elegir',eleg); document.querySelector('.pdfmodo').classList.toggle('elegidas',eleg);
  document.querySelectorAll('#pdfgrupos input').forEach(i=>i.disabled=eleg); $('pdfbasicas').disabled=eleg;
  $('pdfnmarc').textContent=tx('pdfNMarc',TL.filter(t=>t.imp).reduce((a,t)=>a+(o.cant?t.e.q:1),0));
  let s;
  if(!listo)s=tx('pdfEspera');
  else if(!L.caras)s=tx('pdfNada');
  else{
    s=tx('pdfRes',L.cartas,L.caras,pg.length,tx('HOJAS')[o.hoja[0]],P.c,P.r)+tx('pdfPeso',fmtMB(estimarMB(n,o)));
    if(L.pares.length)s+=tx('pdfDuplex',pg.findIndex(p=>p.tipo==='frente')+1,pg.length,tx(P.apaisada?'bordeCorto':'bordeLargo'));
    if(o.regla&&!P.banda)s+=tx('pdfSinRegla');
    if(L.fuera)s+=tx('pdfFuera',L.fuera);
    if(LANG==='es'&&ESTADOES==='pendiente')s+=tx('pdfEsPend');
  }
  $('pdfres').textContent=s;
  if(!PDFVIVO)$('pdfgo').disabled=!listo||!L.caras;
  VPAG=Math.max(0,Math.min(VPAG,pg.length-1)); dibujarVista(o,P,pg);
}
$('dpdfbtn').onclick=()=>{const ab=$('dpdf').hidden; $('dpdf').hidden=!ab; $('dpdfbtn').setAttribute('aria-expanded',String(ab)); if(ab){armarPdfDlg(); pintarPdf(); $('pdfsub').textContent=tx('pdfSub',$('dnombre').textContent); if(!$('dpdfdlg').open)$('dpdfdlg').showModal(); presetPdf(); pintarElegir(); const pr=document.querySelector('#dpdf input[name=pdfpre]:checked')||document.querySelector('#dpdf input[name=pdfpre]'); (pr||$('pdfx')).focus()} else {$('dgrid').classList.remove('elegir'); if($('dpdfdlg').open)$('dpdfdlg').close()}};
$('dpdfdlg').addEventListener('close',()=>{if(!$('dpdf').hidden){$('dpdf').hidden=true; $('dpdfbtn').setAttribute('aria-expanded','false'); $('dgrid').classList.remove('elegir'); $('dpdfbtn').focus({preventScroll:true})}});
$('pdfx').onclick=$('pdfcan').onclick=()=>$('dpdfdlg').close();
// Reordena el panel del PDF como en el lienzo: «Cómo lo quieres», hoja, «Qué cartas» y lo demás en «Opciones avanzadas»
let PDFARM=false;
function armarPdfDlg(){
  if(PDFARM)return; PDFARM=true; const O=document.querySelector('#dpdf .pdfopc'),lab=id=>$(id).closest('label');
  const P=document.createElement('div'); P.className='pdfpre'; P.innerHTML='<p class="pdft" data-i="pdfComo"></p><div class="pdfpres" role="radiogroup">'+['siempre','gris','doble'].map((k,i)=>'<label class="pdfpr"><input type="radio" name="pdfpre" value="'+k+'"><span><b><span data-i="pdfP'+(i+1)+'"></span>'+(i?'':' <em data-i="pdfP1r"></em>')+'</b><small data-i="pdfP'+(i+1)+'d"></small></span></label>').join('')+'</div>';
  const H=document.createElement('div'); H.className='pdfhojaw'; H.appendChild(lab('pdfhoja'));
  const Q=document.createElement('div'); Q.className='pdfque'; Q.innerHTML='<p class="pdft" data-i="pdfQue"></p><div class="pdfseg" role="group"><button type="button" data-m="grupos" data-i="pdfPorGrupos"></button><button type="button" data-m="elegidas" data-i="pdfUnaPorUna"></button></div>';
  const modo=document.querySelector('#dpdf .pdfmodo'); Q.appendChild(modo); Q.appendChild(lab('pdfbasicas'));
  const el=document.createElement('div'); el.className='pdfeleg'; el.id='pdfeleg'; el.innerHTML='<div class="pdfelegbar"><input type="search" id="pdfbusca" data-ip="pdfBuscar" placeholder="Buscar" aria-label="Buscar"><button type="button" class="alt" id="pdfmt" data-i="pdfMarcarT"></button><button type="button" class="alt" id="pdfdt" data-i="pdfDesmarcarT"></button></div><p class="pdfelegn" id="pdfelegn"></p><div class="pdfeleglista" id="pdfeleglista"></div>'; Q.appendChild(el);
  const A=document.createElement('details'); A.className='pdfavz'; A.innerHTML='<summary><span><b data-i="pdfAvz"></b><small data-i="pdfAvzD"></small></span><svg class="dchev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary><div class="pdfavzc"><div class="pdfop"></div></div>';
  const AC=A.querySelector('.pdfop'); ['pdftam','pdfesc','pdfsep','pdfmarcas','pdforden','pdfdobles','pdfcal'].forEach(id=>AC.appendChild(lab(id)));
  ['pdfregla','pdfcant','pdfgris'].forEach(id=>A.querySelector('.pdfavzc').appendChild(lab(id)));
  O.prepend(P,H,Q,A); O.querySelectorAll('fieldset.pdfsec').forEach(f=>f.hidden=true);
  aplicarIdioma&&document.querySelectorAll('#dpdf [data-i]').forEach(x=>{const v=tx(x.dataset.i); if(typeof v==='string')x.textContent=v});
  document.querySelectorAll('#dpdf [data-ip]').forEach(x=>{x.placeholder=tx(x.dataset.ip)});
  P.addEventListener('change',e=>{const v=e.target.value; $('pdfgris').checked=v==='gris'; $('pdfdobles').value=v==='doble'?'detras':'lado'; if(v==='siempre'){$('pdfhoja').value=$('pdfhoja').querySelector('option[value^="A4"]')?$('pdfhoja').querySelector('option[value^="A4"]').value:$('pdfhoja').value; $('pdftam').value='mtg'}
    $('pdfgris').dispatchEvent(new Event('change',{bubbles:true}))});
  Q.querySelector('.pdfseg').addEventListener('click',e=>{const b=e.target.closest('[data-m]'); if(!b)return; const r=document.querySelector('#dpdf input[name=pdfmodo][value="'+b.dataset.m+'"]'); if(r&&!r.checked){r.checked=true; r.dispatchEvent(new Event('change',{bubbles:true}))} pintarElegir()});
  $('pdfmt').onclick=()=>{TL.forEach(t=>{if(t.vista&&filaVisible(t))marcarTile(t,true)}); $('pdfdespues').hidden=true; resumenPdf(); pintarElegir()};
  $('pdfdt').onclick=()=>{TL.forEach(t=>marcarTile(t,false)); $('pdfdespues').hidden=true; resumenPdf(); pintarElegir()};
  $('pdfbusca').addEventListener('input',pintarElegir);
  $('pdfeleglista').addEventListener('change',e=>{const c=e.target; if(c.dataset.g){c.closest('.pdfeg').querySelectorAll('input[data-i]').forEach(x=>{const t=TL[+x.dataset.i]; if(t)marcarTile(t,c.checked)}); $('pdfdespues').hidden=true; resumenPdf(); pintarElegir(); return} if(!c.dataset.i)return; const t=TL[+c.dataset.i]; if(t){marcarTile(t,c.checked); $('pdfdespues').hidden=true; resumenPdf(); pintarElegir()}});
  $('dpdf').addEventListener('change',e=>{if(e.target.name!=='pdfpre')presetPdf()});
}
function presetPdf(){if(!PDFARM)return; const g=$('pdfgris').checked,d=$('pdfdobles').value==='detras',v=g&&!d?'gris':d&&!g?'doble':!g&&!d?'siempre':''; document.querySelectorAll('#dpdf input[name=pdfpre]').forEach(r=>r.checked=r.value===v);
  const m=(document.querySelector('#dpdf input[name=pdfmodo]:checked')||{}).value||'grupos'; document.querySelectorAll('#dpdf .pdfseg [data-m]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.m===m))); $('dpdf').classList.toggle('modoeleg',m==='elegidas')}
const filaVisible=t=>{const q=norm(($('pdfbusca')||{}).value||''); return !q||norm(nomCorto(t)+' '+t.e.name).includes(q)};
function pintarElegir(){
  if(!PDFARM)return; presetPdf(); if(!$('dpdf').classList.contains('modoeleg'))return;
  const N=tx('TIPOSN'),G=tx('GR'),grupos=new Map();
  TL.forEach((t,i)=>{if(!t.c)return; const k=t.e.grupo==='Mazo'?(esComandante(t.e)?'Commander':tipoCarta(t.c)):'g:'+t.e.grupo; if(!grupos.has(k))grupos.set(k,[]); grupos.get(k).push([t,i])});
  const orden=[...grupos.keys()].sort((a,b)=>(a.startsWith('g:')-b.startsWith('g:'))||TORD.indexOf(a)-TORD.indexOf(b));
  const marc=TL.filter(t=>t.imp); $('pdfelegn').textContent=tx('pdfNMarcD',marc.reduce((a,t)=>a+t.e.q,0),marc.length);
  // Al volver a dibujar se conservan los grupos cerrados, el lugar de la lista y el foco (para quien usa el teclado)
  const LI=$('pdfeleglista'),cerr=new Set([...LI.querySelectorAll('.pdfeg:not([open])')].map(d=>d.dataset.g)),alto=LI.scrollTop,A=LI.contains(document.activeElement)?document.activeElement:null,foco=A&&(A.dataset.i?'input[data-i="'+A.dataset.i+'"]':A.dataset.g?'input[data-g="'+A.dataset.g+'"]':'');
  LI.innerHTML=orden.map(k=>{const L=grupos.get(k).filter(([t])=>filaVisible(t)); if(!L.length)return ''; const cerrado=cerr.has(k),nm=k.startsWith('g:')?G[k.slice(2)]:N[k],m=L.filter(([t])=>t.imp).length;
    return '<details class="pdfeg" data-g="'+esc(k)+'"'+(cerrado?'':' open')+'><summary><label class="pdfegt"><input type="checkbox" data-g="'+esc(k)+'" data-m="'+(m===L.length?2:m?1:0)+'"'+(m===L.length?' checked':'')+' aria-label="'+esc(tx('pdfGrupoT',nm))+'"></label><b>'+esc(nm)+'</b><span class="pdfegc">'+esc(tx('pdfDe',m,L.length))+'</span><svg class="dchev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary>'
      +L.map(([t,i])=>{const v=t.vista||t.c,u=t.img&&t.img.getAttribute('src'); return '<label class="pdfer"><input type="checkbox" data-i="'+i+'"'+(t.imp?' checked':'')+'><span class="pdferi">'+(u?'<img src="'+esc(u)+'" alt="">':'')+'</span><span class="pdfert"><b>'+esc(nomCorto(t))+'</b><small>'+esc(v.set_name+' · #'+v.collector_number)+'</small></span><span class="pdferq">×'+t.e.q+'</span></label>'}).join('')+'</details>'}).join('');
  LI.querySelectorAll('input[data-m="1"]').forEach(c=>c.indeterminate=true); LI.scrollTop=alto; const f=foco&&LI.querySelector(foco); if(f)f.focus({preventScroll:true});
}
const cambioPdf=e=>{
  if(e&&e.target.id==='pdfesc'&&e.type==='change'){const v=Math.min(102,Math.max(98,parseFloat(String(e.target.value).replace(',','.'))||100)); e.target.value=String(+v.toFixed(1))}
  if(e&&e.target.closest&&e.target.closest('.pdfopc')){guardarOpc(); $('pdfdespues').hidden=true; PDFULT=null}
  resumenPdf();
};
$('dpdf').addEventListener('change',cambioPdf); $('pdfesc').addEventListener('input',cambioPdf);
$('pdfant').onclick=()=>{VPAG--; resumenPdf()}; $('pdfsig').onclick=()=>{VPAG++; resumenPdf()};
const marcarTile=(t,v)=>{t.imp=v; t.el.classList.toggle('marcada',v); const c=t.el.querySelector('.impchk input'); if(c)c.checked=v};
$('pdfmarcar').onclick=()=>{TL.forEach(t=>{if(t.vista&&!t.el.hidden)marcarTile(t,true)}); $('pdfdespues').hidden=true; resumenPdf()};
$('pdfdesmarcar').onclick=()=>{TL.forEach(t=>marcarTile(t,false)); $('pdfdespues').hidden=true; resumenPdf()};
$('dgrid').addEventListener('change',e=>{const c=e.target.closest('.impchk input'); if(!c)return; const t=c.closest('.tile')._t; marcarTile(t,c.checked); $('pdfdespues').hidden=true; resumenPdf()});

/* Imágenes */
// La PNG de Scryfall (745×1040, 300 ppp) trae las esquinas redondeadas transparentes: se rellenan con el color del borde vecino,
// así la carta queda rectangular (como la JPG de calidad normal) y se recorta con cortes rectos.
function cuadrarEsquinas(g,w,h){
  const S=Math.min(64,Math.floor(Math.min(w,h)/8));
  for(const [cx,cy,dx,dy] of [[0,0,1,1],[w-1,0,-1,1],[0,h-1,1,-1],[w-1,h-1,-1,-1]]){
    const x0=dx>0?0:w-S,y0=dy>0?0:h-S,im=g.getImageData(x0,y0,S,S),d=im.data,at=(i,j)=>((cy+dy*j-y0)*S+(cx+dx*i-x0))*4;
    // Desde la esquina hacia adentro: cada píxel transparente toma el color del primer píxel opaco en diagonal (2 más adentro,
    // para saltar el borde suavizado). Los píxeles de más adentro todavía no se tocaron cuando se leen.
    for(let j=0;j<S;j++)for(let i=0;i<S;i++){
      const p=at(i,j),a=d[p+3]; if(a===255)continue;
      let k=1; while(i+k<S&&j+k<S&&d[at(i+k,j+k)+3]<255)k++;
      const k2=Math.min(k+2,S-1-Math.max(i,j)),q=i+k2<S&&j+k2<S?at(i+k2,j+k2):-1,f=a/255;
      for(let c=0;c<3;c++)d[p+c]=Math.round(d[p+c]*f+(q<0?255:d[q+c])*(1-f));
      d[p+3]=255;
    }
    g.putImageData(im,x0,y0);
  }
}
// Pasa la imagen por un lienzo solo si hace falta: PNG (a JPG, con esquinas rectas), sangrado (se estiran los píxeles del borde) o grises
async function prepararImg(bl,o){
  const bm=await createImageBitmap(bl,{premultiplyAlpha:'none'}),w=bm.width,h=bm.height,p=Math.round(o.bImg*Math.min(w,h)/o.cw0);
  const mk=(W,H)=>typeof OffscreenCanvas==='function'?new OffscreenCanvas(W,H):Object.assign(document.createElement('canvas'),{width:W,height:H});
  const c1=mk(w,h),g1=c1.getContext('2d',{willReadFrequently:true}); g1.drawImage(bm,0,0); bm.close&&bm.close();
  if(o.png)cuadrarEsquinas(g1,w,h);
  if(o.gris){const im=g1.getImageData(0,0,w,h),d=im.data; for(let i=0;i<d.length;i+=4){d[i]=d[i+1]=d[i+2]=Math.round(.299*d[i]+.587*d[i+1]+.114*d[i+2]); d[i+3]=255} g1.putImageData(im,0,0)}
  let c=c1;
  if(p>0){
    c=mk(w+2*p,h+2*p); const g=c.getContext('2d'); g.imageSmoothingEnabled=false; g.drawImage(c1,p,p);
    g.drawImage(c1,0,0,w,1,p,0,w,p); g.drawImage(c1,0,h-1,w,1,p,h+p,w,p); g.drawImage(c1,0,0,1,h,0,p,p,h); g.drawImage(c1,w-1,0,1,h,w+p,p,p,h);
    g.drawImage(c1,0,0,1,1,0,0,p,p); g.drawImage(c1,w-1,0,1,1,w+p,0,p,p); g.drawImage(c1,0,h-1,1,1,0,h+p,p,p); g.drawImage(c1,w-1,h-1,1,1,w+p,h+p,p,p);
  }
  const out=c.convertToBlob?await c.convertToBlob({type:'image/jpeg',quality:.92}):await new Promise(r=>c.toBlob(r,'image/jpeg',.92));
  return new Uint8Array(await out.arrayBuffer());
}
// Descarga las imágenes de a 6 a la vez; si falta un tamaño se prueba con el siguiente
async function bajarImagenes(U,o,job,avance){
  const M=new Map(); let i=0,hechas=0;
  const una=async u=>{const a=IMGALT.get(u); for(const x of [...new Set([tamImg(u,o.cal),tamImg(u,'large'),u,...(a?[tamImg(a,o.cal),tamImg(a,'large'),a]:[])])]){
    try{const r=await fetch(x,{mode:'cors'}); if(!r.ok)continue; const bl=await r.blob(); if(!bl.size)continue;
      const png=/\/png\//.test(x);
      M.set(u,png||o.bImg||o.gris?await prepararImg(bl,{...o,png}).catch(async()=>new Uint8Array(await bl.arrayBuffer())):new Uint8Array(await bl.arrayBuffer())); return}catch(e){}}};
  await Promise.all(Array.from({length:Math.min(6,U.length)},async()=>{while(i<U.length&&job===PDFJOB){await una(U[i++]); avance(++hechas,U.length)}}));
  return M;
}

/* Generar */
async function generarPdf(){medirUso('pdf');
  if(PDFVIVO){PDFJOB++; return}   // el mismo botón cancela
  const o=opcPdf(),L=listaPdf(o),P=maqueta(o),pg=paginasPdf(L,P); if(!L.caras)return;
  const job=++PDFJOB,est=t=>{$('pdfest').textContent=t},vivo=()=>job===PDFJOB,barra=v=>{$('pdfprog').value=v};
  PDFVIVO=true; $('pdfgo').textContent=tx('pdfCancelar'); $('pdfgo').disabled=false; $('pdfdespues').hidden=true; PDFULT=null; $('pdfprog').hidden=false; barra(0);
  try{
    est(tx('pdfLib'));
    if(!window.PDFLib&&!(await cargarJs('https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js',SRI_PDFLIB))||!window.PDFLib){est(tx('pdfLibErr')); return}
    if(!vivo())return;
    const IM=await bajarImagenes(urlsDe(L),o,job,(i,n)=>{if(vivo()){est(tx('pdfBajando',i,n)); barra(80*i/n)}});
    if(!vivo()){est(tx('pdfCancelado')); return}
    const {PDFDocument,rgb,degrees,StandardFonts}=PDFLib,pt=x=>x*72/25.4,doc=await PDFDocument.create(),emb=new Map();
    doc.setTitle(aWin(nombreMazo().join(' + ')||tx('pdfH'))); doc.setCreator(aWin(tx('pagTitulo')));
    const letra=await doc.embedFont(StandardFonts.Helvetica); let faltan=0;
    const incrustar=async u=>{if(!emb.has(u)){const b=IM.get(u); let x=null; if(b){try{x=b[0]===0x89?await doc.embedPng(b):await doc.embedJpg(b)}catch(e){x=null}} emb.set(u,x)} return emb.get(u)};
    for(let pi=0;pi<pg.length;pi++){
      if(!vivo()){est(tx('pdfCancelado')); return}
      const p=pg[pi]; est(tx('pdfArmando',pi+1,pg.length)); barra(80+18*pi/pg.length); await new Promise(r=>setTimeout(r));   // deja respirar a la página
      const pag=doc.addPage([pt(P.W),pt(P.H)]),b=o.b;
      for(const s of p.slots){
        const x=P.x(s.k%P.c),y=P.y(Math.floor(s.k/P.c)),im=await incrustar(s.c.u);   // x,y: esquina superior izquierda del corte, en mm
        if(!im){faltan++; pag.drawRectangle({x:pt(x),y:pt(P.H-y-o.ch),width:pt(o.cw),height:pt(o.ch),borderColor:rgb(.6,.6,.6),borderWidth:.5});
          try{pag.drawText(aWin(s.c.n).slice(0,40),{x:pt(x+4),y:pt(P.H-y-12),size:8,font:letra,maxWidth:pt(o.cw-8),color:rgb(.2,.2,.2)})}catch(e){} continue}
        // La imagen incluye el sangrado: se dibuja b mm más grande por lado. Los planos apaisados se giran como en pantalla.
        if(im.width>im.height)pag.drawImage(im,{x:pt(x-b),y:pt(P.H-y+b),width:pt(o.ch+2*b),height:pt(o.cw+2*b),rotate:degrees(-90)});
        else pag.drawImage(im,{x:pt(x-b),y:pt(P.H-y-o.ch-b),width:pt(o.cw+2*b),height:pt(o.ch+2*b)});
      }
      const dib={
        linea:(x1,y1,x2,y2,t)=>pag.drawLine({start:{x:pt(x1),y:pt(P.H-y1)},end:{x:pt(x2),y:pt(P.H-y2)},thickness:pt(t==='guia'?.15:t==='regla'?.25:.2),color:t==='guia'?rgb(.55,.55,.55):rgb(0,0,0)}),
        texto:(x,y,rot,partes,max)=>{
          const T=partes.map(aWin).filter(Boolean),ancho=s=>letra.widthOfTextAtSize(s,6.5)*25.4/72;
          while(T.length>1&&ancho(T.join(' · '))>max)T.pop();
          try{pag.drawText(T.join(' · '),{x:pt(x),y:pt(P.H-y),size:6.5,font:letra,color:rgb(.25,.25,.25),rotate:degrees(rot)})}catch(e){}
        }};
      guias(P,o,p.slots,dib);
      if(p.tipo!=='dorso')banda(P,o,partesBanda(o,p,pi+1,pg.length),dib);
    }
    est(tx('pdfGuardando')); barra(99); await new Promise(r=>setTimeout(r));
    const bytes=await doc.save(); if(!vivo()){est(tx('pdfCancelado')); return}
    const nombre=nombreArchivo(o); dl(nombre,bytes,'application/pdf'); barra(100);
    est(tx('pdfListo',nombre,pg.length,bytes.length/1048576)+(faltan?tx('pdfFaltan',faltan):''));
    PDFULT={bytes,nombre}; $('pdfdespues').hidden=false;
    let comp=false; try{comp=!!(navigator.canShare&&navigator.canShare({files:[new File([bytes],nombre,{type:'application/pdf'})]}))}catch(e){}
    $('pdfcomp').hidden=!comp;
  }catch(e){if(vivo())est(tx('pdfErr'))}
  finally{PDFVIVO=false; $('pdfgo').textContent=tx('pdfGo'); $('pdfprog').hidden=true; resumenPdf()}
}
$('pdfgo').onclick=generarPdf;
$('pdfotra').onclick=()=>{if(PDFULT)dl(PDFULT.nombre,PDFULT.bytes,'application/pdf')};
$('pdfcomp').onclick=()=>{if(!PDFULT)return; const f=new File([PDFULT.bytes],PDFULT.nombre,{type:'application/pdf'}); navigator.share({files:[f],title:PDFULT.nombre}).catch(()=>{})};
