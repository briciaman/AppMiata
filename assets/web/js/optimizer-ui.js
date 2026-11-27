/* Alineado NB1 · Optimizador: formulario, candados y aplicar al coche */
/* ===== OPTIMIZADOR: interfaz (estado del formulario + candados) ===== */
let OPT=null;try{OPT=JSON.parse(localStorage.getItem('nb1-opt')||'null')}catch(e){}
const optStore=()=>{try{localStorage.setItem('nb1-opt',JSON.stringify(OPT))}catch(e){}};
const optVals=()=>{const D=S.dyn;return{hF:S.f.height,hR:S.r.height,cf:S.f.camber,cs:S.f.caster,tf:S.f.toe,cr:S.r.camber,tr:S.r.toe,pf:S.f.press,pr:S.r.press,cl:D.cf,clr:D.cr,arbF:D.arbF,arbR:D.arbR,bias:D.bias}};
const optLk0=()=>Object.fromEntries(OPT_HW.map(k=>[k,true]));
function optDefaults(){const D=S.dyn,w=x=>({rim:S[x].rim,rimW:S[x].rimW,et:S[x].et,spacer:S[x].spacer,tw:S[x].tw,asp:S[x].asp});
  return{use:D.mode==='drift'?'drift':'grip',eng:'bp',lsd:D.lsd,fd:'4.100',susp:'ds',kf:D.kf,kr:D.kr,ebj:0,f:w('f'),r:w('r'),compF:D.compF,compR:D.compR,
    arms:'ecc',rarms:0,steer:S.lockI>=50?'kit':S.lockI>=42?'rack':'oem',fen:'stock',ebrake:D.ebrake,v:optVals(),lk:optLk0()}}
const lkI=(k,o)=>`<input type="checkbox" class="lkc" data-lk="${k}" aria-label="Bloquear"${o.lk[k]?' checked':''} title="Bloquear este valor">`;
const lkW=(k,o,label,ctrl)=>`<div class="lkf${o.lk[k]?' on':''}" data-lkw="${k}"><span class="lkh">${label}${lkI(k,o)}</span>${ctrl}</div>`;
function optHTML(o){
  const sel=(k,obj,v)=>`<select data-o="${k}">${Object.entries(obj).map(([key,val])=>`<option value="${key}"${String(v)===key?' selected':''}>${Array.isArray(val)?val[0]:val.n||val}</option>`).join('')}</select>`;
  const num=(k,v,mn,mx,st)=>`<input type="number" data-o="${k}" value="${v}" min="${mn}" max="${mx}" step="${st}">`;
  const wh=x=>`<fieldset><legend>Rueda ${x==='f'?'delantera':'trasera'}</legend><div class="og">
    ${lkW(x+'.rim',o,'Llanta Ø (in)',num(x+'.rim',o[x].rim,13,18,1))}${lkW(x+'.rimW',o,'Ancho llanta (in)',num(x+'.rimW',o[x].rimW,5,10,0.5))}${lkW(x+'.et',o,'ET (mm)',num(x+'.et',o[x].et,-25,50,1))}${lkW(x+'.spacer',o,'Separador (mm)',num(x+'.spacer',o[x].spacer,0,50,1))}
    ${lkW(x+'.tw',o,'Ancho neumático',num(x+'.tw',o[x].tw,165,265,5))}${lkW(x+'.asp',o,'Perfil (%)',num(x+'.asp',o[x].asp,30,70,5))}${lkW(x==='f'?'compF':'compR',o,'Compuesto',sel(x==='f'?'compF':'compR',COMP,x==='f'?o.compF:o.compR))}</div></fieldset>`;
  const chk=(k,l)=>`<div class="lkf ck${o.lk[k]?' on':''}" data-lkw="${k}"><span class="lkh"><label><input type="checkbox" data-o="${k}"${o[k]?' checked':''}> ${l}</label>${lkI(k,o)}</span></div>`;
  return`<h2>Asistente de Setup (MX-5 NB1)</h2><p class="note">Marca el candado <b>🔒</b> de lo que quieras fijar: el cálculo lo respeta tal cual y adapta el resto. Por defecto el hardware va bloqueado (es tu coche) y los reglajes libres.</p>
  <div class="save"><button data-lka="none">Desbloquear todo</button><button data-lka="all">Bloquear todo</button><button data-lka="h">Bloquear alturas</button><button data-lka="hw">Bloquear solo hardware</button><button data-lka="tun">Bloquear reglajes actuales</button></div>
  <div class="og"><div class="lkf"><span class="lkh">Uso principal</span>${sel('use',OPT_USE,o.use)}</div>
   ${lkW('eng',o,'Motor',sel('eng',OPT_ENG,o.eng))}${lkW('lsd',o,'Diferencial',sel('lsd',LSD,o.lsd))}
   ${lkW('fd',o,'Grupo final',`<select data-o="fd">${OPT_FD.map(([v,n])=>`<option value="${v}"${o.fd===v?' selected':''}>${n}</option>`).join('')}</select>`)}
   ${lkW('susp',o,'Suspensión',sel('susp',OPT_SUSP,o.susp))}${lkW('kf',o,'Muelle del. (kg/mm)',num('kf',o.kf,2,20,0.5))}${lkW('kr',o,'Muelle tras. (kg/mm)',num('kr',o.kr,2,20,0.5))}
   ${lkW('arms',o,'Brazos delanteros',`<select data-o="arms"><option value="ecc"${o.arms==='ecc'?' selected':''}>Tornillos excéntricos OEM</option><option value="arms"${o.arms==='arms'?' selected':''}>Brazos regulables (camber arms)</option></select>`)}
   ${lkW('steer',o,'Dirección',sel('steer',OPT_STEER,o.steer))}${lkW('fen',o,'Aletas',sel('fen',OPT_FEN,o.fen))}</div>
  <div class="og">${chk('ebj','Rótulas extendidas')}${chk('rarms','Brazos traseros regulables')}${chk('ebrake','Freno de mano hidráulico')}</div>
  ${wh('f')}${wh('r')}
  <fieldset><legend>Reglajes (pre-rellenados con la app)</legend><div class="og">${OPT_TUN.map(([k,l,u,mn,mx,st])=>lkW(k,o,l+` (${u.trim()})`,num('v.'+k,o.v[k],mn,mx,st))).join('')}</div></fieldset>
  <div class="save"><button class="pri" id="ocalc">Calcular Setup Óptimo</button><button id="oreset">Rellenar con la app</button></div><div id="ores"></div>`}
const SRC={lock:['🔒 Bloqueado','lk'],opt:['Optimizado','op'],bal:['Optimizado (balance)','op'],comp:['Compensado','cp'],mech:['Límite mecánico','mc']};
function optResult(o){const r=optimize(o),C=r.C,now=S,cv=optVals(),nm=k=>({hF:'Altura del.',hR:'Altura tras.'}[k]);
  const tb=`<div class="scroll"><table class="sheet ot"><thead><tr><th>Parámetro</th><th>Mín</th><th>Resultado</th><th>Máx</th><th>Origen</th><th>Ahora en la app</th></tr></thead><tbody>
   ${r.rows.map(x=>{const out=x.src==='lock'&&(x.v<x.lo-1e-6||x.v>x.hi+1e-6),s=SRC[x.src]||SRC.opt;return`<tr class="${x.src==='lock'?'rlk':''}"><td>${x.l}${x.why?`<br><small class="note">${esc(x.why.join(' · '))}</small>`:''}</td><td>${fmt(x.lo,x.d)}</td><td><b>${fmt(x.v,x.d)}${x.u}</b>${out?' <span class="badge a">fuera de rango</span>':''}${x.src!=='lock'&&Math.abs(x.v-x.t)>1e-3?`<br><small class="note">base ${fmt(x.t,x.d)}</small>`:''}</td><td>${fmt(x.hi,x.d)}</td><td><span class="src ${s[1]}">${s[0]}</span></td><td class="d">${cv[x.k]==null?'—':fmt(cv[x.k],x.d)+x.u}</td></tr>`}).join('')}</tbody></table></div>`;
  const hwl=[['lsd','Diferencial',v=>LSD[v].n],['compF','Compuesto delantero',v=>COMP[v].n],['compR','Compuesto trasero',v=>COMP[v].n],['kf','Muelle delantero',v=>fmt(v,1)+' kg/mm'],['kr','Muelle trasero',v=>fmt(v,1)+' kg/mm'],['steer','Dirección',v=>OPT_STEER[v][0]],['ebrake','Freno de mano',v=>v?'Hidráulico':'De serie'],
    ...['f','r'].flatMap(x=>[[x+'.spacer',`Separador ${x==='f'?'del.':'tras.'}`,v=>v+' mm'],[x+'.et',`ET ${x==='f'?'del.':'tras.'}`,v=>'ET'+v]])];
  const gv=k=>k.includes('.')?r.hw[k[0]][k.slice(2)]:r.hw[k];
  const hwt=`<div class="scroll"><table class="sheet ot"><thead><tr><th>Hardware</th><th>Resultado</th><th>Origen</th></tr></thead><tbody>${hwl.map(([k,l,f])=>{const lk=o.lk[k],ch=k in r.chg;return`<tr class="${lk?'rlk':''}"><td>${l}</td><td><b>${esc(f(gv(k)))}</b>${ch?`<br><small class="note">antes ${esc(f(r.chg[k]))}</small>`:''}</td><td><span class="src ${lk?'lk':ch?'cp':'op'}">${lk?'🔒 Bloqueado':ch?'Cambio propuesto':'Sin cambios'}</span></td></tr>`}).join('')}</tbody></table></div>`;
  const ph=[['entry','Entrada'],['apex','Vértice'],['exit','Salida']],lockedN=Object.values(o.lk).filter(Boolean).length;
  const txt=`Setup óptimo NB1 · ${OPT_USE[o.use]} · ${OPT_ENG[o.eng][0]}\n`+r.rows.map(x=>`${x.l}: ${fmt(x.v,x.d)}${x.u}${x.src==='lock'?' [bloqueado]':''}`).join('\n')+`\nDiferencial: ${LSD[r.hw.lsd].n} · Compuestos: ${COMP[r.hw.compF].n} / ${COMP[r.hw.compR].n}\nGiro ${C.lockI}° / ${C.lockO}°\n\nAvisos:\n`+r.warn.map(w=>'- '+w[1]).join('\n')+(r.ups.length?'\n\nMejoras propuestas:\n'+r.ups.map(u=>'- '+u).join('\n'):'');
  $('ores').innerHTML=`<h3 style="margin-top:14px">Resultado · ${OPT_USE[o.use]} <span class="note">${lockedN} valores bloqueados</span></h3>
   <div class="pleg" style="margin-bottom:6px"><span class="src lk">🔒 Bloqueado</span> se mantiene tal cual · <span class="src op">Optimizado</span> calculado por el asistente · <span class="src cp">Compensado</span> ajustado para compensar un valor bloqueado · <span class="src mc">Límite mecánico</span> no se llega al objetivo con tu hardware</div>
   ${tb}<h3 style="margin-top:12px">Hardware</h3>${hwt}
   <h3 style="margin-top:12px">Balance con este setup (motor de la app)</h3><div class="meters">${ph.map(([k,l])=>meter(l,r.P[k].B)).join('')}</div><p class="note">Agarre lateral máximo estimado ${fmt(r.P.amax,2)} G · scrub radius ${fmt(r.a.scrub,0)} mm · vía ${fmt(2*r.a.FL.cy,0)} / ${fmt(2*r.a.RL.cy,0)} mm.</p>
   <h3>Avisos y compromisos</h3><ul class="tips">${r.warn.map(([l,s])=>`<li class="al ${l==='ok'?'ok':l}"><b>${l==='ok'?'OK':l==='r'?'OJO':'NOTA'}</b><span>${esc(s)}</span></li>`).join('')}</ul>
   ${r.ups.length?`<h3>Mejoras de hardware propuestas (no se aplican)</h3><ul class="tips">${r.ups.map(u=>`<li class="al a"><b>MEJORA</b><span>${esc(u)}</span></li>`).join('')}</ul>`:''}
   <div class="save"><button class="pri" id="oapply">Aplicar valores al coche</button><button id="osave">Guardar como reglaje</button><button id="ocopy">Copiar informe</button><span class="note" id="omsg"></span></div>
   <p class="note">Al aplicar se cargan juntos los valores bloqueados y los optimizados, y tu setup anterior queda como fantasma para compararlo. Rangos y límites estimados para el NB1.</p>`;
  $('oapply').onclick=()=>{setGhost(Object.assign(cl(S),{name:'Antes del optimizador'}));S=normC(cl(C));delete S.name;cur='';$('optd').close();buildPane();buildSets();render()};
  $('osave').onclick=()=>{const c=cl(C);c.id='s'+Date.now();saved.push(c);buildSets();render();$('omsg').textContent='Guardado como «'+c.name+'».'};
  $('ocopy').onclick=async()=>{try{await navigator.clipboard.writeText(txt);$('omsg').textContent='Copiado.'}catch(e){$('omsg').textContent='No se pudo copiar automáticamente.'}};
  $('ores').scrollIntoView({behavior:'smooth',block:'start'})}
function optFill(){$('optc').innerHTML=optHTML(OPT);$('ocalc').onclick=()=>optResult(OPT);$('oreset').onclick=()=>{OPT=optDefaults();optStore();optFill()}}
function openOpt(){if(!OPT)OPT=optDefaults();if(!OPT.v)OPT.v=optVals();if(!OPT.lk)OPT.lk=optLk0();optFill();$('optd').showModal()}
$('optc').addEventListener('change',e=>{const t=e.target;
  if(t.dataset.lk){OPT.lk[t.dataset.lk]=t.checked;const w=t.closest('[data-lkw]');if(w)w.classList.toggle('on',t.checked);optStore();return}
  const k=t.dataset.o;if(!k)return;let v=t.type==='checkbox'?(t.checked?1:0):t.type==='number'?parseFloat(t.value):t.value;if(t.type==='number'&&isNaN(v))return;
  const [a,b]=k.split('.');if(b)OPT[a][b]=v;else OPT[a]=v;optStore()});
$('optc').addEventListener('click',e=>{const b=e.target.closest('[data-lka]');if(!b)return;const m=b.dataset.lka;
  if(m==='none')for(const k in OPT.lk)OPT.lk[k]=false;
  if(m==='all')for(const k of[...OPT_HW,...OPT_TK])OPT.lk[k]=true;
  if(m==='h'){OPT.lk.hF=true;OPT.lk.hR=true}
  if(m==='hw'){for(const k of OPT_TK)OPT.lk[k]=false;for(const k of OPT_HW)OPT.lk[k]=true}
  if(m==='tun'){OPT.v=optVals();for(const k of OPT_TK)OPT.lk[k]=true}
  optStore();const y=$('optd').scrollTop;optFill();$('optd').scrollTop=y});
$('bopt').onclick=openOpt;$('optx').onclick=()=>$('optd').close();
window.__nb1={PISTA:()=>PISTA,simTrack,buildTrack,lapReport,newMem,simAdvance,simReset,optimize,OPT:()=>OPT,calc,axles,phases,simCar,SIM,TRS,S:()=>S};
for(const v of 'fst')ovUI(v);render();buildPane();buildSets();
