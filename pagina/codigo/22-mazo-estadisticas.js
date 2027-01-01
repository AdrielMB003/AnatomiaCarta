/* ---- Carga Tu Mazo: estadísticas (copias del grupo «Mazo») ---- */
const COLORES={W:'var(--m-w)',U:'var(--m-u)',B:'var(--m-b)',R:'var(--m-r)',G:'var(--m-g)',C:'#a9a3a0'};
function pintarStats(){
  if(!$('dstats').open)return;
  const T=TL.filter(t=>t.c&&t.e.grupo==='Mazo'),tipos={},col={W:0,U:0,B:0,R:0,G:0,C:0},curva=new Array(8).fill(0);
  let bas=0,sinDatos=0,sumCmc=0,nCmc=0,total=0;
  for(const t of T){
    const q=t.e.q,k=tipoCarta(t.c); total+=q;
    tipos[k]=(tipos[k]||0)+q; if(esBasica(t))bas+=q;
    const tierra=k==='Land'||esBasica(t);
    if(t.c.cmc==null||!Array.isArray(t.c.color_identity)){if(!tierra)sinDatos+=q; continue}
    if(!tierra){const ci=t.c.color_identity; if(!ci.length)col.C+=q; else ci.forEach(x=>{if(x in col)col[x]+=q}); curva[Math.min(7,Math.floor(t.c.cmc))]+=q; sumCmc+=t.c.cmc*q; nCmc+=q}
  }
  const N=tx('TIPOSN'),CN=tx('COLN'),fila=(et,v,max,extra='',col='')=>'<div class="stfila"><span>'+et+'</span><span class="barra"><i style="width:'+(max?Math.round(100*v/max):0)+'%'+(col?';background:'+col:'')+'"></i></span><b>'+v+'</b></div>'+extra;
  const cmd=T.filter(t=>esComandante(t.e)).reduce((a,t)=>a+t.e.q,0); if(cmd){tipos.Commander=cmd; T.filter(t=>esComandante(t.e)).forEach(t=>{const k=tipoCarta(t.c); tipos[k]-=t.e.q; if(!tipos[k])delete tipos[k]})}
  const tv=TORD.filter(k=>tipos[k]),tm=Math.max(1,...tv.map(k=>tipos[k])),cm=Math.max(1,...Object.values(col)),vm=Math.max(1,...curva);
  $('dstatsc').innerHTML='<div class="stgrid">'
    +'<div><h4>'+esc(tx('stTipos'))+'</h4>'+tv.map(k=>fila(esc(k==='Commander'&&tipos[k]>1?N.Commander2:N[k])+(k==='Land'&&bas?esc(tx('stBasicas',bas)):''),tipos[k],tm)).join('')+'</div>'
    +'<div><h4>'+esc(tx('stColores'))+'</h4>'+Object.keys(col).filter(k=>col[k]).map(k=>fila('<img class="ms" src="https://svgs.scryfall.io/card-symbols/'+k+'.svg" alt="">'+esc(k==='C'?tx('fIncol'):CN[k]),col[k],cm,'',k==='W'?'var(--m-w)':k==='C'?'#a9a39b':COLORES[k])).join('')+'</div>'
    +'<div><h4>'+esc(tx('stCurva'))+'</h4><div class="curva">'+curva.map((v,i)=>'<div><b>'+(v||'')+'</b><i style="height:'+Math.round(80*v/vm)+'%"></i><span>'+(i===7?'7+':i)+'</span></div>').join('')+'</div>'
    +(nCmc?'<p class="stnota stprom">'+esc(tx('stProm',(sumCmc/nCmc).toLocaleString(LANG,{maximumFractionDigits:1}),nCmc)).replace(/^([^:]+: [0-9.,]+)/,'<b>$1</b>')+'</p>':'')+'</div>'
    +'</div><p class="stnota">'+esc(tx('stNota'))+(sinDatos?' '+esc(tx('stSinDatos',sinDatos)):'')+'</p>';
}
$('dstats').addEventListener('toggle',pintarStats);

