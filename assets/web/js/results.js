/* Alineado NB1 · Informe de Resultados (qué falla, por qué y qué tocar) */
/* ===== MÓDULO RESULTADOS (cálculo puro): qué falla, dónde, por qué y qué tocar ===== */
function lapReport(C,T,lg,p){p=p||{};const D=C.dyn,sc=T.sc,F=[],fx=(t,ch,sim)=>({t,ch:ch||null,sim:sim||null}),cl2=(v,a,b)=>Math.max(a,Math.min(b,v)),r2=v=>Math.round(v*100)/100,po=k=>PRESS_OPT[D[k]];
  const AL=i=>lg.arc[i]||{},nm=a=>a.name,arcsW=f=>T.arcs.filter(a=>f(AL(a.i))),where=L=>L.length?' En: '+L.map(nm).join(', ')+'.':'';
  const vfix=(a,v)=>{v=Math.max(20,Math.round(v));return fx(`Velocidad de entrada en ${nm(a)}: ${Math.round(AL(a.i).vIn||p.kmh)} → ${v} km/h`,null,a.src?{arcV:[a.src,v]}:{kmh:v})};
  const hasD=T.arcs.some(a=>a.drift),hasG=T.arcs.some(a=>!a.drift)||!T.arcs.length&&sc==='grip';
  if(hasG){const arcsW=f=>T.arcs.filter(a=>!a.drift&&f(AL(a.i)));
    const fast=arcsW(x=>x.early>0.2&&x.off>0.8);
    for(const a of fast){const x=AL(a.i);F.push({id:'fast',t:`Entra demasiado rápido en ${nm(a)}`,why:`Llega a ${fmt(x.vIn,0)} km/h y el delantero se satura al tirar la curva: frenada tardía, se abre ${fmt(x.off,1)} m.`,fixes:[vfix(a,x.vIn*0.9),fx(`Frenar antes: bajar la velocidad general ${p.kmh} → ${Math.round(p.kmh*0.92)} km/h`,null,{kmh:Math.round(p.kmh*0.92)})]})}
    const us=arcsW(x=>x.off>1.5&&!(x.early>0.2&&x.off>0.8));
    if(us.length||(!hasD&&!fast.length&&lg.offMax>1.5))F.push({id:'us',t:'Subviraje en apoyo',why:`El tren delantero llega al ${fmt(lg.uFmax*100,0)}% de su agarre y el coche se abre ${fmt(lg.offMax,1)} m hacia el exterior.`+where(us),fixes:[
      C.f.camber>-3.5&&fx(`Caída delantera ${fmt(C.f.camber,2)}° → ${fmt(cl2(C.f.camber-0.5,-4.5,3),2)}°`,[['f.camber',r2(C.f.camber-0.5)]]),
      D.arbF>0&&fx(`Estabilizadora delantera ${D.arbF} → ${Math.max(0,D.arbF-3)} mm`,[['dyn.arbF',Math.max(0,D.arbF-3)]]),
      D.arbR<20&&fx(`Estabilizadora trasera ${D.arbR} → ${D.arbR+2} mm`,[['dyn.arbR',D.arbR+2]]),
      Math.abs(C.f.press-po('compF'))>0.07&&fx(`Presión delantera ${fmt(C.f.press,2)} → ${fmt(po('compF'),2)} bar`,[['f.press',po('compF')]]),
      C.f.toe>-0.05&&fx(`Convergencia delantera ${fmt(C.f.toe,2)}° → −0,05° por rueda`,[['f.toe',-0.05]]),
      D.cf>4&&fx(`Clics delanteros ${D.cf} → ${D.cf-3}: el delantero copia mejor el apoyo`,[['dyn.cf',D.cf-3]]),
      ...us.map(a=>vfix(a,(AL(a.i).vIn||p.kmh)*0.92))].filter(Boolean)});
    if(lg.osMax>6){const os=arcsW(x=>x.os>6);F.push({id:'os',t:'Sobreviraje: la trasera se escapa',why:`El tren trasero llega al ${fmt(lg.uRmax*100,0)}% de su agarre y el coche cruza ${fmt(lg.osMax,0)}°.`+where(os),fixes:[
      D.arbR>0&&fx(`Estabilizadora trasera ${D.arbR} → ${Math.max(0,D.arbR-3)} mm`,[['dyn.arbR',Math.max(0,D.arbR-3)]]),
      C.r.toe<0.12&&fx(`Convergencia trasera ${fmt(C.r.toe,2)}° → ${fmt(Math.min(0.15,C.r.toe+0.05),2)}° por rueda`,[['r.toe',r2(Math.min(0.15,C.r.toe+0.05))]]),
      C.r.camber>-2&&fx(`Caída trasera ${fmt(C.r.camber,2)}° → ${fmt(C.r.camber-0.3,2)}°`,[['r.camber',r2(C.r.camber-0.3)]]),
      Math.abs(C.r.press-po('compR'))>0.07&&fx(`Presión trasera ${fmt(C.r.press,2)} → ${fmt(po('compR'),2)} bar`,[['r.press',po('compR')]]),
      D.cr>4&&fx(`Clics traseros ${D.cr} → ${D.cr-3}: más tracción en salida`,[['dyn.cr',D.cr-3]]),
      ['welded','w2'].includes(D.lsd)&&fx(`Diferencial ${LSD[D.lsd].n} → Discos 1,5 vías`,[['dyn.lsd','w15']]),
      ...os.map(a=>vfix(a,(AL(a.i).vIn||p.kmh)*0.92))].filter(Boolean)})}
    for(const fl of T.flow)F.push({id:'flow',t:`Falta de fluidez entre ${nm(fl.prev)} y ${nm(fl.a)}`,why:`Sale de la primera a ${fmt(fl.vx,0)} km/h y tiene que frenar hasta ${fmt(fl.vm,0)} km/h en el enlace: pierde tiempo y desestabiliza el cambio de apoyo.`,fixes:[vfix(fl.prev,fl.vm),fl.a.v>0?null:fx(`O sube la velocidad de entrada de ${nm(fl.a)} si el agarre lo permite`,null,null)].filter(x=>x&&(x.ch||x.sim))});
  }
  if(hasD){const arcsW=f=>T.arcs.filter(a=>a.drift&&f(AL(a.i)));
    if(lg.lsd)F.push({id:'lsd',t:'Pierde tracción: el derrape se cae',why:`Con ${LSD[D.lsd].n.toLowerCase()} la rueda trasera interior patina en cuanto descarga y el ángulo no pasa de ~${LSD[D.lsd].cap}°.`,fixes:[fx('Diferencial → Soldado (o discos de 2 vías)',[['dyn.lsd','welded']])]});
    const ini=arcsW(x=>x.init),tra=arcsW(x=>x.trans);
    if(ini.length||tra.length){const tr=!ini.length;F.push({id:'init',t:tr?'Pierde el ángulo en el cambio de apoyo':'Falta de rotación: no rompe la trasera',why:(tr?'En la transición la trasera recupera agarre antes de cargar la otra curva: el coche se endereza.'+(D.ebrake?'':' Con el freno de mano de serie no se puede tirar en la transición.'):D.ebrake?'Ni el péndulo, el clutch kick ni el freno de mano bastan para que la trasera pierda agarre.':'El péndulo, el clutch kick y el freno de mano de serie (lento y flojo) no bastan para que la trasera pierda agarre.')+where(tr?tra:ini),fixes:[
      !D.ebrake&&fx('Freno de mano de serie → hidráulico: más fuerza y rapidez para iniciar y usable en transiciones',[['dyn.ebrake',1]]),
      LSD[D.lsd].cap<40&&fx('Diferencial → Soldado',[['dyn.lsd','welded']]),
      C.r.press<2.8&&fx(`Presión trasera ${fmt(C.r.press,2)} → ${fmt(Math.min(3,C.r.press+0.3),2)} bar`,[['r.press',r2(Math.min(3,C.r.press+0.3))]]),
      D.compR!=='calle'&&fx(`Compuesto trasero ${COMP[D.compR].n} → Calle`,[['dyn.compR','calle']]),
      tr&&D.cf<27&&fx(`Clics delanteros ${D.cf} → ${Math.min(30,D.cf+3)}: transferencia de peso más rápida`,[['dyn.cf',Math.min(30,D.cf+3)]]),
      ...(tr?tra:ini).map(a=>vfix(a,(AL(a.i).vIn||p.kmh)*1.1))].filter(Boolean)})}
    if(lg.spin){F.push({id:'spin',t:'Trompo: falta giro para el ángulo buscado',why:`Buscas ${lg.bt}° y con ${fmt(C.lockI,1)}° / ${fmt(C.lockO,1)}° de giro solo puedes contravolantear hasta ~${fmt(lg.bmax,0)}°.`+where(arcsW(x=>x.spin)),fixes:[
      fx(`Ángulo buscado ${lg.bt}° → ${Math.max(10,Math.floor(lg.bmax-2))}°`,null,{bt:Math.max(10,Math.floor(lg.bmax-2))}),
      C.lockI<43&&fx('Giro máximo → 43° (espaciadores de cremallera) con Ackermann paralelo',[['lockI',43],['lockO',43],['dyn.ack','par']]),
      C.lockI>=43&&ackType(C)==='pos'&&fx('Ackermann → paralelo',[['lockO',C.lockI],['dyn.ack','par']]),
      C.f.caster<8&&fx(`Avance ${fmt(C.f.caster,2)}° → ${fmt(Math.min(9,C.f.caster+1),2)}°`,[['f.caster',r2(Math.min(9,C.f.caster+1))]])].filter(Boolean)})}
    const wa=arcsW(x=>x.wash>0.4||x.off>1.5);
    if(wa.length)F.push({id:'wash',t:'El morro se abre: no sostiene la trayectoria',why:`El delantero llega al ${fmt(lg.uFmax*100,0)}% de su agarre con el coche cruzado y se abre ${fmt(lg.offMax,1)} m.`+where(wa),fixes:[
      C.f.camber>-4&&fx(`Caída delantera ${fmt(C.f.camber,2)}° → ${fmt(C.f.camber-0.5,2)}°`,[['f.camber',r2(C.f.camber-0.5)]]),
      C.f.press>po('compF')-0.15&&fx(`Presión delantera ${fmt(C.f.press,2)} → ${fmt(C.f.press-0.1,2)} bar`,[['f.press',r2(C.f.press-0.1)]]),
      D.compF==='calle'&&fx('Compuesto delantero → Semislick',[['dyn.compF','semi']]),
      D.arbF>0&&fx(`Estabilizadora delantera ${D.arbF} → ${Math.max(0,D.arbF-2)} mm`,[['dyn.arbF',Math.max(0,D.arbF-2)]]),
      ...wa.map(a=>vfix(a,(AL(a.i).vIn||p.kmh)*0.9))].filter(Boolean)});
    const bk=arcsW(x=>x.brk>0.4);for(const a of bk)F.push({id:'brk',t:`Frena en pleno derrape en ${nm(a)}`,why:'La curva se cierra o la siguiente es más lenta y el piloto tiene que frenar cruzado: pierde ángulo y fluidez.',fixes:[!D.ebrake&&fx('Freno de mano de serie → hidráulico: coloca el coche con un tirón en lugar de frenar con el pie',[['dyn.ebrake',1]]),vfix(a,(AL(a.i).vMin||p.kmh))].filter(Boolean)});
  }
  if(lg.lockT>0.3&&!lg.spin)F.push({id:'lock',t:'Volante a tope',why:'En algún punto el coche necesita más giro del que da la dirección.',fixes:[C.lockI<43&&fx('Giro máximo → 43° (espaciadores de cremallera)',[['lockI',43],['lockO',Math.round(43*(C.lockO/C.lockI)*10)/10]]),fx(`Velocidad general ${p.kmh} → ${Math.round(p.kmh*0.9)} km/h`,null,{kmh:Math.round(p.kmh*0.9)})].filter(Boolean)});
  const rk=Object.keys(lg.rub);if(rk.length){const fr=rk.some(k=>k[0]==='F'),rr=rk.some(k=>k[0]==='R'),ch=[];if(fr)ch.push(['f.height',C.f.height+10]);if(rr)ch.push(['r.height',C.r.height+10]);
    F.push({id:'rub',t:'Roce durante la vuelta',why:'Con el balanceo y el cabeceo la rueda toca: '+rk.map(k=>POS[k]).join(', ')+'.'+where(arcsW(x=>x.rub)),fixes:[fx(`Subir ${fr&&rr?'las dos alturas':fr?'la altura delantera':'la altura trasera'} 10 mm`,ch),
      ...['f','r'].filter(x=>(x==='f'?fr:rr)&&C[x].spacer>0).map(x=>fx(`Separador ${x==='f'?'delantero':'trasero'} ${C[x].spacer} → ${Math.max(0,C[x].spacer-5)} mm`,[[x+'.spacer',Math.max(0,C[x].spacer-5)]]))]})}
  /* velocidad automática: el piloto ya elige la velocidad, solo se proponen cambios de setup */
  if(!p.manual){for(const f of F)f.fixes=f.fixes.filter(x=>x&&!(x.sim&&(x.sim.kmh||x.sim.arcV)));for(let i=F.length-1;i>=0;i--)if(!F[i].fixes.length&&['flow','brk','fast'].includes(F[i].id))F.splice(i,1)}
  for(const f of F)f.fixes=f.fixes.filter(Boolean);
  const us=F.find(f=>f.id==='us'),os=F.find(f=>f.id==='os');if(us&&os)F.splice(F.indexOf(lg.offMax/1.5>=lg.osMax/6?os:us),1);
  const sectors=T.arcs.map(a=>{const x=AL(a.i),bad=F.some(f=>f.why.includes(a.name)||f.t.includes(a.name));return{name:a.name,vIn:x.vIn||0,vMin:x.vMin<1e8?x.vMin:0,g:x.g||0,b:x.b||0,ok:!bad,drift:!!a.drift,vT:(a.vE||0)*3.6,eb:!!(lg.arc[a.i]&&lg.arc[a.i].hb)}});
  return{ok:!F.length,F,sectors,manual:!!p.manual,hb:HB(C).n,stats:{t:lg.t,vavg:T.len/Math.max(0.1,lg.t)*3.6,vmax:lg.vmax,gmax:lg.gmax,len:T.len}}}
/* la pista en edición no se guarda sola: solo se guardan las que el usuario guarda con nombre (TRKS) */
