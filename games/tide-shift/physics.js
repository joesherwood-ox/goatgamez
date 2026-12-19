const TRACKS=[
 {name:'Azure Bay',level:'Easy',length:1810,pts:[[0,0],[0,-230],[105,-350],[285,-353],[389,-253],[385,-120],[267,-18],[268,94],[385,208],[354,319],[189,370],[25,266]]},
 {name:'Ember Canyon',level:'Medium',length:2040,pts:[[0,0],[0,-137],[-126,-268],[-96,-403],[105,-390],[267,-226],[410,-275],[521,-228],[524,-83],[425,10],[252,12],[214,134],[347,234],[280,350],[112,305],[12,199]]},
 {name:'Neon Harbor',level:'Hard',length:2270,pts:[[0,0],[0,-160],[103,-279],[248,-249],[298,-352],[426,-420],[555,-321],[553,-163],[446,-85],[314,-150],[230,-83],[330,34],[514,107],[509,266],[363,288],[286,177],[207,202],[139,353],[-5,316],[-74,180]]}
];
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,mod=(x,n)=>(x%n+n)%n,TAU=Math.PI*2;
const LAPS=2,HALF=11.5,EDGE=9.8;
function circuit(id){
 const def=TRACKS[id],P=def.pts.map(([x,z],i)=>new THREE.Vector3(x,0,z)),curve=new THREE.CatmullRomCurve3(P,true);
 curve.arcLengthDivisions=3000;
 const scale=def.length/curve.getLength(),L=def.length,N=L;
 const pts=curve.getSpacedPoints(N).slice(0,N).map((v,i)=>{
  const a=i/N*TAU;
  v.multiplyScalar(scale);
  v.y=19+(id===1?8:5)*Math.sin(a*3)+4*Math.cos(a*5)+2*Math.sin(a*7);
  return v
 });
 const point=i=>pts[mod(i,N)];
 const frames=pts.map((pos,i)=>{
  const f=point(i+1).clone().sub(point(i-1)).normalize(),r=new THREE.Vector3(-f.z,0,f.x).normalize();
  const k=point(i+9).clone().add(point(i-9)).addScaledVector(pos,-2).dot(r)/81;
  const bank=clamp(k*14,-.28,.28);
  r.applyAxisAngle(f,bank);const up=r.clone().cross(f).normalize();
  return {pos,f,r,up,k}
 });
 function at(s){
  let j=Math.floor(s),a=frames[mod(j,N)],b=frames[mod(j+1,N)],t=s-j;
  return {pos:a.pos.clone().lerp(b.pos,t),r:a.r.clone().lerp(b.r,t),up:a.up.clone().lerp(b.up,t),f:a.f.clone().lerp(b.f,t),k:mix(a.k,b.k,t)}
 }
 const pads=[.051,.167,.29,.39,.52,.63,.74,.854,.95].map((x,i)=>({s:Math.round(x*L),x:[-3.4,5,0,-5,4,-4,5,0,-4][(i+id*2)%9]}));
 const barriers=[.108,.231,.345,.455,.574,.689,.794,.903].map((f,i)=>({
  s:Math.round(f*L),x:[3.6,-3.6,0,4,-4,2,-1,4][(i+2*id)%8],width:5+id*.8
 })).filter((h,i)=>id===2||(id===1?i%4!==2:i%2===0));
 const ramps=[.343,.795].map((f,i)=>({s:Math.round(f*L),x:i?4:-4})).filter(r=>!barriers.some(h=>Math.abs(h.s-r.s)<40));
 if(!ramps.length)ramps.push({s:Math.round(.565*L),x:-5});
 for(let r of ramps)for(let h of barriers)if(Math.abs(h.s-r.s)<40)h.x=4.3;
 return {id,at,L,frames,pads,def,barriers,ramps}
}
const craftSpecs=[
 {name:'Pulse',color:0xff520c,cruise:70,steer:18.5,boost:101,grip:1,drain:33,desc:'Balanced handling and speed'},
 {name:'Mantis',color:0x13e7ac,cruise:68,steer:21,boost:98,grip:.72,drain:27,desc:'Tight turns and longer boosts'},
 {name:'Vortex',color:0xcb43ff,cruise:73,steer:16.5,boost:108,grip:1.14,drain:41,desc:'Top speed with a wider slide'},
 {name:'Solar',color:0xffbd16,cruise:72,steer:19,boost:105,grip:.91,drain:32,desc:'Gold championship edition'}
];
const prizes=[12,9,7,5,3,1];
const pilots=['YOU','KAI','NOVA','RIO','JET','SOL'];
class Race{
 constructor(track,model=0){
  this.spec=craftSpecs[model];this.model=model;this.chain=0;this.maxChain=0;this.drift=0;this.drafting=false;this.wipeouts=0;this.padsHit=0;this.peak=0;this.jumps=0;this.over=0;this.sparks=0;this.split=0;this.driftReady=false;
  this.track=track;this.time=0;this.hit=0;this.shake=0;this.flare=0;this.ended=false;
  this.ships=pilots.map((name,i)=>({name,i,x:i%2?3.4:-3.4,s:-Math.floor((5-i)/2)*7-3,v:0,vx:0,boost:0,energy:i?0:55,finish:0,lean:0,air:0,roll:0,trick:false,lockout:0}));
  this.player=this.ships[0];this.prevLap=1;this.nextAI=0;
 }
 order(){return this.ships.slice().sort((a,b)=>a.finish?b.finish?a.finish-b.finish:-1:b.finish?1:b.s-a.s)}
 get lap(){return clamp(1+Math.floor(this.player.s/this.track.L),1,LAPS)}
 tick(dt,keys,emit){
  if(this.ended)return;
  this.time+=dt;this.hit=Math.max(0,this.hit-dt);this.shake=Math.max(0,this.shake-3*dt);this.flare=Math.max(0,this.flare-dt);
  const {L,frames,id,pads,barriers,ramps}=this.track,p=this.player,spec=this.spec;
  this.over=Math.max(0,this.over-dt);this.sparks=Math.max(0,this.sparks-dt);
  this.drafting=!p.air&&this.ships.some(b=>!b.finish&&b.s-p.s>5&&b.s-p.s<32&&Math.abs(b.x-p.x)<2.45);
  const crash=()=>{
   this.chain=0;this.drift=0;this.over=0;this.sparks=.38;this.wipeouts++;p.lockout=.45;
  };
  for(const a of this.ships){
   if(a.finish)continue;
   const f=frames[mod(Math.floor(a.s),L)],isMe=!a.i;
   let goal,steer;
   let drifting=false;
   a.lockout=Math.max(0,a.lockout-dt);
   if(a.air>0){
    a.air=Math.max(0,a.air-dt);
    if(isMe&&keys.boost&&!a.trick&&a.air>.48){a.trick=true;emit('spin')}
    if(a.trick)a.roll=TAU*clamp((1.03-a.air)/.94,0,1);
    if(!a.air){if(a.trick){a.boost=1.48;if(isMe){this.jumps++;emit('land')}}a.roll=0;a.trick=false}
   }
   if(isMe){
    drifting=!!(keys.brake&&!a.air&&a.v>42&&Math.abs(f.k)>.004&&f.k*keys.steer>0&&!a.lockout);
    if(drifting){
     this.drift=Math.min(1,this.drift+dt*1.1);
     a.energy=Math.min(100,a.energy+dt*16);
    }else if(!keys.brake&&this.drift>.27){
     a.boost=Math.max(a.boost,.55+this.drift*.94);this.drift=0;emit('drift');
    }else this.drift=Math.max(0,this.drift-dt*1.2);
    if(this.drafting)a.energy=Math.min(100,a.energy+dt*13);
    if(keys.boost&&!a.air&&!a.lockout&&(a.energy>=6||a.boost>0&&a.energy>0)&&a.boost<=.06&&!keys.brake){
     if(!a.boost)emit('turbo');a.energy=Math.max(0,a.energy-spec.drain*dt);a.boost=.06
    }else if(!a.boost)a.energy=Math.min(100,a.energy+dt*1.45);
    goal=a.air?Math.max(a.v,85):drifting?64:keys.brake?34:a.lockout?48:this.over?117:a.boost?spec.boost:spec.cruise+(this.drafting?3:0);
    steer=clamp(keys.steer,-1,1)*spec.steer*(drifting?.55:1);
   }else{
    const i=a.i,lead=frames[mod(Math.floor(a.s+33),L)];
    let target=clamp(lead.k*240,-4.8,4.8)+2.6*Math.sin(a.s*.018+i*1.8);
    for(const pad of pads){const d=mod(pad.s-a.s,L);if(d<68&&(pads.indexOf(pad)+i*2+this.lap)%6<i*.61+id*.4)target=mix(target,pad.x,clamp((68-d)/39,0,1))}
    for(const h of barriers){
     const d=mod(h.s-a.s,L);
     if(d<75&&Math.abs(target-h.x)<h.width/2+2.4)target=mix(target,h.x>0?-5.9:5.9,clamp((75-d)/37,0,1))
    }
    for(const b of this.ships)if(b!==a&&!b.finish&&b.s>a.s&&b.s<a.s+14&&Math.abs(b.x-target)<2.6&&a.v>b.v)target=clamp(b.x+(a.x<b.x?-4:4),-8,8);
    goal=a.lockout?48:a.boost?94+id*2:62+i*1.65+id*2.4+1.9*Math.sin(a.s*.029+i)+clamp((p.s-a.s)*.02,-2.2,2.7)-Math.min(6,Math.abs(f.k)*145);
    steer=clamp((target-a.x)*3.6+f.k*240,-18,18);
   }
   a.boost=Math.max(0,a.boost-dt);
   a.v+=clamp(goal-a.v,-dt*(keys.brake&&isMe?52:21),dt*(a.boost?55:23));
   a.vx=mix(a.vx,steer,1-Math.exp(-dt*6.9));
   const slip=clamp(f.k*a.v*a.v*.098,-12,12)*(isMe?spec.grip:1)*(drifting?.45:1);
   a.lean=mix(a.lean,(a.vx-slip*.5)*(drifting?.064:.022),1-Math.exp(-dt*6));
   a.x+=(a.vx-slip)*dt;
   if(Math.abs(a.x)>EDGE){
    a.x=Math.sign(a.x)*(EDGE-.07);a.vx=-Math.sign(a.x)*8.5;
    if(!a.lockout){a.v*=.75;a.boost=0;a.lockout=.39;if(isMe){this.hit=.55;this.shake=.87;crash();emit('wall')}}
   }
   const prev=a.s;
   a.s+=a.v*dt*clamp(1+f.k*a.x*.65,.89,1.11);
   const crossed=obj=>mod(obj.s-prev,L)<a.s-prev;
   for(const r of ramps)if(crossed(r)&&Math.abs(a.x-r.x)<3.65){a.air=1.08;a.trick=false;if(isMe)emit('jump')}
   for(const h of barriers)if(crossed(h)&&Math.abs(a.x-h.x)<h.width*.5+1.18&&a.air<.04){
    a.v*=.49;a.boost=0;a.lockout=.72;
    if(isMe){crash();a.lockout=.72;this.shake=1;emit('barrier')}
   }
   for(const pad of pads)if(crossed(pad)){
    if(Math.abs(a.x-pad.x)<3.65){
     a.boost=Math.max(1.04,a.boost);
     if(isMe){this.padsHit++;this.chain++;this.maxChain=Math.max(this.chain,this.maxChain);a.energy=Math.min(100,a.energy+25);this.flare=.6;
      if(this.chain%3===0){a.boost=this.over=1.9;emit('over')}else emit('pad')}
    }else if(isMe)this.chain=0;
   }
   if(isMe)this.peak=Math.max(this.peak,a.v);
   if(a.s>=L*LAPS){a.finish=this.time;if(isMe){this.ended=true;emit('finish')}}
  }
  for(let i=0;i<6;i++)for(let j=i+1;j<6;j++){
   const a=this.ships[i],b=this.ships[j],d=a.x-b.x;
   if(a.air||b.air||a.finish||b.finish||Math.abs(a.s-b.s)>4.4||Math.abs(d)>3.15)continue;
   let n=d<0?-1:1;if(a.x>EDGE-.5&&b.x>EDGE-.5)n=-1;
   const shove=(3.16-Math.abs(d))*.51;
   a.x=clamp(a.x+shove*n,-EDGE,EDGE);b.x=clamp(b.x-shove*n,-EDGE,EDGE);
   a.vx+=n*2;b.vx-=n*2;
   if(!i&&this.hit===0){this.hit=.36;this.shake=.42;emit('bump')}
  }
  if(this.lap!==this.prevLap){this.split=this.time;this.prevLap=this.lap;emit('lap')}
 }
}
