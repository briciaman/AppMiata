/* Alineado NB1 · Dibujo en Canvas: pista, coche, humo, telemetría, apoyo de ruedas, vista secundaria, panel de Resultados */
/* ===== DIBUJO DE LA SIMULACIÓN (solo lee el estado) ===== */
let CL={};
function simColors(){const cs=getComputedStyle(document.documentElement),g=n=>cs.getPropertyValue(n).trim();
  const dark=matchMedia('(prefers-color-scheme: dark)').matches&&document.documentElement.dataset.theme!=='light'||document.documentElement.dataset.theme==='dark';
  CL={bg:dark?'#121416':'#e9e8e4',panel:dark?'#1a1d20':'#f6f5f2',ink:dark?'#e9e7e2':'#16191c',mute:dark?'#9aa0a6':'#5d6369',line:dark?'#2e3338':'#cfcdc6',red:'#d63a2f',cmp:dark?'#6aa6ff':'#2f6bd8',body:dark?'#c9ccd0':'#d9dcdf',tyre:dark?'#0b0c0d':'#22262a',asph:dark?'#2b2f33':'#7d8287',grass:dark?'#18201a':'#cfd8c4',dark}}
const carPt=(st,x,y)=>{const c=Math.cos(st.yaw),s=Math.sin(st.yaw),bx=(x+WB*0.48)/1000,by=y/1000;return[st.X+bx*c-by*s,st.Y+bx*s+by*c]};
function drawCar(x,st,C,ghostC){const a=st.a;x.save();x.rotate(st.yaw);x.scale(1/1000,1/1000);x.translate(WB*0.48,0);
  const poly=P=>{x.beginPath();P.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath()};
  for(const k of['FL','FR','RL','RR']){const w=a[k],isF=k[0]==='F',cy=w.side*w.cy,cx=isF?0:-WB,ang=Math.atan2(w.fw[1],w.fw[0]);
    x.save();x.translate(cx,cy);x.rotate(ang);x.fillStyle=ghostC?'rgba(0,0,0,0)':CL.tyre;x.strokeStyle=ghostC||CL.tyre;x.lineWidth=30;
    x.beginPath();x.rect(-w.R,-w.W/2,2*w.R,w.W);ghostC?x.stroke():x.fill();
    if(!ghostC&&st.rub.some(r=>r[0]===k)){x.strokeStyle=CL.red;x.lineWidth=60;x.stroke()}x.restore()}
  poly(mir(TOP));
  if(ghostC){x.fillStyle=ghostC+'30';x.fill();x.setLineDash([120,80]);x.strokeStyle=ghostC;x.lineWidth=40;x.stroke();x.setLineDash([]);x.restore();return}
  x.fillStyle=CL.body;x.fill();x.strokeStyle=CL.ink;x.lineWidth=35;x.stroke();
  const F=TOPF,sym=P=>[P,P.map(p=>[p[0],-p[1]])];
  poly(F.cock);x.fillStyle=CL.dark?'#2a2e33':'#3b3f44';x.fill();
  for(const P of sym(F.seat)){poly(P);x.fillStyle='#55595e';x.fill()}
  poly(F.ws);x.fillStyle=CL.dark?'#5f7a93':'#9fb6cc';x.fill();
  for(const P of sym(F.hl)){poly(P);x.fillStyle='#f4f1d0';x.fill()}
  for(const P of sym(F.tl)){poly(P);x.fillStyle=CL.red;x.fill()}
  for(const P of sym(F.mir)){poly(P);x.fillStyle=CL.body;x.fill();x.lineWidth=20;x.strokeStyle=CL.ink;x.stroke()}
  x.restore()}
function drawSim(){const cv=$('cv'),x=cv.getContext('2d'),W=cv.width,H=cv.height,T=SIM.T,me=SIM.cars[0],st=me.st;
  const tgt=carPt(st,-1087+1500,0);if(!SIM.cam)SIM.cam=tgt.slice();SIM.cam[0]+=(tgt[0]-SIM.cam[0])*0.12;SIM.cam[1]+=(tgt[1]-SIM.cam[1])*0.12;
  const NB=W<H?0.42:0,k=H*(1-NB)/34,sx=X=>W/2+(X-SIM.cam[0])*k,sy=Y=>H*(1-NB)/2-(Y-SIM.cam[1])*k;
  x.setTransform(1,0,0,1,0,0);x.fillStyle=CL.grass;x.fillRect(0,0,W,H);
  const line=(off)=>{x.beginPath();for(let s=-20;s<=T.len+20;s+=1){const p=pathAt(T,s);const X=p.X+off*Math.sin(p.hd),Y=p.Y-off*Math.cos(p.hd);s===-20?x.moveTo(sx(X),sy(Y)):x.lineTo(sx(X),sy(Y))}};
  x.lineJoin='round';line(0);x.strokeStyle=CL.asph;x.lineWidth=13*k;x.stroke();
  for(const o of[-6.2,6.2]){line(o);x.strokeStyle='#f2f2f2';x.lineWidth=0.25*k;x.stroke()}
  for(const ar of T.arcs)for(const o of[-6.8,6.8]){x.save();x.beginPath();for(let s=ar.s0-3;s<=ar.s1+3;s+=0.5){const p=pathAt(T,s),X=p.X+o*Math.sin(p.hd),Y=p.Y-o*Math.cos(p.hd);s===ar.s0-3?x.moveTo(sx(X),sy(Y)):x.lineTo(sx(X),sy(Y))}
    x.lineWidth=1*k;x.strokeStyle='#f2f2f2';x.stroke();x.setLineDash([1.5*k,1.5*k]);x.strokeStyle=CL.red;x.stroke();x.restore()}
  line(0);x.setLineDash([2*k,2*k]);x.strokeStyle='rgba(255,255,255,.35)';x.lineWidth=0.15*k;x.stroke();x.setLineDash([]);
  x.lineCap='round';for(const sg of SIM.skid){x.strokeStyle=`rgba(10,10,10,${0.35*sg[4]})`;x.lineWidth=0.2*k;x.beginPath();x.moveTo(sx(sg[0]),sy(sg[1]));x.lineTo(sx(sg[2]),sy(sg[3]));x.stroke()}
  for(const p of SIM.smoke){x.fillStyle=`rgba(${CL.dark?'200,200,200':'245,245,245'},${(p.a*0.5).toFixed(3)})`;x.beginPath();x.arc(sx(p.x),sy(p.y),p.r*k,0,7);x.fill()}
  const place=(c,col)=>{x.save();x.translate(sx(c.st.X),sy(c.st.Y));x.scale(k,-k);drawCar(x,c.st,c.C,col);x.restore()};
  for(const c of SIM.cars)if(c.g)place(c,CL.cmp);place(me,null);
  /* HUD */
  if(NB){x.fillStyle=CL.panel;x.fillRect(0,H*(1-NB),W,H*NB);x.fillStyle=CL.line;x.fillRect(0,H*(1-NB),W,2)}
  x.font=`600 ${Math.round(H/26)}px "Barlow Condensed",sans-serif`;x.textBaseline='top';
  const hud=`${st.ph.toUpperCase()} · ${fmt(st.v*3.6,0)} km/h · ${fmt(Math.abs(st.ay),2)} G lat · ${fmt(st.ax,2)} G long`+(st.mode==='drift'?` · deriva ${fmt(Math.abs(st.beta),0)}°`:'');
  const pad=H/50,nar=W<H;x.fillStyle=CL.panel+'e6';const tw=Math.min(x.measureText(hud).width,W-4*pad);x.fillRect(pad,pad,tw+2*pad,H/26+pad);x.fillStyle=CL.ink;x.fillText(hud,2*pad,pad*1.5,W-4*pad);
  x.font=`500 ${Math.round(H/36)}px Barlow,sans-serif`;let yy=pad*2.8+H/26;
  for(const [l,t] of st.warn.slice(0,3)){const wM=nar?W*0.55:W*0.62,w2=Math.min(wM,x.measureText(t).width);x.fillStyle=l==='r'?CL.red:l==='ok'?'#2e8b57':'#c98a00';x.fillRect(pad,yy,w2+2*pad,H/36+pad);x.fillStyle='#fff';x.fillText(t,2*pad,yy+pad/2,wM);yy+=H/36+pad*1.6}
  if(!rubOn){x.fillStyle=CL.mute;x.fillText('Detección de roce desactivada',pad,H-pad-H/36)}
  if(SIM.cars[1]){x.fillStyle=CL.cmp;x.fillText('Fantasma: '+(SIM.cars[1].C.name||'')+(SIM.cars[1].st.warn.find(w=>w[0]==='r')?' · '+SIM.cars[1].st.warn.find(w=>w[0]==='r')[1].split(':')[0]:''),pad,H-2*pad-2*H/36)}
  /* telemetría del piloto: marcha, RPM, pedales, acción */
  {const bw=nar?W*0.5:W*0.3,bh=H/34,bx0=W-bw-pad,fs=Math.round(H/30),rows=5,boxH=H/9+rows*(bh+pad*0.8)+H/22,by0=H-pad-boxH;x.fillStyle=CL.panel+'ee';x.fillRect(bx0-pad,by0-pad,bw+2*pad,boxH+pad);
   x.font=`700 ${Math.round(H/9)}px "Barlow Condensed",sans-serif`;x.fillStyle=CL.ink;x.fillText(String(st.gear),bx0,by0);
   x.font=`600 ${fs}px "Barlow Condensed",sans-serif`;x.fillText(`${fmt(st.v*3.6,0)} km/h · ${fmt(st.rpm,0)} rpm`+(st.kick?` · par ×${fmt(st.torque,1)}`:''),bx0+H/12,by0+pad*0.3);
   x.fillStyle=st.kick?'#c98a00':st.brake>0?CL.red:CL.mute;x.fillText(st.act||'',bx0+H/12,by0+fs+pad*0.6,bw-H/12);
   const rb=by0+H/9+pad*0.2;x.fillStyle=CL.line;x.fillRect(bx0,rb,bw,bh);x.fillStyle=st.rpm>6800?CL.red:st.kick?'#c98a00':'#2e8b57';x.fillRect(bx0,rb,bw*Math.min(1,st.rpm/7400),bh);x.fillStyle=CL.red;x.fillRect(bx0+bw*7000/7400,rb,2,bh);
   const ped=[['Freno',st.brake,CL.red],['Gas',st.gas,'#2e8b57'],['Embrague',st.clutch,'#c98a00'],['F. mano',st.hand,'#8e44ad']];x.font=`500 ${Math.round(H/40)}px Barlow,sans-serif`;
   ped.forEach(([l,v2,c],k2)=>{const y2=rb+(k2+1)*(bh+pad*0.8),lw=bw*0.28;x.fillStyle=CL.mute;x.fillText(l,bx0,y2);x.fillStyle=CL.line;x.fillRect(bx0+lw,y2,bw-lw,bh*0.8);x.fillStyle=c;x.fillRect(bx0+lw,y2,(bw-lw)*Math.min(1,(v2||0)/100),bh*0.8)});
   const tags=[];if(st.kick)tags.push(['CLUTCH KICK','#c98a00']);if(st.eb)tags.push(['FRENO DE MANO',CL.red]);if(st.mid)tags.push(['REDUCE EN CURVA','#2e8b57']);if(/Péndulo/.test(st.ph))tags.push(['PÉNDULO',CL.cmp]);
   x.font=`600 ${fs}px "Barlow Condensed",sans-serif`;let tx=bx0;for(const [t,c] of tags){const tw2=x.measureText(t).width+pad;x.fillStyle=c;x.fillRect(tx,by0-H/22-pad*1.6,tw2,H/26);x.fillStyle='#fff';x.fillText(t,tx+pad/2,by0-H/22-pad*1.3);tx+=tw2+pad/2}
   if(st.arc){x.fillStyle=CL.mute;x.font=`500 ${Math.round(H/40)}px Barlow,sans-serif`;x.fillText(st.arc.name,pad,H-pad-H/36-(rubOn?0:H/30))}}
  /* minimapa */
  const mw=nar?W*0.3:W*0.2,mh=mw*0.75,mx=W-mw-pad,my=nar?pad*2.6+H/26:pad,bx=[1e9,-1e9,1e9,-1e9];for(let s=0;s<=T.len;s+=4){const p=pathAt(T,s);bx[0]=Math.min(bx[0],p.X);bx[1]=Math.max(bx[1],p.X);bx[2]=Math.min(bx[2],p.Y);bx[3]=Math.max(bx[3],p.Y)}
  const mk=Math.min((mw-16)/(bx[1]-bx[0]),(mh-16)/(bx[3]-bx[2])),mX=X=>mx+8+(X-bx[0])*mk,mY=Y=>my+mh-8-(Y-bx[2])*mk;
  /* apoyo de las 4 ruedas en vivo (solo lee st.load) */
  if(st.load){const tw3=nar?W*0.46-pad:mw,cw=tw3/2,fs3=Math.round(nar?Math.max(H/44,W/36):H/44),rh=fs3*2.9,wide=W/H>1.8,ty=nar?H*(1-NB)+pad:wide?H-pad-(2*rh+fs3*1.8):my+mh+pad*0.6,tx3=nar?pad:wide?W*0.7-mw-3*pad:mx,col=pc=>pc<25?CL.red:pc<70?'#c98a00':pc>150?CL.red:pc>118?'#2e8b57':CL.mute;
    x.fillStyle=CL.panel+'ee';x.fillRect(tx3,ty,tw3,2*rh+fs3*1.8);x.font=`600 ${fs3}px "Barlow Condensed",sans-serif`;x.fillStyle=CL.ink;x.fillText('Apoyo de las ruedas'+(st.mode==='drift'?' · drift':' · grip'),tx3+6,ty+3);
    [['FL','DI',0,0],['FR','DD',1,0],['RL','TI',0,1],['RR','TD',1,1]].forEach(([k,lb,c2,r3])=>{const L2=st.load[k],x0=tx3+c2*cw+4,y0=ty+fs3*1.5+r3*rh;
      x.fillStyle=CL.line;x.fillRect(x0,y0+fs3*2.2,cw-8,fs3*0.35);x.fillStyle=col(L2.pc);x.fillRect(x0,y0+fs3*2.2,(cw-8)*Math.min(1,L2.pc/200),fs3*0.35);
      x.font=`600 ${fs3}px "Barlow Condensed",sans-serif`;x.fillStyle=CL.ink;x.fillText(`${lb} ${fmt(L2.kg,0)} kg · ${fmt(L2.pc,0)}%`,x0,y0+2,cw-8);
      x.font=`500 ${Math.round(fs3*0.85)}px Barlow,sans-serif`;x.fillStyle=col(L2.pc);x.fillText(L2.st,x0,y0+fs3+3,cw-8)})}
  x.fillStyle=CL.panel+'e6';x.fillRect(mx,my,mw,mh);for(const ar of T.arcs){x.beginPath();for(let s=ar.s0;s<=ar.s1;s+=2){const p=pathAt(T,s);s===ar.s0?x.moveTo(mX(p.X),mY(p.Y)):x.lineTo(mX(p.X),mY(p.Y))}x.strokeStyle=(ar.drift?CL.red:CL.cmp)+'88';x.lineWidth=7;x.stroke()}x.beginPath();for(let s=0;s<=T.len;s+=2){const p=pathAt(T,s);s?x.lineTo(mX(p.X),mY(p.Y)):x.moveTo(mX(p.X),mY(p.Y))}x.strokeStyle=CL.mute;x.lineWidth=3;x.stroke();
  for(const c of SIM.cars.slice().reverse()){x.fillStyle=c.g?CL.cmp:CL.red;x.beginPath();x.arc(mX(c.st.X),mY(c.st.Y),5,0,7);x.fill()}}
function tcol(T,c){if(T<c.opt[0])return`hsl(${210-Math.max(0,Math.min(1,(T-TAMB)/(c.opt[0]-TAMB)))*90} 65% 48%)`;if(T<=c.opt[1])return'hsl(120 55% 40%)';return`hsl(${Math.max(0,45-(T-c.opt[1])*0.9)} 80% 48%)`}
function drawSec(){const cv=$('cv2'),x=cv.getContext('2d'),dpr=cv.width/440;x.setTransform(dpr,0,0,dpr,0,0);const me=SIM.cars[0],st=me.st,C=me.C,D=C.dyn,a=st.a,gh=SIM.cars[1];
  x.fillStyle=CL.panel;x.fillRect(0,0,440,800);x.textBaseline='alphabetic';
  const T=(t,X,Y,sz=14,w=500,col=CL.ink,al='left')=>{x.font=`${w} ${sz}px ${w>500?'"Barlow Condensed"':'Barlow'},sans-serif`;x.fillStyle=col;x.textAlign=al;x.fillText(t,X,Y)};
  T('Vista secundaria en tiempo real',14,24,20,600);T(`${st.ph} · balanceo ${fmt(Math.abs(a.phi),1)}° · cabeceo ${fmt(a.pitch,1)}°`,14,44,14,500,CL.mute);
  /* apoyo por eje */
  let y=70;T('Apoyo por eje (uso del agarre disponible)',14,y,15,600);y+=10;
  for(const [l,u,gu,cap] of[['Delantero',st.A.uF,gh&&gh.st.A.uF,st.A.cF],['Trasero',st.A.uR,gh&&gh.st.A.uR,st.A.cR]]){
    x.fillStyle=CL.line;x.fillRect(110,y,250,14);x.fillStyle=u>1?CL.red:u>0.85?'#c98a00':'#2e8b57';x.fillRect(110,y,Math.min(1.2,u)/1.2*250,14);
    x.fillStyle=CL.ink;x.fillRect(110+250/1.2-1,y-3,2,20);if(gu!=null){x.fillStyle=CL.cmp;x.fillRect(110+Math.min(1.2,gu)/1.2*250-2,y-4,4,22)}
    T(l,14,y+12,14);T(fmt(u*100,0)+'%',372,y+12,15,600);y+=24}
  const B=st.A.B,bp=v=>110+(0.5+Math.max(-0.5,Math.min(0.5,v)))*250;const gr=x.createLinearGradient(110,0,360,0);gr.addColorStop(0,CL.red);gr.addColorStop(0.45,'#2e8b57');gr.addColorStop(0.55,'#2e8b57');gr.addColorStop(1,'#c98a00');
  x.fillStyle=gr;x.fillRect(110,y,250,10);x.fillStyle=CL.ink;x.fillRect(bp(B)-2,y-4,4,18);if(gh){x.fillStyle=CL.cmp;x.fillRect(bp(gh.st.A.B)-2,y-4,4,18)}
  T('Balance',14,y+10,14);y+=18;T('sobreviraje',110,y+8,11,500,CL.mute);T(balLbl(B),235,y+9,13,600,CL.ink,'center');T('subviraje',360,y+8,11,500,CL.mute,'right');
  /* ruedas */
  y+=22;const cw=206,ch=196;
  for(const [k,cx,cy] of[['FL',14,y],['FR',220,y],['RL',14,y+ch+8],['RR',220,y+ch+8]]){const w=a[k],isF=k[0]==='F',A=isF?C.f:C.r,comp=COMP[isF?D.compF:D.compR],th=me.m.TH[k],pa=patch(w,A,w.load);
    x.strokeStyle=st.rub.some(r=>r[0]===k)?CL.red:CL.line;x.lineWidth=st.rub.some(r=>r[0]===k)?3:1;x.strokeRect(cx,cy,cw,ch);
    T({FL:'Delantera izq.',FR:'Delantera dcha.',RL:'Trasera izq.',RR:'Trasera dcha.'}[k],cx+8,cy+18,15,600);T(comp.n,cx+cw-8,cy+18,12,500,CL.mute,'right');
    T(`carga ${fmt(w.load/9.81,0)} kg · caída ${fmt(w.camb,2)}°`,cx+8,cy+36,13);
    /* huella: exterior hacia fuera del coche */
    const px=cx+8,pw=cw-16,py=cy+46,N=pa.N;
    for(let i=0;i<N;i++){const j=w.side>0?N-1-i:i,p=pa.p[j];/* izq: interior (s<0) a la derecha */
      const xx=px+i*pw/N;if(p>0){x.fillStyle=heat(p);x.fillRect(xx,py,pw/N-0.5,22)}else{x.strokeStyle='hsl(0 72% 45%)';x.setLineDash([3,2]);x.strokeRect(xx+0.5,py+0.5,pw/N-1.5,21);x.setLineDash([])}}
    T(w.side>0?'ext':'int',px,py+36,11,500,CL.mute);T('huella',px+pw/2,py+36,11,500,CL.mute,'center');T(w.side>0?'int':'ext',px+pw,py+36,11,500,CL.mute,'right');
    /* temperaturas I/M/O */
    const zy=py+44,zw=pw/3;const ord=w.side>0?[2,1,0]:[0,1,2],lab=['Int','Cen','Ext'];
    ord.forEach((zi,i)=>{const t=th.T[zi];x.fillStyle=tcol(t,comp);x.fillRect(px+i*zw+1,zy,zw-2,40);T(lab[zi],px+i*zw+zw/2,zy+15,11,500,'#fff','center');T(fmt(t,0)+'°C',px+i*zw+zw/2,zy+33,17,600,'#fff','center')});
    /* desgaste */
    const wy=zy+50;T('desgaste',px,wy+11,11,500,CL.mute);
    ord.forEach((zi,i)=>{const wv=th.W[zi];x.fillStyle=CL.line;x.fillRect(px+i*zw+1,wy+16,zw-2,8);x.fillStyle=wv>60?CL.red:wv>30?'#c98a00':CL.ink;x.fillRect(px+i*zw+1,wy+16,(zw-2)*Math.min(1,wv/100),8);T(fmt(wv,1)+'%',px+i*zw+zw/2,wy+38,12,500,CL.ink,'center')});
    const avg=(th.T[0]+th.T[1]+th.T[2])/3;T(avg<comp.opt[0]?'frío':avg>comp.opt[1]?'pasado de temperatura':'en ventana',cx+cw-8,cy+ch-8,12,500,avg>comp.opt[1]?CL.red:CL.mute,'right')}
  /* dirección */
  y+=2*ch+30;T('Dirección en tiempo real',14,y,15,600);y+=12;
  const R=44,cX=60,cY=y+R+4;x.save();x.translate(cX,cY);x.rotate(-st.sw*D2R);x.strokeStyle=CL.ink;x.lineWidth=7;x.beginPath();x.arc(0,0,R,0,7);x.stroke();x.beginPath();x.moveTo(-R,4);x.lineTo(-12,8);x.lineTo(0,28);x.lineTo(12,8);x.lineTo(R,4);x.stroke();x.fillStyle=CL.red;x.fillRect(-3,-R-4,6,10);x.restore();
  const yl=Math.abs(a.FL.yaw),yr=Math.abs(a.FR.yaw),dir=st.u>0.01?'izquierda':st.u<-0.01?'derecha':'recto';
  const lines=[[`Volante ${fmt(Math.abs(st.sw),0)}° a la ${dir}`,`relación ~${SR}:1 estimada`],[`Rueda izq. ${fmt(yl,1)}° · dcha. ${fmt(yr,1)}°`,`interior = la del lado al que giras`],
    [`Ackermann ${ACK[ackType(C)].n.toLowerCase()}${a.ack!=null?` · ${fmt(a.ack,0)}%`:''}`,`diferencia entre ruedas ${fmt(Math.abs(yl-yr),1)}°`]];
  if(st.mode==='drift')lines.push([`Deriva ${fmt(Math.abs(st.beta),0)}° · contravolante ${st.delta*Math.sign(st.beta||1)<0&&Math.abs(st.beta)>3?fmt(Math.abs(st.delta),1)+'°':'no'}`,`máximo sostenible ~${fmt(st.bmax,0)}° · giro ${fmt(C.lockI,1)}°/${fmt(C.lockO,1)}°`]);
  else lines.push([`Deslizamiento ${fmt(Math.abs(st.beta),1)}°`,TZ_NAMES[SIM.tz.type]]);
  lines.forEach(([l1,l2],i)=>{T(l1,120,y+16+i*38,15,600);T(l2,120,y+32+i*38,12,500,CL.mute)});
  y+=4*38+18;T(rubOn?(st.rub.length?'Roce: '+st.rub.map(r=>POS[r[0]]+' ('+r[1]+')').join(', '):'Sin roces en este instante'):'Detección de roce desactivada',14,y,13,600,rubOn&&st.rub.length?CL.red:CL.mute)}
function simEffects(dt){const me=SIM.cars[0],st=me.st;if(!dt)return;
  const sl=Math.abs(st.beta)>8||st.eb||me.m.spin>0,us=st.A.uF>1.02;
  for(const [k,xm,ym] of[['RL',-WB,st.a.RL.cy],['RR',-WB,-st.a.RR.cy],['FL',0,st.a.FL.cy],['FR',0,-st.a.FR.cy]]){const isR=k[0]==='R';if(!(isR?sl:us))continue;
    const p=carPt(st,xm,ym),pv=me.m.prev&&me.m.prev[k];if(pv)SIM.skid.push([pv[0],pv[1],p[0],p[1],isR?1:0.6]);(me.m.prev=me.m.prev||{})[k]=p;
    if(isR){SIM.smokeAcc=(SIM.smokeAcc||0)+dt*36;while(SIM.smokeAcc>=1){SIM.smokeAcc--;SIM.smoke.push({x:p[0]+(Math.random()-0.5)*0.3,y:p[1]+(Math.random()-0.5)*0.3,r:0.4,a:1,vx:(Math.random()-0.5)*1.2,vy:(Math.random()-0.5)*1.2})}}}
  if(!sl&&me.m.prev){delete me.m.prev.RL;delete me.m.prev.RR}if(!us&&me.m.prev){delete me.m.prev.FL;delete me.m.prev.FR}
  if(SIM.skid.length>2500)SIM.skid.splice(0,SIM.skid.length-2500);
  for(const p of SIM.smoke){p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=dt*1.6;p.a-=dt*0.45}SIM.smoke=SIM.smoke.filter(p=>p.a>0&&isFinite(p.x+p.y));if(SIM.smoke.length>900)SIM.smoke.splice(0,SIM.smoke.length-900)}
function simFrame(t){if(!SIM.on)return;const dt=SIM.last?Math.min(0.05,(t-SIM.last)/1000):0;SIM.last=t;
  if(SIM.play&&dt){const h=dt*SIM.x,n=Math.ceil(h/0.02);for(let i=0;i<n;i++){simAdvance(h/n);simEffects(h/n)}}
  drawSim();drawSec();if(SIM.rec)recDraw();SIM.raf=requestAnimationFrame(simFrame)}
function simSize(){const cv=$('cv'),dpr=Math.min(2,window.devicePixelRatio||1),w=cv.clientWidth||800,land=innerHeight<=500&&innerWidth>innerHeight;
  let h=w*0.62;if(innerWidth<=700&&!land)h=w*1.15;if(land)h=Math.max(200,Math.min(h,innerHeight-24));cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);const c2=$('cv2');c2.width=Math.round(440*dpr);c2.height=Math.round(800*dpr)}
function simRepUI(){const r=SIM.rep,el=$('srep');if(!el)return;if(!r){el.innerHTML='';return}
  const st=r.stats,mm=t=>`${Math.floor(t/60)}:${fmt(t%60,1).padStart(4,'0')}`;
  let h=`<h3>Resultados de la vuelta ${SIM.laps}</h3><div class="rstats"><span>Tiempo<b>${mm(st.t)}</b></span><span>Media<b>${fmt(st.vavg,0)} km/h</b></span><span>Punta<b>${fmt(st.vmax,0)} km/h</b></span><span>G lateral máx.<b>${fmt(st.gmax,2)}</b></span><span>Longitud<b>${fmt(st.len,0)} m</b></span></div><p class="note">Velocidad ${r.manual?'manual (la que fijas en cada tramo o la general)':'automática: el piloto calcula la más rápida que permite el setup'}${r.sectors.some(x=>x.drift)?` · Freno de mano ${r.hb}`:''}.</p>`;
  if(r.sectors.length)h+=`<div class="scroll"><table class="rtab"><thead><tr><th>Tramo</th><th>Objetivo</th><th>Entrada</th><th>Mínima</th><th>G máx.</th><th>Estilo</th>${r.sectors.some(x=>x.drift)?'<th>Deriva</th><th>F. mano</th>':''}<th>Estado</th></tr></thead><tbody>${r.sectors.map(x=>`<tr><td>${esc(x.name)}</td><td>${fmt(x.vT,0)} km/h</td><td>${fmt(x.vIn,0)} km/h</td><td>${fmt(x.vMin,0)} km/h</td><td>${fmt(x.g,2)}</td><td>${x.drift?'Drift':'Grip'}</td>${r.sectors.some(q=>q.drift)?`<td>${x.drift?fmt(x.b,0)+'°':'–'}</td><td>${x.eb?'Sí':'–'}</td>`:''}<td><span class="badge ${x.ok?'g':'r'}">${x.ok?'Limpio':'Mejorable'}</span></td></tr>`).join('')}</tbody></table></div>`;
  if(r.ok){el.innerHTML=h+`<div class="clean">Vuelta limpia: todo el trazado sale fluido con este setup.</div>`;return}
  h+=r.F.map((f,i)=>`<div class="fail"><h3>${esc(f.t)}</h3><p class="why"><b>Por qué:</b> ${esc(f.why)}</p><b>Propuestas:</b><ul>${f.fixes.map((x,j)=>`<li><label><input type="checkbox" data-fx="${i}.${j}"${x.sim&&f.fixes.some(y=>y.ch)?'':' checked'}> ${esc(x.t)}${x.sim?' <span class="note">(conducción)</span>':''}</label></li>`).join('')}</ul></div>`).join('')+
  `<div class="save"><button class="pri" id="sfix">Aplicar ajustes sugeridos</button><span class="note">Aplica lo marcado al reglaje actual (y a las velocidades de entrada) y repite la vuelta. Los cambios de conducción van sin marcar si hay ajustes del coche que lo resuelven.</span></div>`;
  el.innerHTML=h;
  $('sfix').onclick=()=>{const sel=[...el.querySelectorAll('[data-fx]:checked')].map(c=>c.dataset.fx.split('.').map(Number)).map(([i,j])=>r.F[i].fixes[j]);if(!sel.length)return;
    if(SIM.cfg!=='cur'){S=normC(cl(all().find(x=>x.id===SIM.cfg)||S));delete S.name;delete S.id;SIM.cfg='cur'}
    for(const f of sel){if(f.ch)for(const [path,val] of f.ch){const k=path.split('.');let o=S;for(let q=0;q<k.length-1;q++)o=o[k[q]];o[k[k.length-1]]=val}
      if(f.sim){if(f.sim.arcV||f.sim.kmh)SIM.manual=true;if(f.sim.arcV){const [[ix,key],v]=f.sim.arcV;if(PISTA[ix]){PISTA[ix][key]=v;trkStore()}}else Object.assign(SIM,f.sim)}}
    cur='';buildPane();render();simReset();simUI()}}
