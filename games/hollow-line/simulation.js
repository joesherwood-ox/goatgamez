const grid=[
'#############',
'#...........#',
'#.###.#.###.#',
'#.#.......#.#',
'#.#.##.##.#.#',
'#...##.##...#',
'###.##.##.###',
'#...........#',
'#.##.#.#.##.#',
'#....#.#....#',
'###.##.##.###',
'#...........#',
'#############'];
const S=3.6, dirs=[[0,-1],[1,0],[0,1],[-1,0]], clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function openAt(x,z){return grid[z]?.[x]==='.'}
const cell=v=>Math.round(v/S);
function fits(x,z,r=.34){
 const l=cell(x-r),right=cell(x+r),a=cell(z-r),b=cell(z+r);
 return openAt(l,a)&&(l===right||openAt(right,a))&&(a===b||(openAt(l,b)&&(l===right||openAt(right,b))));
}
function clearPath(a,b,r=.04){
 const dx=b.x-a.x,dz=b.z-a.z,steps=Math.ceil(Math.hypot(dx,dz)/.19);
 for(let i=1;i<=steps;i++)if(!fits(a.x+dx*i/steps,a.z+dz*i/steps,r))return false;
 return true;
}
// The layout is fixed. Compute each first step once, preserving the original BFS tie order.
const stride=grid[0].length,total=grid.length*stride;
const centers=Array.from({length:total},(_,i)=>({x:(i%stride)*S,z:Math.floor(i/stride)*S}));
const indexAt=point=>cell(point.z)*stride+cell(point.x);
const nextStep=new Int16Array(total*total).fill(-1);
{
 const queue=new Int16Array(total);
 for(let start=0;start<total;start++){
  if(!openAt(start%stride,Math.floor(start/stride)))continue;
  let base=start*total,tail=1;
  queue[0]=start;nextStep[base+start]=start;
  for(let i=0;i<tail;i++){
   const cur=queue[i],x=cur%stride,z=Math.floor(cur/stride);
   for(const [dx,dz] of dirs){
    const next=cur+dx+dz*stride;
    if(openAt(x+dx,z+dz)&&nextStep[base+next]===-1){
     nextStep[base+next]=cur===start?next:nextStep[base+cur];
     queue[tail++]=next;
    }
   }
  }
 }
}
function route(a,b){
 let from=indexAt(a),goal=indexAt(b),path=[];
 while(from!==goal){
  from=nextStep[from*total+goal];
  if(from<0)return [];
  path.push(centers[from]);
 }
 return path
}
function fixture(c,r,d,id){
 let [dx,dz]=dirs[d];return {c,r,d,id,x:c*S+dx*(S/2-.21),z:r*S+dz*(S/2-.21),on:false}
}
class Shift {
 constructor(){
  this.p={x:6*S,z:11*S,yaw:0,pitch:0};this.alt=0;
  this.targets=[fixture(6,9,1,'A'),fixture(1,1,0,'B'),fixture(11,5,1,'C'),fixture(6,11,2,'LIFT')];
  this.m={x:6*S,z:3*S,walk:0,stuck:false};this.count=0;this.t=0;this.grace=0;this.energy=1;this.charge=1;this.light=true;this.breath=false;this.empty=false;this.status='active';this.steps=0;this.distance=100;this.running=false;this.signal=0;
 }
 toggle(){
  if(this.empty&&this.charge<.2)return 'Recharging the flashlight';
  this.light=!this.light;return this.light?'Flashlight on':'Flashlight charging';
 }
 near(){
  let p=this.p;
  return this.targets.find(f=>Math.hypot(f.x-p.x,f.z-p.z)<2.65&&clearPath(p,f));
 }
 use(){
  const f=this.near();if(!f||f.on||this.status!=='active')return;
  if(f.id==='LIFT'){
   if(this.count===3){this.status='won';return 'Escape'}
   return 'Lift offline';
  }
  f.on=true;f.switched=this.t;this.count++;this.grace=this.count===1?3:1.4;
  return f.id;
 }
 walkable(x,z){
  if(!fits(x,z))return false;
  return !this.targets.some(f=>f.id!=='LIFT'&&Math.abs(f.x-x)<.99&&Math.abs(f.z-z)<.99)
 }
 tick(dt,side,forward,run){
  if(this.status!=='active')return;
  this.t+=dt;
  const {p,m}=this, len=Math.hypot(side,forward);
  if(this.energy>.28)this.breath=false;
  this.running=run&&len>.12&&!this.breath;
  this.energy=clamp(this.energy+dt*(this.running?-.205:.127),0,1);
  if(!this.energy)this.breath=true;
  let speed=(this.running?5.2:2.85)*dt/Math.max(1,len);
  let sn=Math.sin(p.yaw),cs=Math.cos(p.yaw);
  const x=p.x+(side*cs+forward*sn)*speed,z=p.z+(side*sn-forward*cs)*speed;
  if(this.walkable(x,p.z)){this.steps+=Math.abs(x-p.x);p.x=x}
  if(this.walkable(p.x,z)){this.steps+=Math.abs(z-p.z);p.z=z}
  this.charge=clamp(this.charge+dt*(this.light?-(m.stuck?.079:.009):.17),0,1);
  if(!this.charge){this.light=false;this.empty=true}
  if(this.charge>=.2)this.empty=false;
  this.grace-=dt;
  if(!this.count)return;
  let dx=m.x-p.x,dz=m.z-p.z,dist=this.distance=Math.hypot(dx,dz);
  let alignment=((dx*sn-dz*cs)*Math.cos(p.pitch)+.1*Math.sin(p.pitch))/Math.hypot(dx,dz,.1);
  const sight=dist<15&&clearPath(m,p);
  m.stuck=this.light&&sight&&alignment>.875;
  if(m.stuck||this.grace>0)return;
  if(dist<1.01&&sight){this.status='lost';return}
  let dest=p;
  if(!clearPath(m,p,.21)){
   const from=indexAt(m),goal=indexAt(p);
   dest=from===goal?p:centers[nextStep[from*total+goal]]||p;
   if(!clearPath(m,dest,.21))dest=centers[from];
  }
  let mx=dest.x-m.x,mz=dest.z-m.z,l=Math.hypot(mx,mz);
  let amount=Math.min(l,(1.24+.37*this.count+(sight?.41:0))*dt);
  if(l>.001){m.x+=mx/l*amount;m.z+=mz/l*amount;m.walk+=amount}
 }
}
