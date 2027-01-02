/* ---- Cámara con guía de encuadre ----
   Si el navegador deja usar la cámara en vivo, se abre a pantalla completa con un marco del tamaño de una carta.
   Al disparar se recorta el marco (con un poco de margen) y se le pasa a la lectura cuál era el marco dentro del recorte.
   Si no hay cámara en vivo o se niega el permiso, se usa la cámara del sistema como antes. */
const CAM={st:null},SER={on:false,dest:'',L:[],lee:false,sigue:false,calla:false,falla:false,hecho:false,n:0};
const camSoportada=()=>!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.isSecureContext);
function camParar(){if(CAM.st){CAM.st.getTracks().forEach(t=>t.stop()); CAM.st=null} $('camvideo').srcObject=null; $('camtiro').disabled=true; $('cammarco').classList.remove('lista')}
async function abrirCamara(){
  worker().catch(()=>{}); if(!SER.sigue)SER.dest=TQ.espera||''; serModo(!!TQ.espera||SER.sigue); SER.sigue=false; const d=$('cam'),v=$('camvideo'),luz=$('camluz');
  luz.hidden=true; luz.setAttribute('aria-pressed','false'); d.showModal();
  try{
    CAM.st=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:2560},height:{ideal:1440}}});
    if(!d.open){camParar();return}
    v.srcObject=CAM.st; await v.play().catch(()=>{});
    if(!v.videoWidth)await new Promise(ok=>v.addEventListener('loadedmetadata',ok,{once:true}));
    $('camtiro').disabled=false; $('cammarco').classList.add('lista');
    const tr=CAM.st.getVideoTracks()[0],cap=tr&&tr.getCapabilities?tr.getCapabilities():{};
    if(cap.torch)luz.hidden=false;
    $('camtiro').focus();
  }catch(e){
    camParar(); if(SER.on){SER.falla=true; d.close(); return} d.close(); msg(tx('camError'));
    $('filecam').click();   // respaldo: la cámara del sistema
  }
}
function camTomar(){
  const v=$('camvideo'),VW=v.videoWidth,VH=v.videoHeight; if(!VW)return;
  const caja=v.getBoundingClientRect(),m=$('cammarco').getBoundingClientRect();
  const k=Math.max(caja.width/VW,caja.height/VH),ox=caja.left+(caja.width-VW*k)/2,oy=caja.top+(caja.height-VH*k)/2;   // el video se ve con object-fit:cover
  const fx=(m.left-ox)/k,fy=(m.top-oy)/k,fw=m.width/k,fh=m.height/k;
  const mx=fw*.09,my=fh*.07,x0=Math.max(0,fx-mx),y0=Math.max(0,fy-my),x1=Math.min(VW,fx+fw+mx),y1=Math.min(VH,fy+fh+my);
  const cv=document.createElement('canvas'); cv.width=Math.round(x1-x0); cv.height=Math.round(y1-y0);
  cv.getContext('2d').drawImage(v,x0,y0,x1-x0,y1-y0,0,0,cv.width,cv.height);
  const guia={x:(fx-x0)/cv.width,y:(fy-y0)/cv.height,w:fw/cv.width,h:fh/cv.height};
  const fl=$('camflash'); fl.classList.remove('si'); void fl.offsetWidth; fl.classList.add('si');
  if(SER.on){cv.toBlob(b=>{if(b)serSumar(b,guia)},'image/jpeg',.92); try{navigator.vibrate&&navigator.vibrate(25)}catch(e){} return}
  cv.toBlob(b=>{camParar(); $('cam').close(); if(b)leerFoto(b,guia)},'image/jpeg',.92);
}
$('camlbl').addEventListener('click',e=>{cargarNombres(); if(camSoportada()){e.preventDefault(); abrirCamara()}});
// Botón grande y botón flotante: la cámara guiada si se puede; si no, la cámara del sistema (el mismo campo que «Sacar foto»)
const escanear=()=>{cargarNombres(); if(camSoportada())abrirCamara(); else if(TQ.espera)abrirSer(); else $('filecam').click()};
$('escanear').onclick=escanear; $('camflot').onclick=escanear;
// El flotante aparece solo cuando el botón grande quedó fuera de la pantalla, en el Identificador
{let fuera=false; const ver=()=>{$('camflot').hidden=!(fuera&&!$('p1').hidden&&getComputedStyle($('escaneo')).display!=='none')};
 try{new IntersectionObserver(E=>{fuera=!E[0].isIntersecting&&E[0].boundingClientRect.top<0; ver()}).observe($('escanear'))}catch(e){}
 new MutationObserver(ver).observe($('p1'),{attributes:true,attributeFilter:['hidden']})}
document.querySelector('label[for="file"]').addEventListener('click',()=>cargarNombres());   // mientras se elige el archivo, se van bajando los nombres
$('camtiro').onclick=camTomar;
$('camx').onclick=()=>$('cam').close();
$('cam').addEventListener('close',()=>{camParar(); if(typeof serCerroCam==='function')serCerroCam()});   // también con la tecla Esc o el gesto de volver
$('camluz').onclick=async()=>{const b=$('camluz'),on=b.getAttribute('aria-pressed')!=='true',tr=CAM.st&&CAM.st.getVideoTracks()[0];
  try{await tr.applyConstraints({advanced:[{torch:on}]}); b.setAttribute('aria-pressed',String(on))}catch(e){b.hidden=true}};
/* Soltar o pegar una foto */
// Se puede soltar en cualquier parte de la pestaña, también con una carta ya en pantalla.
const slot=$('slot');
const marcaFoto=on=>{slot.classList.toggle('arrastre',on); $('iniform').classList.toggle('arrastre',on)};
for(const zona of [$('p0'),$('p1')]){
['dragenter','dragover'].forEach(ev=>zona.addEventListener(ev,e=>{if(![...(e.dataTransfer?.types||[])].includes('Files'))return; e.preventDefault(); if(!$('p1').classList.contains('concarta')&&ESTADO&&/formato|noleer|nada|ambiguo|red/.test(ESTADO.tipo))estado(null); marcaFoto(true); worker().catch(()=>{})}));
['dragleave','drop'].forEach(ev=>zona.addEventListener(ev,e=>{if(ev==='drop'||!zona.contains(e.relatedTarget))marcaFoto(false)}));
zona.addEventListener('drop',e=>{if(!e.dataTransfer?.files?.length)return; e.preventDefault(); leerFoto(e.dataTransfer.files[0])});}
document.addEventListener('paste',e=>{
  if($('p1').hidden&&!enIni())return; const it=[...(e.clipboardData?.items||[])].find(i=>FOTO.test(i.type)); if(!it)return;
  e.preventDefault(); leerFoto(it.getAsFile());
});
/* Ejemplos para quien entra por primera vez */
$('ejemplos').onclick=e=>{const n=e.target.dataset.n; if(n){$('q').value=n; search(n)}};
