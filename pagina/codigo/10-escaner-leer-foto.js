/* ---- Lectura del nombre en fotos reales ----
   La foto casi nunca es solo la carta: hay mesa, folio e inclinación. Por eso se lee una franja a varias alturas y anchos,
   y decide quién da un nombre de carta que existe (Scryfall o el índice local). Las lecturas más seguras se consultan primero.
   Con la guía de la cámara se sabe dónde estaba el marco y se recorre solo la parte de arriba de ese marco. */
/* ---- Paso previo: encontrar la carta en la foto y enderezarla ----
   Se achica la foto a 480 px, se buscan bordes (Sobel) y rectas casi verticales y casi horizontales (Hough).
   De todas las combinaciones de dos verticales y dos horizontales gana la que forma un rectángulo con la proporción
   de una carta (88:63), con borde visible en sus cuatro lados y de buen tamaño. Después se corrige la perspectiva. */
let FOTODET=null,AREA=1;   // última detección (para depurar)
function detectarCarta(im){
  const W0=im.naturalWidth||im.width,H0=im.naturalHeight||im.height,s=480/Math.max(W0,H0),W=Math.round(W0*s),H=Math.round(H0*s);
  const cv=document.createElement('canvas'); cv.width=W; cv.height=H; const g=cv.getContext('2d',{willReadFrequently:true}); g.drawImage(im,0,0,W,H);
  const px=g.getImageData(0,0,W,H).data,N=W*H; let a=new Float32Array(N),b=new Float32Array(N);
  for(let i=0;i<N;i++)a[i]=.3*px[i*4]+.59*px[i*4+1]+.11*px[i*4+2];
  // Desenfoque 3×3 dos veces, separable (fila y después columna), con el borde repetido
  for(let k=0;k<2;k++){
    for(let y=0;y<H;y++){const o=y*W; for(let x=0;x<W;x++)b[o+x]=a[o+(x>0?x-1:0)]+a[o+x]+a[o+(x<W-1?x+1:x)]}
    for(let y=0;y<H;y++){const o=y*W,u=(y>0?y-1:0)*W,d=(y<H-1?y+1:y)*W; for(let x=0;x<W;x++)a[o+x]=(b[u+x]+b[o+x]+b[d+x])/9}
  }
  const gx=new Float32Array(N),gy=new Float32Array(N),m=new Float32Array(N);
  for(let y=0;y<H;y++){const u=(y>0?y-1:0)*W,o=y*W,d=(y<H-1?y+1:y)*W;
    for(let x=0;x<W;x++){const l=x>0?x-1:0,r=x<W-1?x+1:x,i=o+x;
      const g1=a[u+r]+2*a[o+r]+a[d+r]-a[u+l]-2*a[o+l]-a[d+l],g2=a[d+l]+2*a[d+x]+a[d+r]-a[u+l]-2*a[u+x]-a[u+r];
      gx[i]=g1; gy[i]=g2; m[i]=Math.sqrt(g1*g1+g2*g2)}}
  const th=Float32Array.from(m).sort()[Math.floor(N*.9)],E=new Uint8Array(N); for(let i=0;i<N;i++)E[i]=m[i]>th?1:0;
  const R=Math.ceil(Math.hypot(W,H))+1;
  function picos(vert){
    const angs=[]; for(let t=vert?-20:70;t<=(vert?20:110);t++)angs.push(t);
    const cs=angs.map(t=>Math.cos(t*Math.PI/180)),sn=angs.map(t=>Math.sin(t*Math.PI/180)),A=new Int32Array(angs.length*(2*R+1)),S=2*R+1;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x; if(!E[i]||(Math.abs(gx[i])>Math.abs(gy[i]))!==vert)continue;
      for(let k=0;k<angs.length;k++)A[k*S+Math.round(x*cs[k]+y*sn[k])+R]++}
    const out=[];
    for(let n=0;n<10;n++){let bi=0; for(let i=1;i<A.length;i++)if(A[i]>A[bi])bi=i; if(A[bi]<20)break;
      const k=Math.floor(bi/S),r=bi%S; out.push([angs[k],r-R]);
      for(let kk=Math.max(0,k-4);kk<=Math.min(angs.length-1,k+4);kk++)for(let rr=Math.max(0,r-10);rr<=Math.min(S-1,r+10);rr++)A[kk*S+rr]=0}
    return out;
  }
  const inter=(l1,l2)=>{const t1=l1[0]*Math.PI/180,t2=l2[0]*Math.PI/180,d=Math.cos(t1)*Math.sin(t2)-Math.sin(t1)*Math.cos(t2); if(Math.abs(d)<1e-6)return null;
    return [(l1[1]*Math.sin(t2)-l2[1]*Math.sin(t1))/d,(Math.cos(t1)*l2[1]-Math.cos(t2)*l1[1])/d]};
  const soporte=(P,Q)=>{let c=0; for(let i=0;i<40;i++){const x=Math.round(P[0]+(Q[0]-P[0])*(i+.5)/40),y=Math.round(P[1]+(Q[1]-P[1])*(i+.5)/40); let h=0;
    if(x>=1&&x<W-1&&y>=1&&y<H-1)for(let j=-1;j<=1&&!h;j++)for(let i2=-1;i2<=1;i2++)if(E[(y+j)*W+x+i2]){h=1;break} c+=h} return c/40};
  const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
  const Vl=picos(true),Hl=picos(false),todos=[];
  const xDe=l=>l[1]/Math.cos(l[0]*Math.PI/180);
  for(let i=0;i<Vl.length;i++)for(let j=i+1;j<Vl.length;j++){const [L,Rr]=[Vl[i],Vl[j]].sort((p,q)=>xDe(p)-xDe(q));
    for(let u=0;u<Hl.length;u++)for(let v=u+1;v<Hl.length;v++){const [T,B]=[Hl[u],Hl[v]].sort((p,q)=>p[1]-q[1]); if(Math.abs(L[0]-Rr[0])>8||Math.abs(T[0]-B[0])>8)continue;   // lados opuestos casi paralelos
      const q=[inter(L,T),inter(Rr,T),inter(Rr,B),inter(L,B)]; if(q.includes(null))continue;
      if(q.some(([x,y])=>x<-.05*W||x>1.05*W||y<-.05*H||y>1.05*H))continue;
      const w=(dist(q[0],q[1])+dist(q[3],q[2]))/2,h=(dist(q[0],q[3])+dist(q[1],q[2]))/2; if(w<.2*W||h<.2*H)continue;
      if(Math.max(dist(q[0],q[1]),dist(q[3],q[2]))>1.25*Math.min(dist(q[0],q[1]),dist(q[3],q[2]))||Math.max(dist(q[0],q[3]),dist(q[1],q[2]))>1.25*Math.min(dist(q[0],q[3]),dist(q[1],q[2])))continue;
      const asp=Math.max(w,h)/Math.min(w,h); if(asp<1.15||asp>1.7)continue;   // de pie o acostada
      const sp=q.map((p,k)=>soporte(p,q[(k+1)%4])); if(Math.min(...sp)<.35)continue;
      const sc=sp.reduce((x,y)=>x+y)/4-3*Math.abs(Math.log(asp/1.397))+AREA*w*h/(W*H)-(w>h?.3:0);   // acostada solo si no hay otra: el recuadro del arte también es apaisado
      todos.push({sc,q:q.map(([x,y])=>[x/s,y/s]),acostada:w>h})}}
  // Hasta tres candidatos bien distintos, del mejor al peor: la lectura del nombre decide cuál era la carta.
  todos.sort((p,q)=>q.sc-p.sc); const out=[],lejos=(p,q)=>p.q.some((c,i)=>Math.hypot(c[0]-q.q[i][0],c[1]-q.q[i][1])>.04*Math.max(W0,H0));
  for(const c of todos){if(out.every(o=>lejos(o,c)))out.push(c); if(out.length===3)break}
  return out;
}
// Homografía de un rectángulo w×h a los cuatro puntos q (sentido horario desde arriba a la izquierda).
function homografia(q,w,h){
  const src=[[0,0],[w,0],[w,h],[0,h]],A=[],bb=[];
  for(let i=0;i<4;i++){const [x,y]=src[i],[X,Y]=q[i]; A.push([x,y,1,0,0,0,-x*X,-y*X]); bb.push(X); A.push([0,0,0,x,y,1,-x*Y,-y*Y]); bb.push(Y)}
  for(let c=0;c<8;c++){let p=c; for(let r=c+1;r<8;r++)if(Math.abs(A[r][c])>Math.abs(A[p][c]))p=r; [A[c],A[p]]=[A[p],A[c]]; [bb[c],bb[p]]=[bb[p],bb[c]];
    for(let r=0;r<8;r++)if(r!==c){const f=A[r][c]/A[c][c]; for(let k=c;k<8;k++)A[r][k]-=f*A[c][k]; bb[r]-=f*bb[c]}}
  return bb.map((v,i)=>v/A[i][i]);
}
// Endereza la carta (o una parte de ella) a un lienzo de 760 px de ancho por carta (proporción 63:88).
// q: esquinas en píxeles de la foto, en orden horario desde arriba a la izquierda. zona: [x0,y0,x1,y1] en fracciones de la carta;
// puede salirse de la carta (p. ej. por abajo, si el borde detectado quedó algo corto).
function enderezar(im,q,zona=[0,0,1,1],escala=1){
  const CW=760*escala,CH=1061*escala,W0=im.naturalWidth||im.width,H0=im.naturalHeight||im.height,[zx0,zy0,zx1,zy1]=zona;
  const h=homografia(q,CW,CH),ap=(x,y)=>{const z=h[6]*x+h[7]*y+1; return [(h[0]*x+h[1]*y+h[2])/z,(h[3]*x+h[4]*y+h[5])/z]};
  const es=[[zx0,zy0],[zx1,zy0],[zx1,zy1],[zx0,zy1]].map(([x,y])=>ap(x*CW,y*CH)),xs=es.map(p=>p[0]),ys=es.map(p=>p[1]);
  const x0=Math.max(0,Math.floor(Math.min(...xs))-2),y0=Math.max(0,Math.floor(Math.min(...ys))-2),x1=Math.min(W0,Math.ceil(Math.max(...xs))+2),y1=Math.min(H0,Math.ceil(Math.max(...ys))+2);
  if(x1-x0<2||y1-y0<2)return null;
  const k=Math.min(1,1.3*CW/Math.max(1,Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1]))),sw=Math.max(2,Math.round((x1-x0)*k)),sh=Math.max(2,Math.round((y1-y0)*k));
  const sc=document.createElement('canvas'); sc.width=sw; sc.height=sh; const sg=sc.getContext('2d',{willReadFrequently:true}); sg.imageSmoothingQuality='high';
  sg.drawImage(im,x0,y0,x1-x0,y1-y0,0,0,sw,sh); const S=sg.getImageData(0,0,sw,sh).data;
  const OW=Math.round(CW*(zx1-zx0)),OH=Math.round(CH*(zy1-zy0)),out=document.createElement('canvas'); out.width=OW; out.height=OH;
  const og=out.getContext('2d'),O=og.createImageData(OW,OH),D=O.data;
  // A lo largo de cada fila, numeradores y denominador de la homografía cambian en una cantidad fija: se suman, sin crear arreglos por píxel
  for(let y=0;y<OH;y++){const Y=zy0*CH+y,X0=zx0*CW; let nu=h[0]*X0+h[1]*Y+h[2],nv=h[3]*X0+h[4]*Y+h[5],z=h[6]*X0+h[7]*Y+1;
   for(let x=0;x<OW;x++,nu+=h[0],nv+=h[3],z+=h[6]){const u=(nu/z-x0)*k,v=(nv/z-y0)*k,o=(y*OW+x)*4;
    const iu=Math.min(sw-2,Math.max(0,Math.floor(u))),iv=Math.min(sh-2,Math.max(0,Math.floor(v))),fu=Math.min(1,Math.max(0,u-iu)),fv=Math.min(1,Math.max(0,v-iv));
    for(let c=0;c<3;c++){const p=(iv*sw+iu)*4+c; D[o+c]=(S[p]*(1-fu)+S[p+4]*fu)*(1-fv)+(S[p+sw*4]*(1-fu)+S[p+sw*4+4]*fu)*fv} D[o+3]=255}}
  og.putImageData(O,0,0); out.q=q; return out;
}
// Orientación de un candidato: de pie (o acostada hacia un lado) y, como segunda opción, al revés.
const girar=(q,n)=>q.map((_,i)=>q[(i+n)%4]);
const vistaDe=(im,d,otra)=>()=>enderezar(im,girar(d.q,(d.acostada?3:0)+(otra?2:0)));
/* ---- Línea de colección (abajo a la izquierda): número, set e idioma, p. ej. «R 0428 · LTR • EN» o «262/274 · BFZ • SP» ----
   Con eso se pide a Scryfall la impresión exacta (y en su idioma). Si el nombre no se pudo leer, es la última oportunidad. */
const IDI={CN:'en',EM:'en',EH:'en',FN:'en',EW:'en','5P':'es',EN:'en',SP:'es',ES:'es',FR:'fr',DE:'de',IT:'it',PT:'pt',JP:'ja',JA:'ja',RU:'ru',KO:'ko',CS:'zhs',CT:'zht'};
function leerLinea(t){
  const T=' '+t.toUpperCase().replace(/[\r\n|]+/g,' ')+' ';
  // set e idioma: «LTR • EN», «HOB*SP», «TMT ★ EN» (el separador suele leerse como cualquier signo o letra)
  const A=[...T.matchAll(/(?<=[^A-Z0-9])([A-Z0-9]{2,5}) ?([^ ]{0,2}) ?(EN|EM|EH|FN|EW|CN|SP|5P|ES|FR|DE|IT|PT|JP|JA|RU|KO|CS|CT)(?=[^A-Z])/g)].filter(m=>!/^\d+$/.test(m[1]));
  const pa=m=>(m[1].length>=3?2:0)+(m[2]?1:0); let a=null; for(const m of A)if(!a||pa(m)>=pa(a))a=m; if(a)a=[a[0],a[1],a[3]];
  const set=a&&!/^\d+$/.test(a[1])?a[1]:null,lang=a?IDI[a[2]]||'en':null;
  // número: «262/274», «R 0428», «T 0009» (ficha), o un grupo suelto de 3 o 4 cifras
  const dig=x=>x.replace(/[OQD]/g,'0').replace(/[IL]/g,'1');
  let n=T.match(/[^0-9](\d{1,4}) ?\/ ?\d{2,4}[^0-9]/),tk=false;
  if(n)n=n[1]; else{const m=T.match(/[^A-Z0-9]([A-Z]) ?([0-9OQDIL]{4})[^A-Z0-9]/)||T.match(/[^A-Z0-9]([CURMLSTPBH]) ?([0-9OQDIL]{3})[^A-Z0-9]/); if(m&&/\d/.test(m[2])){n=dig(m[2]); tk=m[1]==='T'||m[1]==='H'} else{const g=T.match(/[^0-9](\d{3,4})[^0-9]/); if(g)n=g[1]}}
  if(!n||!/^\d+$/.test(n))return null;
  return {set:set&&(tk?'T':'')+set,num:String(+n),lang};
}
const CONF={O:'C0',C:'O',0:'O',S:'5',5:'S',I:'1L',1:'IL',L:'1I',B:'8',8:'B',G:'C6',D:'0O'};
function variantes(s){const v=[s]; for(let i=0;i<s.length;i++)for(const r of CONF[s[i]]||'')v.push(s.slice(0,i)+r+s.slice(i+1)); return v.slice(0,6)}
async function porNumero1(set,e){
  const u='/cards/'+encodeURIComponent(set.toLowerCase())+'/'+encodeURIComponent(e.num);
  if(e.lang&&e.lang!=='en')try{return await api(u+'/'+e.lang)}catch(err){}
  try{return await api(u)}catch(err){return null}
}
async function porNumero(e){
  const tk=/^T/.test(e.set)&&e.set.length>3?'T':'',base=e.set.slice(tk.length);
  for(const v of variantes(base)){const c=await porNumero1(tk+v,e); if(c)return c}
  return null;
}
// Con el nombre ya leído alcanza con el número: entre sus impresiones se busca la de ese número
// (y, si hay varias, la de set más parecido a lo leído). Sin nombre, hace falta el set completo.
async function impresionPorLinea(e,nombre){
  if(e.set&&e.set.length>=3){const c=await porNumero(e); if(c&&(!nombre||fname(c)===nombre))return c}
  if(!nombre)return null;
  // Con el índice local están todas sus impresiones; si no, Scryfall busca por nombre y número (cn:), que es una lista corta.
  let P=[]; try{P=IX?(await allPrints({name:nombre})).all:(await api('/cards/search?unique=prints&include_extras=true&include_variations=true&q='+encodeURIComponent('!"'+nombre.replace(/"/g,'')+'" cn:'+e.num))).data}catch(err){}
  const L=P.filter(c=>+String(c.collector_number).replace(/\D/g,'')===+e.num); if(!L.length)return null;
  const pc=c=>e.set?simK(c.set.replace(/^t(?=...)/,''),e.set.replace(/^T/,'')):0, el=L.sort((x,y)=>pc(y)-pc(x))[0];
  if(L.length>1&&pc(el)<.5)return null;
  if(e.lang&&e.lang!==el.lang){const c=await porNumero({set:el.set,num:el.collector_number,lang:e.lang}); if(c)return c}
  return el;
}
// La franja de abajo de la carta se endereza aparte, desde el 78 % hasta bastante más allá del borde detectado,
// porque a veces el borde de abajo que se detectó es el del cuadro de texto y no el de la carta.
let SOLA=null,SETL=null;
function setDeLinea(t){const T=' '+t.toUpperCase().replace(/[\r\n|]+/g,' ')+' ',m=[...T.matchAll(/(?<=[^A-Z0-9])([A-Z][A-Z0-9]{2,4}) ?([^ A-Z0-9]{1,2}) ?(EN|SP|ES|FR|DE|IT|PT|JP|JA|RU|KO)(?=[^A-Z])/g)]; return m.length?m[m.length-1][1]:null}
async function leerColeccion(foto,carta,w,id,nombre){
  const B=carta&&carta.q&&enderezar(foto,carta.q,[-.04,.78,.62,1.22],2); if(!B)return null;   // al doble: la letra es muy chica
  try{
    await w.setParameters({tessedit_pageseg_mode:'6'});   // dos renglones
    for(const y of [.915,.945,.885,.975,1.005,1.035,1.065,1.095]){
      if(id!==run)return null;
      const tl=(await w.recognize(strip(B,0,(y-.78)/.44,1,.08/.44,1))).data.text,sl=setDeLinea(tl);  if(sl&&!SETL)SETL=sl; const e=leerLinea(tl); if(!e)continue;
      const c=await impresionPorLinea(e,nombre); if(c)return c;
      if(nombre&&!SOLA&&e.set&&e.set.length>=3){SOLA=await porNumero(e)}
    }
  }catch(err){}
  finally{await w.setParameters({tessedit_pageseg_mode:'7'}).catch(()=>{})}
  return null;
}
const yRango=(a,b,p)=>{const r=[]; for(let y=a;y<=b+1e-9;y+=p)r.push(+y.toFixed(3)); return r};
const PLAN_FOTO=[{x:.05,w:.80,h:.05,ys:yRango(.02,.29,.015)},{x:.03,w:.90,h:.06,ys:yRango(.02,.29,.02)}];
const PLAN_CARTA=[{x:.05,w:.78,h:.07,ys:yRango(0,.08,.01)},{x:.03,w:.90,h:.08,ys:yRango(0,.08,.016)}];
const mejorDe=S=>Math.max(0,...[...S.values()].map(o=>o.s));
let TXT=[];
async function leerNombre(pasos,w,id){
  const S=new Map(),vistos=new Set(),TODA={x:0,y:0,w:1,h:1};
  let im=null; TXT=[]; const sumar=async(t,cf)=>{TXT.push(t); for(const [n,sc] of await names(t)){const o=S.get(n)||{s:0,k:0}; if(sc>o.s){o.s=sc; o.im=im; o.c=cf} o.k++; S.set(n,o)}};
  for(const [fuente,r0,plan] of pasos){
    im=typeof fuente==='function'?fuente():fuente; const r=r0||TODA;   // las cartas enderezadas se calculan solo si hace falta
    for(const p of plan){
      const L=[];
      for(const y of p.ys){
        if(id!==run)return null;
        const x0=Math.max(0,r.x+r.w*p.x),y0=Math.max(0,r.y+r.h*y),x1=Math.min(1,r.x+r.w*(p.x+p.w)),y1=Math.min(1,r.y+r.h*(y+p.h)); if(x1-x0<.05||y1-y0<.005)continue;
        const d=(await w.recognize(strip(im,x0,y0,x1-x0,y1-y0,1))).data;
        const t=limpiar(d.text),k=nk(t); if(letras(t)<3||vistos.has(k))continue; vistos.add(k);
        if((d.confidence||0)>=60){await sumar(t,d.confidence); if(mejorDe(S)>=.9)return orden(S)}   // lectura bastante segura: se consulta en el momento
        else L.push({t,c:d.confidence||0});
      }
      L.sort((a,b)=>b.c-a.c);
      for(const {t,c} of L.slice(0,4)){if(id!==run)return null; await sumar(t,c); if(mejorDe(S)>=.9)return orden(S)}
      if(mejorDe(S)>=.8)return orden(S);
    }
    if(mejorDe(S)>=.72)return orden(S);   // una orientación o recorte ya dio un nombre: no hace falta seguir
  }
  return orden(S);
}
const orden=S=>{const R=[...S].map(([n,o])=>[n,Math.min(1,o.s+.02*(o.k-1))]).sort((a,b)=>b[1]-a[1]); R.im=R.length?S.get(R[0][0]).im:null; R.c=R.length?S.get(R[0][0]).c||0:0; return R};   // R.im: de dónde salió el nombre
const letras=t=>t.replace(/[^\p{L}]/gu,'').length;
const limpiar=t=>t.replace(/[^\p{L}\s,'’-]/gu,' ').replace(/\s+/g,' ').trim();
const FOTO=/^image\/(png|jpe?g|webp)$/;   // formatos aceptados: PNG, JPG, JPEG y WEBP
let curC=null;
async function urlDe(cv){const b=await new Promise(ok=>cv.toBlob(ok,'image/jpeg',.9)); if(!b)return cur; if(curC)URL.revokeObjectURL(curC); return curC=URL.createObjectURL(b)}
async function barrido(cv,w,id){
  await w.setParameters({tessedit_pageseg_mode:'11'});
  try{const d=(await w.recognize(strip(cv,0,0,1,1,0))).data; if(id!==run)return null;
    const L=(d.lines&&d.lines.length?d.lines.map(l=>[l.text,l.confidence]):d.text.split('\n').map(t=>[t,d.confidence])).map(([t,c])=>[limpiar(t),c]).filter(([t,c])=>letras(t)>=5&&c>=55);
    const L2=L.filter(([t])=>!/wizards|coast|viacom|illus/i.test(t)); let mejor=null;
    if(SETL){let N=[]; for(const v of variantes(SETL)){try{N=(await api('/cards/search?unique=cards&include_extras=true&q='+encodeURIComponent('e:'+v.toLowerCase()))).data.map(fname)}catch(e){} if(N.length)break}
      for(const [t] of L2)for(const n of N){const sc=Math.max(simV(t,n),...(n.includes(' // ')?n.split(' // ').map(f=>simV(t,f)):[])); if(sc>=.8&&(!mejor||sc>mejor[1]))mejor=[n,sc]}
      if(mejor)return mejor}
    for(const [t] of L2){for(const [n,sc] of await names(t))if(sc>=.9&&(!mejor||sc>mejor[1]))mejor=[n,sc]}
    return mejor;
  }catch(e){return null}finally{await w.setParameters({tessedit_pageseg_mode:'7'}).catch(()=>{})}
}
// sal: al escanear varias seguidas, a dónde va el resultado {carta(c, cómo se leyó), duda(nombres)}; sin él, se muestra en pantalla
async function leerFoto(f,guia,sal){medirUso('foto');
  if(!f)return; if(!sal)tab(0); const mostrar=sal?c=>sal.carta(c,FOTOAV):show,est=sal?()=>{}:estado,Q=sal?{}:$('q');
  // Algunos sistemas no informan el tipo de un .webp: en ese caso se mira la extensión.
  if(!(FOTO.test(f.type)||(!f.type&&/\.(png|jpe?g|webp)$/i.test(f.name||'')))){if(sal)return sal.duda([]); run++; FOTOAV=null; verRes(false); msg(''); estado('formato',{nombre:f.name||''}); return}
  const id=++run; const url=sal?sal.url:URL.createObjectURL(f); FOTOAV=null; if(!sal){if(cur)URL.revokeObjectURL(cur); cur=url; $('thumb').src=url; $('thumb').style.display='block'; $('slot').classList.add('foto'); verRes(false); $('sug').innerHTML=''; msg(''); estado('leyendo',{url,paso:2})}
  const paso3=()=>{if(!sal&&id===run&&ESTADO&&ESTADO.tipo==='leyendo'&&ESTADO.d.paso!==3)estado('leyendo',{url,paso:3})};
  try{
    // los nombres locales, si llegan a tiempo, ahorran las consultas a Scryfall; si tardan más de 1,5 s, esta foto consulta igual
    const [im,w]=await Promise.all([load(url),worker(),Promise.race([cargarNombres(),new Promise(r=>setTimeout(r,1500))])]);
    // Primero la carta enderezada (si se encontró); si no, el marco de la guía; por último, la foto entera.
    const dets=FOTODET=detectarCarta(im),pasos=[],W=im.naturalWidth,H=im.naturalHeight;
    // Una imagen con la proporción exacta de una carta (un escaneo o una captura recortada) es, casi seguro, la carta entera.
    if(!guia&&Math.abs(Math.log(H/W/1.397))<.03)dets.unshift({q:[[0,0],[W,0],[W,H],[0,H]],acostada:false});
    if(dets[0])pasos.push([vistaDe(im,dets[0]),null,PLAN_CARTA]);
    if(guia)pasos.push([im,guia,PLAN_CARTA]);
    for(const d of dets.slice(1))pasos.push([vistaDe(im,d),null,PLAN_CARTA]);
    if(dets[0])pasos.push([vistaDe(im,dets[0],true),null,PLAN_CARTA]);
    pasos.push([im,null,PLAN_FOTO]);
    const R=await leerNombre(pasos,w,id); if(!R)return; if(R.length&&R[0][1]<.8&&R.c<40)R[0][1]=Math.min(R[0][1],.7);
    if(id!==run)return;
    // La línea de colección se lee en la carta enderezada de donde salió el nombre (o en la primera candidata).
    const carta=R.length&&R[0][1]>=.72&&R.im&&R.im!==im?R.im:dets[0]?vistaDe(im,dets[0])():R.im&&R.im!==im?R.im:null; FOTODET={dets,usada:carta&&carta.q};
    if(!(R.length&&R[0][1]>=.72)&&carta){
      SOLA=null; SETL=null; paso3(); const c=await leerColeccion(im,carta,w,id,null); if(id!==run)return;
      if(c){const u=await urlDe(carta); Q.value=fname(c); FOTOAV={tipo:'solonum',url:u}; await mostrar(c,u,'',id); return}
    }
    if(R.length&&R[0][1]>=.72){
      const c0=await find(R[0][0]); paso3();
      const cn=carta?await leerColeccion(im,carta,w,id,fname(c0)):null; if(id!==run)return;
      const L=SOLA; SOLA=null;
      if(!(cn&&fname(cn)===fname(c0))&&L&&fname(L)!==fname(c0)){
        const nl=[L.name,L.flavor_name,L.printed_name,...(L.card_faces||[]).flatMap(f=>[f.name,f.flavor_name,f.printed_name])].filter(Boolean);
        const sL=Math.max(0,...TXT.flatMap(t=>nl.map(n=>simV(t,n))));
        if(R[0][1]<.9||R.c<60||sL>=R[0][1]-1e-6){const u=await urlDe(carta); Q.value=fname(L); FOTOAV={tipo:'solonum',url:u}; await mostrar(L,u,'',id); return}
      }
      if(cn&&fname(cn)===fname(c0)){const u=await urlDe(carta); Q.value=R[0][0]; FOTOAV={tipo:'num',url:u,p:Math.round(R[0][1]*100)}; await mostrar(cn,u,'',id); return}
      // Para comparar el arte y para el símbolo de doble cara sirve más la carta enderezada que la foto entera.
      const ver=carta?await urlDe(carta):url;
      const v=await bestPrint(fname(c0),ver); if(id!==run)return; Q.value=R[0][0];
      FOTOAV={tipo:'leido',url:ver,p:Math.round(R[0][1]*100),visual:!!v}; await mostrar(v||c0,ver,'',id);
    }else{
      if(dets[0]){let cv=vistaDe(im,dets[0])(),b=await barrido(cv,w,id); if(!b&&id===run){cv=vistaDe(im,dets[0],true)(); b=await barrido(cv,w,id)} if(id!==run)return;
        if(b){paso3(); const ver=await urlDe(cv); const v=await bestPrint(b[0],ver); if(id!==run)return; Q.value=b[0]; FOTOAV={tipo:'leido',url:ver,p:Math.round(b[1]*100),visual:!!v}; await mostrar(v||await find(b[0]),ver,'',id); return}}
      const sg=R.filter(r=>r[1]>=.45).slice(0,3); if(!sg.length)throw 0;
      if(sal)return sal.duda(sg.map(([n])=>n));
      const loc=carta?await urlDe(carta):url; if(id!==run)return;
      estado('duda',{url:loc,L:sg.map(([n])=>n)});
    }
  }catch(err){if(sal)return sal.duda([]); if(id===run){msg(''); estado('noleer',{url})}}
}
$('file').onchange=e=>{leerFoto(e.target.files[0]); e.target.value=''};
$('filecam').onclick=()=>worker().catch(()=>{}); $('filecam').onchange=e=>{leerFoto(e.target.files[0]); e.target.value=''};   // permite volver a elegir la misma foto
