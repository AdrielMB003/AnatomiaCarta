/* ---- versiones en español: índice local (indice_es.js) o búsqueda en Scryfall ---- */
let IDXESP=null,IXES=null,ESLISTO=false;
function cargarIndiceEs(){
  cargarImgEs();
  if(IDXESP)return IDXESP;
  IDXESP=(async()=>{
    const P=await cabeceraPartes('es'); if(P){try{await cargarIndice()}catch(e){} return P}
    await cargarJs('indice_es_version.js?t='+Date.now()); const v=window.MTG_INDEX_ES_VERSION;
    if(!v)return null;   // el índice en español es opcional: sin su archivo de versión no se intenta
    if(!await cargarJs('indice_es.js?v='+encodeURIComponent(v)))return null;
    const i=ixOk(window.MTG_INDEX_ES);
    if(i&&i.v>=2)try{await cargarIndice()}catch(e){}   // v2 toma el tipo y el ID Oracle del índice en inglés: se espera a que esté
    return i;
  })();
  IDXESP.then(i=>{IXES=i; ESLISTO=true; pintarIdx()}); return IDXESP;
}
// nombre de la carta → sus impresiones en español (lista vacía si no tiene). Al guardar una lista se le suman
// las impresiones en español que Scryfall no tiene pero la comunidad cargó con su imagen (ver cargarImgEs).
const ESN=new (class extends Map{set(k,L){super.set(k,L); if(IMGES.has(k)&&Array.isArray(L)){IMGESHECHO.delete(k); sumarImgEs(k)} return this}})();
/* ---- Diseños en español que Scryfall no tiene ----
   En traducciones_revisadas.json, cada carta puede traer «imagenes»: [{edicion, numero, caras:[url por cara], fuente}].
   La página arma con ellas una impresión «ES» a partir de la inglesa de esa edición y número (mismo diseño y datos),
   con la imagen en español: aparece en el menú con su etiqueta «ES», antes de las «EN», como las demás. */
let IMGESP=null; const IMGES=new Map(),IMGESHECHO=new Map(),IMGALT=new Map();   // IMGALT: imagen en español → la inglesa (respaldo)
const urlImgOk=u=>typeof u==='string'&&(/^https:\/\/[^\s"'<>]+$/.test(u)||/^[\w\-/]+\.(png|jpe?g|webp)$/i.test(u)&&!/(^|\/)\.\.?\//.test(u));
// Se leen de dos archivos con el mismo formato: traducciones_revisadas.json (revisadas a mano) e imagenes_es.json (imágenes
// cargadas en tanda); el nombre y el tipo en español de cada cara salen de las revisadas si la carta los tiene.
const leerJson=f=>fetch(f).then(r=>r.ok?r.json():null).catch(()=>null);
const cargarImgEs=()=>IMGESP||(IMGESP=Promise.all([leerJson('traducciones_revisadas.json'),leerJson('imagenes_es.json')]).then(([a,b])=>{
  const de=j=>j&&j.cartas&&typeof j.cartas==='object'?j.cartas:{},CA=de(a),CB=de(b);
  for(const [n,v] of [...Object.entries(CA),...Object.entries(CB)]){
    if(n[0]==='_'||!v||!Array.isArray(v.imagenes))continue;
    const L=v.imagenes.filter(i=>i&&i.edicion&&i.numero!=null&&Array.isArray(i.caras)&&i.caras.some(urlImgOk));
    if(!L.length)continue;
    const k=nkey(n.split(' // ')[0]),ya=IMGES.get(k),rv=CA[n]&&Array.isArray(CA[n].caras)?CA[n].caras:Array.isArray(v.caras)?v.caras:[];
    IMGES.set(k,{L:ya?ya.L.concat(L):L,caras:ya&&ya.caras.length?ya.caras:rv});
  }
  for(const k of IMGES.keys())if(ESN.has(k))sumarImgEs(k);
  return IMGES}));
// Suma a la lista en español de la carta sus impresiones con imagen de la comunidad (una vez por lista)
function sumarImgEs(k){
  if(IMGESHECHO.has(k))return IMGESHECHO.get(k);
  const R=IMGES.get(k),L0=ESN.get(k); if(!R||!Array.isArray(L0))return Promise.resolve();
  const p=(async()=>{
    const nuevas=[];
    for(const [i,im] of R.L.entries()){
      const set=String(im.edicion).toLowerCase(),num=String(im.numero);
      // esta consulta trae también el texto de la carta, que el Identificador usa enseguida: no es una consulta de más
      let base=ixFind({set,num}); if(!base)try{base=await api('/cards/'+encodeURIComponent(set)+'/'+encodeURIComponent(num))}catch(e){}
      if(base&&base.lang!=='es'&&nkey(fname(base))===k)nuevas.push(imgEsDe(base,im,R,i,L0));
    }
    const L=ESN.get(k); if(L!==L0||!nuevas.length)return;
    for(const x of nuevas)if(!L.some(p=>p.id===x.id||mismaImp(p,x)))L.push(x);   // si Scryfall ya la tiene en español, gana la de Scryfall
    L.sort(fechaDesc); refrescarImgEs(k);
  })().catch(()=>{});
  IMGESHECHO.set(k,p); return p;
}
// La impresión «ES»: la inglesa de esa edición y número, con la imagen y el nombre en español
function imgEsDe(base,im,R,i,L0){
  const urls=im.caras.map(u=>urlImgOk(u)?u:null),pri=urls.find(Boolean);
  // sin nombre ni tipo cargados, se toman de otra impresión en español de la misma carta (si la hay)
  const reales=(L0||[]).filter(p=>p&&!p._img&&p.lang==='es'),otra=reales.find(p=>nombreVisto(p)!==p.name)||reales[0],deOtra=(j,c)=>otra?((otra.card_faces&&otra.card_faces[j]&&otra.card_faces[j][c])||(otra[c]||'').split(' // ')[j]||''):'';
  const fuente=/^wizards/i.test(im.fuente||'')?'wizards':/^comunidad/i.test(im.fuente||'')?'comunidad':/^https:\/\/media\.wizards\.com\//.test(pri)?'wizards':'comunidad';
  const n=Math.max(R.caras.length,(base.card_faces||[]).length,1);
  const noms=Array.from({length:n},(_,j)=>R.caras[j]&&R.caras[j].nombre||deOtra(j,'printed_name')),tipos=Array.from({length:n},(_,j)=>R.caras[j]&&R.caras[j].tipo||deOtra(j,'printed_type_line'));
  const s={...base,id:'es-img|'+base.id+'|'+i,lang:'es',_img:fuente,_base:base}; delete s.prices; delete s.legalities;
  const caras=carasImg(base);
  if(caras.length>1){s.card_faces=base.card_faces.map((f,j)=>({...f,printed_name:noms[j]||undefined,image_uris:urls[j]?{normal:urls[j]}:f.image_uris})); caras.forEach((f,j)=>urls[j]&&IMGALT.set(urls[j],f.img))}
  else{s.image_uris={normal:pri}; IMGALT.set(pri,img0(base));
    if(base.card_faces)s.card_faces=base.card_faces.map((f,j)=>({...f,printed_name:noms[j]||undefined})); else if(noms[0])s.printed_name=noms[0]}
  if(tipos.some(Boolean))s.printed_type_line=tipos.map((t,j)=>t||(base.type_line||'').split(' // ')[j]||'').filter(Boolean).join(' // ');
  return s;
}
// Cuando llega una imagen en español, se vuelven a pintar la carta del Identificador y las del mazo con ese nombre
function refrescarImgEs(k){
  if(LANG!=='es')return;
  if(actual&&nkey(fname(actual.c))===k&&$('res').style.display==='grid'&&!(actual.vista&&actual.vista._img))show(actual.c,actual.local,'',++run,false,!!actual.soloEn);
  if(typeof TL==='undefined')return;
  let hubo=false;
  for(const t of TL)if(t.c&&nkey(fname(t.c))===k){t.clave=null; showPrint(t,t.c); if(t.S)pintarTile(t); hubo=true}
  if(hubo)prog();   // el resumen («En español: n de t») y el del PDF cuentan la imagen recién llegada
}
const fechaDesc=(a,b)=>(b.released_at||'').localeCompare(a.released_at||'');
function esListaDe(name){
  const k=nkey(name); if(ESN.has(k))return ESN.get(k);
  if(!IXES)return null;   // todavía no se sabe
  if(!parteLista(IXES,name))return null;   // índice partido: su pedazo todavía no se bajó
  const e=ixEntry(name,IXES),L=e?e[6].map(p=>ixCard(e,p,IXES)):[]; ESN.set(k,L); return L;
}
const iluDe=p=>{const x=p.illustration_id||(p.card_faces&&p.card_faces[0]&&p.card_faces[0].illustration_id); return x?String(x).slice(0,10):x};
// trad=true: traducción sobre diseño (la misma impresión o, si no existe, otra en español). trad=false: solo la misma impresión.
function elegirEs(c,L,trad){
  if(!L||!L.length)return null;
  const ex=L.find(p=>p.set===c.set&&String(p.collector_number).toLowerCase()===String(c.collector_number).toLowerCase());
  if(ex)return {c:ex,tipo:'exacta'};
  if(!trad)return null;
  const il=iluDe(c),mismo=il&&L.find(p=>iluDe(p)===il); if(mismo)return {c:mismo,tipo:'otra'};
  // Sin la misma ilustración: la de diseño más parecido (un marco común si la elegida es común), y entre esas la más nueva
  const dif=p=>(especialDis(p)!==especialDis(c)?8:0)+(p.frame!==c.frame?4:0)+(p.border_color!==c.border_color?2:0)+(!!p.full_art!==!!c.full_art?1:0);
  return {c:L.reduce((a,p)=>dif(p)<dif(a)?p:a,L[0]),tipo:'otra'};   // L viene de la más nueva a la más vieja
}
// Diseño especial: sin borde, arte completo, sin texto o con tratamiento (showcase, arte extendido, grabado…)
const especialDis=p=>p.border_color==='borderless'||!!p.full_art||!!p.textless||(p.frame_effects||[]).some(f=>['showcase','extendedart','etched','inverted','fullart','borderless'].includes(f));
// Búsqueda por lotes: todas las impresiones en español de varias cartas en una sola consulta
async function pedirEs(ns){
  let u='/cards/search?unique=prints&include_multilingual=true&order=name&q='+encodeURIComponent('('+ns.map(n=>'!"'+n.replace(/"/g,'')+'"').join(' or ')+') lang:es'),all=[],cortado=false;
  const tope=ns.length===1?60:CFG.paginasLote;   // una sola carta (p. ej. una tierra básica) puede tener cientos de impresiones
  for(let i=0;u&&i<tope;i++){
    let r; try{r=await conReintentos(()=>api(u))}catch(e){if(i===0&&e.message==='404'){u=null; break}   // 404: ninguna tiene versión en español (respuesta completa)
      if(i===0)throw e; cortado=true; break}
    all.push(...r.data.filter(p=>p.lang==='es')); u=r.has_more?r.next_page.replace('https://api.scryfall.com',''):null;
  }
  if(u)cortado=true;
  const G=new Map(ns.map(n=>[nkey(n),[]])); for(const p of all){const k=nkey(fname(p)); if(G.has(k))G.get(k).push(p)}
  // Respuesta completa: las cartas sin resultados no tienen versión en español.
  // Respuesta cortada: solo se dan por resueltas las cartas que llegaron enteras; las demás se vuelven a pedir solas.
  const ult=cortado&&all.length?nkey(fname(all[all.length-1])):null;
  for(const [k,L] of G)if(!cortado||ns.length===1||(L.length&&k!==ult))ESN.set(k,L.sort(fechaDesc));   // una sola carta cortada: se usa lo recibido
}
async function versionEs(c){
  if(c.lang==='es')return {c,tipo:'exacta'};
  if(IDXESP){await IDXESP; if(IXES&&IXES.parcial)await Promise.all([asegurarPartes(IXES,[fname(c)]),asegurarPartes(IX,[fname(c)])])}
  const n=fname(c),k=nkey(n),pI=cargarImgEs();   // las imágenes en español de la comunidad se piden en paralelo
  // Una sola consulta (o ninguna, si el mazo ya la hizo): todas sus impresiones en español quedan guardadas para el mazo.
  if(GRANDES(n)&&!IXES)await asegurarBasica(c);
  else if(!esListaDe(n)){try{await pedirEs([n])}catch(e){}}
  await pI; if(IMGES.has(k))await sumarImgEs(k);
  const L=esListaDe(n); return L?elegirEs(c,L,true):null;
}
let actual=null;   // impresión elegida (en inglés) que está en pantalla, para volver a mostrarla al cambiar de idioma
// soloEn: se eligió en el menú una impresión «EN»: la imagen se muestra tal cual, sin pasar a su versión en español.
// El texto no cambia de idioma por eso: sigue en español (texto impreso o traducción) salvo que se elija «Texto oficial (inglés)».
async function show(c,local,info,id=run,keep=false,soloEn=false){
  if(IMPV.on&&!keep&&!IMPV.sigue)salirImpv();
  // Con la página en inglés se muestra siempre la impresión inglesa (la original del mismo set y número).
  if(LANG!=='es'&&c.lang==='es'){
    let en=ixFind({set:c.set,num:String(c.collector_number)});
    if(!en)try{en=await api('/cards/'+c.set+'/'+encodeURIComponent(c.collector_number))}catch(e){}
    if(id!==run)return; if(en&&en.lang!=='es')c=en}
  actual={c,local,soloEn}; let vista=c,lnota='',vtx=null;
  actual.vEs=null; if(LANG==='es'){const v=await versionEs(c); if(id!==run)return; actual.vEs=v;   // también deja lista la de español para el menú
    if(soloEn){lnota=PR.some(esEs)?tx('esElegidaEn'):v?'':tx('esNo'); vtx=v?v.c:null}   // el aviso de elegir «ES» solo si el menú tiene alguna
    else if(v){vista=v.c; lnota=v.tipo==='exacta'?(c.lang==='es'?'':tx('esExacta')):tx('esOtra',v.c.set_name,(v.c.released_at||'').slice(0,4))}else lnota=tx('esNo');
    if(!soloEn&&vista._img)lnota=(lnota+tx(vista._img==='wizards'?'esImgWiz':'esImgCom')).trim()}
  actual.vista=vista;
  const d=build(vista); last=d; actual.vistaNombre=nombreVisto(vista); let note;
  if(d.sep){
    note=d.two?tx('dcConfirm'):tx('dcMitades');
  }else{
    // Solo con una foto propia: así no se descarga la imagen inglesa de las cartas con imagen en español de Wizards
    if(local){const s=await symbol(local); note=s===true?tx('simbSi'):s===false?tx('simbNo'):tx('simbErr')} else note='';
  }
  if(id!==run)return;
  $('nm').textContent=d.nombre; $('lnote').textContent=lnota; $('note').textContent=(d.sep||note===tx('simbSi'))?note:'';
  $('faces').innerHTML=d.faces.map((f,i)=>'<figure'+(i===0?' class="on"':'')+'><img src="'+esc(f.img)+'" alt="'+esc(f.p)+'"><figcaption>'+esc(f.p)+'</figcaption></figure>').join('');
  prepCaras(vista,d);
  $('t1').innerHTML=rows(d.ficha); $('t2').innerHTML=rows(d.dis); pintarLegal(c); pintarLamina(vista,d); pintarPrecio(c,vista,id);
  pintarCabF(c,vista,d); pintarFicha(c,vista,d);
  verRes(true); msg(info||''); estado(null); pintarAvisoFoto();
  pintarTexto(c,vtx||vista,false,id);
  if(!keep){$('galeria').innerHTML=''; fillDesigns(c,id)} else pintarGaleria();
}
