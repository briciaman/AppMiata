/* Alineado NB1 · Física y setup: neumáticos, diferencial, frenos, freno de mano, balance por fases, pista muestreada, conducción y piloto */
/* ===== MÓDULO SETUP (solo cálculo): neumáticos, diferencial, frenos, balance por fases ===== */
const COMP={calle:{n:'Calle',mu:0.95,heat:1,wear:1,opt:[60,90]},uhp:{n:'UHP',mu:1.03,heat:1.1,wear:1.25,opt:[65,95]},semi:{n:'Semislick (200TW)',mu:1.12,heat:1.25,wear:1.6,opt:[75,100]},slick:{n:'Slick',mu:1.3,heat:1.5,wear:2.2,opt:[85,110]}};
const PRESS_OPT={calle:2.1,uhp:2.0,semi:1.9,slick:1.7};
const LSD={open:{n:'Abierto',pw:0,cs:0,cap:12},tor:{n:'Torsen',pw:.45,cs:.15,cap:28},visc:{n:'Viscoso',pw:.3,cs:.1,cap:20},welded:{n:'Soldado',pw:1,cs:1,cap:85},w1:{n:'Discos 1 vía',pw:.6,cs:0,cap:60},w15:{n:'Discos 1,5 vías',pw:.6,cs:.3,cap:75},w2:{n:'Discos 2 vías',pw:.6,cs:.6,cap:80}};
const LSDTXT={open:'Entrada libre, vértice neutro. A la salida la rueda interior patina y se pierde tracción. No sirve para derrapar.',
 tor:'Reparte par según agarre. Entrada neutra y salida mejor que un abierto, pero con la rueda interior descargada actúa casi como abierto y el derrape se corta.',
 visc:'Bloqueo suave que se calienta y pierde efecto. Salida algo mejor que abierto; derrapes cortos e irregulares.',
 welded:'Bloqueo total siempre. Entrada estable que empuja recto, subvira en curva lenta y castiga palieres, pero sostiene el derrape como ninguno.',
 w1:'Bloquea solo con gas. Entrada libre y ágil, salida con tracción. Sostiene ángulo acelerando pero se suelta al levantar.',
 w15:'Bloqueo fuerte con gas y parcial reteniendo. Entrada estable y mucha tracción a la salida. El más equilibrado para pista y drift.',
 w2:'Bloquea igual con y sin gas. Entrada muy estable, algo subviradora. Ideal para entradas largas de drift y transiciones.'};
const ACK={pos:{n:'Positivo',r:0.87},par:{n:'Paralelo',r:1},anti:{n:'Anti-Ackermann',r:1.06}};
const LOCKS=[[37.3,'Serie'],[43,'Espaciadores'],[55,'Kit'],[60,'Kit'],[65,'Kit']];
const PSI=b=>b*14.504;
const ackType=C=>{const r=C.lockO/C.lockI;return r<0.95?'pos':r>1.02?'anti':'par'};
const SR=15; /* relación de dirección estimada, volante:rueda */
/* freno de mano: 0 = de serie (palanca y cable: bloquea limpio las dos traseras, más lento y con menos fuerza), 1 = hidráulico (directo y rápido) */
const HB=C=>C.dyn.ebrake?{f:0.95,n:'hidráulico',hy:true,w0:0.15,w1:0.55,rr:1.4}:{f:0.75,n:'de serie',hy:false,w0:0.25,w1:0.7,rr:1.1};
function tyreCap(w,A,comp,tf=1){if(w.load<=1)return 0;const P=patch(w,A,w.load),c=COMP[comp]||COMP.calle,po=PRESS_OPT[comp]||2;
  const q=Math.min(1.02,0.72+0.28*P.frac-0.18*Math.max(0,P.pmax-1.35)),pf=Math.max(0.78,1-0.5*(A.press-po)**2),wf=(A.tw/195)**0.22,ls=1-0.1*(w.load/2520-1);
  return c.mu*q*pf*wf*ls*w.load*tf}
/* uso del círculo de fricción por eje; B>0 subviraje, B<0 sobreviraje */
function axles(C,a,ay,ax,o={}){const D=C.dyn,mg=MASS*9.81,L=LSD[D.lsd]||LSD.open,tf=o.tf||{},g={};
  for(const k of['FL','FR','RL','RR'])g[k]=tyreCap(a[k],k[0]==='F'?C.f:C.r,k[0]==='F'?D.compF:D.compR,tf[k]||1);
  const cF=g.FL+g.FR,cR=g.RL+g.RR,fyF=0.52*mg*Math.abs(ay),fyR=0.48*mg*Math.abs(ay);
  let fxF=0,fxR=0,lost=0;
  if(ax<0){const Fb=-ax*mg;fxF=Fb*D.bias/100;fxR=Fb-fxF}
  if(ax>0){const Fd=ax*mg,gi=Math.min(g.RL,g.RR),go=Math.max(g.RL,g.RR),cap=2*gi+L.pw*(go-gi);fxR=Math.min(Fd,cap);lost=Math.max(0,Fd-cap)}
  if(o.eb)fxR=Math.max(fxR,(o.eb===true?0.95:+o.eb)*cR);
  const uF=Math.hypot(fyF,fxF)/Math.max(1,cF),uR=Math.hypot(fyR,fxR)/Math.max(1,cR);
  let B=uF-uR+0.3*C.f.toe+0.4*C.r.toe;
  if(ax<0)B+=0.12*L.cs;else if(ax>0.05)B+=lost/mg*0.8;else B+=0.08*L.pw*Math.min(1,Math.abs(ay));
  return{cF,cR,uF,uR,B,lost,g,fxF,fxR}}
function ayMax(C){let lo=0.2,hi=2;for(let i=0;i<14;i++){const m=(lo+hi)/2,x=axles(C,calc(C,0,m,0),m,0);Math.max(x.uF,x.uR)>1?hi=m:lo=m}return lo}
function phases(C){const D=C.dyn,am=ayMax(C),st=(ay,ax,eb)=>Object.assign(axles(C,calc(C,0,ay,ax),ay,ax,{eb}),{ay,ax});
  const P=D.mode==='drift'?{entry:st(0.5*am,-0.25,HB(C).f),apex:st(0.8*am,0.2),exit:st(0.5*am,0.35)}:{entry:st(0.6*am,-0.45),apex:st(0.95*am,0),exit:st(0.65*am,0.3)};
  P.amax=am;P.pitch=calc(C,0,0,-1).pitch;return P}
const betaMax=(C,R)=>Math.min((C.lockI+C.lockO)/2+Math.atan(WB/1000/R)/D2R+1,(LSD[C.dyn.lsd]||LSD.open).cap);
const balLbl=B=>Math.abs(B)<0.05?'Neutro':B>0?(B>0.2?'Subviraje fuerte':'Subviraje leve'):(B<-0.2?'Sobreviraje fuerte':'Sobreviraje leve');
function diagnose(C,a,P){const D=C.dyn,t=[],add=(l,s)=>t.push([l,s]),L=LSD[D.lsd]||LSD.open,ak=ackType(C),cF=C.f.camber,cR=C.r.camber,B=P.apex.B,Be=P.entry.B,Bx=P.exit.B;
  if(D.mode==='grip'){
    if(B>0.08)add('a',`Subvira en el vértice. Prueba estabilizadora delantera más fina o trasera más gruesa, más caída negativa delante o 0,1 a 0,2 bar menos delante.`);
    else if(B<-0.08)add('a','Sobrevira en el vértice. Prueba estabilizadora trasera más fina, menos muelle trasero o algo más de convergencia trasera.');
    else add('ok','Balance neutro en el vértice: buen punto de partida para pista.');
    if(Be<-0.06)add('a','Se suelta al frenar entrando. Lleva el reparto de frenada más adelante o usa un autoblocante de 1,5 vías en vez de 2 vías.');
    if(Bx<-0.08)add('a','Sobreviraje de potencia a la salida: suaviza muelle o barra trasera, o usa un diferencial con menos bloqueo.');
    if(P.exit.lost>40)add('a','La rueda trasera interior patina al acelerar a la salida. Un Torsen o un autoblocante de discos 1,5 vías daría más tracción.');
    if(D.lsd==='welded')add('a','Diferencial soldado en pista: subvira en curva lenta y castiga neumáticos y palieres. Para grip encaja mejor un 1,5 vías.');
    if(cF>-1.5)add('a',`Caída delantera ${fmt(cF,1)}°: para pista con el balanceo de un NB suele ir mejor entre −2° y −3°.`);else if(cF<-3.5)add('a','Mucha caída delantera para pista: perderás frenada y gastarás el interior.');
    if(cR>-1)add('a','Poca caída trasera para grip: entre −1,5° y −2,2° mejora el apoyo trasero.');
    if(C.f.toe>0.1)add('a','Mucha convergencia delantera: entrada perezosa. En pista suele ir entre 0 y −0,05° por rueda.');
    if(C.f.caster<5)add('a','Poco avance: con 5,5° a 7° ganas caída al girar y apoyo delantero.');
    if(D.bias>72)add('a','Reparto de frenada muy delantero: bloqueará delante y alargará la frenada.');
    if(D.compF!==D.compR)add('a','Compuestos distintos delante y detrás: manda el eje con menos agarre. Úsalo solo si compensas el balance a propósito.');
  }else{
    if(L.cap<40)add('r',`Diferencial ${L.n.toLowerCase()}: no sostiene el derrape, la rueda interior patina y el ángulo se corta. Necesitas soldado o discos de 1,5 o 2 vías.`);else add('ok',`${L.n}: bloqueo suficiente para sostener el derrape.`);
    if(!D.ebrake)add('a','Freno de mano de serie: bloquea limpio las dos traseras pero entra lento y con poca fuerza. Sirve para iniciar en curvas cerradas, no para transiciones ni correcciones rápidas. El hidráulico es directo y se puede usar en los cambios de apoyo.');else add('ok','Freno de mano hidráulico: entradas, transiciones y correcciones rápidas.');
    const bm=betaMax(C,25);
    if(C.lockI<42)add('a',`Con ${fmt(C.lockI,1)}° de giro el ángulo sostenible ronda ${fmt(bm,0)}°. Con separadores de cremallera (~43°) o kit de ángulo ganas margen de contravolante.`);
    if(C.lockI>=45&&ak==='pos')add('a','Mucho giro con Ackermann positivo: las ruedas delanteras se pelean al contravolantear. Paralelo o anti-Ackermann tiran mejor en ángulo.');
    if(C.f.caster<6)add('a','Más avance (6° a 8°) ayuda a que el volante vuelva solo al soltarlo y gana caída al girar.');
    if(cF>-2)add('a','Poca caída delantera para drift: entre −2,5° y −4° la rueda exterior pisa plana con todo el giro metido.');
    if(cR<-1.5)add('a','Mucha caída trasera para drift: entre −0,5° y −1,2° tendrás más tracción para empujar el ángulo.');
    if(C.f.toe>0.05)add('a','Convergencia delantera: abre un poco (0 a −0,1° por rueda) para responder mejor en las transiciones.');
    if(Be>0.05)add('a','Cuesta iniciar el derrape con este reparto: freno de mano, menos frenada delante o barra delantera más gruesa.');
    if(COMP[D.compR].mu>COMP[D.compF].mu)add('a','Llevas más agarre detrás que delante: costará mantener ángulo y la delantera irá corta.');
    if(C.r.press<C.f.press)add('a','En drift la trasera suele ir con más presión que delante (2,2 a 2,8 bar) para deslizar progresivo y que aguante el neumático.');
    if(a.share<0.55)add('a','Reparto de balanceo muy trasero: la trasera rompe brusca. En drift suele ir mejor un delantero algo más rígido.');
  }
  if(C.r.toe<0)add('r','Divergencia trasera: inestable en frenada y cambios de apoyo, con riesgo de trompo. Déjala entre 0 y +0,15° por rueda.');
  if(D.mode==='grip')for(const [x,k,n] of[['f','compF','delanteros'],['r','compR','traseros']]){const po=PRESS_OPT[D[k]];if(Math.abs(C[x].press-po)>0.3)add('a',`Presión ${n} ${fmt(C[x].press,2)} bar (${fmt(PSI(C[x].press),0)} psi): un ${COMP[D[k]].n.toLowerCase()} rinde mejor cerca de ${fmt(po,1)} bar en frío.`)}
  return t}
const meter=(l,B,gB)=>{const p=v=>(50+Math.max(-0.5,Math.min(0.5,v))*100).toFixed(1);return`<div class="meter"><div class="mh"><b>${l}</b><span>${balLbl(B)}</span></div><div class="bar"><i class="pt" style="left:${p(B)}%"></i>${gB!=null?`<i class="pt g" style="left:${p(gB)}%"></i>`:''}</div><div class="lb"><span>Sobreviraje</span><span>Subviraje</span></div></div>`};
let PH=null;
function renderDiag(a){const P=phases(S),G=ghostOn&&ghost?phases(ghost):null,m=S.dyn.mode;PH=P;
  document.querySelectorAll('#mode button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===m));
  const ph=[['entry','Entrada'],['apex','Vértice'],['exit','Salida']];
  $('diag').innerHTML=`<h3>Balance por fases y diagnóstico <span class="note">enfoque ${m==='drift'?'Drift':'Pista / Grip'}${G?' · azul: fantasma':''}</span></h3><div class="meters">${ph.map(([k,l])=>meter(l,P[k].B,G&&G[k].B)).join('')}</div>
  <p class="note" style="margin:0 0 6px">${m==='drift'?'En drift la entrada y el sostenido deben tirar a sobreviraje controlable; la salida, a recuperar tracción.':'En pista buscas casi neutro en el vértice, estable al frenar y con tracción a la salida.'} Agarre lateral máximo estimado ${fmt(P.amax,2)} G.</p>
  <ul class="tips">${diagnose(S,a,P).map(([l,s])=>`<li class="al ${l==='ok'?'ok':l}"><b>${l==='ok'?'OK':l==='r'?'OJO':'CONSEJO'}</b><span>${s}</span></li>`).join('')}</ul>`;
  return P}
function sheetData(C){const a=calc(C,0),P=phases(C),D=C.dyn,L=LSD[D.lsd],r=[];const g=(t)=>r.push([t]),row=(l,v)=>r.push([l,v]);
  const ax=(x,n)=>{const A=C[x];g(n);row('Caída',fmt(A.camber,2)+'°');if(x==='f'){row('Avance',fmt(A.caster,2)+'°');row('Inclinación pivote',fmt(A.kpi,1)+'°')}row('Convergencia por rueda',sg(A.toe,2)+'°');row('Altura centro rueda a aleta',fmt(A.height,0)+' mm');row('Llanta',`${A.rimW}x${A.rim} ET${A.et}${A.spacer?` + separador ${A.spacer} mm`:''}`);row('Neumático',`${A.tw}/${A.asp} R${A.rim} · ${COMP[D[x==='f'?'compF':'compR']].n}`);row('Presión en frío',`${fmt(A.press,2)} bar · ${fmt(PSI(A.press),0)} psi`)};
  g('General');row('Nombre',C.name||'Reglaje actual');row('Enfoque',D.mode==='drift'?'Drift':'Pista / Grip');
  ax('f','Eje delantero');ax('r','Eje trasero');
  g('Dirección');row('Giro máximo interior / exterior',`${fmt(C.lockI,1)}° / ${fmt(C.lockO,1)}°`);row('Ackermann',ACK[ackType(C)].n);row('Ángulo de derrape sostenible (R 25 m)','~'+fmt(betaMax(C,25),0)+'°');
  g('Suspensión');row('Muelles del. / tras.',`${fmt(D.kf,1)} / ${fmt(D.kr,1)} kg/mm`);row('Clics del. / tras.',`${D.cf} / ${D.cr}`);row('Estabilizadoras del. / tras.',`${D.arbF?D.arbF+' mm':'sin barra'} / ${D.arbR?D.arbR+' mm':'sin barra'}`);row('Rigidez al balanceo delante',fmt(a.share*100,0)+'%');
  g('Transmisión y frenos');row('Diferencial',L.n);row('Reparto de frenada delante',D.bias+'%');row('Freno de mano',D.ebrake?'Hidráulico':'De serie (palanca)');row('Cabeceo frenando a 1 G',fmt(P.pitch,2)+'°');
  g('Resultados');row('Caída real del. / tras. (recto)',`${fmt(a.FL.camb,2)}° / ${fmt(a.RL.camb,2)}°`);row('Vía del. / tras.',`${fmt(2*a.FL.cy,0)} / ${fmt(2*a.RL.cy,0)} mm`);row('Scrub radius',fmt(a.scrub,0)+' mm');row('Agarre lateral máximo',fmt(P.amax,2)+' G');
  row('Balance entrada / vértice / salida',`${balLbl(P.entry.B)} / ${balLbl(P.apex.B)} / ${balLbl(P.exit.B)}`);
  return{r,tips:diagnose(C,a,P)}}
function openSheet(){const d=sheetData(Object.assign(cl(S),{name:(all().find(x=>x.id===cur)||{}).name}));
  const txt=d.r.map(x=>x.length===1?`\n== ${x[0]} ==`:`${x[0]}: ${x[1]}`).join('\n').trim()+'\n\n== Diagnóstico ==\n'+d.tips.map(t=>'- '+t[1]).join('\n');
  $('dlgc').innerHTML=`<h2>Ficha del setup</h2><div class="scroll"><table class="sheet">${d.r.map(x=>x.length===1?`<tr><th colspan="2">${esc(x[0])}</th></tr>`:`<tr><td>${esc(x[0])}</td><td>${esc(x[1])}</td></tr>`).join('')}</table></div><h3 style="margin-top:12px">Diagnóstico</h3><ul class="tips">${d.tips.map(([l,s])=>`<li class="al ${l==='ok'?'ok':l}"><span>${s}</span></li>`).join('')}</ul>
  <div class="save"><button class="pri" id="shcopy">Copiar como texto</button><span class="note" id="shmsg"></span></div><textarea id="shtxt" aria-label="Ficha en texto" readonly>${esc(txt)}</textarea>`;
  $('shcopy').onclick=async()=>{try{await navigator.clipboard.writeText(txt);$('shmsg').textContent='Copiada.'}catch(e){$('shtxt').select();$('shmsg').textContent='Selecciona el texto de abajo y cópialo.'}};
  $('dlg').showModal()}
function selRow(k,l,opts){return`<div class="row"><label for="dk_${k}"><span>${l}</span><select id="dk_${k}" data-dk="${k}">${opts.map(([v,n])=>`<option value="${v}"${S.dyn[k]===v?' selected':''}>${n}</option>`).join('')}</select></label></div>`}
function buildPane(){
  let h='';const D=S.dyn;
  if(tab==='d')h=PD.map(r=>rowHTML('d',...r,D)).join('')+PARB.slice(0,2).map(r=>rowHTML('d',...r,D)).join('')+`<p class="note">Rigidez al balanceo = muelles (relación de palanca aprox. 0,72 delante y 0,75 detrás) + estabilizadoras (la de serie del NB1 1.8 ronda 19 mm delante y 12 mm detrás; la rigidez crece con el diámetro a la cuarta). Los clics se cuentan como rigidez en la transición. Valores estimados.</p>`;
  else if(tab==='g')h=`<p class="note" style="margin:8px 0 2px">Giro máximo</p><div class="opts">${LOCKS.map(([v,l])=>`<button data-lock="${v}" aria-pressed="${Math.abs(S.lockI-v)<0.05}">${l} ${fmt(v,v%1?1:0)}°</button>`).join('')}</div>
    <p class="note" style="margin:8px 0 2px">Ackermann (rueda exterior respecto a la interior)</p><div class="opts">${Object.entries(ACK).map(([k,o])=>`<button data-ack="${k}" aria-pressed="${ackType(S)===k}">${o.n}</button>`).join('')}</div>`+PG.map(r=>rowHTML('g',...r,S)).join('')+`<p class="note">Serie con brazos de serie: 37,3° y 32,5° (Ackermann positivo). Espaciadores de cremallera ~43°; kits de ángulo 55 a 65°. Positivo: la interior gira más (bueno en curva lenta de calle). Paralelo: ambas igual (neutro, típico en drift). Anti: la exterior gira más, ayuda en mucho ángulo.</p>`;
  else if(tab==='n'){const sq=['rim','rimW','tw','asp'].every(k=>S.f[k]===S.r[k]);
    h=selRow('compF','Compuesto delantero',Object.entries(COMP).map(([k,c])=>[k,c.n]))+selRow('compR','Compuesto trasero',Object.entries(COMP).map(([k,c])=>[k,c.n]))+
    `<p class="note" style="margin:8px 0 2px">Medidas: ahora ${sq?'cuadrado':'escalonado'} (del. ${S.f.tw}/${S.f.asp} R${S.f.rim}, tras. ${S.r.tw}/${S.r.asp} R${S.r.rim})</p><div class="opts"><button data-stag="sq" aria-pressed="${sq}">Cuadrado (trasera = delantera)</button><button data-stag="st" aria-pressed="${!sq}">Escalonado (+20 mm y +1" detrás)</button></div>`+
    rowHTML('f','press','Presión delantera en frío',0.8,3,0.05,'bar',S.f)+`<p class="note" id="psiF"></p>`+rowHTML('r','press','Presión trasera en frío',0.8,3,0.05,'bar',S.r)+`<p class="note" id="psiR"></p>`+
    `<p class="note">La presión cambia la huella: más presión estrecha y acorta la pisada y carga el centro; menos la ensancha y carga los hombros. Presión óptima en frío estimada: calle 2,1 bar, semislick 1,9, slick 1,7.</p>`}
  else if(tab==='t')h=selRow('lsd','Diferencial',Object.entries(LSD).map(([k,l])=>[k,l.n]))+`<p class="note" id="lsdtxt">${LSDTXT[D.lsd]}</p>`+rowHTML('d',...PARB[2],D)+
    `<div class="row"><label for="dk_ebrake"><span>Freno de mano</span><select id="dk_ebrake" data-dk="ebrake"><option value="0"${D.ebrake?'':' selected'}>De serie (palanca)</option><option value="1"${D.ebrake?' selected':''}>Hidráulico</option></select></label></div><p class="note">El reparto de frenada decide qué eje se satura al frenar entrando: más delante estabiliza, más detrás ayuda a rotar. El de serie bloquea limpio las dos traseras pero es lento y flojo: solo sirve para iniciar. El hidráulico actúa al instante y se puede usar para iniciar, alargar, colocar y en las transiciones. Frenando a 1 G el coche cabecea unos ${PH?fmt(PH.pitch,1).replace('−',''):'–'}° hacia delante.</p>`;
  else h=PF.filter(r=>tab==='f'||!r[6]).map(r=>rowHTML(tab,...r.slice(0,6),S[tab])).join('')+`<p class="note">Caída negativa: la parte de arriba de la rueda va hacia dentro. Convergencia positiva cierra (punta hacia dentro), negativa abre.</p>`;
  h+=`<div class="save" style="margin-top:12px"><button id="bstock">Volver a ${{g:'dirección',d:'suspensión',n:'neumáticos',t:'frenos y diferencial'}[tab]||'cotas'} de serie</button></div>`;
  $('pane').innerHTML=h;psiTxt();
  $('bstock').onclick=()=>{const p=PRESETS[0],pd=p.dyn;if(tab==='g'){S.lockI=p.lockI;S.lockO=p.lockO;S.dyn.ack='pos'}else if(tab==='d')for(const k of['kf','kr','cf','cr','arbF','arbR'])S.dyn[k]=pd[k];
    else if(tab==='n'){S.dyn.compF=pd.compF;S.dyn.compR=pd.compR;S.f.press=p.f.press;S.r.press=p.r.press}else if(tab==='t')for(const k of['lsd','bias','ebrake'])S.dyn[k]=pd[k];else S[tab]=cl(p[tab]);cur='';buildPane();render()}}
function psiTxt(){for(const [k,x] of[['psiF','f'],['psiR','r']])if($(k))$(k).textContent=`${fmt(PSI(S[x].press),1)} psi · óptimo ${COMP[S.dyn[x==='f'?'compF':'compR']].n.toLowerCase()} ~${fmt(PRESS_OPT[S.dyn[x==='f'?'compF':'compR']],1)} bar`}
$('pane').addEventListener('change',e=>{const t=e.target,k=t.dataset.dk;if(!k)return;S.dyn[k]=t.type==='checkbox'?(t.checked?1:0):k==='ebrake'?+t.value:t.value;cur='';if(k==='lsd')$('lsdtxt').textContent=LSDTXT[t.value];psiTxt();render()});
$('pane').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.lock){S.lockI=+b.dataset.lock;S.lockO=Math.round(S.lockI*ACK[S.dyn.ack||ackType(S)].r*10)/10}
  else if(b.dataset.ack){S.dyn.ack=b.dataset.ack;S.lockO=Math.round(S.lockI*ACK[b.dataset.ack].r*10)/10}
  else if(b.dataset.stag){for(const k of['rim','et','asp'])S.r[k]=S.f[k];if(b.dataset.stag==='sq'){S.r.tw=S.f.tw;S.r.rimW=S.f.rimW}else{S.r.tw=Math.min(265,S.f.tw+20);S.r.rimW=Math.min(10,S.f.rimW+1)}}
  else return;cur='';buildPane();render()});
document.querySelectorAll('#mode button').forEach(b=>b.onclick=()=>{S.dyn.mode=b.dataset.m;cur='';render()});
$('bsheet').onclick=openSheet;$('dlgx').onclick=()=>$('dlg').close();
/* ===== MÓDULO PISTA (cálculo puro): tramos → trazado muestreado ===== */
const TRS={grip:{v:60,R:35,name:'Curva de grip'},drift:{v:50,R:25,name:'Curva de drift'}};
const TZ_NAMES={std:'Curva estándar',var:'Curva de grados variables',ese:'Ese izquierda + derecha',custom:'Pista personalizada'};
const TAMB=20,TCAP=3500,TK=0.009,KWEAR=1e-5,INIT=16,FEINT=12,DS=0.5;
const sstep=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
/* tramos de la pista personalizada: S recta {L}; L / R curva {R1,R2,deg,v}; LR / RL combinada {R1,R2,deg,link,v,v2} (v = velocidad de entrada, 0 = la general) */
const PISTA0=[{t:'S',L:60},{t:'L',R1:32,R2:22,deg:90,v:0},{t:'S',L:30},{t:'R',R1:25,R2:25,deg:120,v:0},{t:'LR',R1:24,R2:28,deg:70,link:4,v:0,v2:0},{t:'S',L:50}];
const TRK_N={S:'Recta',L:'Curva izquierda',R:'Curva derecha',LR:'Combinada izq. → dcha.',RL:'Combinada dcha. → izq.'};
/* lista de tramos crudos para cada tipo de trazado */
function trackSegs(sc,tz,custom){const g=[],mm=x=>x==='D'||x==='G'?x:'',S_=(L,v=0,m='')=>g.push({t:'S',L,v:+v||0,m:mm(m)}),A_=(R1,R2,deg,dir,v,src,m='')=>g.push({t:'A',R1,R2,deg,dir,v:v||0,src,m:mm(m)});
  if(tz.type==='custom'){const c=(custom||[]).filter(x=>TRK_N[x.t]);if(!c.length||c[0].t!=='S'||c[0].L<35)S_(40);
    c.forEach((x,i)=>{if(x.t==='S')S_(Math.max(5,+x.L||5),x.v,x.m);else if(x.t==='L'||x.t==='R')A_(+x.R1,+(x.R2||x.R1),+x.deg,x.t==='L'?1:-1,+x.v,[i,'v'],x.m);
      else{const d=x.t==='LR'?1:-1;A_(+x.R1,+x.R1,+x.deg,d,+x.v,[i,'v'],x.m);if(+x.link>0)S_(+x.link,0,x.m);A_(+x.R2,+x.R2,+x.deg,-d,+x.v2,[i,'v2'],x.m)}});
    if(!c.length||c[c.length-1].t!=='S')S_(40)}
  else if(tz.type==='ese'){S_(60);A_(tz.R1,tz.R1,90,1);if(tz.link>0)S_(tz.link);A_(tz.R2,tz.R2,90,-1);S_(65)}
  else if(tz.type==='var'){S_(sc==='grip'?75:60);A_(tz.R1,tz.R1,tz.deg,1);S_(70)}
  else if(sc==='grip'){S_(75);A_(35,35,110,1);S_(75)}else{S_(60);A_(25,25,150,1);S_(65)}
  return g}
/* motor de la NB1 1.8 de 5 marchas: desarrollos y potencia aproximada a la rueda */
const GEARS=[3.136,1.888,1.33,1,0.814],FD=4.1,PWR=88000;
function buildTrack(sc,tz,vC,C,custom,manual){const segs=trackSegs(sc,tz,custom);
  let s=0;for(const g of segs){g.s0=s;if(g.t==='A'){const k1=1/Math.max(5,g.R1),k2=1/Math.max(5,g.R2);g.k1=k1;g.k2=k2;g.L=2*g.deg*D2R/(k1+k2);g.Rmin=Math.min(g.R1,g.R2)}s+=g.L;g.s1=s}
  const P=[],nS=Math.floor(s/DS)+1;let X=0,Y=0,h=0,gi=0;
  for(let i=0;i<nS;i++){const si=i*DS;while(gi<segs.length-1&&si>=segs[gi].s1)gi++;const g=segs[gi],k=g.t==='A'?g.dir*(g.k1+(g.k2-g.k1)*Math.min(1,(si-g.s0)/g.L)):0;
    P.push([X,Y,h,k]);X+=DS*Math.cos(h+k*DS/2);Y+=DS*Math.sin(h+k*DS/2);h+=k*DS}
  P.push([X,Y,h,0]);
  /* curvatura suavizada ±4 m: entradas y cambios de apoyo progresivos */
  const n=P.length,w=8,KS=new Float64Array(n);for(let i=0;i<n;i++){let a=0,c=0;for(let j=Math.max(0,i-w);j<=Math.min(n-1,i+w);j++){a+=P[j][3];c++}KS[i]=a/c}
  const arcs=segs.filter(g=>g.t==='A');
  arcs.forEach((a,i)=>{const pv=arcs[i-1],nx=arcs[i+1];a.i=i;a.prev=pv||null;a.trans=!!pv&&a.s0-pv.s1<25;a.exitLong=!nx||nx.s0-a.s1>=25;a.drift=a.m?a.m==='D':sc==='drift';a.name=`Curva ${i+1} (${a.dir>0?'izq.':'dcha.'}${Math.abs(a.R1-a.R2)>1?`, ${Math.round(a.R1)}→${Math.round(a.R2)} m`:`, ${Math.round(a.R1)} m`})`});
  /* enlaces en drift: recta < 25 m → alarga / cambio de apoyo; 25–60 m → manji (de lado a lado); recta marcada No Drift → la traza limpia (si cabe, ≥ 12 m) */
  const gapSt=(a,b)=>{let st='';for(const g of segs)if(g.t==='S'&&g.s0>=a.s1-0.01&&g.s1<=b.s0+0.01){if(g.m==='G')return'G';if(g.m==='D')st='D'}return st};
  arcs.forEach((a,i)=>{const pv=arcs[i-1];a.dprev=null;a.dtrans=false;a.manji=0;if(!pv||!pv.drift||!a.drift)return;const gap=a.s0-pv.s1,st=gapSt(pv,a);
    if(gap<12||(gap<25&&st!=='G')){a.dtrans=true;a.dprev=pv}
    else if(gap<=60&&st!=='G'){a.dtrans=true;a.dprev=pv;let N=Math.max(1,Math.round(gap/20));if((N%2===1)!==(a.dir!==pv.dir))N++;a.manji=N}});
  arcs.forEach((a,i)=>{const nx=arcs[i+1],gap=nx?nx.s0-a.s1:1e9,st=nx?gapSt(a,nx):(segs[segs.length-1].m||'');a.exL=0;if(!a.drift||(nx&&nx.dtrans))return;
    a.exL=st==='D'?Math.max(25,Math.min(80,gap-(nx&&nx.drift?28:0))):nx&&gap<60?Math.max(6,Math.min(25,0.45*gap)):25});
  arcs.forEach((a,i)=>{const pv=arcs[i-1];if(!a.drift||a.dtrans)return;const av=pv?a.s0-pv.s1-(pv.drift?pv.exL:6):1e9;a.inL=Math.max(8,Math.min(INIT+FEINT,av));a.fe=a.inL*FEINT/(INIT+FEINT)});
  const T={sc,tz,segs,arcs,len:s,P,KS,n,X1:X,Y1:Y,h1:h};
  /* estilo en cada punto: zonas de drift (inicio, curva, enlace, salida) y, en recta, su propio estilo o el de la curva siguiente */
  const mode=new Uint8Array(n),nxA=new Int16Array(n).fill(-1);
  for(let i=0;i<n;i++){const si=i*DS;let g=segs.find(q=>si>=q.s0&&si<q.s1)||segs[segs.length-1];const na=arcs.find(a=>a.s1>si);nxA[i]=na?na.i:-1;
    mode[i]=g.t==='A'?(g.drift?1:0):g.m?(g.m==='D'?1:0):na?(na.drift?1:0):(sc==='drift'?1:0)}
  for(const a of arcs)if(a.drift){const z0=a.dtrans?a.dprev.s1:a.s0-a.inL,z1=a.s1+a.exL;for(let i=Math.max(0,Math.floor(z0/DS));i<n&&i*DS<=z1;i++)mode[i]=1}
  T.mode=mode;
  /* perfil de velocidad del piloto: entra a la velocidad pedida, dentro de la curva no pasa del agarre que estima, frena y acelera con límites reales */
  /* automático (por defecto): el piloto calcula la velocidad óptima de cada curva con el agarre del setup, va a fondo en recta y frena tarde. Manual: respeta la velocidad de cada tramo o la general */
  const am=C?ayMax(C):0.9,capA=a=>(a&&a.drift?0.9:0.97)*am,
    vOpt=a=>!a.drift?Math.min(45,Math.sqrt(capA(a)*9.81*a.Rmin)):Math.min(30,Math.sqrt(0.88*am*9.81*a.Rmin)),
    vE=a=>manual?(a.v>0?a.v:vC*3.6)/3.6:vOpt(a);
  for(const a of arcs)a.vE=vE(a);
  const vTop=sc==='grip'||!manual?48:vC*1.15,dec=(sc==='grip'||!manual||arcs.some(a=>!a.drift)?0.8*Math.min(1.1,am):0.3)*9.81,vmax=new Float64Array(n),arcAt=new Int16Array(n).fill(-1);
  for(let i=0;i<n;i++){const si=i*DS;let v=vTop;
    if(manual)for(const g of segs)if(g.t==='S'&&g.v>0&&si>=g.s0&&si<g.s1)v=Math.min(v,g.v/3.6);
    for(const a of arcs)if(a.manji&&si>a.dprev.s1&&si<a.s0)v=Math.min(v,Math.max(a.dprev.vE,a.vE)*1.1);
    for(const a of arcs)if(si>=a.s0-1&&si<=a.s1+1){arcAt[i]=a.i;const e=si-a.s0,ve=vE(a),kc=Math.max(Math.abs(KS[i]),1e-4),vc=Math.sqrt(capA(a)*9.81/kc);v=Math.min(v,e<0.25*a.L?ve:Math.min(ve*1.05,Math.max(vc,0.8*ve)))}vmax[i]=v}
  const acc=(v,i)=>Math.min((!mode[i]||!manual?0.42:0.25)*9.81,PWR/(MASS*Math.max(v,5))),V=new Float64Array(n);
  /* drift: nada de frenar con el pie antes de la curva. En recta solo levanta (freno motor ~0,2 G); la velocidad sobrante se pierde ya cruzado
     (feint, freno de mano o pie izquierdo con gas) dentro de la zona de entrada y en la propia curva */
  const scrub=new Uint8Array(n);for(let i=0;i<n;i++){const si=i*DS;for(const a of arcs){if(!a.drift)continue;const z0=a.dtrans?a.dprev.s1:a.s0-a.inL;if(si>=z0&&si<=a.s1){scrub[i]=1;break}}}
  const decAt=i=>scrub[i]?0.7*Math.min(1.1,am)*9.81:mode[i]||(nxA[i]>=0&&arcs[nxA[i]].drift)?0.2*9.81:dec;
  V.set(vmax);for(let it=0;it<2;it++){V[0]=Math.min(V[0],V[n-1]);for(let i=1;i<n;i++)V[i]=Math.min(V[i],Math.sqrt(V[i-1]**2+2*acc(V[i-1],i)*DS));for(let i=n-2;i>=0;i--)V[i]=Math.min(V[i],Math.sqrt(V[i+1]**2+2*decAt(i)*DS))}
  T.scrub=scrub;T.v=V;T.arcAt=arcAt;T.am=am;T.manual=!!manual;
  /* fluidez entre curvas enlazadas: ¿hay que frenar en el enlace? */
  T.flow=[];for(const a of arcs)if(a.trans&&!(a.drift&&a.prev.drift)){const i0=Math.floor(a.prev.s1/DS),i1=Math.floor((a.s0+0.25*a.L)/DS);let vm=1e9;for(let i=i0;i<=i1&&i<n;i++)vm=Math.min(vm,V[i]);const vx=V[Math.min(n-1,i0)];if(vm<vx*0.9)T.flow.push({a,prev:a.prev,vx:vx*3.6,vm:vm*3.6})}
  return T}
function idxAt(T,s){const f=s/DS,i=Math.max(0,Math.min(T.n-2,Math.floor(f)));return[i,Math.max(0,Math.min(1,f-i))]}
function pathAt(T,s){if(s<0)return{X:s,Y:0,hd:0};if(s>=T.len){const e=s-T.len;return{X:T.X1+e*Math.cos(T.h1),Y:T.Y1+e*Math.sin(T.h1),hd:T.h1}}
  const [i,f]=idxAt(T,s),a=T.P[i],b=T.P[i+1];return{X:a[0]+(b[0]-a[0])*f,Y:a[1]+(b[1]-a[1])*f,hd:a[2]+(b[2]-a[2])*f}}
const kapAt=(T,s)=>{if(s<0||s>=T.len)return 0;const [i,f]=idxAt(T,s);return T.KS[i]+(T.KS[i+1]-T.KS[i])*f};
function vAt(T,s){const [i,f]=idxAt(T,Math.max(0,Math.min(T.len-0.01,s))),v=T.v[i]+(T.v[i+1]-T.v[i])*f,dv=(T.v[i+1]-T.v[i])/DS;return{v,ax:v*dv/9.81}}
const arcIn=(T,s)=>{const [i]=idxAt(T,Math.max(0,s));const k=T.arcAt[i];return k>=0?T.arcs[k]:null};
/* ===== MÓDULO FÍSICA Y CONDUCCIÓN (cálculo puro) ===== */
function tfac(TH,comp){const o={},c=COMP[comp.f],cr=COMP[comp.r];for(const k in TH){const cc=k[0]==='F'?c:cr,T=(TH[k].T[0]+TH[k].T[1]+TH[k].T[2])/3;o[k]=T<cc.opt[0]?Math.max(0.85,1-0.003*(cc.opt[0]-T)):T>cc.opt[1]?Math.max(0.75,1-0.005*(T-cc.opt[1])):1}return o}
function rubNow(a,u){const r=[];for(const k of['FL','FR','RL','RR']){const w=a[k];if(w.gapD<0&&w.poke>-15)r.push([k,'aleta']);if(w.innerTop-INNER[k[0]==='F'?'f':'r']<0)r.push([k,'amortiguador'])}
  if(Math.abs(u)>0.8){const I=u>0?a.FL:a.FR,O=u>0?a.FR:a.FL,ik=u>0?'FL':'FR',ok=u>0?'FR':'FL';if(I.minY<LOCK.inner)r.push([ik,'paso de rueda interior']);if(LOCK.front-O.maxFront<0)r.push([ok,'paragolpes']);if(LOCK.rear-I.maxRear<0)r.push([ik,'paso de rueda trasero'])}
  return r}
function breakCheck(C,v,eb,R0){const ayP=R0?Math.min(1.2,v*v/(R0*9.81))+0.25:0.45+0.35*Math.min(1,v/20),axK=0.45,A=axles(C,calc(C,0,ayP,axK),ayP,axK,{eb});return{ok:A.uR>=1,uR:A.uR,eb:!!eb}}
function driftPhase(T,s){
  for(const a of T.arcs){if(!a.drift)continue;const L=a.L,ie=a.s0+0.12*L;
    if(!a.dtrans){const z0=a.s0-a.inL,zf=z0+a.fe;
      if(s>=z0&&s<zf)return{ph:'Péndulo (contravolante previo)',a,feint:(s-z0)/a.fe};
      if(s>=zf&&s<ie){const f=(s-zf)/(ie-zf);return{ph:'Clutch kick e inicio',a,init:f,kick:f<0.22?f/0.22:0}}}
    else{const t0=a.dprev.s1,t1=a.s0+0.15*L;if(s>=t0&&s<t1){const f=(s-t0)/(t1-t0),opp=a.dir!==a.dprev.dir;
      if(a.manji){const c=Math.abs(Math.cos(Math.PI*a.manji*f));return{ph:`Manji: enlaza de lado a lado (${a.manji} ${a.manji>1?'cambios':'cambio'})`,a,trans:f,opp,manji:a.manji,kick:c<0.3?1-c/0.3:0}}
      return{ph:opp?'Cambio de apoyo':'Enlace (mismo sentido): alarga el derrape',a,trans:f,opp,kick:f>0.35&&f<0.6?(f-0.35)/0.25:0}}}
    if(s>=a.s0&&s<a.s1)return{ph:'Derrape sostenido',a,sus:1};
    if(a.exL>0&&s>=a.s1&&s<a.s1+a.exL){const e=s-a.s1,h=Math.max(0,a.exL-25);return e<h?{ph:'Alarga el derrape en la recta',a,sus:1,ext:1}:{ph:'Salida',a,exit:(e-h)/Math.min(25,a.exL)}}}
  return{ph:'Recta'}}
function gripPhase(T,s,ax){const a=arcIn(T,s);if(a&&s>=a.s0&&s<a.s1){const f=(s-a.s0)/a.L;return{ph:f<0.3?'Entrada':f<0.7?'Vértice':'Salida',a,f}}
  for(const b of T.arcs){const nx=T.arcs[b.i+1];if(nx&&nx.trans&&s>=b.s1&&s<nx.s0)return{ph:'Transición',a:nx}}
  if(ax<-0.05)return{ph:'Frenada'};for(const b of T.arcs)if(s>=b.s1&&s<b.s1+25)return{ph:'Salida',a:b};return{ph:'Recta'}}
const tyreCirc=C=>Math.PI*(C.r.rim*25.4+2*C.r.tw*C.r.asp/100)/1000;
const rpmOf=(C,v,g)=>v/tyreCirc(C)*60*GEARS[g-1]*FD;
/* piloto agresivo: a fondo en recta estirando cada marcha, frena tarde con punta-tacón y reduce para salir con par; o = {drift, forceGear, hb, auto} */
function driver(C,m,v,ax,inArc,dt,o={}){let act,brake=0,gas=0,clutch=0,hand=0,mid=false;const r=x=>rpmOf(C,v,x),gmin=v<9?1:2;
  if(o.dm&&ax<-0.15){if(o.scrub){act='Pie izquierdo + gas: transfiere peso';brake=Math.min(45,-ax/0.9*60);gas=40}else act='Levanta: freno motor'}
  else if(ax<-0.15){act='Frenando';brake=Math.min(100,-ax/0.9*100)}else if(ax<-0.02){act='Levanta el pie'}
  else if(ax>0.02){gas=!inArc&&o.auto?100:Math.min(100,ax*9.81/Math.max(0.5,PWR/(MASS*Math.max(v,5)))*100);act=gas>=95?'Acelerando a fondo':'Acelerando'}
  else{act=inArc?'Gas parcial':'Mantiene';gas=inArc?30:20}
  if(o.drift&&inArc&&!(o.dm&&brake>0)){gas=Math.max(gas,75);act='Gas: sostiene ángulo'}
  let g=m.gear||2;if(m.shT>0){m.shT-=dt;clutch=100}
  else if(o.forceGear&&g>o.forceGear){g=o.forceGear;m.shT=0.22;m.shA=`Reduce a ${g}ª`}
  else{const brk=!o.dm&&(brake>0||act==='Levanta el pie'),rs=x=>r(x)+(o.spin||0);
    if(r(g)>7000&&g<5){g++;m.shT=0.22;m.shA=`Sube a ${g}ª`}
    else if(g>gmin&&brk&&r(g-1)<6900){g--;m.shT=0.25;m.shA=`Reduce a ${g}ª${brake>0?' (punta-tacón)':''}`}
    /* drift: nunca reduce antes de la curva; solo a mitad de curva si las RPM no dan para sostener el derrape */
    else if(o.dm&&o.drift&&o.sus&&inArc&&g>gmin&&rs(g)<5000&&rs(g-1)<7000){g--;m.shT=0.25;mid=true;m.midT=1.6;m.shA=`Reduce a ${g}ª a mitad de curva: faltan RPM (${Math.round(rs(g+1)/100)*100}) para sostener el derrape`}
    else if(g>gmin&&inArc&&!o.drift&&!o.dm&&r(g-1)<6500&&r(g)<4300){g--;m.shT=0.25;m.shA=`Reduce a ${g}ª`}
    else if(g>gmin&&act.startsWith('Acelerando')&&rs(g)<2800){g--;m.shT=0.25;m.shA=`Reduce a ${g}ª`}}
  if(o.hb){hand=100;clutch=100;gas=Math.min(gas,40)}
  if(m.midT>0)m.midT-=dt;mid=m.midT>0;
  m.gear=g;const lab=m.shT>0?(brake>0?`Frenando, ${m.shA.toLowerCase()}`:m.shA):act==='Frenando'||act.startsWith('Acelerando')?`${act} ${g}ª`:act;
  return{act:lab,brake,gas:m.shT>0?0:gas,clutch,hand,gear:g,mid}}
const newLog=()=>({t:0,usT:0,offMax:0,uFmax:0,osMax:0,uRmax:0,spin:0,initFail:0,transFail:0,lsd:0,washT:0,lockT:0,rub:{},bShort:0,bmax:0,bt:0,arc:{},vmax:0,gmax:0,dist:0,where:{}});
const arcLog=(lg,a)=>lg.arc[a.i]||(lg.arc[a.i]={vIn:0,vMin:1e9,g:0,b:0,us:0,early:0,os:0,off:0,wash:0,brk:0,init:0,trans:0,rub:0,spin:0});
function simCar(C,T,s,p,m,dt){const D=C.dyn,iS=idxAt(T,Math.max(0,Math.min(T.len-0.01,s)))[0],sc=T.mode?(T.mode[iS]?'drift':'grip'):T.sc,pt=pathAt(T,s),va=vAt(T,s),warn=[],lockA=(C.lockI+C.lockO)/2,lg=m.log;
  let v=va.v,ax=va.ax;const kap=kapAt(T,s),dir=kap>=0?1:-1;let ay=v*v*kap/9.81;
  let beta=0,delta=0,bmax=0,eb=false,kick=0,ph='',fG=0,hbA='',susP=false;const cur=arcIn(T,s),al=cur&&s>=cur.s0&&s<cur.s1?arcLog(lg,cur):null;
  if(al){if(!al.vIn)al.vIn=v*3.6;al.vMin=Math.min(al.vMin,v*3.6)}
  const geo=Math.atan(WB/1000*Math.abs(kap))/D2R*dir;
  if(sc==='grip'){const gp=gripPhase(T,s,ax);ph=gp.ph;
    if(gp.f!=null){if(gp.f<0.3)ax=Math.min(ax,-0.12*(1-gp.f/0.3));else if(gp.f>0.7)ax=Math.max(ax,0.2)}
    const over=m.uR>1&&m.uR>m.uF,tb=over?Math.min(28,3+30*(m.uR-1)):1.4*Math.abs(ay);m.beta+=(tb-m.beta)*Math.min(1,dt*3);beta=m.beta*Math.sign(ay||1);
    const to=m.uF>1&&m.uF>=m.uR&&Math.abs(kap)>0.002?(1/Math.abs(kap))*(m.uF-1):0;m.off+=(to-m.off)*Math.min(1,dt*(to>m.off?1.2:0.6));
    delta=geo+2.2*ay*(1+Math.max(0,m.uF-1)*2)-(over?beta*0.9:0);
    if(m.uF>1.02&&m.uF>=m.uR){warn.push(['a','SUBVIRAJE: el delantero no da más, se abre de la trazada']);lg.usT+=dt;if(al){al.us+=dt;if(gp.f!=null&&gp.f<0.35)al.early+=dt}}
    if(over){warn.push(['r','SOBREVIRAJE: la trasera se va, contravolante']);if(al)al.os=Math.max(al.os,Math.abs(beta))}
    lg.offMax=Math.max(lg.offMax,m.off);if(al)al.off=Math.max(al.off,m.off);lg.osMax=Math.max(lg.osMax,Math.abs(beta)*(over?1:0));lg.uFmax=Math.max(lg.uFmax,m.uF);lg.uRmax=Math.max(lg.uRmax,m.uR);
  }else{const dp=driftPhase(T,s),L=LSD[D.lsd]||LSD.open;ph=dp.ph;const a=dp.a,tgt=p.bt;
    const achOf=g=>{const bm=betaMax(C,g.Rmin),ini=m.brk[g.i];return Math.min(tgt,bm,ini&&!ini.ok?10:99)};
    const hb=HB(C);
    /* ¿rompe sin freno de mano? si no, o si la curva es cerrada o se entra rápido, tira del freno de mano (el de serie no sirve en las transiciones) */
    const chk=g=>{if(m.brk[g.i])return m.brk[g.i];let b;
      if(g.dtrans){b=g.dir===g.dprev.dir?{ok:true,uR:1.2}:breakCheck(C,v,0,g.dprev.Rmin);if(!b.ok&&hb.hy)b=breakCheck(C,v,hb.f,g.dprev.Rmin)}
      else{b=breakCheck(C,v,0,0);if(!b.ok||g.Rmin<24||g.deg>=140||v>16){const e=breakCheck(C,v,hb.f,0);if(!b.ok||e.ok)b=e}}
      return m.brk[g.i]=b};
    if(a)bmax=betaMax(C,a.Rmin);
    if(dp.feint!=null){const sn=Math.sin(Math.PI*dp.feint);hbA=`Feint (péndulo) en ${m.gear||2}ª`;beta=-a.dir*(4+3*Math.min(1,v/20))*sn;ay=-a.dir*0.3*sn;delta=-a.dir*7*sn;ax=0.05}
    else if(dp.init!=null){const bc=chk(a),f=dp.init,ach=achOf(a),r=bc.eb?sstep(f*hb.rr):sstep(f)**1.4;kick=bc.eb?0:dp.kick;eb=bc.eb&&f>hb.w0&&f<hb.w1;
      if(bc.eb){arcLog(lg,a).hb=1;hbA=`Freno de mano ${hb.n} (${m.gear||2}ª): inicia y frena cruzado`}else hbA=`Feint + Clutch Kick (${m.gear||2}ª)`;
      if(!bc.ok&&f>0.3){warn.push(['r',bc.eb?`NO ROMPE: el freno de mano ${hb.n} no tiene fuerza para bloquear la trasera a esta velocidad`:'NO ROMPE: el péndulo y el clutch kick no sacan la trasera de agarre']);lg.initFail=1;arcLog(lg,a).init=1}
      beta=a.dir*ach*r;ax=kick?0.35:eb?-0.3:0.1}
    else if(dp.trans!=null){const bc=chk(a),f=dp.trans,b0=a.dprev.dir*achOf(a.dprev),b1=a.dir*achOf(a);
      /* el kick solo cuando hace falta: cambio de sentido o más ángulo que en la curva anterior */
      kick=dp.manji||dp.opp||Math.abs(b1)>Math.abs(b0)+5?dp.kick:0;if(bc.eb&&f>0.3&&f<0.6){eb=true;kick=0;hbA='Freno de mano hidráulico en la transición';arcLog(lg,a).hb=1}else if(kick)hbA=`Clutch kick en la transición (${m.gear||2}ª)`;if(dp.manji&&!eb)hbA=kick?`Manji: cambio de lado con clutch kick (${m.gear||2}ª)`:`Manji: de lado a lado (${m.gear||2}ª)`;
      if(!bc.ok&&f>0.5){warn.push(['r','NO CAMBIA DE APOYO: la trasera recupera agarre en la transición'+(hb.hy?'':' (el freno de mano de serie no sirve aquí)')]);lg.transFail=1;arcLog(lg,a).trans=1}
      if(dp.manji){const A=(Math.abs(b0)+(Math.abs(b1)-Math.abs(b0))*f)*(1-0.3*Math.sin(Math.PI*f));beta=Math.sign(b0||1)*Math.min(A,lockA*0.85)*Math.cos(Math.PI*dp.manji*f);ay=0.55*Math.sign(beta)*Math.min(1,Math.abs(beta)/25)}
      else beta=b0+(b1-b0)*sstep(f);ax=kick?0.3:0.1}
    else if(dp.sus){susP=true;const ach=achOf(a);if(dp.ext){hbA=`Alarga el derrape en la recta (${m.gear||2}ª)`;ay=0.5*a.dir}beta=a.dir*(dp.ext?Math.min(ach,lockA*0.85):ach);ax=Math.max(ax,0.15);lg.bt=tgt;lg.bmax=bmax;if(al)al.b=Math.max(al.b,ach);
      if(L.cap<40){warn.push(['r',`${L.n}: la rueda interior patina y el derrape se cae a ~${fmt(L.cap,0)}°`]);lg.lsd=1}
      if(tgt>bmax+2&&(m.brk[a.i]||{ok:true}).ok&&L.cap>=tgt){m.spin+=dt;lg.spin=1;if(al)al.spin=1;warn.push(['r',`SIN DIRECCIÓN: buscas ${fmt(tgt,0)}° y con este giro solo sostienes ~${fmt(bmax,0)}°. Trompo.`])}
      if(va.ax<-0.12&&hb.hy){eb=true;hbA='Freno de mano: alarga y coloca';if(al)al.hb=1}else if(va.ax<-0.15&&al){al.brk+=dt}
      if(ach<tgt-5)lg.bShort=Math.max(lg.bShort,tgt-ach)}
    else if(dp.exit!=null){beta=a.dir*(a.exL>25?Math.min(achOf(a),lockA*0.85):achOf(a))*(1-sstep(dp.exit));ax=Math.max(ax,0.2)}
    if(m.spin){beta+=Math.sign(beta||dir)*Math.min(180-Math.abs(beta),m.spin*110);v*=Math.max(0.15,1-m.spin*0.45)}
    const sl=Math.abs(beta)>8,r1=Math.min(1,Math.abs(beta)/10),af=4*r1*Math.sign(beta||0);
    if(dp.feint==null)delta=m.spin?-Math.sign(beta)*lockA:geo-beta+af;
    const to=m.uF>1.08&&Math.abs(kap)>0.002?(1/Math.abs(kap))*(m.uF-1):0;m.off+=(to-m.off)*Math.min(1,dt*(to>m.off?1:0.6));
    if(m.uF>1.08&&sl){warn.push(['a','EL MORRO SE ABRE: el delantero no sostiene la trayectoria']);lg.washT+=dt;if(al)al.wash+=dt}
    lg.offMax=Math.max(lg.offMax,m.off);if(al)al.off=Math.max(al.off,m.off);lg.uFmax=Math.max(lg.uFmax,m.uF)}
  let u=delta/lockA;if(Math.abs(u)>1){if(!m.spin){warn.push(['r','Volante a tope']);lg.lockT+=dt}u=Math.sign(u)}
  const a=calc(C,u,ay,ax),A=axles(C,a,ay,ax,{eb:eb?HB(C).f:0,tf:tfac(m.TH,{f:D.compF,r:D.compR})});m.uF=A.uF;m.uR=A.uR;
  if(sc==='drift'&&Math.abs(beta)>8&&!m.spin){A.uR=Math.max(A.uR,1);A.B=Math.min(A.B,-0.15)}
  /* apoyo de cada rueda frente a su carga en parado */
  if(!m.st0){const a0=calc(C,0,0,0);m.st0={FL:a0.FL.load,FR:a0.FR.load,RL:a0.RL.load,RR:a0.RR.load}}
  const load={};for(const k of['FL','FR','RL','RR']){const N=Math.max(0,a[k].load),pc=N/Math.max(1,m.st0[k])*100;load[k]={kg:N/9.81,pc,st:pc<25?'En el aire':pc<70?'Descargada':pc>150?'Apoyo máximo':pc>118?'Gana apoyo':'Normal'}}
  const nl=[-Math.sin(pt.hd),Math.cos(pt.hd)],od=-dir*m.off,X=pt.X+od*nl[0],Y=pt.Y+od*nl[1];
  const rub=rubOn?rubNow(a,u):[];if(rub.length){warn.push(['r','ROCE: '+rub.map(([k,w])=>`${POS[k]} (${w})`).join(', ')]);for(const [k] of rub)lg.rub[k]=1;if(al)al.rub=1}
  /* piloto y motor */
  const spinR=sc==='drift'&&Math.abs(beta)>8?Math.min(2800,Math.abs(beta)/40*2500):0,sIdx=idxAt(T,Math.max(0,Math.min(T.len-0.01,s)))[0];
  const dv=driver(C,m,v,va.ax,!!al,dt,{drift:sc==='drift'&&Math.abs(beta)>8,dm:sc==='drift',sus:susP,scrub:!!(T.scrub&&T.scrub[sIdx]),spin:spinR,hb:eb,auto:!T.manual});if(kick){dv.clutch=100;dv.gas=100}if(sc==='drift'&&hbA&&!(m.shT>0&&dv.mid))dv.act=hbA;
  if(dv.mid&&al)al.mid=1;
  const rpm=Math.min(7400,rpmOf(C,v,dv.gear)+1900*Math.sin(Math.PI*Math.min(1,kick))+spinR);
  if(al)al.g=Math.max(al.g,Math.abs(ay));lg.vmax=Math.max(lg.vmax,v*3.6);lg.gmax=Math.max(lg.gmax,Math.abs(ay));
  return{X,Y,hd:pt.hd,yaw:pt.hd+beta*D2R,beta,delta,u,v,ay:ay/Math.max(1,sc==='grip'?Math.max(A.uF,A.uR):1),ax,ph,eb,kick,rpm,torque:1+0.6*Math.sin(Math.PI*Math.min(1,kick)),gear:dv.gear,act:dv.act,mid:dv.mid,load,mode:sc,brake:dv.brake,gas:dv.gas,clutch:dv.clutch,hand:dv.hand,a,A,warn,rub,bmax,sw:delta*SR,dir,arc:cur}}
function thermo(C,st,TH,dt){const D=C.dyn,a=st.a,v=st.v,drift=Math.abs(st.beta)>8;
  for(const k of['FL','FR','RL','RR']){const isF=k[0]==='F',A=isF?C.f:C.r,comp=COMP[isF?D.compF:D.compR],w=a[k],u=isF?st.A.uF:st.A.uR;
    let vs=v*Math.sin(Math.min(1.3,u)*6*D2R)+v*Math.abs(A.toe)*D2R+v*0.05*Math.min(1.5,Math.abs(st.ax));
    if(!isF&&(drift||st.eb))vs=st.eb?v:v*Math.sin(Math.abs(st.beta)*D2R)+0.25*v;
    if(isF&&drift)vs+=v*Math.abs(Math.abs(a.FL.yaw)-Math.abs(a.FR.yaw))*D2R*0.6;
    const P=w.load*comp.mu*vs*comp.heat+0.02*w.load*v,pa=patch(w,A,w.load),N=pa.N,z=[0,0,0];
    pa.s.forEach((s,i)=>{z[i<N/3?0:i<2*N/3?1:2]+=pa.p[i]});
    const ext=Math.sign(w.side*Math.sign(st.ay||1))<0?2:0,ul=Math.min(1,u)*0.15,po=PRESS_OPT[isF?D.compF:D.compR];
    z[1]*=(A.press/po)**1.2;let tot=z[0]+z[1]+z[2]||1;for(let i=0;i<3;i++)z[i]/=tot;z[ext]+=ul;z[2-ext]=Math.max(0,z[2-ext]-ul);
    const th=TH[k],mean=(th.T[0]+th.T[1]+th.T[2])/3;
    for(let i=0;i<3;i++){const dT=th.T[i]-TAMB;th.T[i]+=(3*P*z[i]/TCAP-TK*(1+v/25)*dT*(1+Math.max(0,dT)/80)+0.15*(mean-th.T[i]))*dt;
      th.W[i]=Math.min(100,th.W[i]+P*z[i]*KWEAR*comp.wear*(1+Math.max(0,th.T[i]-comp.opt[1])/40)*dt)}}}
