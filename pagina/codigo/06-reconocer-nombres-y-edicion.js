/* ---- lectura mejorada de la imagen ---- */
const norm=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function lev(a,b){const m=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=m[0];m[0]=i;for(let j=1;j<=b.length;j++){const t=m[j];m[j]=Math.min(m[j]+1,m[j-1]+1,p+(a[i-1]===b[j-1]?0:1));p=t}}return m[b.length]}
const nk=t=>norm(t).replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const simK=(a,b)=>{a=nk(a);b=nk(b);return 1-lev(a,b)/Math.max(a.length,b.length,1)};
// Parecido entre lo leído y un nombre, tolerando basura a los lados: se prueba cada tramo de palabras seguidas.
// Los nombres muy cortos (Isla, Swamp) tienen que leerse casi enteros para no confundirse con ruido.
// Si el tramo que coincide es una parte chica de lo leído (p. ej. «Human» dentro de «Legendary Creature — Human Knight»), baja la nota.
function simV(txt,n){
  const w=txt.split(' ').slice(0,12),L=nk(n).replace(/ /g,'').length,T=nk(txt).replace(/ /g,'').length||1; let b=0;
  for(let i=0;i<w.length;i++)for(let j=i+1;j<=w.length;j++){const s=w.slice(i,j).join(' '),l=nk(s).replace(/ /g,'').length; if(l<3)continue;
    const cub=Math.min(1,l/T); b=Math.max(b,simK(s,n)-Math.max(0,.5-cub)*1.2)}
  return L<6&&b<.99?b-.25:b;
}
function otsu(g){
  const h=new Array(256).fill(0); for(const v of g)h[v]++;
  let sum=0; for(let i=0;i<256;i++)sum+=i*h[i];
  let wB=0,sB=0,mx=0,th=128;
  for(let t=0;t<256;t++){wB+=h[t]; if(!wB)continue; const wF=g.length-wB; if(!wF)break; sB+=t*h[t]; const mB=sB/wB,mF=(sum-sB)/wF,v=wB*wF*(mB-mF)**2; if(v>mx){mx=v;th=t}}
  return th;
}
function strip(im,x,y,w,h,bin){
  const W=im.naturalWidth||im.width,H=im.naturalHeight||im.height,k=Math.min(4,1400/(W*w)),cv=document.createElement('canvas');
  cv.width=Math.round(W*w*k); cv.height=Math.round(H*h*k);
  const g=cv.getContext('2d',{willReadFrequently:true}); g.imageSmoothingQuality='high'; g.drawImage(im,W*x,H*y,W*w,H*h,0,0,cv.width,cv.height);
  const d=g.getImageData(0,0,cv.width,cv.height),px=d.data,L=new Uint8Array(cv.width*cv.height);
  for(let i=0;i<L.length;i++)L[i]=.3*px[i*4]+.59*px[i*4+1]+.11*px[i*4+2];
  const th=otsu(L); let dark=0; for(const v of L)if(v<=th)dark++;
  const inv=dark>L.length/2;
  for(let i=0;i<L.length;i++){let v=bin?(L[i]<=th?0:255):L[i]; if(inv)v=255-v; px[i*4]=px[i*4+1]=px[i*4+2]=v}
  g.putImageData(d,0,0); return cv;
}
/* Con el índice local cargado, los candidatos salen de ahí: trigramas para preseleccionar y el parecido tolerante para ordenar. */
let TRI=null;
const trigr=k=>{const s=' '+k+' ',g=new Set(); for(let i=0;i<s.length-2;i++)g.add(s.substr(i,3)); return g};
function candLocales(txt){
  const L=typeof nombresLocales==='function'&&nombresLocales(); if(!L)return null;
  if(!TRI||TRI.n!==L.length){const m=new Map(); L.forEach((x,i)=>{for(const g of trigr(nk(x.t)))(m.get(g)||m.set(g,[]).get(g)).push(i)}); TRI={n:L.length,m,c:new Uint16Array(L.length)}}
  const c=TRI.c,toc=[]; for(const g of trigr(nk(txt))){const l=TRI.m.get(g); if(l)for(const i of l){if(!c[i])toc.push(i); c[i]++}}
  const top=toc.sort((a,b)=>c[b]-c[a]).slice(0,40); for(const i of toc)c[i]=0;
  const out=new Map(); for(const i of top){const x=L[i],v=simV(txt,x.t)-(x.t===x.n?0:.003);   // a igual parecido, gana la carta que se llama así («Lightning Bolt» también es la segunda cara de otra)
    if(!out.has(x.n)||out.get(x.n)<v)out.set(x.n,v)}
  return out;
}
async function names(txt){
  const loc=candLocales(txt); if(loc)return loc;   // con el índice local no hace falta preguntar a Scryfall
  const out=new Map(),add=(n,pn)=>{const v=Math.max(simV(txt,n),pn?simV(txt,pn):0); if(!out.has(n)||out.get(n)<v)out.set(n,v)};
  try{add(fname(await api('/cards/named?fuzzy='+encodeURIComponent(txt))))}catch(e){}
  const lw=txt.split(' ').sort((a,b)=>b.length-a.length)[0];
  if(Math.max(0,...out.values())<.9&&lw&&lw.length>=4)
    try{const r=await api('/cards/search?unique=cards&include_multilingual=true&q='+encodeURIComponent('lang:any "'+lw+'"')); r.data.slice(0,60).forEach(c=>add(fname(c),c.printed_name))}catch(e){}
  return out;
}
function hash(im,x,y,w,h){
  const cv=document.createElement('canvas'); cv.width=9; cv.height=8;
  const g=cv.getContext('2d',{willReadFrequently:true}),W=im.naturalWidth,H=im.naturalHeight; g.drawImage(im,W*x,H*y,W*w,H*h,0,0,9,8);
  const d=g.getImageData(0,0,9,8).data,b=[];
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){const i=(r*9+c)*4,j=i+4; b.push(d[i]+d[i+1]+d[i+2]>d[j]+d[j+1]+d[j+2]?1:0)}
  return b;
}
const ham=(a,b)=>a.reduce((s,v,i)=>s+(v!==b[i]),0);
const ART=[.08,.11,.84,.42],ALL=[0,0,1,1];
const chica=u=>u&&u.replace('/normal/','/small/');   // la huella es de 9×8: la imagen chica alcanza y pesa mucho menos
const dist=(u,h,box)=>load(chica(u)).then(i=>ham(h,hash(i,...box))).catch(()=>99);
const closest=async(list,h,box)=>{const d=await Promise.all(list.map(c=>dist(img0(c),h,box))),m=Math.min(...d);return m>=99?-1:d.indexOf(m)};
/* Huella más fina para distinguir ediciones con la misma ilustración: la zona reducida a w×h en color, con media 0 y desvío 1. */
function firma(im,[x,y,w,h],cw,ch){
  const W=im.naturalWidth||im.width,H=im.naturalHeight||im.height,a=document.createElement('canvas'); let pw=Math.round(W*w),ph=Math.round(H*h);
  a.width=Math.min(pw,cw*4); a.height=Math.min(ph,ch*4); const q=a.getContext('2d'); q.imageSmoothingQuality='high'; q.drawImage(im,W*x,H*y,W*w,H*h,0,0,a.width,a.height);
  const b=document.createElement('canvas'); b.width=cw; b.height=ch; const g=b.getContext('2d',{willReadFrequently:true}); g.imageSmoothingQuality='high'; g.drawImage(a,0,0,cw,ch);
  const d=g.getImageData(0,0,cw,ch).data,v=new Float32Array(cw*ch*3);
  for(let c=0;c<3;c++){let m=0,s=0; for(let i=0;i<cw*ch;i++)m+=d[i*4+c]; m/=cw*ch; for(let i=0;i<cw*ch;i++)s+=(d[i*4+c]-m)**2; s=Math.sqrt(s/(cw*ch))||1; for(let i=0;i<cw*ch;i++)v[i*3+c]=(d[i*4+c]-m)/s}
  return v}
const parecido=(a,b)=>{let s=0; for(let i=0;i<a.length;i++)s+=a[i]*b[i]; return s/a.length};
const SIMB=[.79,.545,.16,.075],BORDE=[0,0,1,.13],PIE=[0,.9,1,.1];
async function bestPrint(name,url){
  try{
    const me=await load(url),r=await allPrints({name}); let P=r.all.filter(img0);
    try{const pap=new Set((await tqImpresiones(name)).map(c=>c.set+'|'+c.collector_number)),Q=P.filter(c=>pap.has(c.set+'|'+c.collector_number)); if(Q.length)P=Q}catch(e){}   // una foto es de una carta de papel: fuera las que solo existen en Magic Online o Arena
    if(P.length<2)return P[0]||null;
    const pun=async(L,f)=>{const R=[]; for(let i=0;i<L.length;i+=12)R.push(...await Promise.all(L.slice(i,i+12).map(async c=>{try{return [c,await f(c)]}catch(e){return [c,-9]}}))); return R.sort((a,b)=>b[1]-a[1])};
    // 1. La ilustración, entre todas las que tiene la carta
    const G=new Map(); for(const c of P){const k=iluDe(c)||c.id; if(!G.has(k))G.set(k,[]); G.get(k).push(c)}
    const mA=firma(me,ART,16,11),ilus=await pun([...G.values()].map(l=>l[0]).slice(0,90),async c=>parecido(mA,firma(await load(chica(img0(c))),ART,16,11))); if(!ilus.length||ilus[0][1]<-1)return null;
    let grp=G.get(iluDe(ilus[0][0])||ilus[0][0].id); if(SETL){const s=grp.filter(c=>c.set.toUpperCase()===SETL.toUpperCase()); if(s.length)grp=s} if(grp.length<2)return grp[0];
    // 2. Entre las ediciones con esa ilustración: la carta entera (marco, borde y colores)
    const mT=firma(me,ALL,24,34),mB=firma(me,BORDE,32,6),todo=await pun(grp.slice(0,90),async c=>{const i=await load(chica(img0(c))); return parecido(mT,firma(i,ALL,24,34))+.5*parecido(mB,firma(i,BORDE,32,6))});
    // 3. Las más parecidas, de cerca: el símbolo de edición, con un margen por si la foto quedó corrida
    const fin=todo.filter(x=>x[1]>todo[0][1]-.14).slice(0,14); if(fin.length<2)return fin[0][0];
    const mS=[]; for(const dx of [-.014,0,.014])for(const dy of [-.01,0,.01])mS.push(firma(me,[SIMB[0]+dx,SIMB[1]+dy,SIMB[2],SIMB[3]],20,13));
    const res=await pun(fin.map(x=>x[0]),async c=>{const i=await load(img0(c)),s=firma(i,SIMB,20,13); return Math.max(...mS.map(m=>parecido(m,s)))*1.2+fin.find(x=>x[0]===c)[1]*1.6});
    return res[0][0];
  }catch(e){return null}
}

