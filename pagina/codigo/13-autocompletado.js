/* ---- Identificador: autocompletado ----
   Con el índice local cargado, sugiere entre todos sus nombres (y los nombres impresos en español, si está el índice en español);
   sin índice, pregunta a Scryfall (solo nombres en inglés). */
let NOMBRES=null,NOMBRESES=false,ACT=0,ACI=-1,ACL=[];
/* Índice liviano de nombres (indice_nombres.js, ~0,6 MB): permite leer fotos y sugerir nombres sin consultar a Scryfall
   aunque no se hayan cargado los índices grandes del mazo. Se pide al ir a adjuntar o sacar una foto. */
let NOMLIVP=null,NOMLIV=null;
function cargarNombres(){
  if(IX&&!IX.parcial)return Promise.resolve(null);
  return NOMLIVP||(NOMLIVP=(async()=>{
    await cargarJs('indice_nombres_version.js?t='+Date.now()); const v=window.MTG_NOMBRES_VERSION; if(!v)return null;
    if(!await cargarJs('indice_nombres.js?v='+encodeURIComponent(v)))return null;
    const n=window.MTG_NOMBRES; NOMLIV=n&&n.v===1&&Array.isArray(n.en)&&Array.isArray(n.es)?n:null; return NOMLIV;
  })().catch(()=>null));
}
// Nombre en español escrito tal cual (sin importar mayúsculas ni tildes) → nombre en inglés, con el índice de nombres.
// Va antes de la búsqueda aproximada de Scryfall, que con nombres en español a veces elige otra carta.
let NOMESL=null,NOMESM=null,NOMPREP=null;
// Arma por tandas la misma lista que nombresLocales() (decenas de miles de nombres): la primera vez tardaba un tirón largo
function prepararNombres(){
  return NOMPREP||(NOMPREP=(async()=>{try{
    const pausa=reloj(25),arma=async(src,f)=>{const L=[]; for(let i=0;i<src.length;i++){f(src[i],L); if(!(i&511))await pausa()} return L};
    if(!IX||IX.parcial){
      if(!NOMLIV||NOMBRES)return;
      const L=await arma(NOMLIV.en,(n,L)=>L.push({t:n,n,k:norm(n)}));
      L.push(...await arma(NOMLIV.es,([t,i],L)=>{if(NOMLIV.en[i])L.push({t,n:NOMLIV.en[i],k:norm(t),es:true})}));
      L.push(...await arma(NOMLIV.fl||[],([t,i],L)=>{if(NOMLIV.en[i])L.push({t,n:NOMLIV.en[i],k:norm(t)})}));
      caras(L); if(!NOMBRES){NOMBRES=L; NOMBRESES=true} return;
    }
    if(!NOMBRES){const L=await arma(Object.values(IX.c),(v,L)=>{if(typeof v!=='string')L.push({t:v[0],n:v[0],k:norm(v[0])})}); if(!NOMBRES)NOMBRES=L}
    if(IXES&&!NOMBRESES){NOMBRESES=true; NOMBRES.push(...esMayoria(Object.values(IXES.c)))}
  }catch(e){}finally{NOMPREP=null}})());
}
async function nombreIngles(n){
  const k=norm(String(n||'').trim()); if(!k)return null;
  try{await cargarNombres()}catch(e){}
  await prepararNombres(); const L=nombresLocales(); if(!L)return null;
  if(NOMESL!==L||!NOMESM||NOMESM.size===0){const M=new Map(),pausa=reloj(25); for(let i=0;i<L.length;i++){const x=L[i]; if(x.es&&!M.has(x.k))M.set(x.k,x.n); if(!(i&1023))await pausa()} NOMESL=L; NOMESM=M}
  return NOMESM.get(k)||null;
}
function caras(L){const n=L.length; for(let i=0;i<n;i++){const x=L[i]; if(x.t.includes(' // '))for(const f of x.t.split(' // '))L.push({t:f,n:x.n,k:norm(f),es:x.es})}}
// Nombres impresos en español de todas las impresiones; si un nombre aparece en cartas distintas, gana la que más lo usa
function esMayoria(vals){const C=new Map(); for(const v of vals){if(typeof v==='string')continue; for(const p of v[6]){const imp=Array.isArray(p[12])?p[12].join(' // '):p[12]; if(!imp||imp===v[0])continue; let m=C.get(imp); if(!m)C.set(imp,m=new Map()); m.set(v[0],(m.get(v[0])||0)+1)}}
  const A=[]; for(const [imp,m] of C){let g=null,b=0; for(const [n,c] of m)if(c>b){g=n; b=c} A.push({t:imp,n:g,k:norm(imp),es:true})} return A}
function nombresLocales(){
  if(!IX||IX.parcial){
    if(!NOMLIV)return null;
    // NOMLIV.fl: nombres alternativos impresos («Volcano of Roku's Island» → Valakut, the Molten Pinnacle)
    if(!NOMBRES){NOMBRES=NOMLIV.en.map(n=>({t:n,n,k:norm(n)})); for(const [t,i] of NOMLIV.es)if(NOMLIV.en[i])NOMBRES.push({t,n:NOMLIV.en[i],k:norm(t),es:true}); for(const [t,i] of NOMLIV.fl||[])if(NOMLIV.en[i])NOMBRES.push({t,n:NOMLIV.en[i],k:norm(t)}); caras(NOMBRES); NOMBRESES=true}
    return NOMBRES;
  }
  if(!NOMBRES){NOMBRES=[]; for(const v of Object.values(IX.c))if(typeof v!=='string')NOMBRES.push({t:v[0],n:v[0],k:norm(v[0])})}
  if(IXES&&!NOMBRESES){NOMBRESES=true; NOMBRES.push(...esMayoria(Object.values(IXES.c)))}
  return NOMBRES;
}
function sugerirLocal(q,L){
  const k=norm(q),A=[],B=[],C=[];
  for(const x of L){const i=x.k.indexOf(k); if(i<0)continue; (i===0?A:/[\s,'-]/.test(x.k[i-1])?B:C).push(x); if(A.length>=24)break}
  const por=(a,b)=>a.k.length-b.k.length; return [...A.sort(por),...B.sort(por),...C.sort(por)].slice(0,40);
}
async function sugerencias(q){
  let L=nombresLocales(); if(!L&&LANG==='es'){await Promise.race([cargarNombres(),new Promise(r=>setTimeout(r,1500))]); L=nombresLocales()}
  if(L){const R=sugerirLocal(q,L),M=new Map(),pref=x=>LANG==='es'?(x.es?2:x.t===x.n?1:0):(x.t===x.n?2:x.es?0:1);
    R.forEach((x,i)=>{const o=M.get(x.n); if(!o)M.set(x.n,{x,i}); else if(pref(x)>pref(o.x))o.x=x});
    return [...M.values()].sort((a,b)=>a.i-b.i).map(o=>o.x).slice(0,8)}
  if(q.length<2)return [];
  try{const r=await pedir('/cards/autocomplete?q='+encodeURIComponent(q)); return (r.data||[]).slice(0,8).map(n=>({t:n,n,k:norm(n)}))}catch(e){return []}
}
function cerrarAc(){$('qlista').hidden=true; $('qdrop').hidden=true; qbarra().classList.remove('abierta'); qa().setAttribute('aria-expanded','false'); qa().removeAttribute('aria-activedescendant'); ACI=-1; ACL=[]}
function pintarAc(){
  const ul=$('qlista'); if(!ACL.length){cerrarAc(); return}
  const q=norm(qa().value.trim());
  ul.innerHTML=ACL.map((x,i)=>{const j=x.k.indexOf(q),t=j>=0?esc(x.t.slice(0,j))+'<strong>'+esc(x.t.slice(j,j+q.length))+'</strong>'+esc(x.t.slice(j+q.length)):esc(x.t);
    return '<li role="option" id="qop'+i+'" aria-selected="'+(i===ACI)+'"><span>'+t+'</span>'+(x.es&&x.n!==x.t?'<small>'+esc(tx('acEs'))+' '+esc(x.n)+'</small>':'')+'</li>'}).join('');
  ul.hidden=false; $('qdrop').hidden=false; qbarra().classList.add('abierta'); qa().setAttribute('aria-expanded','true');
  if(ACI>=0){qa().setAttribute('aria-activedescendant','qop'+ACI); const li=$('qop'+ACI); li&&li.scrollIntoView({block:'nearest'})} else qa().removeAttribute('aria-activedescendant');
}
function elegirAc(i){const x=ACL[i]; if(!x)return; cerrarAc(); if(enIni())tab(0); $('q').value=x.t; $('qx').hidden=false; search(x.n); scrollTo({top:0})}
for(const Q of [$('q'),$('iq')]){
Q.addEventListener('input',()=>{
  if(Q.id==='q')$('qx').hidden=!Q.value; const q=Q.value.trim(),id=++ACT; if(!q){cerrarAc(); return}
  setTimeout(async()=>{if(id!==ACT)return; const L=await sugerencias(q); if(id!==ACT||Q.value.trim()!==q)return; ACL=L; ACI=-1; pintarAc()},nombresLocales()?60:250);
});
Q.onkeydown=e=>{
  const ab=!$('qlista').hidden&&ACL.length;
  if(e.key==='ArrowDown'&&ab){e.preventDefault(); ACI=(ACI+1)%ACL.length; pintarAc()}
  else if(e.key==='ArrowUp'&&ab){e.preventDefault(); ACI=ACI<=0?ACL.length-1:ACI-1; pintarAc()}
  else if(e.key==='Escape'&&ab){e.preventDefault(); cerrarAc()}
  else if(e.key==='Enter'){ACT++; if(ab&&ACI>=0){e.preventDefault(); elegirAc(ACI)} else {cerrarAc(); if(Q.id==='q')search(Q.value)}}
};
Q.addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==Q)cerrarAc()},120));
Q.addEventListener('focus',()=>{if(LANG==='es')cargarNombres()});
}
$('qlista').addEventListener('mousedown',e=>{const li=e.target.closest('li'); if(li){e.preventDefault(); ACT++; elegirAc(+li.id.slice(3))}});
$('go').addEventListener('click',()=>{ACT++; cerrarAc()});

