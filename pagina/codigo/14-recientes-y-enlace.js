/* ---- Identificador: búsquedas recientes y enlace a la carta ---- */
function recientes(){try{return JSON.parse(LS.get('mtg-recientes')||'[]')||[]}catch(e){return []}}
function agregarReciente(n,t,k){const R=recientes().filter(x=>x.n!==n); R.unshift(k!=null?{n,t,k}:{n,t}); LS.set('mtg-recientes',JSON.stringify(R.slice(0,8))); pintarRecientes(); pintarInicio()}
function pintarRecientes(){
  const R=recientes(),el=$('recientes'); el.hidden=!R.length; if(!$('p1').classList.contains('concarta'))$('ejemplos').hidden=R.length>0; if(!R.length){el.innerHTML='';return}
  el.innerHTML='<span class="rec1">'+esc(tx('recientesH'))+'</span><span class="rec2">'+esc(tx('buscasteH'))+'</span> '+R.map(x=>'<button class="mini" data-n="'+esc(x.n)+'" data-t="'+esc(x.t)+'">'+esc(x.t)+'</button>').join(' ')+' <button class="limpiar" id="limpiarrec">'+esc(tx('limpiarRec'))+'</button>';
}
$('recientes').onclick=e=>{
  if(e.target.id==='limpiarrec'){LS.set('mtg-recientes','[]'); pintarRecientes(); pintarInicio(); return}
  const b=e.target.closest('button[data-n]'); if(b){$('q').value=b.dataset.t; search(b.dataset.n)}
};
const enlaceCarta=n=>location.href.split(/[?#]/)[0]+'?carta='+encodeURIComponent(n);
// Para compartir: /c/<nombre>/ tiene la imagen y el nombre de la carta (los muestran WhatsApp y las redes) y abre la carta aquí. Las arma generar_cartas.py
// con la misma regla para el nombre. Una carta que todavía no tiene la suya pasa por 404.html, que también la abre.
const slugCarta=n=>n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f']/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
const enlaceCompartir=n=>/^https?:$/.test(location.protocol)&&slugCarta(n)?new URL('c/'+slugCarta(n)+'/',location.href.split(/[?#]/)[0]).href:enlaceCarta(n);
function marcarUrl(n){try{history.replaceState(history.state,'',enlaceCarta(n))}catch(e){}}
async function copiarTexto(t){
  try{await navigator.clipboard.writeText(t); return true}catch(e){}
  try{const a=document.createElement('textarea'); a.value=t; a.setAttribute('readonly',''); a.style.position='fixed'; a.style.opacity='0'; document.body.appendChild(a); a.select(); const ok=document.execCommand('copy'); a.remove(); return ok}catch(e){return false}
}
$('cmfondo').onclick=()=>{$('compartir').open=false};
$('cmx').onclick=()=>{$('compartir').open=false; $('compartir').querySelector('summary').focus()};
$('cmenviar').hidden=!navigator.share;
$('cmenviar').onclick=async()=>{if(!actual)return; $('compartir').open=false; try{await navigator.share({title:actual.vistaNombre||actual.c.name,url:enlaceCompartir(actual.c.name)})}catch(e){}};
$('enlace').onclick=async()=>{if(!actual)return; aviso2(await copiarTexto(enlaceCompartir(actual.c.name))?tx('enlaceCopiado'):tx('enlaceNo'))};
// Formatos y precio de referencia (de la impresión en inglés que se eligió)
const FORMATOS=['commander','standard','pioneer','modern','legacy','vintage','pauper'],LEGAL=new Map();
function pintarLegal(c){
  if(c.legalities)LEGAL.set(oid(c),c.legalities);
  const lg=c.legalities||LEGAL.get(oid(c)),F=tx('FMT'),E=tx('LEG');
  if(!lg){$('legal').innerHTML=''; return}
  const FX=tx('FMTX'),XF=Object.keys(FX),ICL={legal:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',restricted:'<path d="M12 6v7"/><circle cx="12" cy="17.5" r="1.3" fill="currentColor" stroke="none"/>',banned:'<path d="M6 6l12 12M18 6L6 18"/>',not_legal:'<path d="M6 12h12"/>'};
  const fila=(f,nom)=>{const v=lg[f]||'not_legal'; return '<li class="lg-'+esc(v)+'"><span>'+esc(nom)+'</span><b><svg viewBox="0 0 24 24" aria-hidden="true">'+(ICL[v]||ICL.not_legal)+'</svg>'+esc(E[v]||v)+'</b></li>'};
  const nL=FORMATOS.filter(f=>lg[f]==='legal'||lg[f]==='restricted').length,mas=XF.filter(f=>f in lg);
  $('legal').innerHTML='<p class="fmres">'+tx('fmtRes',nL,FORMATOS.length)+'</p><ul class="fmlista">'+FORMATOS.map(f=>fila(f,F[f])).join('')+'</ul>'
    +(mas.length?'<div class="fmmas"><button type="button" class="fmbtn" id="fmbtn" aria-expanded="false" aria-controls="fmotros">'+esc(tx('fmtMas'))+' <span>('+mas.length+')</span><svg class="ic chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><ul class="fmlista" id="fmotros" hidden>'+mas.map(f=>fila(f,FX[f])).join('')+'</ul></div>':'')
    +'<p class="fmnota">'+esc(tx('fmtNota'))+'</p>';
  $('fmtres').textContent=tx('legalCorto',nL,FORMATOS.length);
  if($('fmbtn'))$('fmbtn').onclick=e=>{const b=e.currentTarget,o=b.getAttribute('aria-expanded')!=='true'; b.setAttribute('aria-expanded',String(o)); $('fmotros').hidden=!o};
  const p=c.prices||{},num=v=>(+v).toLocaleString(LANG,{minimumFractionDigits:2,maximumFractionDigits:2}),P=[];
  if(p.usd)P.push('USD '+num(p.usd)); if(p.usd_foil)P.push('USD foil '+num(p.usd_foil)); if(p.eur)P.push('EUR '+num(p.eur)); if(p.eur_foil)P.push('EUR foil '+num(p.eur_foil));
}

