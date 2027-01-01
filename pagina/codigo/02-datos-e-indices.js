/* Base de diseños en inglés (la base original está en español) */
const DB_EN={
  marcos:{
    '1993':{nombre:'Original frame',periodo:'1993–1997',titulo:'Magic Medieval (Goudy Medieval modified by Dave Howell)',linea_tipo:'Magic Medieval',texto_reglas:'Unconfirmed (classic Times-like serif)',diseno:'Thick colored frame, name box without outline, set symbol to the right of the type line.'},
    '1997':{nombre:'Updated classic frame',periodo:'1997–2003',titulo:'Magic Medieval (modified Goudy Medieval)',linea_tipo:'Magic Medieval',texto_reglas:'Unconfirmed',diseno:'Refined version of the original frame; keeps the medieval typeface for the name.'},
    '2003':{nombre:'Modern frame (Eighth Edition)',periodo:'2003–2014',titulo:'Matrix Bold',linea_tipo:'Matrix Bold',texto_reglas:'Unconfirmed (MPlantin according to the community)',diseno:'Thinner colored borders, boxes around the name and power/toughness, more modern typography.'},
    '2015':{nombre:'M15 frame',periodo:'2014–present',titulo:'Beleren Bold (Delve Withrington)',linea_tipo:'Beleren (card name and type)',texto_reglas:'Unconfirmed (MPlantin according to the community)',diseno:'First frame with Beleren; holofoil stamp on rares and mythics; reorganized bottom border.'},
    future:{nombre:'Future frame',periodo:'Special variant',titulo:'Unconfirmed',linea_tipo:'Unconfirmed',texto_reglas:'Unconfirmed',diseno:'Redesigned frame of a special variant.'}},
  grupos:{'Marco':'Frame','Borde':'Border','Arte':'Art','Efecto de marco':'Frame effect','Doble cara: marca de transformación':'Double-faced: transform markers','Predeterminado':'Default'},
  disenos:{
    'frame:1993':['Frame 1993','Original Magic frame.'],'frame:1997':['Frame 1997','Updated classic frame.'],'frame:2003':['Frame 2003','Modern frame, from Eighth Edition.'],'frame:2015':['Frame 2015','M15 frame, still in use.'],'frame:future':['Future frame','Frame of the “future” cards (Future Sight).'],
    'border:black':['Black border','Card with a black border.'],'border:white':['White border','Card with a white border.'],'border:silver':['Silver border','Card with a silver border.'],'border:gold':['Gold border','Card with a gold border.'],'border:borderless':['Borderless','Borderless card: the art reaches the edge.'],
    'full_art':['Full art','Larger art than usual.'],'textless':['Textless','Card without rules text.'],'fx:showcase':['Showcase','Custom Showcase frame.'],'fx:extendedart':['Extended art','Extended art frame.'],
    'fx:legendary':['Legendary crown','Legendary crown over the frame.'],'fx:miracle':['Miracle','Miracle frame effect.'],'fx:nyxtouched':['Nyx-touched','Nyx frame effect; exists in the 2003 and 2015 frames.'],'fx:draft':['Draft','Frame effect for cards that matter in draft.'],'fx:devoid':['Devoid','Devoid frame effect.'],'fx:tombstone':['Tombstone (Odyssey)','Odyssey tombstone mark.'],'fx:colorshifted':['Colorshifted','Colorshifted frame.'],'fx:inverted':['Inverted (FNM)','FNM-style inverted frame, with mostly inverted text.'],'fx:companion':['Companion','Companion card frame.'],'fx:etched':['Etched foil','Etched foil treatment.'],'fx:snow':['Snow','Snowy frame effect.'],
    'fx:sunmoondfc':['Sun and moon','Sun and moon transform markers.'],'fx:compasslanddfc':['Compass and land','Compass and land transform markers.'],'fx:originpwdfc':['Origins and planeswalker','Origins and planeswalker transform markers.'],'fx:mooneldrazidfc':['Moon and Eldrazi','Moon and Eldrazi transform markers.'],'fx:waxingandwaningmoondfc':['Waxing and waning moons','Waxing and waning moon transform markers.'],'border:yellow':["Yellow border","Card with a yellow border."],'fx:fullart':["Full art","Larger art than usual (marked as a frame effect)."],'fx:shatteredglass':["Shattered glass","Shattered glass treatment."],'fx:surgefoil':["Surge foil","Surge foil treatment."],'fx:translucent':["Translucent","Translucent treatment."],'fx:enchantment':["Enchantment","Frame effect for cards that are also enchantments."],'fx:lesson':["Lesson","Lesson card frame."],'fx:spree':["Spree","Spree card frame."],'fx:convertdfc':["Convert","Convert transform markers (Transformers)."],'fx:fandfc':["Fan","Fan transform markers."],'fx:upsidedowndfc':["Upside down","Upside-down transform markers."],
    'default':['Default','Normal frame: no showcase, borderless, extended art, full art or textless.']}};
const marco=f=>{const m=DB.marcos[f]||DB.marcos.future; return LANG==='en'?{...m,...DB_EN.marcos[DB.marcos[f]?f:'future']}:m};
const disL=d=>LANG==='en'?{...d,grupo:DB_EN.grupos[d.grupo]||d.grupo,nombre:(DB_EN.disenos[d.clave]||[d.nombre])[0],descripcion:(DB_EN.disenos[d.clave]||[,d.descripcion])[1]}:d;
const DBD=new Map(DB.disenos.map(d=>[d.clave,d]));
const dsgn=c=>['frame:'+c.frame,'border:'+c.border_color,...(c.frame_effects||[]).map(e=>'fx:'+e),c.full_art&&'full_art',c.textless&&'textless'].filter(k=>k&&k!=='border:black').map(k=>DBD.has(k)?disL(DBD.get(k)).nombre:k).join(' · ');
let last=null;
function msg(t){const m=$('msg'); m.textContent=t; m.classList.toggle('cargando',/…$/.test(t))}
// Guía inicial (hueco de carta) o resultado: nunca los dos a la vez.
function verRes(on){$('res').style.display=on?'grid':'none'; $('vacio').hidden=on; $('p1').classList.toggle('concarta',!!on); $('ejemplos').hidden=on||recientes().length>0}
function quitarFoto(){$('thumb').style.display='none'; $('thumb').removeAttribute('src'); $('slot').classList.remove('foto')}
function esc(s){return String(s??'—').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
/* ---- índice local de diseños (recomendación 7) ---- */
/* Se descarga solo al abrir «Carga Tu Mazo» (o al cargar un mazo); antes, el Identificador usa Scryfall.
   indice_version.js (unos pocos bytes) se pide siempre fresco y dice qué versión del índice usar:
   así indice_disenos.js?v=… puede guardarse en caché por mucho tiempo y cambia solo al regenerarlo. */
const SRI_PDFLIB='sha384-weMABwrltA6jWR8DDe9Jp5blk+tZQh7ugpCsF3JwSA53WZM9/14PjS5LAJNHNjAI';
const cargarJs=(src,sri)=>new Promise(ok=>{const sc=document.createElement('script');if(sri){sc.integrity=sri;sc.crossOrigin='anonymous'}sc.src=src;sc.onload=()=>ok(true);sc.onerror=()=>{sc.remove();ok(false)};document.head.appendChild(sc)});
let IDXP=null;
function cargarIndice(){
  if(IDXP)return IDXP;
  IDXEST='cargando'; pintarIdx();
  IDXP=(async()=>{
    const P=await cabeceraPartes('en'); if(P)return P;   // índice partido: solo la cabecera; las cartas, a medida que se usan
    await cargarJs('indice_version.js?t='+Date.now());
    const v=window.MTG_INDEX_VERSION;
    // Sin archivo de versión no se usa la caché, para no quedarse con un índice viejo.
    if(!await cargarJs('indice_disenos.js?'+(v?'v='+encodeURIComponent(v):'t='+Date.now())))return null;
    return window.MTG_INDEX||null;
  })();
  IDXP.then(alCargarIndice); return IDXP;
}
let IX=null,IXSET=null;
const nkey=n=>String(n||'').normalize('NFC').toLowerCase();
/* ---- Índice partido (indice_partes/, generado por partir_indices.py): en vez de bajar el índice entero, cada carta está
   en el pedazo fnv1a(clave) % partes y se baja solo el de las cartas que se usan. El objeto del índice se va completando:
   el resto del código lo usa igual que al entero, después de asegurarPartes(). Sin los pedazos, se usa el índice entero. ---- */
const fnv=s=>{let h=0x811c9dc5; for(const b of new TextEncoder().encode(s)){h^=b; h=Math.imul(h,0x01000193)>>>0} return h};
const PARTES={},PARTEP=new Map(); let PVERP=null;
window.MTG_PARTE=(lg,n,d)=>{PARTES[lg+'|'+n]=d};
function versionPartes(){return PVERP||(PVERP=cargarJs('indice_partes_version.js?t='+Date.now()).then(()=>window.MTG_PARTES_VERSION||null).catch(()=>null))}
async function cabeceraPartes(lg){
  const v=await versionPartes(); if(!v)return null;
  if(!await cargarJs('indice_partes/'+lg+'_cab.js?v='+encodeURIComponent(v)))return null;
  const cab=PARTES[lg+'|cab']; if(!cab||cab.v!==2||!cab.partes)return null;
  return {...cab,T:{...cab.T,ill:[]},c:{},parcial:true,lg,ver:v,cargadas:new Set()};
}
const parteDe=(I,k)=>fnv(k)%I.partes;
function cargarParte(I,n){
  if(I.cargadas.has(n))return Promise.resolve();
  const key=I.lg+'|'+n; let p=PARTEP.get(key);
  if(!p){p=(async()=>{
    if(!await cargarJs('indice_partes/'+I.lg+'_'+n+'.js?v='+encodeURIComponent(I.ver)))throw new Error('parte');
    const d=PARTES[key]; delete PARTES[key]; if(!d||!d.c)throw new Error('parte');
    const off=I.T.ill.length; I.T.ill.push(...(d.ill||[]));   // cada pedazo trae su tabla de ilustraciones: se suman a la del índice
    for(const [k,e] of Object.entries(d.c)){if(Array.isArray(e))for(const q of e[6])if(typeof q[10]==='number')q[10]+=off; I.c[k]=e}
    I.cargadas.add(n); if(I===IX)IXSET=null;
  })(); PARTEP.set(key,p); p.catch(()=>PARTEP.delete(key))}
  return p;
}
// Baja (en paralelo) los pedazos de estas cartas; también el de la carta a la que remite un nombre alternativo
async function asegurarPartes(I,nombres){
  if(!I||!I.parcial)return;
  const ks=[...new Set(nombres.filter(Boolean).map(nkey))];
  await Promise.all([...new Set(ks.map(k=>parteDe(I,k)))].map(n=>cargarParte(I,n).catch(()=>{})));
  const mas=new Set(); for(const k of ks){const e=I.c[k]; if(typeof e==='string'&&!I.cargadas.has(parteDe(I,e)))mas.add(parteDe(I,e))}
  await Promise.all([...mas].map(n=>cargarParte(I,n).catch(()=>{})));
}
// ¿Ya se sabe si la carta está en el índice? (con el índice entero, siempre)
function parteLista(I,name){
  if(!I.parcial)return true; const k=nkey(name); if(!I.cargadas.has(parteDe(I,k)))return false;
  const e=I.c[k]; return typeof e!=='string'||I.cargadas.has(parteDe(I,e));
}
let IDXEST='';
function pintarIdx(){
  const el=$('idxinfo'); if(!IDXEST)return; el.hidden=false; queueMicrotask(()=>{const a=$('idxayuda'); if(a){a.textContent=el.textContent; a.hidden=!el.textContent}});
  if(IDXEST==='cargando'){el.textContent=tx('idxCargando');return}
  if(!IX){el.textContent=tx('idxSin');return}
  const dias=Math.floor((Date.now()-new Date(IX.fecha+'T00:00:00').getTime())/864e5);
  el.textContent=tx('idxOk',IX.n,IX.nombres,IX.fecha,dias)+(LANG==='es'&&ESLISTO?(IXES?tx('idxEsOk',IXES.n):tx('idxEsSin')):'');
}
let ESTADOES='';   // '' | 'pendiente' | 'listo': búsqueda de versiones en español del mazo
// Formato del índice: v1, o v2 (más liviano: identificador en base64, ilustración abreviada, fecha por edición)
const ixOk=i=>i&&(i.v===1||i.v===2)&&i.c?i:null;
function alCargarIndice(i){IX=ixOk(i); IDXEST='listo'; pintarIdx()}
const ixImg=(id,i)=>'https://cards.scryfall.io/normal/'+(i?'back':'front')+'/'+id[0]+'/'+id[1]+'/'+id+'.jpg';
function ixEntry(name,I=IX){let e=I.c[nkey(name)]; if(typeof e==='string')e=I.c[e]; return e||null}
// v2: el identificador de Scryfall va en base64 (22 caracteres) y se vuelve a escribir como UUID
const ixUuid=s=>{if(s.length!==22)return s; const b=atob(s.replace(/-/g,'+').replace(/_/g,'/')+'=='); let h=''; for(let i=0;i<16;i++)h+=b.charCodeAt(i).toString(16).padStart(2,'0');
  return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20)};
function ixCard(e,p,I=IX){
  const T=I.T,[nm,,lay,,faces,sep]=e,[id0,set,cn,rel0,fr,b,r,fl,fx,a,il,u,imp,tip]=p,id=ixUuid(id0),rel=rel0||(T.fecha&&T.fecha[set])||'';
  let oid=e[1],tl=e[3];
  if((!oid||!tl)&&I!==IX&&IX){const en=ixEntry(nm,IX); if(en){oid=oid||en[1]; tl=tl||en[3]}}   // v2 en español: tipo e ID Oracle salen del índice en inglés
  const urls=u?(Array.isArray(u)?u:[u]):(sep?[ixImg(id,0),ixImg(id,1)]:[ixImg(id,0)]);
  const c={object:'card',id,oracle_id:oid,name:nm,set,set_name:T.set[set]||set.toUpperCase(),collector_number:cn,released_at:rel,frame:fr,border_color:T.border[b],rarity:T.rarity[r],layout:lay,type_line:tl,artist:T.art[a],illustration_id:T.ill[il]||undefined,full_art:!!(fl&1),textless:!!(fl&2),frame_effects:fx.length?fx.map(i=>T.fx[i]):undefined};
  if(faces)c.card_faces=faces.map((n,i)=>({name:n,artist:c.artist,illustration_id:c.illustration_id,image_uris:sep?{normal:urls[i]}:undefined}));
  if(!sep)c.image_uris={normal:urls[0]};
  if(e[7]!=null)c.cmc=e[7]; if(typeof e[8]==='string')c.color_identity=e[8].split('');   // índices nuevos: coste de maná e identidad de color
  if(I.idioma&&I.idioma!=='en'){   // índice de otro idioma: nombre y tipo impresos
    c.lang=I.idioma; c.printed_type_line=tip;
    if(Array.isArray(imp)){if(c.card_faces)c.card_faces.forEach((f,i)=>f.printed_name=imp[i])}else if(imp)c.printed_name=imp;
  }
  return c;
}
function idxPrints(c){
  if(!IX)return null; const e=ixEntry(fname(c)); if(!e)return null;
  const all=e[6].map(p=>ixCard(e,p));
  if(c.id&&!all.some(p=>p.id===c.id))return null;   // el índice no conoce esta impresión: es más nueva que el índice, que lo resuelva Scryfall
  return {all,next:null,total:all.length};
}
function ixFind(e){
  if(!IX)return null;
  if(e.set&&e.num){
    if(!IXSET){IXSET=new Map(); for(const v of Object.values(IX.c)){if(typeof v==='string')continue; for(const p of v[6])IXSET.set(p[1]+'|'+String(p[2]).toLowerCase(),[v,p])}}
    const h=IXSET.get(e.set+'|'+e.num.toLowerCase()); return h?ixCard(h[0],h[1]):null;   // con set y número que el índice no tiene, responde Scryfall
  }
  const v=ixEntry(e.name.split(' // ')[0]); if(!v||!v[6].length)return null;
  return ixCard(v,impNormal(v));
}
// Línea sin set: se usa la impresión «normal» más reciente (el índice va de la más nueva a la más vieja):
// borde negro, sin arte completo ni tratamientos especiales (showcase, arte extendido, grabada, invertida…),
// número sin letras y fuera de los sets de promociones (ptla, pone…). Si ninguna cumple todo, se afloja de a un criterio.
// Los efectos de marco de las cartas comunes (legendaria, encantamiento, nieve, doble cara…) no cuentan como especiales.
const FXNORMAL=new Set(['legendary','devoid','enchantment','lesson','snow','draft','originpwdfc','spree','tombstone','sunmoondfc','compasslanddfc','miracle','fandfc','mooneldrazidfc','companion','convertdfc','waxingandwaningmoondfc','upsidedowndfc']);
// Sets que solo existen en Arena o Magic Online (sin carta física ni precio): según Scryfall, más los de Alchemy que vayan saliendo
const DIGITALES=new Set('aa1 aa2 aa3 aa4 ajmp akr ana anb ea1 ea2 ea3 ha1 ha2 ha3 ha4 ha5 ha6 ha7 hbg j21 klr me1 me2 me3 me4 oana om1 omb pa1 pana past pio pmoa prm psdg pz1 pz2 sir sis td0 td2 tpr vma xana'.split(' '));
const esDigital=(set,T)=>DIGITALES.has(set)||/^Alchemy\b/.test((T.set&&T.set[set])||'');
// Sets de promociones y ediciones de colección (regalos de juez, ligas, From the Vault, Secret Lair…): se prefieren las impresiones de sobres
const ESPECIAL=/Promos?\b|Summer Magic|Limited Edition Alpha|Limited Edition Beta|Judge Gift|Gift|League|Prerelease|Release|Launch|Game Day|Grand Prix|Pro Tour|Championship|MagicFest|Friday Night|Player Rewards|Love Your LGS|Convention|Play Network|Media Inserts|Buy-a-Box|Open House|Summer of Magic|Textless|Tournament|Celebration|Holiday|Junior|Anniversary|Masterpiece|Expeditions|Inventions|Invocations|Mythic Edition|Collector|International Edition|World Championship|Special Guests|Spotlight|Box Topper|From the Vault|Premium Deck|Secret Lair|Lair|Signature Spellbook|Ultimate Box|Special Edition|Art Series/i;
// Ediciones que solo salieron en otros idiomas (el índice guarda su versión francesa, alemana o italiana)
// y cartas que no son para jugar (gigantes, de exhibición, de prueba, separadores…): solo si no hay otra impresión
const IDIOMA_OTRO=new Set(['fbb','4bb','bchr','ren','rin']);
const NOJUEGO=/Oversized|Display Commanders|Playtest|Heroes of the Realm|Unknown Event|Front Cards|Substitute Cards|Minigames|World Championship Decks|Collectors' Edition|Celebration/i;
function impNormal(v,I=IX){
  // fuera las digitales y las que todavía no salieron (sets anunciados con fecha futura)
  const T=I.T,hoy=new Date().toISOString().slice(0,10),sale=p=>p[3]||(T.fecha&&T.fecha[p[1]])||'',nom=s=>(T.set&&T.set[s])||'';
  let P=v[6].filter(p=>!esDigital(p[1],T)); const ya=P.filter(p=>sale(p)<=hoy); if(ya.length)P=ya;
  const jug=P.filter(p=>!IDIOMA_OTRO.has(p[1])&&!NOJUEGO.test(nom(p[1]))); if(jug.length)P=jug;
  const sets=new Set(P.map(p=>p[1]));
  if(!P.length)return v[6][0];
  const negro=p=>T.border[p[5]]==='black',claro=p=>negro(p)||T.border[p[5]]==='white',liso=p=>!p[7]&&p[8].every(i=>FXNORMAL.has(T.fx[i]));
  const num=p=>/^\d+$/.test(String(p[2])),noPromo=p=>!(p[1].length===4&&p[1][0]==='p'&&sets.has(p[1].slice(1)))&&!ESPECIAL.test((T.set&&T.set[p[1]])||'');
  // Si no hay una normal de borde negro, una de borde blanco (Revised, Novena…) antes que una especial de borde negro
  for(const ok of [p=>negro(p)&&liso(p)&&num(p)&&noPromo(p),p=>claro(p)&&liso(p)&&num(p)&&noPromo(p),p=>negro(p)&&liso(p)&&num(p),p=>negro(p)&&liso(p),liso,negro]){
    const a=P.find(ok); if(!a)continue;
    // en el mismo set, el número más bajo (las variantes con otro arte suelen ir al final de la colección)
    return P.filter(p=>p[1]===a[1]&&ok(p)).sort((x,y)=>(parseInt(x[2])||0)-(parseInt(y[2])||0))[0];
  }
  return P[0];
}
const printsUrl=n=>'/cards/search?unique=prints&include_variations=true&include_extras=true&order=released&q='+encodeURIComponent('!"'+n.replace(/"/g,'')+'" -layout:art_series');
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),cache=new Map();
const CFG={gap:500,gapRapido:100,pausa:30000,ttl:86400000,paginas:1,lote:15,maxq:600,paginasLote:12};
let nextAt=0,pausaHasta=0,avisoT=null,run=0,cur=null;
const oid=c=>c.oracle_id||(c.card_faces&&c.card_faces[0]&&c.card_faces[0].oracle_id)||'';
const fname=c=>((c.card_faces&&c.card_faces[0])||c).name;
const img0=c=>(c.image_uris||(c.card_faces&&c.card_faces[0]&&c.card_faces[0].image_uris)||{}).normal;
const load=u=>new Promise((ok,ko)=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=ko;i.src=u});
const csvRow=a=>a.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',');
const gapDe=u=>/^\/cards\/(search|named|random|collection)/.test(u)?CFG.gap:CFG.gapRapido;
let chain=Promise.resolve();
const turno=g=>{const p=chain.then(async()=>{const w=Math.max(nextAt,pausaHasta)-Date.now(); if(w>0)await sleep(w); nextAt=Date.now()+g}); chain=p.catch(()=>{}); return p};
function avisoPausa(){
  if(avisoT)return; const el=$('aviso');
  const t=()=>{const n=Math.ceil((pausaHasta-Date.now())/1000); if(n>0){el.hidden=false; el.textContent=tx('pausa',n)}else{el.hidden=true; clearInterval(avisoT); avisoT=null}};
  avisoT=setInterval(t,500); t();
}
const RED={caida:false};   // la última petición a Scryfall no llegó (sin conexión o bloqueada)
async function pedir(u,init){
  const headers={Accept:'application/json;q=0.9,*/*;q=0.8',...(init&&init.headers)};
  for(let i=0;;i++){
    await turno(gapDe(u));
    let r; try{r=await fetch('https://api.scryfall.com'+u,{...init,headers})}catch(e){RED.caida=true; dispatchEvent(new Event('redcambio')); const er=new Error('red'); er.red=true; throw er}
    if(RED.caida){RED.caida=false; dispatchEvent(new Event('redcambio'))}
    if(r.status===429||r.status===503){pausaHasta=Date.now()+CFG.pausa+Math.random()*1500; avisoPausa(); if(i>=2)throw new Error(String(r.status)); continue}
    if(!r.ok){const er=new Error(r.status); try{const j=await r.json(); er.tipo=j&&j.type}catch(e){} throw er}
    return r.json();
  }
}
const KEYS=['digital','games','id','oracle_id','name','printed_name','lang','set','set_name','collector_number','released_at','frame','border_color','frame_effects','full_art','textless','rarity','layout','type_line','printed_type_line','artist','illustration_id','prices','cmc','color_identity','flavor_name','tcgplayer_id','cardmarket_id'];
const slimC=c=>{
  if(!c||c.object!=='card')return c; const o={object:'card'}; for(const k of KEYS)if(c[k]!==undefined)o[k]=c[k];
  if(c.image_uris)o.image_uris={normal:c.image_uris.normal};
  if(c.card_faces)o.card_faces=c.card_faces.map(f=>({name:f.name,printed_name:f.printed_name,flavor_name:f.flavor_name,oracle_id:f.oracle_id,artist:f.artist,illustration_id:f.illustration_id,image_uris:f.image_uris&&{normal:f.image_uris.normal}}));
  return o;
};
// La legalidad y el texto (habilidades, ambientación, fuerza/resistencia) se guardan solo en la carta pedida sola,
// no en las listas de impresiones: así el caché no crece con texto que el mazo no usa. _tx marca que el texto está.
const TXK=['color_indicator','mana_cost','type_line','printed_type_line','oracle_text','printed_text','flavor_text','power','toughness','loyalty','defense','keywords'];
const conTexto=(o,c)=>{for(const k of TXK)if(c[k]!==undefined)o[k]=c[k]; return o};
// Impresiones en español con el texto mal cargado en Scryfall: se corrigen al recibirlas (edición|número → lo que va en cada cara)
const ERRATAS={'cmd|198':[{},{printed_type_line:'Instantáneo',printed_text:'Gira el permanente objetivo.\nRoba una carta.'}]};
const corregir=j=>{const E=j.lang==='es'&&ERRATAS[j.set+'|'+j.collector_number]; return E&&j.card_faces?{...j,card_faces:j.card_faces.map((f,i)=>({...f,...E[i]}))}:j};
const slimR=j0=>{const j=j0&&j0.object==='card'?corregir(j0):j0; return slimR0(j)};
const slimR0=j=>j&&j.object==='list'?{...j,data:j.data.map(slimC)}:j&&j.object==='card'?(o=>{o.legalities=j.legalities; if(j.purchase_uris)o.purchase_uris={tcgplayer:j.purchase_uris.tcgplayer,cardmarket:j.purchase_uris.cardmarket}; conTexto(o,j); o._tx=1;
  if(j.card_faces&&o.card_faces)o.card_faces=o.card_faces.map((f,i)=>conTexto(f,j.card_faces[i])); return o})(slimC(j)):slimC(j);
const IDB={db:null,
  open(){return this.db||(this.db=new Promise(ok=>{try{const r=indexedDB.open('mtg-cache',1); r.onupgradeneeded=()=>r.result.createObjectStore('r'); r.onsuccess=()=>ok(r.result); r.onerror=()=>ok(null)}catch(e){ok(null)}}))},
  async get(k){const d=await this.open(); if(!d)return null; return new Promise(ok=>{try{const q=d.transaction('r').objectStore('r').get(k); q.onsuccess=()=>ok(q.result||null); q.onerror=()=>ok(null)}catch(e){ok(null)}})},
  async set(k,v){const d=await this.open(); if(!d)return; try{d.transaction('r','readwrite').objectStore('r').put(v,k)}catch(e){}}
};
// Las respuestas vencidas no se usan, pero quedaban guardadas para siempre: una vez por día se borran.
async function limpiarCache(){
  const hoy=new Date().toISOString().slice(0,10); if(LS.get('mtg-cache-limpio')===hoy)return;
  const d=await IDB.open(); if(!d)return;
  try{const c=d.transaction('r','readwrite').objectStore('r').openCursor(),lim=Date.now()-CFG.ttl;
    c.onsuccess=()=>{const x=c.result; if(!x){LS.set('mtg-cache-limpio',hoy); return} if(!x.value||!(x.value.t>=lim))x.delete(); x.continue()}}catch(e){}
}
(window.requestIdleCallback||(f=>setTimeout(f,3000)))(()=>limpiarCache());
function api(u,keep=true,init){
  const ck=init&&init.body?u+'|'+init.body:u;
  if(keep&&cache.has(ck))return cache.get(ck);
  const p=(async()=>{
    if(keep){const rec=await IDB.get(ck); if(rec&&Date.now()-rec.t<CFG.ttl)return rec.v}
    if(!keep)return pedir(u,init);
    const j=slimR(await pedir(u,init));   // en memoria y en IndexedDB solo los campos que usa la página
    IDB.set(ck,{t:Date.now(),v:j});
    return j;
  })();
  if(keep){cache.set(ck,p); p.catch(()=>cache.delete(ck))}
  return p;
}
async function find(n){
  // Si la búsqueda aproximada no devuelve exactamente lo escrito, puede ser un nombre en español: el índice de nombres
  // lo pasa al inglés («Relámpago» → Lightning Bolt; la búsqueda aproximada sola daba Lightning Greaves).
  // Así un nombre en inglés bien escrito no descarga el índice de nombres.
  let c=null,amb=false; try{c=await api('/cards/named?fuzzy='+encodeURIComponent(n))}catch(e){if(e&&e.red)throw e; amb=e&&e.tipo==='ambiguous'}
  if(c&&norm(fname(c))===norm(n.trim()))return c;
  const en=await nombreIngles(n);
  if(en&&(!c||norm(fname(c))!==norm(en)))try{return await api('/cards/named?exact='+encodeURIComponent(en))}catch(e){}
  if(c)return c;
  if(amb&&!find.directo){const er=new Error('ambiguo'); er.ambiguo=true; throw er}
  const s=await api('/cards/search?include_multilingual=true&q='+encodeURIComponent('lang:any "'+n+'"')); return s.data[0];
}
function build(c){
  const m=marco(c.frame), v=m.verificado?'':' <span class="tag">'+tx('sinVerif')+'</span>';
  const face=(c.card_faces&&c.card_faces[0])||c;
  const fx=(c.frame_effects||[]).concat(c.full_art?[tx('arteCompleto')]:[],c.textless?[tx('sinTexto')]:[]).join(', ')||tx('ninguno');
  const diseno=dsgn(c);
  const sep=(c.type_line||'').includes(' // ');
  const fc=(c.card_faces||[]).map((f,i)=>({f,i})).filter(({f})=>f.image_uris).map(({f,i})=>({img:f.image_uris.normal,n:f.name,p:(c.lang==='es'&&nombreImpreso(c,i))||f.printed_name||f.name}));
  const two=fc.length>1;
  const faces=two?fc:[{img:img0(c),n:c.name,p:c.printed_name||c.name}];
  // Nombre impreso (p. ej. en español), si es distinto del nombre en inglés
  let imp=c.lang==='es'?nombreVisto(c):c.printed_name||(c.card_faces&&c.card_faces.length&&c.card_faces.every(f=>f.printed_name)?c.card_faces.map(f=>f.printed_name).join(' // '):'');
  if(imp===c.name)imp='';
  return {
    nombre:imp?imp+' ('+c.name+')':c.name,faces,sep,two,img:faces[0].img,
    ficha:[...(imp?[[tx('fImpreso'),imp],[tx('fNombreEn'),c.name]]:[[tx('fNombre'),c.name]]),[tx('fTipo'),tipoImpreso(c)||c.type_line],[tx('fSet'),c.set_name+' ('+c.set.toUpperCase()+') #'+c.collector_number],[tx('fRareza'),tx('RAR')[c.rarity]||c.rarity],[tx('fFecha'),fechaLarga(c.released_at)],[tx('fIdioma'),tx('LENG')[c.lang||'en']||c.lang],[tx('fArtista'),c.artist||face.artist]],
    dis:[[tx('dDis'),diseno],[tx('dMarco'),m.nombre+' · '+m.periodo],[tx('dBorde'),c.border_color],[tx('dEfectos'),fx],[tx('dTipNom'),m.titulo+v],[tx('dTipTipo'),m.linea_tipo+v],[tx('dTipTxt'),m.texto_reglas+v],[tx('dRasgos'),m.diseno]],
    csv:{nombre_carta:c.name,scryfall_id:(c._base||c).id,oracle_id:oid(c),fecha_lanzamiento:c.released_at,set:c.set_name,rareza:c.rarity,tipo:c.type_line,artista:c.artist||face.artist,marco:c.frame,borde:c.border_color,efectos:fx,diseno,doble_cara:two?'sí':'no',disposicion:c.layout,cara_trasera:two?c.card_faces[1].name:'',tipografia_nombre:m.titulo,tipografia_tipo:m.linea_tipo,tipografia_reglas:m.texto_reglas}
  };
}
// Fecha legible: «17 de noviembre de 2023» (si no se puede, queda como viene)
const fechaLarga=f=>{try{const d=new Date(f+'T12:00:00'); return isNaN(d)?f:d.toLocaleDateString(LANG==='es'?'es':'en',{day:'numeric',month:'long',year:'numeric'})}catch(e){return f}};
const rows=a=>a.map(([k,v])=>'<tr><th>'+esc(k)+'</th><td>'+(String(v).includes('<span class="tag">')?v:esc(v))+'</td></tr>').join('');
async function symbol(u){
  try{
    const im=await load(u);
    const W=96,H=66,cv=document.createElement('canvas'); cv.width=W; cv.height=H;
    const x=cv.getContext('2d',{willReadFrequently:true});
    x.drawImage(im,im.naturalWidth*.02,im.naturalHeight*.02,im.naturalWidth*.16,im.naturalHeight*.11,0,0,W,H);
    const d=x.getImageData(0,0,W,H).data, L=i=>.3*d[i]+.59*d[i+1]+.11*d[i+2];
    let a=W,b=0,e=H,f=0,dark=0;
    for(let i=0;i<d.length;i+=4){if(L(i)<50){dark++;const p=(i/4)%W,q=((i/4)/W)|0;a=Math.min(a,p);b=Math.max(b,p);e=Math.min(e,q);f=Math.max(f,q)}}
    const bw=b-a+1,bh=f-e+1,fill=dark/(bw*bh);
    if(dark<80||bw<12||Math.abs(bw-bh)>.25*Math.max(bw,bh)||fill<.4||fill>.8)return false;
    let lt=0,tot=0;
    for(let q=e+bh*.25;q<f-bh*.25;q++)for(let p=a+bw*.25;p<b-bw*.25;p++){tot++;if(L(((q|0)*W+(p|0))*4)>170)lt++}
    return tot>0&&lt/tot>.15&&lt/tot<.7;
  }catch(err){return null}
}
// Versión en español de una impresión: la misma impresión si existe; si no, la impresión en español
// que más se le parece (misma ilustración o la más reciente). null si la carta no se imprimió en español.
