/* Alineado NB1 · Optimizador (cálculo puro, con candados) */
/*OPT*//* ===== MÓDULO OPTIMIZADOR (cálculo puro) =====
   Entrada: o = {use, eng, lsd, fd, susp, kf, kr, arms, rarms, ebj, steer, fen, ebrake, compF, compR, f:{rueda}, r:{rueda}, v:{reglajes}, lk:{clave:true}}
   Salida: tabla de reglajes con rango, valor final y origen (bloqueado / optimizado / compensado), hardware, avisos y reglaje candidato C. */
const OPT_USE={grip:'Grip / Circuito',drift:'Drift',tramo:'Tramo / Fast Road',calle:'Calle / Daily deportivo'};
const OPT_ENG={b6:['1.6 16v B6ZE (~110 cv)',0],bp:['1.8 16v BP-4W de serie (~140 cv)',1],bpm:['1.8 BP-4W preparado (155-175 cv)',2],turbo:['1.6 / 1.8 turbo o compresor (+200 cv)',3]};
const OPT_SUSP={oem:'De serie / OEM',low:'Muelles rebajados + amortiguador deportivo',coil:'Roscada genérica / otras marcas',br:'BC Racing BR (válvula lineal, 30 clics)',ds:'BC Racing DS (válvula digresiva, 30 clics)'};
const OPT_FEN={stock:['De serie sin tocar',-3],rolled:['Labio doblado (fender rolling)',6],wide:['Aletas ensanchadas',30]};
const OPT_FD=[['3.909','3,909'],['4.100','4,100 (1.8 de serie)'],['4.300','4,300 (1.6 de serie)'],['4.778','4,778']];
const OPT_STEER={oem:['De serie (37,3°)',37.3],rack:['Espaciadores de cremallera (~43°)',43],kit:['Angle kit / manguetas (~58°)',58]};
/* reglajes que el asistente calcula: clave, etiqueta, unidad, mín, máx, paso, decimales */
const OPT_TUN=[['hF','Altura del. (centro rueda a aleta)',' mm',240,380,1,0],['hR','Altura tras. (centro rueda a aleta)',' mm',240,380,1,0],
  ['cf','Caída delantera','°',-6,3,0.05,2],['cs','Avance','°',2,9,0.05,2],['tf','Convergencia del. por rueda (+ cierra)','°',-1,1,0.01,2],
  ['cr','Caída trasera','°',-6,3,0.05,2],['tr','Convergencia tras. por rueda','°',-1,1,0.01,2],
  ['pf','Presión del. en frío',' bar',0.8,3,0.05,2],['pr','Presión tras. en frío',' bar',0.8,3,0.05,2],
  ['cl','Clics amortiguador del. (0 blando, 30 duro)',' clics',0,30,1,0],['clr','Clics amortiguador tras.',' clics',0,30,1,0],
  ['arbF','Estabilizadora del. Ø (0 = sin barra)',' mm',0,30,1,0],['arbR','Estabilizadora tras. Ø (0 = sin barra)',' mm',0,22,1,0],['bias','Reparto de frenada delante','%',50,80,1,0]];
const OPT_TK=OPT_TUN.map(t=>t[0]);
const OPT_HW=['eng','lsd','fd','susp','kf','kr','arms','rarms','ebj','steer','fen','ebrake','compF','compR',...['rim','rimW','et','spacer','tw','asp'].flatMap(k=>['f.'+k,'r.'+k])];
const BAL_T={grip:{e:0.02,a:0,x:-0.05},tramo:{e:0.06,a:0.05,x:0},calle:{e:0.1,a:0.1,x:0.05},drift:{e:-0.3,a:-0.05,x:-0.2}};
const EFFECT={hF:['bajar más el morro reduce recorrido y acerca la rueda a la aleta','subir el morro sube el centro de gravedad y hace falta más caída'],hR:['bajar la trasera reduce recorrido y el apoyo trasero se satura antes','subir la trasera da rake hacia delante: más rotación y menos estabilidad'],
  cf:['más caída de la recomendada gasta el interior y resta frenada','menos caída de la recomendada: el exterior trabaja de hombro y el delantero satura antes'],cs:['','poco avance: menos caída dinámica al girar y menos autocentrado'],
  tf:['abrir de más hace el coche nervioso en recta','cerrar de más hace la entrada perezosa'],cr:['más caída trasera resta tracción al acelerar','menos caída trasera da más tracción con gas pero menos apoyo lateral'],
  tr:['poca convergencia trasera: menos estabilidad','mucha convergencia trasera: estable pero frena el coche y calienta'],pf:['presión baja: más huella pero flanco blando y respuesta lenta','presión alta: menos huella y menos agarre delante'],
  pr:['presión trasera baja: más agarre detrás','presión trasera alta: menos agarre detrás'],cl:['delante blando: más balanceo y cabeceo','delante duro: reacciona rápido pero copia peor los baches'],clr:['detrás blando: la trasera se mueve más','detrás duro: menos tracción en baches'],
  arbF:['barra delantera fina: más agarre delante','barra delantera gruesa: más subviraje'],arbR:['barra trasera fina: más estabilidad','barra trasera gruesa: más sobreviraje'],bias:['reparto trasero: rota más al frenar','reparto delantero: más estable, más subviraje en frenada']};
const R=(lo,t,hi,u,d=2)=>({lo:Math.min(lo,hi),t,hi:Math.max(lo,hi),u,d});
function phasesAt(C,am){const D=C.dyn,st=(ay,ax,eb)=>axles(C,calc(C,0,ay,ax),ay,ax,{eb});
  return D.mode==='drift'?{e:st(0.5*am,-0.25,HB(C).f).B,a:st(0.8*am,0.2).B,x:st(0.5*am,0.35).B}:{e:st(0.6*am,-0.45).B,a:st(0.95*am,0).B,x:st(0.65*am,0.3).B}}
function optimize(o){const use=o.use,pf=OPT_ENG[o.eng][1],L=k=>!!(o.lk&&o.lk[k]),adj=['coil','br','ds'].includes(o.susp),warn=[],add=(l,t)=>warn.push([l,t]),ups=[];
  /* 1. hardware: bloqueado = se respeta; desbloqueado = el asistente puede proponer cambio */
  const hw={lsd:o.lsd,compF:o.compF,compR:o.compR,kf:+o.kf,kr:+o.kr,steer:o.steer,ebrake:o.ebrake?1:0,f:{...o.f},r:{...o.r}},chg={};
  const set=(k,v)=>{if(!L(k)&&hw[k]!==v){chg[k]=hw[k];hw[k]=v}};
  set('lsd',use==='drift'?(pf<2?'welded':'w2'):use==='grip'?'w15':pf>=3?'w15':'tor');
  const CMP={grip:['semi','semi'],drift:['semi',pf>=3?'uhp':'calle'],tramo:['uhp','uhp'],calle:['uhp','uhp']}[use];set('compF',CMP[0]);set('compR',CMP[1]);
  const K={grip:[9,7],drift:[10,8],tramo:[7,5],calle:[6,4]}[use],Ks=o.susp==='br'&&use!=='drift'?[K[0]-1,K[1]-1]:K;
  if(adj){if(Math.abs(hw.kf-Ks[0])>Ks[0]*0.3)set('kf',Ks[0]);if(Math.abs(hw.kr-Ks[1])>Ks[1]*0.3)set('kr',Ks[1])}
  if(use==='drift'){set('steer',pf>=2?'kit':o.steer==='kit'?'kit':'rack');set('ebrake',1)}
  /* 2. alturas (con bloqueo) y límites mecánicos que dependen de ellas */
  const H={grip:[305,310],drift:[310,315],tramo:[325,330],calle:[320,325]}[use];
  const hFt=o.susp==='oem'?345:o.susp==='low'?315:H[0],hRt=o.susp==='oem'?345:o.susp==='low'?320:H[1];
  const T={hF:adj?R(H[0]-8,hFt,H[0]+10,' mm',0):R(hFt,hFt,hFt,' mm',0),hR:adj?R(H[1]-8,hRt,H[1]+10,' mm',0):R(hRt,hRt,hRt,' mm',0)};
  const hF=L('hF')?+o.v.hF:hFt,hR=L('hR')?+o.v.hR:hRt;
  const camF=[o.arms==='arms'?-4.5:-0.35-(345-hF)*0.04,1],camR=[o.rarms?-3.5:-1.2-(345-hR)*0.035,0],casMax=o.arms==='arms'?8:5.5+(345-hF)*0.01;
  Object.assign(T,{grip:{cf:R(-2.2,-2.8,-3.5,'°'),cs:R(5.5,6.5,7.5,'°'),tf:R(-0.08,-0.03,0,'°'),cr:R(-1.6,-2,-2.4,'°'),tr:R(0.05,0.08,0.12,'°')},
    drift:{cf:R(-2.5,-3,-4,'°'),cs:R(6,7,8,'°'),tf:R(-0.1,-0.05,0,'°'),cr:R(-0.4-0.2*(3-pf),-1.4+0.25*pf,-1.2-0.1*(3-pf),'°'),tr:R(0,0.05,0.1,'°')},
    tramo:{cf:R(-1.3,-1.8,-2.3,'°'),cs:R(5,5.8,6.5,'°'),tf:R(-0.03,0,0.03,'°'),cr:R(-1.2,-1.5,-1.8,'°'),tr:R(0.06,0.1,0.15,'°')},
    calle:{cf:R(-0.6,-1,-1.5,'°'),cs:R(4.4,5,5.8,'°'),tf:R(0.02,0.05,0.08,'°'),cr:R(-0.7,-1,-1.3,'°'),tr:R(0.06,0.1,0.13,'°')}}[use]);
  const po=c=>PRESS_OPT[c]||2,pu={grip:0,drift:0,tramo:0.1,calle:0.15}[use],pF=po(hw.compF)+pu,pR=use==='drift'?Math.max(po(hw.compR),2.6-0.15*pf):po(hw.compR)+pu;
  T.pf=R(pF-0.15,pF,pF+0.15,' bar');T.pr=R(pR-0.15,pR,pR+0.15,' bar');
  const CK={ds:{grip:[18,16],drift:[20,14],tramo:[10,8],calle:[6,5]},br:{grip:[16,14],drift:[14,10],tramo:[8,6],calle:[5,4]},coil:{grip:[15,13],drift:[13,9],tramo:[8,6],calle:[5,4]}}[o.susp];
  if(CK){const c=CK[use],ex=k=>Math.round(Math.max(0,(k-8)*0.6)),a=Math.min(30,c[0]+ex(hw.kf)),b=Math.min(30,c[1]+ex(hw.kr));T.cl=R(a-3,a,Math.min(30,a+3),' clics',0);T.clr=R(b-3,b,Math.min(30,b+3),' clics',0)}
  const AR={grip:[22,12],drift:[24,0],tramo:[20,12],calle:[19,12]}[use];T.arbF=R(AR[0]-3,AR[0],AR[0]+3,' mm',0);T.arbR=R(Math.max(0,AR[1]-3),AR[1],AR[1]+3,' mm',0);
  T.bias=use==='drift'?R(62,64,68,'%',0):R(63,66,70,'%',0);
  /* 3. valor de partida: bloqueado = el del usuario; libre = objetivo dentro del límite mecánico */
  const lim={cf:camF,cr:camR,cs:[2,casMax]},V={},src={};
  for(const k of OPT_TK){if(!T[k])continue;if(L(k)){V[k]=+o.v[k];src[k]='lock'}else{let v=T[k].t;if(lim[k])v=Math.max(lim[k][0],Math.min(lim[k][1],v));V[k]=v;src[k]=Math.abs(v-T[k].t)>0.01?'mech':'opt'}}
  src.hF=L('hF')?'lock':'opt';src.hR=L('hR')?'lock':'opt';
  /* 4. compensación por reglas ante valores bloqueados */
  const nudge=(k,d,why)=>{if(V[k]==null||L(k))return;const lo=lim[k]?Math.max(lim[k][0],T[k].lo-Math.abs(d)):T[k].lo-Math.abs(d),hi=lim[k]?Math.min(lim[k][1],T[k].hi+Math.abs(d)):T[k].hi+Math.abs(d),nv=Math.max(lo,Math.min(hi,V[k]+d));if(nv!==V[k]){V[k]=nv;src[k]='comp';(src[k+'_w']=src[k+'_w']||[]).push(why)}};
  if(L('hF')&&adj){const d=hF-hFt;if(d<-10){nudge('cl',2,'morro más bajo: más control de compresión');nudge('pf',0.1,'morro bajo: flanco más firme')}else if(d>10){nudge('cf',-0.3,'morro más alto: más caída');nudge('arbF',2,'morro alto: controlar balanceo')}}
  if(L('hR')&&adj){const d=hR-hRt;if(d<-10){nudge('clr',2,'trasera más baja: más control de compresión')}else if(d>10){nudge('cr',-0.2,'trasera alta: más caída');nudge('arbR',-2,'rake alto: menos rotación')}}
  if(L('cr')&&use==='drift'&&V.cr>T.cr.hi)nudge('pr',0.15,'caída trasera bloqueada casi a 0: menos agarre detrás con más presión');
  if(L('cr')&&use==='drift'&&V.cr<T.cr.lo)nudge('pr',-0.15,'mucha caída trasera bloqueada: recuperar huella trasera');
  if(L('cf')&&V.cf>T.cf.hi)nudge('pf',-0.1,'poca caída delantera bloqueada: más huella con algo menos de presión');
  if(L('pf')&&V.pf>T.pf.hi)nudge('cf',-0.2,'presión delantera alta bloqueada: compensar con caída');
  if((L('cl')||L('clr'))&&V.cl!=null&&V.clr!=null){const sh=V.cl-V.clr-(T.cl.t-T.clr.t);if(L('cl')&&!L('clr')&&Math.abs(sh)>3)nudge('clr',Math.sign(sh)*Math.min(4,Math.abs(sh)-2),'mantener reparto de clics del./tras.');if(L('clr')&&!L('cl')&&Math.abs(sh)>3)nudge('cl',-Math.sign(sh)*Math.min(4,Math.abs(sh)-2),'mantener reparto de clics del./tras.')}
  /* 5. reglaje candidato (hardware + valores) */
  const build=()=>{const C=normC(cl(S)),lk=OPT_STEER[hw.steer][1],ack=use==='drift'&&hw.steer!=='oem'?'par':'pos';
    Object.assign(C.f,hw.f,{camber:V.cf,caster:V.cs,toe:V.tf,height:hF,press:+V.pf.toFixed(2)});Object.assign(C.r,hw.r,{camber:V.cr,toe:V.tr,height:hR,press:+V.pr.toFixed(2)});
    C.lockI=lk;C.lockO=Math.round(lk*ACK[ack].r*10)/10;Object.assign(C.dyn,{kf:hw.kf,kr:hw.kr,lsd:hw.lsd,compF:hw.compF,compR:hw.compR,mode:use==='drift'?'drift':'grip',ack,ebrake:hw.ebrake,bias:V.bias,arbF:V.arbF,arbR:V.arbR});
    if(V.cl!=null){C.dyn.cf=V.cl;C.dyn.cr=V.clr}C.name='Optimizador · '+OPT_USE[use];return C};
  /* 6. ajuste de llanta: separador / ET libres para quedar a ras según aletas */
  const allow=OPT_FEN[o.fen][1],flush={grip:-2,drift:-2,tramo:-6,calle:-8}[use];
  for(const x of['f','r']){let C=build(),w=calc(C,0)[x==='f'?'FL':'RL'],d=Math.min(allow,flush)-1-w.poke;
    if(d<0||(d>4&&use!=='calle')){const sk=x+'.spacer',ek=x+'.et';
      if(!L(sk)){const ns=Math.max(0,Math.min(25,Math.floor(hw[x].spacer+d)));if(ns!==hw[x].spacer){chg[sk]=hw[x].spacer;hw[x].spacer=ns;d-=0}}
      C=build();w=calc(C,0)[x==='f'?'FL':'RL'];const d2=allow-w.poke;if(d2<0&&!L(ek)){const ne=Math.min(50,Math.round(hw[x].et-d2+1));if(ne!==hw[x].et){chg[ek]=hw[x].et;hw[x].et=ne}}}}
  /* 7. búsqueda de balance con el motor de la app sobre los valores libres */
  const tgt=BAL_T[use],am=ayMax(build()),levers=[['arbF',1],['arbR',1],['pf',0.05],['pr',0.05],['cf',0.1],['cr',0.1],['tr',0.02],['cl',1],['clr',1],['tf',0.02]].filter(([k])=>V[k]!=null&&!L(k));
  const bnd=k=>{const lo=T[k].lo-(src[k]==='comp'?0.3*(T[k].hi-T[k].lo+0.1):0),hi=T[k].hi+(src[k]==='comp'?0.3*(T[k].hi-T[k].lo+0.1):0);return lim[k]?[Math.max(lim[k][0],lo),Math.min(lim[k][1],hi)]:[k==='arbR'||k==='arbF'?Math.max(0,lo):lo,k==='cl'||k==='clr'?Math.min(30,hi):hi]};
  const cost=()=>{const P=phasesAt(build(),am);let c=(P.a-tgt.a)**2+0.5*(P.e-tgt.e)**2+0.5*(P.x-tgt.x)**2;for(const [k] of levers){const sp=(T[k].hi-T[k].lo)||1;c+=0.004*((V[k]-T[k].t)/sp)**2}return c};
  let best=cost();
  for(let it=0;it<8;it++){let imp=null;
    for(const [k,st] of levers){const [lo,hi]=bnd(k),v0=V[k];for(const s of[st,-st]){const v=+(v0+s).toFixed(3);if(v<lo-1e-9||v>hi+1e-9)continue;V[k]=v;const c=cost();if(c<best-1e-5&&(!imp||c<imp[2]))imp=[k,v,c];V[k]=v0}}
    if(!imp)break;V[imp[0]]=imp[1];best=imp[2];if(src[imp[0]]!=='comp')src[imp[0]]='bal'}
  /* 8. resultado y avisos */
  const C=build(),a=calc(C,0),P=phases(C),rows=OPT_TUN.filter(t=>T[t[0]]).map(([k,l,u,,,, d])=>({k,l,u,d,lo:T[k].lo,t:T[k].t,hi:T[k].hi,v:k==='hF'?hF:k==='hR'?hR:V[k],src:src[k],why:src[k+'_w']}));
  for(const r of rows){if(r.src!=='lock')continue;const out=r.v<r.lo-1e-6?0:r.v>r.hi+1e-6?1:-1;
    if(out>=0){const e=EFFECT[r.k]&&EFFECT[r.k][out];add('a',`${r.l} bloqueada en ${fmt(r.v,r.d)}${r.u.trim()?r.u:''}, fuera del rango recomendado (${fmt(r.lo,r.d)} a ${fmt(r.hi,r.d)}) para ${OPT_USE[use].toLowerCase()}${e?': '+e:''}. Se respeta y se compensa con lo demás.`)}
    if(lim[r.k]&&(r.v<lim[r.k][0]-0.01||r.v>lim[r.k][1]+0.01))add('r',`${r.l} bloqueada en ${fmt(r.v,r.d)}° pero con ${r.k==='cr'?(o.rarms?'tus brazos traseros':'los traseros de serie'):o.arms==='arms'?'tus brazos':'los excéntricos de serie'} a esa altura el límite mecánico ronda ${fmt(r.k==='cs'?lim[r.k][1]:lim[r.k][0],1)}°. Comprueba que lo puedes alinear.`)}
  for(const k of['cf','cs','cr'])if(src[k]==='mech')add('a',`${k==='cs'?'El avance':'La caída '+(k==='cf'?'delantera':'trasera')} no llega al objetivo (${fmt(T[k].t,1)}°) con ${k==='cr'?'los brazos traseros':'los brazos delanteros'} que llevas a esta altura: se queda en ${fmt(V[k],1)}°.`+(L(k==='cr'?'rarms':'arms')?'':' Unos brazos regulables te darían el rango.'));
  const Ph={e:P.entry.B,a:P.apex.B,x:P.exit.B};if(Math.abs(Ph.a-tgt.a)>0.08)add('a',`Con los valores bloqueados el vértice queda en ${balLbl(Ph.a).toLowerCase()} y no se puede equilibrar del todo con los ajustes libres.`);
  const pk={f:a.FL.poke,r:a.RL.poke};for(const [x,n] of[['f','delantera'],['r','trasera']])if(pk[x]>allow+0.5)add('r',`La rueda ${n} sale ${fmt(pk[x],0)} mm del labio; con ${OPT_FEN[o.fen][0].toLowerCase()} el límite es ~${fmt(allow,0)} mm.`+((L(x+'.spacer')&&L(x+'.et'))?' Separador y ET están bloqueados: no los toco.':''));
  const rl=rubs(C,a,0.9).filter(([l,m])=>!(o.fen!=='stock'&&/labio|aleta/.test(m)&&!/sube/.test(m)));for(const [l,m] of rl.slice(0,4))add(l==='r'?'r':'a',m+(hw.steer==='kit'&&/tope/.test(m)?' (con kit de ángulo las holguras reales dependen del kit)':''));
  if(o.susp!=='oem'&&hF<318&&!o.ebj)add('a','A esta altura sin rótulas extendidas el centro de balanceo baja mucho y aparece bump steer. Unas extended ball joints devuelven la geometría.');
  const LT={open:{d:['r','Diferencial abierto: limitación crítica en drift y a la salida de curva.'],x:['a','Diferencial abierto: la rueda interior patina a la salida de curva.']},tor:{d:['a','Torsen: pierde bloqueo cuando una rueda trasera descarga en los cambios de apoyo y el derrape se corta.'],x:['ok','Torsen: muy bueno para grip y tramo.']},
    visc:{d:['a','Viscoso: pierde efecto al calentarse en tandas largas.'],x:['a','Viscoso: progresivo, pero pierde bloqueo al calentarse.']},welded:{d:['ok','Soldado: bloqueo 100% constante, ideal para drift económico.'],x:['a','Soldado: induce subviraje a la entrada; el asistente compensa con barras y presiones.']},
    w1:{d:['a','Discos 1 vía: al levantar se abre y el coche se endereza o se cruza.'],x:['ok','Discos 1 vía: entrada ágil y tracción con gas.']},w15:{d:['ok','Discos 1,5 vías: válido para drift y pista.'],x:['ok','Discos 1,5 vías: el más equilibrado.']},w2:{d:['ok','Discos 2 vías: entradas largas y transiciones muy estables.'],x:['a','Discos 2 vías: subvira a la entrada en grip y tramo.']}}[hw.lsd];
  add(...(use==='drift'?LT.d:LT.x));
  if(use==='drift'&&pf===0)add('a','1.6 de ~110 cv: trasera con poco agarre (presión alta, neumático estrecho) y aprovechar la inercia'+(+o.fd<4.3&&!L('fd')?'; un grupo 4,3 o 4,778 ayuda a sostener el derrape en 2ª.':'.'));
  if(use==='drift'&&pf>=3)add('ok','Turbo o compresor: puedes bajar presión trasera y llevar más neumático detrás.');
  if((hw.compF==='slick'||hw.compR==='slick')&&(use==='calle'||use==='tramo'))add('r','Slicks en carretera abierta: no homologados y peligrosos en frío o mojado.');
  const ST={ds:{grip:'BC DS (digresiva): mucha fuerza a baja velocidad de pistón y abre en pianos. Ideal para circuito.',drift:'BC DS: respuesta inmediata en cambios de apoyo; más clics delante para transiciones rápidas.',tramo:'BC DS en tramo bacheado: seca en baches lentos, por eso los clics van bajos.',calle:'BC DS para diario: firme, clics casi al mínimo.'},br:{grip:'BC BR (lineal): controla menos el balanceo que la DS; se compensa con más clics y barra.',drift:'BC BR: transfiere pesos de forma predecible.',tramo:'BC BR: copia bien baches. Ideal para tramo.',calle:'BC BR: cómoda y progresiva.'}}[o.susp];
  if(ST)add('ok',ST[use]);if(!adj)add('a',`${OPT_SUSP[o.susp]}: sin altura ni clics regulables, solo se ajustan alineado, presiones, barras y frenada.`);
  /* mejoras de hardware no bloqueado que no se pueden aplicar en la app */
  if(!L('arms')&&o.arms!=='arms'&&src.cf==='mech')ups.push('Brazos delanteros regulables (camber arms) para llegar a la caída objetivo.');
  if(!L('rarms')&&!o.rarms&&src.cr==='mech')ups.push('Brazos traseros regulables.');
  if(!L('ebj')&&!o.ebj&&hF<318&&o.susp!=='oem')ups.push('Rótulas extendidas (extended ball joints).');
  if(!L('fen')&&o.fen==='stock'&&(pk.f>allow+0.5||pk.r>allow+0.5))ups.push('Doblar el labio de las aletas (fender rolling).');
  if(!L('fd')&&use==='drift'&&pf<=1&&+o.fd<4.3)ups.push('Grupo final 4,3 o 4,778.');
  if(!L('susp')&&use==='grip'&&!['ds','coil'].includes(o.susp))ups.push('Roscada con válvula digresiva tipo BC DS.');
  return{rows,hw,chg,C,a,P,warn,ups,src}}
