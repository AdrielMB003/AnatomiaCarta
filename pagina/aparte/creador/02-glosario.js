/* ---- Glosario de palabras clave en español y recordatorio automático ----
   Los nombres son los que se imprimen en las cartas en español (verificados en el glosario de Wizards y en cartas impresas).
   Los recordatorios entre paréntesis son explicaciones propias, no el texto oficial de recordatorio. */
const GLOSARIO=[
  // [en la carta, inglés, patrón (sin el punto final), recordatorio propio; {N} y {C} se reemplazan]
  ['Vuela','Flying',/^vuela$/i,'Solo pueden bloquearla criaturas que vuelan o tienen alcance.'],
  ['Arrolla','Trample',/^arrolla$/i,'Si la bloquean, el daño que sobre después de cubrir a los bloqueadores puede ir a quien atacaba.'],
  ['Daña primero','First strike',/^daña primero$/i,'Hace su daño de combate antes que las criaturas que no dañan primero.'],
  ['Daña dos veces','Double strike',/^daña dos veces$/i,'Hace daño de combate dos veces: antes que las demás y junto con ellas.'],
  ['Toque mortal','Deathtouch',/^toque mortal$/i,'Basta cualquier cantidad de daño de esta criatura para destruir a otra criatura.'],
  ['Vínculo vital','Lifelink',/^vínculo vital$/i,'Cuando hace daño, su controlador gana esa misma cantidad de vidas.'],
  ['Prisa','Haste',/^prisa$/i,'Puede atacar y usar habilidades con {T} desde el turno en que llega.'],
  ['Vigilancia','Vigilance',/^vigilancia$/i,'Atacar no hace que se gire.'],
  ['Alcance','Reach',/^alcance$/i,'Puede bloquear criaturas que vuelan.'],
  ['Amenaza','Menace',/^amenaza$/i,'Para bloquearla hacen falta dos criaturas o más.'],
  ['Antimaleficio','Hexproof',/^antimaleficio$/i,'Los hechizos y habilidades de tus oponentes no pueden elegirla como objetivo.'],
  ['Defensor','Defender',/^defensor$/i,'No puede atacar.'],
  ['Destello','Flash',/^destello$/i,'Puedes lanzarla en cualquier momento en que podrías lanzar un instantáneo.'],
  ['Indestructible','Indestructible',/^indestructible$/i,'Ni el daño ni los efectos que dicen «destruye» la destruyen.'],
  ['Rebatir {2}','Ward {2}',/^rebatir ((?:\{[^}]+\})+|\d+)$/i,'Cuando un oponente la elige como objetivo, ese hechizo o habilidad se contrarresta salvo que pague {N}.'],
  ['Protección contra el rojo','Protection from red',/^protección contra (.+)$/i,'Lo que tenga esa cualidad no puede hacerle daño, bloquearla, elegirla como objetivo ni unirse a ella.'],
  ['Destreza','Prowess',/^destreza$/i,'Cada vez que lanzas un hechizo que no es de criatura, obtiene +1/+1 hasta el final del turno.'],
  ['Convocar','Convoke',/^convocar$/i,'Cada criatura que gires al lanzarlo paga {1} o un maná de su color.'],
  ['Cascada','Cascade',/^cascada$/i,'Al lanzarlo, exilia cartas de arriba de tu biblioteca hasta exiliar una que no sea tierra y cueste menos; puedes lanzarla gratis. Las demás van al fondo en orden aleatorio.'],
  ['Equipar {2}','Equip {2}',/^equipar ((?:\{[^}]+\})+)$/i,'{N}: une este Equipo a una criatura objetivo que controlas. Solo cuando podrías lanzar un conjuro.'],
  ['Estímulo {2}{R}','Kicker {2}{R}',/^estímulo ((?:\{[^}]+\})+)$/i,'Al lanzarlo, puedes pagar {N} más para que tenga un efecto extra.'],
  ['Retrospectiva {1}{U}','Flashback {1}{U}',/^retrospectiva ((?:\{[^}]+\})+)$/i,'Puedes lanzarla desde tu cementerio pagando {N}; después, exíliala.'],
  ['Ciclo {2}','Cycling {2}',/^ciclo ((?:\{[^}]+\})+)$/i,'{N}, descarta esta carta: roba una carta.'],
  ['Tripular 3','Crew 3',/^tripular (\d+)$/i,'Gira criaturas que controlas con fuerza total {N} o más: este Vehículo se vuelve una criatura artefacto hasta el final del turno.'],
  ['Tóxico 1','Toxic 1',/^tóxico (\d+)$/i,'Al jugador que reciba daño de combate de esta criatura también se le ponen {N} contadores de veneno.'],
  ['Adivina 2','Scry 2',/^adivina (\d+)$/i,'Mira las {N} primeras cartas de tu biblioteca; pon cualquier cantidad en el fondo y el resto arriba en el orden que quieras.'],
  ['Escruta 2','Surveil 2',/^escruta (\d+)$/i,'Mira las {N} primeras cartas de tu biblioteca; pon cualquier cantidad en tu cementerio y el resto arriba en el orden que quieras.'],
  ['Muele tres cartas','Mill three cards',/^muele (\S+) cartas?$/i,'Pon las {N} primeras cartas de tu biblioteca en tu cementerio.'],
  ['Investiga','Investigate',/^investiga$/i,'Crea una ficha de Pista: un artefacto con «{2}, sacrifica este artefacto: roba una carta».'],
  ['Prolifera','Proliferate',/^prolifera$/i,'Elige permanentes y jugadores que ya tengan contadores y dales uno más de cada tipo que tengan.'],
  ['Encantar criatura','Enchant creature',/^encantar (.+)$/i,''],
];
// Inglés → español, solo para líneas que son únicamente palabras clave
const COLORES_EN={white:'el blanco',blue:'el azul',black:'el negro',red:'el rojo',green:'el verde'};
const EN_ES=[
  [/^flying$/i,()=>'vuela'],[/^trample$/i,()=>'arrolla'],[/^first strike$/i,()=>'daña primero'],[/^double strike$/i,()=>'daña dos veces'],
  [/^deathtouch$/i,()=>'toque mortal'],[/^lifelink$/i,()=>'vínculo vital'],[/^haste$/i,()=>'prisa'],[/^vigilance$/i,()=>'vigilancia'],
  [/^reach$/i,()=>'alcance'],[/^menace$/i,()=>'amenaza'],[/^hexproof$/i,()=>'antimaleficio'],[/^defender$/i,()=>'defensor'],
  [/^flash$/i,()=>'destello'],[/^indestructible$/i,()=>'indestructible'],[/^prowess$/i,()=>'destreza'],[/^convoke$/i,()=>'convocar'],[/^cascade$/i,()=>'cascada'],
  [/^ward ((?:\{[^}]+\})+)$/i,m=>'rebatir '+m[1]],[/^protection from (white|blue|black|red|green)$/i,m=>'protección contra '+COLORES_EN[m[1].toLowerCase()]],
  [/^equip ((?:\{[^}]+\})+)$/i,m=>'equipar '+m[1]],[/^kicker ((?:\{[^}]+\})+)$/i,m=>'estímulo '+m[1]],[/^flashback ((?:\{[^}]+\})+)$/i,m=>'retrospectiva '+m[1]],
  [/^cycling ((?:\{[^}]+\})+)$/i,m=>'ciclo '+m[1]],[/^crew (\d+)$/i,m=>'tripular '+m[1]],[/^toxic (\d+)$/i,m=>'tóxico '+m[1]],
  [/^scry (\d+)$/i,m=>'adivina '+m[1]],[/^surveil (\d+)$/i,m=>'escruta '+m[1]],[/^investigate$/i,()=>'investiga'],[/^proliferate$/i,()=>'prolifera'],
];
const partesClave=l=>l.replace(/\.\s*$/,'').split(/\s*[,;]\s*/).map(p=>p.trim()).filter(Boolean);
const mayus=t=>t.charAt(0).toUpperCase()+t.slice(1);
// Si la línea son solo palabras clave conocidas, devuelve sus recordatorios; si no, null
function recordatoriosDe(linea){
  if(/\(/.test(linea))return null; const P=partesClave(linea); if(!P.length)return null; const out=[];
  for(const p of P){let ok=false; for(const [,,re,txt] of GLOSARIO){const m=re.exec(p); if(m){ok=true; if(txt)out.push(txt.replace(/\{N\}/g,m[1]||'')); break}} if(!ok)return null}
  return out;
}
// Agrega «(recordatorio)» después de cada línea de palabras clave
function conRecordatorios(texto){
  return String(texto||'').split('\n').map(l=>{if(/^EN:/i.test(l))return l; const R=recordatoriosDe(l.trim()); if(!R||!R.length)return l; return l.trim().replace(/\.?\s*$/,'.')+' ('+R.join(' ')+')'}).join('\n');
}
// Pasa al español las líneas que son solo palabras clave en inglés; devuelve {texto, cambios}
function clavesAlEspanol(texto){
  let cambios=0;
  const t=String(texto||'').split('\n').map(l=>{const P=partesClave(l.replace(/^EN:\s*/i,'')); if(!P.length||/\(/.test(l))return l; const es=[];
    for(const p of P){let r=null; for(const [re,f] of EN_ES){const m=re.exec(p); if(m){r=f(m); break}} if(!r)return l; es.push(r)}
    cambios++; return mayus(es.join(', '))+'.'}).join('\n');
  return {texto:t,cambios};
}

