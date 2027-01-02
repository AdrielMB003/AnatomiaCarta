/* ---- Texto de la carta: habilidades, ambientación y fuerza/resistencia ----
   Sale de Scryfall (no de la foto). En español se muestra por defecto el texto impreso de la versión en español,
   con un selector para ver el texto oficial actual (en inglés). Los símbolos {T}, {G}… se ven con los íconos de Scryfall. */
// Preferencia de texto: «es» (en español: el impreso o, si no hay, la traducción no oficial) u «oficial» (inglés).
let TXMODO=LS.get('mtg-texto')==='oficial'?'oficial':'es',TXEST=null;
async function conTextoDe(c){
  if(!c)return null; if(c._base)return conTextoDe(c._base); if(c._tx)return c;
  try{let r=await api('/cards/'+c.id); if(!r._tx)r=await api('/cards/'+c.id,false); return r}catch(e){return null}   // lo de antes en el caché no traía texto
}
/* Traducción no oficial: traduccion_es.json lo genera cada semana la tarea de GitHub con los textos oficiales en español
   de otras cartas. Trae, por carta y por cara, la línea de tipo y cada renglón de reglas traducido (o null si quedó en inglés). */
let TRADP=null;
// Se pide una sola vez por visita: si el archivo no existe (todavía no corrió la tarea semanal) no se vuelve a pedir;
// si falló por falta de conexión, se vuelve a intentar recién cuando el navegador recupera la conexión.
const cargarTrad=()=>TRADP||(TRADP=fetch('traduccion_es.json').then(r=>r.ok?r.json():null).catch(()=>{TRADP=Promise.resolve(null); TRADP.sinRed=true; return null}));
window.addEventListener('online',()=>{if(TRADP&&TRADP.sinRed)TRADP=null});
const sinRec=t=>t.replace(/\s*\([^()]*\)/g,'').trim();
const SIMB_ES={W:'blanco',U:'azul',B:'negro',R:'rojo',G:'verde',C:'incoloro',S:'nieve',X:'equis',Y:'i griega',Z:'zeta',T:'girar',Q:'enderezar',E:'energía',P:'pirexiano',HALF:'medio',INFINITY:'infinito',CHAOS:'caos',PW:'planeswalker',TK:'ticket'};
const SIMB_EN={W:'white',U:'blue',B:'black',R:'red',G:'green',C:'colorless',S:'snow',X:'X',Y:'Y',Z:'Z',T:'tap',Q:'untap',E:'energy',P:'Phyrexian',HALF:'half',INFINITY:'infinity',CHAOS:'chaos',PW:'planeswalker',TK:'ticket'};
const codSimb=x=>x.replace(/½/g,'HALF').replace(/∞/g,'INFINITY').replace(/\//g,'').toUpperCase();
const simbHtml=t=>esc(t).replace(/\{([^}]{1,12})\}/g,(m,x)=>'<img class="ms" src="https://svgs.scryfall.io/card-symbols/'+encodeURIComponent(codSimb(x))+'.svg" alt="{'+x+'}" title="{'+x+'}">');
const lineaHtml=l=>simbHtml(l).replace(/\(([^()]*)\)/g,'<span class="rec">($1)</span>');
const reglasHtml=t=>t.split('\n').map(l=>'<p>'+lineaHtml(l)+'</p>').join('');
const marcaEn='<span class="txen" title="'+'%T%'+'">EN</span> ';
function simbVoz(t,en){const D=en?SIMB_EN:SIMB_ES,o=en?' or ':' o ';
  return t.replace(/\{([^}]{1,12})\}/g,(m,x)=>' '+x.split('/').map(p=>D[codSimb(p)]||p).join(o).replace(o+(en?'Phyrexian':'pirexiano'),' '+(en?'Phyrexian':'pirexiano'))+',')
    .replace(/,(\s*[.:;)])/g,'$1').replace(/\s+/g,' ').replace(/\s+([,.:;)])/g,'$1').trim()}
const oidDe=c=>c.oracle_id||(c.card_faces&&c.card_faces[0].oracle_id)||'', esToken=c=>/token/.test(c.layout||'');
const facesDe=c=>c.card_faces&&c.card_faces.some(f=>f.oracle_text!==undefined)?c.card_faces:[c];
// Línea de tipo impresa de la cara i. Scryfall no tiene la de muchas cartas en español recientes (trae la inglesa, «Artifact»):
// en ese caso se usa la de otra impresión en español de la misma carta que sí la tiene (la que más se repite).
function tipoImpreso(c,i=0,f=facesDe(c)[i]||c){
  const en=f.type_line||String(c.type_line||'').split(' // ')[i]||'',t=f.printed_type_line||(i===0&&!c.card_faces?c.printed_type_line:'');
  if(t&&t!==en||c.lang!=='es')return t||'';
  const cnt=new Map(); let mejor='',n=0;
  for(const x of esListaDe(fname(c))||[]){const xf=x.card_faces&&x.card_faces[i];
    const xs=(xf&&xf.printed_type_line)||String(x.printed_type_line||'').split(' // ')[i]||'',xe=(xf&&xf.type_line)||String(x.type_line||'').split(' // ')[i]||en;
    if(xs&&xs!==xe&&xs!==en){const k=(cnt.get(xs)||0)+1; cnt.set(xs,k); if(k>n){n=k; mejor=xs}}}
  return mejor||t||'';
}
// Las caras a mostrar: las de la carta (doble cara, partidas, aventuras) o la carta entera.
function carasTexto(c,modo,amb){
  return facesDe(c).map((f,i)=>{const imp=modo==='impreso';
    const fr=f.power!=null?[f.power,f.toughness]:null;
    let tipo=(imp&&tipoImpreso(c,i,f))||f.type_line||'',texto=(imp?f.printed_text:f.oracle_text)||'';
    if(imp&&/[.:)]\s*$/.test(tipo)&&!/[—-]/.test(tipo)){texto=tipo+(texto?'\n'+texto:''); const o=facesDe(c).findIndex((g,j)=>j!==i&&g.type_line===f.type_line); tipo=(o>=0&&tipoImpreso(c,o,facesDe(c)[o]))||f.type_line||''}
    if(imp)texto=texto.replace(/\{(?!\d+\})(\d*)([WUBRGCXS]+)\}/g,(m,n,l)=>(n?'{'+n+'}':'')+[...l].map(x=>'{'+x+'}').join(''));   // en algunas impresas los símbolos vienen pegados: «{2WB}»
    const art=[f.artist,c.artist].filter(Boolean); if(texto&&art.length){const L=texto.split('\n'); while(L.length>1&&art.includes(L[L.length-1].trim()))L.pop(); texto=L.join('\n')}
    return {nombre:(imp&&(nombreImpreso(c,i)||f.printed_name))||f.name,coste:f.mana_cost||'',tipo,texto,
      amb:amb?(amb[i]||''):(f.flavor_text||''),fr,leal:f.loyalty,def:f.defense,en:f.name}});
}
// Traducción no oficial de cada cara: renglón por renglón; lo que no se tradujo queda en inglés y marcado «EN».
// Si los renglones no coinciden con el texto oficial actual (Scryfall lo cambió después de generar el archivo), esa cara queda en inglés.
// Entrada del archivo: v2 = lista de caras; v3 = {f: caras, m: mecánicas [inglés, nombre, explicación, revisada]};
// v4 = como v3, pero los textos y las mecánicas están una sola vez en J.t y J.mec y la carta los nombra por número.
// Las fichas distintas que comparten nombre («Spirit» tiene más de 20) van por su oracle_id.
function entradaTrad(J,nombre,oid){
  const T=J&&J.c&&(oid&&J.c[oid]||J.c[nombre]); if(!T)return null; if(!(J.v>=4))return T;
  const t=i=>i==null?null:J.t[i];
  return {f:T.f.map(([ti,ls,ni])=>[t(ti),ls.map(e=>e==null?[null,null]:Array.isArray(e)?[t(e[0]),e[1]]:[t(e),1]),t(ni)]),m:(T.m||[]).map(i=>J.mec[i]).filter(Boolean)};
}
/* Mecánicas en inglés (página en inglés): mecanicas_en.json lo arma cada semana la tarea de GitHub con el texto recordatorio
   oficial de las cartas. Por palabra clave trae sus formas («ward <1>», «ward—pay <1> life») con la explicación; y en «x», tramos
   exactos que no sirven de plantilla («afterlife 1»). Las reglas para encontrar el tramo son las de memoria_traduccion.py. */
let MECENP=null;
const cargarMecEn=()=>MECENP||(MECENP=fetch('mecanicas_en.json').then(r=>r.ok?r.json():null).catch(()=>{MECENP=null; return null}));
const NUMV={two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fifteen:15,twenty:20,
  dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,once:11,doce:12,trece:13,quince:15,veinte:20};
const ENV={1:'one',2:'two',3:'three',4:'four',5:'five',6:'six',7:'seven',8:'eight',9:'nine',10:'ten',11:'eleven',12:'twelve',13:'thirteen',15:'fifteen',20:'twenty'};
const VALORV=new RegExp('\\{[^}]+\\}|[+\\-−]?\\d+/[+\\-−]?\\d+|(?<![\\w{])\\d+(?![\\w}])|\\b(?:'+Object.keys(NUMV).join('|')+')\\b','gi');
function abstraerV(t){const vals=[],out=[]; let pos=0;
  for(const m of t.matchAll(VALORV)){const k=m[0].toLowerCase(),v=k in NUMV?['n',NUMV[k]]:['t',m[0]]; let i=vals.findIndex(x=>x[0]===v[0]&&x[1]===v[1]);
    if(i<0){vals.push(v); i=vals.length-1} out.push(t.slice(pos,m.index)+'<'+(i+1)+'>'); pos=m.index+m[0].length}
  out.push(t.slice(pos)); return [out.join(''),vals]}
function llenarV(t,ve){const o=t.replace(/<(\d+)>(ʷ?)/g,(m,i,w)=>{const x=ve[i-1]; if(!x)return m; const n=x[0]==='n'?x[1]:/^\d+$/.test(x[1])?+x[1]:null;
  return w?(n!=null?ENV[n]||String(n):x[1]):(n!=null?String(n):x[1])}); return /<\d+>/.test(o)?null:o}
const tramoV=(l,i)=>{const t=l.slice(i),m=t.search(/\s*(?:\(|;|, |\. )/); return (m>=0?t.slice(0,m):t).replace(/[. ]+$/,'').trim()};
const rxClave=K=>new RegExp('(?<![A-Za-z])'+K.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![A-Za-z])','gi');
// Palabra clave que este renglón ya explica, con la misma regla que recordatorio_en en memoria_traduccion.py: la última de la
// carta antes del único paréntesis, si el recordatorio la nombra, o si abre el renglón (o sigue a «; »/«, »), termina justo
// antes del paréntesis y no hay otras palabras clave antes («First strike, forestwalk, vigilance (…)» no cuenta).
function yaExplica(l,kws){const r=l.match(/\(([^()]*)\)/g); if(!r||r.length!==1)return null; const antes=l.slice(0,l.indexOf('(')),rec=r[0].slice(1,-1);
  const occ=[]; for(const K of kws)for(const m of antes.matchAll(rxClave(K)))occ.push([m.index,K]); if(!occ.length)return null;
  const [p,K]=occ.reduce((a,b)=>b[0]>a[0]?b:a),tr=tramoV(antes,p); if(!tr)return null;
  const menciona=rxClave(K).test(rec),otras=occ.some(([,k])=>k.toLowerCase()!==K.toLowerCase());
  const inicio=!p||/[;,] $/.test(antes.slice(0,p)),alFinal=antes.replace(/[. ]+$/,'').toLowerCase().endsWith(tr.toLowerCase());
  return menciona||(inicio&&alFinal&&!otras)?K.toLowerCase():null}
// Las mecánicas de la carta que su texto no explica: [palabra clave, null, explicación]
async function mecEn(v){
  let kws=v&&v.keywords; if(!kws&&v&&v.id)try{kws=(await api('/cards/'+v.id,false)).keywords}catch(e){}   // guardada en el caché antes de traer las palabras clave
  kws=kws||[]; if(!kws.length)return []; const J=await cargarMecEn(); if(!J||!J.k)return [];
  const L=facesDe(v).flatMap(f=>(f.oracle_text||'').split('\n')),hechas=new Set(L.map(l=>yaExplica(l,kws)).filter(Boolean)),out=[];
  for(const K of kws){const k=K.toLowerCase(); if(hechas.has(k))continue;
    // el tramo: donde la palabra clave abre el renglón o sigue a «; » o «, » (habilidad); si no, la primera vez que aparece
    let tr=null,otro=null; for(const l of L)for(const m of l.matchAll(rxClave(K))){const t=tramoV(l,m.index); if(!t)continue; if(!m.index||/[;,] $/.test(l.slice(0,m.index))){tr=tr||t}else otro=otro||t}
    tr=tr||otro; if(!tr)continue;
    let x=(J.x||{})[tr.toLowerCase()]||null;
    if(!x){const [pe,ve]=abstraerV(tr),f=(J.k[k]||[]).find(([p])=>p===pe.toLowerCase()); if(f)x=llenarV(f[1],ve)}
    // otra forma de coste («Flashback {1}{R}{R}»): sirve la explicación que no depende del coste, si todas las formas dicen lo mismo
    if(!x){const sin=(J.k[k]||[]).filter(([,t])=>!/<\d+>/.test(t)); if(sin.length&&sin.length===(J.k[k]||[]).length&&sin.every(([,t])=>t===sin[0][1]))x=sin[0][1]}
    if(x)out.push([K,null,x])}
  return out;
}
const carasT=T=>!T?null:Array.isArray(T)?T:T.f||null, mecT=T=>T&&!Array.isArray(T)&&T.m||[];
const hayTrad=T=>{const F=carasT(T); return !!F&&F.some(c=>c[0]||c[1].some(x=>x[0]))};
function carasTraducidas(c,T){
  T=carasT(T)||[];
  return facesDe(c).map((f,i)=>{const b=carasTexto(c,'oficial')[i],t=T[i]||[null,[]],orig=(f.oracle_text||'').split('\n').filter(l=>sinRec(l));
    const ok=orig.length===t[1].length,nom=f.name||c.name;
    b.lineas=orig.map((l,k)=>{const r=ok&&t[1][k]&&t[1][k][0]; return r?{t:r.replace(/CARDNAME/g,nom),es:true,rev:t[1][k][1]===5}:{t:l,es:false}});
    b.tipoEs=!!t[0]; if(t[0])b.tipo=t[0]; b.ambEn=!!b.amb;
    if(t[2]){b.nombreEn=b.nombre; b.nombre=t[2]}   // nombre en español cargado por la comunidad (debajo queda el original)
    return b});
}
const tieneImpreso=c=>c.lang!=='en'&&(c.card_faces&&c.card_faces.some(f=>f.printed_text!==undefined)?c.card_faces.some(f=>f.printed_text):!!c.printed_text);
// Tiene su texto en español (no la copia del inglés que trae Scryfall en algunas impresiones)
const textoEs=c=>!!c&&c.lang==='es'&&tieneImpreso(c)&&facesDe(c).some(f=>f.printed_text&&f.printed_text!==f.oracle_text);
// Texto impreso en español para una impresión que no lo tiene: la «ES» con imagen de Wizards o de la comunidad (Scryfall la tiene
// solo en inglés) o una en español sin su texto cargado. Sale de otra impresión en español de la misma carta: primero la de la misma
// ilustración, después la más reciente. Se prueban pocas, porque cada una puede ser una consulta.
async function impresoDeOtra(vista,v){
  const il=iluDe(vista),L=(esListaDe(fname(vista))||[]).filter(p=>p&&!p._img&&p.lang==='es'&&p.id!==(v&&v.id)&&p.id!==vista.id);
  const orden=[...L.filter(p=>il&&iluDe(p)===il),...L.filter(p=>!il||iluDe(p)!==il)];
  for(const p of orden.slice(0,4)){const x=await conTextoDe(p); if(textoEs(x))return x}
  return null;
}
function caraHtml(f,ci,FA){
  const pt=f.fr?esc(f.fr[0]+'/'+f.fr[1]):f.leal!=null?esc(tx('lealtad')+' '+f.leal):f.def!=null?esc(tx('defensa')+' '+f.def):'',en=marcaEn.replace('%T%',esc(tx('txSinTrad')));
  const reglas=f.lineas&&f.lineas.length?f.lineas.map(l=>l.es?'<p>'+lineaHtml(l.t)+'</p>':'<p class="sintrad">'+en+lineaHtml(l.t)+'</p>').join(''):!f.lineas&&f.texto?reglasHtml(f.texto):'<p class="tag">'+esc(tx('txSinTexto'))+'</p>';   // sin renglones (criatura vainilla): se avisa
  return '<article class="txcara">'+(FA&&FA.length>1?(()=>{const lay=actual&&(actual.vista||actual.c).layout,k=last&&last.two?(ci?'dorso':'frente'):lay==='adventure'?(ci?'txAvent':'txCriat'):/split|flip|aftermath/.test(lay||'')?(ci?'txMitad2':'txMitad1'):''; return k?'<span class="txlado">'+esc(tx(k))+'</span>':''})():'')+'<h3 class="txcab"><span>'+esc(f.nombre)+(f.nombreEn?'<small class="txnomen" lang="en">'+esc(f.nombreEn)+'</small>':f.en&&norm(f.en)!==norm(f.nombre)?'<small class="txnomen" lang="en">'+esc(f.en)+'</small>':'')+'</span><span class="txcoste">'+simbHtml(f.coste)+'</span></h3>'+
    (f.tipo?'<p class="txtipo'+(f.lineas&&!f.tipoEs?' sintrad':'')+'">'+(f.lineas&&!f.tipoEs?en:'')+esc(f.tipo)+'</p>':'')+
    '<div class="txreglas">'+reglas+'</div>'+
    (pt?'<span class="txfr">'+pt+'</span>':'')+
    (f.amb?'<blockquote class="txamb'+(f.ambEn?' sintrad':'')+'" aria-label="'+esc(tx('ambiente'))+'">'+f.amb.split('\n').map((l,i)=>'<p>'+(f.ambEn&&!i?en:'')+esc(l)+'</p>').join('')+'</blockquote>':'')+'</article>';
}
// c: impresión elegida (en inglés, salvo que se haya elegido una en español); vista: la que se muestra.
async function pintarTexto(c,vista,soloEn,id){
  callar(); const box=$('texto'); box.hidden=false; $('txcaras').innerHTML='<div class="txcarga" role="status"><span class="txcargat">'+ICO.logo+'<span>'+esc(tx('txCargando'))+'</span></span><span class="sk" style="width:40%"></span><span class="sk" style="width:24%"></span><span class="sk" style="width:100%"></span><span class="sk" style="width:92%"></span><span class="sk" style="width:62%"></span></div>'; $('texto').classList.remove('trad'); $('txnota').textContent=''; $('txmodo').hidden=true; $('txvoz').hidden=true;
  const v=await conTextoDe(vista); if(id!==run)return;
  if(!v){$('txcaras').innerHTML='<div class="txerr"><p><i aria-hidden="true"></i>'+esc(tx('txNoDisp'))+'</p><button type="button" class="ebtn" id="txreint">'+esc(tx('eReint'))+'</button></div>'; $('txreint').onclick=()=>pintarTexto(c,vista,soloEn,run); TXEST=null; return}
  const esp=LANG==='es'&&!soloEn;
  // Si la carta tiene alguna impresión en español con texto, la ficha sale en español aunque esta impresión no lo tenga
  let src=v,prest=null;
  if(esp&&!textoEs(v)&&(vista.lang==='es'||(esListaDe(fname(vista))||[]).length)){prest=await impresoDeOtra(vista,v); if(id!==run)return; if(prest)src=prest}
  const imp=esp&&src.lang==='es'&&tieneImpreso(src);
  // Sin texto impreso en español: se busca la traducción no oficial (por el nombre en inglés de la carta)
  let T=null; if(esp&&!imp){const J=await cargarTrad(); if(id!==run)return; T=entradaTrad(J,v.name,oidDe(v))}
  const tr=hayTrad(T),modo=TXMODO==='oficial'||!(imp||tr)?'oficial':imp?'impreso':'traduccion';
  let amb=null;
  // El texto oficial va con la ambientación de la impresión inglesa (la de la versión en español está en español).
  if(modo==='oficial'&&v.lang!=='en'){const en=await conTextoDe(c&&c.lang!=='es'?c:null); if(id!==run)return; amb=en?carasTexto(en,'oficial').map(f=>f.amb):[]}
  // Texto prestado de otra ilustración: su ambientación puede ser otra, así que va la de esta impresión (en inglés, marcada «EN»)
  if(modo==='impreso'&&prest&&!(iluDe(prest)&&iluDe(prest)===iluDe(vista))){const en=v.lang==='en'?v:await conTextoDe(c&&c.lang!=='es'?c:null); if(id!==run)return; amb=en?facesDe(en).map(f=>f.flavor_text||''):[]}
  const F=modo==='traduccion'?carasTraducidas(v,T):carasTexto(modo==='impreso'?src:v,modo,amb);
  if(amb&&modo==='impreso')F.forEach(f=>f.ambEn=!!f.amb);
  $('txcaras').innerHTML=F.map(caraHtml).join('');
  // Selector: «Texto impreso» o «Traducción no oficial» (según haya) y «Texto oficial (inglés)»
  const bi=$('txmodo').querySelector('[data-m="impreso"]'),bt=$('txmodo').querySelector('[data-m="traduccion"]');
  bi.hidden=!imp; bt.hidden=!(tr&&!imp); $('txmodo').hidden=!(imp||tr);
  [...$('txmodo').children].forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.m===modo)));
  const parcial=modo==='traduccion'&&F.some(f=>f.lineas.some(l=>!l.es)||!f.tipoEs&&f.tipo);
  const L=modo==='traduccion'?F.flatMap(f=>f.lineas).filter(l=>l.es):[],rev=L.filter(l=>l.rev).length,todoRev=rev&&rev===L.length&&!parcial;
  $('txnota').textContent=!esp?'':modo==='impreso'?(prest?tx('txNotaImpOtra',prest.set_name,(prest.released_at||'').slice(0,4)):tx('txNotaImp')):modo==='traduccion'?(todoRev?tx('txRev'):tx('txNotaTrad')+(rev?' '+tx('txRevParcial'):'')+(parcial?' '+tx('txNotaParcial'):'')):
    imp||tr?tx('txNotaOf'):v.lang==='es'?tx('txSinEs'):'';
  // Mecánicas: nombre y explicación oficiales en español de las palabras clave de la carta (salen de otras cartas impresas en español)
  let M=[];
  if(esp){const J=await cargarTrad(); if(id!==run)return; const K=new Set([...(v.keywords||[]),...(v.card_faces||[]).flatMap(f=>f.keywords||[])].map(String)); let of=mecT(T); of.forEach(m=>K.add(String(m[0])));
    if(imp||!of.length)of=(J&&J.mec||[]).filter(Boolean);
    const es=(imp?carasTexto(src,'impreso'):tr?carasTraducidas(v,T):[]).flatMap(f=>[f.tipo||'',...(f.lineas?f.lineas.map(l=>l.t):[f.texto||''])]); M=explicarMec(K,es,of)}
  if(LANG!=='es'){M=await mecEn(v); if(id!==run)return}   // en inglés: las explicaciones oficiales de mecanicas_en.json
  $('txmec').hidden=!M.length;
  $('txmec').innerHTML=M.length?'<button type="button" class="mecab" id="mecab" aria-expanded="false" aria-controls="mecuerpo"><span class="mect">'+esc(tx('txMec'))+'</span><span class="mecn" aria-label="'+esc(tx('nMec',M.length))+'">'+M.length+'</span><svg class="ic chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><div class="mecuerpo" id="mecuerpo" hidden><dl>'+M.map(([k,n,r,rv,pr],i)=>'<dt id="mec'+i+'">'+(n?lineaHtml(n)+' <span lang="en">('+esc(k)+')</span>':'<span lang="en">'+esc(k)+'</span>')+(rv?' <span class="txrev">'+esc(tx('txMecRev'))+'</span>':'')+(pr?' <span class="txrev prop">'+esc(tx('expPropiaC'))+'</span>':'')+'</dt>'+(r?'<dd>'+lineaHtml(r)+'</dd>':'')).join('')+'</dl><p class="tag">'+esc(tx(M.every(m=>m[4])?'expPropia':M.some(m=>m[4])?'expMezcla':'txMecFuente'))+(M.some(m=>m[3])?' '+esc(tx('txMecFuenteRev')):'')+'</p></div>':'';
  if(M.length){$('mecab').onclick=()=>mecAbrir($('mecab').getAttribute('aria-expanded')!=='true'); marcarMec(M,modo==='oficial')}
  marcarLineas(); $('texto').classList.toggle('trad',modo==='traduccion'); if(modo==='traduccion'&&$('txnota').textContent)$('txnota').hidden=false;
  if(modo==='traduccion'&&todoRev){const a=$('txcaras').querySelector('.txcara'); if(a)a.insertAdjacentHTML('afterbegin','<span class="txrevchip">'+ICO.ok+esc(tx('revComunidad'))+'</span>')}
  // Sugerir una traducción: un reporte en GitHub con el texto de la carta y un bloque listo para pegar en traducciones_revisadas.json
  $('txsug').hidden=!(esp&&!imp); if(esp&&!imp)$('txsuga').href=urlSugerencia(v,T);
  TXEST={c,vista,soloEn,F,M,en:modo==='oficial'||LANG!=='es'};
  $('txvoz').hidden=!('speechSynthesis' in window); aclPintar(v);
}
// Planeswalker: el coste de lealtad en un recuadro (los negativos, relleno); saga: el número de capítulo en un recuadro
function marcarLineas(){
  $('txcaras').querySelectorAll('.txreglas>p').forEach(p=>{const h=p.innerHTML,t=p.textContent;
    let m=t.match(/^\s*([+−\-–]?(?:\d+|X)):\s/); if(m&&/^[+−\-–0-9X]/.test(m[1])){const v=m[1].replace(/^[-–]/,'−'),neg=/^−/.test(v);
      const r=h.replace(/^\s*[+−\-–]?(?:\d+|X):\s*/,''); p.outerHTML='<div class="txleal"><span class="lb'+(neg?' neg':'')+'">'+esc(v)+'</span><p>'+r+'</p></div>'; return}
    m=t.match(/^\s*((?:I|II|III|IV|V|VI)(?:\s*,\s*(?:I|II|III|IV|V|VI))*)\s*[—–-]\s/); if(m){const r=h.replace(/^\s*(?:I|II|III|IV|V|VI)(?:\s*,\s*(?:I|II|III|IV|V|VI))*\s*[—–-]\s*/,'');
      p.outerHTML='<div class="txleal"><span class="lb cap">'+esc(m[1].replace(/\s+/g,''))+'</span><p>'+r+'</p></div>'}});
}
/* Aclaraciones oficiales de reglas: las publica Wizards, solo en inglés, y llegan por Scryfall. Se piden un momento después de mostrar la carta;
   si no tiene, o no hay conexión, la sección no aparece. */
const ACL_={k:'',t:0};
function aclPintar(v){
  const B=$('acl'),k=v&&v.set&&v.collector_number?v.set+'/'+encodeURIComponent(v.collector_number):'',q=v?oid(v)||k:''; if(ACL_.k===q+LANG&&!B.hidden)return; ACL_.k=q+LANG; B.hidden=true; clearTimeout(ACL_.t); if(!k)return; const mio=ACL_.k;
  ACL_.t=setTimeout(async()=>{let L; try{L=((await api('/cards/'+k+'/rulings')).data||[]).filter(r=>r&&r.comment)}catch(e){return} if(ACL_.k!==mio||!L.length)return;
    L=L.slice().sort((a,b)=>String(b.published_at).localeCompare(String(a.published_at))); const f=d=>new Date(d+'T12:00:00').toLocaleDateString(LANG==='es'?'es-AR':'en',{day:'numeric',month:'short',year:'numeric'});
    B.innerHTML='<button type="button" class="mecab" id="aclb" aria-expanded="false" aria-controls="aclc"><span class="mect">'+esc(tx('aclT'))+'</span><span class="mecn" aria-hidden="true">'+L.length+'</span><svg class="ic chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><div class="mecuerpo" id="aclc" hidden><p>'+esc(tx('aclN'))+'</p><ul class="acll">'+L.map(r=>'<li><small>'+esc(f(r.published_at))+(r.source==='scryfall'?' · Scryfall':'')+'</small><span lang="en">'+lineaHtml(r.comment)+'</span></li>').join('')+'</ul></div>';
    $('aclb').onclick=()=>{const o=$('aclc').hidden; $('aclc').hidden=!o; $('aclb').setAttribute('aria-expanded',String(o)); if(o)medirUso('aclaraciones')}; B.hidden=false},700)}
function mecAbrir(o,i){const b=$('mecab'); if(!b)return; b.setAttribute('aria-expanded',String(o)); $('mecuerpo').hidden=!o; $('txmec').classList.toggle('abierta',o);
  if(o&&i!=null){const d=$('mec'+i); if(d){d.scrollIntoView({block:'nearest',behavior:'smooth'}); d.classList.add('resalta'); setTimeout(()=>d.classList.remove('resalta'),1600)}}}
// Las palabras clave del texto, subrayadas: al tocarlas se abre su explicación en «Mecánicas de esta carta»
function marcarMec(M,enIngles){
  // en español se subraya también como esté conjugada («luchan», «escrutar»); con el texto oficial a la vista, la palabra en inglés
  const q=t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),N=M.flatMap(([k,n,r,rv,pr,pal],i)=>[[n&&!ADN.test(n)?q(n):'',i],[pal||'',i],[k&&(!n||enIngles)?q(k):'',i]]).filter(([p])=>p.length>2).sort((a,b)=>b[0].length-a[0].length); if(!N.length)return;
  const rx=new RegExp('(^|[^\\p{L}])('+N.map(([p])=>p).join('|')+')(?![\\p{L}])','giu'); N.forEach(x=>x.push(new RegExp('^(?:'+x[0]+')$','iu')));
  const W=document.createTreeWalker($('txcaras'),NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement.closest('.txreglas,.txtipo')&&!n.parentElement.closest('.kw,.rec')?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT}),T=[];
  while(W.nextNode())T.push(W.currentNode);
  T.forEach(nd=>{const s=nd.nodeValue; if(!rx.test(s))return; rx.lastIndex=0; const f=document.createDocumentFragment(); let k=0;
    s.replace(rx,(m,pre,w,o)=>{const a=o+pre.length,i=(N.find(x=>x[2].test(w))||[])[1]; if(i==null)return m; f.append(s.slice(k,a));
      const b=document.createElement('button'); b.type='button'; b.className='kw'; b.textContent=w; b.setAttribute('aria-expanded','false'); b.onclick=()=>M[i][2]?expAbrir(b,M[i]):mecAbrir(true,i); f.append(b); k=a+w.length; return m});
    f.append(s.slice(k)); nd.replaceWith(f)});
}
const REPO='AdrielMB003/AnatomiaCarta';
function urlSugerencia(v,T){
  const F=carasTraducidas(v,T),nombre=v.name,txt=[];
  txt.push('**Carta:** '+nombre,'**Scryfall:** https://scryfall.com/search?q='+encodeURIComponent('!"'+nombre+'"'),'');
  txt.push('Escribe tu traducción debajo de cada renglón (si la actual está bien, déjala igual).','');
  F.forEach((f,i)=>{ const fe=facesDe(v)[i]; if(F.length>1)txt.push('### Cara '+(i+1)+': '+(fe.name||nombre));
    txt.push('**Nombre:** '+(fe.name||nombre),'> Traducción: '+(f.nombreEn?f.nombre:''),'');
    txt.push('**Tipo:** '+(fe.type_line||''),'> Traducción: '+(f.tipoEs?f.tipo:''),'');
    f.lineas.forEach((l,k)=>{txt.push((k+1)+'. '+facesDe(v)[i].oracle_text.split('\n').filter(x=>sinRec(x))[k],'> Traducción: '+(l.es?l.t:''),'')}) });
  // Foto de la carta impresa en español (opcional): GitHub la sube al arrastrarla al reporte y deja su dirección
  const nImg=Math.max(1,carasImg(v).length),ed=String(v.set||''),num=String(v.collector_number||'');
  txt.push('### Imagen en español (opcional)','Si tienes esta carta impresa en español, arrastra aquí una foto o un escaneo'+(nImg>1?' de cada cara (primero el frente)':'')+': de frente, recta, bien iluminada y sin reflejos.',
    ed?'Edición: '+ed.toUpperCase()+' · Número: '+num+' (si tu carta es de otra edición, cámbialos)':'','');
  const bloque={}; bloque[nombre]={caras:F.map(f=>({nombre:f.nombreEn?f.nombre:'',tipo:f.tipoEs?f.tipo:'',reglas:f.lineas.map(l=>l.es?l.t:'')})),
    imagenes:[{edicion:ed,numero:num,caras:Array(nImg).fill(''),fuente:'Comunidad'}]};
  txt.push('<details><summary>Para quien revisa: bloque para traducciones_revisadas.json</summary>','','```json',JSON.stringify(bloque,null,2).slice(1,-1).trim(),'```','</details>');
  return 'https://github.com/'+REPO+'/issues/new?labels='+encodeURIComponent('traducción')+'&title='+encodeURIComponent('Traducción: '+nombre)+'&body='+encodeURIComponent(txt.join('\n'));
}
$('txcaras').addEventListener('error',e=>{const t=e.target; if(t.matches&&t.matches('img.ms'))t.replaceWith(document.createTextNode(t.alt))},true);   // sin conexión: queda «{T}»
$('txmodo').onclick=e=>{const bm=e.target.closest&&e.target.closest('button[data-m]'),m=bm&&bm.dataset.m; if(!m||!TXEST)return; const p=m==='oficial'?'oficial':'es'; if(p===TXMODO)return;
  TXMODO=p; LS.set('mtg-texto',p); pintarTexto(TXEST.c,TXEST.vista,TXEST.soloEn,run)};
/* Escuchar: lee nombre, coste, tipo, habilidades, fuerza/resistencia y ambientación con la voz del teléfono o la computadora.
   En la traducción no oficial, lo que quedó en inglés se lee con voz en inglés. */
function callar(){try{if('speechSynthesis' in window)speechSynthesis.cancel()}catch(e){} const b=$('txvoz'); if(b){b.setAttribute('aria-pressed','false'); b.textContent=tx('escuchar')}}
function textoVoz(F,en){const L=en?'en':'es',sv=(t,e)=>simbVoz(t,e),P=(t,l=L)=>[t,l];
  return F.flatMap(f=>[P(f.nombre+'.'),f.coste?P(tx('vozCoste')+': '+sv(f.coste,en).replace(/,\s*$/,'')+'.'):null,
    f.tipo?P(f.tipo.replace(/\s*—\s*/g,', ')+'.',f.lineas&&!f.tipoEs?'en':L):null,
    ...(f.lineas?f.lineas.map(l=>P(sv(l.t,!l.es),l.es?'es':'en')):f.texto.split('\n').map(t=>P(sv(t,en)))),
    f.fr?P(tx('vozFR',f.fr[0],f.fr[1])+'.'):f.leal!=null?P(tx('lealtad')+' '+f.leal+'.'):f.def!=null?P(tx('defensa')+' '+f.def+'.'):null,
    f.amb?P(tx('vozAmb')+': '+f.amb.replace(/\n/g,' '),f.ambEn?'en':L):null]).filter(x=>x&&x[0].trim())}
const vozDe=lg=>{const vs=speechSynthesis.getVoices(); return vs.find(v=>v.lang.toLowerCase().startsWith(lg+'-ar'))||vs.find(v=>v.lang.toLowerCase().startsWith(lg))};
$('txvoz').onclick=()=>{
  const b=$('txvoz'); if(b.getAttribute('aria-pressed')==='true'){callar();return}
  if(!TXEST)return; const partes=textoVoz(TXEST.F,TXEST.en).concat((TXEST.M||[]).map(([k,n,r])=>[tx('vozMec')+': '+(n||k)+(r?'. '+simbVoz(r,LANG!=='es'):''),LANG==='es'?'es':'en'])); if(!partes.length)return;
  speechSynthesis.cancel(); b.setAttribute('aria-pressed','true'); b.textContent=tx('detener');
  partes.forEach(([t,lg],i)=>{const u=new SpeechSynthesisUtterance(t),voz=vozDe(lg); u.lang=lg==='en'?'en-US':'es-AR'; if(voz)u.voice=voz; u.rate=.95;   // por partes: algunos navegadores cortan las lecturas largas
    if(i===partes.length-1){u.onend=u.onerror=()=>callar()} speechSynthesis.speak(u)});
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)callar()});
