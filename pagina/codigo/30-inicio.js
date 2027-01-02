/* ---- Inicio: «Sigue donde quedaste» para quien vuelve; «Cada carta, pieza por pieza» la primera vez ---- */
let INIQH=false;
const IPIN='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l-1 6 4 4H6l4-4z"/><path d="M12 13v8"/></svg>',IPDF='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/></svg>';
const imgNombre=n=>'https://api.scryfall.com/cards/named?format=image&version=small&exact='+encodeURIComponent(n);
async function pintarInicio(){
  if(!$('ini'))return;
  const R=recientes(),M=ordenarMazos(mazos());
  let C=[]; try{C=(await CRDB.todo()).filter(v=>v&&v.img).sort((a,b)=>(b.fecha||0)-(a.fecha||0))}catch(e){}
  const vuelve=!!(R.length||M.length||C.length),cel=matchMedia('(max-width:720px)').matches;
  $('ini').classList.toggle('vuelve',vuelve); $('ini').classList.toggle('qh',vuelve&&INIQH);
  $('init').textContent=tx(vuelve?'iniVuelve':'iniPrimera');
  const qh=vuelve&&INIQH;   // «¿Qué hace cada sección?»: la presentación de la primera visita, con el título de quien vuelve
  $('inis').textContent=vuelve&&!qh?tx('iniResumen',R.length,M.length,C.length):tx('iniPrimeraD');
  $('iniprueba').hidden=vuelve&&!qh; $('ini').querySelector('.inifoto').hidden=vuelve&&!qh; $('iniqhw').hidden=!vuelve;
  $('iniqh').textContent=tx(INIQH?'ocultarQue':'queHace'); $('iniqh').setAttribute('aria-expanded',String(INIQH));
  // Tus mazos
  $('inimazos').hidden=!M.length;
  if(M.length){
    const fecha=m=>new Date(m.fecha).toLocaleDateString(LANG,{day:'numeric',month:'short'}),k=cel?2:3;
    $('inivermz').textContent=cel?tx('verMazosC',M.length):tx('verMazos',M.length); $('inivermz').hidden=cel&&M.length<=k;
    $('inimz').innerHTML=M.slice(0,k).map(m=>'<li class="imz'+(m.fijo?' fijo':'')+'"><div class="imzcol"><span class="imzdots" aria-hidden="true">'+String(m.col||'').split('').map(k=>'<i class="cd-'+k+'"></i>').join('')+'</span><span class="imzesp"></span>'+(m.fijo?'<span class="imzpin" title="'+esc(tx('mazoFijado'))+'">'+IPIN+'<span class="sr">'+esc(tx('mazoFijado'))+'</span></span>':'')+'</div><div class="imzt"><b>'+esc(m.nombre)+(m.fijo?'<span class="imzpin2" aria-hidden="true">'+IPIN+'</span>':'')+'</b></div>'
      +'<small>'+esc(m.n+' '+(LANG==='es'?'cartas':'cards')+' · '+tx('editadoEl',fecha(m)))+'</small>'
      +'<div class="imzacc"><button type="button" class="imzab" data-id="'+esc(m.id)+'" aria-label="'+esc(tx('abrirMazoA',m.nombre))+'">'+esc(tx('abrir'))+'</button><button type="button" class="imzpdf" data-id="'+esc(m.id)+'" aria-label="'+esc(tx('pdfMazoA',m.nombre))+'">'+IPDF+'PDF</button></div>'
      +'<button type="button" class="imzfila" data-id="'+esc(m.id)+'" aria-label="'+esc(tx('abrirMazoA',m.nombre))+'"></button></li>').join('')
      +'<li class="imz imzmas"><button type="button" id="inimznuevo"><span aria-hidden="true">+</span>'+esc(tx('cargarOtro'))+'</button></li>';
  }
  // Buscaste hace poco
  $('inirec').hidden=!R.length;
  $('inirecl').innerHTML=R.slice(0,cel?4:6).map(x=>'<li><button type="button" class="ith" data-n="'+esc(x.n)+'" data-t="'+esc(x.t)+'" aria-label="'+esc(tx('buscarA',x.t))+'"><span class="ithimg"><img src="'+esc(imgNombre(x.n))+'" alt="" loading="lazy" decoding="async" onerror="this.remove()"></span><span class="ithn">'+(x.k!=null?'<i class="ithdot cd-'+(x.k.length>1?'M':x.k||'C')+'" aria-hidden="true"></i>':'')+esc(x.t)+'</span></button></li>').join('');
  // Tus cartas de prueba
  $('inicr').hidden=!C.length;
  (INICRU||[]).forEach(u=>URL.revokeObjectURL(u)); INICRU=[];
  $('inicrl').innerHTML=C.slice(0,cel?4:4).map(v=>{const u=URL.createObjectURL(v.img),n=v.datos&&v.datos.nombre||tx('crSinNombre'); INICRU.push(u);
      return '<li><button type="button" class="ith" data-cr="'+esc(v.id)+'" aria-label="'+esc(tx('abrirCrA',n))+'"><span class="ithimg"><img src="'+u+'" alt=""></span><span class="ithn">'+esc(n)+'</span></button></li>'}).join('')
    +'<li class="ithmas"><button type="button" class="ith" id="inicrnuevo"><span class="ithimg"><span aria-hidden="true">+</span></span><span class="ithn">'+esc(tx('crearOtra'))+'</span></button></li>';
}
let INICRU=[];
function irBuscar(n,t){tab(0); $('tab0').focus({preventScroll:true}); $('q').value=t||n; const b=document.querySelector('#recientes button[data-n="'+CSS.escape(n)+'"]'); if(b)b.click(); else $('go').click(); scrollTo({top:0})}
$('iniform').onsubmit=e=>{e.preventDefault(); const v=$('iq').value.trim(); if(!v){$('iq').focus(); return} ACT++; tab(0); $('q').value=v; $('qx').hidden=false; $('go').click(); scrollTo({top:0})};
$('inidesc').onclick=()=>abrirDesc();
$('iniprueba').onclick=e=>{const b=e.target.closest('button[data-n]'); if(b)irBuscar(b.dataset.n,b.dataset.t)};
$('inirecl').onclick=e=>{const b=e.target.closest('button[data-n]'); if(b)irBuscar(b.dataset.n,b.dataset.t)};
$('iniborrar').onclick=()=>{LS.set('mtg-recientes','[]'); pintarRecientes(); pintarInicio()};
$('iniqh').onclick=async()=>{INIQH=!INIQH; await pintarInicio(); if(INIQH){scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'}); $('init').setAttribute('tabindex','-1'); $('init').focus({preventScroll:true})}};
$('inivermz').onclick=()=>{tab(1); plegarLista(false); scrollTo({top:0})};
$('inivercr').onclick=()=>{tab(2); scrollTo({top:0})};
document.querySelectorAll('#ini [data-ir]').forEach(b=>b.onclick=()=>{if(b.dataset.ir==='0'){$('iq').focus(); return} tab(+b.dataset.ir); $(PEST[b.dataset.ir]).focus({preventScroll:true}); scrollTo({top:0}); if(b.dataset.ir==='1')plegarLista(false)});
function abrirMazoIni(id,pdf){
  tab(1); scrollTo({top:0}); plegarLista(false); const b=$('mazolista').querySelector('.mazoabrir[data-id="'+CSS.escape(id)+'"]'); if(!b)return; b.click();
  if(pdf){let k=0; const t=setInterval(()=>{k++; if(TL&&TL.length&&!$('dpdfbtn').closest('[hidden]')){clearInterval(t); if($('dpdf').hidden)$('dpdfbtn').click(); $('dpdf').scrollIntoView({block:'start'})} else if(k>80)clearInterval(t)},250)}
}
$('inimz').onclick=e=>{const b=e.target.closest('button'); if(!b)return; if(b.id==='inimznuevo'){tab(1); plegarLista(false); scrollTo({top:0}); setTimeout(()=>$('deck').focus(),50); return}
  abrirMazoIni(b.dataset.id,b.classList.contains('imzpdf'))};
$('inicrl').onclick=async e=>{const b=e.target.closest('button'); if(!b)return; tab(2); scrollTo({top:0}); if(b.id==='inicrnuevo')return;
  if(!await cargarCreador())return; let k=0; while(!CRL.length&&k<40){await new Promise(r=>setTimeout(r,100)); k++} await new Promise(r=>setTimeout(r,300));
  const v=CRL.find(x=>x.id===b.dataset.cr); if(v)await abrirEnCr(v)};
document.querySelector('.pie').appendChild($('iniqhw'));

