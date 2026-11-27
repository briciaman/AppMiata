/* Alineado NB1 · Crear pista, controles de la simulación, captura y clip, navegación móvil */
/* ===== EDITOR DE PISTA (interfaz) ===== */
let TRKS=(()=>{try{return JSON.parse(localStorage.getItem('nb1-tracks')||'{}')||{}}catch(e){return{}}})();
const trksStore=()=>{try{localStorage.setItem('nb1-tracks',JSON.stringify(TRKS))}catch(e){}};
const TF={S:[['L','Longitud','m',5,400],['v','V. máx. (0 = libre)','km/h',0,200]],L:[['R1','Radio entrada','m',8,150],['R2','Radio salida','m',8,150],['deg','Grados','°',10,270],['v','V. entrada (0 = general)','km/h',0,160]],
  LR:[['R1','Radio 1ª','m',8,150],['R2','Radio 2ª','m',8,150],['deg','Grados cada una','°',10,180],['link','Recta enlace','m',0,40],['v','V. entrada 1ª','km/h',0,160],['v2','V. entrada 2ª','km/h',0,160]]};
TF.R=TF.L;TF.RL=TF.LR;
function trkUI(){const el=$('tked');el.hidden=SIM.tz.type!=='custom';if(el.hidden){el.innerHTML='';return}
  el.className='tked-wrap';el.innerHTML=`<b>Crear pista</b> <span class="note">Encadena tramos en orden. Las curvas aceptan radio variable (entrada distinta de salida: abre o cierra). Estilo por tramo: Drift o No drift (Según escenario usa el selector de arriba). Entre dos curvas en drift: recta de menos de 25 m alarga el derrape o cambia de apoyo, de 25 a 60 m enlaza con manji (de lado a lado); una recta No drift se traza limpia. Una recta Drift tras una curva alarga el derrape. Las velocidades de cada tramo solo se usan con «Velocidad manual» activada (0 = la general); por defecto el piloto calcula la óptima. Si no empiezas o acabas en recta, se añade una de 40 m.</span>`+
   PISTA.map((x,i)=>`<div class="trow" data-i="${i}"><b>${i+1}. ${TRK_N[x.t]}</b><label>Estilo <select data-k="m" aria-label="Estilo del tramo ${i+1}"><option value=""${x.m?'':' selected'}>Según escenario</option><option value="D"${x.m==='D'?' selected':''}>Drift</option><option value="G"${x.m==='G'?' selected':''}>No drift</option></select></label>${TF[x.t].map(([k,l,u,mn,mx])=>`<label>${l} <input type="number" data-k="${k}" value="${x[k]??0}" min="${mn}" max="${mx}" step="1"${k[0]==='v'&&!SIM.manual?' disabled title="Activa Velocidad manual para usarla"':''}> ${u}</label>`).join('')}
     <button data-mv="-1" aria-label="Subir"${i?'':' disabled'}>↑</button><button data-mv="1" aria-label="Bajar"${i<PISTA.length-1?'':' disabled'}>↓</button><button data-rm="1" aria-label="Eliminar">✕</button></div>`).join('')+
   `<div class="tbar"><button data-add="S">+ Recta</button><button data-add="L">+ Curva izq.</button><button data-add="R">+ Curva dcha.</button><button data-add="LR">+ Combinada izq.→dcha.</button><button data-add="RL">+ Combinada dcha.→izq.</button>
    <span style="width:14px"></span><button id="tksave" class="pri">Guardar pista…</button><button id="tkdef">Cargar ejemplo</button><span class="note" id="tkmsg">${TRK_CUR?'Editando «'+esc(TRK_CUR)+'». Los cambios no se guardan hasta que pulses Guardar.':'Pista sin guardar.'}</span></div>
   <div class="tsaved"><b>Pistas guardadas</b>${Object.keys(TRKS).length?Object.keys(TRKS).map(n=>`<div class="tsv${n===TRK_CUR?' cur':''}" data-n="${esc(n)}"><span>${esc(n)} <small>(${TRKS[n].length} tramos)</small></span><button data-tk="load">Cargar</button><button data-tk="ren">Renombrar</button><button data-tk="del">Eliminar</button></div>`).join(''):'<span class="note">Aún no has guardado ninguna. Pulsa «Guardar pista…» y ponle nombre.</span>'}</div>`;
  $('tksave').onclick=()=>trkNameDlg(TRK_CUR,'save');
  $('tkdef').onclick=()=>{PISTA=PISTA0.map(x=>({...x}));TRK_CUR='';trkUI();simReset();simUI()}}
/* diálogo de nombre: al guardar (obligatorio) o al renombrar una guardada */
function trkNameDlg(old,mode){const ren=mode==='ren';
  $('dlgc').innerHTML=`<h2>${ren?'Renombrar pista':'Guardar pista'}</h2><label class="tkdl">Nombre <input id="tkdn" maxlength="40" value="${esc(old||'')}" placeholder="Ej.: Ese del polígono" aria-label="Nombre de la pista"></label><p class="note" id="tkdm"></p>
   <div class="save"><button class="pri" id="tkdok" disabled>${ren?'Renombrar':'Guardar'}</button><button id="tkdno">Cancelar</button></div>`;
  $('dlgx').hidden=true;$('dlg').showModal();const inp=$('tkdn');inp.focus();inp.select();
  const chk=()=>{const n=inp.value.trim(),dup=n&&TRKS[n]&&n!==(ren?old:'')&&!(!ren&&n===old);
    $('tkdok').disabled=!n||(ren&&n===old);$('tkdok').textContent=dup&&!ren?'Sobrescribir':ren?'Renombrar':'Guardar';
    $('tkdm').textContent=!n?'Escribe un nombre para la pista.':dup?(ren?'Ya existe una pista con ese nombre: elige otro.':'Ya existe una pista con ese nombre: se sobrescribirá.'):'';if(ren&&dup)$('tkdok').disabled=true};
  inp.oninput=chk;chk();
  const ok=()=>{const n=inp.value.trim();if($('tkdok').disabled)return;
    if(ren){const o={};for(const k of Object.keys(TRKS))o[k===old?n:k]=TRKS[k];TRKS=o;if(TRK_CUR===old)TRK_CUR=n}else{TRKS[n]=cl(PISTA);TRK_CUR=n}
    trksStore();$('dlg').close();trkUI();$('tkmsg').textContent=ren?`Renombrada a «${n}».`:`Guardada como «${n}».`};
  $('tkdok').onclick=ok;inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ok()}};$('tkdno').onclick=()=>$('dlg').close()}
$('dlg').addEventListener('close',()=>{$('dlgx').hidden=false});
$('tked').addEventListener('change',e=>{const t=e.target,row=t.closest('[data-i]');if(!row||!t.dataset.k)return;if(t.dataset.k==='m'){PISTA[+row.dataset.i].m=t.value}else{const v=parseFloat(t.value);if(isNaN(v))return;PISTA[+row.dataset.i][t.dataset.k]=v}trkStore();simReset();simUI()});
$('tked').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  const sv=b.closest('[data-n]');if(sv&&b.dataset.tk){const n=sv.dataset.n;if(!TRKS[n])return;
    if(b.dataset.tk==='load'){PISTA=cl(TRKS[n]);TRK_CUR=n;trkUI();simReset();simUI()}
    else if(b.dataset.tk==='ren')trkNameDlg(n,'ren');
    else if(b.dataset.tk==='del'){if(b.dataset.sure){delete TRKS[n];if(TRK_CUR===n)TRK_CUR='';trksStore();trkUI();$('tkmsg').textContent=`«${n}» eliminada.`}
      else{b.dataset.sure=1;b.textContent='¿Seguro? Eliminar';b.classList.add('pri');setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent='Eliminar';b.classList.remove('pri')}},4000)}}
    return}
  const row=b.closest('[data-i]'),i=row?+row.dataset.i:-1;
  if(b.dataset.add){const t=b.dataset.add;PISTA.push(t==='S'?{t,L:40}:t.length===1?{t,R1:30,R2:30,deg:90,v:0}:{t,R1:25,R2:25,deg:70,link:4,v:0,v2:0})}
  else if(b.dataset.mv){const j=i+(+b.dataset.mv);if(j<0||j>=PISTA.length)return;[PISTA[i],PISTA[j]]=[PISTA[j],PISTA[i]]}
  else if(b.dataset.rm){if(PISTA.length<=1)return;PISTA.splice(i,1)}else return;
  trkStore();trkUI();simReset();simUI()});
function tzUI(){const t=SIM.tz,ty=t.type;$('stz').value=ty;trkUI();$('sdegw').hidden=ty!=='var';$('sr1w').hidden=ty==='std'||ty==='custom';$('sr2w').hidden=ty!=='ese';$('slinkw').hidden=ty!=='ese';
  $('sr1l').textContent=ty==='ese'?'Radio 1ª (izq.)':'Radio';$('sdeg').value=t.deg;$('sdegv').textContent=t.deg+'°';$('sr1').value=t.R1;$('sr1v').textContent=t.R1+' m';$('sr2').value=t.R2;$('sr2v').textContent=t.R2+' m';$('slink').value=t.link;$('slinkv').textContent=t.link+' m'}
function simUI(){tzUI();$('splay').textContent=SIM.play?'Pausa':'Reproducir';document.querySelectorAll('#sspd button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.x===SIM.x));
  $('sman').checked=SIM.manual;$('skmh').disabled=!SIM.manual;$('skmh').value=SIM.kmh;$('skmhv').textContent=SIM.manual?SIM.kmh+' km/h':'auto';$('sbeta').value=SIM.bt;$('sbetav').textContent=SIM.bt+'°';$('sbetaw').hidden=SIM.sc!=='drift';$('sc').value=SIM.sc;
  $('ssetup').innerHTML=`<option value="cur">Reglaje actual</option>`+all().map(c=>`<option value="${esc(c.id)}"${c.id===SIM.cfg?' selected':''}>${esc(c.name)}</option>`).join('');$('ssetup').value=SIM.cfg;
  $('snote').textContent=`${TRS[SIM.sc].name} · ${TZ_NAMES[SIM.tz.type]}. ${SIM.sc==='drift'?'Sin frenar con el pie antes de la curva: levanta en recta, feint y clutch kick o freno de mano '+HB(SIM.cars[0].C).n+' para iniciar y perder velocidad ya cruzado (o pie izquierdo con gas), reducción a mitad de curva solo si faltan RPM, derrape sostenido con contravolante'+(SIM.tz.type==='ese'?', cambio de apoyo a la derecha':'')+' y salida.':'Frenada en recta, entrada con freno residual, vértice y salida acelerando'+(SIM.tz.type==='ese'?', con cambio de apoyo en la ese':'')+'.'} ${SIM.manual?'Velocidad manual: el piloto respeta la de cada tramo (o la general) y conduce con ella.':'Velocidad automática: el piloto va a fondo en recta estirando cada marcha'+(SIM.sc==='drift'?' y entra a la velocidad más rápida que permite el setup.':', frena en el último momento con punta-tacón y entra a la velocidad más rápida que permite el setup.')} Al terminar cada vuelta verás los Resultados. ${SIM.cars[1]?'En azul, el fantasma corre a la vez con su propio setup.':''} Modelo simplificado con valores estimados: sirve para comparar setups, no para predecir tiempos.`}
function openSim(){simLayout();SIM.on=true;SIM.sc=S.dyn.mode==='drift'?'drift':'grip';SIM.kmh=TRS[SIM.sc].v;SIM.tz.R1=SIM.tz.R2=TRS[SIM.sc].R;SIM.cfg='cur';SIM.play=true;$('sim').classList.add('on');document.body.style.overflow='hidden';simColors();simSize();simReset();simUI();SIM.last=0;cancelAnimationFrame(SIM.raf);SIM.raf=requestAnimationFrame(simFrame);$('sclose').focus()}
function closeSim(){SIM.on=false;cancelAnimationFrame(SIM.raf);if(SIM.rec)try{SIM.rec.mr.stop()}catch(e){}$('sim').classList.remove('on');document.body.style.overflow='';$('bsim').focus()}
/* captura: compone vista principal + secundaria en un solo lienzo */
function composite(cvs){const a=$('cv'),b=$('cv2'),h=a.height,bw=Math.round(b.width*h/b.height);cvs.width=a.width+bw;cvs.height=h;const x=cvs.getContext('2d');x.fillStyle=CL.panel;x.fillRect(0,0,cvs.width,h);x.drawImage(a,0,0);x.drawImage(b,a.width,0,bw,h);return cvs}
function recDraw(){composite(SIM.rec.cv)}
function showMedia(html){$('dlgc').innerHTML=html;$('dlg').showModal()}
$('sshot').onclick=()=>{const c=composite(document.createElement('canvas'));let url='';try{url=c.toDataURL('image/png')}catch(e){}
  showMedia(url?`<h2>Captura</h2><img src="${url}" alt="Captura de la simulación" style="max-width:100%;border-radius:8px"><p class="note">Clic derecho o mantén pulsada la imagen para guardarla.</p>`:'<p>Este navegador no deja capturar el lienzo.</p>')};
$('sclip').onclick=()=>{if(SIM.rec)return;const cv=composite(document.createElement('canvas'));if(!cv.captureStream||typeof MediaRecorder==='undefined'){showMedia('<h2>Clip</h2><p>Este navegador no permite grabar vídeo del lienzo. Usa Capturar imagen.</p>');return}
  const types=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm','video/mp4'],mt=types.find(t=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(t))||'';
  let mr;try{mr=new MediaRecorder(cv.captureStream(30),mt?{mimeType:mt}:{})}catch(e){showMedia('<h2>Clip</h2><p>No se pudo iniciar la grabación en este navegador.</p>');return}
  const ch=[];mr.ondataavailable=e=>e.data.size&&ch.push(e.data);mr.onstop=()=>{SIM.rec=null;$('sclip').textContent='Grabar clip 6 s';if(!SIM.on)return;const url=URL.createObjectURL(new Blob(ch,{type:mt||'video/webm'}));showMedia(`<h2>Clip de 6 s</h2><video src="${url}" controls autoplay loop muted style="max-width:100%;border-radius:8px"></video><p class="note">Clic derecho sobre el vídeo para guardarlo.</p>`)};
  SIM.rec={cv,mr};mr.start();$('sclip').textContent='Grabando…';setTimeout(()=>{try{mr.stop()}catch(e){}},6000)};
$('bsim').onclick=openSim;$('sclose').onclick=closeSim;
/* móvil: barra de secciones, ajustes plegados por defecto y tablas en tarjetas (solo interfaz) */
const isMob=()=>innerWidth<=700||innerHeight<=500;
function simLayout(){for(const id of['sopts','stzd']){const d=$(id);if(!isMob())d.open=true;else if(!d.dataset.user)d.open=false}
  if(innerHeight<=500&&innerWidth>innerHeight)requestAnimationFrame(()=>{const sm=$('sim'),c=$('cv');sm.scrollTop+=c.getBoundingClientRect().top-4})}
for(const id of['sopts','stzd'])$(id).querySelector('summary').addEventListener('click',()=>{$(id).dataset.user=1});
document.querySelector('.mnav').addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(!b)return;const g=b.dataset.go,el=g==='aside'?document.querySelector('aside'):g==='views'?document.querySelector('.views'):$(g);
  if(g==='bsim'||g==='bopt'){el.click();return}if(el)el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})});
const tabLabels=()=>{for(const t of document.querySelectorAll('table')){const th=[...t.querySelectorAll('thead th')].map(x=>x.textContent.trim());if(!th.length)continue;for(const tr of t.querySelectorAll('tbody tr'))[...tr.children].forEach((td,i)=>{if(th[i]&&!td.dataset.label)td.dataset.label=th[i]})}};
new MutationObserver(()=>{clearTimeout(tabLabels.t);tabLabels.t=setTimeout(tabLabels,30)}).observe(document.body,{childList:true,subtree:true});
$('splay').onclick=()=>{SIM.play=!SIM.play;simUI()};$('sreset').onclick=()=>{simReset();simUI()};
document.querySelectorAll('#sspd button').forEach(b=>b.onclick=()=>{SIM.x=+b.dataset.x;simUI()});
$('sc').onchange=e=>{SIM.sc=e.target.value;SIM.kmh=TRS[SIM.sc].v;SIM.tz.R1=SIM.tz.R2=TRS[SIM.sc].R;simReset();simUI()};
$('stz').onchange=e=>{SIM.tz.type=e.target.value;simReset();simUI()};
for(const [id,k,u] of[['sdeg','deg','°'],['sr1','R1',' m'],['sr2','R2',' m'],['slink','link',' m']]){$(id).oninput=e=>{SIM.tz[k]=+e.target.value;$(id+'v').textContent=SIM.tz[k]+u};$(id).onchange=()=>{simReset();simUI()}}
$('ssetup').onchange=e=>{SIM.cfg=e.target.value;simReset();simUI()};
$('sman').onchange=e=>{SIM.manual=e.target.checked;simReset();simUI()};
$('skmh').oninput=e=>{SIM.kmh=+e.target.value;$('skmhv').textContent=SIM.kmh+' km/h'};$('skmh').onchange=()=>{simTrack(SIM.cars[0].C);SIM.s=Math.min(SIM.s,SIM.T.len-1)};
$('sbeta').oninput=e=>{SIM.bt=+e.target.value;$('sbetav').textContent=SIM.bt+'°'};
window.addEventListener('resize',()=>{if(SIM.on){simLayout();simSize()}});
document.addEventListener('keydown',e=>{if(!SIM.on||$('dlg').open)return;if(e.key==='Escape'){e.preventDefault();closeSim()}else if(e.key===' '&&!/INPUT|SELECT|BUTTON/.test(e.target.tagName)){e.preventDefault();SIM.play=!SIM.play;simUI()}});
