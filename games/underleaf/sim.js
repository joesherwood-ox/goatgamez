'use strict';
const kinds=['Nectar','Insects','Water'], dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const choose=list=>list[Math.floor(Math.random()*list.length)];
function move(a,p,s){
  let d=dist(a,p);
  if(d<.01)return true;
  a.dir=Math.atan2(p.y-a.y,p.x-a.x);
  let f=Math.min(1,s/d);
  a.x+=(p.x-a.x)*f;a.y+=(p.y-a.y)*f;
  return d<=s;
}
function colony(x){
  return {x,y:210,hp:100,ants:[],brood:[4,10,17,25].map(age=>({age,major:false})),stock:[16,12,15],
    cap:30,space:26,rooms:[],job:null,order:'Guard',diet:.22,priority:'auto',flag:null,
    egg:0,alarm:null,short:0,credit:0,raidUntil:0,nextRaid:100};
}
function hatch(c,major){
  c.ants.push({x:c.x,y:c.y,dir:Math.random()*6.28,major,hp:major?13:4,age:0,role:'idle',cargo:null,target:null});
}
function startDig(c,type){
  if(c.job||c.rooms.length>=5||c.ants.filter(a=>!a.major).length<4||type==='gate'&&c.rooms.includes(type))return;
  c.job={type,work:0};
}
function game(){
  const colonies=[colony(116),colony(784)], patches=[];
  for(const c of colonies)for(let i=0;i<14;i++)hatch(c,i<3);
  function patch(x,y,k,n){patches.push({x,y,k,n,scent:[0,0]})}
  for(let x of [1,-1]){
    const px=v=>450+x*v;
    patch(px(260),102,0,23);patch(px(290),336,2,21);patch(px(151),247,1,16);
  }
  patch(446,76,2,32);patch(479,325,0,38);patch(399,184,1,30);
  return {colonies,patches,t:0,event:'Your scouts are searching. Tap a supply to guide them.',end:null,season:0};
}
function forage(a,c,g,i,dt){
  if(a.cargo!==null){
    const p=a.cargo;
    if(move(a,c,43*dt)){
      c.stock[p.k]=Math.min(c.cap,c.stock[p.k]+1);
      p.scent[i]=Math.min(6,p.scent[i]+1.7);
      a.cargo=null;a.target=null;a.role='idle';
    }
    return;
  }
  let p=g.patches.find(p=>p.n>=1&&dist(a,p)<35&&c.stock[p.k]<c.cap-.5);
  if(p){
    if(move(a,p,53*dt)){p.n--;a.cargo=p;a.target=null}
    return;
  }
  if(!a.target){
    // Recruit only to routes reported by successful returning nestmates.
    let best=0;
    if(dist(a,c)<40&&Math.random()<.88)for(let r of g.patches){
      let need=Math.max(0,1-c.stock[r.k]/c.cap);
      let score=r.scent[i]*need**2*(kinds[r.k]===c.priority?5:1)*(1+Math.random()*2)/dist(c,r);
      if(score>best&&r.scent[i]>.05){best=score;a.target=r}
    }
    if(c.flag&&Math.random()<.64&&dist(a,c)<40)a.target=c.flag;
    if(!a.target&&dist(a,c)<40&&c.priority!=='auto'&&Math.random()<.45)a.target=choose(g.patches.filter(p=>kinds[p.k]===c.priority&&p.n>=1));
    if(!a.target)a.target={x:Math.max(42,Math.min(858,c.x+(i?-1:1)*(Math.random()*560-90))),y:45+Math.random()*325};
  }
  if(move(a,a.target,52*dt)){
    if(a.target.scent)a.target.scent[i]*=.4;
    a.target=dist(a,c)>60?c:null;
    if(dist(a,c)<1)a.role='idle';
  }
}
function economy(c,g,i,dt){
  const n=c.ants.length, minors=c.ants.filter(a=>!a.major), majors=n-minors.length;
  if(i){
    if(!c.job&&c.rooms.length<5)startDig(c,n+c.brood.length>=c.space-5?'room':!c.rooms.includes('gate')?'gate':c.cap<46?'store':'room');
    if(g.t>=c.nextRaid&&majors>=4){c.raidUntil=g.t+39;c.nextRaid=g.t+84;g.event='Coral majors are marching toward your entrance.'}
    c.order=c.raidUntil>g.t?'Raid':c.alarm||g.t<72?'Guard':'Patrol';
    c.diet=majors<n*.32?.48:.15;
  }
  let nurses=0,diggers=0;
  // Young minors tend the brood before taking riskier outside work.
  minors.reverse();
  for(let a of minors){
    if(a.cargo||dist(a,c)>20)continue;
    a.role=nurses<Math.min(Math.ceil(c.brood.length/4),minors.length-1)?'nurse':
      c.job&&diggers<Math.min(2,minors.length-nurses-1)?'dig':'forage';
    if(a.role!=='forage')a.target=null;
    if(a.role==='nurse')nurses++;
    if(a.role==='dig')diggers++;
  }
  c.nurses=nurses;c.diggers=diggers;
  const cost=n+.65*majors+3+diggers;
  c.stock[0]=Math.max(0,c.stock[0]-cost*.008*dt);
  c.stock[2]=Math.max(0,c.stock[2]-cost*(g.season===1?.012:.006)*dt);
  if(!c.stock[0]||!c.stock[2]){
    c.hp=Math.max(0,c.hp-dt*1.05);c.short+=dt;
    if(c.short>=6){c.short=0;if(n)choose(c.ants).hp=0}
    return;
  }
  c.short=0;
  if(c.job){
    c.job.work+=dt*diggers;
    if(c.job.work>=34){
      let type=c.job.type;c.rooms.push(type);c.job=null;
      if(type==='room')c.space+=12;
      if(type==='store')c.cap+=16;
      if(!i)g.event='Excavation complete. '+({room:'The nursery has 12 more spaces.',store:'The larder holds 16 more of each supply.',gate:'The narrow entrance reduces raid damage.'})[type];
    }
  }
  c.egg+=dt;
  if(c.egg>=4&&n+c.brood.length<c.space&&c.stock[0]>=1&&c.stock[1]>=.4){
    c.egg=0;c.stock[0]-=.5;c.stock[1]-=.4;c.brood.push({age:0,major:null});
  }
  let care=Math.min(1,nurses*4/Math.max(1,c.brood.length));
  for(let b of c.brood){
    if(b.age>=8&&b.major===null){c.credit+=c.diet;b.major=c.credit>=1;if(b.major)c.credit--}
    if(b.age>=8&&b.age<22){
      let protein=dt*care*(b.major?.17:.07);
      if(c.stock[1]<protein)continue;
      c.stock[1]-=protein;
    }
    b.age+=dt*care;
    if(b.age>=(b.major?40:32))hatch(c,b.major);
  }
  c.brood=c.brood.filter(b=>b.age<(b.major?40:32));
}
function step(g,dt){
  if(g.end)return;
  g.t+=dt;
  const phase=Math.floor(g.t/55)%3;
  if(phase!==g.season){
    g.season=phase;
    if(phase===0)for(let p of g.patches)if(p.k===2)p.n=Math.min(32,p.n+9);
    if(phase===2){
      for(let p of g.patches)if(p.k===2)p.n=Math.min(32,p.n+21);
      g.event='Rain refilled the pools. Fresh scent washes away faster.';
    }
    // New insect falls and flowering plants shift competition toward the middle.
    for(let k of [0,1]){
      let p=choose(g.patches.filter(p=>p.k===k&&p.n<1));
      if(p)g.patches[g.patches.indexOf(p)]={x:280+Math.random()*340,y:k?110+Math.random()*75:265+Math.random()*72,k,n:26,scent:[0,0]}
    }
  }
  for(let p of g.patches){
    for(let i of [0,1])p.scent[i]*=Math.exp(-dt*(phase===2?.16:.065));
    if(phase===1&&p.k===2)p.n=Math.max(0,p.n-.035*dt);
  }
  for(let [i,c] of g.colonies.entries()){
    let foe=g.colonies[1-i];
    c.alarm=foe.ants.find(a=>dist(a,c)<126);
    economy(c,g,i,dt);
  }
  // Resolve contact damage together so neither side attacks first.
  for(let [i,c] of g.colonies.entries()){
    let foe=g.colonies[1-i];
    for(let a of c.ants){
      a.age+=dt;a.fight=false;
      if(a.age>320+(a.major?60:0))a.hp=0;
      if(a.role==='dig'||a.role==='nurse'){move(a,c,45*dt);continue}
      let near=a.major?46:12,target;
      for(let b of foe.ants){
        if(b.role==='dig'||b.role==='nurse')continue;
        let dx=a.x-b.x,dy=a.y-b.y;
        if(dx*dx+dy*dy<near*near){near=Math.hypot(dx,dy);target=b}
      }
      if(target&&(!a.cargo||near<8)){
        if(near>8)move(a,target,55*dt);
        else{target.hp-=(a.major?3:1)*dt*(dist(a,c)<65?1.25:1);a.fight=true}
      }else if(!a.major)forage(a,c,g,i,dt);
      else if(c.order==='Raid'){
        if(move(a,foe,39*dt)){foe.hp=Math.max(0,foe.hp-dt*(foe.rooms.includes('gate')?.72:1.5));a.fight=true}
      }else{
        let base=c.order==='Guard'?c:c.flag||{x:i?556:344,y:210};
        if(c.alarm)move(a,c.alarm,55*dt);
        else {
          if(!a.post||dist(a.post,base)>85||move(a,a.post,35*dt)){
            let angle=Math.random()*6.28,r=c.order==='Guard'?34:72;
            a.post={x:base.x+r*Math.cos(angle),y:Math.max(30,Math.min(390,base.y+r*Math.sin(angle)))};
          }
        }
      }
    }
  }
  for(let c of g.colonies){
    c.ants=c.ants.filter(a=>a.hp>0);
    if(!c.ants.some(a=>!a.major))c.hp=Math.max(0,c.hp-dt*2);
  }
  let [home,rival]=g.colonies;
  if(!home.hp||!rival.hp)g.end=!home.hp&&!rival.hp?'Both colonies fell':home.hp?'Amber prevails':'Amber fell';
}
