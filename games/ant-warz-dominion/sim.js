/* Dominion | Authoritative deterministic, fixed-step colony simulation. */
const Game=(()=>{
'use strict';
const W=2304,H=1536,TAU=Math.PI*2,day=170;
const {hypot,cos,sin,min,max,floor,abs,atan2}=Math;
const norm=(v,a,b)=>max(a,min(b,v)),dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
const species={
 fire:{name:'Fire ants',trait:'Swarm sting',detail:'Grouped soldiers deal 35% extra damage. Return nectar and prey to rear a fast wave of young.'},
 leaf:{name:'Leafcutters',trait:'Fungus garden',detail:'Harvest leaves to feed a fungus garden. It steadily produces protein and nectar. Your majors have thicker armor.'},
 army:{name:'Army ants',trait:'Raiding columns',detail:'March 18% faster and recover food from kills. Your colony consumes extra nectar. Strike early.'},
 weaver:{name:'Weaver ants',trait:'Silk strongholds',detail:'Claim territory 65% faster. Defenders heal quickly near nests and outposts. Workers bring in extra nectar.'}
};
const obstacles=[[251,320,61],[504,252,64],[919,280,74],[1255,262,47],[716,428,55],[511,631,62],[957,611,72],[755,790,56],[112,630,46],[1385,681,48]].map(([x,y,r])=>({x:x*1.5,y:y*1.5,r:r*1.5}));
function free(x,y){
 x=norm(x,95,W-95);y=norm(y,110,H-110);
 for(let o of obstacles){
   let d=hypot(x-o.x,y-o.y); if(d<o.r+3){let a=atan2(y-o.y,x-o.x);x=o.x+cos(a)*(o.r+4);y=o.y+sin(a)*(o.r+4)}
 }
 return {x,y};
}
function clear(a,b){
 const dx=b.x-a.x,dy=b.y-a.y,k=dx*dx+dy*dy||1;
 return obstacles.every(o=>{
   let t=norm(((o.x-a.x)*dx+(o.y-a.y)*dy)/k,0,1);
   return (a.x+t*dx-o.x)**2+(a.y+t*dy-o.y)**2>=(o.r-1)**2;
 });
}
const vertices=obstacles.flatMap(o=>Array.from({length:8},(_,i)=>free(o.x+cos(i*TAU/8)*(o.r*1.11+4),o.y+sin(i*TAU/8)*(o.r*1.11+4))));
const edges=vertices.map((a,i)=>vertices.flatMap((b,j)=>j!==i&&clear(a,b)?[[j,dist(a,b)]]:[]));
function path(a,b){
 if(clear(a,b))return [];
 const score=vertices.map(v=>clear(a,v)?dist(a,v):Infinity),done=[],prev=[];
 let best=Infinity,last=-1;
 for(;;){
  let k=-1,cost=best;
  for(let i=0;i<vertices.length;i++)if(!done[i]&&score[i]<cost){k=i;cost=score[i]}
  if(k===-1)break;
  done[k]=true;
  if(clear(vertices[k],b)&&cost+dist(vertices[k],b)<best){best=cost+dist(vertices[k],b);last=k}
  for(let [j,l] of edges[k])if(score[j]>cost+l){score[j]=cost+l;prev[j]=k}
 }
 let out=[];while(last>=0){out.unshift(last);last=prev[last]}return out;
}
function random(g){g.seed=(Math.imul(1664525,g.seed)+1013904223)>>>0;return g.seed/4294967296}
function emit(g,key,x,y,side=-1,text=''){
 const e={key,x,y,side,text,id:g.serial++,t:g.t};
 g.events.push(e);if(g.events.length>22)g.events.shift();
}
function ant(g,side,kind,x,y,order='auto'){
 const col=g.cols[side],m=kind==='major',hp=(m?(col.species==='leaf'?66:54):25)+(col.armor?12:0);
 let a={id:g.next++,kind,side,x,y,hp,max:hp,order,tx:x,ty:y,target:0,angle:random(g)*TAU,phase:random(g)*6,wait:0,cd:random(g)*.3,cargo:'',speed:0,atk:0,trail:0};
 g.units.push(a);return a;
}
const rot=(x,y,s)=>s?{x:W-x,y:H-y}:{x,y};
function node(g,type,x,y,n,refill=0){
 const p={...free(x,y),id:g.next++,type,stock:n,cap:n,refill};
 g.food.push(p);return p
}
function spawn(g,kind,x,y){
 const hp=kind==='spider'?145:246;
 const a={...free(x,y),id:g.next++,kind,hp,max:hp,side:2,order:'hunt',tx:x,ty:y,angle:0,phase:0,speed:0,atk:0,cd:0,cargo:'',roam:0};
 g.units.push(a);return a
}
function init(s='fire',enemy='leaf',difficulty=1,seed=529,pvp=false){
 const g={version:1,seed,t:0,next:1,serial:1,difficulty,pvp,won:-1,why:'',food:[],cols:[],units:[],sites:[],events:[],ai:4,raid:[118,92,64][difficulty],wild:48,daylight:1,rain:false};
 for(let side=0;side<2;side++){
  const p=rot(547,792,side),speciesId=side?enemy:s;
  const c={id:g.next++,...p,side,species:speciesId,hp:580,max:580,nectar:68,protein:48,queue:[],level:1,armor:false,power:false,storage:0,cap:30,held:0,kills:0,collected:0,born:0,lost:0,hungry:0,alarm:-30,work:null};
  g.cols.push(c);
  for(let [type,x,y,v,r] of [['nectar',837,588,138,0.42],['protein',298,962,112,0],['leaf',263,689,140,.6],['nectar',520,1189,170,.65],['protein',1021,297,155,0],['leaf',732,205,180,.7],['protein',986,1044,185,.08],['nectar',1216,734,175,1.2]]){
   const q=rot(x,y,side);node(g,type,q.x,q.y,v,r)
  }
  for(let i=0;i<12;i++){
   const target=g.food[side*8+(i%2?(speciesId==='leaf'?2:1):0)];
   const frac=.20+floor(i/2)*.135,x=target.x-p.x,y=target.y-p.y;
   const a=ant(g,side,'worker',p.x+x*frac+(i%3-1)*21,p.y+y*frac+sin(i*9)*35);
   a.target=target.id;
   if(i%4<2)a.cargo=target.type;
   a.angle=atan2(y,x)+(a.cargo?Math.PI:0);
  }
  for(let i=0;i<6;i++){
    const angle=i*TAU/6+.35;
    const a=ant(g,side,'major',p.x+cos(angle)*134,p.y+sin(angle)*118,'guard');
    a.tx=p.x;a.ty=p.y;a.angle=angle;
  }
 }
 for(let [x,y] of [[1152,190],[1160,925],[1260,1380]])g.sites.push({x,y,id:g.next++,side:-1,control:0});
 spawn(g,'spider',1110,456);spawn(g,'beetle',1360,1150);
 return g
}
const costs={
 worker:[8,4,5],major:[10,12,8],expand:[38,26,15],armor:[35,40,17],power:[46,38,16],repair:[22,8,8]
};
function price(c,k){
 if(k==='expand')return [38+12*(c.level-1),26+10*(c.level-1),15];
 if(k==='worker'&&c.species==='fire')return [8,4,4];
 return costs[k]
}
function count(g,s,k){let n=0;for(const a of g.units)if(a.side===s&&(!k||a.kind===k)&&a.hp>0)n++;return n}
function purchase(g,side,k,commit=true){
 const c=g.cols[side],raising=k==='major'||k==='worker';
 if(!Object.hasOwn(costs,k))return 'Invalid construction';
 if(raising){
   if(c.queue.length>=8)return 'Nursery queue full';
   if(c.queue.length+count(g,side)>=c.cap)return 'Expand the nest to raise more ants';
 }else{
   if(c.work)return 'A nest project is underway';
   if(k==='expand'&&c.level>=4)return 'Maximum nest size';
   if(k==='repair'&&c.hp>=c.max)return 'Nest is at full strength';
   if((k==='power'||k==='armor')&&c[k])return 'Already developed';
 }
 const [n,p,time]=price(c,k);
 if(c.nectar<n||c.protein<p)return c.nectar<n?'Need '+Math.ceil(n-c.nectar)+' more nectar':'Need '+Math.ceil(p-c.protein)+' more protein';
 if(!commit)return '';
 c.nectar-=n;c.protein-=p;
 const item={kind:k,left:time,time};
 if(raising)c.queue.push(item);else c.work=item;
 emit(g,'build',c.x,c.y,side);return ''
}
function set(a,act,t){
 a.order=act;a.target=t?.id||0;a.tx=t?.x??a.x;a.ty=t?.y??a.y;
 a.route=null;a.wait=0;a.foe=0;a.memory=0;
}
const validOrders=['move','guard','attack','forage','return','auto'];
function command(g,side,o){
 if(!o||typeof o!=='object'||g.won!==-1)return '';
 const c=g.cols[side];
 if(o.act==='buy'&&typeof o.kind==='string')return purchase(g,side,o.kind);
 if(o.act==='cancel'){
  const i=o.index;if(!Number.isInteger(i)||i<0||i>=c.queue.length)return '';
  const item=c.queue.splice(i,1)[0],[n,p]=price(c,item.kind);c.nectar+=n;c.protein+=p;return '';
 }
 if(o.act==='rally'&&Number.isFinite(o.x)&&Number.isFinite(o.y)){
  const p=free(o.x,o.y);c.rally=dist(p,c)<92?null:p;emit(g,'ping',p.x,p.y,side,'guard');return ''
 }
 if(!validOrders.includes(o.act)||!Array.isArray(o.ids)||o.ids.length>100||!Number.isFinite(o.x)||!Number.isFinite(o.y))return 'Choose a destination';
 const ants=g.units.filter(a=>a.side===side&&o.ids.includes(a.id)); if(!ants.length)return 'Select ants first';
 const pos=free(o.x,o.y);const food=g.food.find(f=>f.id===o.id&&f.stock>=1);
 const foe=g.units.find(a=>a.id===o.id&&a.side!==side)||g.cols.find(a=>a.id===o.id&&a.side!==side);
 if(o.act==='forage'&&!food)return 'Choose a food source';
 if(o.act==='forage'&&!ants.some(a=>a.kind==='worker'))return 'Select workers to gather food';
 if(o.act==='forage'&&food.type==='leaf'&&c.species!=='leaf')return 'Only leafcutters harvest these leaves';
 const N=ants.length;
 ants.forEach((a,i)=>{
  const p=2.4*i,rad=Math.sqrt(i)*24;
  const slot=free(pos.x+cos(p)*rad,pos.y+sin(p)*rad);
  switch(o.act){
   case 'auto':set(a,a.kind==='major'?'guard':'auto',c);break;
   case 'return':set(a,'return',c);break;
   case 'forage':set(a,a.kind==='worker'?'forage':'guard',food);break;
   case 'guard':set(a,'guard',pos);break;
   case 'attack':set(a,'attack',foe||slot);break;
   case 'move':set(a,'move',N===1?pos:slot);break;
  }
 });
 emit(g,'ping',o.act==='return'?c.x:pos.x,o.act==='return'?c.y:pos.y,side,o.act);
 return ''
}
function travel(a,t,speed,dt,range=4){
 const span=dist(a,t);
 if(span<=range){a.speed=0;return true}
 if(!a.route||hypot(a.rx-t.x,a.ry-t.y)>22||(a.lastPlan||0)<=0){
  const end=free(t.x,t.y);
  a.route=path(a,end);a.rx=t.x;a.ry=t.y;a.lastPlan=.9;
 }
 a.lastPlan-=dt;
 let p=vertices[a.route[0]]||t;
 if(a.route.length&&dist(a,p)<10){a.route.shift();p=vertices[a.route[0]]||t}
 const ang=atan2(p.y-a.y,p.x-a.x),turn=ang-a.angle;
 a.angle+=norm(atan2(sin(turn),cos(turn)),-dt*10,dt*10);
 const d=min(speed*dt,hypot(p.x-a.x,p.y-a.y));
 a.x+=cos(ang)*d;a.y+=sin(ang)*d;a.phase+=d*.24;a.speed=speed;
 return false
}
function closest(a,items,range,filter){
 let best=null;
 for(let b of items){if(abs(a.x-b.x)>range||abs(a.y-b.y)>range||!filter(b))continue;
 const d=dist(a,b);if(d<range){range=d;best=b}}
 return best
}
function chooseFood(g,a,c){
 let score=1e6,target;
 for(let f of g.food){
   if(f.stock<2||(f.type==='leaf'&&c.species!=='leaf'))continue;
   const competing=g.units.filter(b=>b.side===a.side&&b.kind==='worker'&&b.target===f.id).length;
   const need=f.type==='nectar'?c.nectar*.78:c.protein+(f.type==='leaf'?-70:0);
   const cost=dist(c,f)*.73+dist(a,f)*.27+competing*30+min(160,need*1.7)+(f.stock<8?140:0);
   if(cost<score){target=f;score=cost}
 }
 a.target=target?.id||0;return target;
}
function forage(g,a,c,v,dt){
 if(a.cargo){
  const store=closest(a,g.sites,dist(a,c),s=>s.side===a.side)||c;
  if(travel(a,store,v*.86,dt,store===c?44:30)){
   const value=a.cargo==='nectar'&&c.species==='weaver'?5:4;
   if(a.cargo==='leaf')c.storage+=6;
   else c[a.cargo]=min(999,c[a.cargo]+value);
   c.collected+=value;
   emit(g,'deposit',a.x,a.y,a.side,a.cargo);
   a.cargo='';if(a.order==='auto')a.target=0;
   a.wait=.22;
  }return
 }
 let f=g.food.find(f=>f.id===a.target);
 if(!f||f.stock<1){a.order='auto';f=chooseFood(g,a,c)}
 if(f&&travel(a,f,v,dt,35)){
    f.stock=max(0,f.stock-4);a.cargo=f.type;a.wait=.63;
 }
}
function enemyBrain(g){
 const c=g.cols[1],player=g.cols[0],d=g.difficulty;
 const m=count(g,1,'major'),workers=count(g,1,'worker');
 if(g.t>=g.ai){
  g.ai=g.t+[7.2,4.5,2.7][d]+random(g)*2;
  const endangered=g.units.some(a=>a.side!==1&&dist(c,a)<240);
  if(c.hp<c.max*.68)purchase(g,1,'repair');
  if(workers+c.queue.filter(q=>q.kind==='worker').length<9+d&&c.queue.length<3)purchase(g,1,'worker');
  else if(workers+m+c.queue.length>=c.cap-1)purchase(g,1,'expand');
  else if(c.queue.length<3)purchase(g,1,'major');
  if(!c.work&&c.protein>58&&c.nectar>66)purchase(g,1,c.power?'armor':'power');
  if(endangered)g.units.filter(a=>a.side===1&&a.kind==='major'&&dist(a,c)<700).forEach(a=>set(a,'guard',c));
  else if(g.t>24){
   let guards=g.units.filter(a=>a.side===1&&a.kind==='major'&&a.order==='guard'&&dist(a,c)<180);
   let site=closest(c,g.sites,4000,s=>s.side!==1);
   if(site&&guards.length>5)guards.slice(0,guards.length-4).forEach(a=>set(a,'guard',site));
  }
 }
 if(g.t<g.raid)return;
 g.raid=g.t+[95,74,55][d]+random(g)*10;
 let wave=g.units.filter(a=>a.side===1&&a.kind==='major');
 if(wave.length<4)return;
 const route=g.t<150&&d<2?g.food.filter(f=>dist(f,player)<400&&f.type==='nectar')[0]:null;
 for(let a of wave.slice(0,max(3,floor(wave.length*(.50+.12*d)))))set(a,'attack',route?{x:route.x,y:route.y}:player);
 emit(g,'danger',c.x,c.y,0,route?'Raiders headed for your nectar trail':'The rival colony is marching on your nest');
}

function manage(g,c,dt){
 const n=count(g,c.side),w=count(g,c.side,'worker');
 const use=(.14+.022*n)*(c.species==='army'?1.35:1);
 c.nectar=max(0,c.nectar-dt*use);
 if(c.storage>0){let used=min(c.storage,dt*2.1);c.storage-=used;c.protein=min(999,c.protein+used*.81);c.nectar=min(999,c.nectar+used*.28)}
 if(!c.nectar){
  if(!c.hungry)emit(g,'danger',c.x,c.y,c.side,'Starving! Find nectar to save your queen');
  c.hungry+=dt;c.hp=max(0,c.hp-3.5*dt);
 }else c.hungry=0;
 if(c.work&& (c.work.left-=dt*(w>0?1:.33))<=0){
   const k=c.work.kind;
   if(k==='expand'){c.level++;c.max+=95;c.hp+=95;c.cap+=15}
   if(k==='armor'){c.armor=true;for(let a of g.units)if(a.side===c.side){a.hp+=12;a.max+=12}}
   if(k==='power')c.power=true;
   if(k==='repair')c.hp=min(c.hp+215,c.max);
   emit(g,'hatch',c.x,c.y,c.side,({expand:'Nest expanded',armor:'Thicker armor developed',power:'Stronger mandibles developed',repair:'Nest repaired'})[k]);
   c.work=null;
 }
 if(c.queue.length&&c.nectar>0&&(c.queue[0].left-=dt*(1+(c.level-1)*.18))<=0){
   let k=c.queue.shift().kind;
   let a=ant(g,c.side,k,c.x,c.y,k==='worker'?'auto':'guard');a.tx=c.x;a.ty=c.y;if(k==='major'&&c.rally)set(a,'guard',c.rally);c.born++;
   emit(g,'hatch',c.x,c.y,c.side,k);
 }
 if(n===0&&!c.queue.length&&(c.nectar<8||c.protein<4))c.hp=max(0,c.hp-9*dt);
}
function fight(g,a,b,v,dt){
 const wild=a.side===2,nest=b.species!=null;
 const range=nest?76:wild||b.side===2?36:25;
 if(dist(a,b)>range){travel(a,b,v,dt,range-2);return}
 a.angle=atan2(b.y-a.y,b.x-a.x);a.speed=0;
 if(a.cd>0)return;
 a.cd=(wild?.91:a.kind==='major'?.72:.94)+random(g)*.12;a.atk=1;
 const c=g.cols[a.side];
 let damage=wild?(a.kind==='spider'?13:9):(a.kind==='major'?8.6:2.5);
 if(c?.power)damage*=1.3;
 if(c?.species==='fire'&&a.kind==='major'&&g.units.some(f=>a!==f&&a.side===f.side&&dist(a,f)<63))damage*=1.35;
 if(nest)damage*=.7;
 b.hp=max(0,b.hp-damage);
 if(nest&&g.t-b.alarm>8){b.alarm=g.t;emit(g,'danger',b.x,b.y,b.side,'Your queen is under attack!')}
 if(!b.hp&&!nest){
   if(c){c.kills++;if(c.species==='army'){c.nectar=min(999,c.nectar+3);c.protein=min(999,c.protein+7)}}
   if(b.side===2){node(g,'protein',b.x,b.y,52);emit(g,'slain',b.x,b.y,a.side,'Predator defeated · fresh protein')}
   else g.cols[b.side].lost++;
   emit(g,'death',b.x,b.y,b.side,b.kind);
 }
}
function behave(g,a,dt){
 if(a.hp<=0)return;
 const wild=a.side===2,c=g.cols[a.side],worker=a.kind==='worker',major=a.kind==='major',o=a.order;
 const v=(wild?(a.kind==='spider'?76:43):worker?76:65)*(c?.species==='army'?1.18:1)*(g.rain?.82:1);
 a.cd-=dt;a.atk=max(0,a.atk-dt*3.4);a.speed=0;
 if(a.wait>0){a.wait-=dt;return}
 const anchor={x:a.tx,y:a.ty};
 const home=c&&(dist(a,c)<160||g.sites.some(s=>s.side===a.side&&dist(a,s)<110));
 if(home&&a.hp<a.max&&a.cd<-.5)a.hp=min(a.max,a.hp+dt*(c.species==='weaver'?2.8:1.05));
 if(o==='return'){
   if(travel(a,c,v*1.12,dt,72))set(a,worker?'auto':'guard',c);return
 }
 const guard=o==='guard',canFight=wild||o==='attack'||guard||major;
 let prey;
 if(o!=='move'){
   let reach=wild?172:canFight?126:22;
   if(guard&&dist(a,anchor)>200)reach=33;
   prey=closest(a,g.units,reach,b=>b.side!==a.side&&b.hp>0);
   if(wild&&!prey&&a.kind==='beetle'&&!(a.fed>g.t)){
     const nest=closest(a,g.cols,130,n=>n.hp>0);
     if(nest&&dist(nest,a)<77){
       nest.protein=max(0,nest.protein-14);nest.hp=max(0,nest.hp-30);
       a.fed=g.t+34;a.tx=W/2;a.ty=H*.79;a.roam=22;
       emit(g,'danger',nest.x,nest.y,nest.side,'A ground beetle broke into your food stores');
       return
     }
     if(nest)prey=nest;
   }
   if(!prey&&o==='attack'){
     const enemy=g.cols[1-a.side];if(dist(a,enemy)<143)prey=enemy;
     if(!prey&&a.target)prey=g.units.find(b=>b.id===a.target&&b.hp>0&&b.side!==a.side);
   }
 }
 if(prey){fight(g,a,prey,v,dt);return}
 if(wild){
   if((a.roam-=dt)<=0||dist(a,anchor)<12){
    a.roam=6+random(g)*8;
    const p=free(330+random(g)*(W-660),200+random(g)*(H-400));a.tx=p.x;a.ty=p.y;
   }else travel(a,anchor,v*.52,dt,10);
   return
 }
 if(worker&&(o==='auto'||o==='forage')){forage(g,a,c,v,dt);return}
 if(guard){
   const base=a.tx===c.x&&a.ty===c.y;
   const rad=base?120:33+(a.id%4)*10,phase=a.id*2.4+g.t*(base?.13:.2);
   const p=free(a.tx+cos(phase)*rad,a.ty+sin(phase)*rad*.86);
   travel(a,p,v*.81,dt,7);return
 }
 if(travel(a,anchor,v,dt,14))set(a,'guard',anchor)
}
function separate(g){
 const us=g.units;
 for(let i=0;i<us.length;i++){
   const a=us[i];
   for(let j=i+1;j<us.length;j++){
    const b=us[j],x=a.x-b.x,y=a.y-b.y;
    if(abs(x)>36||abs(y)>36)continue;
    const desired=(a.side===2||b.side===2)?32:(a.kind==='worker'&&b.kind==='worker'?18:23);
    const d=hypot(x,y);if(d>=desired)continue;
    const f=(desired-d)*.32/(d||1),dx=d?x*f:.55,dy=d?y*f:.41;
    a.x+=dx;a.y+=dy;b.x-=dx;b.y-=dy;
   }
   const p=free(a.x,a.y);a.x=p.x;a.y=p.y;
 }
}
function step(g,dt=1/30){
 if(g.won!==-1)return;
 g.t+=dt;
 const time=g.t%day;
 g.daylight=1-norm(min((time-102)/19,(170-time)/16),0,1);
 const wet=time>76&&time<94;
 if(wet&&!g.rain)emit(g,'weather',0,0,-1,'Rain slows movement and refills flowers');
 g.rain=wet;
 for(const f of g.food)f.stock=min(f.cap,f.stock+dt*f.refill*(wet?3:1));
 if(g.t>=g.wild){
  g.wild=g.t+52+random(g)*26;
  if(count(g,2)<4){
   let s=g.pvp?(random(g)<.5?0:1):floor(g.t/70)%2;
   let p=rot(215,random(g)<.5?218:1270,s);
   let a=spawn(g,random(g)<.6?'spider':'beetle',p.x,p.y);
   a.tx=g.cols[s].x;a.ty=g.cols[s].y;a.roam=20;
   emit(g,'danger',p.x,p.y,s,a.kind==='spider'?'A hunting spider is closing in':'A ground beetle is hunting your workers');
  }
 }
 if(!g.pvp)enemyBrain(g);
 for(let c of g.cols)manage(g,c,dt);
 for(let a of g.units)behave(g,a,dt);
 g.units=g.units.filter(a=>a.hp>0);
 separate(g);
 for(let s of g.sites){
  let n=[0,0];for(let a of g.units)if(a.side!==2&&dist(a,s)<118)n[a.side]+=a.kind==='major'?1:.55;
  if(n[0]===n[1])continue;
  const side=n[0]>n[1]?0:1,sign=side===0?1:-1;
  s.control=norm(s.control+sign*dt*(g.cols[side].species==='weaver'?1.65:1)*min(22,6+abs(n[0]-n[1])*2.7),-100,100);
  if(s.side>=0&&s.side!==side&&sign*s.control>=0){emit(g,'danger',s.x,s.y,s.side,'Outpost lost');s.side=-1}
  if(sign*s.control===100&&s.side!==side){s.side=side;emit(g,'claim',s.x,s.y,side,'Outpost claimed · workers can deliver here')}
 }
 for(let c of g.cols){
   let all=g.sites.every(s=>s.side===c.side);c.held=all?c.held+dt:0;
   if(c.hp<=0||c.held>=35){g.won=c.hp<=0?1-c.side:c.side;g.why=c.hp<=0?'queen':'territory';break}
 }
}
return {W,H,day,init,step,price,purchase,command,dist,count,species,obstacles,free,path,vertices};
})();
