'use strict';
const $=id=>document.getElementById(id), canvas=document.querySelector('canvas'),dialog=document.querySelector('dialog');
let g=game(),rate=1,trails=true,ctx=canvas.getContext('2d');
ctx.scale(2,2);
const colors=['#ffbd4b','#ff715b'],supply=['#ffcf55','#c8ed83','#70dfff'];
function oval(x,y,w,h,color,r=0){
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,w,h,r,0,Math.PI*2);ctx.fill();
}
function line(x,y,u,v,color,w=1){
  ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
}
function label(x,y,text,color='#fff4da',size=13){
  ctx.fillStyle=color;ctx.font='bold '+size+'px system-ui';ctx.textAlign='center';ctx.fillText(text,x,y);
}
function leaf(x,y,s,r,c){
  ctx.save();ctx.translate(x,y);ctx.rotate(r);ctx.scale(s,s);
  ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(15,-31,56,-23,85,0);
  ctx.bezierCurveTo(51,21,20,26,0,0);ctx.fill();
  line(-6,0,80,0,'#d9f7a744',1.6);
  for(let n=10;n<64;n+=10)for(let sign of [-1,1])line(n,0,n+12,sign*(16-n*.11),'#efffc52b');
  ctx.restore();
}
function ant(x,y,r,c,size,major,queen=false,phase=0){
  ctx.save();ctx.translate(x,y);ctx.rotate(r);ctx.scale(size,size);
  const ink='#211810';
  oval(-1,1.6,8,3,'#120d0c66');
  for(let j of [-1,1]){
    for(let k=-1;k<=1;k++){
      let t=k*3+j*Math.sin(phase+k*2)*.9;
      line(0,0,t,j*3,ink,1.1);line(t,j*3,t+k*2-1,j*5,ink,.85);
    }
    line(5,0,7,j*3,ink,.85);line(7,j*3,10,j*3.6,ink,.7);
  }
  for(let [u,w,h] of [[queen?-6:-4.8,queen?6:3.6,queen?4.3:2.65],[0,2.1,1.9],[4.3,major?3.8:2.5,major?3.7:2.2]]){
    oval(u,0,w+.6,h+.6,ink);oval(u,0,w,h,c);oval(u-.4,-h*.42,w*.6,h*.27,'#fff7c477');
  }
  oval(5,-1.2,.55,.55,ink);oval(5,1.2,.55,.55,ink);
  ctx.restore();
}
const soil=document.createElement('canvas');soil.width=1800;soil.height=1120;
function terrain(){
  let main=ctx;ctx=soil.getContext('2d');ctx.scale(2,2);
  let seed=847;
  function rand(){seed=seed*16807%2147483647;return seed/2147483647}
  const grad=ctx.createRadialGradient(450,192,10,450,192,520);
  grad.addColorStop(0,'#ae8852');grad.addColorStop(.65,'#876542');grad.addColorStop(1,'#3f482b');
  ctx.fillStyle=grad;ctx.fillRect(0,0,900,420);
  for(let n=0;n<16500;n++){
    let x=rand()*900,y=rand()*420,s=rand()**6*5+.45;
    oval(x,y,s,s*.63,n%2?'#281e161f':'#ffebae21',rand()*4);
  }
  for(let n=0;n<56;n++){
    let x=rand()*900,y=rand()*420,r=rand()*8+2;
    oval(x+1,y+3,r,r*.66,'#311e1977');oval(x,y,r,r*.67,'#70604c');oval(x-1,y-2,r*.85,r*.4,'#94836a');
  }
  for(let [x,y,s,r] of [[300,315,.8,2],[560,145,.65,-.7],[62,112,.7,-.5],[704,287,.56,.9],[342,122,.48,2.8],[484,240,.55,.4]])leaf(x,y,s,r,'#724a26');
  for(let n=0;n<250;n++){
    let x=rand()*900,y=n%2?426:-5;
    if(n<65){x=n%2?905:-5;y=rand()*416}
    leaf(x,y,.28+rand()*.91,rand()*6.28,['#243a25','#445e2b','#567433','#304f2f','#668337'][n%5]);
  }
  ctx.fillStyle='#39291f';ctx.fillRect(0,420,900,140);
  for(let n=0;n<3000;n++)oval(rand()*900,420+rand()*140,rand()*3,1,'#e4bd8120');
  for(let x of [116,784]){
    for(let r of [21,15,10])oval(x,210,r*1.8,r*1.16,r===21?'#5f3d25':r===15?'#b58750':'#201912');
    for(let n=0;n<80;n++){let a=6.28*rand(),d=19+rand()*16;oval(x+d*Math.cos(a),210+d*.68*Math.sin(a),rand()*3,2,n%2?'#c3965b':'#775031')}
  }
  ctx=main;
}
function draw(){
  ctx.drawImage(soil,0,0,900,560);
  ctx.save();ctx.beginPath();ctx.rect(0,0,900,420);ctx.clip();
  if(trails)for(let [i,c] of g.colonies.entries())for(let p of g.patches){
    let h=p.scent[i];if(h<.05)continue;
    ctx.globalAlpha=Math.min(.86,h*.32);
    ctx.setLineDash([5,5]);line(c.x,c.y,p.x,p.y,colors[i],3);ctx.setLineDash([]);ctx.globalAlpha=1;
  }
  for(let p of g.patches){
    let {x,y,k,n}=p;
    if(n<1){oval(x,y,12,6,'#33251e77');continue}
    oval(x,y,19,16,'#21190fa8');
    if(k===0){
      for(let a=0;a<6;a++)oval(x+10*Math.cos(a*1.047),y+10*Math.sin(a*1.047),7,4,'#ffda70',a*1.047);
      oval(x,y,8,8,'#cb7119');oval(x-2,y-2,4,3,'#ffe498');
    }else if(k===1){
      for(let j of [-1,1])for(let k=-1;k<2;k++)line(x+k*4,y,x+k*7,y+j*11,'#262717',2);
      oval(x,y,12,8,'#96b83f');oval(x+9,y,5,6,'#385027');line(x-11,y,x+6,y,'#365222',2);oval(x-3,y-4,5,1.6,'#eaffaa');
    }else{
      oval(x,y,18,13,'#327a97');oval(x,y-2,16,10,supply[k]);oval(x-5,y-6,6,2,'#eafffd',-.4);
    }
    let mobile=canvas.clientWidth<600;
    oval(x+19,y-14,mobile?22:15,mobile?18:13,'#14221df5');label(x+19,y-(mobile?6:9),Math.floor(n),'#fff4da',mobile?22:14);
  }
  for(let [i,c] of g.colonies.entries()){
    let x=c.x;

    for(let a of c.ants){
      if(['dig','nurse'].includes(a.role))continue;
      if(a.fight)oval(a.x,a.y,11,11,'#ffed9766');
      ant(a.x,a.y,a.dir,colors[i],a.major?1.54:1.05,a.major,false,g.t*23+a.age);
      if(a.cargo)oval(a.x+7*Math.cos(a.dir),a.y+7*Math.sin(a.dir),3.5,3.5,supply[a.cargo.k]);
    }
    ctx.fillStyle='#16211dea';ctx.beginPath();ctx.roundRect(x-53,131,106,26,13);ctx.fill();
    label(x,149,(i?'CORAL':'AMBER')+'  '+Math.ceil(c.hp)+'%',colors[i]);
    if(c.flag){
      let {x,y}=c.flag;line(x,y,x,y-34,'#fff7c0',3);
      ctx.fillStyle='#ffcc59';ctx.beginPath();ctx.moveTo(x,y-34);ctx.lineTo(x+25,y-26);ctx.lineTo(x,y-19);ctx.fill();
      oval(x,y,5,3,'#ffce63');
    }
  }
  ctx.restore();
  let c=g.colonies[0];
  ctx.lineCap='round';
  let caves=[[116,492],[235,506],...c.rooms.map((_,i)=>[351+i*118,i%2?509:483])];
  line(116,420,116,492,'#1d1715',c.rooms.includes('gate')?10:20);
  for(let i=1;i<caves.length;i++)line(...caves[i-1],...caves[i],'#1d1715',16);
  if(c.job){let [x,y]=caves.at(-1);line(x,y,x+118*c.job.work/34,y,'#1d1715',14)}
  for(let [j,[x,y]] of caves.entries()){
    oval(x,y,48,28,'#1d1715');
    let name=['QUEEN','BROOD',...c.rooms.map(t=>({gate:'GUARD',room:'NURSERY',store:'LARDER'})[t])][j];
    if(!j)ant(x,y,.16,colors[0],3.1,false,true,g.t*2);
    else if(name==='BROOD'||name==='NURSERY'){
      let group=j===1?0:c.rooms.slice(0,j-1).filter(t=>t==='room').length;
      let total=1+c.rooms.filter(t=>t==='room').length;
      c.brood.filter((b,k)=>k%total===group).slice(0,16).forEach((b,k)=>oval(x-24+k%6*9,y-9+Math.floor(k/6)*9,3,b.age<8?2:4,b.age<22?'#fff7ce':'#cf995c',.36));
      if(j===1)for(let i=0;i<c.nurses;i++)ant(x-34+i*23,y-15,1.1,colors[0],.88,false,false,g.t*8);
    }else if(name==='LARDER'){for(let k=0;k<3;k++)oval(x-19+k*19,y,Math.min(9,c.stock[k]/3),7,supply[k])}
    else ant(x,y,0,colors[0],2,true);
    label(x,549,name,'#debf92',11);
  }
  if(c.job)for(let i=0;i<c.diggers;i++)ant(caves.at(-1)[0]+118*c.job.work/34,caves.at(-1)[1]+i*9,0,colors[0],1,false,false,g.t*18);
  label(58,441,'NEST SECTION','#e3bb89',11);
  if(!rate||g.end){ctx.fillStyle='#102019cc';ctx.fillRect(0,184,900,55);label(450,220,g.end||'PAUSED', '#ffdf91',24)}
}
function ui(){
  let [c,f]=g.colonies,majors=c.ants.filter(a=>a.major).length;
  $('time').textContent='Day '+(1+Math.floor(g.t/165))+'  ·  '+Math.floor(g.t/60)+':'+String(Math.floor(g.t%60)).padStart(2,'0');
  $('weather').textContent=['Morning dew','Dry heat','Rain'][g.season]+' · '+Math.ceil(55-g.t%55)+'s';
  $('enemy').textContent='Coral · '+f.ants.length+' ants';
  $('queen').textContent='Queen '+Math.ceil(c.hp)+'%';
  $('stats').innerHTML=[...kinds,'Workers','Majors','Nursing'].map((k,i)=>'<div>'+k+'<b style="color:'+(supply[i]||'#fff4dc')+'">'+(i<3?(c.stock[i]<1&&c.stock[i]>0?'<1':Math.floor(c.stock[i])):[c.ants.length-majors,majors,c.nurses||0][i-3])+'</b></div>').join('');
  let eggs=c.brood.filter(b=>b.age<8).length,larvae=c.brood.filter(b=>b.age>=8&&b.age<22).length;
  $('brood').textContent='Eggs '+eggs+' · Larvae '+larvae+' · Pupae '+(c.brood.length-eggs-larvae);
  let used=c.ants.length+c.brood.length;
  $('space').textContent=used+'/'+c.space+' spaces · '+c.cap+' per supply';
  $('dig').disabled=!!c.job||c.rooms.length>=5||c.ants.length-majors<4||$('build').value==='gate'&&c.rooms.includes('gate');
  $('build').disabled=!!c.job||c.rooms.length>=5;
  $('dig').textContent=c.job?'Digging '+Math.floor(c.job.work/34*100)+'% · '+c.diggers+' workers':c.rooms.length>=5?'Nest fully expanded':c.ants.length-majors<4?'Need 4 workers':$('dig').disabled?'Entrance fortified':'Excavate with 2 workers';
  $('hint').textContent=({Guard:'Majors stay near the entrance.',Patrol:'Majors protect the rally point or midfield.',Raid:'Majors attack Coral. Your nest is exposed.'})[c.order];
  $('clear').hidden=!c.flag;
  $('news').textContent=g.end||(!c.stock[2]?'Dehydration! Rally at a pool and prioritize water.':!c.stock[0]?'Starvation! Rally at a flower and prioritize nectar.':c.alarm?'Intruders near Amber! Guard your entrance.':c.stock[2]<4?'Water low. Tap a blue pool to direct scouts.':c.stock[0]<4?'Nectar low. Tap a flower to direct scouts.':c.stock[1]<1?'Larvae need protein. Focus on green insects.':used>=c.space?'Nest full. Excavate a nursery to resume laying.':g.event);
  for(let b of document.querySelectorAll('[data-rate]'))b.setAttribute('aria-pressed',+b.dataset.rate===rate);
  for(let b of document.querySelectorAll('[data-order]'))b.setAttribute('aria-pressed',b.dataset.order===c.order);
}
function modal(title,body,end=false){
  dialog.querySelector('h2').textContent=title;$('copy').innerHTML=body;
  $('close').hidden=end;$('again').hidden=title==='Field guide';dialog.showModal();
}
$('guide').onclick=()=>modal('Field guide',`
<p><b>You are Amber, on the left.</b> Keep your queen alive until Coral loses theirs. Start by tapping a yellow flower, a blue pool or a green insect. Scouts investigate the flag. Clear it when the patch runs out.</p>
<p><b>Follow the dots.</b> Successful workers recruit nestmates to their routes. Scent fades faster in rain. Priority favors one supply. Nectar fuels adults, water limits heat stress and insects feed larvae. Dry heat doubles water use. Rain refills pools.</p>
<p><b>Grow underground.</b> Nurses tend eggs, larvae and pupae. Majors need more protein and time. Your choice affects new larvae. Digging takes workers away from foraging. Choose up to five chambers. A narrow entrance halves queen damage from raids.</p>
<p><b>Fight for access.</b> Guard intercepts threats. Patrol escorts scouts near your flag. Raid sends all majors into enemy territory. Outnumber isolated defenders. Losing every minor worker leaves the queen without care.</p>
<p>This simplified model takes inspiration from big-headed ants (Pheidole). Time, caste ratios, weather and combat are compressed for play. Use Space to pause.</p>`);
$('reset').onclick=()=>modal('Start over?','<p>This ends the current colony and starts a fresh match.</p>');
$('close').onclick=()=>dialog.close();
$('again').onclick=()=>{
  dialog.close();g=game();rate=1;$('priority').value='auto';$('diet').selectedIndex=1;$('build').selectedIndex=0;ui();draw();
};
dialog.oncancel=e=>{if(g.end)e.preventDefault()};
$('speed').onclick=e=>{if(e.target.dataset.rate!==undefined){rate=+e.target.dataset.rate;ui();draw()}};
$('tools').onclick=e=>{if(e.target.dataset.order){g.colonies[0].order=e.target.dataset.order;ui()}};
$('dig').onclick=()=>{startDig(g.colonies[0],$('build').value);ui()};
$('build').onchange=ui;
$('priority').onchange=e=>g.colonies[0].priority=e.target.value;
$('diet').onchange=e=>g.colonies[0].diet=+e.target.value;
$('clear').onclick=()=>{g.colonies[0].flag=null;g.event='Scouts are roaming freely.';ui();draw()};
$('trails').onclick=()=>{$('trails').setAttribute('aria-pressed',trails=!trails);draw()};
canvas.onclick=e=>{
  let r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*900/r.width,y=(e.clientY-r.top)*560/r.height;
  if(y>=420)return;
  let p=g.patches.find(p=>dist(p,{x,y})<32&&p.n>=1);
  g.colonies[0].flag=p?{x:p.x,y:p.y}:{x,y};
  g.event=p?'Scouts rallied to '+kinds[p.k].toLowerCase()+'. Clear the flag when depleted.':'Scouts and patrols will investigate the flag.';
  ui();draw();
};
document.addEventListener('keydown',e=>{
  if(e.code==='Space'&&!dialog.open&&!e.repeat&&e.target.tagName!=='SELECT'&&!(e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))){
    e.preventDefault();rate=rate?0:1;ui();draw();
  }
});
let last=performance.now(),acc=0,refresh=0;
function frame(now){
  let delta=Math.min(.2,(now-last)/1000);last=now;
  if(!document.hidden&&!dialog.open&&rate&&!g.end){
    acc+=delta*rate;
    if(acc>=.05){
      while(acc>=.05){step(g,.05);acc-=.05}
      draw();
      if(now-refresh>220||g.end){ui();refresh=now}
      if(g.end){
        let c=g.colonies[g.colonies[0].hp?1:0];
        let cause=!c.ants.some(a=>!a.major)?'lost all minor workers':!c.stock[2]?'ran out of water':!c.stock[0]?'ran out of nectar':'fell to a raid';
        modal(g.end,'<p>'+(c===g.colonies[0]?'Amber':'Coral')+' '+cause+' after '+Math.floor(g.t)+' seconds.</p><p>Your colony finished with '+g.colonies[0].ants.length+' ants and '+g.colonies[0].rooms.length+' nest expansion'+(g.colonies[0].rooms.length===1?'':'s')+'.</p>',true);
      }
    }
  }
  requestAnimationFrame(frame);
}
terrain();ui();draw();requestAnimationFrame(frame);
