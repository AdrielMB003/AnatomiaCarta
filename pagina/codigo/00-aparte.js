/* ---- Partes que se bajan aparte ----
   pagina/aparte/<nombre>/ se publica como aparte/<nombre>.js y no va en index.html: así la primera visita baja menos.
   Un rato después de abrir se guardan solas, para que estén listas (y sin conexión) cuando hagan falta. */
const APARTE=window.PARTES_APARTE||{},APARTEP={};   // nombre -> dirección con su versión: lo escribe unir_pagina.py en base.html
const aparte=n=>APARTEP[n]||(APARTEP[n]=new Promise((ok,ko)=>{const s=document.createElement('script'); s.src=APARTE[n]; s.onload=()=>ok(); s.onerror=()=>{delete APARTEP[n]; s.remove(); ko(new Error(n))}; document.head.appendChild(s)}));
addEventListener('load',()=>setTimeout(()=>{if(navigator.connection&&navigator.connection.saveData)return; for(const n in APARTE)if(!APARTEP[n]&&!(n==='textos-en'&&window.TXEN))fetch(APARTE[n],{priority:'low'}).catch(()=>{})},4000));
