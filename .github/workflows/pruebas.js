// Pruebas automáticas de «Anatomía de una Carta».
// Las corre «Publicar la página» en cada cambio, ANTES de publicar: si una falla, la página en línea no cambia.
//
//   node pruebas.js carpeta_del_sitio            corre las pruebas
//   node pruebas.js carpeta_del_sitio --grabar   vuelve a grabar las respuestas de Scryfall (pruebas_datos.json.gz)
//
// Las respuestas de Scryfall están grabadas, para que el resultado dependa solo de la página y no de internet.
// Si la página pide algo que no está grabado, se consulta en vivo; si esa consulta falla, la prueba queda como
// «no se pudo comprobar» y no impide publicar.
const fs=require('fs'),path=require('path'),http=require('http'),zlib=require('zlib');
const {chromium}=require('playwright-core');
const SITIO=path.resolve(process.argv[2]||'_site'),GRABAR=process.argv.includes('--grabar'),SOLO=(process.argv.find(a=>a.startsWith('--solo='))||'').slice(7);
const DATOS=path.join(__dirname,'pruebas_datos.json.gz'),FALLAS=path.resolve('pruebas_fallas');
let G={}; if(!GRABAR&&fs.existsSync(DATOS))G=JSON.parse(zlib.gunzipSync(fs.readFileSync(DATOS)));
const esperar=ms=>new Promise(r=>setTimeout(r,ms));
const exigir=(ok,m)=>{if(!ok)throw new Error(m)};

/* ---- Servidor con la página armada ---- */
const TIPOS={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon','.webmanifest':'application/manifest+json','.xml':'application/xml','.txt':'text/plain'};
const servidor=http.createServer((q,r)=>{let f; try{f=path.join(SITIO,path.normalize(decodeURIComponent(q.url.split('?')[0])))}catch(e){r.writeHead(400);return r.end()}
  if(!f.startsWith(SITIO)){r.writeHead(403);return r.end()} if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');
  if(!fs.existsSync(f)){r.writeHead(404);return r.end('no está')} r.writeHead(200,{'content-type':TIPOS[path.extname(f)]||'application/octet-stream','cache-control':'no-store'}); fs.createReadStream(f).pipe(r)});
let BASE='';

/* ---- Navegador ---- */
let nav,IMAGEN;   // IMAGEN: dibujo gris que reemplaza a las fotos de las cartas
async function abrirNavegador(){const o={args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']};
  if(process.env.HTTPS_PROXY)o.proxy={server:process.env.HTTPS_PROXY,bypass:'127.0.0.1,localhost'};
  if(process.env.NAVEGADOR)return chromium.launch({...o,executablePath:process.env.NAVEGADOR});
  try{return await chromium.launch({...o,channel:'chrome'})}catch(e){return chromium.launch(o)}}
const slim=j=>JSON.stringify(j,(k,v)=>['related_uris','purchase_uris','prints_search_uri','rulings_uri','set_uri','set_search_uri','scryfall_set_uri','multiverse_ids','artist_ids','preview','games_'].includes(k)?undefined:v);
async function red(c,E){
  await c.route(u=>u.hostname!=='127.0.0.1',ruta=>atender(ruta).catch(()=>{}));   // si la página se cierra con una consulta en camino, se ignora
  const atender=async ruta=>{const q=ruta.request(),u=new URL(q.url());
    if(/goatcounter|zgo\.at/.test(u.hostname))return ruta.abort();                    // las pruebas no cuentan como visitas
    if(/tesseract|traineddata/.test(u.href))return ruta.abort();                      // el lector de texto pesa varios MB y acá no se usa
    if(E.sinRed)return ruta.abort('internetdisconnected');
    if(/^(cards|c1)\.scryfall\.io$|^media\.wizards\.com$/.test(u.hostname))return ruta.fulfill({status:200,contentType:'image/jpeg',headers:{'access-control-allow-origin':'*'},body:IMAGEN});
    const k=q.method()+' '+u.href+(q.postData()?' '+q.postData():''),g=G[k];
    if(g&&!GRABAR)return ruta.fulfill({status:g.s,headers:{'content-type':g.t,'access-control-allow-origin':'*'},body:g.b64?Buffer.from(g.b,'base64'):g.b});
    let r; try{for(let i=0;;i++){r=await ruta.fetch({timeout:20000}); if((r.status()!==429&&r.status()<500)||i>1)break; await esperar(1500*(i+1))}
      if(r.status()===429||r.status()>=500)E.caidas.push(u.hostname+' respondió '+r.status())}
    catch(e){E.caidas.push(u.hostname+' no respondió'); return ruta.abort().catch(()=>{})}
    if(!GRABAR)E.nuevas.add(u.hostname+u.pathname);
    else{const t=r.headers()['content-type']||'',tx=/json|text|javascript|svg/.test(t),b=await r.body(); let s=tx?b.toString('utf8'):b.toString('base64'); if(/json/.test(t))s=slim(JSON.parse(s)); if(r.status()<500&&r.status()!==429)G[k]={s:r.status(),t,b:s,...(tx?{}:{b64:1})}}
    return ruta.fulfill({response:r}).catch(()=>{})}}
async function pagina(E,o={}){
  const cel=!!o.cel,c=await nav.newContext({viewport:cel?{width:390,height:844}:{width:1280,height:900},isMobile:cel,hasTouch:cel,locale:o.locale||'es-AR',colorScheme:o.oscuro?'dark':'light',serviceWorkers:o.sw?'allow':'block',acceptDownloads:true});
  E.ctx.push(c); await red(c,E); await c.addInitScript(m=>{try{if(!localStorage.getItem('mtg-moneda'))localStorage.setItem('mtg-moneda',m)}catch(e){}},JSON.stringify(o.moneda||{m:'usd'})); const p=await c.newPage(); E.p=p; p.setDefaultTimeout(12000); p.on('pageerror',e=>E.errores.push(e.message));
  await p.goto(BASE+(o.ruta||'')); await p.waitForFunction(()=>document.readyState==='complete'); await esperar(500); return p}
const buscar=async(p,t,nombre)=>{await p.locator('#tab1:visible, #navcel [data-t="0"]:visible').first().click(); await p.fill('#q',t); await p.press('#q','Enter'); await p.waitForFunction(n=>document.querySelector('#nm').textContent===n,nombre)};
const claro=m=>{const l=m.split('\n')[0],q=(m.match(/locator\('([^']+)'\)/)||[])[1]; return /Timeout/.test(l)?(/download/.test(l)?'No se descargó ningún archivo':/waitForFunction/.test(l)?'No apareció en la página lo que se esperaba':'No se pudo usar un elemento de la página'+(q?' ('+q+')':''))+' ['+l.slice(0,60)+']':l};
const texto=(p,s)=>p.locator(s).innerText();

/* ---- Pruebas ---- */
const PRUEBAS=[
['Archivos que no pueden faltar',async()=>{
  for(const f of ['index.html','medir.js','sw.js','manifest.webmanifest','favicon.ico','icono.svg','google856603ecab94a24e.html','indice_disenos.js','indice_nombres.js','traduccion_es.json'])exigir(fs.existsSync(path.join(SITIO,f)),'Falta el archivo '+f);
  const n=fs.statSync(path.join(SITIO,'index.html')).size; exigir(n>600000,'index.html pesa solo '+n+' bytes: parece incompleto')}],
['Inicio abre sin errores',async E=>{const p=await pagina(E); exigir(await p.locator('#ini').isVisible(),'No se ve el Inicio'); exigir(await p.locator('#initq').isVisible(),'No se ve la entrada al intercambio');
  const m=await p.evaluate(()=>[...document.querySelectorAll('[data-i],[data-ih]')].filter(e=>/undefined|\[object/.test(e.textContent)).map(e=>e.dataset.i||e.dataset.ih)); exigir(!m.length,'Textos rotos: '+m.join(', '))}],
['Textos completos en español y en inglés',async E=>{const p=await pagina(E); const r=await p.evaluate(()=>{const a=Object.keys(TX.es),b=Object.keys(TX.en),u=[...document.querySelectorAll('*')].flatMap(e=>['i','ih','ip','ia','it','ialt'].map(k=>e.dataset&&e.dataset[k]).filter(Boolean));
    return {en:a.filter(k=>!(k in TX.en)),es:b.filter(k=>!(k in TX.es)),no:[...new Set(u)].filter(k=>!(k in TX.es))}});
  exigir(!r.en.length,'Faltan en inglés: '+r.en.join(', ')); exigir(!r.es.length,'Faltan en español: '+r.es.join(', ')); exigir(!r.no.length,'La página usa textos que no existen: '+r.no.join(', '))}],
['Funciones que se pisan entre sí',async()=>{
  const h=fs.readFileSync(path.join(SITIO,'index.html'),'utf8'),js=[...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n'),n=[...js.matchAll(/^(?:async )?function\*? ([\w$]+)/gm)].map(m=>m[1]),rep=[...new Set(n.filter((x,i)=>n.indexOf(x)!==i))];
  exigir(!rep.length,'Hay dos funciones con el mismo nombre: '+rep.join(', '));
  const todos=new Set([...n,...[...js.matchAll(/^(?:const|let|var) ([\w$]+)/gm)].map(m=>m[1])]),m=[...fs.readFileSync(path.join(SITIO,'medir.js'),'utf8').matchAll(/window\.([\w$]+)\s*=(?!=)/g)].map(x=>x[1]).filter(x=>todos.has(x)); exigir(!m.length,'medir.js reemplaza funciones de la página: '+m.join(', '))}],
['Buscar una carta en español',async E=>{const p=await pagina(E); await buscar(p,'Relámpago','Relámpago'); exigir(/Lightning Bolt/.test(await texto(p,'#fen')),'No muestra el nombre en inglés');
  await p.waitForFunction(()=>/3 puntos de daño/.test(document.querySelector('.ftexto').innerText)); exigir(await p.locator('.lamina img').first().isVisible(),'No se ve la imagen de la carta')}],
...[false,true].map(cel=>['Ampliar la carta'+(cel?' en el celular':''),async E=>{const p=await pagina(E,{cel}); await buscar(p,'Relámpago','Relámpago'); await p.locator('#faces img').first().click({position:{x:100,y:200}}); await p.locator('#zcarta[open]').waitFor(); await esperar(300);
  const m=()=>p.evaluate(()=>{const c=document.querySelector('#zccaja').getBoundingClientRect(),v=document.querySelector('#zcvis').getBoundingClientRect(),f=document.querySelector('#faces img').getBoundingClientRect(); return {w:c.width,entra:c.width<=v.width&&c.height<=v.height,mas:c.width>f.width*1.3}}),a=await m(); exigir(a.entra,'La carta ampliada no entra en la pantalla'); exigir(a.mas,'La carta ampliada casi no es más grande'); await p.click('#zccaja'); exigir((await m()).w>a.w*1.5,'Tocar la carta ampliada no la acerca');
  await p.click('#zcx'); exigir(!await p.locator('#zcarta').isVisible(),'La vista ampliada no se cierra')}]),
['Tablet: nada tapa el nombre de la carta',async E=>{const p=await pagina(E); const mal=[]; await buscar(p,'Relámpago','Relámpago'); for(const w of [740,768,820,899,920,1024]){await p.setViewportSize({width:w,height:1000}); await esperar(400);
  const x=await p.evaluate(()=>{const P=['.rescab','.fnav','.ftexto','.fimp','#lamcarta','#tqb1 [data-tq=d]','#tqb1 [data-tq=r]','#tqb1>span'].map(s=>[s,document.querySelector('#res '+s).getBoundingClientRect()]),M=[]; P.forEach(([a,r],i)=>P.slice(i+1).forEach(([b,q])=>{if(r.left<q.right-2&&r.right>q.left+2&&r.top<q.bottom-2&&r.bottom>q.top+2)M.push(a+' con '+b)})); if(document.documentElement.scrollWidth>innerWidth+1)M.push('se sale de la pantalla'); return M}); if(x.length)mal.push(w+' px: '+x.join(', '))} exigir(!mal.length,'Partes encimadas: '+mal.join('; '))}],
['Sugerencias al escribir',async E=>{const p=await pagina(E); await p.click('#tab1'); await p.fill('#q','anillo sol'); await p.locator('#qlista li').filter({hasText:'Anillo solar'}).first().waitFor(); }],
['Carta que no existe',async E=>{const p=await pagina(E); await p.click('#tab1'); await p.fill('#q','zzqqxxzz'); await p.press('#q','Enter'); await p.waitForFunction(()=>/zzqqxxzz/.test(document.querySelector('#p1').innerText)||document.querySelector('#msg').innerText.trim().length>5)}],
['Impresiones y precios',async E=>{const p=await pagina(E); await buscar(p,'Delver of Secrets','Indagador de secretos // Aberración insectoide');
  await p.click('#fvertodas'); await p.locator('#precio').waitFor(); await p.waitForFunction(()=>/USD\s*\d/.test(document.querySelector('#fimp').innerText))}],
['Cargar un mazo y armar el PDF',async E=>{const p=await pagina(E); await p.click('#tab2'); await p.fill('#deck','1 Sol Ring\n2 Lightning Bolt\n1 Delver of Secrets'); exigir(/^4 /.test(await texto(p,'#dcuenta')),'No cuenta bien las copias de la lista: '+await texto(p,'#dcuenta')); await p.click('#dload'); await p.locator('#dpdfbtn').waitFor(); await p.waitForFunction(()=>/Relámpago/.test(document.querySelector('#p2').innerText));
  exigir(!/undefined|NaN/.test(await texto(p,'#p2')),'El mazo muestra un texto roto'); await p.click('#dpdfbtn'); const d=p.waitForEvent('download',{timeout:30000}); d.catch(()=>{}); await p.click('#pdfgo'); const b=fs.readFileSync(await (await d).path());
  exigir(b.subarray(0,5).toString()==='%PDF-','El archivo descargado no es un PDF'); const im=(b.toString('latin1').match(/\/Subtype\s*\/Image/g)||[]).length; exigir(im>=3,'Al PDF le faltan imágenes de cartas: tiene '+im+' y deberían ser 3 o más')}],
['Fichas: nombre y tipo en español',async E=>{const p=await pagina(E); await buscar(p,'Spirit','Espíritu'); exigir(/Spirit/.test(await texto(p,'#fen')),'No muestra el nombre en inglés'); await p.waitForFunction(()=>/Criatura ficha — Espíritu/.test(document.querySelector('.ftexto').innerText)).catch(()=>{throw new Error('No traduce el tipo de la ficha')});
  await buscar(p,'Soldado','Soldado'); exigir(/Soldier/.test(await texto(p,'#fen')),'«Soldado» no abre la ficha Soldier')}],
['Precio junto al nombre',async E=>{const p=await pagina(E,{cel:true}); await buscar(p,'Lightning Bolt','Relámpago'); await p.locator('#prtira:visible').waitFor(); exigir(/\d/.test(await texto(p,'#prtira')),'No muestra el precio'); await p.click('#prtira'); await p.waitForFunction(()=>IMPV.on)}],
['Colección: primera vez y aviso de copia',async E=>{const p=await pagina(E,{cel:true}); await p.click('#navcel [data-t="3"]'); exigir(await p.locator('#cigo').isVisible(),'No invita a escanear'); await p.click('#ciimp'); await p.fill('#colit','20 Lightning Bolt (M10) 146\n2 Sol Ring'); await p.click('#colig'); await p.locator('#colav:visible').waitFor(); exigir(/22/.test(await texto(p,'#colavt')),'No cuenta bien las cartas sin copia'); exigir(!await p.locator('#colini').isVisible(),'Sigue la pantalla de colección vacía');
  const d=p.waitForEvent('download'); await p.click('#colavsi'); await d; await p.locator('#colav').waitFor({state:'hidden'})}],
['Celular: gráficos del mazo plegados',async E=>{const p=await pagina(E,{cel:true}); const ver=()=>p.locator('#dfranja').isVisible(); await p.click('#navcel [data-t="1"]'); await p.fill('#deck','Commander\n1 Delver of Secrets\n\nDeck\n1 Sol Ring\n2 Lightning Bolt'); await p.click('#dload'); await p.waitForFunction(()=>/Relámpago/.test(document.querySelector('#p2').innerText));
  exigir(!await ver(),'Los gráficos no empiezan plegados'); exigir(/Commander/.test(await texto(p,'#fplegav')),'No avisa que el mazo tiene algo para revisar'); await p.click('#fpleg'); exigir(await ver(),'No se abren los gráficos'); await p.click('#fpleg'); exigir(!await ver(),'No se vuelven a plegar')}],
['PDF: elegir cartas por grupo',async E=>{const p=await pagina(E); await p.click('#tab2'); await p.fill('#deck','1 Sol Ring\n2 Lightning Bolt\n1 Counterspell\n1 Delver of Secrets'); await p.click('#dload'); await p.waitForFunction(()=>/Relámpago/.test(document.querySelector('#p2').innerText)); await p.click('#dpdfbtn'); await p.click('.pdfseg [data-m=elegidas]'); await p.click('#pdfdt');
  const g=p.locator('.pdfeg[data-g=Instant]'),c=g.locator('input[data-g]'),n=()=>texto(p,'#pdfelegn'); exigir(/^0 /.test(await n()),'«Desmarcar todas» no desmarca'); await c.check(); exigir(/^3 .* 2 /.test(await n()),'Marcar el grupo Instantáneos no marca sus 3 cartas: '+await n());
  await g.locator('input[data-i]').first().uncheck(); exigir(await c.evaluate(x=>x.indeterminate&&!x.checked),'La casilla del grupo no muestra que está marcado en parte'); await c.click(); exigir(/^3 /.test(await n()),'Tocar un grupo marcado en parte no lo completa'); await c.uncheck(); exigir(/^0 /.test(await n()),'Desmarcar el grupo no quita sus cartas')}],
['Creador: dibujar y descargar',async E=>{const p=await pagina(E); await p.click('#tab3'); const foto=()=>p.evaluate(()=>{const c=document.querySelector('#crcanvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; let h=0,s=new Set(); for(let i=0;i<d.length;i+=41){h=(h*31+d[i])|0; s.add(d[i])} return {h,n:s.size}});
  await esperar(2500); const a=await foto(); exigir(a.n>8,'La carta de prueba sale en blanco'); await p.fill('#crnombre','Prueba automática'); await esperar(1500); const b=await foto(); exigir(a.h!==b.h,'Al cambiar el nombre, la carta no se redibuja');
  const d=p.waitForEvent('download'); d.catch(()=>{}); await p.click('#crpng'); const f=fs.readFileSync(await (await d).path()); exigir(f.length>20000&&(f[0]===0x89||f[0]===0xff),'La imagen descargada no es válida')}],
...[false,true].map(cel=>['Intercambio'+(cel?' en el celular':''),async E=>{const p=await pagina(E,{cel}); await p.click('#initq'); const suma=async(l,t,n)=>{await p.fill('#tqq'+l,t); await p.press('#tqq'+l,'Enter'); await p.locator('#tqs'+l+' li b').filter({hasText:n}).first().waitFor()};
  await suma('d','Relámpago','Relámpago'); await suma('r','Sol Ring','Anillo solar'); const precio=async(l,v)=>{await p.fill('#tqs'+l+' .tqp input',v); await p.press('#tqs'+l+' .tqp input','Tab')};
  await precio('d','10'); await precio('r','4,50'); await p.waitForFunction(()=>/5,50/.test(document.querySelector('#tqres').innerText)).catch(()=>{throw new Error('La diferencia entre 10 y 4,50 no da 5,50')}); await p.click('#tqsd .tqmas'); exigir(/20,00/.test(await texto(p,'#tqtotd')),'Dos copias de 10 no suman 20');
  await p.reload(); await p.waitForFunction(()=>document.readyState==='complete'); await p.goto(BASE+'#intercambio'); if(!await p.locator('#tqdlg').isVisible())await p.evaluate(()=>abrirTrueque()); exigir(/20,00/.test(await texto(p,'#tqtotd')),'El intercambio no se conserva al recargar')}]),
['Compartir el intercambio por enlace',async E=>{const p=await pagina(E,{moneda:{m:'propio',propio:2000}}); await p.evaluate(()=>abrirTrueque()); await p.fill('#tqqd','Sol Ring'); await p.press('#tqqd','Enter'); await p.locator('#tqsd li b').filter({hasText:'Anillo solar'}).first().waitFor(); await p.fill('#tqsd .tqp input','5.000'); await p.press('#tqsd .tqp input','Tab'); await p.fill('#tqdr','3.000'); const u=await p.evaluate(()=>tqEnlace()); exigir(/#cambio=1[zt]/.test(u),'No se arma el enlace');
  const q=await pagina(E,{cel:true,ruta:u.slice(u.indexOf('#'))}); await q.locator('#tqdlg[open]').waitFor(); exigir(await q.locator('#tqaj').isVisible(),'No avisa que es un intercambio compartido'); exigir(/Anillo solar/.test(await texto(q,'#tqsr')),'La otra persona no ve en «Lo que recibes» la carta que le dan'); exigir(/^\$\s5\.000/.test(await texto(q,'#tqtotr'))&&/^\$\s3\.000/.test(await texto(q,'#tqtotd')),'La otra persona no ve los mismos precios'); await q.click('#tqajq'); exigir(await q.evaluate(()=>/Sol Ring/.test(localStorage.getItem('mtg-intercambio')||'')),'No se guarda el intercambio recibido')}],
...[false,true].map(cel=>['Mi colección'+(cel?' en el celular':''),async E=>{const p=await pagina(E,{cel}); await p.click('#inicol'); await p.click('#ciimp'); await p.fill('#colit','4 Counterspell\n2 Sol Ring\n3 Lightning Bolt (M10) 146\n1 Cartainexistentexyz'); await p.click('#colig'); await p.waitForFunction(()=>!document.querySelector('#colig').disabled&&/Cartainexistentexyz/.test(document.querySelector('#colim').textContent)).catch(()=>{throw new Error('No termina de importar una lista o no avisa de la carta que no existe')});
  const L=await p.evaluate(()=>COL.L.map(x=>x.q+' '+x.n+' '+x.set).sort().join('; ')); exigir(/^2 Sol Ring \w+; 3 Lightning Bolt m10; 4 Counterspell \w+$/.test(L),'La lista importada quedó mal: '+L); await p.click('#colix'); await p.waitForFunction(()=>/^9 cartas/.test(document.querySelector('#colres').textContent));
  exigir(await p.evaluate(()=>{const c=document.querySelector('.colcue'); return c.scrollWidth<=c.clientWidth+1}),'La lista se sale de la pantalla'); await p.locator('#cols li',{hasText:'Anillo solar'}).locator('.tqmas').click();
  await p.reload(); await p.waitForFunction(()=>document.readyState==='complete'); exigir(await p.evaluate(()=>colN())===10,'La colección no se conserva al recargar');
  await p.evaluate(()=>tab(1)); await p.fill('#deck','1 Sol Ring\n2 Lightning Bolt\n1 Delver of Secrets'); await p.click('#dload'); await p.locator('#colmazo').waitFor(); exigir(/Tienes 3 de 4/.test(await texto(p,'#colmazo')),'No calcula bien lo que falta para el mazo: '+(await texto(p,'#colmazo')).split('\n')[0]); await p.click('#colmf'); exigir(/Indagador de secretos/.test(await texto(p,'#faltl')),'La lista de lo que falta no muestra la carta')}]),
['Precios en pesos',async E=>{const p=await pagina(E,{moneda:{m:'blue'}}); await p.waitForFunction(()=>tasa()>50).catch(()=>{throw new Error('No llegó la cotización del dólar')}); await buscar(p,'Relámpago','Relámpago'); await p.click('#fvertodas'); await p.waitForFunction(()=>/^\$\s[\d.]+$/.test((document.querySelector('#precio .prmain b')||{}).textContent||'')).catch(()=>{throw new Error('El precio de la carta no aparece en pesos')});
  await p.locator('.monb:visible').first().click(); await p.fill('#monpropio','2.000'); await p.waitForFunction(()=>tasa()===2000); await p.click('#monx'); await esperar(600); exigir(await p.locator('#impv').isVisible(),'Al cambiar la moneda se cierra «Impresiones y precios»');
  const x=await p.evaluate(()=>{const t=document.querySelector('#precio').innerText,n=s=>+s.replace(/\./g,'').replace(',','.'); return [n(t.match(/\$\s([\d.]+)/)[1]),n(t.match(/USD ([\d.,]+)/)[1])]}); exigir(Math.abs(x[0]-x[1]*2000)<=10,'La cuenta no da: USD '+x[1]+' a 2.000 muestra $ '+x[0]);
  await p.evaluate(()=>abrirTrueque()); await p.fill('#tqqd','Sol Ring'); await p.press('#tqqd','Enter'); await p.locator('#tqsd li b').filter({hasText:'Anillo solar'}).first().waitFor(); await p.fill('#tqsd .tqp input','5.000'); await p.press('#tqsd .tqp input','Tab'); await p.fill('#tqdr','3.000'); const r=await texto(p,'#tqres'); exigir(/2\.000 de más/.test(r),'Dar $ 5.000 y recibir $ 3.000 no muestra $ 2.000 de diferencia: '+r.split('\n')[0])}],
['Cambiar a inglés y a modo oscuro',async E=>{const p=await pagina(E,{oscuro:true}); await buscar(p,'Sol Ring','Anillo solar'); await p.locator('button:visible').filter({hasText:/^EN$/}).click(); await p.waitForFunction(()=>document.querySelector('#nm').textContent==='Sol Ring'); exigir(!/undefined/.test(await texto(p,'body')),'Aparece «undefined» en inglés');
  const f=await p.evaluate(()=>getComputedStyle(document.body).backgroundColor.match(/\d+/g).slice(0,3).reduce((a,b)=>a+ +b,0)); exigir(f<200,'El modo oscuro no oscurece el fondo')}],
['Celular: nada se sale de la pantalla',async E=>{const p=await pagina(E,{cel:true}); const mal=[]; for(const [n,s] of [[-1,'Inicio'],[0,'Identificador'],[1,'Mazos'],[2,'Creador'],[3,'Mis cartas']]){await p.evaluate(n=>tab(n),n); await esperar(900); const x=await p.evaluate(()=>document.documentElement.scrollWidth-390); if(x>1)mal.push(s+' ('+x+' px)')} 
  exigir(!mal.length,'Se sale de la pantalla: '+mal.join(', ')); await buscar(p,'Counterspell','Contrahechizo'); await esperar(500);
  exigir(!await p.evaluate(()=>{const r=document.createRange(); r.selectNodeContents(document.querySelector('#nm')); const b=document.querySelector('.rescab .compartir summary').getBoundingClientRect(); return [...r.getClientRects()].some(x=>x.right>b.left&&x.top<b.bottom&&x.bottom>b.top)}),'El nombre de la carta queda debajo del botón de compartir')}],
['Celular: el menú de abajo se puede tocar en todas las secciones',async E=>{const p=await pagina(E,{cel:true}); const mal=[]; for(const [t,s] of [['0','Identificador'],['1','Mazos'],['2','Creador'],['3','Mis cartas'],['-1','Inicio']]){if(t==='2')await p.evaluate(()=>tab(2)); else await p.tap('#navcel [data-t="'+t+'"]').catch(()=>{throw new Error('No se pudo tocar «'+s+'» en el menú: algo lo tapa')}); await esperar(700);
  const x=await p.evaluate(()=>[...document.querySelectorAll('#navcel button')].filter(b=>{const r=b.getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2); return !b.contains(e)}).length); if(x)mal.push(s)} exigir(!mal.length,'El menú queda tapado en: '+mal.join(', '))}],
...[false,true].map(cel=>['Mis cartas: menú, partes y recarga'+(cel?' en el celular':''),async E=>{const p=await pagina(E,{cel}); const ir=n=>p.click(cel?'#navcel [data-t="'+n+'"]':'#tab'+(n+1)); const que=()=>p.evaluate(()=>[!$('p4').hidden,$('coldlg').open,$('tqdlg').open].join());
  await ir(3); exigir(await que()==='true,true,false','Mis cartas no abre la colección'); await p.click('.mcseg [data-s=t]'); exigir(await que()==='true,false,true','No pasa al intercambio'); await ir(1); exigir(await que()==='false,false,false','Al salir queda algo abierto'); await ir(3); exigir(await que()==='true,false,true','No recuerda la última parte');
  await p.reload(); await p.waitForFunction(()=>document.readyState==='complete'); await p.waitForFunction(()=>$('tqdlg').open).catch(()=>{throw new Error('Al recargar no vuelve al intercambio')}); if(cel)exigir(!await p.locator('#navcel [data-t="2"]').count(),'Creador sigue en el menú de abajo')}]),
['Celular: se abre la cámara',async E=>{const p=await pagina(E,{cel:true}); await p.context().grantPermissions(['camera']); await p.click('#navcel [data-t=esc]'); await p.locator('#cam[open]').waitFor()}],
['Escanear varias cartas seguidas',async E=>{const p=await pagina(E,{cel:true}); await p.context().grantPermissions(['camera']); await p.evaluate(()=>{let k=0; leerFoto=async(f,g,s)=>{const n=['Sol Ring','Sol Ring',''][k++]; if(!n)return s.duda(['Counterspell']); await s.carta(await find(n),{tipo:'num'})}}); // la lectura se reemplaza: acá se prueba el recorrido, no el reconocimiento
  await p.click('#inicol'); await p.click('#colfoto'); await p.waitForFunction(()=>!document.querySelector('#camtiro').disabled); for(let i=0;i<3;i++){await p.click('#camtiro'); await esperar(400)} await p.waitForFunction(()=>SER.L.length===2&&!SER.L.some(i=>i.est==='lee')).catch(()=>{throw new Error('Las fotos no terminan de leerse')}); await p.click('#camx'); await p.locator('#serdlg[open]').waitFor();
  await p.click('.serops button'); await p.waitForFunction(()=>/^3 cartas$/.test(document.querySelector('#serres').textContent)).catch(()=>{throw new Error('No se puede resolver una carta sin leer')}); await p.click('#sercam'); await p.waitForFunction(()=>!document.querySelector('#camtiro').disabled); await p.click('#camx'); await p.click('.seracc [data-d=c]'); await p.locator('#coldlg[open]').waitFor(); exigir(await p.evaluate(()=>colN())===3,'Las cartas escaneadas no llegan a la colección')}],
['Aclaraciones oficiales de reglas',async E=>{const p=await pagina(E); await buscar(p,'Delver of Secrets','Indagador de secretos // Aberración insectoide'); await p.locator('#aclb').click(); exigir(await p.locator('.acll li').count()>0,'No se muestran las aclaraciones')}],
['Sin conexión',async E=>{const p=await pagina(E,{sw:true}); await p.evaluate(()=>navigator.serviceWorker.ready); await p.reload(); await p.waitForFunction(()=>!!navigator.serviceWorker.controller); await esperar(1500); await p.context().setOffline(true); E.sinRed=true; await p.reload(); await p.waitForFunction(()=>document.readyState==='complete'); exigir(await p.locator('#ini').isVisible(),'Sin conexión no se abre la página')}],
['Páginas de cartas para Google',async E=>{if(!fs.existsSync(path.join(SITIO,'carta')))return 'no se generaron en esta publicación'; const n=fs.readdirSync(path.join(SITIO,'carta')).length; exigir(n>400,'Solo hay '+n+' páginas de cartas'); const p=await pagina(E,{ruta:'carta/anillo-solar/'}); exigir(/Anillo solar/.test(await texto(p,'h1')),'La página de Anillo solar no muestra su nombre'); exigir(/<loc>/.test(fs.readFileSync(path.join(SITIO,'sitemap.xml'),'utf8')),'sitemap.xml está vacío')}],
];

/* ---- Correr: cada prueba tiene una segunda oportunidad ---- */
(async()=>{
  exigir(fs.existsSync(path.join(SITIO,'index.html')),'No encuentro index.html en '+SITIO);
  await new Promise(r=>servidor.listen(0,'127.0.0.1',r)); BASE='http://127.0.0.1:'+servidor.address().port+'/'; try{nav=await abrirNavegador()}catch(e){console.log('::warning::No se pudo abrir Chrome; esta versión se publica sin probar. '+e.message.split('\n')[0]); process.exit(0)}
  {const p=await nav.newPage({viewport:{width:488,height:680}}); await p.setContent('<body style="margin:0;background:linear-gradient(#777,#333)">'); IMAGEN=await p.screenshot({type:'jpeg'}); await p.close()}
  const F=[],nuevas=new Set(); let fallas=0,dudas=0,corte=false; const t0=Date.now();
  for(const [nombre,f] of PRUEBAS){if(SOLO&&!nombre.includes(SOLO))continue; let r,E; const t=Date.now();
    for(let i=0;i<2;i++){E={errores:[],caidas:[],nuevas,ctx:[]};
      try{const nota=await f(E); if(E.errores.length)throw new Error('La página dio un error: '+E.errores[0]); r={ok:true,nota:nota||(i?'pasó en el segundo intento':'')}}
      catch(e){r={ok:false,nota:(E.errores.length&&!/^La página/.test(e.message)?'La página dio un error: '+E.errores[0]+'. ':'')+claro(e.message),duda:E.caidas.length&&!E.errores.length&&E.caidas[0]}; if(i&&E.p){fs.mkdirSync(FALLAS,{recursive:true}); await E.p.screenshot({path:path.join(FALLAS,nombre.replace(/[^\p{L}\d]+/gu,'_')+'.png')}).catch(()=>{})}}
      for(const c of E.ctx)await c.close().catch(()=>{}); if(r.ok)break}
    if(!r.ok){if(r.duda){dudas++; r.nota='no se pudo comprobar: '+r.duda} else fallas++}
    const s=r.ok?'✅':r.duda?'⚠️':'❌'; F.push([s,nombre,r.nota]); console.log(s+' '+nombre+' ('+((Date.now()-t)/1000).toFixed(1)+' s)'+(r.nota?' — '+r.nota:''));
    if(!r.ok&&process.env.GITHUB_ACTIONS)console.log((r.duda?'::warning':'::error')+' title='+nombre+'::'+r.nota.replace(/[\r\n%]/g,' '));
    if(fallas>=4){corte=true; console.log('Ya van 4 fallas: se corta acá, sin correr el resto.'); break}}
  await nav.close(); servidor.close();
  if(GRABAR){fs.writeFileSync(DATOS,zlib.gzipSync(JSON.stringify(G),{level:9})); console.log('Grabadas '+Object.keys(G).length+' respuestas')}
  if(nuevas.size)console.log('Consultas en vivo (no grabadas): '+[...nuevas].slice(0,15).join(', '));
  const fin=fallas?'❌ '+fallas+(corte?' pruebas fallaron (y se cortó ahí)':fallas===1?' prueba falló':' pruebas fallaron')+'. No se publica: la página en línea sigue como estaba.':dudas?'⚠️ Sin fallas, pero '+dudas+' sin comprobar. Se publica.':'✅ Todo bien: '+F.length+' pruebas. Se publica.';
  console.log('\n'+fin+' ('+Math.round((Date.now()-t0)/1000)+' s)');
  if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'## '+fin+'\n\n| | Prueba | Detalle |\n|---|---|---|\n'+F.map(x=>'| '+x.map(y=>String(y||'').replace(/\|/g,'\\|')).join(' | ')+' |').join('\n')+'\n');
  process.exit(fallas?1:0)})().catch(e=>{console.error('Las pruebas no pudieron arrancar: '+e.message); process.exit(1)});
