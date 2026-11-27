/* Alineado NB1 · Interfaz principal: cotas, geometría 3D de rueda, vistas (alzado, perfil, planta, huella), roces, Ghost Mode, panel de ajustes y reglajes guardados */
const D2R=Math.PI/180,WB=2265,TRK={f:1410,r:1430},LIP={f:828,r:835},HSTK=345,ZREF=625,LOAD={f:2620,r:2420};
const $=id=>document.getElementById(id);
const cl=o=>JSON.parse(JSON.stringify(o));
const fmt=(v,d=1)=>(Math.abs(v)<0.5*10**-d?0:v).toFixed(d).replace('.',',').replace('-','−');
const sg=(v,d=1)=>(v>0.5*10**-d?'+':'')+fmt(v,d);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const W0={rim:15,rimW:6,et:40,spacer:0,tw:195,asp:50,press:2.0};
const PRESETS=[
 {id:'p0',name:'OEM / Calle (serie)',dyn:{kf:2.5,kr:2,cf:0,cr:0,arbF:19,arbR:12,lsd:'tor',compF:'calle',compR:'calle',bias:66,ebrake:0,mode:'grip',ack:'pos'},f:{camber:0.4,caster:4.4,toe:0.08,kpi:11.3,height:345,...W0},r:{camber:-0.7,toe:0.08,height:345,...W0},lockI:37.3,lockO:32.5},
 {id:'p1',name:'Fast Road',dyn:{kf:6,kr:5,cf:12,cr:12,arbF:22,arbR:12,lsd:'w15',compF:'semi',compR:'semi',bias:64,ebrake:0,mode:'grip',ack:'pos'},f:{camber:-1,caster:5,toe:0.075,kpi:11.3,height:330,...W0},r:{camber:-1.5,toe:0.075,height:330,...W0},lockI:37.3,lockO:32.5},
 {id:'p2',name:'Drift Setup',dyn:{kf:10,kr:8,cf:15,cr:15,arbF:22,arbR:12,lsd:'welded',compF:'semi',compR:'calle',bias:66,ebrake:1,mode:'drift',ack:'par'},f:{camber:-3,caster:6,toe:-0.05,kpi:11.3,height:305,...W0},r:{camber:-1.5,toe:0.1,height:310,...W0},lockI:37.3,lockO:32.5}];
const PF=[['camber','Caída',-6,3,0.05,'°'],['caster','Avance',2,9,0.05,'°',1],['toe','Convergencia por rueda (+ cierra)',-1,1,0.01,'°'],['kpi','Inclinación del pivote',8,15,0.1,'°',1],['height','Altura centro rueda a aleta',240,380,1,'mm'],['rim','Diámetro llanta',13,18,1,'in'],['rimW','Ancho llanta',5,10,0.5,'in'],['et','Bombeo ET',-25,50,1,'mm'],['spacer','Separador',0,50,1,'mm'],['tw','Ancho neumático',165,265,5,'mm'],['asp','Perfil neumático',30,70,5,'%'],['press','Presión en frío',0.8,3,0.05,'bar']];
const PARB=[['arbF','Estabilizadora delantera (Ø, 0 = sin barra)',0,30,1,'mm'],['arbR','Estabilizadora trasera (Ø, 0 = sin barra)',0,22,1,'mm'],['bias','Reparto de frenada delante',50,80,1,'%']];
const PD=[['kf','Muelle delantero',2,20,0.5,'kg/mm'],['kr','Muelle trasero',2,20,0.5,'kg/mm'],['cf','Clics amortiguador del. (0 blando, 30 duro)',0,30,1,'clics'],['cr','Clics amortiguador tras. (0 blando, 30 duro)',0,30,1,'clics']];
const DYN0={kf:10,kr:8,cf:15,cr:15,arbF:22,arbR:12,lsd:'welded',compF:'semi',compR:'calle',bias:66,ebrake:1,mode:'drift',ack:'par'};
const normC=C=>{C.dyn=Object.assign({},DYN0,C.dyn||{});return C};
const PG=[['lockI','Giro máx. rueda interior',25,70,0.1,'°'],['lockO','Giro máx. rueda exterior',20,72,0.1,'°']];
let st=0,lat=0,tab='f',saved=[],cmpId='',S=cl(PRESETS[2]),cur='p2',ghost=null,ghostOn=false,rubOn=true;
try{const d=JSON.parse(localStorage.getItem('nb1-align')||'null');if(d){if(d.S)S=d.S;saved=d.saved||[];cmpId=d.cmp||'';cur=d.cur||'';ghost=d.ghost||null;ghostOn=!!d.ghostOn;lat=0;rubOn=d.rubOn!==false}}catch(e){}
normC(S);saved.forEach(normC);if(ghost)normC(ghost);
const store=()=>{try{localStorage.setItem('nb1-align',JSON.stringify({S,saved,cmp:cmpId,cur,ghost,ghostOn,lat,rubOn}))}catch(e){}};

/* geometry: x forward, y left, z up (mm) */
const rx=(p,a)=>{const c=Math.cos(a),s=Math.sin(a);return[p[0],p[1]*c-p[2]*s,p[1]*s+p[2]*c]};
const rz=(p,a)=>{const c=Math.cos(a),s=Math.sin(a);return[p[0]*c-p[1]*s,p[0]*s+p[1]*c,p[2]]};
const rk=(p,k,a)=>{const c=Math.cos(a),s=Math.sin(a),d=k[0]*p[0]+k[1]*p[1]+k[2]*p[2],x=[k[1]*p[2]-k[2]*p[1],k[2]*p[0]-k[0]*p[2],k[0]*p[1]-k[1]*p[0]];return[0,1,2].map(i=>p[i]*c+x[i]*s+k[i]*d*(1-c))};
function wheel(A,isF,steer,side,x0,dc=0){
  const D=A.rim*25.4+2*A.tw*A.asp/100,R=D/2,W=A.tw,rr=A.rim*12.7+12;
  const cy=TRK[isF?'f':'r']/2+(40-A.et)+A.spacer,cz=R-8;
  const phi=-(A.camber+dc)*D2R,psi=-A.toe*D2R,d=(side>0?steer:-steer)*D2R;
  let k=[-Math.tan((isF?A.caster:0)*D2R),-Math.tan((isF?A.kpi:0)*D2R),1];const n=Math.hypot(...k);k=k.map(v=>v/n);
  const rot=p=>{let q=rz(rx(p,phi),psi);return isF&&d?rk(q,k,d):q};
  const tr=p=>{const q=rot(p);return[x0+q[0],side*(cy+q[1]),cz+q[2]]};
  const tyre=[],rim=[],hub=[];
  for(let i=0;i<48;i++){const t=i/48*2*Math.PI,c=Math.cos(t),s=Math.sin(t);
    tyre.push(tr([R*c,-W/2,R*s]),tr([R*c,W/2,R*s]),tr([(R-14)*c,-W/2-6,(R-14)*s]),tr([(R-14)*c,W/2+6,(R-14)*s]));
    rim.push(tr([rr*c,W/2-4,rr*s]));hub.push(tr([rr*.32*c,W/2-2,rr*.32*s]))}
  const ax=rot([0,1,0]),fw=rot([1,0,0]);
  let top=-1e9,inT=1e9;for(const p of tyre){if(p[2]>cz+0.6*R)top=Math.max(top,side*p[1]);if(p[2]>cz)inT=Math.min(inT,side*p[1])}
  return{tyre,rim,hub,R,D,W,cy,cz,x0,side,ax:[ax[0],side*ax[1],ax[2]],fw:[fw[0],side*fw[1],fw[2]],
    innerTop:inT,minY:Math.min(...tyre.filter(p=>p[2]>80).map(p=>side*p[1])),maxFront:Math.max(...tyre.filter(p=>p[0]-x0>0.3*R&&p[2]>cz).map(p=>side*p[1])),maxRear:Math.max(...tyre.filter(p=>p[0]-x0<-0.3*R&&p[2]>cz).map(p=>side*p[1])),camb:-Math.asin(ax[2])/D2R,yaw:Math.atan2(side*fw[1],fw[0])/D2R,poke:top-LIP[isF?'f':'r'],gap:A.height-R,A};
}
/* body roll: springs (wheel rate via motion ratio) + stock anti-roll bars, damper clicks as transient stiffness */
const MR={f:0.72,r:0.75},ARB={f:22000,r:7000},MASS=1100,CAMB_COMP={f:0.45,r:0.5},SCRUB0=12;
function dynm(C,lat){const D=Object.assign({},DYN0,C.dyn||{}),Tf=TRK.f/1000,Tr=TRK.r/1000;
  const h=Math.max(0.3,0.44-((C.f.height+C.r.height)/2-345)/1000*0.8);
  const arbF=ARB.f*(D.arbF/19)**4,arbR=ARB.r*(D.arbR/12)**4,kwF=D.kf*9810*MR.f**2,kwR=D.kr*9810*MR.r**2;
  const Kf=(0.5*kwF*Tf**2+arbF)*(1+0.6*D.cf/30),Kr=(0.5*kwR*Tr**2+arbR)*(1+0.6*D.cr/30),Kp=2*kwF*1.178**2+2*kwR*1.087**2;
  const phi=MASS*9.81*lat*h/(Kf+Kr)/D2R,share=Kf/(Kf+Kr),dF=MASS*9.81*Math.abs(lat)*h;
  return{phi,share,dFf:dF*share/Tf,dFr:dF*(1-share)/Tr,h,Kf,Kr,Kp}}
function calc(C,u,lt=0,ax=0){
  const inner=Math.abs(u)*C.lockI,kk=(C.lockI-C.lockO)/C.lockI**2,outer=inner-kk*inner*inner;
  const [dL,dR]=u>=0?[inner,outer]:[-outer,-inner];
  const Dn=dynm(C,lt),cF=(1-CAMB_COMP.f)*Dn.phi,cR=(1-CAMB_COMP.r)*Dn.phi;
  const FL=wheel(C.f,1,dL,1,0,-cF),FR=wheel(C.f,1,dR,-1,0,cF),RL=wheel(C.r,0,0,1,-WB,-cR),RR=wheel(C.r,0,0,-1,-WB,cR);
  let ack=null,rad=null;
  if(Math.abs(u)>0.03){const I=u>0?FL:FR,O=u>0?FR:FL,yi=Math.abs(I.yaw)*D2R,yo=Math.abs(O.yaw)*D2R,T=2*FL.cy;
    const yoI=Math.atan(1/(1/Math.tan(yi)+T/WB));ack=(yi-yo)/(yi-yoI)*100;
    const rm=WB/Math.tan((yi+yo)/2);rad=Math.hypot(rm+T/2,WB)/1000}
  const sg=Math.sign(lt),tp=Math.tan(Dn.phi*D2R),pitch=MASS*9.81*ax*Dn.h/Dn.Kp/D2R,dLong=MASS*9.81*ax*Dn.h/(WB/1000)/2,tq=Math.tan(pitch*D2R);
  for(const w of[FL,FR,RL,RR]){const isF=w.x0===0,T=TRK[isF?'f':'r'];
    w.load=Math.max(0,LOAD[isF?'f':'r']+w.side*-sg*(isF?Dn.dFf:Dn.dFr)+(isF?-dLong:dLong));
    w.gapD=w.gap+w.side*(T/2)*tp+(isF?1087*tq:-1178*tq);
    const S0=wheel(w.A,isF,0,w.side,w.x0,w.side>0?-(isF?cF:cR):(isF?cF:cR));w.poke=S0.poke;w.innerTop=S0.innerTop}
  const Rf=FL.R,shift=c=>-Rf*Math.sin(c*D2R);
  const scrub=SCRUB0+(40-C.f.et)+C.f.spacer+shift(C.f.camber)-shift(0.4)-(Rf-288)*Math.tan(C.f.kpi*D2R);
  return{FL,FR,RL,RR,ack,rad,dzf:FL.cz+C.f.height-ZREF,dzr:RL.cz+C.r.height-ZREF,phi:Dn.phi,share:Dn.share,dyn:Dn,scrub,pitch};
}
function patch(w,A,load){if(load<=1){const N=26,Wt=A.tw*0.85;return{s:[...Array(N)].map((_,i)=>-Wt/2+(i+.5)*Wt/N),p:Array(N).fill(0),Wt,N,L0:0,frac:0,inner:0,pmax:0,lifted:1}}
  const Wt=A.tw*0.85,h=7*1.8/A.press,tg=Math.tan(w.camb*D2R),N=26,s=[...Array(N)].map((_,i)=>-Wt/2+(i+.5)*Wt/N);
  const tot=c=>s.reduce((a,v)=>a+Math.max(0,c+v*tg/h),0);let lo=0,hi=60;
  for(let i=0;i<40;i++){const m=(lo+hi)/2;tot(m)>N?hi=m:lo=m}
  const p=s.map(v=>Math.max(0,lo+v*tg/h)),L0=load/(A.press*1e5)*1e6/Wt;
  const inn=p.filter((_,i)=>s[i]<0).reduce((a,b)=>a+b,0);
  return{s,p,Wt,N,L0,frac:p.filter(v=>v>0).length/N,inner:inn/N*100,pmax:Math.max(...p)};
}
/* drawing */
function hull(P){P=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],up=[];
  for(const p of P){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}
  for(let i=P.length-1;i>=0;i--){const p=P[i];while(up.length>1&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p)}
  up.pop();lo.pop();return lo.concat(up)}
const path=P=>'M'+P.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')+'Z';
const PJ={f:p=>[p[1],-p[2]],s:p=>[-p[0],-p[2]],t:p=>[-p[0],p[1]]},VD={f:[1,0,0],s:[0,1,0],t:[0,0,1]};
const heat=p=>p<=0?'none':`hsl(${(120*(1-Math.min(1,Math.abs(p-1)/0.7))).toFixed(0)} 72% 45%)`;
function drawWheel(w,v,dim){const pj=PJ[v],vis=w.ax[0]*VD[v][0]+w.ax[1]*VD[v][1]+w.ax[2]*VD[v][2];
  let o=`<path d="${path(hull(w.tyre.map(pj)))}" fill="var(--tyre)" opacity="${dim?.55:1}"/>`;
  if(vis>0.03)o+=`<path d="${path(hull(w.rim.map(pj)))}" fill="var(--rim)" opacity="${dim?.5:1}"/><path d="${path(hull(w.hub.map(pj)))}" fill="var(--tyre)" opacity=".7"/>`;
  return o}
const ghostW=(w,v)=>`<path d="${path(hull(w.tyre.map(PJ[v])))}" fill="var(--cmp)" fill-opacity=".16" stroke="var(--cmp)" stroke-width="12" stroke-dasharray="40 26"/>`;
const GS='fill="none" stroke="var(--cmp)" stroke-width="10" stroke-dasharray="40 26"';
/* side profile traced from a stock NB1 side photo: x scaled by wheelbase (2265 mm), z by tyre diameter */
const PX=P=>P.map(([u,v])=>[Math.round((426-u)*2.803),Math.round((1022-v)*3.06)]);
const SIDE=PX([[118,900],[125,850],[150,828],[200,808],[270,795],[350,775],[450,760],[550,750],[620,742],[700,752],[900,752],[1060,752],[1100,742],[1230,736],[1300,748],[1380,762],[1440,785],[1462,805],[1472,840],[1490,870],[1492,900],[1480,935],[1450,955],[1350,960],[1130,980],[560,980],[300,975],[190,975],[150,960],[125,930]]);
const SD={
 ws:PX([[620,742],[810,630],[852,637],[855,655],[770,748]]),gl:PX([[650,738],[806,642],[836,648],[764,742]]),
 seat1:PX([[962,752],[965,712],[985,705],[1005,712],[1010,752]]),seat2:PX([[1030,752],[1035,700],[1058,695],[1078,705],[1082,752]]),
 hl:PX([[175,830],[200,810],[250,800],[272,812],[265,835],[200,845]]),tl:PX([[1425,785],[1455,780],[1468,800],[1465,835],[1450,838],[1430,815]]),
 mir:PX([[795,720],[860,712],[875,735],[860,752],[800,755]]),stalk:PX([[790,745],[815,735]]),
 door:PX([[655,760],[655,920],[668,936],[690,942],[1030,942],[1052,925],[1065,880],[1068,760]]),
 handle:PX([[965,795],[1022,795]]),rock:PX([[560,962],[1130,962]]),topc:PX([[1100,742],[1170,732],[1235,738]]),
 mf:PX([[232,870],[282,870],[282,883],[232,883]]),mr:PX([[1380,870],[1425,870],[1425,883],[1380,883]]),rep:PX([[588,835]])[0],
 lipF:PX([[300,965],[190,972]]),ex:PX([[1430,955],[1475,952]])};
const FRONT=[[0,662],[300,666],[520,692],[690,708],[790,672],[836,590],[842,470],[826,330],[792,228],[700,172],[0,166]];
/* top view traced from an NB blueprint (front axle at x=0) */
const TOP=[[906, 0], [887, 169], [849, 206], [812, 338], [774, 450], [737, 544], [699, 600], [662, 638], [624, 675], [587, 712], [512, 750], [399, 788], [287, 806], [137, 825], [-51, 844], [-238, 844], [-388, 844], [-538, 825], [-726, 806], [-913, 806], [-1288, 806], [-1663, 806], [-1851, 825], [-2113, 844], [-2301, 844], [-2488, 825], [-2638, 806], [-2751, 769], [-2863, 731], [-2938, 694], [-3013, 619], [-3051, 581], [-3088, 506], [-3126, 338], [-3156, 0]];
const TOPF={"hl": [[699, -675], [624, -806], [474, -806], [456, -712], [531, -581], [662, -562]], "tl": [[-2882, -769], [-2994, -731], [-3032, -600], [-2938, -581], [-2863, -675]], "mir": [[-1026, -825], [-1063, -928], [-1176, -938], [-1194, -844]], "ws": [[-679, -712], [-538, -450], [-473, 0], [-538, 450], [-679, 712], [-1148, 750], [-1054, 0], [-1148, -750]], "seat": [[-1176, -581], [-1176, -112], [-1794, -94], [-1794, -581]], "hoop": [[-1738, -694], [-2151, -694], [-2272, -581], [-2272, 581], [-2151, 694], [-1738, 694], [-1738, 562], [-2113, 562], [-2132, 488], [-2132, -488], [-2113, -562], [-1738, -562]], "boot": [[-2338, -562], [-2338, 562], [-2882, 525], [-2938, 0], [-2882, -525]], "tunnel": [[-1176, -56], [-1176, 56], [-1794, 56], [-1794, -56]], "cock": [[-707, -750], [-1157, -769], [-1738, -750], [-1738, 750], [-1157, 769], [-707, 750]]};
const BONNET={"cx": 15, "rx": 291, "ry": 159};
const sm=P=>{const n=P.length,f=v=>v.toFixed(1);let d=`M${f(P[0][0])} ${f(P[0][1])}`;for(let i=0;i<n;i++){const p0=P[(i-1+n)%n],p1=P[i],p2=P[(i+1)%n],p3=P[(i+2)%n];d+=`C${f(p1[0]+(p2[0]-p0[0])/6)} ${f(p1[1]+(p2[1]-p0[1])/6)} ${f(p2[0]-(p3[0]-p1[0])/6)} ${f(p2[1]-(p3[1]-p1[1])/6)} ${f(p2[0])} ${f(p2[1])}`}return d+'Z'};
const BS='fill="var(--body)" stroke="var(--ink)" stroke-width="7"',DK='#3b3f44';
const mir=P=>P.concat(P.slice().reverse().filter(p=>p[1]!==0).map(p=>[p[0],-p[1]]));
const mirF=P=>P.concat(P.slice().reverse().filter(p=>p[0]!==0).map(p=>[-p[0],p[1]]));
function vFront(a,b){
  let o=`<line x1="-1150" x2="1150" y1="0" y2="0" stroke="var(--ink)" stroke-width="8"/>`;
  o+=drawWheel(a.RL,'f',1)+drawWheel(a.RR,'f',1);
  const dz=a.dzf,F2=p=>[p[0],-(p[1]+dz)],sym=P=>[P,P.map(p=>[-p[0],p[1]])];
  o+=`<g transform="rotate(${(-a.phi).toFixed(3)} 0 -60)">`;
  for(const P of sym([[220,880],[222,1030],[262,1062],[398,1062],[428,1030],[430,880]]))o+=`<path d="${sm(P.map(F2))}" fill="${DK}"/>`;
  o+=`<path d="${path([[-662,770],[662,770],[592,1112],[-592,1112]].map(F2))}" fill="var(--ink)" opacity=".85"/><path d="${path([[-622,792],[622,792],[560,1086],[-560,1086]].map(F2))}" fill="var(--glass)" opacity=".7"/>`;
  for(const P of sym([[720,862],[880,868],[884,936],[728,934]])){const q=P[0][0]>0?1:-1;o+=`<path d="M${F2([q*640,820])}L${F2([q*730,880])}" stroke="var(--ink)" stroke-width="14"/><path d="${sm(P.map(F2))}" ${BS}/>`}
  o+=`<path d="${sm(mirF(FRONT).map(F2))}" ${BS} opacity=".92"/>`;
  o+=`<path d="M${F2([-480,698])} Q${F2([0,664])} ${F2([480,698])}" fill="none" stroke="var(--ink)" stroke-width="4" opacity=".5"/>`;
  for(const sd of[1,-1]){const h=F2([sd*612,652]),ind=F2([sd*612,430]);
    o+=`<ellipse cx="${h[0]}" cy="${h[1]}" rx="138" ry="46" transform="rotate(${sd*7} ${h[0]} ${h[1]})" fill="var(--glass)" stroke="var(--ink)" stroke-width="6"/><ellipse cx="${ind[0]}" cy="${ind[1]}" rx="72" ry="22" fill="var(--rim)" stroke="var(--ink)" stroke-width="4"/>`}
  const m=F2([0,330]);o+=`<ellipse cx="${m[0]}" cy="${m[1]}" rx="300" ry="88" fill="var(--tyre)" opacity=".85"/><path d="M${F2([-560,205])} Q${F2([0,180])} ${F2([560,205])}" fill="none" stroke="var(--ink)" stroke-width="4" opacity=".5"/>`;
  for(const w of[a.FL,a.FR]){const lx=w.side*LIP.f,ly=-(w.cz+w.A.height);o+=`<line x1="${lx}" x2="${lx}" y1="${ly-60}" y2="${ly+40}" stroke="var(--red)" stroke-width="10"/>`}
  o+=`</g>`;
  if(b)o+=`<g transform="rotate(${(-b.phi).toFixed(3)} 0 -60)"><path d="${sm(mirF(FRONT).map(p=>[p[0],-(p[1]+b.dzf)]))}" ${GS}/></g>`;
  o+=drawWheel(a.FL,'f')+drawWheel(a.FR,'f');
  for(const w of[a.FL,a.FR]){
    const c=[w.side*w.cy,-w.cz],ang=w.camb*D2R*w.side;o+=`<line x1="${c[0]+Math.sin(ang)*-420}" y1="${c[1]+Math.cos(ang)*420}" x2="${c[0]+Math.sin(ang)*420}" y2="${c[1]-Math.cos(ang)*420}" stroke="var(--red)" stroke-width="7" stroke-dasharray="26 18"/>`;
    o+=`<text x="${c[0]}" y="125" text-anchor="middle" font-size="95" font-family="Barlow Condensed" fill="var(--ink)">${fmt(w.camb,2)}°</text>`}
  if(b)o+=ghostW(b.FL,'f')+ghostW(b.FR,'f');
  return o}
function vSide(a,b){
  const dz=x=>a.dzr+(a.dzf-a.dzr)*(x+WB)/WB;
  let o=`<defs><mask id="am"><rect x="-1100" y="-1400" width="4500" height="1600" fill="#fff"/><circle cx="0" cy="${-(280+a.dzf)}" r="${HSTK}" fill="#000"/><circle cx="${WB}" cy="${-(280+a.dzr)}" r="${HSTK}" fill="#000"/></mask></defs>`;
  o+=`<line x1="-1000" x2="3300" y1="0" y2="0" stroke="var(--ink)" stroke-width="8"/>`;
  o+=drawWheel(a.FR,'s',1)+drawWheel(a.RR,'s',1);
  const S2=p=>[-p[0],-(p[1]+dz(p[0]))],sp=P=>sm(P.map(S2)),ln=P=>'M'+P.map(p=>S2(p).map(v=>v.toFixed(1)).join(' ')).join('L');
  const lnp=(P,w,c='var(--ink)',op=1)=>`<path d="${ln(P)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`;
  o+=`<path d="${sp(SD.seat1)}" fill="${DK}"/><path d="${sp(SD.seat2)}" fill="${DK}"/>`;
  o+=`<path mask="url(#am)" d="${sp(SIDE)}" ${BS}/>`;
  o+=`<path d="${ln(SD.ws)}Z" fill="var(--ink)"/><path d="${ln(SD.gl)}Z" fill="var(--glass)" opacity=".8"/>`;
  o+=lnp(SD.door,5,'var(--ink)',.6)+lnp(SD.rock,5,'var(--ink)',.45)+lnp(SD.topc,14,DK)+lnp(SD.handle,14)+lnp(SD.stalk,16)+lnp(SD.ex,16,'var(--rim)');
  o+=`<path d="${sp(SD.mir)}" ${BS}/>`;
  o+=`<path d="${sp(SD.hl)}" fill="var(--glass)" stroke="var(--ink)" stroke-width="5"/><path d="${sp(SD.tl)}" fill="var(--red)" stroke="var(--ink)" stroke-width="4"/>`;
  o+=`<path d="${ln(SD.mf)}Z" fill="#e8a33a"/><path d="${ln(SD.mr)}Z" fill="#e8a33a"/>`;
  const rp=S2(SD.rep);o+=`<circle cx="${rp[0]}" cy="${rp[1]}" r="28" fill="#e8a33a" stroke="var(--ink)" stroke-width="4"/>`;
  for(const [x,d] of[[0,a.dzf],[WB,a.dzr]])o+=`<path d="M${x-HSTK} ${-(280+d)} A${HSTK} ${HSTK} 0 0 1 ${x+HSTK} ${-(280+d)}" fill="none" stroke="var(--ink)" stroke-width="7"/>`;
  o+=drawWheel(a.FL,'s')+drawWheel(a.RL,'s');
  const C=a.FL.A.caster*D2R,cz=a.FL.cz;o+=`<line x1="${-Math.sin(C)*560}" y1="${-cz-Math.cos(C)*-560}" x2="${Math.sin(C)*560}" y2="${-cz-Math.cos(C)*560}" stroke="var(--red)" stroke-width="9" stroke-dasharray="30 20"/>`;
  o+=`<text x="0" y="125" text-anchor="middle" font-size="95" font-family="Barlow Condensed" fill="var(--ink)">avance ${fmt(a.FL.A.caster,1)}°</text>`;
  o+=`<text x="${WB}" y="125" text-anchor="middle" font-size="95" font-family="Barlow Condensed" fill="var(--ink)">hueco ${fmt(a.FL.gap,0)} / ${fmt(a.RL.gap,0)} mm</text>`;
  if(b){const gz=x=>b.dzr+(b.dzf-b.dzr)*(x+WB)/WB;o+=`<path d="${sm(SIDE.map(p=>[-p[0],-(p[1]+gz(p[0]))]))}" ${GS}/>`+ghostW(b.FL,'s')+ghostW(b.RL,'s')}
  return o}
function vTop(a,b){
  const T2=p=>[-p[0],p[1]],tp=P=>sm(P.map(T2)),pp=P=>path(P.map(T2)),sym=P=>[P,P.map(p=>[p[0],-p[1]])],F=TOPF;
  let o=`<path d="${tp(mir(TOP))}" ${BS} opacity=".9"/>`;
  for(const P of sym(F.mir))o+=`<path d="${tp(P)}" ${BS}/>`;
  for(const P of sym(F.hl))o+=`<path d="${tp(P)}" fill="var(--glass)" stroke="var(--ink)" stroke-width="5"/>`;
  for(const P of sym(F.tl))o+=`<path d="${tp(P)}" fill="var(--red)" stroke="var(--ink)" stroke-width="4"/>`;
  o+=`<ellipse cx="${-BONNET.cx}" cy="0" rx="${BONNET.rx}" ry="${BONNET.ry}" fill="none" stroke="var(--ink)" stroke-width="5" opacity=".45"/>`;
  o+=`<path d="${tp(F.boot)}" fill="none" stroke="var(--ink)" stroke-width="5" opacity=".5"/>`;
  o+=`<path d="${pp(F.cock)}" fill="var(--body)" stroke="var(--ink)" stroke-width="5" opacity=".9"/>`;
  for(const P of sym(F.seat))o+=`<rect x="${-P[0][0]}" y="${Math.min(P[0][1],P[1][1])}" width="${P[0][0]-P[2][0]}" height="${Math.abs(P[1][1]-P[0][1])}" rx="90" fill="${DK}" opacity=".85"/>`;
  o+=`<path d="${pp(F.tunnel)}" fill="var(--body)" stroke="var(--ink)" stroke-width="4" opacity=".8"/>`;
  o+=`<path d="${pp(F.hoop)}" fill="${DK}" opacity=".9"/>`;
  o+=`<ellipse cx="1330" cy="330" rx="38" ry="185" fill="none" stroke="var(--ink)" stroke-width="16"/>`;
  o+=`<path d="${pp(F.ws)}" fill="var(--glass)" opacity=".85" stroke="var(--ink)" stroke-width="12"/>`;
  if(a.ack!==null){o+=`<line x1="${WB}" x2="${WB}" y1="-9000" y2="9000" stroke="var(--red)" stroke-width="6" stroke-dasharray="24 18" opacity=".7"/>`;
    for(const w of[a.FL,a.FR]){const n=Math.hypot(w.ax[0],w.ax[1]),ux=w.ax[0]/n,uy=w.ax[1]/n,c=[0,w.side*w.cy];
      o+=`<line x1="${-(c[0]-ux*9000)}" y1="${c[1]-uy*9000}" x2="${-(c[0]+ux*9000)}" y2="${c[1]+uy*9000}" stroke="var(--red)" stroke-width="6" stroke-dasharray="24 18" opacity=".7"/>`}}
  for(const w of[a.FL,a.FR,a.RL,a.RR])o+=drawWheel(w,'t');
  for(const w of[a.FL,a.FR]){const c=[0,w.side*w.cy];o+=`<line x1="${-c[0]}" y1="${c[1]}" x2="${-(c[0]+w.fw[0]*650)}" y2="${c[1]+w.fw[1]*650}" stroke="var(--red)" stroke-width="12" marker-end="url(#ar)"/>`}
  o=`<defs><marker id="ar" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--red)"/></marker></defs>`+o;
  o+=`<text x="${WB}" y="1110" text-anchor="middle" font-size="90" font-family="Barlow Condensed" fill="var(--ink)">vía trasera ${fmt(2*a.RL.cy,0)} mm</text><text x="0" y="1110" text-anchor="middle" font-size="90" font-family="Barlow Condensed" fill="var(--ink)">vía delantera ${fmt(2*a.FL.cy,0)} mm</text>`;
  if(b)for(const w of[b.FL,b.FR,b.RL,b.RR])o+=ghostW(w,'t');
  return o}
function vPatch(w,A,bw){
  const P=patch(w,A,w.load),sd=w.side,hs=A.tw*A.asp/100,rw=A.rimW*25.4,tw=A.tw,Wt=P.Wt;
  const sec=[[-rw/2,hs],[-tw/2,hs*.55],[-tw/2,26],[-Wt/2,0],[Wt/2,0],[tw/2,26],[tw/2,hs*.55],[rw/2,hs]].map(p=>[p[0],-p[1]]);
  const rot=sd*w.camb;
  let o=`<rect x="-200" y="0" width="400" height="80" fill="var(--line)" opacity=".35"/>`;
  o+=`<g transform="rotate(${rot.toFixed(2)})"><path d="${path(sec)}" fill="var(--tyre)"/><rect x="${-rw/2-6}" y="${-hs-60}" width="${rw+12}" height="74" rx="6" fill="var(--rim)"/><line x1="0" x2="0" y1="20" y2="-245" stroke="var(--red)" stroke-width="3" stroke-dasharray="10 7"/></g>`;
  o+=`<line x1="0" x2="0" y1="0" y2="-245" stroke="var(--mute)" stroke-width="1.5"/><line x1="-200" x2="200" y1="0" y2="0" stroke="var(--ink)" stroke-width="3"/>`;
  const cw=Wt/P.N;P.s.forEach((s,i)=>{const x=(sd*s-cw/2).toFixed(1);o+=P.p[i]>0?`<rect x="${x}" y="4" width="${(cw-1).toFixed(1)}" height="${(P.p[i]*26).toFixed(1)}" fill="${heat(P.p[i])}"/>`:`<rect x="${x}" y="4" width="${(cw-1).toFixed(1)}" height="10" fill="none" stroke="hsl(0 72% 45%)" stroke-width="2" stroke-dasharray="4 3"/>`});
  if(bw){const Q=patch(bw,bw.A,bw.load),bc=Q.Wt/Q.N;o+=`<path d="M${Q.s.map((s,i)=>(sd*s).toFixed(1)+' '+(4+Q.p[i]*26).toFixed(1)).join('L')}" fill="none" stroke="var(--cmp)" stroke-width="3" stroke-dasharray="8 5"/>`}
  o+=`<text x="${-sd*190}" y="-225" text-anchor="${sd>0?'start':'end'}" font-size="22" fill="var(--mute)">interior</text><text x="${sd*190}" y="-225" text-anchor="${sd>0?'end':'start'}" font-size="22" fill="var(--mute)">exterior</text>`;
  let f=`<line x1="0" x2="0" y1="110" y2="-110" stroke="var(--line)" stroke-width="2"/><g transform="rotate(${w.yaw.toFixed(2)})">`;
  const L0=P.L0||patch(w,A,LOAD.f).L0;P.s.forEach((s,i)=>{const x=(sd*s-cw/2).toFixed(1);if(P.p[i]<=0){f+=`<rect x="${x}" y="${(-L0/2).toFixed(1)}" width="${(cw+.3).toFixed(1)}" height="${L0.toFixed(1)}" fill="none" stroke="hsl(0 72% 45%)" stroke-width="1.5" stroke-dasharray="4 3"/>`;return}const l=P.L0*Math.sqrt(P.p[i]);f+=`<rect x="${x}" y="${(-l/2).toFixed(1)}" width="${(cw+.3).toFixed(1)}" height="${l.toFixed(1)}" fill="${heat(P.p[i])}"/>`});
  f+=`<rect x="${-tw/2}" y="-100" width="${tw}" height="200" rx="14" fill="none" stroke="var(--ink)" stroke-width="2" opacity=".5"/><path d="M0 -114 L-9 -96 L9 -96Z" fill="var(--red)"/></g>`;
  return{o,f,P}}
/* UI */
function rowHTML(ax,k,l,mn,mx,sp,u,obj){const v=obj[k];const id=ax+'_'+k;
  return`<div class="row"><label for="${id}"><span>${l}</span><span><input type="number" id="${id}" data-ax="${ax}" data-k="${k}" min="${mn}" max="${mx}" step="${sp}" value="${v}"> <span class="u">${u}</span></span></label><input type="range" aria-label="${l}" data-ax="${ax}" data-k="${k}" data-r="1" min="${mn}" max="${mx}" step="${sp}" value="${v}"></div>`}
function all(){return PRESETS.concat(saved)}
function sum(C){return`Caída ${fmt(C.f.camber,1)}° / ${fmt(C.r.camber,1)}°, avance ${fmt(C.f.caster,1)}°, ${C.f.rimW}x${C.f.rim} ET${C.f.et} ${C.f.tw}/${C.f.asp}`}
function buildSets(){
  $('list').innerHTML=all().map(c=>`<li class="${c.id===cur?'on':''}"><span><strong>${esc(c.name)}</strong><em>${esc(sum(c))}</em></span><div><button data-ld="${esc(c.id)}">Cargar</button><button data-cp="${esc(c.id)}">Fantasma</button>${c.id[0]==='s'?`<button data-ow="${esc(c.id)}">Sobrescribir</button><button data-del="${esc(c.id)}">Borrar</button>`:''}</div></li>`).join('');
  $('cmp').innerHTML=`<option value="">Nada</option>`+all().map(c=>`<option value="${esc(c.id)}"${c.id===cmpId?' selected':''}>${esc(c.name)}</option>`).join('')}
function tile(l,a,b,d=1,u='°'){return`<div><span>${l}</span><b>${a===null?'—':fmt(a,d)+u}${b!=null&&a!==null?`<i>${fmt(b,d)}${u}</i>`:''}</b></div>`}
/* photo overlay */
const VB={f:[-1150,-1250,2300,1420],s:[-1000,-1250,4300,1420],t:[-1000,-1150,4300,2300]};
let OV={};try{OV=JSON.parse(localStorage.getItem('nb1-ov')||'{}')||{}}catch(e){}
const ovStore=()=>{try{localStorage.setItem('nb1-ov',JSON.stringify(OV))}catch(e){}};
function ovApply(v){const el=$('v'+v),o=OV[v];el.classList.toggle('ov',!!o);if(!o)return;
  const im=document.createElementNS('http://www.w3.org/2000/svg','image');im.setAttribute('href',o.src);im.setAttribute('x',o.x);im.setAttribute('y',o.y);im.setAttribute('width',o.w);im.setAttribute('height',o.w*o.ar);im.setAttribute('opacity',o.op);im.setAttribute('preserveAspectRatio','none');
  if(o.flip)im.setAttribute('transform',`translate(${2*o.x+o.w} 0) scale(-1 1)`);el.insertBefore(im,el.firstChild)}
function ovUI(v){const c=document.querySelector(`.ovc[data-v="${v}"]`),o=OV[v],b=VB[v];
  const r=(k,l,mn,mx,st)=>`<label for="ov${v}${k}">${l}</label><input type="range" id="ov${v}${k}" data-k="${k}" min="${mn}" max="${mx}" step="${st}" value="${o[k]}">`;
  c.innerHTML=`<details${o?' open':''}><summary>Superponer foto de tu coche</summary><input type="file" accept="image/*" aria-label="Elegir foto">`+(o?`<div class="g">${r('w','Tamaño',300,b[2]*3,5)}${r('x','Horizontal',b[0]-b[2],b[0]+b[2],2)}${r('y','Vertical',b[1]-b[3],b[1]+b[3],2)}${r('op','Opacidad',0.1,1,0.05)}</div><label><input type="checkbox" data-k="flip"${o.flip?' checked':''}> Voltear horizontal</label> <button data-rm="1">Quitar foto</button>`:'')+`<p class="note" style="margin:4px 0 0">Mueve y escala la foto hasta que suelo y centros de rueda coincidan con el dibujo. Luego compara la aleta real con la línea roja.</p></details>`;
  c.querySelector('input[type=file]').onchange=e=>{const f=e.target.files[0];if(!f)return;const fr=new FileReader();fr.onload=()=>{const img=new Image();img.onload=()=>{OV[v]={src:fr.result,ar:img.naturalHeight/img.naturalWidth,w:b[2],x:b[0],y:b[1]+(b[3]-b[2]*img.naturalHeight/img.naturalWidth)/2,op:0.6,flip:false};ovStore();ovUI(v);render()};img.src=fr.result};fr.readAsDataURL(f)};
  c.querySelectorAll('input[data-k]').forEach(i=>i.oninput=()=>{OV[v][i.dataset.k]=i.type==='checkbox'?i.checked:+i.value;ovStore();render()});
  const rm=c.querySelector('[data-rm]');if(rm)rm.onclick=()=>{delete OV[v];ovStore();ovUI(v);render()}}
const POS={FL:'delantera izquierda',FR:'delantera derecha',RL:'trasera izquierda',RR:'trasera derecha'};
const INNER={f:575,r:585},LOCK={inner:440,front:800,rear:825};
function rubs(C,a,lt){const out=[],add=(l,m)=>out.push([l,m]);
  for(const k of['FL','FR','RL','RR']){const w=a[k],isF=k[0]==='F',pos=POS[k];
    if(w.gapD<0){if(w.poke>-15)add('r',`Roce en la aleta ${pos}: el neumático sube ${fmt(-w.gapD,0)} mm por encima del labio.`);else add('a',`El neumático ${pos} entra ${fmt(-w.gapD,0)} mm en el paso de rueda. No llega al labio, pero revisa topes y paso de rueda.`)}
    else if(w.gapD<10&&w.poke>-15)add('a',`Posible roce en la aleta ${pos}: quedan ${fmt(w.gapD,0)} mm de hueco con el balanceo actual.`);
    if(w.poke>0)add(w.gapD<25?'r':'a',`El neumático ${pos} sobresale ${fmt(w.poke,0)} mm del labio de la aleta${w.gapD<25?' con poco hueco: cortará el labio al comprimir.':'.'}`);
    const c=w.innerTop-INNER[isF?'f':'r'];if(c<0)add('r',`Roce del neumático ${pos} con el amortiguador o el muelle (${fmt(c,0)} mm).`);else if(c<5)add('a',`Poca holgura entre el neumático ${pos} y el amortiguador: ${fmt(c,0)} mm.`)}
  for(const u of[1,-1]){const L=calc(C,u,lt),I=u>0?L.FL:L.FR,O=u>0?L.FR:L.FL,sd=u>0?'izquierda':'derecha',os=u>0?'derecha':'izquierda';
    const ci=I.minY-LOCK.inner,cf=LOCK.front-O.maxFront,cr=LOCK.rear-I.maxRear;
    if(ci<0)add('r',`Roce en el paso de rueda interior al girar a tope a la ${sd} (rueda ${sd}, ${fmt(-ci,0)} mm).`);else if(ci<10)add('a',`Poca holgura en el paso de rueda interior a tope a la ${sd}: ${fmt(ci,0)} mm.`);
    if(cf<0)add('r',`Roce de la rueda ${os} con el borde delantero de la aleta o el paragolpes al girar a tope a la ${sd}.`);else if(cf<10)add('a',`Poca holgura delante de la rueda ${os} a tope a la ${sd}: ${fmt(cf,0)} mm.`);
    if(cr<0)add('r',`Roce de la parte trasera de la rueda ${sd} con el paso de rueda al girar a tope a la ${sd}.`);else if(cr<10)add('a',`Poca holgura detrás de la rueda ${sd} a tope a la ${sd}: ${fmt(cr,0)} mm.`)}
  return out}
function pstat(P){if(P.lifted)return['r','Rueda en el aire'];
  if(P.p.some((v,i)=>v<=0&&P.s[i]>0))return['r','Borde exterior levantado'];if(P.p.some((v,i)=>v<=0&&P.s[i]<0))return['r','Borde interior levantado'];
  const i=P.p.indexOf(P.pmax);if(P.pmax>1.45)return['a',`Sobrecarga en borde ${P.s[i]<0?'interior':'exterior'}`];return['g','Pisada equilibrada']}
function scrubTxt(v){
  if(v<-5)return'<b>Negativo.</b> Dirección ligera y estable al frenar con agarre desigual. Poco retorno del volante: en drift el contravolante se recoge menos solo.';
  if(v<=5)return'<b>Neutro.</b> Dirección ligera y con poca patada. Casi todo el autocentrado viene del avance.';
  if(v<=30)return'<b>Positivo bajo.</b> Tacto normal: algo más de autocentrado y de información en el volante, con poca patada en baches.';
  if(v<=60)return'<b>Positivo alto.</b> Dirección más pesada y con más patada. Ayuda a que el volante vuelva solo al soltarlo en drift (self-steer), pero da tirones al frenar o con agarre desigual.';
  return'<b>Muy alto.</b> Dirección muy pesada y nerviosa, con tirones fuertes y más desgaste de rótulas y rodamientos. Reduce separadores o sube el ET.'}
function rollTxt(a){const sh=a.share*100;
  return `Reparto de rigidez al balanceo: <b>${fmt(sh,0)}% delante</b>. `+(sh>62?'Mucho más rígido delante: el tren delantero carga mucho la rueda exterior y satura antes (empuja al entrar), y la trasera se suelta con facilidad. Bueno para iniciar el derrape, pero puede costar mantener tracción delante.':sh<50?'Más rígido detrás: la trasera transfiere más carga y rompe antes y de forma más brusca; el delantero agarra más.':'Reparto equilibrado: la trasera rompe de forma progresiva y el delantero mantiene agarre.')+``}
function render(){
  const u=st/100,a=calc(S,u,lat),Bc=ghostOn&&ghost?ghost:null,b=Bc?calc(Bc,u,lat):null;
  $('gon').checked=!!Bc;$('gname').textContent=ghost?(Bc?'Comparando con: ':'Fantasma guardado: ')+ghost.name:'Fija un estado o elige un reglaje como fantasma.';
  const al=rubOn?rubs(S,a,lat):null;$('rubon').checked=rubOn;$('alerts').innerHTML=!rubOn?`<div class="al off"><b>OFF</b><span>Detección de roce desactivada: no se comprueban aletas, labios, amortiguadores ni pasos de rueda.</span></div>`:al.length?al.map(([l,m])=>`<div class="al ${l}"><b>${l==='r'?'ROCE':'AVISO'}</b><span>${esc(m)}</span></div>`).join(''):`<div class="al ok"><b>OK</b><span>Sin roces previstos con este reglaje, ni recto ni a tope de giro.</span></div>`;
  $('vf').innerHTML=vFront(a,b);$('vs').innerHTML=vSide(a,b);$('vt').innerHTML=vTop(a,b);for(const v of 'fst')ovApply(v);
  $('sw').style.transform=`rotate(${-u*180}deg)`;
  $('strd').innerHTML=`Izq ${fmt(Math.abs(a.FL.yaw),1)}° · Dcha ${fmt(Math.abs(a.FR.yaw),1)}°`;
  const out={};
  for(const [w,k,bw] of[[a.FR,'R',b&&b.FR],[a.FL,'L',b&&b.FL]]){const r=vPatch(w,S.f,bw);$('p'+k).innerHTML=r.o;$('f'+k).innerHTML=r.f;out[k]=r.P;const ps=pstat(r.P);
    $('t'+k).innerHTML=`<b>${fmt(w.camb,2)}°</b><small>caída efectiva${bw?` · fantasma ${fmt(bw.camb,2)}°`:''}</small><br><span class="badge ${ps[0]}">${ps[1]}</span><br><small>carga ${fmt(w.load/9.81,0)} kg · contacto ${fmt(r.P.frac*100,0)}% del ancho · interior ${fmt(r.P.inner,0)}%</small>`}
  $('res').innerHTML=[tile('Caída real izq.',a.FL.camb,b&&b.FL.camb,2),tile('Caída real dcha.',a.FR.camb,b&&b.FR.camb,2),
    tile('Giro rueda izq.',Math.abs(a.FL.yaw),b&&Math.abs(b.FL.yaw)),tile('Giro rueda dcha.',Math.abs(a.FR.yaw),b&&Math.abs(b.FR.yaw)),
    tile('Ackermann',a.ack,b&&b.ack,0,'%'),tile('Radio de giro',a.rad,b&&b.rad,2,' m'),
    tile('Vía delantera',2*a.FL.cy,b&&2*b.FL.cy,0,' mm'),tile('Vía trasera',2*a.RL.cy,b&&2*b.RL.cy,0,' mm'),
    tile('Ø rueda delantera',a.FL.D,b&&b.FL.D,0,' mm'),tile('Ø rueda trasera',a.RL.D,b&&b.RL.D,0,' mm'),
    tile('Hueco aleta del.',a.FL.gap,b&&b.FL.gap,0,' mm'),tile('Hueco aleta tras.',a.RL.gap,b&&b.RL.gap,0,' mm'),
    tile('Sale de aleta del. (recto)',a.FL.poke,b&&b.FL.poke,0,' mm'),tile('Sale de aleta tras.',a.RL.poke,b&&b.RL.poke,0,' mm'),
    tile('Scrub radius',a.scrub,b&&b.scrub,0,' mm'),tile('Rigidez al balanceo delante',a.share*100,b&&b.share*100,0,'%'),
    tile('Caída efectiva tras. izq.',a.RL.camb,b&&b.RL.camb,2),tile('Caída efectiva tras. dcha.',a.RR.camb,b&&b.RR.camb,2)].join('');
  const P=renderDiag(a);psiTxt();
  $('res').innerHTML+=tile('Agarre lateral máx.',P.amax,null,2,' G')+tile('Cabeceo frenando 1 G',Math.abs(P.pitch),null,2)+tile('Deriva sostenible (R 25 m)',betaMax(S,25),Bc&&betaMax(Bc,25),0);
  $('notes').innerHTML=`<div><h3>Scrub radius: ${fmt(a.scrub,0)} mm</h3>${scrubTxt(a.scrub)}<p class="note" style="margin:6px 0 0">Distancia en el suelo entre el centro de la pisada y el punto donde el eje de pivote corta el suelo. Sube con menos ET, más separador y más caída negativa; baja con rueda más grande. Partimos de unos ${SCRUB0} mm estimados para el NB1 de serie.</p></div><div><h3>Reparto de rigidez al balanceo</h3>${rollTxt(a)}</div>`;
  if(b){const rows=[['Caída delantera',S.f.camber,Bc.f.camber,2,'°'],['Avance',S.f.caster,Bc.f.caster,2,'°'],['Convergencia del. por rueda',S.f.toe,Bc.f.toe,2,'°'],['Caída trasera',S.r.camber,Bc.r.camber,2,'°'],['Convergencia tras. por rueda',S.r.toe,Bc.r.toe,2,'°'],
      ['Altura del. (centro a aleta)',S.f.height,Bc.f.height,0,' mm'],['Altura tras.',S.r.height,Bc.r.height,0,' mm'],['ET + separador del.',S.f.et-S.f.spacer,Bc.f.et-Bc.f.spacer,0,' mm'],['ET + separador tras.',S.r.et-S.r.spacer,Bc.r.et-Bc.r.spacer,0,' mm'],
      ['Vía delantera',2*a.FL.cy,2*b.FL.cy,0,' mm'],['Vía trasera',2*a.RL.cy,2*b.RL.cy,0,' mm'],['Caída real izq. (giro actual)',a.FL.camb,b.FL.camb,2,'°'],['Caída real dcha. (giro actual)',a.FR.camb,b.FR.camb,2,'°'],
      ['Contacto izq.',out.L.frac*100,patch(b.FL,Bc.f,b.FL.load).frac*100,0,'%'],['Contacto dcha.',out.R.frac*100,patch(b.FR,Bc.f,b.FR.load).frac*100,0,'%'],
      ['Scrub radius',a.scrub,b.scrub,0,' mm'],['Muelle del.',S.dyn.kf,Bc.dyn.kf,1,' kg/mm'],['Muelle tras.',S.dyn.kr,Bc.dyn.kr,1,' kg/mm'],['Clics del.',S.dyn.cf,Bc.dyn.cf,0,''],['Clics tras.',S.dyn.cr,Bc.dyn.cr,0,''],
      ['Estabilizadora del.',S.dyn.arbF,Bc.dyn.arbF,0,' mm'],['Estabilizadora tras.',S.dyn.arbR,Bc.dyn.arbR,0,' mm'],['Reparto frenada del.',S.dyn.bias,Bc.dyn.bias,0,'%'],['Presión del.',S.f.press,Bc.f.press,2,' bar'],['Presión tras.',S.r.press,Bc.r.press,2,' bar'],['Giro máx. interior',S.lockI,Bc.lockI,1,'°'],['Giro máx. exterior',S.lockO,Bc.lockO,1,'°']];
    $('ctab').innerHTML=`<thead><tr><th>Cota</th><th>Actual</th><th>${esc(Bc.name)}</th><th>Diferencia</th></tr></thead><tbody>`+rows.map(r=>`<tr><td>${r[0]}</td><td>${fmt(r[1],r[3])}${r[4]}</td><td>${fmt(r[2],r[3])}${r[4]}</td><td class="d">${sg(r[1]-r[2],r[3])}${r[4]}</td></tr>`).join('')+`</tbody><tfoot><tr><td colspan="4" style="text-align:left" class="note">Llantas actuales: del. ${S.f.rimW}x${S.f.rim} ${S.f.tw}/${S.f.asp}, tras. ${S.r.rimW}x${S.r.rim} ${S.r.tw}/${S.r.asp}. Comparado: del. ${Bc.f.rimW}x${Bc.f.rim} ${Bc.f.tw}/${Bc.f.asp}, tras. ${Bc.r.rimW}x${Bc.r.rim} ${Bc.r.tw}/${Bc.r.asp}.</td></tr></tfoot>`}
  else $('ctab').innerHTML=`<tbody><tr><td class="note">Activa Ghost Mode (fija el estado actual o elige un reglaje como fantasma) para verlo en azul semitransparente en las vistas y con sus diferencias aquí.</td></tr></tbody>`;
  store()}
/* events */
$('pane').addEventListener('input',e=>{const t=e.target,ax=t.dataset.ax,k=t.dataset.k;if(!k)return;const v=parseFloat(t.value);if(isNaN(v))return;
  if(ax==='g')S[k]=v;else if(ax==='d')S.dyn[k]=v;else S[ax][k]=v;const id=ax+'_'+k;if(t.dataset.r)$(id).value=v;else t.parentNode.parentNode.parentNode.querySelector('input[type=range]').value=v;cur='';render()});
document.querySelector('.tabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(!b)return;tab=b.dataset.tab;document.querySelectorAll('.tabs button').forEach(x=>x.setAttribute('aria-selected',x===b));buildPane()});
$('steer').addEventListener('input',e=>{st=-e.target.value;render()});
document.querySelectorAll('[data-st]').forEach(b=>b.onclick=()=>{st=+b.dataset.st;$('steer').value=-st;render()});
$('list').addEventListener('click',e=>{const t=e.target;
  if(t.dataset.ld){const c=all().find(x=>x.id===t.dataset.ld);S=normC(cl(c));cur=c.id;buildPane();buildSets();render()}
  if(t.dataset.cp){setGhost(all().find(x=>x.id===t.dataset.cp));buildSets();render()}
  if(t.dataset.ow){if(t.dataset.sure){const i=saved.findIndex(x=>x.id===t.dataset.ow),c=cl(S);c.id=saved[i].id;c.name=saved[i].name;saved[i]=c;cur=c.id;buildSets();render()}else{t.dataset.sure=1;t.textContent='¿Sobrescribir?'}}
  if(t.dataset.del){if(t.dataset.sure){saved=saved.filter(x=>x.id!==t.dataset.del);if(cmpId===t.dataset.del)cmpId='';buildSets();render()}else{t.dataset.sure=1;t.textContent='¿Seguro?'}}});
$('cmp').onchange=e=>{const c=all().find(x=>x.id===e.target.value);if(c)setGhost(c);else{ghostOn=false;cmpId=''}render()};
function setGhost(c){ghost=normC(cl(c));ghost.name=c.name;cmpId=c.id;ghostOn=true}
$('gon').onchange=e=>{ghostOn=e.target.checked&&!!ghost;if(e.target.checked&&!ghost){setGhost(Object.assign(cl(S),{name:'Estado fijado'}));cmpId=''}render()};
$('gfix').onclick=()=>{const d=new Date();setGhost(Object.assign(cl(S),{name:'Estado fijado '+d.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})}));cmpId='';buildSets();render()};
$('rubon').onchange=e=>{rubOn=e.target.checked;render()};
$('bsave').onclick=()=>{const n=$('sname').value.trim()||('Reglaje '+(saved.length+1));const c=cl(S);c.name=n;c.id='s'+Date.now();saved.push(c);cur=c.id;$('sname').value='';buildSets();render()};
$('bcopy').onclick=async()=>{try{await navigator.clipboard.writeText(JSON.stringify(saved));$('cmsg').textContent='Copiados.'}catch(e){$('imp').value=JSON.stringify(saved);$('cmsg').textContent='No se pudo copiar solo: selecciona el texto de abajo.'}};
$('bimp').onclick=()=>{try{const d=JSON.parse($('imp').value);const arr=(Array.isArray(d)?d:[d]).filter(c=>c&&c.f&&c.r&&typeof c.f.camber==='number');
  arr.forEach((c,i)=>{c.id='s'+Date.now()+i;c.name=String(c.name||'Importado').slice(0,60);c.lockI=+c.lockI||37.3;c.lockO=+c.lockO||32.5;saved.push(normC(c))});$('cmsg').textContent=arr.length+' importados.';buildSets();render()}catch(e){$('cmsg').textContent='El texto pegado no es un reglaje válido.'}};
