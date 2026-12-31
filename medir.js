/* Contador de visitas (GoatCounter: sin cookies ni datos personales) y botón «Danos tu opinión».
   Lo usan la portada y las páginas de cartas (/carta/…). Los dos datos se cambian solo acá.
   Mientras un dato esté vacío, esa parte queda apagada: no se cuenta nada o no se muestra el botón.
   Para no contar tus propias visitas en un navegador, abre una vez: https://anatomiadeunacarta.com/#toggle-goatcounter */
(function(){
  var CODIGO='adrielmb';       // el nombre elegido en GoatCounter: la parte de adelante de NOMBRE.goatcounter.com
  var FORMULARIO='https://forms.gle/DoEnhPi8BKKfeWpg6';   // el enlace para responder el formulario de Google

  // Usos de la página (abrir Mazos, crear un PDF…): uno por visita y por tipo. No se envía el contenido de los mazos ni las fotos.
  var vistos={},cola=[];
  function enviar(n){try{window.goatcounter.count({path:'uso-'+n,title:n,event:true})}catch(e){}}
  window.anotarUsoWeb=function(n){
    if(!CODIGO||vistos[n])return; vistos[n]=1;
    if(window.goatcounter&&window.goatcounter.count)enviar(n); else if(cola)cola.push(n);
  };
  if(/^[a-z0-9-]+$/i.test(CODIGO)){
    var s=document.createElement('script');
    s.async=true; s.dataset.goatcounter='https://'+CODIGO+'.goatcounter.com/count';
    s.crossOrigin='anonymous'; s.integrity='sha384-atnOLvQb9t+jTSipvd75X2yginT4PjVbqDdlJAmxMm+wYElFmeR6EmLP5bYeoRVQ';
    s.src='https://gc.zgo.at/count.v5.js';
    s.onload=function(){cola.forEach(enviar); cola=null}; s.onerror=function(){cola=null};
    document.head.appendChild(s);
  }
  function opinion(){
    if(!/^https:\/\/(docs\.google\.com\/forms|forms\.gle)\//.test(FORMULARIO))return;
    document.querySelectorAll('[data-opinion]').forEach(function(a){
      a.href=FORMULARIO; a.target='_blank'; a.rel='noopener'; a.hidden=false;
      a.addEventListener('click',function(){window.anotarUsoWeb('opinion')});
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',opinion); else opinion();
})();
