/* ---- Identificador: lámina de composición, precio de referencia, pestañas de detalle y galería de impresiones ---- */
// Dónde está cada parte en la carta, en % del ancho y del alto, para los marcos comunes. Los demás (futurista, sin borde,
// showcase, arte extendido, cartas apaisadas o de dos caras) no llevan números: solo la lista.
// Los números van sobre el borde negro, a la altura de cada parte: así no tapan el nombre, el tipo ni las habilidades.
const LAMPOS={'1993':[[0,7],[0,38],[0,57.8],[100,57.8],[0,74],[97,96.5]],'1997':[[0,7],[0,38],[0,57.5],[100,57.5],[0,73.5],[97,96.5]],
  '2003':[[0,6.5],[0,38],[0,57.3],[100,57.3],[0,73],[97,96.5]],'2015':[[0,6.3],[0,38],[0,57],[100,57],[0,73],[97,96],[0,95.5]]};   // el 7 (línea de colección, abajo a la izquierda) existe desde el marco 2015
// Código de idioma impreso en la línea de colección (el español es «SP»)
const IDIOMA_IMP={en:'EN',es:'SP',fr:'FR',de:'DE',it:'IT',pt:'PT',ja:'JP',ru:'RU',ko:'KO',zhs:'CS',zht:'CT'};
// Zona de cada parte para resaltarla sobre la carta (x, y, ancho, alto en % de la carta), en el orden de la lista.
// El marco y el borde no son un recorte: se marcan con su propia forma.
const LAMZ={'2015':[[4.5,4,91,6.8],'marco',[3.8,54.6,92.4,6.4],[83.6,54.9,9.6,5.8],[5,61.6,90,31.2,'caja'],'borde',[3,93.5,40,5.2]],
  '2003':[[5,4.2,90,6.4],'marco',[5,55.2,90,6.2],[77.5,55.2,15,6.2],[6,62.2,88,29.5,'caja'],'borde'],
  '1997':[[6,4.3,88,6.2],'marco',[6,55.3,88,6.3],[82,55.5,11,5.9],[7,62.3,86,29,'caja'],'borde'],
  '1993':[[6,4.3,88,6.2],'marco',[6,55.5,88,6.3],[82,55.7,11,5.9],[7,62.5,86,29,'caja'],'borde']};
let LAMACT=null,LAMFIJA=-1;
// Partes que se señalan, según el tipo de carta (lienzo «La anatomía con cartas reales»). Cada número: [parte (1…), lado, alto %, punta %]
// lado L/R: a qué costado de la carta va el círculo; la punta es hasta dónde entra la línea, en % del ancho de la carta.
const ANP={normal:[[1,'L',6,5],[2,'L',56.5,5],[3,'R',56.5,93],[4,'R',70,95],[5,'L',95.5,14]],
  pw3:[[1,'L',5.5,5],[2,'L',58.3,5],[3,'R',58.3,93],[4,'L',66.3,8],[5,'R',75,95],[6,'R',91.5,92],[7,'L',96.5,14]],   // hasta tres habilidades: la línea de tipo va más abajo
  pw:[[1,'L',5.5,5],[2,'L',53.5,5],[3,'R',53.5,93],[4,'L',59.5,6],[5,'R',72,95],[6,'R',91.5,92],[7,'L',96.5,14]],pw5:[[1,'L',5.5,5],[2,'L',53.5,5],[3,'R',53.5,93],[4,'R',78,95],[5,'L',96.5,14]],
  split:[[1,'L',88,12],[2,'L',70,45],[3,'L',26,45],[4,'R',75,80],[5,'L',96.5,14]],
  saga:[[1,'L',6.5,5],[2,'L',60,12],[3,'L',87.5,4],[4,'R',87.5,93],[5,'L',96.5,14]],
  aventura:[[1,'L',6.5,5],[2,'L',58.5,5],[3,'R',58.5,93],[4,'L',80,4],[5,'R',72,95],[6,'L',96.5,14]],
  tierra:[[1,'L',6.5,5],[2,'L',87,5],[3,'R',87,93],[4,'L',96.5,14]],
  ficha:[[1,'L',7.5,6],[2,'L',70,4],[3,'R',82,95],[4,'L',96.5,14]],
  dfc:[[1,'L',6.5,5],[2,'R',6.5,85],[3,'L',58.5,5],[4,'R',74,95],[0,'L',96.5,14]],dfcB:[[1,'L',6.5,5],[-1,'L',58.5,4]],
  bat:[[1,'L',8.5,13],[2,'R',8.5,92],[3,'L',61.5,7],[4,'R',61.5,95],[5,'L',25,3]],batB:[[2,'L',6,6]]};
const corto=t=>String(t||'').replace(/<[^>]+>/g,'').replace(/\s*\([^)]*\)/g,'').trim();
const tipoTexto=t=>{t=String(t||'').replace(/<[^>]+>/g,''); const a=t.match(/\(([^()]*?)\s+(según la comunidad|according to the community)\)/); if(a)return a[1]+' ('+a[2]+')'; const b=t.match(/^(Sin confirmar|Unconfirmed)/); return b?b[1]:corto(t)};
const mayusIni=t=>t.charAt(0).toUpperCase()+t.slice(1);
const COLN={W:['blanco','white'],U:['azul','blue'],B:['negro','black'],R:['rojo','red'],G:['verde','green']};
function anatomia(c,d){
  const m=marco(c.frame),fx=c.frame_effects||[],tl=(c.card_faces?c.card_faces.map(f=>f.type_line).join(' // '):c.type_line)||'',lay=c.layout||'';
  const pe=String(m.periodo||'').match(/^(\d{4})[–-](\d{4})?/),epoca=m.nombre?m.nombre+(pe?', '+tx('exEpoca',pe[1],pe[2]):''):'';   // el tercer dato de cada parte es su explicación
  const nombre=[tx('lamNombre'),corto(m.titulo),tx('exNombre',epoca)],og=(typeof actual!=='undefined'&&actual&&actual.c)||c,tlo=tl+' '+(og.type_line||''),ficha=/token/.test(lay),basica=/\bBasic\b/.test(tlo)&&/\bLand\b/.test(tlo)&&c.frame!=='1993';   // og: la impresión en inglés, que trae datos que a la española le faltan
  const tipo=[tx('lamTipo'),corto(m.linea_tipo),tx(ficha?'exTipoFicha':'exTipo')],manaB=basica&&Object.entries({Plains:'W',Island:'U',Swamp:'B',Mountain:'R',Forest:'G'}).find(([t])=>(og.type_line||'').includes(t)),
    hab=basica?[tx('lamMana'),mayusIni(manaB?COLN[manaB[1]][LANG==='es'?0:1]:tx('fIncol')),tx('exTierra')]:[tx('lamHab'),tipoTexto(m.texto_reglas),tx('exHab')];
  const simb=[tx('lamSimb'),c.set_name+', '+String(tx('RAR')[c.rarity]||c.rarity||'').toLowerCase(),tx('exSimb')];
  const arts=[...new Set([c.artist,...(c.card_faces||[]).map(f=>f.artist)].filter(Boolean).flatMap(a=>a.split(' & ')))],art=[tx('lamArt'),arts.join(LANG==='es'?' y ':' and '),tx('exArt')];
  const bat=d.two&&esBatalla(c),moderno=c.frame==='2015',raro=c.border_color==='borderless'||fx.some(f=>['showcase','extendedart','etched','inverted'].includes(f));
  let it,pf=null,pb=null;
  if(d.two){
    const ci=(c.card_faces&&c.card_faces[1]&&c.card_faces[1].color_indicator)||(og.card_faces&&og.card_faces[1]&&og.card_faces[1].color_indicator)||[],ind=[tx('lamCara'),lay==='modal_dfc'?tx('lamCaraMdfc'):(tx('lamCaraTxt')[fx.find(x=>/dfc$/.test(x))]||tx('lamCaraGen')),tx(lay==='modal_dfc'?'exCaraMdfc':'exCara')];
    const cara=[tx('lamCadaCara'),corto(m.titulo),tx('exCadaCara')];
    if(bat){it=[ind,cara,tipo,simb,art]; if(moderno&&!raro){pf=ANP.bat; pb=ANP.batB}}
    else{it=[ind,cara,tipo,hab]; if(ci.length)it.push([tx('lamColor'),tx('lamColorV',ci.map(k=>(COLN[k]||[k,k])[LANG==='es'?0:1]).join(LANG==='es'?' y ':' and ')),tx('exColor')]);
      it.push(art); const nA=it.length,nC=ci.length?5:0;
      if(moderno&&!raro){pf=ANP.dfc.map(([n,...r])=>[n||nA,...r]); pb=ANP.dfcB.filter(x=>x[0]>0||nC).map(([n,...r])=>[n<0?nC:n,...r])}}
  }else if(lay==='split'||lay==='flip'||lay==='aftermath'){const F=c.card_faces||[],G=(actual&&actual.c.card_faces)||[],mit=k=>{if(!F[k])return ''; const ok=x=>x&&!/[.:]/.test(x)&&x.length<60,tp=j=>F[j]&&(F[j].printed_type_line||String(c.printed_type_line||'').split(' // ')[j]),en=j=>F[j]&&(F[j].type_line||(G[j]&&G[j].type_line)); let t=LANG==='en'?en(k):tp(k); if(LANG!=='en'&&!ok(t)){const o=1-k; t=ok(tp(o))&&en(o)===en(k)?tp(o):''} let nm=LANG==='en'?F[k].name:F[k].printed_name||F[k].name; if(/ \/\/ /.test(nm||''))nm=nm.split(' // ')[k]; return nm+(t?' — '+t:'')};it=[[tx('lamCadaMitad'),corto(m.titulo),tx('exCadaMitad')],[tx('txMitad1'),mit(0),tx('exMitad')],[tx('txMitad2'),mit(1),tx('exMitad')],hab,art]; if(lay==='split'&&moderno&&!raro&&F.length===2)pf=ANP.split}
  else if(/Planeswalker/.test(tl)&&!(c.card_faces&&c.card_faces.length)&&!raro&&moderno&&(c.loyalty||(actual&&actual.c.loyalty))){const lo=c.loyalty||actual.c.loyalty,cs=(String(c.oracle_text||(actual&&actual.c.oracle_text)||'').match(/^[+−\-]?[0-9X]+(?=:)/gm)||[]).map(x=>x.replace('-','−'));it=[nombre,tipo,simb,[tx('lamCostes'),cs.join(' · '),tx('exCostes')],hab,[tx('lamLealIni'),String(lo),tx('exLealIni')],art]; const hb=String(c.oracle_text||(actual&&actual.c.oracle_text)||'').split('\n'),alto=hb.length>3,pc=Math.max(0,hb.findIndex(l=>/^[+−\-]?[0-9X]+:/.test(l)));
    pf=(alto?ANP.pw:ANP.pw3).map(x=>x[0]===4?[4,'L',(alto?[59.5,68.5,76.6,85]:[66.3,75.5,84.5])[pc]||x[2],8]:x)}   // el 4 señala el primer coste, aunque antes haya una habilidad sin coste
  else if(lay==='saga'){it=[nombre,[tx('lamCap'),tipoTexto(m.texto_reglas),tx('exCap')],tipo,simb,art]; if(moderno&&!raro)pf=ANP.saga}
  else if(lay==='adventure'){it=[nombre,tipo,simb,/\b(Omen|Presagio)\b/.test(tlo)?[tx('lamPresagio'),tipoTexto(m.texto_reglas),tx('exPresagio')]:[tx('lamAvent'),tipoTexto(m.texto_reglas),/\b(Adventure|Aventura)\b/.test(tlo)?tx('exAvent'):''],[tx('lamCriat'),tipoTexto(m.texto_reglas),tx('exCriat')],art]; if(moderno&&!raro)pf=ANP.aventura}
  else if(/token/.test(lay)){it=[nombre,tipo,hab,art]; if(moderno&&!raro)pf=ANP.ficha}
  else if(c.full_art&&/\bLand\b|\bTierra\b/.test(tl)){it=[nombre,tipo,simb,art]; if(moderno&&!raro)pf=ANP.tierra}
  else{it=[nombre,tipo,simb,hab,art];
    if(!raro&&!/planar|scheme|emblem|art_series/.test(lay)&&!c.full_art){
      if(moderno)pf=/Planeswalker/.test(tl)?ANP.pw5:ANP.normal;
      else if(LAMPOS[c.frame]){const P=LAMPOS[c.frame]; pf=[[1,'L',P[0][1],6],[2,'L',P[2][1],6],[3,'R',P[3][1],92],[4,'R',(P[4][1]+P[5][1])/2-8,94],[5,'L',95,14]]}}}
  return {it:it.filter(x=>x&&x[1]),pf,pb};
}
let ANAT=null;
function pintarMarcas(){
  const A=ANAT,P=A?(CARA&&A.pb?A.pb:CARA?null:A.pf):null,L=$('lammarcas');
  L.innerHTML=P?P.map(([n,lado,y,t])=>{const i=n-1,izq=lado==='L';
    return '<span class="mkl '+(izq?'mi':'md')+'" style="top:'+y+'%;'+(izq?'width:calc('+t+'% + 7px)':'left:'+t+'%')+'"></span><span class="mkp" style="top:'+y+'%;left:'+t+'%"></span>'+
      '<button type="button" data-i="'+i+'" class="mk '+(izq?'mi':'md')+'" style="top:'+y+'%" aria-label="'+esc(n+'. '+(LAMIT[i]?LAMIT[i][0]:''))+'" aria-expanded="false" aria-controls="lamglobo"><span aria-hidden="true">'+n+'</span></button>'}).join(''):'';
  $('lamina').classList.toggle('marcas',!!(A&&A.pf));
}
function pintarLamina(c,d){
  const A=anatomia(c,d),it=A.it,pos=!!A.pf,L=$('lamina'); ANAT=A; LAMIT=it;
  L.classList.toggle('dos',!!d.two);
  $('lamres').textContent=dsgn(c); $('lamvres').textContent=it.slice(0,3).map(x=>x[1].replace(/\s*\([^)]*\)/g,'')).join(' · ');
  $('lamlista').innerHTML=it.map(([k,v],i)=>'<li'+(pos?' data-i="'+i+'" tabindex="0"':'')+'>'+(pos?'<b>'+(i+1)+'</b>':'')+'<span class="lak"><span>'+esc(k)+'</span><em>'+esc(v)+'</em></span></li>').join('');
  pintarMarcas();
  $('lamglobo').hidden=true; $('lamguia').innerHTML=pos?(d.two?tx('tocaDos'):tx('toca')):'';
  const sp=document.querySelector('#secAnat .fsubp'); if(sp)sp.textContent=!pos?tx('anatSinPos'):d.two&&A.pb?tx('anatSubDos'):tx('anatSub');
  $('lampie').textContent='';
  LAMACT=null; LAMFIJA=-1; marcarParte(-1);
}
let LAMIT=[];
const esBatalla=c=>/\bBattle\b|\bBatalla\b/.test((c.card_faces&&c.card_faces[0].type_line)||c.type_line||'');
// Dos caras: se ve una por vez; el botón de la esquina la voltea. La batalla se ve de costado (como se lee) y su dorso, vertical.
let CARA=0;
function prepCaras(c,d){
  const two=!!d.two,bat=two&&esBatalla(c),L=$('lamina'); CARA=0;
  L.classList.toggle('voltea',two); L.classList.toggle('bat',bat); $('lamvolt').hidden=!two; ponerCara(0);
}
function ponerCara(k){
  const F=[...document.querySelectorAll('#faces figure')]; if(F.length<2){$('lamcara').innerHTML=''; return}
  CARA=k; F.forEach((f,i)=>f.classList.toggle('on',i===k)); const L=$('lamina');
  L.classList.toggle('dorso',k===1); $('lamcara').innerHTML=k?tx('vesDorso'):tx('vesFrente'); if(typeof pintarMarcas==='function')pintarMarcas();
  $('lamvolt').setAttribute('aria-pressed',String(k===1)); globo(-1);
}
$('lamvolt').onclick=()=>ponerCara(CARA?0:1);
