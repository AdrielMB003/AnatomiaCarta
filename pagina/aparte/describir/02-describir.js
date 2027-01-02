/* ---- Describir la carta ---- buscar sin saber el nombre, por lo que se recuerda de ella. Se baja la primera vez que se usa.
   Los filtros se convierten en una búsqueda de Scryfall. «Qué hace» usa las etiquetas de función (otag:) que mantiene su comunidad.
   La frase escrita no se busca tal cual: se reconocen palabras, se marcan los filtros que corresponden y se avisa lo que no se entendió. */
// [id, consulta, cómo se dice en español (sin tildes), en inglés]. El orden importa: lo más preciso va antes.
const DHACE=[
  ['mesa','otag:board-wipe',/(?:destru|mat|elimin|exili|limpi|barr)\w* (?:a )?(?:todas las criaturas|todo\b|la mesa)|limpiamesas?/,/(?:destroy|kill|exile)s? (?:all|every)\w*(?: creatures?)?|board ?wipes?|wraths?/],
  ['criaturas','otag:removal-creature',/(?:destru|mat|elimin|exili|remuev)\w* (?:a )?(?:una |un |la |las |otras? )?criaturas?(?: objetivo)?/,/(?:destroy|kill|exile|remove)s? (?:a |target )?creatures?|removal/],
  ['artef','(otag:removal-artifact or otag:removal-enchantment)',/(?:destru|romp|elimin|exili)\w* (?:un |una |los |las )?(?:artefactos?|encantamientos?)(?: (?:o|y|e) (?:artefactos?|encantamientos?))?/,/(?:destroy|exile|remove)s? (?:an? |target )?(?:artifacts?|enchantments?)(?: (?:or|and) (?:artifacts?|enchantments?))?/],
  ['contra','otag:counterspell',/contrarrest\w*(?: (?:un |el |los )?hechizos?)?|contrahechizos?/,/counters? (?:a |target )?spells?|counterspells?/],
  ['control','o:"gain control of"',/(?:rob|tom|gan|quit)\w* (?:el )?control(?: de)?(?: una| las)?(?: criaturas?)?|rob\w* (?:una |las )?criaturas?/,/(?:steal|gain control|take control)\w*(?: of)?(?: creatures?)?/],
  ['roba','otag:draw',/rob\w*(?: (?:una|dos|tres|mas|muchas))?(?: cartas?)?|sac\w* cartas?/,/draws?(?: (?:a|two|more))?(?: cards?)?/],
  ['tierras','otag:tutor-land',/(?:busc|traig|tra[ei]|pon)\w* (?:una |mas |las |un )?tierras?(?: basicas?)?/,/(?:search|fetch)\w*(?: for)?(?: an?)? (?:basic )?lands?/],
  ['tutor','otag:tutor -otag:tutor-land',/busc\w* (?:una |cualquier |otra )?cartas?(?: en (?:la|tu|mi) biblioteca)?|busc\w* en (?:la|tu|mi) biblioteca|tutor\w*/,/tutors?|search\w*(?: for)?(?: an?)? cards?|search\w* (?:my |your )?library/],
  ['mana','otag:ramp',/(?:da|de|den|dan|agreg\w*|produ[cz]\w*|gener\w*|hag\w*|hace) (?:mas )?mana|aceler\w* mana|\bramp\b/,/(?:adds?|makes?|produces?) mana|\bramp\b/],
  ['dano','otag:burn',/(?:hac|hag|inflij|inflig)\w* (?:\d+ )?(?:puntos? de )?dano|quem\w*/,/deals? (?:\d+ )?damage|\bburn\b/],
  ['drena','otag:drain-life',/dren\w*(?: vidas?)?|(?:quit|sac)\w* (?:\d+ )?vidas?|(?:pierd|perd)\w* (?:\d+ )?vidas?/,/drains?(?: life)?|loses? life/],
  ['vidas','otag:lifegain',/(?:gan|sub|recuper|cur)\w* (?:\d+ )?vidas?/,/gains? (?:\d+ )?life|life ?gain/],
  ['cemen','otag:graveyard-hate',/(?:exili|limpi|vaci)\w* (?:el |los |un )?cementerios?/,/exiles? (?:a |the )?graveyards?|graveyard hate/],
  ['revive','otag:recursion',/(?:reviv|reanim)\w*(?: (?:una )?criaturas?)?(?: (?:del|desde el|de tu|de mi) cementerio)?|(?:regres|devuelv|devolv|vuelv|recuper|tra[ei]|traig)\w* (?:\w+ ){0,4}cementerio/,/reanimat\w*|returns? (?:\w+ ){0,5}graveyard|recursion/],
  ['rebota','otag:bounce',/(?:regres|devuelv|devolv|vuelv)\w* (?:\w+ ){0,5}mano|rebot\w*/,/bounces?|returns? (?:\w+ ){0,5}hand/],
  ['fichas','o:create o:token',/(?:cre|pon|hac|hag|gener|invo[cq])\w* (?:\w+ )?fichas?|\bfichas?\b|\btokens?\b/,/(?:creates?|makes?) (?:\w+ )?tokens?|\btokens?\b/],
  ['mas1','o:"+1/+1 counter"',/(?:pon\w* |da |de |con )?contador(?:es)?(?: de)?(?: ?\+1 ?\/ ?\+1)?(?: (?:sobre|a|en) (?:\w+ )?criaturas?)?/,/\+1\/\+1 counters?|counters\b/],
  ['descarta','otag:discard',/(?:hac\w* |hag\w* )?descart\w*(?: cartas?)?/,/discards?(?: cards?)?/],
  ['muele','otag:mill',/\bmuel\w*(?: cartas?)?|\bmol(?:er|ien)\w*(?: cartas?)?/,/\bmills?\b/],
  ['sacri','otag:edict',/(?:hac|hag|oblig)\w* (?:a )?sacrificar(?: (?:una )?criaturas?)?/,/makes? (?:\w+ )?sacrifice|\bedicts?\b/],
  ['refuerza','otag:lord',/(?:refuer[zc]|reforz|potenci|mejor|fortale[cz])\w* (?:a )?(?:todas )?(?:mis |tus |las |otras )?criaturas?/,/(?:buff|pump|boost)s? (?:my |your |other )?creatures?|\banthems?\b|\blords?\b/],
  ['protege','otag:protects-creature',/prot[ei][gj]\w* (?:a )?(?:mis |tus |las |una )?criaturas?/,/protects? (?:my |your |a )?creatures?/],
  ['copia','otag:copy',/copi\w*(?: (?:un |una |otro |otra )?(?:hechizos?|criaturas?))?/,/cop(?:y|ies)(?: (?:a )?(?:spells?|creatures?))?/],
  ['turno','otag:extra-turn',/turnos? (?:extras?|adicional(?:es)?|de mas)/,/(?:extra|additional) turns?/]];
const DHAB=[['flying',/vuel[ae]n?\b|volar|volador\w*/,/flying|flies/],['trample',/arroll\w*/,/trample/],['haste',/prisa/,/haste/],['deathtouch',/toque mortal/,/deathtouch/],['lifelink',/vinculo vital/,/lifelink/],['hexproof',/antimaleficio/,/hexproof/],
  ['double strike',/dan\w* dos veces/,/double strike/],['first strike',/dan\w* primero/,/first strike/],['vigilance',/vigilancia/,/vigilance/],['reach',/alcance/,/\breach\b/],['menace',/amenaza/,/menace/],['indestructible',/indestructibles?/,/indestructible/],['flash',/destello/,/\bflash\b/],['ward',/rebatir/,/\bward\b/],['prowess',/destreza/,/prowess/],['defender',/defensor\w*/,/defender/]];
const DTIPO=[['creature',/criaturas?/,/creatures?/],['instant',/instantane[oa]s?/,/instants?/],['sorcery',/conjuros?/,/sorcer(?:y|ies)/],['artifact',/artefactos?/,/artifacts?/],['enchantment',/encantamientos?/,/enchantments?/],['planeswalker',/planeswalkers?|caminaplanos/,/planeswalkers?/],['land',/tierras?/,/lands?/]];
const DCOL=[['w',/blanc[oa]s?/,/white/],['u',/azul(?:es)?/,/blue/],['b',/negr[oa]s?/,/black/],['r',/roj[oa]s?/,/\bred\b/],['g',/verdes?/,/green/],['c',/incolor(?:es)?/,/colou?rless/]];
const DFMT=['commander','modern','pioneer','standard','pauper','legacy'],DNUM={un:1,uno:1,una:1,one:1,dos:2,two:2,tres:3,three:3,cuatro:4,four:4,cinco:5,five:5,seis:6,six:6,siete:7,seven:7};
const DVAC=new Set('a al algo alguna algun and are aquella aquel asi buena bueno carta cartas card cards como con cost coste costo cual cuando cueste cuesta da de del donde el ella en era es esa ese esta este for fue haga hace has hay have i in is it la las le less lo los mas me mi mis more muy my no o of or otra otro para pero por pueda puede que quiero recuerdo se sea ser si sin su sus tambien tenga tengan tiene tipo tu tus the that una un unas unos uso usa want which with y ya mana cartita busco buscar necesito dame favor color colores llama llamaba magic creo era tenia habia hacia'.split(' '));
const dVacio=()=>({col:[],modo:'con',tipo:[],leg:false,sub:'',coste:null,op:'<=',hace:[],hab:[],fmt:'',max:null,orden:'edhrec'});
const DJ={f:dVacio(),frase:'',resto:[],d:null,pide:0,t:0,mas:{},n:0};
// Frase -> filtros. Lo reconocido se borra de la frase; lo que queda se informa.
function descLeer(frase){
  const es=LANG==='es',k=es?2:3,k2=es?1:2,F=dVacio(); let t=' '+norm(frase).replace(/[¿?¡!;:"«»()]/g,' ').replace(/,|\.(?!\d)/g,' , ').replace(/\s+/g,' ')+' ';
  t=t.replace(/\b(un|uno|una|one|dos|two|tres|three|cuatro|four|cinco|five|seis|six|siete|seven)(?= (?:o (?:menos|mas)|or (?:less|more)|de mana|mana))/g,(m,a)=>DNUM[a]);
  const come=(rx,f)=>{t=t.replace(rx,(...a)=>{f(...a); return ' # '})};
  come(/(?:menos de|hasta|maximo|max|under|up to|que (?:cueste|valga) (?:menos de|hasta)) ?(\$|usd|u\$s)? ?(\d[\d.,]*) ?(pesos|dolares|usd|dollars|ars)?/g,(m,a,n,b)=>{if(a||b){const v=tqNum(n),usd=/usd|u\$s|dol/.test(b||a||''); F.max=v&&(usd&&tasa()?redP(v*tasa()):v)}else{F.coste=Math.min(7,parseInt(n)-(/menos de|under/.test(m)?1:0)); F.op='<='}});
  come(/(?:(?:de |con |of )?(?:coste?o?|valor|cmc|mana value|mv|cost|cuest[ae]|costs)(?: (?:de|of|es|is))*(?: mana)?(?: (?:de|of|es|is))* ?(\d+)(?: (?:de )?mana)?|(\d+) (?:de )?mana)(?: (?:o|or) (menos|less|mas|more))?(?: (?:de )?mana)?/g,(m,a,b,c)=>{F.coste=Math.min(7,+(a||b)); F.op=c?/menos|less/.test(c)?'<=':'>=':'='});
  come(/(\d+) (?:o|or) (menos|less|mas|more)(?: (?:de )?mana)/g,(m,a,c)=>{F.coste=Math.min(7,+a); F.op=/menos|less/.test(c)?'<=':'>='});
  come(es?/\bbarat[oa]s?\b/g:/\bcheap(?:est)?\b/g,()=>F.orden='usd'); come(es?/\b(?:nuev[oa]s?|recientes?)\b/g:/\b(?:new(?:est)?|recent)\b/g,()=>F.orden='released');
  for(const x of DHACE)come(new RegExp('(?<![\\w+])(?:'+x[k].source+')','g'),()=>{if(!F.hace.includes(x[0]))F.hace.push(x[0])});
  for(const x of DHAB)come(new RegExp('\\b(?:'+x[k2].source+')','g'),()=>{if(!F.hab.includes(x[0]))F.hab.push(x[0])});
  come(new RegExp('\\b(?:'+DFMT.join('|')+'|estandar)\\b','g'),m=>F.fmt=m==='estandar'?'standard':m);
  come(es?/\bmi comandante\b/g:/\bmy commander\b/g,()=>F.modo='cmd'); come(es?/\b(?:solo|solamente|unicamente)\b/g:/\bonly\b/g,()=>F.modo='solo');
  for(const x of DCOL)come(new RegExp('\\b(?:'+x[k2].source+')\\b','g'),()=>{if(!F.col.includes(x[0]))F.col.push(x[0])});
  come(es?/\b(?:a|sobre|para|de) (?:mis|tus|sus|las|otras|todas las|todas mis|una) criaturas?\b/g:/\b(?:to|on|for|of) (?:my|your|all|other|a)(?: other)? creatures?\b/g,()=>{});
  come(es?/\blegendari[oa]s?\b/g:/\blegendary\b/g,()=>F.leg=true);
  for(const x of DTIPO)come(new RegExp('\\b(?:'+x[k2].source+')\\b','g'),()=>{if(!F.tipo.includes(x[0]))F.tipo.push(x[0])});
  const resto=[]; for(const w of t.split(' ')){if(!w||w==='#'||w===','||DVAC.has(w)||/^\d+$/.test(w))continue; const s=descSub(w); if(s&&!F.sub)F.sub=s; else resto.push(w)}
  return {f:F,resto}}
function descSub(w){w=norm(w).trim(); if(!w)return ''; const V=[w,w.replace(/s$/,''),w.replace(/es$/,''),w.replace(/ces$/,'z')];
  for(const v of V){const x=DSUB.find(([a,b])=>norm(a)===v||b.toLowerCase()===v); if(x)return x[1]; if(DSUBX[v])return DSUBX[v]} return ''}
const descSubN=s=>{const x=DSUB.find(y=>y[1]===s); return !s?'':LANG==='es'&&x?mayusD(x[0]):s},mayusD=t=>t.charAt(0).toUpperCase()+t.slice(1);
function descConsulta(F){
  const q=[],col=F.col.filter(c=>c!=='c').join(''); if(F.col.includes('c')&&!col)q.push(F.modo==='cmd'?'id=c':'c=c'); else if(col)q.push(F.modo==='solo'?'c='+col:F.modo==='cmd'?'id<='+col:'c>='+col);
  if(F.tipo.length)q.push(F.tipo.length>1?'('+F.tipo.map(t=>'t:'+t).join(' or ')+')':'t:'+F.tipo[0]); if(F.leg)q.push('t:legendary'); if(F.sub)q.push('t:"'+F.sub+'"');
  if(F.coste!==null)q.push('mv'+(F.coste===7&&F.op==='='?'>=':F.op)+F.coste); F.hace.forEach(h=>q.push(DHACE.find(x=>x[0]===h)[1])); F.hab.forEach(h=>q.push('kw:"'+h+'"')); if(F.fmt)q.push('f:'+F.fmt);
  if(F.max)q.push('usd<='+(tasa()?F.max/tasa():F.max).toFixed(2)); return q.join(' ')}
const descUrl=F=>'/cards/search?unique=cards&order='+F.orden+(F.orden==='usd'?'&dir=asc':'')+'&q='+encodeURIComponent(descConsulta(F)+' game:paper prefer:usd-low'+(F.orden==='usd'?' usd>0':''));
/* Pantalla */
const dChip=(g,v,t,on,extra)=>'<button type="button" class="dchip'+(extra||'')+'" data-g="'+g+'" data-v="'+esc(v)+'" aria-pressed="'+!!on+'">'+t+'</button>';
function descDibujar(){
  const F=DJ.f,grupo=(t,c,cl)=>'<fieldset class="dgr '+(cl||'')+'"><legend>'+esc(tx(t))+'</legend>'+c+'</fieldset>',mas=(g,n,L)=>{const todo=DJ.mas[g]; return '<div class="dchips">'+L.filter((x,i)=>todo||i<n||x[1]).map(x=>x[0]).join('')+(L.length>n?'<button type="button" class="lnk dmas" data-mas="'+g+'" aria-expanded="'+!!todo+'">'+esc(tx(todo?'dMenos':'dMas'))+'</button>':'')+'</div>'};
  const H=['roba','criaturas','contra','mana','dano','fichas','vidas','revive'],O=[...H,...DHACE.map(x=>x[0]).filter(x=>!H.includes(x))];
  $('dfil').innerHTML=
   grupo('dColor','<div class="dchips dcols">'+DCOL.map(x=>dChip('col',x[0],simbHtml('{'+x[0].toUpperCase()+'}')+'<span class="sr">'+esc(tx('dc_'+x[0]))+'</span>',F.col.includes(x[0]),' dcol')).join('')+'</div>'+(F.col.length?'<div class="dseg" role="group">'+['con','solo','cmd'].map(m=>'<button type="button" data-g="modo" data-v="'+m+'" aria-pressed="'+(F.modo===m)+'">'+esc(tx('dm_'+m))+'</button>').join('')+'</div>':''))
   +grupo('dTipo','<div class="dchips">'+DTIPO.map(x=>dChip('tipo',x[0],esc(tx('dt_'+x[0])),F.tipo.includes(x[0]))).join('')+dChip('leg','1',esc(tx('dLeg')),F.leg)+'</div>')
   +grupo('dHace',mas('hace',8,O.map(h=>[dChip('hace',h,esc(tx('dh_'+h)),F.hace.includes(h)),F.hace.includes(h)])))
   +grupo('dCoste','<div class="dnum">'+[0,1,2,3,4,5,6,7].map(n=>dChip('coste',n,n===7?'7+':n,F.coste===n)).join('')+'</div>'+(F.coste!==null?'<div class="dseg" role="group">'+['<=','=','>='].map(m=>'<button type="button" data-g="op" data-v="'+esc(m)+'" aria-pressed="'+(F.op===m)+'">'+esc(tx(m==='='?'dIgual':m==='<='?'dHasta':'dDesde',F.coste))+'</button>').join('')+'</div>':''))
   +grupo('dHab',mas('hab',6,DHAB.map(x=>[dChip('hab',x[0],esc(tx('dk_'+x[0].replace(' ','_'))),F.hab.includes(x[0])),F.hab.includes(x[0])])))
   +grupo('dOtros','<div class="dotros"><label><span>'+esc(tx('dSub'))+'</span><input type="text" id="dsub" list="dsubl" autocomplete="off" value="'+esc(descSubN(F.sub))+'" placeholder="'+esc(tx('dSubP'))+'"></label><label><span>'+esc(tx('dFmt'))+'</span><select id="dfmt"><option value="">'+esc(tx('dCualq'))+'</option>'+DFMT.map(f=>'<option value="'+f+'"'+(F.fmt===f?' selected':'')+'>'+mayusD(f)+'</option>').join('')+'</select></label><label><span>'+esc(tx('dMax',tasa()?signoP().trim():'USD'))+'</span><input type="text" id="dmax" inputmode="decimal" autocomplete="off" value="'+(F.max?numE(F.max):'')+'" placeholder="'+esc(tx('dCualqP'))+'"></label></div>');
  $('dsub').onchange=e=>{const s=descSub(e.target.value); if(e.target.value.trim()&&!s){$('dent').textContent=tx('dSubNo',e.target.value.trim()); return} DJ.f.sub=s; descCambio()}; $('dfmt').onchange=e=>{DJ.f.fmt=e.target.value; descCambio()}; $('dmax').onchange=e=>{DJ.f.max=tqNum(e.target.value)||null; descCambio()};
}
function descResumen(){const F=DJ.f,L=[]; const a=(g,v,t)=>L.push('<button type="button" class="dquita" data-g="'+g+'" data-v="'+esc(v)+'" aria-label="'+esc(tx('dQuita',t))+'">'+esc(t)+'<span aria-hidden="true">×</span></button>');
  F.col.forEach(c=>a('col',c,tx('dc_'+c))); F.tipo.forEach(t=>a('tipo',t,tx('dt_'+t))); if(F.leg)a('leg','1',tx('dLeg')); if(F.sub)a('sub','',descSubN(F.sub)); F.hace.forEach(h=>a('hace',h,tx('dh_'+h))); if(F.coste!==null)a('coste',F.coste,tx('dCosteR',tx(F.op==='='?'dIgual':F.op==='<='?'dHasta':'dDesde',F.coste))); F.hab.forEach(h=>a('hab',h,tx('dk_'+h.replace(' ','_')))); if(F.fmt)a('fmt','',mayusD(F.fmt)); if(F.max)a('max','',tx('dMaxR',(tasa()?signoP():'USD ')+numE(F.max))); return L.join('')}
function descPintar(){
  const F=DJ.f,hay=!!descConsulta(F),D=DJ.d; $('dresu').innerHTML=descResumen(); $('dborrar').hidden=!hay&&!DJ.frase; $('dejem').hidden=hay;
  const B=$('dver'),n=D&&D.n; B.disabled=!hay||DJ.pide>0&&!D||n===0; B.textContent=!hay?tx('dElige'):DJ.pide?tx('dBuscando'):D&&D.mal?tx('tqRed'):n===0?tx('dNada'):tx('dVer',n||0);
  $('dcuenta').textContent=!hay?'':DJ.pide?tx('dBuscando'):D&&D.mal?tx('tqRed'):n===0?tx('dNadaD'):tx('dCuenta',n||0); $('dorden').hidden=!n; $('dorden').value=F.orden;
  $('dlis').innerHTML=D&&hay?D.L.map(c=>{const u=refUsd(c.prices),f=fname(c); return '<li><button type="button" data-n="'+esc(f)+'"><img src="'+esc((img0(c)||'').replace('/normal/','/'+(devicePixelRatio>1.5||innerWidth>720?'normal':'small')+'/'))+'" alt="" width="146" height="204" loading="lazy" decoding="async"><b>'+esc(colEs(f).split(' // ')[0])+'</b><small>'+esc(u?tx('busDesde',plata(u)):tx('sinPrecioT'))+'</small></button></li>'}).join(''):'';
  $('dmasr').hidden=!(D&&hay&&D.sig); $('dvacio').hidden=hay;
}
const descGuardar=()=>{try{sessionStorage.setItem('mtg-desc',JSON.stringify({f:DJ.f,frase:DJ.frase,res:$('desc').classList.contains('conres')}))}catch(e){}};
function descCambio(){descDibujar(); descGuardar(); clearTimeout(DJ.t); DJ.d=null; if(!descConsulta(DJ.f)){DJ.n++; DJ.pide=0; descPintar(); return} DJ.pide=1; descPintar(); DJ.t=setTimeout(()=>descPedir(),450)}
async function descPedir(mas){
  const id=++DJ.n,u=mas?DJ.d.sig:descUrl(DJ.f); DJ.pide=1; let D; cargarNombres().then(()=>{if(DJ.d)descPintar()}).catch(()=>{});
  try{const j=await api(u); D={n:j.total_cards,L:[...(mas?DJ.d.L:[]),...j.data],sig:j.has_more?j.next_page.replace('https://api.scryfall.com',''):''}}catch(e){D=mas?DJ.d:e.message==='404'?{n:0,L:[],sig:''}:{mal:1,n:0,L:[],sig:''}}
  if(id!==DJ.n)return; DJ.pide=0; DJ.d=D; descPintar()}
function descQuitar(g,v){const F=DJ.f; if(['col','tipo','hace','hab'].includes(g)){const i=F[g].indexOf(v); i<0?F[g].push(v):F[g].splice(i,1); if(g==='col'&&i<0)F.col=v==='c'?['c']:F.col.filter(c=>c!=='c'); if(g==='col'&&!F.col.length)F.modo='con'} else if(g==='leg')F.leg=!F.leg; else if(g==='coste')F.coste=F.coste===+v?null:+v; else if(g==='sub'||g==='fmt')F[g]=''; else if(g==='max')F.max=null; else F[g]=v; descCambio()}
function descArmar(){
  if($('dfil'))return; $('desc').innerHTML='<div class="descab"><button type="button" class="lnk" id="dvolver">‹ '+esc(tx('tab0n'))+'</button><h1>'+esc(tx('dTit'))+'</h1><p class="dsub">'+esc(tx('dTitD'))+'</p><form class="inibusca" id="dform"><input id="dfrase" type="text" autocomplete="off" enterkeyhint="search" aria-label="'+esc(tx('dTit'))+'" placeholder="'+esc(tx('dFraseP'))+'"><button type="submit">'+esc(tx('dEntender'))+'</button></form><div class="dejem" id="dejem"><p>'+esc(tx('dEjD'))+'</p><ul>'+tx('dEjL').map(t=>'<li><button type="button" data-ej="'+esc(t)+'">'+esc(t)+'</button></li>').join('')+'</ul></div><p class="dent" id="dent" role="status"></p></div>'
    +'<div class="dcuerpo"><div class="dfil" id="dfil"></div><div class="dres" id="dres"><div class="drcab"><p id="dcuenta" role="status"></p><select id="dorden" aria-label="'+esc(tx('dOrden'))+'">'+['edhrec','usd','released'].map(o=>'<option value="'+o+'">'+esc(tx('do_'+o))+'</option>').join('')+'</select></div><div class="dresu" id="dresu"></div><button type="button" class="alt" id="dfiltros">'+esc(tx('dCambiar'))+'</button><p class="dvacio" id="dvacio">'+esc(tx('dVacio'))+'</p><ul class="dlis" id="dlis"></ul><button type="button" class="alt" id="dmasr">'+esc(tx('dMasR'))+'</button></div></div>'
    +'<div class="dpie"><button type="button" class="alt" id="dborrar">'+esc(tx('dBorrar'))+'</button><button type="button" class="dver" id="dver"></button></div><datalist id="dsubl">'+DSUB.map(([a,b])=>'<option value="'+esc(LANG==='es'?mayusD(a):b)+'">').join('')+'</datalist>';
  const D=$('desc'); $('dvolver').onclick=()=>irInicio();
  $('dform').onsubmit=e=>{e.preventDefault(); $('dfrase').blur(); descFrase($('dfrase').value)};
  D.addEventListener('click',e=>{const j=e.target.closest('[data-ej]'); if(j){$('dfrase').value=j.dataset.ej; descFrase(j.dataset.ej); return} const m=e.target.closest('[data-mas]'); if(m){DJ.mas[m.dataset.mas]=!DJ.mas[m.dataset.mas]; descDibujar(); return} const b=e.target.closest('[data-g]'); if(b){const sel=b.closest('#dfil')&&'[data-g="'+b.dataset.g+'"][data-v="'+CSS.escape(b.dataset.v)+'"]'; descQuitar(b.dataset.g,b.dataset.v); const x=sel&&$('dfil').querySelector(sel); if(x)x.focus({preventScroll:true}); return}
    const c=e.target.closest('#dlis button[data-n]'); if(c){DES.y=scrollY; medirUso('describir-carta'); tab(0); const n=c.dataset.n; $('q').value=colEs(n).split(' // ')[0]; $('qx').hidden=false; search(n); scrollTo({top:0})}});
  $('dver').onclick=()=>{D.classList.add('conres'); descGuardar(); scrollTo({top:0})}; $('dfiltros').onclick=()=>{D.classList.remove('conres'); descGuardar(); scrollTo({top:0})}; $('dmasr').onclick=()=>descPedir(true);
  $('dorden').onchange=e=>{DJ.f.orden=e.target.value; descCambio()};
  $('dborrar').onclick=()=>{DJ.f=dVacio(); DJ.frase=$('dfrase').value=''; $('dent').textContent=''; D.classList.remove('conres'); descCambio()}}
function descFrase(t){t=t.trim(); DJ.frase=t; if(!t){$('dent').textContent=''; return} const r=descLeer(t),hay=descConsulta(r.f); DJ.f=r.f; $('dent').textContent=!hay?tx('dNoEnt'):r.resto.length?tx('dResto',r.resto.slice(0,5).map(x=>'«'+x+'»').join(', ')):''; if(hay)$('desc').classList.add('conres'); medirUso('describir-frase'); descCambio(); if(hay&&innerWidth<900)scrollTo({top:0})}
function descMostrar(t,volviendo){descArmar(); if(volviendo&&!descConsulta(DJ.f))try{const g=JSON.parse(sessionStorage.getItem('mtg-desc')||'null'); if(g&&g.f)Object.assign(DJ,{f:{...dVacio(),...g.f},frase:g.frase||''}); if(g&&g.res)$('desc').classList.add('conres')}catch(e){}
  if(t){$('dfrase').value=t; descFrase(t); return} $('dfrase').value=DJ.frase; if(volviendo&&DJ.d){descDibujar(); descPintar()} else descCambio()}
// Al cambiar de idioma se vuelve a dibujar con los textos nuevos
function descIdioma(){if(!$('dfil'))return; const c=$('desc').classList.contains('conres'); $('desc').innerHTML=''; descArmar(); $('desc').classList.toggle('conres',c); $('dfrase').value=DJ.frase; descDibujar(); descPintar()}
