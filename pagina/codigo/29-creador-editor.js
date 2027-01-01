/* Editor */
const CR={id:null,base:null,arte:null,im:null,arte2:null,im2:null,simb:null,simIm:null,run:0,pend:0,ses:0,ult:null,ult2:null};
const CRDB={db:null,
  open(){return this.db||(this.db=new Promise(ok=>{try{const r=indexedDB.open('mtg-cartas',1); r.onupgradeneeded=()=>r.result.createObjectStore('c'); r.onsuccess=()=>ok(r.result); r.onerror=()=>ok(null)}catch(e){ok(null)}}))},
  async todo(){const d=await this.open(); if(!d)return []; return new Promise(ok=>{try{const out=[],q=d.transaction('c').objectStore('c').openCursor(); q.onsuccess=()=>{const x=q.result; if(!x)return ok(out); if(x.key!==BORR)out.push(x.value); x.continue()}; q.onerror=()=>ok(out)}catch(e){ok([])}})},
  async cambiar(f){const d=await this.open(); if(!d)throw new Error('db'); return new Promise((ok,ko)=>{try{const t=d.transaction('c','readwrite'); f(t.objectStore('c')); t.oncomplete=()=>ok(); t.onerror=t.onabort=()=>ko(t.error||new Error('db'))}catch(e){ko(e)}})},
  poner(v){return this.cambiar(o=>o.put(v,v.id))},quitar(id){return this.cambiar(o=>o.delete(id))},
  async uno(id){const d=await this.open(); if(!d)return null; return new Promise(ok=>{try{const q=d.transaction('c').objectStore('c').get(id); q.onsuccess=()=>ok(q.result||null); q.onerror=()=>ok(null)}catch(e){ok(null)}})}
};
const BORR='_borrador';
const CRCAMPOS=['nombre','coste','tipo','texto','amb','fr','nombre2','coste2','tipo2','texto2','fr2','artista','numero','codigo'];
// Campos de la primera parte (lo que se borra al traer otra carta o empezar otra) y de la segunda
const CRPRIMERA=['nombre','coste','tipo','texto','amb','fr'],CRSEGUNDA=['nombre2','coste2','tipo2','texto2','fr2'];
let CRMARCO='actual',CRSIM='estrella',CRLEGT=false,CRDEST='coste';
function datosCr(){const d={}; for(const k of CRCAMPOS)d[k]=$('cr'+k).value;
  Object.assign(d,{color:$('crcolor').value,marca:$('crmarca').checked,sitio:$('crsitio').checked,origen:CR.base?CR.base.origen:'propia',plantilla:$('crplantilla').value||'auto',marco:CRMARCO,
    legendaria:$('crleg').checked,legTocada:CRLEGT,rareza:$('crrareza').value||'R',simbolo:CRSIM,record:$('crrecord').checked,
    arte:{zoom:+$('crzoom').value/100,x:+$('crax').value/100,y:+$('cray').value/100,completo:$('crcompleto').checked}}); return d}
function ponerDatosCr(d){CR.tile=null; for(const k of CRCAMPOS)$('cr'+k).value=d[k]||''; $('crcolor').value=d.color||'auto'; $('crmarca').checked=d.marca!==false; $('crsitio').checked=!!d.sitio;
  $('crplantilla').value=PLANTILLAS[d.plantilla]||d.plantilla==='auto'?d.plantilla:'auto'; if(!$('crplantilla').value)$('crplantilla').value='auto';
  CRMARCO=MARCOS[d.marco]?d.marco:'actual'; CRSIM=d.simbolo!=null?d.simbolo:''; if(CRSIM==='propio'&&!CR.simb)CRSIM='';
  CRLEGT=!!d.legTocada; $('crleg').checked=d.legendaria!=null&&CRLEGT?!!d.legendaria:esLegendaria(d.tipo); $('crlegauto').hidden=CRLEGT;
  $('crrareza').value=d.rareza||'R'; $('crrecord').checked=!!d.record; const a=d.arte||{};
  $('crzoom').value=Math.round((a.zoom||1)*100); $('crax').value=Math.round((a.x||0)*100); $('cray').value=Math.round((a.y||0)*100); $('crcompleto').checked=!!a.completo;
  marcarSelCr()}
// Lo que se dibuja: con los recordatorios de palabras clave si están pedidos, y la imagen de la segunda parte
function paraDibujoCr(d){d={...d,im2:CR.im2}; if(d.record){d.texto=conRecordatorios(d.texto); d.texto2=conRecordatorios(d.texto2)} return d}
const cara1Cr=d=>({...d,cara:1,otra:{nombre:d.nombre2,tipo:d.tipo2,fr:d.fr2,coste:d.coste2}});
function claveColorCr(d){if(d.color&&d.color!=='auto')return d.color; const c=coloresPrueba(d.coste); return c.length===1?c[0]:c.length>1?'M':'C'}
function segundaCaraCr(d){const sinCoste=!String(d.coste2||'').trim();
  return {...d,nombre:d.nombre2,coste:d.coste2,tipo:d.tipo2,texto:d.texto2,fr:d.fr2,amb:'',plantilla:'auto',cara:2,color:sinCoste?claveColorCr(d):'auto',indicador:sinCoste?coloresPrueba(d.coste):null,legendaria:esLegendaria(d.tipo2),
    otra:{nombre:d.nombre,tipo:d.tipo,fr:d.fr,coste:d.coste},arte:CR.im2?{zoom:1,x:0,y:0}:{...d.arte,completo:false}}}
// Lienzo vertical (744 × 1039) u horizontal (1039 × 744)
function dimensionarCr(cv,hz,w,h){w=w||744; h=h||1039; const [W,H]=hz?[h,w]:[w,h]; if(cv.width!==W||cv.height!==H){cv.width=W; cv.height=H} cv.classList.toggle('hz',!!hz)}
/* Empezar desde una plantilla: un ejemplo por plantilla (textos propios, en español), dibujado en el marco elegido */
const CRPLT=[{"k":"normal","d":{"nombre":"Kessa, guardiana del umbral","coste":"{1}{G/W}{G/W}","tipo":"Criatura legendaria — Druida humana","texto":"Vigilancia.\nBrote — Al comienzo de tu paso final, si controlas cuatro o más tierras, crea una ficha de criatura Planta verde 0/2.\n{2}{G/W}, {T}: Las criaturas que controlas obtienen +1/+1 hasta el final del turno.","fr":"2/3","rareza":"M","simbolo":"estrella","codigo":"ADC","numero":"012/120","artista":"Lucía Ferro","origen":"propia","arte":{"zoom":1.5,"x":0.55,"y":-0.4}}},{"k":"planeswalker","d":{"nombre":"Ilsa, tejedora de mareas","coste":"{2}{U}{U}","tipo":"Planeswalker legendario — Ilsa","texto":"+1: Roba una carta y luego descarta una carta.\n−2: Regresa la criatura objetivo a la mano de su propietario.\n−7: Obtienes un emblema con “Al comienzo de tu mantenimiento, roba dos cartas adicionales”.","fr":"4","rareza":"M","simbolo":"gota","codigo":"ADC","numero":"030/120","artista":"Lucía Ferro","origen":"propia","arte":{"zoom":1.2,"x":0.3,"y":-0.2}}},{"k":"saga","d":{"nombre":"La caída de Vel Amar","coste":"{2}{B}","tipo":"Encantamiento — Saga","texto":"(En cuanto esta Saga entre y después de tu paso de robar, agrega un contador de sabiduría. Sacrifícala después de III.)\nI, II — Cada oponente descarta una carta.\nIII — Regresa la carta de criatura objetivo de tu cementerio a tu mano. Cada oponente pierde 2 vidas y tú ganas 2 vidas.","rareza":"U","simbolo":"luna","codigo":"ADC","numero":"061/120","origen":"propia"}},{"k":"clase","d":{"nombre":"Guardiana del faro","coste":"{W}","tipo":"Encantamiento — Clase","texto":"(Gana un nivel como un conjuro para agregar su habilidad.)\nLas criaturas que controlas obtienen +0/+1.\n{1}{W}: Nivel 2\nCuando esta Clase alcance el nivel 2, crea una ficha de criatura Espíritu blanca 1/1 con la habilidad de volar.\n{3}{W}: Nivel 3\nLas criaturas que controlas tienen la habilidad de vínculo vital.","rareza":"R","simbolo":"torre","codigo":"ADC","numero":"008/120","origen":"propia"}},{"k":"caso","d":{"nombre":"Caso del faro apagado","coste":"{1}{U}","tipo":"Encantamiento — Caso","texto":"Cuando este Caso entre, adivina 2.\nResolver — Hay cinco o más cartas de instantáneo y/o de conjuro en tu cementerio. (Si el Caso no está resuelto, resuélvelo al comienzo de tu paso final.)\nResuelto — Siempre que lances un hechizo de instantáneo o de conjuro, roba una carta y luego descarta una carta.","rareza":"U","simbolo":"gota","codigo":"ADC","numero":"050/120","origen":"propia"}},{"k":"batalla","d":{"nombre":"Asedio de Puerto Ceniza","coste":"{2}{R}","tipo":"Batalla — Asedio","texto":"(En cuanto un Asedio entre, elige un oponente para que lo proteja. Tú y otros jugadores pueden atacarlo. Cuando sea derrotado, exílialo y luego lánzalo transformado.)\nCuando el Asedio de Puerto Ceniza entre, hace 2 puntos de daño a cada criatura.","fr":"5","plantilla":"doblecara","nombre2":"Dragona de Puerto Ceniza","coste2":"","tipo2":"Criatura — Dragón","texto2":"Vuela.\nAl comienzo de tu paso final, la Dragona de Puerto Ceniza hace 1 punto de daño a cada oponente.","fr2":"4/4","rareza":"U","simbolo":"llama","codigo":"ADC","numero":"079/120","artista":"Lucía Ferro","origen":"propia","arte":{"zoom":1,"x":0,"y":0.3}}},{"k":"aventura","d":{"nombre":"Gnomo cuentacuentos","coste":"{1}{G}","tipo":"Criatura — Gnomo bardo","texto":"Cuando el Gnomo cuentacuentos entre, roba una carta si lanzaste una aventura este turno.","fr":"2/2","plantilla":"aventura","nombre2":"Contar un cuento","coste2":"{G}","tipo2":"Conjuro — Aventura","texto2":"Mira las tres primeras cartas de tu biblioteca. Pon una en tu mano y el resto en el fondo en cualquier orden. (Luego, exilia esta carta. Puedes lanzar la criatura más adelante desde el exilio.)","rareza":"C","simbolo":"hoja","codigo":"ADC","numero":"140/120","origen":"propia"}},{"k":"doblecara","d":{"nombre":"Aprendiz de la luna","coste":"{1}{U}","tipo":"Criatura — Hechicero humano","texto":"Al comienzo de tu mantenimiento, mira la primera carta de tu biblioteca. Si es una carta de instantáneo o de conjuro, puedes mostrarla. Si lo haces, transforma al Aprendiz de la luna.","fr":"1/1","plantilla":"doblecara","nombre2":"Abominación de la marea","coste2":"","tipo2":"Criatura — Horror","texto2":"Vuela.\nSiempre que lances un hechizo de instantáneo o de conjuro, la Abominación de la marea obtiene +1/+1 hasta el final del turno.","fr2":"3/2","rareza":"C","simbolo":"gota","codigo":"ADC","numero":"045/120","artista":"Lucía Ferro","origen":"propia","arte":{"zoom":1.3,"x":0.4,"y":-0.3}}},{"k":"token","d":{"nombre":"Espíritu","coste":"","tipo":"Ficha de criatura — Espíritu","texto":"Vuela.","fr":"1/1","color":"W","rareza":"C","simbolo":"","origen":"propia"}},{"k":"fusionar","d":{"nombre":"Brasa","coste":"{1}{R}","tipo":"Instantáneo","texto":"La Brasa hace 2 puntos de daño divididos como elijas entre uno o dos objetivos.\nFusionar. (Puedes lanzar una o las dos mitades de esta carta desde tu mano.)","plantilla":"dividida","nombre2":"Escarcha","coste2":"{1}{U}","tipo2":"Instantáneo","texto2":"Gira el permanente objetivo. Roba una carta.","rareza":"U","simbolo":"rayo","codigo":"ADC","numero":"201/120","origen":"propia"}},{"k":"secuela","d":{"nombre":"Derrumbe","coste":"{2}{R}","tipo":"Conjuro","texto":"El Derrumbe hace 3 puntos de daño a cada criatura sin la habilidad de volar.","plantilla":"dividida","nombre2":"Reconstrucción","coste2":"{3}{W}","tipo2":"Conjuro","texto2":"Secuela. (Lanza este hechizo solo desde tu cementerio. Luego exílialo.)\nRegresa hasta dos cartas de artefacto objetivo de tu cementerio a tu mano.","rareza":"R","simbolo":"montana","codigo":"ADC","numero":"215/120","origen":"propia"}},{"k":"vehiculo","d":{"nombre":"Carro de la cosecha","coste":"{3}","tipo":"Artefacto — Vehículo","texto":"Arrolla.\nCuando el Carro de la cosecha ataque, crea una ficha de Comida.\nTripular 2.","fr":"4/4","record":true,"rareza":"U","simbolo":"rombo","codigo":"ADC","numero":"108/120","origen":"propia"}},{"k":"emblema","d":{"nombre":"Emblema de Ilsa","coste":"","tipo":"Emblema — Ilsa","texto":"Al comienzo de tu mantenimiento, roba dos cartas adicionales.","color":"U","rareza":"","simbolo":"","origen":"propia"}},{"k":"prototipo","d":{"nombre":"Autómata de la fragua","coste":"{6}","tipo":"Criatura artefacto — Gólem","texto":"Prototipo {1}{R} — 3/2 (Puedes lanzar este hechizo con un coste de maná, color y tamaño distintos. Sus habilidades y tipos no cambian.)\nArrolla.\nCuando el Autómata de la fragua entre, hace 2 puntos de daño a cualquier objetivo.","fr":"6/6","rareza":"R","simbolo":"montana","codigo":"ADC","numero":"230/120","origen":"propia"}},{"k":"nivel","d":{"nombre":"Aprendiza del bastión","coste":"{1}{W}","tipo":"Criatura — Soldado humano","texto":"Subir de nivel {1}{W}. ({1}{W}: Pon un contador de nivel sobre esto. Sube de nivel sólo como un conjuro.)\nNIVEL 2-4\n2/3\nVigilancia.\nNIVEL 5+\n4/5\nVigilancia, vínculo vital.","fr":"1/1","rareza":"R","simbolo":"escudo","codigo":"ADC","numero":"021/120","origen":"propia"}}];
const nomPltCr=k=>k==='auto'?tx('crPltAuto'):k==='fusionar'?tx('crPlDiv'):k==='secuela'?tx('crPlSec'):tx('crPlantillas')[k];
const CRPLTK=['auto'].concat(CRPLT.map(x=>x.k));
// La plantilla elegida, en la grilla: la dividida con «Secuela» al comienzo de la segunda mitad es la secuela
const esBatallaCr=()=>/\bbatalla\b|\bbattle\b/i.test($('crtipo').value);
// Una batalla con su cara de atrás se guarda como «doble cara», pero se marca como «Batalla» (salvo que hayas elegido «Doble cara»)
function pltActualCr(){const p=$('crplantilla').value||'auto'; if(p==='doblecara'&&CR.tile!=='doblecara'&&esBatallaCr())return 'batalla'; return p==='dividida'?(secuelaPrueba({texto2:$('crtexto2').value})?'secuela':'fusionar'):p}
function armarPlantillasCr(){$('crpltgrid').innerHTML=CRPLTK.map(k=>'<button type="button" role="radio" class="crplt" data-k="'+k+'" aria-checked="false"><span class="crpltc"><canvas width="186" height="260"></canvas></span><span>'+esc(nomPltCr(k))+'</span></button>').join(''); CRPLTM=null; pintarPlantillasCr(); marcarPltCr()}
function marcarPltCr(){const a=pltActualCr(); $('crpltgrid').querySelectorAll('.crplt').forEach(b=>b.setAttribute('aria-checked',String(b.dataset.k===a)))}
// Las miniaturas se dibujan de a una, en los ratos libres: la vista previa aparece primero y la página no se traba.
// Si cambia el marco a mitad de camino, la tanda vieja se abandona (CRPLTG) y empieza la nueva.
const turnoCr=()=>new Promise(r=>'requestIdleCallback' in window?requestIdleCallback(()=>r(),{timeout:150}):setTimeout(r,16));
let CRPLTG=0;
async function pintarPlantillasCr(){await fuentesPrueba(); const m=CRMARCO,gen=++CRPLTG; CRPLTM=m;
  for(const b of [...$('crpltgrid').querySelectorAll('.crplt')]){await turnoCr(); if(gen!==CRPLTG)return;
    const k=b.dataset.k,cv=b.querySelector('canvas'),e=CRPLT.find(x=>x.k===k);
    const d=e?{...e.d,marco:m,marca:true,arte:e.d.arte||{}}:{nombre:tx('crPltAuto'),coste:'',tipo:'',texto:'',marco:m,marca:true,simbolo:'',origen:'propia'},d1=d.plantilla==='doblecara'?cara1Cr(d):d;
    dimensionarCr(cv,horizontalPrueba(d1),186,260); dibujarPrueba(cv,d1,null,null,tx)}}
let CRPLTM=null;
const SECUELA_ES='Secuela. (Lanza este hechizo solo desde tu cementerio. Luego exílialo.)';
$('crpltgrid').onclick=e=>{const b=e.target.closest('.crplt'); if(!b)return; const k=b.dataset.k; CR.tile=k;
  if(!(k==='batalla'&&$('crplantilla').value==='doblecara'&&esBatallaCr()))$('crplantilla').value=k==='fusionar'||k==='secuela'?'dividida':k;
  if(k==='secuela'&&!secuelaPrueba({texto2:$('crtexto2').value}))$('crtexto2').value=SECUELA_ES+($('crtexto2').value.trim()?'\n'+$('crtexto2').value:'');
  if(k==='fusionar'&&secuelaPrueba({texto2:$('crtexto2').value}))$('crtexto2').value=$('crtexto2').value.split('\n').filter(l=>!/^\s*(?:secuela|aftermath)\b/i.test(l)).join('\n');
  marcarPltCr(); programarCr(); marcarCr('c:plantilla')};
$('crcargarej').onclick=async()=>{let k=pltActualCr(); const fija=k!=='auto'; if(k==='auto')k=CR.ult&&CRPLT.some(x=>x.k===CR.ult.plantilla)?CR.ult.plantilla:'normal'; if(k==='dividida')k='fusionar';
  const x=CRPLT.find(y=>y.k===k)||CRPLT[0],d=datosCr();
  HCR.quieto++; CR.id=null; CR.base=null; CR.ses++; $('crbase').value=''; $('crbaseest').textContent='';
  ponerDatosCr({marco:CRMARCO,marca:d.marca,sitio:d.sitio,color:'auto',...x.d,plantilla:x.d.plantilla||(fija&&PLANTILLAS[x.k]?x.k:'auto'),arte:{...d.arte,...(x.d.arte||{})}}); CR.tile=x.k; caraCr(); await imagen2Cr(null); HCR.quieto--; marcarCr('plantilla'); pintarListaCr(); programarCr();
  estCr(tx('crPlCargada',nomPltCr(x.k)))};
$('crtraerver').onclick=()=>{const b=$('crtraerbox'),abre=b.hidden; b.hidden=!abre; $('crtraerver').setAttribute('aria-expanded',String(abre)); if(abre)$('crbase').focus()};
// Ayudas a pedido: cada «?» muestra u oculta su párrafo
document.addEventListener('click',e=>{const q=e.target.closest('.crq'); if(!q)return; const p=$(q.getAttribute('aria-controls')); if(!p)return; p.hidden=!p.hidden; q.setAttribute('aria-expanded',String(!p.hidden))});
// Resúmenes de las secciones cerradas
function resumenesCr(d,R){const nm=k=>tx('crMarcos')[k],pl=pltActualCr();
  $('crres-forma').textContent=(pl==='auto'?tx('crPltAuto')+' · '+(tx('crPlantillas')[R.plantilla]||''):nomPltCr(pl))+' · '+nm(CRMARCO);
  $('crres-texto').textContent=d.nombre.trim()||'';
  $('crres-seg').textContent=d.nombre2.trim()||'';
  $('crres-ed').textContent=[tx('crRarezas')[d.rareza],d.codigo.trim().toUpperCase(),d.numero.trim(),d.artista.trim()?tx('crIlusCorto')+d.artista.trim():''].filter(Boolean).join(' · ');
  $('crres-img').textContent=(CR.im?tx('crImgCorto',R.arte.ppp):tx('crSinImgCorto'))+($('crimg2fila').hidden?'':' · '+tx(CR.im2?'crRes2Con':'crRes2Sin'))}
// Vista en el celular: una miniatura fija que abre la carta en grande
function miniaturaCr(){const cv=$('crcanvas'),m=$('crminicv'),hz=cv.width>cv.height; if(m.width!==(hz?210:150)){m.width=hz?210:150; m.height=hz?150:210} const g=m.getContext('2d'); g.clearRect(0,0,m.width,m.height); g.drawImage(cv,0,0,m.width,m.height); m.classList.toggle('hz',hz)}
function verCartaCr(abre){$('p3').querySelector('.crear').classList.toggle('crver',abre); document.documentElement.classList.toggle('crfija',abre); if(abre)$('crcerrar').focus(); else $('crmini').focus()}
$('crmini').onclick=()=>verCartaCr(true); $('crcerrar').onclick=()=>verCartaCr(false);
addEventListener('keydown',e=>{if(e.key==='Escape'&&$('p3').querySelector('.crear').classList.contains('crver'))verCartaCr(false)});
// Tocar la carta lleva al campo de esa parte
const CRZONA={nombre:'crnombre',coste:'crcoste',tipo:'crtipo',texto:'crtexto',fr:'crfr',arte:'crimgb',pie:'crartista',nombre2:'crnombre2',coste2:'crcoste2',tipo2:'crtipo2',texto2:'crtexto2',fr2:'crfr2',arte2:'crimg2b'};
let CRMOVIO=false;
function irAZonaCr(cv,e,dos){const R=dos?CR.ult2:CR.ult; if(!R||!R.zonas)return; const r=cv.getBoundingClientRect(),k=cv.width/r.width,x=(e.clientX-r.left)*k,y=(e.clientY-r.top)*k;
  const z=['fr','pie','nombre','coste','tipo','texto','arte','nombre2','coste2','tipo2','texto2','arte2'].map(n=>R.zonas.find(q=>q.k===n)).filter(Boolean).find(q=>x>=q.r[0]&&x<=q.r[0]+q.r[2]&&y>=q.r[1]&&y<=q.r[1]+q.r[3]); if(!z)return;
  let n=z.k; if(dos)n={nombre:'nombre2',coste:'coste2',tipo:'tipo2',texto:'texto2',fr:'fr2',arte:'arte2'}[n]||n;
  const el=$(CRZONA[n]); if(!el||el.closest('[hidden]'))return; if($('p3').querySelector('.crear').classList.contains('crver'))verCartaCr(false);
  for(let d=el.closest('details');d;d=d.parentElement.closest('details'))d.open=true;
  el.scrollIntoView({block:'center',behavior:'smooth'}); el.focus({preventScroll:true})}
$('crcanvas').addEventListener('click',e=>{if(CRMOVIO){CRMOVIO=false; return} irAZonaCr($('crcanvas'),e,false)});
$('crcanvas2').addEventListener('click',e=>irAZonaCr($('crcanvas2'),e,true));
function armarCr(){if(matchMedia('(min-width:821px)').matches)$('crsimbd').open=true; armarPlantillasCr(); pintarColoresCr(); pintarSelectsCr(); armarMarcosCr(); armarSimbolosCr(); botoneraCr(); pintarGlosarioCr(); $('crgloscount').textContent='('+GLOSARIO.length+')'; $('crdestino').textContent=tx('crDestino')[CRDEST]; $('crplantilla').value='auto'; $('crrareza').value='R'}
function idiomaCr(){armarPlantillasCr(); pintarColoresCr(); pintarSelectsCr(); armarMarcosCr(); armarSimbolosCr(); if(CRBOT)armarBotoneraCr(); pintarGlosarioCr(); $('crdestino').textContent=tx('crDestino')[CRDEST]; $('crclavesmsg').textContent=''; pintarListaCr(); programarCr()}
function pintarSelectsCr(){const p=$('crplantilla').value||'auto',r=$('crrareza').value||'R';
  $('crplantilla').innerHTML=['auto'].concat(Object.keys(PLANTILLAS)).map(k=>'<option value="'+k+'">'+esc(tx('crPlantillas')[k]||k)+'</option>').join(''); $('crplantilla').value=p;
  $('crrareza').innerHTML=['C','U','R','M','S'].map(k=>'<option value="'+k+'">'+esc(tx('crRarezas')[k])+'</option>').join(''); $('crrareza').value=r}
function marcarSelCr(){$('crmargrid').querySelectorAll('.crmarb').forEach(b=>b.setAttribute('aria-checked',String(b.dataset.m===CRMARCO))); $('crsimgrid').querySelectorAll('.crsimb').forEach(b=>b.setAttribute('aria-checked',String(b.dataset.s===CRSIM))); pintarSimbolosCr()}
// Marco: cada botón muestra la carta actual en ese marco
function armarMarcosCr(){$('crmargrid').innerHTML=Object.keys(MARCOS).map(k=>'<button type="button" role="radio" class="crmarb" data-m="'+k+'" aria-checked="'+(k===CRMARCO)+'"><canvas width="62" height="87"></canvas><span>'+esc(tx('crMarcos')[k])+'</span></button>').join('');
  fuentesPrueba().then(async()=>{const e=CRPLT[0]; for(const b of [...$('crmargrid').querySelectorAll('.crmarb')]){await turnoCr(); if(!b.isConnected)return; dibujarPrueba(b.querySelector('canvas'),{...e.d,marco:b.dataset.m,marca:false,arte:{}},null,null,tx)}})}
$('crmargrid').onclick=e=>{const b=e.target.closest('.crmarb'); if(!b)return; CRMARCO=b.dataset.m; marcarSelCr(); programarCr(); marcarCr('marco')};
// Símbolo de edición: diez propios o uno subido
function armarSimbolosCr(){const op=['',...Object.keys(SIMEDICION),'propio'];
  $('crsimgrid').innerHTML=op.map(k=>'<button type="button" role="radio" class="crsimb" data-s="'+k+'" aria-checked="'+(k===CRSIM)+'" title="'+esc(tx('crSimNom')[k])+'"><canvas width="56" height="56"></canvas><span>'+esc(tx('crSimNom')[k])+'</span></button>').join(''); pintarSimbolosCr()}
function pintarSimbolosCr(){$('crsimgrid').querySelectorAll('.crsimb').forEach(b=>{const c=b.querySelector('canvas'),g=c.getContext('2d'),s=b.dataset.s; g.clearRect(0,0,56,56);
  if(s==='')return; if(s==='propio'){if(CR.simIm)simEdicion(g,28,28,44,'propio','C',CR.simIm); else{g.strokeStyle='#a9bdb2'; g.lineWidth=3; g.beginPath(); g.moveTo(28,14); g.lineTo(28,42); g.moveTo(14,28); g.lineTo(42,28); g.stroke()} return}
  simEdicion(g,28,28,44,s,$('crrareza').value||'R')})}
$('crsimgrid').onclick=e=>{const b=e.target.closest('.crsimb'); if(!b)return; const s=b.dataset.s; if(s==='propio'&&!CR.simIm){$('crsimf').click(); return} CRSIM=s; marcarSelCr(); programarCr(); marcarCr('simbolo')};
// Botonera de símbolos de maná
function miniSimCr(cod,px){const c=document.createElement('canvas'); c.width=c.height=px*2; simbPrueba(c.getContext('2d'),px,px,px*.92,cod); return c}
// El teclado de símbolos (unos 70 botones dibujados) se arma recién cuando el panel está abierto
let CRBOT=false;
function botoneraCr(){if(CRBOT||!$('crsimbd').open)return; turnoCr().then(()=>{if(!CRBOT){CRBOT=true; armarBotoneraCr()}})}
$('crsimbd').addEventListener('toggle',()=>{if($('crsimbd').open&&!CRBOT){CRBOT=true; armarBotoneraCr()}});
function armarBotoneraCr(){const B=$('crbotgrupos'); B.innerHTML='';
  for(const k of Object.keys(SIMBOLOS)){const d=document.createElement('div'); d.className='crbotg'; d.innerHTML='<span class="crbotl">'+esc(tx('crGrupos')[k])+'</span>'; const w=document.createElement('div'); w.className='crbots';
    for(const cod of SIMBOLOS[k]){const n=tx('crNomOtros')[cod],b=document.createElement('button'); b.type='button'; b.className='crsb'; b.title='{'+cod+'}'+(n?' · '+n:''); b.setAttribute('aria-label',tx('crInsertar','{'+cod+'}'+(n?', '+n:''))); b.appendChild(miniSimCr(cod,15)); b.onmousedown=e=>e.preventDefault(); b.onclick=()=>insertarCr('{'+cod+'}'); w.appendChild(b)}
    d.appendChild(w); B.appendChild(d)}}
function pintarGlosarioCr(){const sinT=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),q=sinT($('crglosbus').value.trim()),L=GLOSARIO.map((g,i)=>[g,i]).filter(([g])=>!q||sinT(g[0]+' '+g[1]+' '+g[3]).includes(q));
  $('crgloslista').innerHTML=L.map(([g,i])=>'<li><button type="button" data-g="'+i+'"><b>'+esc(g[0])+'</b><span>'+esc(g[1])+'</span></button>'+(g[3]?'<small>'+esc(g[3].replace(/\{N\}/g,'N'))+'</small>':'')+'</li>').join('')||'<li class="vacio">'+esc(tx('crGlosVacio'))+'</li>'}
function pintarColoresCr(){const v=$('crcolor').value||'auto'; $('crcolor').innerHTML=['auto','W','U','B','R','G','M','C'].map(k=>'<option value="'+k+'">'+esc(tx('crColores')[k])+'</option>').join(''); $('crcolor').value=v}
const avisosCr=R=>R.avisos.map(k=>k==='resolucion'?tx('crResol',R.arte.ppp):tx('crNoEntra')[k]);
async function dibujarCr(){const id=++CR.run; await fuentesPrueba(); if(id!==CR.run)return;
  const d0=paraDibujoCr(datosCr()),dfc=d0.plantilla==='doblecara',dv=d0.plantilla==='dividida',av=d0.plantilla==='aventura',d=dfc?cara1Cr(d0):d0;
  dimensionarCr($('crcanvas'),horizontalPrueba(d)); const R=dibujarPrueba($('crcanvas'),d,CR.im,CR.simIm,tx); CR.ult=R; let L=avisosCr(R);
  $('crcara2').hidden=!dfc; CR.ult2=null;
  if(dfc){const d2=segundaCaraCr(d0); dimensionarCr($('crcanvas2'),horizontalPrueba(d2)); const R2=dibujarPrueba($('crcanvas2'),d2,CR.im2,CR.simIm,tx); CR.ult2=R2; L=L.concat(avisosCr(R2).map(t=>tx('crSegCara')+': '+t))}
  $('craviso').textContent=L.join(' ');
  const pl=dfc?'doblecara':R.plantilla,ay=tx('crAyudas')[pl]; $('crayudapl').textContent=ay||''; $('crayudapl').hidden=!ay;
  $('crseg').hidden=!(dfc||dv||av); $('crseglegend').textContent=tx(dfc?'crSegCara':dv?'crSegMitad':'crSegAv'); $('crfr2lbl').hidden=!dfc;
  $('crimg2fila').hidden=$('crimg1t').hidden=!(dfc||dv); $('crimg1tt').textContent=tx(dfc?'crPrimCara':'crPrimMitad'); $('crimg2t').textContent=tx(dfc?'crSegCara':'crSegMitad'); $('crimg2b').textContent=tx('crImgElegir'); $('crsegayuda').textContent=tx('crSegAyuda')[dfc?'dfc':dv?'dv':'av'];
  $('crpngl').textContent=tx(dfc?'crPngDos':'crPng'); $('crpngc').textContent=tx(dfc?'crPngDosC':'crPngC');
  $('crppp').textContent=CR.im?tx('crPpp',R.arte.ppp):tx('crSinImg'); $('crozoom').textContent=$('crzoom').value+' %';
  if(CRPLTM!==CRMARCO)pintarPlantillasCr(); marcarPltCr(); resumenesCr(d0,R); miniaturaCr()}
function programarCr(){if(CR.pend)return; CR.pend=requestAnimationFrame(()=>{CR.pend=0; dibujarCr()})}
function estCr(t){$('crest').textContent=t||''}
// El texto en español de una carta: el impreso (el suyo o el de otra impresión en español), la traducción no oficial o el oficial en inglés
async function carasParaPrueba(c){
  let vista=c; if(LANG==='es'){try{const v=await versionEs(c); if(v)vista=v.c}catch(e){}}
  const v=(await conTextoDe(vista))||(await conTextoDe(c)); if(!v)return null;
  if(LANG==='es'){
    let src=v; if(!textoEs(v)){try{const p=await impresoDeOtra(vista,v); if(p)src=p}catch(e){}}
    if(src.lang==='es'&&tieneImpreso(src))return {F:carasTexto(src,'impreso'),origen:'impreso'};
    let T=null; try{T=entradaTrad(await cargarTrad(),v.name,oidDe(v))}catch(e){}
    if(hayTrad(T))return {F:carasTraducidas(v,T),origen:'traduccion'};
  }
  return {F:carasTexto(v,'oficial'),origen:'oficial'};
}
function caraACr(f){
  const texto=f.lineas?f.lineas.map(l=>l.es?l.t:'EN: '+l.t).join('\n'):(f.texto||'');
  const fr=f.fr?f.fr.join('/'):f.leal!=null?String(f.leal):f.def!=null?String(f.def):'';
  return {nombre:f.nombre||'',coste:f.coste||'',tipo:f.tipo||'',texto,amb:'',fr};
}
async function traerCr(c){
  $('crbaseest').textContent=tx('crTrayendo'); $('crtraer').disabled=true;
  try{
    if(typeof c==='string'){const n=c.trim(); if(!n)return; try{c=await find(n)}catch(e){c=null} if(!c){$('crbaseest').textContent=tx('crNoEncontrada'); return}}
    const R=await carasParaPrueba(c); if(!R){$('crbaseest').textContent=tx('crSinTexto'); return}
    CR.base={n:fname(c),F:R.F,origen:R.origen,cara:0}; CR.id=null; CR.ses++;
    const d=datosCr(); for(const k of CRSEGUNDA)d[k]=''; ponerDatosCr({...d,...caraACr(R.F[0]),color:'auto',plantilla:'auto',legTocada:false,legendaria:null});
    $('crcaraw').hidden=R.F.length<2; $('crcara').innerHTML=R.F.map((f,i)=>'<option value="'+i+'">'+esc(f.nombre||'')+'</option>').join('');
    $('crbaseest').textContent=tx('crTraida',fname(c),tx('crOrigen')[R.origen]); $('crmazo').hidden=false; estCr(''); pintarListaCr(); programarCr(); marcarCr('traer');
  }finally{$('crtraer').disabled=false}
}
async function imagenCr(blob){
  if(CR.im&&CR.im.close)CR.im.close(); CR.im=null; CR.arte=blob||null; $('crimgq').hidden=!blob;
  if(blob){try{CR.im=await createImageBitmap(blob)}catch(e){CR.im=null; CR.arte=null; $('crimgq').hidden=true; estCr(tx('crImgError'))}}
  programarCr(); marcarCr('imagen');
}
async function imagen2Cr(blob){
  if(CR.im2&&CR.im2.close)CR.im2.close(); CR.im2=null; CR.arte2=blob||null; $('crimg2q').hidden=!blob;
  if(blob){try{CR.im2=await createImageBitmap(blob)}catch(e){CR.im2=null; CR.arte2=null; $('crimg2q').hidden=true; estCr(tx('crImgError'))}}
  programarCr(); marcarCr('imagen2')}
async function simbCr(blob){
  CR.simIm=null; CR.simb=blob||null; if(blob){try{CR.simIm=await createImageBitmap(blob)}catch(e){CR.simIm=null; CR.simb=null}} if(!CR.simb&&CRSIM==='propio')CRSIM='';
  pintarSimbolosCr(); programarCr(); marcarCr('simbolo')}
// La imagen elegida se achica a 1400 px de lado como mucho (alcanza para 300 ppp en la ventana de arte)
async function achicarImg(f){
  const bm=await createImageBitmap(f),k=Math.min(1,1400/Math.max(bm.width,bm.height)); if(k===1&&f.size<1.5e6){bm.close&&bm.close(); return f}
  const cv=document.createElement('canvas'); cv.width=Math.round(bm.width*k); cv.height=Math.round(bm.height*k); cv.getContext('2d').drawImage(bm,0,0,cv.width,cv.height); bm.close&&bm.close();
  return new Promise(r=>cv.toBlob(r,'image/jpeg',.9));
}
const lienzoBlob=(tipo,q,id)=>new Promise(r=>$(id||'crcanvas').toBlob(r,tipo,q));
const nombreArchivoCr=d=>(String(d.nombre||'carta').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z0-9]+/g,'_').replace(/^_+|_+$/g,'').slice(0,50)||'carta')+'_'+tx('crArchivo');
async function guardarCr(){
  await dibujarCr(); const d=datosCr(),img=await lienzoBlob('image/jpeg',.92); if(!img){estCr(tx('crErrGuardar')); return}
  const dfc=d.plantilla==='doblecara',img2=dfc?await lienzoBlob('image/jpeg',.92,'crcanvas2'):null;
  const v={id:CR.id||'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),datos:d,base:CR.base?{n:CR.base.n,origen:CR.base.origen,cara:CR.base.cara,F:CR.base.F}:null,arte:CR.arte,arte2:CR.arte2,simb:CR.simb,img,img2,hz:$('crcanvas').width>$('crcanvas').height,hz2:!!img2&&$('crcanvas2').width>$('crcanvas2').height,fecha:Date.now(),copias:1};
  const ya=CRL.find(x=>x.id===v.id); if(ya)v.copias=ya.copias;
  try{await CRDB.poner(v)}catch(e){estCr(tx('crErrGuardar')); return}
  CR.id=v.id; for(const f of HCR.pila)if(f.ses===CR.ses)f.id=v.id; estCr(tx('crGuardada',d.nombre||tx('crSinNombre'))); await cargarListaCr(); borradorCr();
}
async function pngCr(){await dibujarCr(); const d=datosCr(),b=await lienzoBlob('image/png'); if(b)dl(nombreArchivoCr(d)+'.png',b,'image/png');
  if(d.plantilla==='doblecara'){const b2=await lienzoBlob('image/png',undefined,'crcanvas2'); if(b2)setTimeout(()=>dl(nombreArchivoCr({nombre:d.nombre2||d.nombre})+'_2.png',b2,'image/png'),400)}}
// Usar en mis mazos: queda como la imagen propia («Mía») de esa carta, en todos los mazos
async function mazoCr(){
  if(!CR.base)return; await dibujarCr(); const b=await lienzoBlob('image/jpeg',.92); if(!b)return;
  const k=nkey(CR.base.n),prev=MIAS.get(k),dobles=CR.base.F.length>1,i=dobles?CR.base.cara:0,caras=[0,1].map(j=>prev&&prev.caras[j]||null); caras[i]=b;
  const v={caras:dobles?caras:[caras[0]],usar:true,origen:'prueba',fecha:Date.now()};
  if(!v.caras[0]){estCr(tx('crMazoFrente')); return}
  try{await MDB.poner(k,v)}catch(e){estCr(tx('crErrGuardar')); return}
  altaMia(k,v); refrescarMia(k); estCr(tx('crEnMazos',CR.base.n));
}
async function nuevaCr(){HCR.quieto++; CR.id=null; CR.base=null; CR.ses++; const d=datosCr(); for(const k of CRPRIMERA.concat(CRSEGUNDA,['numero']))d[k]=''; ponerDatosCr({...d,color:'auto',plantilla:'auto',legTocada:false,legendaria:null,record:false,arte:{}}); await imagen2Cr(null); $('crbase').value=''; $('crbaseest').textContent=''; $('crcaraw').hidden=true; $('crmazo').hidden=true; estCr(''); await imagenCr(null); HCR.quieto--; marcarCr('nueva'); pintarListaCr()}
/* Mis cartas */
let CRL=[],CRURL=[];
async function cargarListaCr(){CRL=(await CRDB.todo()).sort((a,b)=>b.fecha-a.fecha); pintarListaCr()}
function pintarListaCr(){
  CRURL.forEach(u=>URL.revokeObjectURL(u)); CRURL=[];
  $('crvacio').hidden=!!CRL.length; $('crpdfw').hidden=!CRL.length;
  $('crlista').innerHTML=CRL.map(v=>{const u=URL.createObjectURL(v.img); CRURL.push(u); const n=v.datos.nombre||tx('crSinNombre');
    return '<li'+(v.id===CR.id?' aria-current="true"':'')+'><img src="'+u+'" alt="'+esc(n)+'" loading="lazy"><b title="'+esc(n)+'">'+esc(n)+'</b>'
      +'<label class="crfil">'+esc(tx('crCopias'))+' <input type="number" min="0" max="9" value="'+(v.copias??1)+'" data-id="'+esc(v.id)+'" class="crcop"></label>'
      +'<div class="crbot"><button class="alt mini crabrir" data-id="'+esc(v.id)+'">'+esc(tx('abrir'))+'</button><button class="alt mini crdup" data-id="'+esc(v.id)+'" aria-label="'+esc(tx('crDuplicar',n))+'" title="'+esc(tx('crDuplicar',n))+'">'+esc(tx('crDuplicarB'))+'</button><button class="mini crquitar" data-id="'+esc(v.id)+'" aria-label="'+esc(tx('crQuitar',n))+'" title="'+esc(tx('crQuitar',n))+'">×</button></div></li>'}).join('');
  const tot=CRL.reduce((a,v)=>a+(v.copias??1)*(v.img2?2:1),0); $('crpdfn').textContent=tx('crPdfN',tot,Math.ceil(tot/9)); $('crpdf').disabled=!tot;
}
$('crlista').onclick=async e=>{const b=e.target.closest('button'); if(!b)return; const v=CRL.find(x=>x.id===b.dataset.id); if(!v)return;
  if(b.classList.contains('crquitar')){try{await CRDB.quitar(v.id)}catch(err){return} if(CR.id===v.id)CR.id=null; await cargarListaCr(); return}
  if(b.classList.contains('crdup')){const n=v.datos.nombre||tx('crSinNombre'),c={...v,id:'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),fecha:Date.now(),datos:{...v.datos}};
    try{await CRDB.poner(c)}catch(err){estCr(tx('crErrGuardar')); return} await cargarListaCr(); await abrirEnCr(c); estCr(tx('crDuplicada',n)); return}
  await abrirEnCr(v)};
// Pone en el editor una carta de Mis cartas (al abrirla o duplicarla); cuenta como un paso que se puede deshacer
async function abrirEnCr(v){
  HCR.quieto++; CR.ses++; CR.id=v.id; CR.base=v.base&&Array.isArray(v.base.F)?{...v.base}:null;
  await simbCr(v.simb||null); await imagen2Cr(v.arte2||null); ponerDatosCr(v.datos); $('crbase').value=CR.base?CR.base.n:''; $('crbaseest').textContent=''; estCr(''); caraCr();
  await imagenCr(v.arte||null); HCR.quieto--; marcarCr('abrir'); pintarListaCr(); $('crnombre').focus(); $('crnombre').scrollIntoView({block:'nearest'})}
function caraCr(){$('crmazo').hidden=!CR.base; $('crcaraw').hidden=!CR.base||CR.base.F.length<2; if(CR.base){$('crcara').innerHTML=CR.base.F.map((f,i)=>'<option value="'+i+'">'+esc(f.nombre||'')+'</option>').join(''); $('crcara').value=String(CR.base.cara||0)}}
/* Deshacer y rehacer: una foto del editor por paso (lo tipeado seguido en un mismo campo cuenta como un paso). Hasta 60 pasos */
const HCR={pila:[],i:-1,ult:null,quieto:0};
const fotoCr=()=>({d:datosCr(),base:CR.base?{...CR.base}:null,arte:CR.arte,arte2:CR.arte2,simb:CR.simb,id:CR.id,ses:CR.ses,bv:$('crbase').value});
const mismaCr=(a,b)=>a&&b&&JSON.stringify(a.d)===JSON.stringify(b.d)&&a.arte===b.arte&&a.arte2===b.arte2&&a.simb===b.simb&&a.id===b.id&&(a.base&&a.base.n)===(b.base&&b.base.n)&&(a.base&&a.base.cara)===(b.base&&b.base.cara);
function marcarCr(tipo){
  if(HCR.quieto)return; const f=fotoCr(),H=HCR,ahora=Date.now();
  if(mismaCr(f,H.pila[H.i])){H.pila[H.i]=f; return}
  if(H.ult&&tipo&&tipo===H.ult.tipo&&tipo.startsWith('t:')&&ahora-H.ult.t<1200&&H.i===H.pila.length-1&&H.i>0)H.pila[H.i]=f;
  else{H.pila.length=H.i+1; H.pila.push(f); if(H.pila.length>60)H.pila.shift(); H.i=H.pila.length-1}
  H.ult={tipo,t:ahora}; botonesHCr(); borradorCr()}
function botonesHCr(){$('crdesh').disabled=HCR.i<=0; $('crreh').disabled=HCR.i>=HCR.pila.length-1}
async function aplicarFotoCr(f){
  HCR.quieto++; CR.id=f.id; CR.ses=f.ses; CR.base=f.base?{...f.base}:null; if(f.simb!==CR.simb)await simbCr(f.simb||null); if(f.arte2!==CR.arte2)await imagen2Cr(f.arte2||null); ponerDatosCr(f.d); $('crbase').value=f.bv||''; $('crbaseest').textContent=''; caraCr();
  if(f.arte!==CR.arte)await imagenCr(f.arte||null); else programarCr(); HCR.quieto--; HCR.ult=null; botonesHCr(); pintarListaCr(); borradorCr()}
function deshacerCr(){if(HCR.i<=0)return; HCR.i--; estCr(''); aplicarFotoCr(HCR.pila[HCR.i])}
function rehacerCr(){if(HCR.i>=HCR.pila.length-1)return; HCR.i++; estCr(''); aplicarFotoCr(HCR.pila[HCR.i])}
/* Borrador: lo que está en el editor se guarda solo (en este navegador) un momento después de cada cambio, y vuelve al abrir la pestaña */
let BORRT=0;
function borradorCr(){clearTimeout(BORRT); BORRT=setTimeout(guardarBorradorCr,1000)}
async function guardarBorradorCr(){clearTimeout(BORRT); BORRT=0; const d=datosCr(),vacio=!CRPRIMERA.concat(CRSEGUNDA).some(k=>String(d[k]||'').trim())&&!CR.arte&&!CR.arte2&&!CR.base;
  try{if(vacio)await CRDB.quitar(BORR); else await CRDB.poner({id:BORR,datos:d,base:CR.base?{n:CR.base.n,origen:CR.base.origen,cara:CR.base.cara,F:CR.base.F}:null,arte:CR.arte,arte2:CR.arte2,simb:CR.simb,cr:CR.id,bv:$('crbase').value,fecha:Date.now()})}catch(e){}}
async function recuperarBorradorCr(){const b=await CRDB.uno(BORR); if(!b||HCR.pila.length>1)return;
  HCR.quieto++; CR.ses++; CR.id=b.cr&&CRL.some(x=>x.id===b.cr)?b.cr:null; CR.base=b.base&&Array.isArray(b.base.F)?{...b.base}:null;
  await simbCr(b.simb||null); await imagen2Cr(b.arte2||null); ponerDatosCr(b.datos||{}); $('crbase').value=b.bv||''; caraCr(); await imagenCr(b.arte||null); HCR.quieto--; marcarCr('borrador'); pintarListaCr();
  estCr(tx('crBorrador',new Date(b.fecha).toLocaleString(LANG==='es'?'es-AR':'en-US',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:LANG==='es'?'h23':'h12'})))}
addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&BORRT)guardarBorradorCr()});
$('crlista').onchange=async e=>{const i=e.target.closest('.crcop'); if(!i)return; const v=CRL.find(x=>x.id===i.dataset.id); if(!v)return;
  v.copias=Math.max(0,Math.min(9,parseInt(i.value,10)||0)); i.value=v.copias; try{await CRDB.poner(v)}catch(err){} const tot=CRL.reduce((a,x)=>a+(x.copias??1)*(x.img2?2:1),0); $('crpdfn').textContent=tx('crPdfN',tot,Math.ceil(tot/9)); $('crpdf').disabled=!tot};
// PDF: nueve por hoja A4 a tamaño real, con líneas de corte, sin dorso, y al pie el aviso y cómo usarlas
async function pdfCr(){
  const L=CRL.flatMap(v=>Array(v.copias??1).fill(0).flatMap(()=>[{id:v.id,img:v.img,hz:v.hz}].concat(v.img2?[{id:v.id+'_2',img:v.img2,hz:v.hz2}]:[]))); if(!L.length)return; const est=t=>$('crpdfest').textContent=t; $('crpdf').disabled=true;
  try{
    est(tx('pdfLib'));
    if(!window.PDFLib&&!(await cargarJs('https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js',SRI_PDFLIB))||!window.PDFLib){est(tx('pdfLibErr')); return}
    const {PDFDocument,rgb,StandardFonts,degrees}=PDFLib,pt=x=>x*72/25.4,doc=await PDFDocument.create(),letra=await doc.embedFont(StandardFonts.Helvetica),negrita=await doc.embedFont(StandardFonts.HelveticaBold),emb=new Map();
    doc.setTitle(aWin(tx('crMias'))); doc.setCreator(aWin(tx('pagTitulo')));
    const PW=210,PH=297,cw=63,ch=88,ox=(PW-3*cw)/2,oy=10;
    for(let p=0;p<L.length;p+=9){
      const pag=doc.addPage([pt(PW),pt(PH)]);
      for(let i=0;i<9&&p+i<L.length;i++){const v=L[p+i],x=ox+(i%3)*cw,y=oy+Math.floor(i/3)*ch;
        if(!emb.has(v.id))emb.set(v.id,await doc.embedJpg(new Uint8Array(await v.img.arrayBuffer())));
        if(v.hz)pag.drawImage(emb.get(v.id),{x:pt(x+cw),y:pt(PH-y-ch),width:pt(ch),height:pt(cw),rotate:degrees(90)}); else pag.drawImage(emb.get(v.id),{x:pt(x),y:pt(PH-y-ch),width:pt(cw),height:pt(ch)});
        pag.drawRectangle({x:pt(x),y:pt(PH-y-ch),width:pt(cw),height:pt(ch),borderColor:rgb(.55,.55,.55),borderWidth:.5,borderDashArray:[3,2]})}
      const t1=aWin(tx('crPdfUso')),t2=aWin(tx('crPdfAviso')),max=pt(PW-2*ox);
      const parrafo=(t,f,yy)=>{const pal=t.split(' '); let ln='',y=yy; for(const w of pal){const p2=ln?ln+' '+w:w; if(f.widthOfTextAtSize(p2,7.5)>max){pag.drawText(ln,{x:pt(ox),y:pt(PH-y),size:7.5,font:f,color:rgb(.2,.2,.2)}); y+=3.6; ln=w}else ln=p2} if(ln)pag.drawText(ln,{x:pt(ox),y:pt(PH-y),size:7.5,font:f,color:rgb(.2,.2,.2)}); return y+3.6};
      const y2=parrafo(t1,negrita,oy+3*ch+8); parrafo(t2,letra,y2+1);
    }
    const bytes=await doc.save(),nombre=tx('crArchivoPdf'); dl(nombre,bytes,'application/pdf'); est(tx('crPdfListo',nombre,Math.ceil(L.length/9)));
  }catch(e){est(tx('pdfErr'))}
  finally{$('crpdf').disabled=false}
}
/* Eventos */
for(const k of CRCAMPOS)$('cr'+k).addEventListener('input',()=>{programarCr(); marcarCr('t:'+k)});
for(const id of ['crcolor','crmarca','crsitio'])$(id).addEventListener('change',()=>{programarCr(); marcarCr('c:'+id)});
$('crdesh').onclick=deshacerCr; $('crreh').onclick=rehacerCr;
for(const id of ['crplantilla','crrareza','crcompleto','crrecord'])$(id).addEventListener('change',()=>{if(id==='crrareza')pintarSimbolosCr(); programarCr(); marcarCr('c:'+id)});
for(const id of ['crzoom','crax','cray'])$(id).addEventListener('input',()=>{programarCr(); marcarCr('t:'+id)});
$('crleg').addEventListener('change',()=>{CRLEGT=true; $('crlegauto').hidden=true; programarCr(); marcarCr('c:crleg')});
$('crtipo').addEventListener('input',()=>{if(!CRLEGT)$('crleg').checked=esLegendaria($('crtipo').value)});
$('crcentrar').onclick=()=>{$('crzoom').value=100; $('crax').value=0; $('cray').value=0; programarCr(); marcarCr('centrar')};
$('crimg2b').onclick=()=>$('crimg2f').click();
$('crimg2f').onchange=async e=>{const f=e.target.files[0]; e.target.value=''; if(!f)return; try{await imagen2Cr(await achicarImg(f)); estCr('')}catch(err){estCr(tx('crImgError'))}};
$('crimg2q').onclick=()=>imagen2Cr(null);
$('crsimf').onchange=async e=>{const f=e.target.files[0]; e.target.value=''; if(!f)return; CRSIM='propio'; await simbCr(f)};
// Símbolos: se insertan en el último campo de coste o de texto que usaste
const CRDESTS=['coste','texto','coste2','texto2'];
for(const k of CRDESTS)$('cr'+k).addEventListener('focus',()=>{CRDEST=k; $('crdestino').textContent=tx('crDestino')[k]});
function insertarCr(t,k){k=k||CRDEST; const el=$('cr'+k),a=el.selectionStart??el.value.length,b=el.selectionEnd??a; el.value=el.value.slice(0,a)+t+el.value.slice(b); el.focus(); el.setSelectionRange(a+t.length,a+t.length); programarCr(); marcarCr('ins:'+k)}
// Glosario: buscar e insertar; pasar palabras clave del inglés
$('crglosbus').addEventListener('input',pintarGlosarioCr);
$('crgloslista').onclick=e=>{const b=e.target.closest('button[data-g]'); if(!b)return; const k=CRDEST==='texto2'?'texto2':'texto',el=$('cr'+k),pos=el.selectionStart??el.value.length,antes=el.value.slice(0,pos).replace(/[ \t]+$/,''); CRDEST=k; el.setSelectionRange(pos,pos); insertarCr((antes&&!antes.endsWith('\n')?'\n':'')+GLOSARIO[+b.dataset.g][0]+'.',k)};
$('cralesp').onclick=()=>{let n=0; for(const k of ['texto','texto2']){const R=clavesAlEspanol($('cr'+k).value); if(R.cambios){$('cr'+k).value=R.texto; n+=R.cambios}} $('crclavesmsg').textContent=tx('crClaves',n); programarCr(); marcarCr('alesp')};
// Arrastrar la imagen sobre la carta
let CRARR=null;
$('crcanvas').addEventListener('pointerdown',e=>{CRMOVIO=false; const U=CR.ult; if(!CR.im||!U||!U.arte.rect)return; const cv=$('crcanvas'),r=cv.getBoundingClientRect(),k=cv.width/r.width,x=(e.clientX-r.left)*k,y=(e.clientY-r.top)*k,[ax,ay,aw,ah]=U.arte.rect;
  if(x<ax||y<ay||x>ax+aw||y>ay+ah)return; CRARR={x:e.clientX,y:e.clientY,ax:+$('crax').value,ay:+$('cray').value,k,sx:U.arte.sx,sy:U.arte.sy}; cv.setPointerCapture(e.pointerId); cv.classList.add('arrastra'); e.preventDefault()});
$('crcanvas').addEventListener('pointermove',e=>{if(!CRARR)return; const dx=(e.clientX-CRARR.x)*CRARR.k,dy=(e.clientY-CRARR.y)*CRARR.k;
  CRMOVIO=true; if(CRARR.sx>0)$('crax').value=Math.max(-100,Math.min(100,CRARR.ax-dx/CRARR.sx*200)); if(CRARR.sy>0)$('cray').value=Math.max(-100,Math.min(100,CRARR.ay-dy/CRARR.sy*200)); programarCr()});
const soltarCr=()=>{if(!CRARR)return; CRARR=null; $('crcanvas').classList.remove('arrastra'); marcarCr('arrastrar')}; $('crcanvas').addEventListener('pointerup',soltarCr); $('crcanvas').addEventListener('pointercancel',soltarCr);
// Atajos dentro de la pestaña Crear carta (no en el buscador de cartas, que tiene su propio deshacer)
addEventListener('keydown',e=>{if($('p3').hidden||!(e.ctrlKey||e.metaKey)||e.altKey)return; const t=e.target; if(t!==document.body&&!$('p3').contains(t)||t.id==='crbase')return;
  const k=e.key.toLowerCase(); if(k==='z'&&!e.shiftKey){e.preventDefault(); deshacerCr()} else if(k==='y'||(k==='z'&&e.shiftKey)){e.preventDefault(); rehacerCr()}});
$('crtraer').onclick=()=>traerCr($('crbase').value);
$('crbase').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault(); traerCr($('crbase').value)}});
$('crcara').onchange=()=>{if(!CR.base)return; const i=+$('crcara').value,f=CR.base.F[i]; if(!f)return; CR.base.cara=i; CR.id=null; CR.ses++; const d=datosCr(); ponerDatosCr({...caraACr(f),color:d.color,marca:d.marca,sitio:d.sitio}); pintarListaCr(); programarCr(); marcarCr('cara')};
$('crimgb').onclick=()=>$('crimgf').click();
$('crimgf').onchange=async e=>{const f=e.target.files[0]; e.target.value=''; if(!f)return; try{await imagenCr(await achicarImg(f)); estCr('')}catch(err){estCr(tx('crImgError'))}};
$('crimgq').onclick=()=>imagenCr(null);
$('crguardar').onclick=guardarCr; $('crpng').onclick=pngCr; $('crmazo').onclick=mazoCr; $('crnueva').onclick=nuevaCr; $('crpdf').onclick=pdfCr;
// Desde el Identificador: «Crear carta de prueba» con la carta que está en pantalla
{const mq=matchMedia('(max-width:720px)'),mover=()=>{const v=$('txvoz'); if(mq.matches)$('txinfo').after(v); else{const fh=$('secTexto').querySelector('.fh'); fh.insertBefore(v,fh.querySelector('.fplg'))}}; mover(); mq.addEventListener('change',mover)}
new MutationObserver(()=>{const v=!$('txnota').textContent.trim(); $('txinfo').hidden=v; if(v){$('txnota').hidden=true; $('txinfo').setAttribute('aria-expanded','false')}}).observe($('txnota'),{childList:true,characterData:true,subtree:true});
$('txinfo').onclick=()=>{const b=$('txinfo'),o=b.getAttribute('aria-expanded')!=='true'; b.setAttribute('aria-expanded',String(o)); $('txnota').hidden=!o};
$('cmprueba').onclick=()=>{$('compartir').open=false; $('txprueba').click()};
$('cmcomparar').onclick=()=>{$('compartir').open=false; if($('dcmp'))abrirCmp()};
$('txprueba').onclick=()=>{if(!actual)return; tab(2); $('crbase').value=actual.vistaNombre||fname(actual.c); traerCr(actual.c); scrollTo({top:0,behavior:'smooth'})};
let CRINI=false;
function abrirCrear(){if(!CRINI){CRINI=true; armarCr(); HCR.pila=[fotoCr()]; HCR.i=0; botonesHCr(); cargarListaCr().then(recuperarBorradorCr)} programarCr()}

