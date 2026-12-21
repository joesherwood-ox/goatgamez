"use strict";
factories[0]=function(){
 let lane=1,x=1,hp=3,distance=0,speed=1,next=1.9,shield=0,boost=0,shake=0,pass=0,bonus=0,fx=[],objects=[{d:1.15,l:0,c:1},{d:1.15,l:2,c:2},{d:1.15,l:1,c:-1}],lastGap=1;
 const zones=['Sunset Bay','Neon City','Frost Pass'],bands=['#ff8c53','#fa71ff','#65f7ff'];
 let endless=read('route')==='1',zone=0,charge=50,combo=0,streak=0,notice=0,paint=0;
 function setup(){
  $('#tag').textContent='Select a route';
  options(['World tour','Endless'],+endless,i=>{
   endless=!!i;write('route',i);
   $('#desc').textContent=(endless?'Survive faster traffic for as long as you can.':'Reach the finish line after three stages.')+' Pass cars to charge nitro. Grab bolts for an instant boost. Boosting smashes traffic and doubles points.';
  })
 }
 function blast(){if(charge<100||boost>0)return;charge=0;boost=3.2;tone(280,.46,'sawtooth',.044,1100)}
 const colors=[['#ff3f3c','#941a43','#ffae77'],['#ffb534','#af4832','#ffe68e'],['#26bee4','#165588','#acffff'],['#bf89ff','#582992','#ffd1ff'],['#95e777','#2a805c','#daff8b']];
 const road=z=>400+Math.sin(distance*.36+Math.min(z,5)*.48)*Math.min(1,z*.54)*145;
 const laneX=(l,z,t)=>road(z)+(l-1)*184*t;
 function move(d){let old=lane;lane=clamp(lane+d,0,2);if(old!==lane)tone(172,.09,'triangle',.08,255)}
 info(narrow()?'Tap either side to steer • Tap Nitro when full':'A / D to steer • Space for nitro');
 control('◀',()=>move(-1),'dir','Steer left');const turbo=control('Nitro',blast,'special','Use nitro');control('▶',()=>move(1),'dir','Steer right');
 function reward(points){
   pass++;if(pass>=10)award(0);
   combo=Math.min(5,combo+1);if(combo>=5)award(1);
   streak=2.75;bonus+=points*combo*(boost>0?2:1);charge=Math.min(100,charge+9);
   tone(350+combo*85,.1,'triangle',.044,780+combo*50)
 }
 function spawn(){
  let gap=Math.floor(rnd(0,3));
  if(Math.abs(lastGap-gap)===2&&speed>1.17)gap=1;
  let pair=Math.random()<Math.min(.76,.32+clock*.008);
  let other=(gap+(Math.random()>.5?1:2))%3;
  for(let l=0;l<3;l++)if(l!==gap&&(pair||l===other))objects.push({l,c:Math.floor(rnd(1,5)),d:4.8});
  if(Math.random()<.14)objects.push({l:gap,c:-1,d:4.8});
  lastGap=gap;next=rnd(1.28,1.82);
 }
 function update(dt){
  speed=1+Math.min(.95,clock*.013);let v=dt*speed*(boost>0?1.52:1);
  distance+=v;next-=v;shield-=dt;boost-=dt;shake-=dt;
  if(next<0&&(endless||distance<79))spawn();
  streak-=dt;if(streak<=0)combo=0;notice-=dt;
  let segment=Math.floor(distance/28);
  if(!endless&&segment>=3){
   const finishTime=clock.toFixed(2),prev=+read('tourTime');
   if(!prev||clock<prev)write('tourTime',finishTime);
   score+=hp*500;award(2);finish(true,'Tour finished in '+finishTime+'s. Best time '+read('tourTime')+'s. You passed '+pass+' cars and earned '+hp*500+' points for remaining hearts.');return
  }
  if(segment%3!==zone){zone=segment%3;notice=1.7;hp=Math.min(3,hp+1);shield=Math.max(.9,shield);tune(true)}
  if(!paint||paint!==Math.floor(charge)+1000*(boost>0)){
   paint=Math.floor(charge)+1000*(boost>0);turbo.disabled=charge<100||boost>0;
   turbo.textContent=boost>0?'Boosting':charge>=100?'Nitro!':'Nitro '+Math.floor(charge)+'%';
  }
  x+=(lane-x)*(1-Math.exp(-dt*15));sparks(fx,dt);
  let px=laneX(x,0,1);
  for(let a of objects){
   a.d-=v;
   if(!a.gone&&a.d<.114&&a.d>-.115&&Math.abs(x-a.l)<.57){
    a.gone=true;
    if(a.c===-1){boost=Math.max(boost,2.4);burst(fx,px,405,'#ffe75e',34);tone(350,.5,'sawtooth',.055,1100)}
    else if(boost>0){reward(75);burst(fx,px,389,'#ff9c39',48,245);tone(196,.22,'sawtooth',.055,45)}
    else if(shield<=0){
     hp--;combo=0;shake=reduced?0:.28;shield=1.55;burst(fx,px,409,'#ff6144',44,239);tone(135,.45,'sawtooth',.11,22);
     if(!hp){finish(false,'You passed '+pass+' cars and drove '+Math.floor(distance*48)+' meters.');return}
    }
   }
   if(!a.passed&&a.d<-.12&&!a.gone&&a.c!==-1){reward(50);a.passed=true}
  }
  objects=objects.filter(a=>a.d>-.32&&!a.gone);
  score=Math.floor(distance*20+bonus);
  if(boost>0)bonus+=dt*speed*30.4;
 }
 function car(px,py,s,id,lean=0){
  let [a,b,c]=colors[id];
  ctx.save();ctx.translate(px,py);ctx.scale(s,s);ctx.transform(1,0,-lean*.11,1,0,0);
  rect(-72,-7,144,11,'#120a24aa');
  for(let i of [-1,1]){rect(i*49-13,-27,26,27,'#110c24');rect(i*48-10,-6,20,3,'#322344')}
  poly('#190f2b',-65,-12,-65,-44,-49,-51,-35,-76,35,-76,49,-51,65,-44,65,-12);
  poly(a,-62,-16,-62,-42,-45,-50,-32,-73,32,-73,45,-50,62,-42,62,-16);
  poly('#190e2b',-40,-50,-29,-69,29,-69,40,-50);poly('#573066',-32,-57,-27,-67,27,-67,32,-57);
  poly('#ff946a',-28,-65,-27,-67,27,-67,28,-65);rect(-32,-74,64,3,c);
  for(let i of [-1,1]){rect(i*52-8,-54,16,6,a);rect(i*39-4,-55,8,13,b)}
  rect(-60,-59,120,6,b);rect(-60,-60,120,3,a);rect(-60,-61,120,2,c);
  rect(-61,-44,122,4,c);rect(-59,-39,118,16,'#220f2e');
  for(let i of [-1,1]){for(let j=0;j<2;j++){rect(i*(44-j*16)-6,-36,13,10,'#fc284e');rect(i*(44-j*16)-5,-34,11,4,'#ffce8a')}
   if(!id&&boost>0){let h=rnd(32,65);poly('#1ec6ff',i*42-10,-10,i*42+10,-10,i*42,h);poly('#fcffef',i*42-6,-10,i*42+6,-10,i*42,h*.65)}
   rect(i*41-9,-17,18,8,'#130e20')
  }
  rect(-60,-23,120,5,b);rect(-12,-31,24,10,'#ffe4ac');rect(-8,-28,16,4,'#432148');ctx.restore()
 }
 function palm(x,y,s){
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);let c='#200f36';
  poly(c,-6,0,6,0,0,-66,-15,-116,-21,-116,-9,-65);
  ctx.translate(-17,-114);
  for(let i=-3;i<=3;i++){ctx.save();ctx.rotate(i*.72);poly(c,0,0,-11,-20,-7,-39,10,-63,6,-36,2,-32,6,-32,4,-12);ctx.restore()}ctx.restore()
 }
 function roadside(x,y,s,side){
  if(!zone){palm(x,y,s);return}
  ctx.save();ctx.translate(x,y);ctx.scale(s*side,s);
  if(zone===1){
   rect(-4,-123,9,123,'#110d34');rect(-3,-120,3,118,'#9656ff');
   rect(-38,-124,42,6,'#261b55');rect(-38,-119,35,5,'#81ffe8');
   rect(-28,-83,32,40,'#371857');rect(-26,-80,27,33,'#eb43cd');
   poly('#ffedfb',-11,-77,-4,-77,-15,-64,-4,-51,-11,-51,-22,-64)
  }else{
   rect(-5,-44,11,44,'#1e2649');
   for(let i=0;i<4;i++){
    let w=38-i*6,b=-14-i*24;
    poly('#111941',-w,b,w,b,0,b-57);poly('#7dacdf',-w,b,0,b-57,w,b,4,b-16,-7,b-10,-6,b-23)
   }
  }
  ctx.restore()
 }
 function draw(){
  ctx.save();if(shake>0)ctx.translate(rnd(-6,6),rnd(-5,5));
  rect(-10,-10,820,540,grad(180,490,...[['#89335a','#391937','#170d29'],['#86147a','#2b155e','#090a20'],['#9ecdfc','#3a578a','#152040']][zone]));
  scenic('sky'+zone,-57+Math.sin(distance*.36)*34,-9,915,248);
  rect(-10,198,820,48,grad(198,236,'#0b081900',['#792e54','#741469','#91bff5'][zone]));
  if(zone===2)for(let j=0;j<85;j++)rect((j*113+clock*39)%820,(j*129+clock*138)%518,3,3,'#e5ffffae');
  let horizon=193;
  for(let y=horizon+1;y<530;y+=2){
   let t=(y-horizon)/252,z=(1/t-1)/1.47,c=road(Math.max(0,z)),w=280*t+4;
   let phase=Math.floor((Math.min(z,20)+distance)*7)%2,sw=14*t;
   rect(c-w-sw,y,2*(w+sw),2,phase?bands[zone]:'#fff2db');
   rect(c-w,y,2*w,2,phase?['#342545','#1e193b','#31365b'][zone]:['#392b4e','#231e43','#393e64'][zone]);
   for(let i of [-1,1]){rect(c+i*(w-10*t),y,4*t,2,'#f8b6a2');if(phase)rect(c+i*w/3-3*t,y,6*t,2,'#ffdae0')}
  }
  for(let j=15;j>=0;j--){
   let z=j*.59-distance%.59,t=1/(1+z*1.47),c=road(Math.max(0,z));
   if(t<=0||t>1.5)continue;
   for(let i of [-1,1]){roadside(c+i*366*t,193+252*t,t*1.46,i);rect(c+i*312*t,193+215*t,7*t,37*t,'#37132d');rect(c+i*312*t,193+214*t,7*t,10*t,'#fff27d')}
  }
  let finishAt=28-distance%28;
  if(finishAt<4){
   let t=1/(1+finishAt*1.47),cx=road(finishAt),cy=193+252*t;
   for(let j=-10;j<10;j++)for(let k=0;k<3;k++)rect(cx+j*28*t,cy-k*9*t,28*t+1,9*t+1,(j+k)%2?'#fff':'#161024')
  }
  for(let i=objects.length-1;i>=0;i--){
   let a=objects[i],t=1/(1+1.47*a.d),px=laneX(a.l,Math.max(a.d,0),t),py=193+252*t;
   if(a.c===-1){
    circle(px,py-45*t,t*33,'#ffb01ec0');circle(px,py-45*t,t*26,'#6b3927');
    sprite(['...xxx','..xxx.','.xxx..','xxxxxx','..xxx.','.xxx..','.xx...','xx....'],{x:'#fff570'},px,py-45*t,t*6)
   }else car(px,py,t*.95,a.c)
  }
  glow(laneX(x,0,1),435,96,boost>0?"#31f7ffbb":"#ff413466");if(shield<=0||Math.floor(shield*9)%2===0)car(laneX(x,0,1),445,1.07,0,lane-x);
  particles(fx);
  if(boost>0){for(let i=0;i<25;i++){let t=rnd(.5,1.3),s=i%2?1:-1;poly('#8cf7ff94',400+s*310*t,193+230*t,400+s*415*t,193+304*t,400+s*417*t,193+304*t)}
   txt('NITRO',400,88,23,'#ffe963');rect(310,105,180*boost/3.2,6,'#56edff')}
  ctx.restore();rect(0,0,800,56,'#0e071edb');txt(score,24,28,23,'white','left');txt(zones[zone],400,28,19,bands[zone]);lives(hp);
  rect(0,54,800*(distance%28)/28,5,bands[zone]);
  if(!endless){panel(635,72,150,39);txt(clock.toFixed(1)+' S',710,92,18)}
  if(notice>0){panel(224,119,352,60);txt(zones[zone],400,149,25,bands[zone])}
  panel(14,466,182,44);txt(Math.round(speed*(boost>0?173:112))+' KM/H',105,489,17);
  panel(594,466,192,44);txt(endless?Math.floor(distance*48)+' M':'Stage '+(zone+1)+'/3',690,489,17,bands[zone]);
  if(combo>=2){panel(12,72,158,42);txt(combo+'X COMBO',91,92,16,'#ffe378');rect(18,110,145*streak/2.75,4,'#ffe378')}
  rect(273,490,254,12,'#120c2c');rect(276,493,248*charge/100,6,charge===100?'#6dfff4':'#ff9952');
  if(zone===1||boost>0)glow(laneX(x,0,1),442,60,'#00d8ff55');
 }
 return {tip:'Pass cars for a combo and to recharge nitro. Use it to smash through traffic. Bolts trigger a free boost.',draw,update,setup,down:px=>move(px<400?-1:1),key:k=>{if(k===' ')blast();if(k==='left'||k==='right')move(k==='left'?-1:1)}}
}
