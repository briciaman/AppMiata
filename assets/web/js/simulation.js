/* Alineado NB1 · Estado de la simulación y bucle de avance */
let PISTA=PISTA0.map(x=>({...x})),TRK_CUR='';try{localStorage.removeItem('nb1-track-cur')}catch(e){}
const trkStore=()=>{};
let SIM={on:false,play:true,x:1,sc:'grip',manual:false,s:0,kmh:60,bt:40,cfg:'cur',tz:{type:'std',deg:110,R1:35,R2:35,link:8},T:null,cars:[],skid:[],smoke:[],cam:null,last:0,rec:null,raf:0,rep:null,laps:0};
const th0=()=>({T:[35,35,35],W:[0,0,0]}),newMem=()=>({off:0,beta:0,spin:0,uF:0,uR:0,TH:{FL:th0(),FR:th0(),RL:th0(),RR:th0()},prev:null,brk:{},log:newLog(),gear:0,shT:0,shA:''});
function simCfg(){const c=SIM.cfg==='cur'?Object.assign(cl(S),{name:'Reglaje actual'}):cl(all().find(x=>x.id===SIM.cfg)||S);return normC(c)}
function simTrack(C){SIM.T=buildTrack(SIM.sc,SIM.tz,SIM.kmh/3.6,C,PISTA,SIM.manual)}
function simReset(){SIM.s=0;const C=simCfg();simTrack(C);SIM.cars=[{C,m:newMem(),g:false}];if(ghostOn&&ghost)SIM.cars.push({C:normC(cl(ghost)),m:newMem(),g:true});
  for(const c of SIM.cars){const v=SIM.T.v[0];let g=1;while(g<5&&rpmOf(c.C,v,g)>5200)g++;c.m.gear=g}
  SIM.skid=[];SIM.smoke=[];SIM.cam=null;SIM.rep=null;SIM.laps=0;simAdvance(0);if(typeof simRepUI==='function')simRepUI()}
function simAdvance(dt){const T=SIM.T,p={v:SIM.kmh/3.6,bt:SIM.bt};
  for(const c of SIM.cars){c.st=simCar(c.C,T,SIM.s,p,c.m,dt);c.m.log.t+=dt;if(dt)thermo(c.C,c.st,c.m.TH,dt)}
  SIM.s+=SIM.cars[0].st.v*dt;
  if(SIM.s>=T.len||SIM.cars[0].m.spin>1.8){SIM.s=SIM.s>=T.len?SIM.s-T.len:0;const me=SIM.cars[0];SIM.rep=lapReport(me.C,T,me.m.log,{kmh:SIM.kmh,bt:SIM.bt,manual:SIM.manual});SIM.laps++;
    for(const c of SIM.cars){c.m.spin=0;c.m.off=0;c.m.prev=null;c.m.brk={};c.m.log=newLog()}SIM.skid=[];if(typeof simRepUI==='function')simRepUI()}}
