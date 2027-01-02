/* En el mazo: cuántas cartas ya tiene y cuáles faltan (sin las tierras básicas; vale cualquier edición) */
function colFaltan(){const M=new Map(); TL.forEach(t=>{if(t.e.grupo!=='Mazo'||!t.c||esBasica(t))return; const n=fname(t.c),k=colK(n),o=M.get(k)||{n,v:nombreVisto(t.vista||t.c),q:0,usd:BARATO.get(n)||refUsd(t.c.prices||PRC.get(dkey(t.c.set,t.c.collector_number)))||0}; o.q+=t.e.q; M.set(k,o)});
  let pide=0,hay=0; const F=[]; for(const [k,o] of M){const h=Math.min(o.q,COL.L.reduce((a,x)=>a+(colK(x.n)===k?x.q:0),0)); pide+=o.q; hay+=h; if(o.q>h)F.push({...o,q:o.q-h})} return {pide,hay,F:F.sort((a,b)=>b.usd*b.q-a.usd*a.q)}}
function colMazo(){const B=$('colmazo'),listo=deckMsg&&deckMsg.t==='listo'; if(!TL.length||!listo||$('dcab').hidden){B.hidden=true; return}
  const {pide,hay,F}=colFaltan(); if(!pide){B.hidden=true; return} const f=pide-hay,p=F.reduce((a,x)=>a+x.usd*x.q,0),vac=!COL.L.length,des=COL.mazo===deckRun&&COL.antes; B.hidden=false; B.classList.toggle('vac',vac);
  B.querySelector('b').textContent=vac?tx('colM0'):f?tx('colMn',hay,pide):tx('colM1'); B.querySelector('small').textContent=vac?tx('colM0d'):f?tx('colMd',f,p?plata(p):'')+'. '+tx('colMb'):tx('colMb');
  $('colmf').hidden=!f; $('colmf').textContent=tx(vac?'busMzB':'colMv'); $('colms').textContent=tx(des?'tqDes':'colMs')}
$('colms').onclick=()=>{if(COL.mazo===deckRun&&COL.antes){COL.L=COL.antes; COL.antes=null; COL.mazo=0} else{COL.antes=colFoto(); COL.mazo=deckRun; TL.forEach(t=>{if(t.e.grupo==='Mazo'&&t.c&&!esBasica(t))colPoner({...t.c,name:t.c.name||fname(t.c),prices:t.c.prices||PRC.get(dkey(t.c.set,t.c.collector_number))||{}},{q:t.e.q,v:nombreVisto(t.vista||t.c)})}); colPersistir(); medirUso('coleccion-mazo')} colGuardar(); colCambio()};
$('colmf').onclick=()=>{const {F}=colFaltan(),p=F.reduce((a,x)=>a+x.usd*x.q,0),n=F.reduce((a,x)=>a+x.q,0); $('faltr').textContent=tx('faltR',n,p?plata(p):'');
  $('faltl').innerHTML=F.map(x=>'<li><span>'+x.q+'</span><button type="button" data-n="'+esc(x.n)+'">'+esc(x.v)+'</button><em>'+esc(x.usd?plata(x.usd*x.q):tx('sinPrecioT'))+'</em></li>').join(''); $('faltc').textContent=tx('faltCop'); $('faltb').textContent=tx('busFalt'); delete $('faltb').dataset.ya; $('faltdlg').showModal()};
$('faltl').onclick=e=>{const b=e.target.closest('button'); if(!b)return; $('faltdlg').close(); tab(0); search(b.dataset.n); scrollTo({top:0})}; $('faltx').onclick=()=>$('faltdlg').close();
$('faltc').onclick=async()=>{const ok=await copiarTexto(colFaltan().F.map(x=>x.q+' '+x.n).join('\n')); $('faltc').textContent=tx(ok?'faltOk':'tqNoCopia')};
$('faltb').onclick=()=>{const b=$('faltb'); if(b.dataset.ya){$('faltdlg').close(); BUS.aj=null; abrirBusco(); return} const m=mazos().find(x=>x.id===DECKID); [...colFaltan().F].reverse().forEach(x=>busSumar(x.n,x.v,x.q,m?m.nombre:'')); colPersistir(); medirUso('busco-mazo'); busCambio(); b.dataset.ya=1; b.textContent=tx('busVer')};
new MutationObserver(colFicha).observe($('fselt'),{childList:true,characterData:true,subtree:true});
const INI0=pintarInicio();
// Se abre en el Inicio, salvo que el enlace traiga una carta o un mazo. Al recargar, vuelve a la pestaña (y al mazo) que estaba abierta.
