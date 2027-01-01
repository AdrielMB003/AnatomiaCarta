/* ---- Carta de prueba, versión 3 (marcos: actual, grabado, vitral y ficha). Versión 2: símbolos completos, arte ajustable, legendaria, rareza y símbolo de edición propios, artista ----
   Todo es diseño propio dibujado con código (ni marcos, ni símbolos, ni tipografías de Wizards). 63 × 88 mm a 300 ppp = 744 × 1039 px. */
const PCOL={W:'#c9b77a',U:'#2f6fb2',B:'#3a2e2a',R:'#c4442e',G:'#2f7d4a',M:'#b8892f',C:'#8d8778'};
const PSIM={W:['#efe3b8','#3b3322'],U:['#2f6fb2','#fff'],B:['#3a2e2a','#fff'],R:['#c4442e','#fff'],G:['#2f7d4a','#fff'],C:['#b9b2a1','#2a2620']};
const PGEN=['#b9b2a1','#2a2620'];
const PAPEL='#f4efe2',TINTAP='#1d2a26',FONDOP='#12302a',ORO='#c99a3c',FCOND='"Barlow Condensed","Arial Narrow",sans-serif',FSANS='Barlow,system-ui,sans-serif';
let PFUENTES=null;
const fuentesPrueba=()=>PFUENTES||(PFUENTES=Promise.all(['700 40px "Barlow Condensed"','600 40px "Barlow Condensed"','400 40px Barlow','italic 400 40px Barlow','500 40px Barlow','600 40px Barlow','700 40px Barlow'].map(f=>document.fonts&&document.fonts.load(f).catch(()=>{}))).catch(()=>{}));
/* Símbolos: los códigos de siempre ({W}, {2/W}, {G/W/P}…) */
const SIMBOLOS={
  colores:['W','U','B','R','G','C'],
  generico:['0','1','2','3','4','5','6','7','8','9','10','11','12','13','14','15','16','17','18','19','20','X','Y','Z','½','∞'],
  hibridos:['W/U','U/B','B/R','R/G','G/W','W/B','U/R','B/G','R/W','G/U'],
  dos:['2/W','2/U','2/B','2/R','2/G'],
  pirexianos:['W/P','U/P','B/P','R/P','G/P','C/P','H'],
  pirexianosHib:['W/U/P','U/B/P','B/R/P','R/G/P','G/W/P','W/B/P','U/R/P','B/G/P','R/W/P','G/U/P'],
  otros:['T','Q','S','E','CHAOS','P']
};
const colorSim=p=>PSIM[p]||PGEN;
function fiPrueba(g,x,y,r,fg){g.save(); g.strokeStyle=fg; g.lineWidth=r*.2; g.lineCap='round'; g.beginPath(); g.ellipse(x,y,r*.62,r*.5,0,0,7); g.stroke(); g.beginPath(); g.moveTo(x,y-r*.95); g.lineTo(x,y+r*.95); g.stroke(); g.restore()}
// Un símbolo propio. x,y: centro; r: radio en px
function simbPrueba(g,x,y,r,cod){
  const k=String(cod).toUpperCase().trim(),P=k.split('/').filter(Boolean),fir=P.length>1&&P[P.length-1]==='P',partes=fir?P.slice(0,-1):P;
  g.save(); g.textAlign='center'; g.textBaseline='middle';
  const disco=f=>{g.beginPath(); g.arc(x,y,r,0,7); g.fillStyle=f; g.fill()};
  const borde=()=>{g.strokeStyle='rgba(0,0,0,.22)'; g.lineWidth=r*.14; g.beginPath(); g.arc(x,y,r-r*.07,0,7); g.stroke()};
  const letra=(t,fg,e=1,dx=0,dy=0)=>{g.fillStyle=fg; const fs=r*(t.length>2?.8:t.length>1?1.02:1.28)*e; g.font='700 '+fs+'px '+FCOND; g.fillText(t,x+dx,y+dy+r*.06*e)};
  const linea=(w,c)=>{g.strokeStyle=c; g.lineWidth=r*w; g.lineCap='round'; g.lineJoin='round'};
  if(k==='T'||k==='Q'){disco(TINTAP); linea(.22,PAPEL); if(k==='Q'){g.translate(2*x,0); g.scale(-1,1)}
    g.beginPath(); g.arc(x+r*.04,y+r*.06,r*.5,Math.PI*1.05,Math.PI*2.75); g.stroke(); g.beginPath(); g.moveTo(x-r*.62,y-r*.55); g.lineTo(x-r*.5,y-r*.02); g.lineTo(x-r*.02,y-r*.16); g.stroke(); g.restore(); return}
  if(k==='E'){disco(TINTAP); g.fillStyle=PAPEL; g.beginPath(); [[.12,-.78],[-.42,.12],[-.03,.12],[-.16,.78],[.42,-.16],[.03,-.16]].forEach(([a,b],i)=>i?g.lineTo(x+a*r,y+b*r):g.moveTo(x+a*r,y+b*r)); g.closePath(); g.fill(); g.restore(); return}
  if(k==='S'){disco('#dbe8ee'); borde(); linea(.13,'#2a3a40'); for(let i=0;i<3;i++){const a=i*Math.PI/3,c=Math.cos(a)*r*.62,s=Math.sin(a)*r*.62; g.beginPath(); g.moveTo(x-c,y-s); g.lineTo(x+c,y+s); g.stroke()} g.restore(); return}
  if(k==='CHAOS'){disco(TINTAP); linea(.14,PAPEL); for(let i=0;i<4;i++){const a=i*Math.PI/2; g.beginPath(); g.arc(x+Math.cos(a)*r*.3,y+Math.sin(a)*r*.3,r*.32,a+Math.PI*.2,a+Math.PI*1.1); g.stroke()} g.restore(); return}
  if(k==='P'){disco(TINTAP); g.fillStyle=PAPEL; g.beginPath(); g.ellipse(x,y+r*.22,r*.33,r*.27,0,0,7); g.fill(); [[-.44,-.12],[-.17,-.44],[.17,-.44],[.44,-.12]].forEach(([a,b])=>{g.beginPath(); g.ellipse(x+a*r,y+b*r,r*.13,r*.16,0,0,7); g.fill()}); g.restore(); return}
  if(k==='H'){disco(PGEN[0]); borde(); g.strokeStyle=PGEN[1]; g.lineWidth=r*.08; g.beginPath(); g.arc(x,y,r*.8,0,7); g.stroke(); fiPrueba(g,x,y,r*.56,PGEN[1]); g.restore(); return}
  if(partes.length>=2){const c1=colorSim(partes[0]),c2=colorSim(partes[1]);
    g.beginPath(); g.arc(x,y,r,Math.PI*.75,Math.PI*1.75); g.closePath(); g.fillStyle=c1[0]; g.fill();
    g.beginPath(); g.arc(x,y,r,Math.PI*1.75,Math.PI*2.75); g.closePath(); g.fillStyle=c2[0]; g.fill(); borde();
    if(fir){fiPrueba(g,x-r*.36,y-r*.34,r*.36,c1[1]); fiPrueba(g,x+r*.36,y+r*.34,r*.36,c2[1])}
    else{letra(partes[0],c1[1],.62,-r*.36,-r*.36); letra(partes[1],c2[1],.62,r*.36,r*.36)}
    g.restore(); return}
  const c=colorSim(partes[0]); disco(c[0]); borde();
  if(fir)fiPrueba(g,x,y,r*.66,c[1]); else letra(partes[0]||'?',c[1]);
  g.restore();
}
/* Símbolos de edición propios (no los oficiales), en una caja de 100 × 100 */
const SIMEDICION={
  escudo:'M15 12 H85 V52 Q85 82 50 96 Q15 82 15 52 Z',
  estrella:'M50 4 L61 37 L96 37 L68 58 L79 92 L50 71 L21 92 L32 58 L4 37 L39 37 Z',
  llama:'M50 4 C58 26 84 36 80 64 C77 86 62 96 50 96 C34 96 20 84 20 64 C20 48 30 40 36 30 C38 42 44 46 48 44 C44 30 44 18 50 4 Z',
  gota:'M50 4 C62 28 80 44 80 64 A30 30 0 0 1 20 64 C20 44 38 28 50 4 Z',
  hoja:'M12 88 C12 40 46 10 90 10 C90 58 60 88 12 88 Z',
  rombo:'M50 4 L92 50 L50 96 L8 50 Z',
  luna:'M64 8 A44 44 0 1 0 92 70 A36 36 0 1 1 64 8 Z',
  montana:'M2 88 L34 26 L50 52 L68 14 L98 88 Z',
  torre:'M24 96 V40 H16 V8 H32 V22 H42 V8 H58 V22 H68 V8 H84 V40 H76 V96 Z',
  rayo:'M58 2 L18 56 H46 L38 98 L82 40 H54 Z'
};
const RAREZAS={C:['#1d2a26','#1d2a26'],U:['#8fa1aa','#e4ecef'],R:['#a87a24','#f2d47c'],M:['#b8401b','#f4a050'],S:['#4e3180','#c49ae6']};
function simEdicion(g,cx,cy,h,forma,rareza,img){
  g.save();
  if(forma==='propio'&&img){const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height,k=h/Math.max(iw,ih); g.drawImage(img,cx-iw*k/2,cy-ih*k/2,iw*k,ih*k); g.restore(); return}
  const d=SIMEDICION[forma]; if(!d){g.restore(); return}
  const p=new Path2D(d),k=h/100,[a,b]=RAREZAS[rareza]||RAREZAS.C;
  g.translate(cx-h/2,cy-h/2); g.scale(k,k);
  const gr=g.createLinearGradient(0,0,100,100); gr.addColorStop(0,b); gr.addColorStop(.55,a); gr.addColorStop(1,a);
  g.fillStyle=rareza==='C'?a:gr; g.fill(p); g.lineWidth=7; g.lineJoin='round'; g.strokeStyle=rareza==='C'?'rgba(244,239,226,.0)':TINTAP; g.stroke(p);
  g.restore();
}
function coloresPrueba(coste){const s=new Set(); for(const m of String(coste||'').matchAll(/\{([^}]+)\}/g))for(const x of m[1].toUpperCase().split('/'))if(x.length===1&&'WUBRG'.includes(x))s.add(x); return 'WUBRG'.split('').filter(x=>s.has(x))}
function colorMarco(d){const v=d.color&&d.color!=='auto'?d.color:null; if(v)return PCOL[v]||PCOL.C; const c=coloresPrueba(d.coste); return c.length===1?PCOL[c[0]]:c.length>1?PCOL.M:PCOL.C}
function mezclar(a,b,t){const h=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)),A=h(a),B=h(b); return 'rgb('+A.map((v,i)=>Math.round(v*t+B[i]*(1-t))).join(',')+')'}
function rrect(g,x,y,w,h,r){g.beginPath(); g.moveTo(x+r,y); g.arcTo(x+w,y,x+w,y+h,r); g.arcTo(x+w,y+h,x,y+h,r); g.arcTo(x,y+h,x,y,r); g.arcTo(x,y,x+w,y,r); g.closePath()}
const esLegendaria=t=>/legendari|legendary/i.test(String(t||''));
function atomosPrueba(linea){
  const out=[]; let cur=[],ital=false;
  const cerrar=()=>{if(cur.length){out.push(cur); cur=[]}};
  for(const tk of linea.split(/(\{[^}]+\}|\s+)/)){
    if(!tk)continue; if(/^\s+$/.test(tk)){cerrar(); continue}
    if(/^\{[^}]+\}$/.test(tk)){cur.push({s:tk.slice(1,-1)}); continue}
    let t=''; for(const ch of tk){if(ch==='('){if(t)cur.push({t,i:ital}); t='('; ital=true; continue} t+=ch; if(ch===')'){cur.push({t,i:ital}); t=''; ital=false}}
    if(t)cur.push({t,i:ital});
  }
  cerrar();
  // palabra de habilidad («Ferocidad — …»): va en cursiva, como en las cartas impresas
  const pal=/^([A-Za-zÁÉÍÓÚÜÑáéíóúüñ][A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]{1,28}?) — /.exec(linea);
  if(pal){const k=pal[1].trim().split(/\s+/).length+1; for(let i=0;i<k&&i<out.length;i++)out[i]=out[i].map(r=>r.s!=null?r:{...r,i:true})}
  return out;
}
function medirTexto(g,s,f,lineas,W){
  const fuente=(i,b)=>(i?'italic ':'')+(b||400)+' '+f*s+'px '+FSANS;
  const anchoRun=r=>r.s!=null?f*s*1.28:r.badge?(g.font='600 '+f*s*.7+'px '+FSANS,g.measureText('EN').width+f*s*.7):(g.font=fuente(r.i),g.measureText(r.t).width);
  g.font=fuente(false); const esp=g.measureText(' ').width,lh=f*s*1.26,par=f*s*.45,R=[]; let alto=0;
  lineas.forEach((L,li)=>{
    const at=atomosPrueba(L.t).map(a=>{const runs=L.en?a.map(r=>r.s!=null?r:{...r,i:true}):a; return {runs,w:runs.reduce((x,r)=>x+anchoRun(r),0)}});
    if(L.en)at.unshift({runs:[{badge:true}],w:anchoRun({badge:true})});
    let fila=[],w=0;
    for(const a of at){const add=(fila.length?esp:0)+a.w; if(fila.length&&w+add>W){R.push({atomos:fila,en:L.en,amb:L.amb}); alto+=lh; fila=[]; w=0} w+=(fila.length?esp:0)+a.w; fila.push(a)}
    R.push({atomos:fila,en:L.en,amb:L.amb,fin:true,sep:L.sep}); alto+=lh+(li<lineas.length-1?par:0)+(L.sep?par:0);
  });
  return {R,alto,lh,par,esp,anchoRun,fuente};
}
function patronPrueba(g,nombre,c,x,y,w,h){
  let hs=0; for(const ch of String(nombre||'·'))hs=(hs*31+ch.charCodeAt(0))>>>0;
  const r=()=>(hs=(hs*1664525+1013904223)>>>0)/4294967296,k=Math.max(w/100,h/70),ox=x+(w-100*k)/2,oy=y+(h-70*k)/2;
  g.save(); g.strokeStyle=c; g.globalAlpha=.38; g.lineWidth=.45*k;
  for(let j=0;j<3;j++){const cx=15+r()*70,cy=15+r()*70; for(let i=1;i<=7;i++){const rx=i*(5+r()*3),ry=i*(3.5+r()*2.5),a=(r()*40-20)*Math.PI/180; g.beginPath(); g.ellipse(ox+cx*k,oy+cy*k,rx*k,ry*k,a,0,7); g.stroke()}}
  g.restore();
}
// Imagen en un recuadro: cubre el recuadro, con zoom (1 = justo) y posición (−1…1 en cada eje). Devuelve la escala y el margen sobrante.
function colocarArte(im,x,y,w,h,a){
  const iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height,k=Math.max(w/iw,h/ih)*Math.max(1,a&&a.zoom||1),dw=iw*k,dh=ih*k,sx=dw-w,sy=dh-h;
  return {k,dx:x-sx*(.5+(a&&a.x||0)/2),dy:y-sy*(.5+(a&&a.y||0)/2),dw,dh,sx,sy};
}
function recortar(g,t,max){if(g.measureText(t).width<=max)return t; while(t.length>1&&g.measureText(t+'…').width>max)t=t.slice(0,-1); return t+'…'}
/* Marcos: cuatro estilos propios. Comparten la misma geometría (el texto cae siempre en el mismo lugar); cambia solo la decoración. */
const MARCOS={actual:'Actual',grabado:'Grabado',vitral:'Vitral',ficha:'Ficha',forja:'Forja'};
const FORJAPAPEL='#f1ece0';
const GRABTINTA='#2a1f17',GRABPERG='#efe4c6',PLOMO='#1e2126',VIDRIO='#f4f0e6',FICHAPAPEL='#fbfaf5';
function semillaPrueba(n){let hs=7; for(const ch of String(n||'x'))hs=(hs*31+ch.charCodeAt(0))>>>0; return ()=>(hs=(hs*1664525+1013904223)>>>0)/4294967296}
function rombo(g,cx,cy,rx,ry){g.beginPath(); g.moveTo(cx,cy-ry); g.lineTo(cx+rx,cy); g.lineTo(cx,cy+ry); g.lineTo(cx-rx,cy); g.closePath()}
function ochava(g,x,y,w,h,k){g.beginPath(); g.moveTo(x+k,y); g.lineTo(x+w-k,y); g.lineTo(x+w,y+k); g.lineTo(x+w,y+h-k); g.lineTo(x+w-k,y+h); g.lineTo(x+k,y+h); g.lineTo(x,y+h-k); g.lineTo(x,y+k); g.closePath()}
function arco(g,x,y,w,h,a){g.beginPath(); g.moveTo(x,y+h); g.lineTo(x,y+a); g.bezierCurveTo(x,y+a*.3,x+w*.3,y,x+w/2,y); g.bezierCurveTo(x+w*.7,y,x+w,y+a*.3,x+w,y+a); g.lineTo(x+w,y+h); g.closePath()}
function estrella(g,cx,cy,r){g.beginPath(); for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.45:r; g.lineTo(cx+rr*Math.cos(a),cy+rr*Math.sin(a))} g.closePath()}
/* Forja: relieve de una placa (sombra debajo y filo claro arriba, oscuro abajo) */
function bisel(g,camino,y0,y1,ancho,claro){const gr=g.createLinearGradient(0,y0,0,y1); gr.addColorStop(0,claro?'rgba(255,255,255,.75)':'rgba(0,0,0,.5)'); gr.addColorStop(1,claro?'rgba(0,0,0,.45)':'rgba(255,255,255,.55)'); camino(); g.lineWidth=ancho; g.strokeStyle=gr; g.stroke()}
function remache(g,x,y,r,oro){const gr=g.createRadialGradient(x-r*.35,y-r*.35,r*.1,x,y,r); gr.addColorStop(0,oro?'#fff2c4':'#f3f5f7'); gr.addColorStop(.55,oro?ORO:'#8e959c'); gr.addColorStop(1,oro?'#6b4d14':'#3b3f44'); g.beginPath(); g.arc(x,y,r,0,7); g.fillStyle=gr; g.fill()}
/* Plantillas: «auto» elige por la línea de tipo; «doblecara» dibuja cada cara con la plantilla que corresponda a su tipo */
const PLANTILLAS={normal:'Normal',planeswalker:'Planeswalker',saga:'Saga',clase:'Clase',batalla:'Batalla',aventura:'Aventura',doblecara:'Doble cara',token:'Ficha (token)',dividida:'Dividida',vehiculo:'Vehículo',emblema:'Emblema',prototipo:'Prototipo',nivel:'Nivel',caso:'Caso'};
function plantillaPrueba(d){const p=d.plantilla||'auto',t=String(d.tipo||'');
  if(p==='auto'||p==='doblecara'){if(/planeswalker/i.test(t))return 'planeswalker'; if(/\bsaga\b/i.test(t))return 'saga'; if(/\bclase\b|\bclass\b/i.test(t))return 'clase'; if(/\bcaso\b|\bcase\b/i.test(t))return 'caso'; if(/\bbatalla\b|\bbattle\b/i.test(t))return 'batalla'; if(/\bficha\b|\btoken\b/i.test(t))return 'token'; if(/\bemblema\b|\bemblem\b/i.test(t))return 'emblema'; if(/veh[ií]culo|\bvehicle\b/i.test(t))return 'vehiculo';
    const x=String(d.texto||''); if(/^\s*(?:prototipo|prototype)\s*\{/im.test(x))return 'prototipo'; if(/^\s*(?:nivel|level)\s+\d+\s*(?:[-–]\s*\d+|\+)\s*$/im.test(x))return 'nivel'; return 'normal'}
  return PLANTILLAS[p]?p:'normal'}
// Dividida con secuela (aftermath): vertical, con la segunda mitad girada. Las demás divididas (y las de fusionar) se leen de costado: horizontal
const secuelaPrueba=d=>/^\s*(?:secuela|aftermath)\b/im.test(String(d.texto2||''));
const horizontalPrueba=d=>{const p=plantillaPrueba(d); return p==='batalla'||(p==='dividida'&&!secuelaPrueba(d))};
/* Doble cara: círculo con la mitad pintada (izquierda en la primera cara, derecha en la segunda) */
function indicadorCara(g,cx,cy,r,cara,c,s){
  g.beginPath(); g.arc(cx,cy,r,0,7); g.fillStyle=PAPEL; g.fill();
  g.beginPath(); g.moveTo(cx,cy-r); cara===2?g.arc(cx,cy,r,-Math.PI/2,Math.PI/2):g.arc(cx,cy,r,-Math.PI/2,Math.PI/2,true); g.closePath(); g.fillStyle=c; g.fill();
  g.beginPath(); g.arc(cx,cy,r,0,7); g.lineWidth=s*.3; g.strokeStyle=TINTAP; g.stroke();
}
/* Doble cara: pestaña al pie de la caja de texto con lo que hay del otro lado (nombre, tipo y coste o fuerza/resistencia) */
function pestana(g,x,y,w,h,o,c,s){
  rrect(g,x,y,w,h,h*.3); g.fillStyle=mezclar(c,PAPEL,.22); g.fill(); g.lineWidth=s*.2; g.strokeStyle=mezclar(c,'#000000',.6); g.stroke();
  const ax=x+s*1.5,cy=y+h/2,k=s*.7; g.beginPath(); g.moveTo(ax-k*.6,cy-k); g.lineTo(ax+k*.7,cy); g.lineTo(ax-k*.6,cy+k); g.closePath(); g.fillStyle=TINTAP; g.fill();
  const xx=x+s*2.9,cs=[...String(o.coste||'').matchAll(/\{([^}]+)\}/g)].map(m=>m[1]).slice(0,8),r=h*.32,cw=cs.length?cs.length*(2*r+s*.25):0,pt=String(o.fr||'').trim();
  let xr=x+w-s*.9; g.fillStyle=TINTAP;
  if(pt){g.font='700 '+s*2.5+'px '+FCOND; xr-=g.measureText(pt).width; g.fillText(pt,xr,cy+s*.08); xr-=s*1.1}
  cs.forEach((k,i)=>simbPrueba(g,xr-cw+r+i*(2*r+s*.25),cy,r,k)); xr-=cw+(cw?s*.6:0);
  g.font='600 '+s*2.35+'px '+FCOND; g.fillStyle=TINTAP; g.fillText(recortar(g,[String(o.nombre||'').trim(),String(o.tipo||'').trim()].filter(Boolean).join(' · '),xr-xx),xx,cy+s*.08);
}
/* Saga: números romanos en círculos del color de la carta */
function capituloSaga(g,cx,cy,nums,c,s){
  const n=nums.length,r=s*(n>2?1.35:n>1?1.75:2.15),paso=2*r+s*.3,fondo=mezclar(c,'#000000',.82);
  nums.forEach((t,i)=>{const x=cx+(i-(n-1)/2)*paso; g.beginPath(); g.arc(x,cy,r,0,7); g.fillStyle=fondo; g.fill(); g.lineWidth=s*.25; g.strokeStyle='rgba(0,0,0,.4)'; g.stroke();
    g.beginPath(); g.arc(x,cy,r-s*.45,0,7); g.lineWidth=s*.14; g.strokeStyle='rgba(255,255,255,.4)'; g.stroke();
    let fz=r*1.05; g.fillStyle='#ffffff'; do{g.font='700 '+fz+'px '+FCOND; if(g.measureText(t).width<=2*r-s*.9)break; fz-=s*.05}while(fz>s);
    g.textAlign='center'; g.fillText(t,x,cy+s*.12); g.textAlign='left'});
}
/* Batalla: defensa en una placa almenada (torre de tres almenas) */
function defensaBatalla(g,cx,cy,w,h,v,c,linea,marco,s){
  const x=cx-w/2,y=cy-h/2,m=h*.24,q=w/5,fondo=marco==='forja'?FORJAPAPEL:marco==='vitral'?VIDRIO:marco==='grabado'?GRABPERG:PAPEL;
  g.beginPath(); g.moveTo(x,y+h); g.lineTo(x,y); g.lineTo(x+q,y); g.lineTo(x+q,y+m); g.lineTo(x+2*q,y+m); g.lineTo(x+2*q,y); g.lineTo(x+3*q,y); g.lineTo(x+3*q,y+m); g.lineTo(x+4*q,y+m); g.lineTo(x+4*q,y); g.lineTo(x+w,y); g.lineTo(x+w,y+h); g.closePath();
  g.save(); g.shadowColor='rgba(0,0,0,.35)'; g.shadowBlur=s*.6; g.shadowOffsetY=s*.25; g.fillStyle=c; g.fill(); g.restore(); g.lineWidth=s*.3; g.strokeStyle=linea||'rgba(0,0,0,.4)'; g.stroke();
  rrect(g,x+s*.7,y+m+s*.55,w-s*1.4,h-m-s*1.25,s*.5); g.fillStyle=fondo; g.fill();
  g.fillStyle=TINTAP; g.font='700 '+s*3.6+'px '+FCOND; g.textAlign='center'; g.fillText(v,cx,y+m+s*.55+(h-m-s*1.25)/2+s*.12); g.textAlign='left';
}
/* Emblema: sello redondo del color de la carta con una estrella de ocho puntas */
function selloEmblema(g,cx,cy,r,c,s){
  const gr=g.createRadialGradient(cx-r*.3,cy-r*.3,r*.1,cx,cy,r); gr.addColorStop(0,mezclar(c,'#ffffff',.55)); gr.addColorStop(1,mezclar(c,'#000000',.7));
  g.save(); g.shadowColor='rgba(0,0,0,.3)'; g.shadowBlur=s*.8; g.beginPath(); g.arc(cx,cy,r,0,7); g.fillStyle=gr; g.fill(); g.restore();
  g.beginPath(); g.arc(cx,cy,r-s*.3,0,7); g.lineWidth=s*.5; g.strokeStyle='rgba(255,255,255,.7)'; g.stroke();
  g.beginPath(); g.arc(cx,cy,r-s*1.1,0,7); g.lineWidth=s*.18; g.strokeStyle='rgba(255,255,255,.45)'; g.stroke();
  g.beginPath(); for(let i=0;i<16;i++){const a=-Math.PI/2+i*Math.PI/8,rr=i%2?r*.3:r*.62; g.lineTo(cx+rr*Math.cos(a),cy+rr*Math.sin(a))} g.closePath();
  g.fillStyle='rgba(244,239,226,.93)'; g.fill(); g.lineWidth=s*.2; g.strokeStyle='rgba(0,0,0,.25)'; g.stroke();
}
/* Vehículo: rueda de seis rayos en la placa de fuerza/resistencia */
function ruedaVehiculo(g,cx,cy,r,s){
  g.strokeStyle='#f3e6cf'; g.lineWidth=s*.32; g.beginPath(); g.arc(cx,cy,r,0,7); g.stroke();
  g.lineWidth=s*.2; for(let i=0;i<6;i++){const a=i*Math.PI/3; g.beginPath(); g.moveTo(cx,cy); g.lineTo(cx+r*Math.cos(a),cy+r*Math.sin(a)); g.stroke()}
  g.beginPath(); g.arc(cx,cy,r*.3,0,7); g.fillStyle='#f3e6cf'; g.fill();
}
/* Filas de texto ya medidas (medirTexto), desde x; yy es el centro de la primera fila */
function pintarFilas(g,M,f,s,x,yy,W){
  for(const fila of M.R){
    let xx=x;
    fila.atomos.forEach((a,ai)=>{if(ai)xx+=M.esp; for(const r of a.runs){
      if(r.badge){const bw=M.anchoRun(r),bhh=f*s*.92; rrect(g,xx,yy-bhh/2,bw-f*s*.25,bhh,bhh*.3); g.fillStyle=TINTAP; g.fill(); g.fillStyle=PAPEL; g.font='600 '+f*s*.7+'px '+FSANS; g.fillText('EN',xx+f*s*.24,yy+f*s*.03); xx+=bw; continue}
      if(r.s!=null){simbPrueba(g,xx+f*s*.64,yy-f*s*.02,f*s*.56,r.s); xx+=f*s*1.28; continue}
      g.font=M.fuente(r.i||fila.amb); g.fillStyle=fila.en?'#5d6762':fila.amb?'#4a5550':TINTAP; g.fillText(r.t,xx,yy+f*s*.04); xx+=g.measureText(r.t).width}});
    yy+=M.lh; if(fila.fin)yy+=M.par;
    if(fila.sep){g.fillStyle='rgba(29,42,38,.19)'; g.fillRect(x,yy-M.lh/2,W,.25*s); yy+=M.par}
  }
  return yy;
}
/* Lealtad (diseño propio): etiqueta redondeada, verde si suma, roja si resta, gris si es 0; una flechita indica hacia dónde va */
function insigniaLealtad(g,cx,cy,w,h,costo,s){
  const t=costo[0]==='+'?1:costo[0]==='−'?-1:0,col=t>0?'#2f6b4f':t<0?'#9a3b30':'#5b605e';
  rrect(g,cx-w/2,cy-h/2,w,h,h*.3); g.fillStyle=col; g.fill(); g.lineWidth=s*.22; g.strokeStyle='rgba(0,0,0,.35)'; g.stroke();
  rrect(g,cx-w/2+s*.45,cy-h/2+s*.45,w-s*.9,h-s*.9,h*.22); g.lineWidth=s*.15; g.strokeStyle='rgba(255,255,255,.35)'; g.stroke();
  let tx=cx;
  if(t){const ax=cx-w/2+s*1.55,k=s*.62; g.beginPath(); g.moveTo(ax-k,cy+t*k*.5); g.lineTo(ax+k,cy+t*k*.5); g.lineTo(ax,cy-t*k*.75); g.closePath(); g.fillStyle='rgba(255,255,255,.9)'; g.fill(); tx=cx+s*.75}
  g.fillStyle='#ffffff'; g.font='700 '+s*3.1+'px '+FCOND; g.textAlign='center'; g.fillText(costo,tx,cy+s*.15); g.textAlign='left';
}
/* Lealtad inicial: medallón redondo de doble aro en el color de la carta */
function medallonLealtad(g,cx,cy,r,v,c,linea,marco,s){
  const fondo=marco==='forja'?FORJAPAPEL:marco==='vitral'?VIDRIO:marco==='grabado'?GRABPERG:PAPEL;
  g.save(); g.shadowColor='rgba(0,0,0,.35)'; g.shadowBlur=s*.6; g.shadowOffsetY=s*.25; g.beginPath(); g.arc(cx,cy,r,0,7); g.fillStyle=c; g.fill(); g.restore();
  g.beginPath(); g.arc(cx,cy,r,0,7); g.lineWidth=s*.3; g.strokeStyle=linea||'rgba(0,0,0,.4)'; g.stroke();
  g.beginPath(); g.arc(cx,cy,r-s*.75,0,7); g.fillStyle=fondo; g.fill(); g.lineWidth=s*.18; g.strokeStyle=linea||'rgba(29,42,38,.45)'; g.stroke();
  let fz=3.9; g.fillStyle=TINTAP; do{g.font='700 '+s*fz+'px '+FCOND; if(g.measureText(v).width<=2*(r-s*1.1))break; fz-=.1}while(fz>2.2);
  g.textAlign='center'; g.fillText(v,cx,cy+s*.15); g.textAlign='left';
}
/* d: {nombre,coste,tipo,texto,amb,fr,color,marca,sitio,origen,legendaria,rareza,simbolo,artista,numero,codigo,arte:{zoom,x,y,completo}}
   im: imagen propia; simIm: símbolo de edición propio. Devuelve {avisos, arte:{ppp, sx, sy, rect}} */
function dibujarPrueba(cv,d,im,simIm,tx){
  const marco=MARCOS[d.marco]?d.marco:'actual';
  tx=tx||(k=>({crSinNombre:'Sin nombre',crMarcaTxt:'Prueba',crPie:'Carta de prueba · no oficial',crPieTrad:'Traducción no oficial',crPieParcial:'Traducción no oficial e incompleta',crPieIngles:'Texto oficial en inglés',crNivel:'Nivel',crResolver:'Resolver',crResuelto:'Resuelto',crPrototipo:'Prototipo'})[k]);
  const land=cv.width>cv.height,g=cv.getContext('2d'),s=(land?cv.height:cv.width)/63,c=colorMarco(d),avisos=[],mm=v=>v*s,A=d.arte||{},completo=!!(A.completo&&im),info={};
  g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,cv.width,cv.height); g.textBaseline='middle'; g.textAlign='left';
  const PL=plantillaPrueba(d),PW=PL==='planeswalker',DIVH=PL==='dividida'&&land,SEC=PL==='dividida'&&!land,DIV=DIVH||SEC,LAT=!land&&(PL==='saga'||PL==='clase'),CL=PL==='nivel'&&!land,ALTA=!land&&['planeswalker','aventura','emblema','prototipo','caso'].includes(PL);
  // vertical: 63 × 88 mm; horizontal (batalla y dividida): 88 × 63 mm. Las plantillas «altas» tienen menos arte y más caja de texto
  const Wc=land?88:63,Hc=land?63:88,yP=mm(Hc),px=mm(2.6),py=mm(2.6),pw=mm(Wc-5.2),ph=mm(Hc-11.6),x0=mm(6),x1=mm(Wc-4.6),W=x1-x0,ay=mm(11.5);
  // [arte, línea de tipo, caja de texto, alto de la caja] en mm, según la plantilla. Saga y clase: arte vertical al costado y la línea de tipo abajo
  const conTexto=String(d.texto||'').trim()!=='',G=land?(DIVH?[13.5,25.8,32.2,20.4]:[16,28.6,35.6,17]):PL==='token'?(conTexto?[38,50.6,57.6,20]:[50,62.6,69.6,8]):CL?[16,28.6,35.6,42]:LAT?[60.2,72.6,12,59.2]:ALTA?[23,35.6,42.6,35]:SEC?[9,21.2,27.6,9.8]:[32,44.8,52,25.6];
  const ah=mm(G[0]),ty=mm(G[1]),tb=ty+mm(5.62),by=mm(G[2]),bh=mm(G[3]);
  // secciones: una por carta; la dividida tiene dos mitades (la segunda con sus propios campos). Cada sección: cabecera (x0…x1), arte (ax, aw), caja (bx0, bW); T la gira
  const c2=DIV&&String(d.coste2||'').trim()?colorMarco({...d,coste:d.coste2,color:'auto'}):c;
  const base={x0,x1,W,ax:x0,aw:W,bx0:x0,bW:W},d2={...d,nombre:d.nombre2,coste:d.coste2,tipo:d.tipo2,texto:d.texto2,amb:'',cara:0,otra:null};
  let fus=null; // dividida con fusionar: la línea sale de las dos mitades y va en una barra de lado a lado
  if(DIVH){const re=/^\s*(?:fusionar|fuse)\b.*$/im,q=t=>String(t||'').split('\n').filter(l=>!re.test(l)).join('\n'); fus=(String(d.texto||'').match(re)||String(d.texto2||'').match(re)||[null])[0]; if(fus){fus=fus.trim(); d2.texto=q(d2.texto)}}
  const SECS=[{...base,d:fus?{...d,texto:String(d.texto||'').split('\n').filter(l=>!/^\s*(?:fusionar|fuse)\b/i.test(l)).join('\n')}:d,PL:DIV?'normal':PL,c,im,oy:0,ay,ah,ty,tb,by,bh,ult:!(SEC||LAT)}];
  if(LAT){const k=W*.6,a=W-k-mm(1.4); Object.assign(SECS[0],PL==='saga'?{bx0:x0,bW:k,ax:x1-a,aw:a}:{ax:x0,aw:a,bx0:x1-k,bW:k})}
  if(DIVH){const L=mm(42.6),R0=mm(46.8),bfh=fus?mm(7.4):0; Object.assign(SECS[0],{x1:L,W:L-x0,ax:x0,aw:L-x0,bx0:x0,bW:L-x0,bh:bh-bfh});
    SECS.push({x0:R0,x1,W:x1-R0,ax:R0,aw:x1-R0,bx0:R0,bW:x1-R0,d:d2,PL:'normal',c:c2,im:d.im2||null,oy:0,ay,ah,ty,tb,by,bh:bh-bfh,ult:true})}
  if(SEC){const L0=mm(2.6),L1=mm(36.6); SECS.push({x0:L0,x1:L1,W:L1-L0,ax:L0,aw:L1-L0,bx0:L0,bW:L1-L0,T:[mm(3.2),mm(78.6),-Math.PI/2],d:d2,PL:'normal',c:c2,im:null,oy:mm(-3),ay:0,ah:0,ty:mm(9),tb:mm(14.62),by:mm(15.4),bh:mm(39.5),ult:false})}
  const ZONAS=[],zona=(k,x,y,w,h)=>{if(w>0&&h>0)ZONAS.push({k,r:[x,y,w,h]})};
  const enSec=(S,fn)=>{if(!S.T)return fn(); g.save(); g.translate(S.T[0],S.T[1]); g.rotate(S.T[2]); fn(); g.restore()};
  const fH=fus?mm(7.4):0,LET={texto:9,nombre:9,tipo:9},nota=(k,f)=>{LET[k]=Math.min(LET[k],f)};
  if(completo){ // arte completo: la imagen ocupa toda la carta y el texto va sobre placas claras
    const P=colocarArte(im,0,0,cv.width,cv.height,A); g.drawImage(im,P.dx,P.dy,P.dw,P.dh); Object.assign(info,{k:P.k,sx:P.sx,sy:P.sy,rect:[0,0,cv.width,cv.height]});
    const gr=g.createLinearGradient(0,yP-mm(14),0,cv.height); gr.addColorStop(0,'rgba(12,30,26,0)'); gr.addColorStop(.45,'rgba(12,30,26,.82)'); gr.addColorStop(1,'rgba(12,30,26,.92)'); g.fillStyle=gr; g.fillRect(0,yP-mm(14),cv.width,cv.height-yP+mm(14));
    rrect(g,px,py,mm(1.6),ph,mm(.8)); g.fillStyle=c; g.fill();
    g.fillStyle='rgba(244,239,226,.93)';
    for(const S of SECS)enSec(S,()=>{rrect(g,S.x0-mm(1.4),py+mm(.6)+S.oy,S.W+mm(2.4),mm(8.2),mm(1.2)); g.fill();
      rrect(g,S.x0-mm(1.4),S.ty-mm(.7),S.W+mm(2.4),mm(7.2),mm(1.2)); g.fill();
      rrect(g,S.bx0-mm(1.4),S.by-mm(.3),S.bW+mm(2.4),S.ult?yP-mm(9.4)-fH-S.by+mm(.3):S.bh+mm(.6),mm(1.2)); g.fill()})
  }
  const leg=d.legendaria!=null?!!d.legendaria:esLegendaria(d.tipo);
  const M_=completo?'actual':marco,linea=leg?ORO:null;
  let pieCol=PAPEL;
  if(!completo&&M_==='actual'){
    g.fillStyle=FONDOP; g.fillRect(0,0,cv.width,cv.height);
    rrect(g,px,py,pw,ph,mm(1.6)); g.fillStyle=c; g.fill(); g.save(); g.clip(); g.fillStyle=PAPEL; g.fillRect(px+mm(1.6),py,pw,ph); if(SEC){g.fillStyle=c2; g.fillRect(px,mm(38.6),mm(1.6),ph)} if(DIVH){g.fillStyle=c2; g.fillRect(mm(44),py,mm(1.6),fus?yP-mm(9.7)-mm(7.4)-py:ph)} g.restore();
  }else if(M_==='grabado'){ // pergamino con trama de grabado, doble filete de tinta y rombos en las esquinas
    g.fillStyle=mezclar(c,'#16110c',.4); g.fillRect(0,0,cv.width,cv.height);
    rrect(g,px,py,pw,ph,mm(.6)); g.fillStyle=GRABPERG; g.fill();
    g.save(); g.clip(); g.fillStyle=mezclar(c,GRABPERG,.2); g.fillRect(px,py,pw,mm(8.6));
    g.strokeStyle='rgba(90,60,30,.075)'; g.lineWidth=mm(.12); for(let t=-ph;t<pw;t+=mm(.8)){g.beginPath(); g.moveTo(px+t,py); g.lineTo(px+t+ph,py+ph); g.stroke()}
    g.restore();
    const lc=linea||GRABTINTA,o=mm(.7),i=mm(1.2);
    g.strokeStyle=lc; g.lineWidth=mm(.45); g.strokeRect(px+o,py+o,pw-2*o,ph-2*o); g.lineWidth=mm(.18); g.strokeRect(px+i,py+i,pw-2*i,ph-2*i);
    for(const [cx,cy] of [[px+o,py+o],[px+pw-o,py+o],[px+o,py+ph-o],[px+pw-o,py+ph-o]]){rombo(g,cx,cy,mm(1.15),mm(1.15)); g.fillStyle=c; g.fill(); g.lineWidth=mm(.3); g.strokeStyle=lc; g.stroke()}
    if(leg){const cx=px+pw/2; rombo(g,cx,py+o,mm(2.6),mm(1.7)); g.fillStyle=ORO; g.fill(); g.lineWidth=mm(.3); g.strokeStyle=GRABTINTA; g.stroke()}
  }else if(M_==='vitral'){ // vidrio de color cortado en fragmentos, con placas claras emplomadas y ventana en arco
    g.fillStyle='#16181d'; g.fillRect(0,0,cv.width,cv.height);
    rrect(g,px,py,pw,ph,mm(1.6)); const gr=g.createLinearGradient(0,py,0,py+ph); gr.addColorStop(0,mezclar(c,'#ffffff',.62)); gr.addColorStop(.5,c); gr.addColorStop(1,mezclar(c,'#000000',.72)); g.fillStyle=gr; g.fill();
    g.save(); g.clip(); const r=semillaPrueba(d.nombre),borde=()=>{const l=r()*4|0,t=r(); return l===0?[px+t*pw,py]:l===1?[px+pw,py+t*ph]:l===2?[px+t*pw,py+ph]:[px,py+t*ph]};
    for(let k=0;k<12;k++){const a=[px+r()*pw,py+r()*ph],b=borde(),e=borde(); g.beginPath(); g.moveTo(a[0],a[1]); g.lineTo(b[0],b[1]); g.lineTo(e[0],e[1]); g.closePath(); g.fillStyle=k%2?'rgba(255,255,255,.26)':'rgba(0,0,0,.22)'; g.fill()}
    g.strokeStyle=PLOMO; g.lineWidth=mm(.4); for(let k=0;k<16;k++){const a=borde(),b=borde(); g.beginPath(); g.moveTo(a[0],a[1]); g.lineTo(b[0],b[1]); g.stroke()}
    g.restore(); rrect(g,px,py,pw,ph,mm(1.6)); g.lineWidth=mm(.7); g.strokeStyle=linea||PLOMO; g.stroke();
    const placa=(x,y,w,h)=>{rrect(g,x,y,w,h,mm(1)); g.fillStyle=VIDRIO; g.fill(); g.lineWidth=mm(.6); g.strokeStyle=linea||PLOMO; g.stroke()};
    for(const S of SECS)enSec(S,()=>{placa(S.x0-mm(1.2),mm(3.9)+S.oy,S.W+mm(2),mm(6.9)); placa(S.x0-mm(1.2),S.ty-mm(.4),S.W+mm(2),S.tb-S.ty+mm(.6)); placa(S.bx0-mm(1.2),S.by-mm(.75),S.bW+mm(2),S.ult?yP-mm(9.7)-fH-S.by+mm(.75):S.bh+mm(1.3))})
    if(leg){const cx=px+pw/2; rombo(g,cx,py+mm(.2),mm(2.6),mm(1.7)); g.fillStyle=ORO; g.fill(); g.lineWidth=mm(.3); g.strokeStyle=PLOMO; g.stroke()}
  }else if(M_==='ficha'){ // ficha de fichero: papel cuadriculado, margen del color de la carta y la imagen pegada con cinta
    g.fillStyle=FICHAPAPEL; g.fillRect(0,0,cv.width,cv.height); pieCol=TINTAP;
    g.strokeStyle='rgba(70,120,160,.15)'; g.lineWidth=mm(.1); for(let x=mm(2.5);x<cv.width;x+=mm(2.5)){g.beginPath(); g.moveTo(x,0); g.lineTo(x,cv.height); g.stroke()} for(let y=mm(2.5);y<cv.height;y+=mm(2.5)){g.beginPath(); g.moveTo(0,y); g.lineTo(cv.width,y); g.stroke()}
    g.fillStyle=c; g.fillRect(mm(4.3),0,mm(.4),yP-mm(9.4)); for(const S of SECS)enSec(S,()=>{g.fillStyle=S.c; g.fillRect(S.x0,mm(10.2)+S.oy,S.W,mm(.6))});
    for(const S of SECS)enSec(S,()=>{g.fillStyle='rgba(255,255,255,.88)'; g.fillRect(S.bx0-mm(.6),S.by-mm(.6),S.bW+mm(1.2),S.bh+mm(1.2))});
    g.save(); g.setLineDash([mm(1),mm(.8)]); g.strokeStyle='rgba(29,42,38,.35)'; g.lineWidth=mm(.2); g.beginPath(); g.moveTo(mm(4.3),yP-mm(8.7)); g.lineTo(x1+mm(1.6),yP-mm(8.7)); g.stroke(); g.restore();
    if(leg){estrella(g,mm(2.2),mm(7.3),mm(1.6)); g.fillStyle=ORO; g.fill(); g.lineWidth=mm(.2); g.strokeStyle=TINTAP; g.stroke()}
  }else if(M_==='forja'){ // metal cepillado del color de la carta, placas biseladas con esquinas ochavadas y remaches
    g.fillStyle='#1b1d20'; g.fillRect(0,0,cv.width,cv.height);
    rrect(g,px,py,pw,ph,mm(1.2)); const gr=g.createLinearGradient(0,py,0,py+ph); gr.addColorStop(0,mezclar(c,'#c9cdd2',.5)); gr.addColorStop(.55,mezclar(c,'#7d838a',.55)); gr.addColorStop(1,mezclar(c,'#2c3035',.55)); g.fillStyle=gr; g.fill();
    g.save(); g.clip(); const r=semillaPrueba(d.nombre); g.lineWidth=mm(.09);
    for(let y=py;y<py+ph;y+=mm(.22)){g.strokeStyle=r()<.5?'rgba(255,255,255,'+(r()*.12).toFixed(3)+')':'rgba(0,0,0,'+(r()*.1).toFixed(3)+')'; g.beginPath(); g.moveTo(px,y); g.lineTo(px+pw,y+mm(.15)); g.stroke()}
    g.restore();
    bisel(g,()=>rrect(g,px+mm(.4),py+mm(.4),pw-mm(.8),ph-mm(.8),mm(1)),py,py+ph,mm(.8),true);
    if(leg){rrect(g,px+mm(.9),py+mm(.9),pw-mm(1.8),ph-mm(1.8),mm(.8)); g.lineWidth=mm(.3); g.strokeStyle=ORO; g.stroke()}
    const placa=(x,y,w,h,textura)=>{const cam=()=>ochava(g,x,y,w,h,mm(1.1));
      g.save(); g.shadowColor='rgba(0,0,0,.5)'; g.shadowBlur=mm(.8); g.shadowOffsetY=mm(.35); cam(); g.fillStyle=FORJAPAPEL; g.fill(); g.restore();
      if(textura){g.save(); cam(); g.clip(); const q=semillaPrueba('t'+d.nombre); for(let k=0;k<1400;k++){g.fillStyle=q()<.5?'rgba(120,95,60,.07)':'rgba(255,255,255,.35)'; g.fillRect(x+q()*w,y+q()*h,mm(.18),mm(.18))} g.restore()}
      bisel(g,cam,y,y+h,mm(.45),false);
      ochava(g,x+mm(.6),y+mm(.6),w-mm(1.2),h-mm(1.2),mm(.7)); g.lineWidth=mm(.15); g.strokeStyle=leg?ORO:'rgba(29,42,38,.3)'; g.stroke()};
    for(const S of SECS)enSec(S,()=>{placa(S.x0-mm(1.2),mm(3.9)+S.oy,S.W+mm(2),mm(6.9)); placa(S.x0-mm(1.2),S.ty-mm(.4),S.W+mm(2),S.tb-S.ty+mm(.6)); placa(S.bx0-mm(1.2),S.by-mm(.75),S.bW+mm(2),S.ult?yP-mm(9.7)-fH-S.by+mm(.75):S.bh+mm(1.3),true)})
    for(const [x,y] of [[px+mm(1.15),py+mm(1.15)],[px+pw-mm(1.15),py+mm(1.15)],[px+mm(1.15),py+ph-mm(1.15)],[px+pw-mm(1.15),py+ph-mm(1.15)]])remache(g,x,y,mm(.65),leg);
  }
  if(leg&&M_==='actual'){ // legendaria: doble filete dorado y un rombo arriba, al centro
    g.save(); g.strokeStyle=ORO; g.lineWidth=mm(.5); rrect(g,px+mm(.5),py+mm(.5),pw-mm(1),ph-mm(1),mm(1.3)); g.stroke(); g.lineWidth=mm(.2); rrect(g,px+mm(1.1),py+mm(1.1),pw-mm(2.2),ph-mm(2.2),mm(1)); g.stroke();
    const cx=px+pw/2+mm(.8); g.beginPath(); g.moveTo(cx,py-mm(1.5)); g.lineTo(cx+mm(2.6),py+mm(.3)); g.lineTo(cx,py+mm(2.1)); g.lineTo(cx-mm(2.6),py+mm(.3)); g.closePath(); g.fillStyle=ORO; g.fill(); g.lineWidth=mm(.3); g.strokeStyle=TINTAP; g.stroke(); g.restore();
  }
  let linPie=[];
  const seccion=S=>{const {d,PL,c,im,oy,ay,ah,ty,tb,by,x0,x1,W}=S,PW=PL==='planeswalker',tabH=d.otra&&!S.T&&!land?mm(4.4):0,bh=S.bh-tabH;
  // cabecera
    const costes=[...String(d.coste||'').matchAll(/\{([^}]+)\}/g)].map(m=>m[1]).slice(0,14),rs=mm(2.15),gap=mm(.5),cw=costes.length?costes.length*2*rs+(costes.length-1)*gap:0;
    costes.forEach((k,i)=>simbPrueba(g,x1-cw+rs+i*(2*rs+gap),mm(7.2)+oy,rs,k));
    const dfc=d.cara?mm(4.6):0; if(dfc)indicadorCara(g,x0+mm(1.8),mm(7.3)+oy,mm(1.75),d.cara,c,s);
    const maxN=W-cw-(cw?mm(1.5):0)-dfc; let fn=4.3,nom=String(d.nombre||'').trim()||tx('crSinNombre');
    g.fillStyle=TINTAP; do{g.font='700 '+mm(fn)+'px '+FCOND; if(g.measureText(nom).width<=maxN)break; fn-=.05}while(fn>3);
    nota('nombre',fn); if(g.measureText(nom).width>maxN){nom=recortar(g,nom,maxN); avisos.push('nombre')}
    g.fillText(nom,(PL==='token'||PL==='emblema')&&!cw&&!dfc?x0+(W-g.measureText(nom).width)/2:x0+dfc,mm(7.4)+oy);
    // ventana de arte (en saga y clase, una columna al costado)
    if(ah>0){const x0=S.ax,W=S.aw,x1=S.ax+S.aw;
    const forma=()=>M_==='vitral'?arco(g,x0,ay,W,ah,ah<mm(12)?ah*.45:mm(8)):M_==='actual'?rrect(g,x0,ay,W,ah,mm(1)):(g.beginPath(),g.rect(x0,ay,W,ah));
    if(!completo&&M_==='ficha'){g.save(); g.shadowColor='rgba(0,0,0,.22)'; g.shadowBlur=mm(1.2); g.shadowOffsetY=mm(.35); g.fillStyle='#ffffff'; g.fillRect(x0-mm(.9),ay-mm(.9),W+mm(1.8),ah+mm(1.8)); g.restore()}
    if(!completo){
      g.save(); forma(); g.clip();
      if(im){const P=colocarArte(im,x0,ay,W,ah,A); g.drawImage(im,P.dx,P.dy,P.dw,P.dh); Object.assign(info,{k:P.k,sx:P.sx,sy:P.sy,rect:[x0,ay,W,ah]})}
      else{g.fillStyle=mezclar(c,PAPEL,.14); g.fillRect(x0,ay,W,ah); patronPrueba(g,d.nombre,c,x0,ay,W,ah); if(PL==='emblema')selloEmblema(g,x0+W/2,ay+ah/2,Math.min(W,ah)/2-mm(1.6),c,s)}
    }else g.save();
    if(d.marca!==false){const alto=ah>W*1.6; g.save(); g.translate(x0+W/2,ay+ah/2); g.rotate((alto?-66:-24)*Math.PI/180); g.font='700 '+(alto?Math.min(mm(11),W*.42):mm(11))+'px '+FCOND; g.textAlign='center';
      try{g.letterSpacing=mm(.6)+'px'}catch(e){} g.lineWidth=mm(.22); g.strokeStyle='rgba(29,42,38,.24)'; g.fillStyle='rgba(255,255,255,.2)'; g.fillText(tx('crMarcaTxt'),0,0); g.strokeText(tx('crMarcaTxt'),0,0); g.restore()}
    g.restore();
    if(!completo){
      if(M_==='actual'){forma(); g.strokeStyle='rgba(29,42,38,.33)'; g.lineWidth=mm(.3); g.stroke()}
      else if(M_==='grabado'){g.strokeStyle=linea||GRABTINTA; g.lineWidth=mm(.18); g.strokeRect(x0,ay,W,ah); g.lineWidth=mm(.45); g.strokeRect(x0-mm(.6),ay-mm(.6),W+mm(1.2),ah+mm(1.2))}
      else if(M_==='vitral'){forma(); g.strokeStyle=linea||PLOMO; g.lineWidth=mm(.8); g.stroke()}
      else if(M_==='forja'){bisel(g,()=>{g.beginPath(); g.rect(x0-mm(.3),ay-mm(.3),W+mm(.6),ah+mm(.6))},ay,ay+ah,mm(.6),false); g.lineWidth=mm(.15); g.strokeStyle=linea||'rgba(0,0,0,.55)'; g.strokeRect(x0,ay,W,ah)}
      else if(M_==='ficha'){g.fillStyle='rgba(232,219,178,.78)'; for(const [cx,a] of [[x0+mm(1.5),-38],[x1-mm(1.5),38]]){g.save(); g.translate(cx,ay+mm(.4)); g.rotate(a*Math.PI/180); g.fillRect(-mm(4.5),-mm(1.4),mm(9),mm(2.8)); g.restore()}}
    }
      if(d.otra&&land&&!S.T)pestana(g,x0+mm(1),ay+ah-mm(4.6),W-mm(2),mm(3.6),d.otra,c,s); // horizontal: la pestaña va al pie del arte
    }
    if(info.k){info.ppp=Math.round(25.4*s/info.k); if(info.ppp<150)avisos.push('resolucion')}
    // línea de tipo: tipo, puntos de color y símbolo de edición
    if(!completo){
      if(M_==='grabado'){g.fillStyle=mezclar(c,GRABPERG,.2); g.fillRect(x0,ty,W,tb-ty); g.fillStyle=linea||GRABTINTA; g.fillRect(x0,ty,W,mm(.3)); g.fillRect(x0,tb,W,mm(.3))}
      else if(M_==='actual'||M_==='ficha'){g.fillStyle='rgba(29,42,38,.25)'; g.fillRect(x0,ty,W,mm(.3)); g.fillRect(x0,tb,W,mm(.3))}
    }
    const sh=d.simbolo&&(d.simbolo!=='propio'||simIm)?mm(4.2):0,sx=x1-sh/2; if(sh)simEdicion(g,sx,ty+mm(2.9),sh,d.simbolo,d.rareza||'C',simIm);
    // puntos de color: del coste; sin coste, el indicador de color (caras traseras) o, en las fichas, el color elegido. Tierras y emblemas quedan vacíos
    let cols=coloresPrueba(d.coste); if(!cols.length)cols=d.indicador&&d.indicador.length?d.indicador:PL==='token'&&'WUBRG'.includes(d.color)&&d.color.length===1?[d.color]:[];
    const dr=mm(.85),dg=mm(.6),dw=5*2*dr+4*dg,dx0=x1-(sh?sh+mm(1.4):0)-dw;
    'WUBRG'.split('').forEach((k,i)=>{const cx=dx0+dr+i*(2*dr+dg),cy=ty+mm(2.95); g.beginPath(); g.arc(cx,cy,dr,0,7); if(cols.includes(k)){g.fillStyle=PCOL[k]; g.fill()}else{g.lineWidth=mm(.3); g.strokeStyle='rgba(29,42,38,.4)'; g.stroke()}});
    let ft=3.2,tipo=String(d.tipo||'').trim(); const maxT=dx0-x0-mm(1.5); g.fillStyle=TINTAP;
    do{g.font='600 '+mm(ft)+'px '+FCOND; if(g.measureText(tipo).width<=maxT)break; ft-=.05}while(ft>2.4);
    nota('tipo',ft); if(g.measureText(tipo).width>maxT){tipo=recortar(g,tipo,maxT); avisos.push('tipo')}
    g.fillText(tipo,x0,ty+mm(3));
    // caja de texto (en saga y clase, la columna de al lado del arte)
    {const x0=S.bx0,W=S.bW,x1=S.bx0+S.bW;
    const lin=String(d.texto||'').split('\n').map(t=>t.replace(/\s+$/,'')).filter(t=>t.trim()).map(t=>/^EN:\s*/i.test(t)?{t:t.replace(/^EN:\s*/i,''),en:true}:{t});
    const amb=String(d.amb||'').trim(),todo=amb?lin.concat(amb.split('\n').filter(t=>t.trim()).map(t=>({t,amb:true}))):lin;
    if(amb&&lin.length)lin[lin.length-1].sep=true;
    // franjas: cada habilidad en su franja, con una marca a la izquierda (lealtad o capítulos); las líneas sin marca ocupan todo el ancho
    const franjas=(items,iw,ih,marca,cronologia)=>{const sep=mm(1.6),pad=mm(.9); let f=2.95,B,tot;
      do{tot=0; B=items.map(h=>{const Wi=h.m?W-iw-sep:W,M=medirTexto(g,s,f,[h.L],Wi),hh=Math.max(M.alto,h.m?ih:0)+2*pad; tot+=hh; return {h,M,hh,Wi}}); if(tot<=bh)break; f-=.05}while(f>2.1); nota('texto',f);
      if(tot>bh)avisos.push('texto');
      const extra=B.length?Math.max(0,(bh-tot)/B.length):0,pos=[];
      g.save(); g.beginPath(); g.rect(x0-mm(.5),by,W+mm(1),bh); g.clip();
      let y=by;
      B.forEach((b,i)=>{const hh=b.hh+extra;
        if(i%2){g.fillStyle='rgba(29,42,38,.06)'; g.fillRect(x0-mm(.5),y,W+mm(1),hh)}
        if(i){g.fillStyle='rgba(29,42,38,.16)'; g.fillRect(x0,y,W,mm(.2))}
        pintarFilas(g,b.M,f,s,b.h.m?x0+iw+sep:x0,y+(hh-b.M.alto)/2+b.M.lh/2,b.Wi);
        if(b.h.m)pos.push([x0+iw/2,y+hh/2,b.h.m]);
        y+=hh});
      if(cronologia&&pos.length>1){g.strokeStyle=mezclar(c,'#000000',.8); g.lineWidth=mm(.55); g.beginPath(); g.moveTo(pos[0][0],pos[0][1]); g.lineTo(pos[pos.length-1][0],pos[pos.length-1][1]); g.stroke()}
      pos.forEach(([x,y,m])=>marca(x,y,m));
      g.restore()};
    const ambL=amb?amb.split('\n').filter(t=>t.trim()).map(t=>({m:null,L:{t,amb:true}})):[];
    if(PW){ // planeswalker: costes de lealtad «+1:», «−2:», «0:»
      const it=lin.map(L=>{const m=/^\s*\[?([+\-−–]\s?(?:\d+|X)|0)\]?\s*:\s*(.*)$/i.exec(L.t); return m?{m:m[1].replace(/\s/g,'').replace(/^[-–]/,'−').toUpperCase(),L:{...L,t:m[2]}}:{m:null,L}});
      franjas(it.concat(ambL),mm(8.6),mm(4.6),(x,y,m)=>insigniaLealtad(g,x,y,mm(8.6),mm(4.6),m,s));
    }else if(PL==='saga'){ // saga: capítulos «I —», «I, II —», unidos por una línea de tiempo
      const it=lin.map(L=>{const m=/^\s*([IVX]+(?:\s*,\s*[IVX]+)*)\s*[—–-]\s*(.*)$/.exec(L.t); return m?{m:m[1].split(',').map(x=>x.trim()),L:{...L,t:m[2]}}:{m:null,L}});
      franjas(it.concat(ambL),LAT?mm(7.6):mm(8.6),mm(4.4),(x,y,m)=>capituloSaga(g,x,y,m,c,s),true);
    }else if(PL==='clase'||PL==='caso'){ // clase: el nivel 1 arriba y cada «{coste}: Nivel N» abre una banda; caso: «Resolver —» y «Resuelto —» abren la suya
      const secs=[{et:null,costo:'',L:[]}];
      for(const L of lin){let m;
        if(PL==='clase'&&(m=/^(.*\{[^}]+\}.*?)\s*:\s*(?:nivel|level)\s+(\d+)\s*$/i.exec(L.t)))secs.push({et:tx('crNivel')+' '+m[2],costo:m[1],L:[]});
        else if(PL==='caso'&&(m=/^\s*(resolver|to solve|resuelto|solved)\s*[—–-]\s*(.*)$/i.exec(L.t))){const ok=/^(?:resuelto|solved)/i.test(m[1]); secs.push({et:tx(ok?'crResuelto':'crResolver'),ok,costo:'',L:m[2].trim()?[{...L,t:m[2].trim()}]:[]})}
        else secs[secs.length-1].L.push(L)}
      if(amb)secs[secs.length-1].L.push(...ambL.map(x=>x.L));
      const hH=mm(4.2),pad=mm(.6); let f=2.95,B,tot;
      do{tot=0; B=secs.filter(x=>x.L.length||x.et).map(x=>{const M=x.L.length?medirTexto(g,s,f,x.L,W):null,hh=(x.et?hH:0)+(M?M.alto+2*pad:0); tot+=hh; return {x,M,hh}}); if(tot<=bh)break; f-=.05}while(f>2.1); nota('texto',f);
      if(tot>bh)avisos.push('texto');
      const conTexto=B.filter(b=>b.M).length,extra=conTexto?Math.max(0,(bh-tot)/conTexto):0;
      g.save(); g.beginPath(); g.rect(x0-mm(.5),by,W+mm(1),bh); g.clip();
      let y=by;
      for(const b of B){
        if(b.x.et){rrect(g,x0-mm(.5),y,W+mm(1),hH,mm(.9)); g.fillStyle=mezclar(c,PAPEL,b.x.ok?.5:.3); g.fill(); g.lineWidth=mm(.2); g.strokeStyle=mezclar(c,'#000000',.7); g.stroke();
          g.fillStyle=TINTAP; g.font='700 '+mm(3)+'px '+FCOND; g.fillText(b.x.et,x0+mm(.9),y+hH/2+mm(.1));
          const cs=[...b.x.costo.matchAll(/\{([^}]+)\}/g)].map(m=>m[1]),r=mm(1.55); cs.forEach((k,i)=>simbPrueba(g,x1-mm(.4)-r-(cs.length-1-i)*(2*r+mm(.35)),y+hH/2,r,k));
          if(b.x.ok){const cx=x1-mm(1.9),cy=y+hH/2,rr=mm(1.45); g.beginPath(); g.arc(cx,cy,rr,0,7); g.fillStyle=mezclar(c,'#000000',.75); g.fill(); g.beginPath(); g.moveTo(cx-rr*.5,cy); g.lineTo(cx-rr*.1,cy+rr*.42); g.lineTo(cx+rr*.55,cy-rr*.45); g.lineWidth=mm(.35); g.strokeStyle='#ffffff'; g.stroke()}
          y+=hH}
        if(b.M){pintarFilas(g,b.M,f,s,x0,y+pad+extra/2+b.M.lh/2,W); y+=b.M.alto+2*pad+extra}
      }
      g.restore();
    }else if(PL==='aventura'){ // aventura: el hechizo en su página, a la izquierda de la caja; la carta principal a la derecha
      const av=String(d.texto2||'').split('\n').map(t=>t.replace(/\s+$/,'')).filter(t=>t.trim()).map(t=>/^EN:\s*/i.test(t)?{t:t.replace(/^EN:\s*/i,''),en:true}:{t});
      const nom2=String(d.nombre2||'').trim()||tx('crSinNombre'),tipo2=String(d.tipo2||'').trim(),cs=[...String(d.coste2||'').matchAll(/\{([^}]+)\}/g)].map(m=>m[1]).slice(0,10);
      const ca=String(d.coste2||'').trim()?colorMarco({coste:d.coste2,color:'auto'}):c,gp=mm(1.3),Wa=(W-gp)*.56,Wm=W-Wa-gp,xm=x0+Wa+gp,pin=mm(1); let f=2.95,Ma,Mc,hp;
      do{Ma=medirTexto(g,s,f,av,Wa-2*pin); Mc=medirTexto(g,s,f,todo,Wm); hp=pin+f*s*1.45+f*s*1.3+Ma.alto+pin; if(hp<=bh&&Mc.alto<=bh)break; f-=.05}while(f>2.1); nota('texto',f);
      if(hp>bh||Mc.alto>bh)avisos.push('texto');
      g.save(); g.beginPath(); g.rect(x0-mm(.7),by,W+mm(1.4),bh); g.clip();
      rrect(g,x0-mm(.6),by,Wa+mm(.6),bh,mm(1.2)); g.fillStyle=mezclar(ca,PAPEL,.14); g.fill(); g.save(); g.clip(); g.fillStyle=ca; g.fillRect(x0-mm(.6),by,mm(.9),bh); g.restore();
      rrect(g,x0-mm(.6),by,Wa+mm(.6),bh,mm(1.2)); g.lineWidth=mm(.22); g.strokeStyle=mezclar(ca,'#000000',.7); g.stroke();
      const r=f*s*.48,cw2=cs.length?cs.length*(2*r+mm(.25)):0,yN=by+pin+f*s*.72,maxN2=Wa-2*pin-cw2-mm(.8);
      cs.forEach((k,i)=>simbPrueba(g,x0+Wa-pin-cw2+r+i*(2*r+mm(.25)),yN,r,k));
      let fz=f*1.15; g.fillStyle=TINTAP; do{g.font='700 '+fz*s+'px '+FCOND; if(g.measureText(nom2).width<=maxN2)break; fz-=.05}while(fz>f*.8); nota('nombre',fz);
      if(g.measureText(nom2).width>maxN2)avisos.push('nombre'); g.fillText(recortar(g,nom2,maxN2),x0+pin,yN+f*s*.05);
      g.fillStyle='#4a5550'; g.font='600 '+f*s*.95+'px '+FCOND; g.fillText(recortar(g,tipo2,Wa-2*pin),x0+pin,by+pin+f*s*1.45+f*s*.6);
      pintarFilas(g,Ma,f,s,x0+pin,by+pin+f*s*1.45+f*s*1.3+Ma.lh/2,Wa-2*pin);
      pintarFilas(g,Mc,f,s,xm,by+Mc.lh/2,Wm);
      g.restore();
    }else if(PL==='nivel'){ // nivel: «Subir de nivel» arriba; cada «NIVEL 2-4» abre una banda con su fuerza/resistencia a la derecha
      const secs=[{nv:null,pt:'',L:[]}];
      for(const L of lin){const t=L.t.trim(),m=/^(?:nivel|level)\s+(\d+\s*[-–]\s*\d+|\d+\s*\+)$/i.exec(t),cur=secs[secs.length-1];
        if(m){secs.push({nv:m[1].replace(/\s/g,'').replace('–','-'),pt:'',L:[]}); continue}
        if(cur.nv&&!cur.pt&&!cur.L.length&&/^[\dX*+−-]+\/[\dX*+−-]+$/i.test(t)){cur.pt=t; continue}
        cur.L.push(L)}
      if(amb)secs[secs.length-1].L.push(...ambL.map(x=>x.L));
      const hH=mm(4.6),pad=mm(.6); let f=2.95,B,tot;
      do{tot=0; B=secs.filter(x=>x.L.length||x.nv).map(x=>{const M=x.L.length?medirTexto(g,s,f,x.L,W):null,hh=(x.nv?hH:0)+(M?M.alto+2*pad:0); tot+=hh; return {x,M,hh}}); if(tot<=bh)break; f-=.05}while(f>2.1); nota('texto',f);
      if(tot>bh)avisos.push('texto');
      const conT=B.filter(b=>b.M).length,extra=conT?Math.max(0,(bh-tot)/conT):0;
      g.save(); g.beginPath(); g.rect(x0-mm(.5),by,W+mm(1),bh); g.clip();
      let y=by;
      for(const b of B){
        if(b.x.nv){rrect(g,x0-mm(.5),y,W+mm(1),hH,mm(.9)); g.fillStyle=mezclar(c,PAPEL,.3); g.fill(); g.lineWidth=mm(.2); g.strokeStyle=mezclar(c,'#000000',.7); g.stroke();
          g.fillStyle=TINTAP; g.font='700 '+mm(3)+'px '+FCOND; g.fillText(tx('crNivel')+' '+b.x.nv,x0+mm(.9),y+hH/2+mm(.1));
          if(b.x.pt){g.font='700 '+mm(3.2)+'px '+FCOND; const w2=Math.max(mm(8),g.measureText(b.x.pt).width+mm(2.6)),bx2=x1+mm(.2)-w2; rrect(g,bx2,y+mm(.45),w2,hH-mm(.9),mm(.8)); g.fillStyle=PAPEL; g.fill(); g.lineWidth=mm(.25); g.strokeStyle=mezclar(c,'#000000',.7); g.stroke();
            g.fillStyle=TINTAP; g.textAlign='center'; g.fillText(b.x.pt,bx2+w2/2,y+hH/2+mm(.1)); g.textAlign='left'}
          y+=hH}
        if(b.M){pintarFilas(g,b.M,f,s,x0,y+pad+extra/2+b.M.lh/2,W); y+=b.M.alto+2*pad+extra}
      }
      g.restore();
    }else if(PL==='prototipo'){ // prototipo: banda oscura arriba con el coste y la fuerza/resistencia del prototipo; debajo, el resto del texto
      let pr=null; const resto=[];
      for(const L of lin){const m=!pr&&/^\s*(?:prototipo|prototype)\s+((?:\{[^}]+\})+)\s*[—–-]\s*([^\s(]+)\s*(.*)$/i.exec(L.t); if(m){pr={costo:m[1],pt:m[2]}; if(m[3].trim())resto.push({...L,t:m[3].trim()})} else resto.push(L)}
      const lineas=amb?resto.concat(ambL.map(x=>x.L)):resto,hB=pr?mm(5.4):0,gp=pr?mm(1):0; let f=2.95,M;
      do{M=medirTexto(g,s,f,lineas,W); if(M.alto<=bh-hB-gp)break; f-=.05}while(f>2.1); nota('texto',f);
      if(M.alto>bh-hB-gp)avisos.push('texto');
      g.save(); g.beginPath(); g.rect(x0-mm(.5),by,W+mm(1),bh); g.clip();
      if(pr){rrect(g,x0-mm(.5),by,W+mm(1),hB,mm(1)); g.fillStyle=mezclar(c,'#20262a',.5); g.fill(); g.lineWidth=mm(.2); g.strokeStyle='rgba(0,0,0,.4)'; g.stroke();
        g.fillStyle='#ffffff'; g.font='700 '+mm(3.1)+'px '+FCOND; g.fillText(tx('crPrototipo'),x0+mm(.9),by+hB/2+mm(.1)); const lw=g.measureText(tx('crPrototipo')).width;
        const cs=[...pr.costo.matchAll(/\{([^}]+)\}/g)].map(m=>m[1]),r=mm(1.6); cs.forEach((k,i)=>simbPrueba(g,x0+mm(.9)+lw+mm(1.4)+r+i*(2*r+mm(.35)),by+hB/2,r,k));
        g.font='700 '+mm(3.2)+'px '+FCOND; const w2=Math.max(mm(8),g.measureText(pr.pt).width+mm(2.6)),bx2=x1+mm(.2)-w2; rrect(g,bx2,by+mm(.6),w2,hB-mm(1.2),mm(.8)); g.fillStyle=PAPEL; g.fill();
        g.fillStyle=TINTAP; g.textAlign='center'; g.fillText(pr.pt,bx2+w2/2,by+hB/2+mm(.1)); g.textAlign='left'}
      pintarFilas(g,M,f,s,x0,by+hB+gp+M.lh/2,W);
      g.restore();
    }else{
      let f=2.95,M; do{M=medirTexto(g,s,f,todo,W); if(M.alto<=bh)break; f-=.05}while(f>2.1); nota('texto',f);
      if(M.alto>bh)avisos.push('texto');
      g.save(); g.beginPath(); g.rect(x0-mm(.5),by,W+mm(1),bh); g.clip();
      pintarFilas(g,M,f,s,x0,by+M.lh/2,W);
      g.restore();
    }
    if(S===SECS[0])linPie=lin;
    if(tabH)pestana(g,x0,by+bh+mm(.6),W,mm(3.6),d.otra,c,s);
    }};
  SECS.forEach(S=>enSec(S,()=>seccion(S)));
  // Dónde está cada parte, para que tocar la carta lleve a su campo (la mitad girada de la secuela queda fuera)
  SECS.forEach((S,i)=>{if(S.T)return; const n=i?'2':''; zona('arte'+n,S.ax,S.ay,S.aw,S.ah); zona('texto'+n,S.bx0,S.by,S.bW,S.bh); zona('tipo'+n,S.x0,S.ty,S.W,S.tb-S.ty); zona('nombre'+n,S.x0,mm(3.9)+S.oy,S.W*.66,mm(6.9)); zona('coste'+n,S.x0+S.W*.66,mm(3.9)+S.oy,S.W*.34,mm(6.9))});
  // dividida: filete entre las dos mitades
  if(DIV&&(M_==='actual'||M_==='grabado'||M_==='ficha')){g.fillStyle=M_==='grabado'?(linea||GRABTINTA):'rgba(29,42,38,.45)'; if(SEC)g.fillRect(x0-mm(1),mm(38.6),W+mm(2),mm(.35)); else g.fillRect(mm(44.65),py+mm(1),mm(.35),yP-mm(10.4)-fH-py)}
  // fusionar: barra de lado a lado, debajo de las dos mitades, en los dos colores
  if(fus){const bx0=x0-mm(.5),bw=W+mm(1),byy=yP-mm(9.7)-mm(7),bhh=mm(6.6),gr=g.createLinearGradient(bx0,0,bx0+bw,0); gr.addColorStop(0,mezclar(c,PAPEL,.35)); gr.addColorStop(1,mezclar(c2,PAPEL,.35));
    rrect(g,bx0,byy,bw,bhh,mm(1)); g.fillStyle=gr; g.fill(); g.lineWidth=mm(.25); g.strokeStyle=linea||'rgba(29,42,38,.5)'; g.stroke();
    let f=2.6,M; do{M=medirTexto(g,s,f,[{t:fus}],bw-mm(2)); if(M.alto<=bhh-mm(.6))break; f-=.05}while(f>1.9); nota('texto',f); if(M.alto>bhh-mm(.6))avisos.push('texto');
    pintarFilas(g,M,f,s,bx0+mm(1),byy+(bhh-M.alto)/2+M.lh/2,bw-mm(2))}
  // pie: marca de prueba (siempre), artista y número, origen del texto; fuerza/resistencia a la derecha
  const fr=String(d.fr||'').trim(); let bx=x1+mm(1.4);
  if(fr&&PW){medallonLealtad(g,x1-mm(1.8),yP-mm(4.7),mm(3.1),fr,c,linea,M_,s); bx=x1-mm(4.9)}
  else if(fr&&PL==='batalla'){defensaBatalla(g,x1-mm(2.8),yP-mm(4.6),mm(8.4),mm(6.2),fr,c,linea,M_,s); bx=x1-mm(7)}
  else if(fr&&PL==='vehiculo'){g.font='700 '+mm(4)+'px '+FCOND; const tw=g.measureText(fr).width,bw=tw+mm(8.2),byy=yP-mm(7.3),bhh=mm(5.4); bx=x1+mm(1.4)-bw;
    const gr=g.createLinearGradient(0,byy,0,byy+bhh); gr.addColorStop(0,'#b08a5e'); gr.addColorStop(1,'#6e5033');
    g.save(); g.shadowColor='rgba(0,0,0,.35)'; g.shadowBlur=mm(.6); g.shadowOffsetY=mm(.25); ochava(g,bx,byy,bw,bhh,mm(1.1)); g.fillStyle=gr; g.fill(); g.restore();
    ochava(g,bx,byy,bw,bhh,mm(1.1)); g.lineWidth=mm(.3); g.strokeStyle=linea||'rgba(0,0,0,.45)'; g.stroke();
    ochava(g,bx+mm(4),byy+mm(.7),bw-mm(4.7),bhh-mm(1.4),mm(.6)); g.fillStyle=PAPEL; g.fill();
    ruedaVehiculo(g,bx+mm(2.1),byy+bhh/2,mm(1.45),s);
    g.fillStyle=TINTAP; g.font='700 '+mm(4)+'px '+FCOND; g.fillText(fr,bx+mm(5.3),byy+bhh/2+mm(.1))}
  else if(fr){g.font='700 '+mm(4)+'px '+FCOND; const tw=g.measureText(fr).width,bw=tw+mm(4.6),byy=yP-mm(7.3),bhh=mm(5.4); bx=x1+mm(1.4)-bw;
    if(M_==='grabado'){ochava(g,bx,byy,bw,bhh,mm(1.2)); g.fillStyle=GRABPERG; g.fill(); g.lineWidth=mm(.45); g.strokeStyle=linea||GRABTINTA; g.stroke(); ochava(g,bx+mm(.7),byy+mm(.7),bw-mm(1.4),bhh-mm(1.4),mm(.8)); g.lineWidth=mm(.25); g.strokeStyle=c; g.stroke()}
    else if(M_==='vitral'){rrect(g,bx,byy,bw,bhh,mm(1.4)); g.fillStyle=c; g.fill(); rrect(g,bx+mm(.8),byy+mm(.8),bw-mm(1.6),bhh-mm(1.6),mm(.9)); g.fillStyle=VIDRIO; g.fill(); rrect(g,bx,byy,bw,bhh,mm(1.4)); g.lineWidth=mm(.6); g.strokeStyle=linea||PLOMO; g.stroke()}
    else if(M_==='forja'){const cam=()=>ochava(g,bx,byy,bw,bhh,mm(1.1)),gr=g.createLinearGradient(0,byy,0,byy+bhh); gr.addColorStop(0,mezclar(c,'#d5d9dd',.45)); gr.addColorStop(1,mezclar(c,'#4a4f55',.55));
      g.save(); g.shadowColor='rgba(0,0,0,.5)'; g.shadowBlur=mm(.8); g.shadowOffsetY=mm(.3); cam(); g.fillStyle=gr; g.fill(); g.restore(); bisel(g,cam,byy,byy+bhh,mm(.45),true);
      ochava(g,bx+mm(.8),byy+mm(.8),bw-mm(1.6),bhh-mm(1.6),mm(.6)); g.fillStyle=FORJAPAPEL; g.fill(); g.lineWidth=mm(.15); g.strokeStyle=linea||'rgba(29,42,38,.35)'; g.stroke()}
    else if(M_==='ficha'){g.fillStyle=FICHAPAPEL; g.fillRect(bx,byy,bw,bhh); g.strokeStyle=c; g.lineWidth=mm(.45); g.strokeRect(bx,byy,bw,bhh); g.lineWidth=mm(.18); g.strokeRect(bx+mm(.7),byy+mm(.7),bw-mm(1.4),bhh-mm(1.4))}
    else{rrect(g,bx,byy,bw,bhh,mm(1)); g.fillStyle=c; g.fill(); g.save(); g.clip(); g.fillStyle=PAPEL; g.fillRect(bx+mm(1),byy,bw,bhh); g.restore()}
    g.fillStyle=TINTAP; g.fillText(fr,bx+mm(2.8),byy+bhh/2+mm(.1))}
  const maxP=bx-mm(1.2)-mm(3.2); zona('pie',0,yP-mm(8.4),maxP+mm(3.2),mm(8.4)); if(fr)zona('fr',bx-mm(.6),yP-mm(9),x1+mm(2.4)-bx,mm(8.4));
  const rl={C:'C',U:'I',R:'R',M:'M',S:'E'}[d.rareza||''];
  // línea de coleccionista: ilustrador, número, código de edición, idioma (ES, o EN si el texto es el oficial en inglés) y letra de rareza
  const num=String(d.numero||'').trim(),cod=String(d.codigo||'').trim().toUpperCase(),idi=d.idioma!=null?String(d.idioma):d.origen==='oficial'?'EN':'ES';
  const firma=[d.artista&&String(d.artista).trim()?'Ilus. '+String(d.artista).trim():'',num,cod,num||cod?idi:'',d.simbolo&&rl?rl:''].filter(Boolean).join(' · ');
  const sub=d.origen==='traduccion'?tx(linPie.some(l=>l.en)?'crPieParcial':'crPieTrad'):d.origen==='oficial'?tx('crPieIngles'):'';
  let extra=[firma,sub,d.sitio?'anatomiadeunacarta.com':''].filter(Boolean); if(extra.length>2)extra=[extra[0],extra.slice(1).join(' · ')];
  g.fillStyle=pieCol; g.font='600 '+mm(2.7)+'px '+FSANS; g.fillText(recortar(g,tx('crPie'),maxP),mm(3.2),yP-mm(6.6));
  g.font='500 '+mm(2)+'px '+FSANS; extra.forEach((t,i)=>{g.globalAlpha=i?.72:.88; g.fillText(recortar(g,t,maxP),mm(3.2),yP-mm(4.05-i*2.25))}); g.globalAlpha=1;
  return {avisos:[...new Set(avisos)],arte:info,marco,plantilla:PL,horizontal:land,letra:LET,zonas:ZONAS};
}

