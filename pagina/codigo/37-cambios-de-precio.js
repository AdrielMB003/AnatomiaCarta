/* ---- Cambios de precio de mi colección ----
   Cada vez que se renuevan los precios (a lo sumo una vez por día) se guarda una foto: el precio en dólares de cada carta de la colección.
   Las fotos van en IndexedDB (mtg-historial), no en localStorage, para no quitarle lugar a la colección.
   Siempre se comparan las cartas que se tienen hoy: sumar o quitar cartas no cuenta como suba ni como baja.
   En pesos se usa el dólar de hoy para las dos fechas: así se ve lo que cambió la carta y no lo que cambió el dólar. */
const HIST={db:null,F:null,rango:30,
  abrir(){return this.db||(this.db=new Promise(ok=>{try{const r=indexedDB.open('mtg-historial',1); r.onupgradeneeded=()=>r.result.createObjectStore('f',{keyPath:'d'}); r.onsuccess=()=>ok(r.result); r.onerror=()=>ok(null)}catch(e){ok(null)}}))},
  async leer(){if(this.F)return this.F; const d=await this.abrir(); const F=!d?[]:await new Promise(ok=>{try{const q=d.transaction('f').objectStore('f').getAll(); q.onsuccess=()=>ok(q.result||[]); q.onerror=()=>ok([])}catch(e){ok([])}}); return this.F=this.F||F.filter(f=>f&&/^\d{4}-\d\d-\d\d$/.test(f.d)&&f.p).sort((a,b)=>a.d<b.d?-1:1)},
  async guardar(pon,saca=[]){const d=await this.abrir(); if(!d)return false; return new Promise(ok=>{try{const t=d.transaction('f','readwrite'),o=t.objectStore('f'); pon.forEach(f=>o.put(f)); saca.forEach(k=>o.delete(k)); t.oncomplete=()=>ok(true); t.onerror=t.onabort=()=>ok(false)}catch(e){ok(false)}})}};
const histK=x=>x.set+'|'+x.num+(x.foil?'|f':''),histDia=t=>{const d=new Date(t); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')},histT=d=>new Date(d+'T12:00:00').getTime();
// Del último mes se guardan todas; hasta un año, una por semana; después, una por mes
function histSobran(F,hoy){const v=new Set(),s=[]; F.forEach((f,i)=>{const e=(histT(hoy)-histT(f.d))/864e5; if(e<=31||!i)return; const k=e<=366?'s'+Math.floor(histT(f.d)/6048e5):'m'+f.d.slice(0,7); v.has(k)?s.push(f.d):v.add(k)}); return s}
async function histFoto(){   // los precios tienen la fecha en que se pidieron (COL.t)
  if(!COL.L.length||!COL.t)return; const F=await HIST.leer(),d=histDia(COL.t),ya=F.find(f=>f.d===d),p=ya?{...ya.p}:{}; let n=0;
  for(const x of COL.L){const k=histK(x),v=Math.round(colPrecio(x)*100); if(v>0&&p[k]!==v){if(ya&&p[k])continue; p[k]=v; n++}} if(!n)return;
  const f={d,p},R=F.filter(x=>x.d!==d).concat(f).sort((a,b)=>a.d<b.d?-1:1),s=histSobran(R,d); HIST.F=R.filter(x=>!s.includes(x.d)); await HIST.guardar([f],s); histPintar()}
// Compara hoy con la foto más cercana a hace «dias» (0: con la primera). La carta que entró después se compara con su primer precio guardado
function histCuenta(F,dias){
  if(!F.length)return null; const fin=F[F.length-1],des=histT(fin.d)-dias*864e5,lejos=f=>Math.abs(histT(f.d)-des),i0=dias?F.reduce((m,f,i)=>i<F.length-1&&lejos(f)<lejos(F[m])?i:m,0):0,T=F.slice(i0),G=new Map();
  for(const x of COL.L){const k=histK(x),v=colPrecio(x); if(!v)continue; const g=G.get(k); if(g)g.q+=x.q; else G.set(k,{x,k,q:x.q,hoy:v})}
  const C=[]; let hoy=0,antes=0; for(const g of G.values()){const f=T.find(f=>f.p[g.k]); g.de=f?f.d:fin.d; g.antes=f?f.p[g.k]/100:g.hoy; g.dif=g.hoy-g.antes; hoy+=g.q*g.hoy; antes+=g.q*g.antes; C.push(g)}
  const P=T.map((f,i)=>({d:f.d,v:C.reduce((a,g)=>{let v=null; if(i===T.length-1)v=g.hoy; else for(let j=i;j>=0&&v===null;j--)if(T[j].p[g.k])v=T[j].p[g.k]/100; return a+g.q*(v===null?g.antes:v)},0)}));
  const M=C.filter(g=>Math.abs(g.dif)>=.05).sort((a,b)=>Math.abs(b.dif*b.q)-Math.abs(a.dif*a.q)); return {de:T[0].d,a:fin.d,n:T.length,hoy,antes,dif:hoy-antes,P,sube:M.filter(g=>g.dif>0),baja:M.filter(g=>g.dif<0)}}
const histFecha=d=>new Date(d+'T12:00:00').toLocaleDateString(LANG==='es'?'es-AR':'en',{day:'numeric',month:'short',...(d.slice(0,4)!==String(new Date().getFullYear())?{year:'numeric'}:{})}),
  histDif=v=>(v>0?'+':v<0?'−':'')+plata(Math.abs(v)),histPct=(a,b)=>{const p=a?100*(b-a)/a:0; return (p>0?'+':p<0?'−':'')+numE(Math.abs(p),Math.abs(p)<10?1:0)+' %'},histNada=v=>Math.abs(v)<.05,histCl=v=>histNada(v)?'':v>0?' sube':' baja';
async function histPintar(){
  const B=$('colhist'),F=await HIST.leer(); if(!COL.L.length||!F.length){B.hidden=true; return} const H=histCuenta(F,HIST.rango); B.hidden=false; B.className='colhist'+(H.n>1?histCl(H.dif):'');
  $('colhistt').innerHTML=H.n<2?esc(tx('hiEmp')):histNada(H.dif)?esc(tx('hiIgual',histFecha(H.de))):'<b>'+esc(histDif(H.dif))+'</b> '+esc(tx('hiDesde',histFecha(H.de))); $('colhistv').hidden=H.n<2; if($('histdlg').open)histVer()}
function histLinea(P){   // la línea del valor: una sola serie, con el primero y el último rotulados
  const W=340,A=110,v=P.map(p=>p.v),mi=Math.min(...v),ma=Math.max(...v),t0=histT(P[0].d),t1=histT(P[P.length-1].d)||t0+1,X=p=>8+(W-16)*(histT(p.d)-t0)/((t1-t0)||1),Y=p=>ma-mi<.01?A/2:12+(A-24)*(ma-p.v)/(ma-mi),d=P.map((p,i)=>(i?'L':'M')+X(p).toFixed(1)+' '+Y(p).toFixed(1)).join(''),u=P[P.length-1];
  return '<svg viewBox="0 0 '+W+' '+A+'" role="img" aria-label="'+esc(tx('hiGraf',histFecha(P[0].d),plata(P[0].v),histFecha(u.d),plata(u.v)))+'"><path d="M8 '+Y(P[0]).toFixed(1)+'H'+(W-8)+'" class="hib"/><path d="'+d+'" class="hil"/><circle cx="'+X(u).toFixed(1)+'" cy="'+Y(u).toFixed(1)+'" r="5" class="hip"/></svg><div class="hiejes"><span>'+esc(histFecha(P[0].d))+'<b>'+esc(plata(P[0].v))+'</b></span><span>'+esc(histFecha(u.d))+'<b>'+esc(plata(u.v))+'</b></span></div>'}
const histFila=(g,de)=>'<li><button type="button" data-n="'+esc(g.x.n)+'" data-t="'+esc(g.x.v)+'">'+(g.x.img?'<img src="'+esc(g.x.img)+'" alt="" width="40" height="56" loading="lazy">':'<span class="tqsi"></span>')+'<span class="him"><b>'+esc(g.x.v.split(' // ')[0])+'</b><small>'+esc(plata(g.antes)+' → '+plata(g.hoy)+(g.q>1?' · ×'+g.q:'')+(g.x.foil?' · foil':''))+'</small>'+(g.de!==de?'<small>'+esc(tx('hiDesdeC',histFecha(g.de)))+'</small>':'')+'</span><span class="hid'+histCl(g.dif)+'"><b>'+esc(histDif(g.dif*g.q))+'</b><small>'+esc(histPct(g.antes,g.hoy))+'</small></span></button></li>';
async function histVer(){
  const F=await HIST.leer(),H=histCuenta(F,HIST.rango); if(!H)return; document.querySelectorAll('#hirango button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.r===HIST.rango)));
  const todo=(t,L,c)=>L.length?'<h3 class="'+c+'">'+esc(tx(t,L.length))+'</h3><ul class="hilis">'+L.slice(0,HIST[c]?100:5).map(g=>histFila(g,H.de)).join('')+'</ul>'+(L.length>5&&!HIST[c]?'<button type="button" class="lnk himas" data-c="'+c+'">'+esc(tx('hiMas',Math.min(100,L.length)))+'</button>':''):'';
  $('hicab').innerHTML='<b class="hitot'+histCl(H.dif)+'">'+esc(histNada(H.dif)?tx('hiSin'):histDif(H.dif))+'</b><p>'+esc((histNada(H.dif)?'':histPct(H.antes,H.hoy)+' · ')+tx('hiDesde',histFecha(H.de)))+'</p>';
  $('hicue').innerHTML=(H.P.length>2?histLinea(H.P):'')+todo('hiSube',H.sube,'sube')+todo('hiBaja',H.baja,'baja')+(!H.sube.length&&!H.baja.length?'<p class="hinada">'+esc(tx('hiNada'))+'</p>':'')+'<p class="tag">'+esc(tx(tasa()?'hiNotaP':'hiNota'))+'</p>'}
$('colhistv').onclick=()=>{medirUso('cambios-precio'); HIST.sube=HIST.baja=false; $('histdlg').showModal(); histVer(); $('histdlg').querySelector('.colic').scrollTop=0};
$('histx').onclick=()=>$('histdlg').close(); $('histdlg').addEventListener('click',e=>{if(e.target===$('histdlg')){$('histdlg').close(); return} const r=e.target.closest('#hirango button'),m=e.target.closest('.himas'),c=e.target.closest('.hilis button');
  if(r){HIST.rango=+r.dataset.r; histPintar()} else if(m){HIST[m.dataset.c]=true; histVer()} else if(c){$('histdlg').close(); tab(0); $('q').value=c.dataset.t; search(c.dataset.n); scrollTo({top:0})}});
// Los precios se renuevan aunque no se abra la colección, así el historial no depende de eso. Un rato después de entrar, y no con el ahorro de datos puesto
addEventListener('load',()=>{if(!COL.L.length)return; histFoto(); if(!(navigator.connection&&navigator.connection.saveData)&&Date.now()-COL.t>864e5)setTimeout(()=>{if(!document.hidden)colActualizar()},8000)});
