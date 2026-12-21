"use strict";
factories[2]=function(){
 let x=400,y=447,hp=3,inv=0,power=0,wave=0,time=0,shot=0,fire=0,foes=[],shots=[],bullets=[],drops=[],fx=[],target=null,wait=0,kills=0;
 const ship=['.......w.......','......www......','......wtw......','.....wtttw.....','..w..wtttw..w..','..w.wwbbbww.w..','.wwwwvwwwvwwww.','.wvwwwwwwwwwvw.','wwwwvvwwwvvwwww','wvvvbvwbwvbvvvw','v..bbvvbvvbb..v','...ppp...ppp...','....p.....p....'];
 const wings=['.......w.......','......wtw......','.....wtttw.....','..w..wtttw..w..','.ww.bwwwwwb.ww.','wwwwvvvvvvvwwww','wttwwbvvvbwwttw','wwvvvvvwvvvvvww','wbbvvwbbbwvvbbw','vbppbv...vbppbv','..pp.......pp..'];
 const heavy=['......www......','.....wtttw.....','..ww.wtttw.ww..','..wbwwwwwwwbw..','.wwwwvvwvvwwww.','wwwwvbbvbbvwwww','wvvvbwwwwwbvvvw','wwbbbvvvvvbbbww','vbppbvpppvbppbv','..pp..ppp..pp..'];
 const alien=['....b.b....','...vwwwv...','..vwwwwwv..','.vvvvvvvvv.','vvbbbpbbbvv','vvwbbpbbwvv','.vwwvvvwwv.','..bb...bb..','.b.......b.'];
 const dart=['v....v....v','vv..vwv..vv','vv.vwwwv.vv','bvvvvpvvvvb','.bvvpppvvb.','..bvvvvvb..','...bvwwb...','....bvb....','.....v.....'];
 let type=clamp(+read('fighter')||0,0,2),energy=100,shock=0,flash=0,laser=0,laserX=0,warn=0,beam=5,phase=0;
 const tint=['#75ecff','#86ffc9','#ffb55b'];
 function setup(){
  $('#tag').textContent='Choose your ship';
  options(['Comet','Mantis','Titan'],type,i=>{
   type=i;write('fighter',i);
   $('#desc').textContent=['Rapid fire and agile handling.','Triple shots cover a wide arc.','Heavy plasma blasts hit for triple damage.'][i]+' Dodge incoming fire and grab blue power-ups. Use Pulse to clear bullets. Defeat the mothership in wave five.'
  })
 }
 function pulse(){
  if(energy<100||wait>0||!foes.length)return;
  if(bullets.length>=8)award(7);
  energy=0;shock=.55;inv=Math.max(inv,.96);score+=bullets.length*15;
  for(let b of bullets)burst(fx,b.x,b.y,'#8affeb',7,135);
  bullets=[];tone(540,.64,'sawtooth',.05,43)
 }
 const bug=['..b.....b..','...b...b...','..vvvvvvv..','.vvwwwwwvv.','vvbbvvvbbvv','vvbbvvvbbvv','bvvvvvvvvvb','b.vv...vv.b','..bb...bb..'];
 const mother=['..........v...v..........','....v....vvv.vvv....v....','...vw...vwwwvwwwv...wv...','..vwwvvvvvvvvvvvvvvvwwv..','..vwwwwppvvvvvvvppwwwwv..','.vwwvvvpppvvvvvpppvvvwwv.','vvwvvbvvvppvvvppvvvbvvwvv','vwwvvbbvvvppwppvvvbbvvwwv','vwvvvbbbvvwpppwvvbbbvvvwv','vvvbvvvvvvwpppwvvvvvvbvvv','vbbvpppvvvwpppwvvvpppvbbv','v..vpppvbvvwwwvvbvpppv..v','...vvvbb.bvvvvvb.bbvvv...','...v..b...bbbbb...b..v...'];
 function next(){
  hp=Math.min(3,hp+1);wave++;time=0;fire=1.85;wait=0;bullets=[];
  if(wave===5)foes=[{x:400,y:140,hp:58,boss:true,t:0}];
  else for(let j=0;j<(wave<3?2:3);j++)for(let i=0;i<6;i++)foes.push({i,j,x:145+i*102,y:110+j*57,hp:j===0&&wave>1?2:1,t:0})
 }
 next();
 function move(dir){target=null;if(dir==='left'||dir==='right')x+=dir==='left'?-6:6}
 function shoot(f,a,s){bullets.push({x:f.x,y:f.y+16,vx:s*Math.cos(a),vy:s*Math.sin(a)})}
 function update(dt){
  time+=dt;shot-=dt;
  shock-=dt;flash-=dt;energy=Math.min(100,energy+dt*7.5);
  if(phase!==Math.floor(energy)){
   phase=Math.floor(energy);button.disabled=energy<100;button.textContent=energy>=100?'Pulse!':'Pulse '+phase
  }
  if(wave===5&&foes.length){
   beam-=dt;laser-=dt;
   if(beam<0){beam=5.7;warn=1.35;laserX=x;tone(310,.85,'triangle',.085,760)}
   if(warn>0){warn-=dt;if(warn<=0){laser=.56;tone(420,.63,'sawtooth',.035,70)}}
   if(laser>0&&Math.abs(x-laserX)<42&&inv<=0){hit();if(!hp)return}
  }
  power-=dt;inv-=dt;sparks(fx,dt);
  if(target){
   let dx=target[0]-x,dy=target[1]-y,k=Math.min(1,dt*[610,560,525][type]/(Math.hypot(dx,dy)||1));x+=dx*k;y+=dy*k
  }else{
   let a=keys.has('right')-keys.has('left'),b=keys.has('down')-keys.has('up'),speed=dt*[428,393,367][type]/(Math.hypot(a,b)||1);
   x+=a*speed;y+=b*speed
  }
  x=clamp(x,34,766);y=clamp(y,300,482);
  if(shot<=0&&foes.length){
   shot=[.121,.236,.295][type]*(power>0?.7:1);
   const pattern=type===1?(power>0?[-210,-103,0,103,210]:[-130,0,130]):power>0?[-93,0,93]:[0];
   for(let vx of pattern)shots.push({x,y:y-24,vx,damage:type===2?3:1});
   tone([780,550,230][type],.085,'triangle',.026,155)
  }
  for(let f of foes){
   f.t-=dt;
   if(f.boss){f.x=400+Math.sin(time*1.05)*255;f.y=140+Math.sin(time*2)*28}
   else{
    f.x=145+102*f.i+Math.sin(time*(1.2+wave*.22)+f.j*.45)*84;f.y=102+f.j*58+Math.cos(time*2+f.i)*15;
    if(wave===2){f.y+=Math.abs(f.i-2.5)*22;f.x+=Math.sin(time*2+f.i)*12}
    if(wave===3){f.x=400+Math.cos(f.i*Math.PI/3+time*.82+f.j)*[315,218,116][f.j];f.y=163+Math.sin(f.i*Math.PI/3+time*.82+f.j)*[98,66,35][f.j]}
    if(wave===4){f.x=400+Math.sin(.96*time+f.i*Math.PI/3+f.j*.6)*301;f.y=94+f.j*67+Math.cos(.96*time+f.i*Math.PI/3+f.j*.6)*29}
   }
  }
  fire-=dt;
  if(fire<=0&&foes.length){
   if(wave===5){
    let f=foes[0];fire=f.hp>25?.99:.77;
    let angle=Math.atan2(y-f.y,x-f.x);
    for(let j=-2;j<=2;j++)shoot(f,angle+j*.295,198);
    if(f.hp<26)for(let j=0;j<9;j++)shoot(f,time+j*Math.PI*2/9,123)
   }else{
    fire=1.05-wave*.112;
    for(let i=0;i<(wave>=4?2:1);i++){
     let f=foes[Math.floor(Math.random()*foes.length)];shoot(f,Math.atan2(y-f.y,x-f.x)+i*.28,145+wave*25)
    }
   }
   tone(205,.18,'sawtooth',.016,100)
  }
  for(let p of shots){
   p.y-=680*dt;p.x+=p.vx*dt;
   for(let f of foes){
    if(f.hp<=0||Math.abs(f.x-p.x)>(f.boss?80:24)||Math.abs(f.y-p.y)>(f.boss?43:21))continue;
    p.used=true;let impact=Math.min(f.hp,p.damage);f.hp-=impact;f.t=.07;score+=10*impact;
    burst(fx,p.x,p.y,'#90eeff',4);
    if(f.hp===0){
     kills++;burst(fx,f.x,f.y,'#ff95ee',f.boss?100:22,190);score+=f.boss?2000:100; tone(156,.22,'sawtooth',.05,38);
     if(kills%7===3)drops.push({x:f.x,y:f.y})
    }
    break
   }
  }
  shots=shots.filter(p=>!p.used&&p.y>42);foes=foes.filter(f=>f.hp>0);
  if(!foes.length){
   bullets=[];
   if(wave===5){award(8);finish(true,'The mothership is down. You cleared all five waves with '+hp+(hp===1?' life':' lives')+' left.');return}
   if(!wait){if(wave===1)award(6);wait=1.55;tune(true)}
   wait-=dt;if(wait<=0)next()
  }
  for(let b of bullets){
   b.x+=dt*b.vx;b.y+=dt*b.vy;
   if(inv<=0&&Math.hypot(b.x-x,b.y-y)<16){
    b.used=true;hit();if(!hp)return
   }
  }
  bullets=bullets.filter(b=>!b.used&&b.y<540&&b.y>40&&b.x>-20&&b.x<820);
  for(let b of drops){
   b.y+=dt*142;
   if(Math.hypot(b.x-x,b.y-y)<39){b.used=true;power=7;score+=50;tone(460,.36,'square',.044,1280)}
  }drops=drops.filter(b=>!b.used&&b.y<545)
 }
 function hit(){
  inv=1.8;hp--;flash=.28;burst(fx,x,y,'#ff6259',25);tone(152,.42,'sawtooth',.08,29);
  if(!hp)finish(false,'You reached wave '+wave+' of 5 and destroyed '+kills+' ships.')
 }
 function draw(){
  rect(0,0,W,H,'#130d29');scenic('scene1',-24+Math.cos(clock*.16)*23,-16+Math.sin(clock*.09)*14,848,552);
  rect(0,0,W,H,'#08052258');let rand=randomSeed(87);
  for(let i=0;i<114;i++){let u=rand()*800,v=(rand()*520+clock*(i%3+1)*26)%520;rect(u,v,2,i%3+2,['#fff','#886faf','#b787ea'][i%3])}
  if(warn>0){
   rect(laserX-43,68,86,452,'#ff246232');
   for(let h=67;h<520;h+=24){rect(laserX-43,h,3,14,'#ff6a87');rect(laserX+40,h,3,14,'#ff6a87')}
   txt('!',laserX,337,34,'#ffa9b3')
  }
  if(laser>0){rect(laserX-42,66,84,460,'#ff286bab');rect(laserX-19,66,38,460,'#ffeae3')}
  for(let f of foes){
   let c=f.t>0?'#fff':f.j===1?'#ff8ba5':f.j===2?'#f4bc79':'#c292ff';
   glow(f.x,f.y,f.boss?125:35,'#c770ff54');
   sprite(f.boss?mother:[bug,alien,dart][f.j],{v:c,w:'#ffecff',b:'#6044aa',p:'#ff447f'},f.x,f.y,f.boss?7:4);
   if(f.hp===2&&!f.boss)rect(f.x-16,f.y-24,32,3,'#74f0ff');
   if(f.boss){rect(160,56,480,7,'#3f285e');rect(160,56,480*f.hp/58,7,'#ff618a')}
  }
  for(let p of shots){let size=type===2?8:4;glow(p.x,p.y,20,tint[type]+'b3');rect(p.x-size,p.y-7,size*2,21,tint[type]);rect(p.x-size*.5,p.y-9,size,20,'#fff')}
  for(let p of bullets){glow(p.x,p.y,17,'#ff3176df');circle(p.x,p.y,7,'#ff3574');circle(p.x,p.y,4,'#fff0a0')}
  for(let p of drops){rect(p.x-15,p.y-15,30,30,'#148ffc');rect(p.x-11,p.y-11,22,22,'#182470');txt('P',p.x,p.y,18,'#7ffeff')}
  particles(fx);
  if(shock>0){ctx.beginPath();ctx.arc(x,y,12+(1-shock/.55)*880,0,2*Math.PI);ctx.strokeStyle='#66ffe6';ctx.lineWidth=shock*15;ctx.stroke()}
  if(inv>0){ctx.beginPath();ctx.arc(x,y,37,0,7);ctx.strokeStyle='#7afeff';ctx.lineWidth=2;ctx.stroke()}
  if(flash>0&&!reduced){ctx.strokeStyle='#ff526b';ctx.lineWidth=14;ctx.strokeRect(0,0,W,H)}
  if(inv<0||Math.floor(inv*10)%2===0){
   for(let j of [-1,1])rect(x+j*12-4,y+18,8,8+Math.sin(clock*80)*6,'#72efff');
   glow(x,y+19,41,tint[type]+'91');sprite([ship,wings,heavy][type],{w:'#ffefff',t:tint[type],v:['#a088ff','#1dc3ad','#ff7648'][type],b:'#43348d',p:'#ff6bd9'},x,y,4);circle(x,y,4,'white')
  }
  if(power>0)rect(x-30,y+34,60*power/7,4,'#53dfff');
  rect(0,0,800,50,'#0b0821cd');txt(score,23,26,23,'white','left');txt(wave===5?'Mothership':'Wave '+wave+'/5',400,26,18,'#d8acff');lives(hp);
  if(wait>0){panel(149,185,502,115);txt('Wave clear',400,222,32,'#8dffe8');txt(wave===4?'Boss incoming':hp<3?'Heart restored':'Full health',400,266,18)}
  if(wave===5&&time<2)txt('Dodge the laser!',400,270,21,'#ffd1da')
 }
 const pad=document.createElement('div');pad.className='pilot';pad.textContent='Drag here to steer';
 function aim(e){
  if(!pad.hasPointerCapture(e.pointerId))return;
  const b=pad.getBoundingClientRect();target=[800*(e.clientX-b.left)/b.width,300+182*(e.clientY-b.top)/b.height]
 }
 pad.onpointerdown=e=>{if(mode==='run'){pad.setPointerCapture(e.pointerId);aim(e)}};
 pad.onpointermove=aim;pad.onpointerup=pad.onpointercancel=()=>target=null;
 $('#controls').append(pad);
 info(narrow()?'Tap Pulse to clear bullets':'WASD or drag to move • Space for pulse');const button=control('Pulse!',pulse,'special','Clear incoming bullets');
 function key(k){if(k===' ')pulse();else move(k)}
 return {tip:'Dodge enemy fire. Your ship fires automatically. Pick up blue power-ups and use Pulse to clear bullets.',draw,update,setup,key,down:(u,v)=>target=[u,v-32],drag:(u,v)=>target=[u,v-32],up:()=>target=null,release:()=>target=null}
}
