/* ---- Carga Tu Mazo: galería o lista ---- */
function ponerVista(v){
  $('dgrid').classList.toggle('lista',v==='lista'); LS.set('mtg-vista',v);
  document.querySelectorAll('.vistas button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.vista===v)));
}
document.querySelector('.vistas').onclick=e=>{const b=e.target.closest('button[data-vista]'); if(b)ponerVista(b.dataset.vista)};

/* ---- Tema claro / oscuro ---- */
const temaActual=()=>document.documentElement.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
function pintarTema(){const b=$('tema'),osc=temaActual()==='dark'; b.setAttribute('aria-label',tx(osc?'temaClaro':'temaOscuro')); b.title=tx(osc?'temaClaro':'temaOscuro')}
$('tema').onclick=()=>{const t=temaActual()==='dark'?'light':'dark'; document.documentElement.dataset.theme=t; LS.set('mtg-tema',t); pintarTema()};
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',pintarTema)}catch(e){}

