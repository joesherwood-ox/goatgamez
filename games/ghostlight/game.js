"use strict";
const ways={left:-1,right:1,up:-7,down:7};
function slide(room,pos,mask,dir){
 let p=pos,d=ways[dir];
 while(true){
  const next=p+d;
  if(next<0||next>=49||(Math.abs(d)===1&&Math.floor(p/7)!==Math.floor(next/7))||room.blocks.includes(next))break;
  p=next;if(room.gates?.includes(p)){return [room.gates[1-room.gates.indexOf(p)],mask,p]}let k=room.lights.indexOf(p);if(k!==-1)mask|=1<<k
 }
 return [p,mask]
}
function solve(r,p=r.start,m=0){
 let q=[[p,m,[]]],seen=new Set([p+m*49]);
 for(let [pos,mask,moves] of q){
  if(mask===(1<<r.lights.length)-1&&pos===r.end)return moves;
  for(let dir in ways){
   let [n,f]=slide(r,pos,mask,dir);
   if(!seen.has(n+f*49)){seen.add(n+f*49);q.push([n,f,moves.concat(dir)])}
  }
 }
 return null
}
const rooms=[{"start":42,"lights":[21,4],"blocks":[9,10,12,16,19,25,29,31,33,38,39],"end":6},{"start":47,"end":0,"blocks":[16,36,29,25,22,32,37,26,10],"lights":[14,4]},{"start":46,"end":3,"blocks":[37,38,30,7,4,18,9,2,34,23,5,19,41],"lights":[24,16]},{"start":12,"end":28,"blocks":[33,20,21,44,13,45,7,22,1],"lights":[40,16,4]},{"start":4,"end":29,"blocks":[2,12,15,42,48,28,18,25,1,26,19],"lights":[43,31,6]},{"start":19,"end":28,"blocks":[3,18,4,26,34,5,36,25,35,20,48],"lights":[40,0,29]},{"start":15,"end":41,"blocks":[34,40,7,2,4,28,12,10,1,39,21],"lights":[27,35,25]},{"start":10,"end":3,"blocks":[34,24,5,44,14,6,47,31,36,4,22],"lights":[37,11,18,30]},{"start":16,"end":3,"blocks":[48,31,15,47,9,6,37,33,45,35,18,11,39],"lights":[2,23,13,12]},{"start":15,"end":2,"blocks":[7,22,19,37,5,40,4,44,31],"lights":[46,1,3,41]}];
rooms.push(...[{"start":41,"end":35,"gates":[4,36],"blocks":[46,29,48,16,13,30,3,1],"lights":[40,11]},{"start":35,"end":40,"gates":[37,12],"blocks":[9,7,30,48,31,47,45,29,36,1],"lights":[38,19]},{"start":29,"end":28,"gates":[6,26],"blocks":[35,14,34,38,12,31,8,43],"lights":[23,25,0]},{"start":35,"end":42,"gates":[39,4],"blocks":[5,31,46,22,30,41],"lights":[28,9,18]},{"start":40,"end":7,"gates":[37,5],"blocks":[11,19,14,46,21,44,48],"lights":[24,30,43]},{"start":31,"end":37,"gates":[38,4],"blocks":[48,36,19,39,34,30,1,17,41,29,16],"lights":[18,45,26]},{"start":15,"end":6,"gates":[32,1],"blocks":[44,3,42,16,22,4,21,5,11,14],"lights":[35,19,2,29]},{"start":14,"end":45,"gates":[5,33],"blocks":[8,46,27,0,29,1,28,41,38,40,20],"lights":[35,30,21,13]},{"start":38,"end":1,"gates":[23,8],"blocks":[30,20,40,17,7,47,5,10,44],"lights":[31,4,43,14]},{"start":33,"end":35,"gates":[48,31],"blocks":[20,45,11,23,2,10],"lights":[27,5,47,8]}]);
factories[1]=function(){
 let level=best()>=20?0:best(),r,pos,mask,hist,hint,px,py,fx=[],start,par,queue,warp=-1;
 const gx=p=>208+p%7*64,gy=p=>68+Math.floor(p/7)*64;
 function setup(){
  const buttons=options(rooms.map((_,i)=>i+1),level,i=>{
   level=i;load();$('#tag').textContent=level<10?'Moonlit woods':'Crystal caves';
   $('#start').textContent='Play room '+(level+1);
   $('#desc').textContent='Slide to collect all fireflies, then stop at the portal. '+(level>=10?'Pink crystals warp you to their twin.':'Walls stop you. Match par to earn a gold mark.')
  },'rooms');
  buttons.forEach((b,i)=>{b.disabled=i>best();const moves=read('moves'+i);if(+moves===solve(rooms[i]).length)b.className+=' perfect';label(b,'Room '+(i+1)+(moves?' • Best '+moves+' moves':b.disabled?' locked':''))})
 }
 function load(){r=rooms[level];par=solve(r).length;hist=[];set(r.start,0)}
 function set(p,m){pos=p;mask=m;px=gx(p);py=gy(p);fx=[];warp=-1;queue=hint=''}
 load();
 const all=()=>mask===(1<<r.lights.length)-1;
 function move(dir){
  if(px!==gx(pos)||py!==gy(pos)){queue=dir;return}
  let [p,,entry]=slide(r,pos,mask,dir);hint='';
  if(entry!=null){
   warp=p;p=entry
  }
  if(p===pos){tone(114,.1);return}
  hist.push([pos,mask]);pos=p;tone(370,.2,'triangle',.06,680)
 }
 function undo(){if(hist.length)set(...hist.pop());tone(220,.11,'triangle',.07)}
 function showHint(){
  if(px!==gx(pos)||py!==gy(pos))return;
  let route=solve(r,pos,mask);hint=route?.[0]||'Undo';tone(680,.12)
 }
 function update(dt){
  sparks(fx,dt);let tx=gx(pos),ty=gy(pos);
  if(px!==tx||py!==ty){
   px+=clamp(tx-px,-dt*1280,dt*1280);py+=clamp(ty-py,-dt*1280,dt*1280);
   burst(fx,px,py,'#80ffe428',1,18);
   r.lights.forEach((p,i)=>{
    if(!(mask&1<<i)&&Math.abs(px-gx(p))+Math.abs(py-gy(p))<17){
     mask|=1<<i;burst(fx,gx(p),gy(p),'#fff27e',18,110);tone(700+i*120,.35,'sine',.15,1040+i*130)
    }
   });
   if(px===tx&&py===ty){
    if(warp>=0){
     burst(fx,px,py,'#e57bff',16);pos=warp;warp=-1;px=gx(pos);py=gy(pos);
     burst(fx,px,py,'#ff93f4',20);tone(260,.32,'sine',.18,1490)
    }
    if(all()&&pos===r.end){
     const previous=+read('moves'+level);
     if(!previous||previous>hist.length)write('moves'+level,hist.length);
     award(3);record(level+1);tune(true);let last=level===19;
     if(rooms.filter((v,i)=>+read('moves'+i)===solve(v).length).length>=5)award(4);
     if(last)award(5);
     let blurb=hist.length+' moves. '+(hist.length===par?'Perfect route!':'Par is '+par+'.');
     if(level===9)blurb+=' In the caves, pink crystals teleport you to their twin.';
     overlay('clear','Room '+(level+1)+' / 20',last?'You escaped!':level===9?'Caves unlocked':'Room clear',blurb,last?'Room select':'Next room',()=>{if(last){openGame(1);return}level++;load();run()});
     const replay=document.createElement('button');replay.textContent='Replay room';replay.className='option';replay.onclick=()=>{load();run()};$('#choices').append(replay);
    }else if(queue){let dir=queue;queue='';move(dir)}
   }
  }
 }
 function draw(){
  const ice=level>=10,portrait=narrow();
  if(stage.height!==(portrait?920:520))stage.height=portrait?920:520;
  ctx.save();
  if(portrait){scenic(ice?'scene2':'scene0',0,0,800,920);ctx.translate(400,460);ctx.scale(1.57,1.57);ctx.translate(-400,-260)}
  rect(0,0,W,H,'#06172e');scenic(ice?'scene2':'scene0');rect(0,0,W,H,'#08172540');
  let rand=randomSeed(123);
  for(let i=0;i<95;i++){let x=rand()*800,y=rand()*520;rect(x,y+Math.sin(i+clock)*8,3,3,i%3?'#8deed488':'#ffe881')}
  rect(166,26,468,468,'#071726');rect(170,30,460,460,ice?'#8abfff':'#52b594');rect(173,33,454,454,'#102f39');
  for(let p=0;p<49;p++){
   let x=gx(p)-32,y=gy(p)-32;
   rect(x+1,y+1,62,62,ice?(p%2?'#18234a':'#1b2c58'):(p%2?'#103338':'#12393d'));
   if(r.gates?.includes(p)){
    glow(x+32,y+32,37,'#ee2defbb');
    sprite(['....p....','...pwp...','..pxwwp..','.pxxxwwp.','pwwwxxwwp','.pwwxxxp.','..pwwxp..','...pwp...','....p....'],{p:'#fe6beb',w:'#fff0ff',x:'#b443ec'},x+32,y+32+Math.sin(clock*5)*3,5)
   }
   if(r.blocks.includes(p)&&ice){
    rect(x+1,y+3,62,60,'#081633');rect(x+3,y+3,58,55,'#497cda');rect(x+4,y+4,56,44,'#86d3fa');
    poly('#508cd1',x+4,y+4,x+30,y+5,x+5,y+37);poly('#689dec',x+59,y+4,x+59,y+47,x+17,y+47);
    poly('#beeaff',x+9,y+47,x+43,y+4,x+50,y+4,x+18,y+47);
    rect(x+6,y+4,52,4,'#d4ffff');rect(x+4,y+4,4,38,'#b6f8ff')
   }else if(r.blocks.includes(p)){
    rect(x+1,y+3,62,60,'#061f2d');rect(x+3,y+3,58,54,'#286066');rect(x+4,y+5,56,43,'#498582');
    rect(x+8,y+9,48,35,'#3e7777');rect(x+3,y+2,58,9,'#66cb8b');rect(x+5,y+2,54,4,'#a2e590');
    for(let i=0;i<6;i++)rect(x+4+i*9,y+7,7,rand()*13,'#58b97c');
    rect(x+41,y+32,9,6,'#315b65');rect(x+36,y+38,6,4,'#315b65')
   }
  }
  let x=gx(r.end),y=gy(r.end),c=all()?'#70ffd5':'#a293ff';
  glow(x,y,46,c+'b0');circle(x,y,25,'#071429');circle(x,y,21,c);circle(x,y,17,'#192246');
  for(let i=0;i<6;i++){let a=clock*2+i*Math.PI/3;rect(x+Math.cos(a)*25-3,y+Math.sin(a)*25-3,6,6,c)}
  if(!all())sprite(['.xxx.','x...x','x...x','xxxxx','xx.xx','xxxxx'],{x:'#e5caff'},x,y,3);
  else circle(x,y,10+Math.sin(clock*6)*3,'#caffdc');
  r.lights.forEach((p,i)=>{
   if(mask&1<<i)return;let u=gx(p),v=gy(p)+Math.sin(clock*4+i)*4;
   glow(u,v,34,'#ffc9509a');circle(u,v,21,'#f7df3a21');circle(u,v,15,'#f7ef4642');
   sprite(['aa...aa','aaa.aaa','.abbba.','..bcb..','..bbb..','...b...'],{a:'#fffcc5',b:'#ffdc30',c:'white'},u,v,4)
  });
  if(ways[hint]){
   let x=gx(pos),y=gy(pos);ctx.save();ctx.translate(x,y);ctx.rotate({left:Math.PI,up:-Math.PI/2,right:0,down:Math.PI/2}[hint]);ctx.translate(44+Math.sin(clock*6)*3,0);poly('#fff586',-9,-6,1,-6,1,-13,15,0,1,13,1,6,-9,6);ctx.restore()
  }
  particles(fx);glow(px,py,45,ice?'#98baff88':'#4affd78f');sprite(['....xxxxx....','..xxwwwwwxx..','.xwwwwwwwwwx.','.xwwwwwwwwwx.','xwwwbwwwbwwwx','xwwwbwwwbwwwx','xwppwwwwwppwx','xwwwwbbbwwwwx','xwwwwwbwwwwwx','xwwwwwwwwwwwx','xwwwxxwxxwwwx','.xxx..x..xxx.'],{x:'#8fe5e6',w:'#fff',b:'#1b1840',p:'#ff9ea2'},px,py+Math.sin(clock*6)*2,4);
  const stats=[[85,106,'Room',level+1+'/20'],[85,288,'Moves',hist.length],[716,106,'Lights',mask.toString(2).split('1').length-1+'/'+r.lights.length],[716,288,'Par',par]];
  ctx.restore();
  if(portrait){
   for(let i=0;i<4;i++){
    let [, ,name,value]=stats[i],x=100+i*200;
    panel(x-94,3,188,82);txt(name,x,25,23,'#88fada');txt(value,x,60,29)
   }
   panel(8,840,784,77);txt(hint?'Hint   '+hint:(ice?'Crystal caves':'Moonlit woods'),400,878,27,hint?'#ffdf75':'#bcfff1')
  }else{
   for(let [x,y,t,v] of stats){
    panel(x-72,y-27,144,108);txt(t,x,y,19,ice?'#a7dfff':'#86f6ce');txt(v,x,y+46,27)
   }
   if(hint){panel(644,386,144,87);txt('Hint',716,409,19,'#ffde71');txt(hint,716,445,21)}
  }
 }
 info('Swipe or use arrow keys');control('Rooms',()=>openGame(1));control('Undo',undo);control('Reset',load);control('Hint',showHint);
 return {get tip(){return level<10?'Slide until you reach a wall. Collect every light, then stop on the portal.':'Use the pink crystals to teleport. Collect every light, then stop on the portal.'},setup,reset:load,update,draw,key:k=>{if(ways[k])move(k);if(k==='z')undo();if(k==='r')load();if(k==='h')showHint()},down:(x,y)=>start=[x,y],up:(x,y)=>{
  if(!start)return;let dx=x-start[0],dy=y-start[1];start=null;
  if(Math.abs(dx)+Math.abs(dy)<16){dx=x-px;dy=y-py}
  move(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up')
 }}
}
