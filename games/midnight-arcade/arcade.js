"use strict";
const $=s=>document.querySelector(s), stage=$('#stage'), ctx=stage.getContext('2d'), W=800,H=520;
const entry=Number(document.body.dataset.game);
const routes=['nitro-dusk','ghostlight','star-swarm'];
const games=[
 ['Nitro Dusk','#ff9055','#b74730','Racing','Switch lanes to dodge traffic. Grab yellow bolts to blaze through cars and score double. You have three lives.'],
 ['Ghostlight','#58edc0','#158771','Puzzle','Slide until you hit a wall. Collect every firefly, then stop on the glowing portal. Try to finish each room in the fewest moves.'],
 ['Star Swarm','#c397ff','#7642c4','Shooter','Move to dodge enemy fire. Your ship auto-fires. Each wave restores one heart. Catch blue power-ups and defeat the mothership in wave five.']
];
const factories=[],keys=new Set(),clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),rnd=(a,b)=>a+Math.random()*(b-a);
function randomSeed(n){return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)}
function bg(){
 const c=$('#night'),b=c.getContext('2d'),w=c.width=Math.ceil(innerWidth/3),h=c.height=Math.ceil(innerHeight/3),rand=randomSeed(48);
 let g=b.createLinearGradient(0,0,0,h);
 for(let [p,v] of [[0,'#09091e'],[.4,'#110e2a'],[.72,'#231442'],[.9,'#452071'],[1,'#643495']])g.addColorStop(p,v);
 b.fillStyle=g;b.fillRect(0,0,w,h);
 for(let i=0;i<w*h/335;i++){
  let x=rand()*w|0,y=rand()*h|0;
  b.fillStyle=['#3b345d','#5e4d88','#4b406c','#9e8bcb','#584780'][i%5];b.fillRect(x,y,1,1);
  if(rand()>.955){b.fillStyle=i%2?'#ac8dfa':'#8269c2';b.fillRect(x-1,y,3,1);b.fillRect(x,y-1,1,3);b.fillStyle='#f0d6ff';b.fillRect(x,y,1,1)}
 }
 for(let [x,y] of [[.142,.236],[.923,.32],[.68,.095],[.07,.66],[.8,.815]]){
  for(let i=0;i<14;i++){b.globalAlpha=1-i/14;b.fillStyle=i?'#7863b6':'#f9d4fc';b.fillRect(Math.floor(w*x+i),Math.floor(h*y-i*.5),2,1)}
 }b.globalAlpha=1;
 for(let j=0;j<3;j++){
  let r=0;
  for(let x=0;x<w;x++){
   let edge=Math.abs(x/w-.5)*2;r=r*.95+rand()*2-1;
   let y=Math.floor(h-(Math.min(h,330)*(.085-j*.039+(.15-j*.03)*edge**3)+Math.sin(x/13+j*6)*4+Math.cos(x/26+j*7)*4+r));
   b.fillStyle=['#34205b','#211742','#100d28'][j];b.fillRect(x,y,1,h);
   if(j>0&&rand()>.8){
    let ht=Math.floor((rand()*13+4)*(.6+edge));
    b.fillRect(x,y-ht,1,ht+2);
    for(let k=2;k<ht;k++){let wd=Math.floor(k*.22+(k%4)*.42);b.fillRect(x-wd,y-ht+k,1+wd*2,1)}
   }
  }
 }
}
bg();addEventListener('resize',bg);
let sound=read('quiet')!=='1',ac;
function read(k){try{return localStorage.getItem('midnight.'+k)}catch{return null}}
function write(k,v){try{localStorage.setItem('midnight.'+k,v)}catch{}}
function tone(f,d=.1,type='square',v=.03,end=f,delay=0){
 if(!sound)return;
 try{ac??=new AudioContext();if(ac.state==='suspended')ac.resume();
 let a=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+delay;
 a.type=type;a.frequency.setValueAtTime(f,t);a.frequency.exponentialRampToValueAtTime(end,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
 a.connect(g);g.connect(ac.destination);a.start(t);a.stop(t+d+.01)}catch{}
}
function tune(win){(win?[392,494,587,784]:[294,220,147,98]).forEach((f,i)=>tone(f,.24,'square',.037,f,.11*i))}
function label(node,s){node.title=s;node.setAttribute('aria-label',s)}
function soundIcon(){$('#sound').classList.toggle('muted',!sound);label($('#sound'),sound?'Mute sound':'Enable sound')}
soundIcon();$('#sound').onclick=()=>{$('#sound').blur();sound=!sound;write('quiet',sound?0:1);soundIcon();tone(640)}
if(!document.fullscreenEnabled)$('#expand').hidden=true;
$('#expand').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('#expand').hidden=true}}
document.onfullscreenchange=()=>label($('#expand'),document.fullscreenElement?'Exit full screen':'Full screen');
function theme(el,i){el.style.setProperty('--accent',games[i][1]);el.style.setProperty('--deep',games[i][2])}
let which=-1,chosen=-1,mode='home',game,action,score,clock=0;
const trophy='<svg viewBox="0 0 16 16" fill="#ffda65" aria-hidden="true"><path fill-rule="evenodd" d="M3 1h10v1h3v5h-2v2h-3v1H9v3h3v2H4v-2h3v-3H5V9H2V7H0V2h3zm-1 3v2h1v1h1V4zm12 0h-2v3h1V6h1z"/><path d="M5 2h2v4H5z" fill="#fff7b0"/></svg>';
const cards=games.map(([title],i)=>{
 let el=document.createElement('button');el.className='cart';theme(el,i);
 el.innerHTML='<img class="art" alt="" loading="lazy" src="../midnight-arcade/cart'+i+'.webp"><span class="name">'+title+'</span><span class="best">'+trophy+'<span></span></span><span class="play">Play</span>';
 el.onclick=()=>openGame(i);el.onpointerenter=()=>select(-1);
 $('#games').append(el);return el
});
function best(i=which){return +read('best'+i)||0}
function updateBest(){cards.forEach((el,i)=>el.querySelector('.best span').textContent=i===1?'Cleared '+best(i)+'/20':'Best '+best(i).toLocaleString('en-US'))}
function record(n){if(n>best())write('best'+which,n)}
updateBest();
function select(i){chosen=i;cards.forEach((el,j)=>el.classList.toggle('chosen',i===j))}
function saveRun(){if(which!==1&&game)record(score)}
addEventListener('pagehide',saveRun);
function home(){saveRun();keys.clear();mode='home';game=null;$('#play').hidden=true;$('#home').hidden=false;updateBest();select(-1);scrollTo(0,0)}
$('#menu').onclick=home;
function overlay(state,tag,heading,desc,btn,fn,again=false){
 mode=state;keys.clear();closeChoices();game?.release?.();$('#cover').hidden=false;$('#tag').textContent=tag;$('#heading').textContent=heading;$('#desc').textContent=desc;$('#start').textContent=btn;action=fn;
 $('#restart').hidden=!again;$('#pause').disabled=true;$('#pause').style.visibility='hidden';
}
function run(){mode='run';$('#cover').hidden=true;$('#pause').disabled=false;$('#pause').style.visibility='visible';$('#pause').textContent='Pause';tone(440,.16,'triangle',.08,880);document.activeElement?.blur()}
function openGame(i){
 if(i!==entry){location.assign('../'+routes[i]+'/');return}
 stage.height=520;which=i;theme($('#play'),i);$('#title').textContent=games[i][0];$('#stage').setAttribute('aria-label',games[i][0]);
 $('#home').hidden=true;$('#play').hidden=false;scrollTo(0,0);
 $('#controls').innerHTML='';step=nextNote=clock=score=0;game=factories[i]();game.draw();tone(440,.1,'square',.03,660);
 overlay('intro',games[i][3],games[i][0],games[i][4],i===1&&best()>0&&best()<20?'Continue':'Start',run);game.setup?.()
}
function pause(){saveRun();if(mode==='run')overlay('paused',games[which][0],'Paused',game.tip||games[which][4],'Resume',run,true);else if(mode==='paused')run()}
function finish(win,desc){record(score);tune(win);overlay('end','Score '+score+'   /   Best '+best(),win?'Victory!':'Game over',desc,win?'Play again':'Retry',restart)}
function restart(){if(which===1){game.reset();run();return}saveRun();openGame(which);run()}
$('#pause').onclick=pause;$('#restart').onclick=restart;$('#start').onclick=()=>action?.();
function control(text,fn,cls='',aria=''){
 let b=document.createElement('button');b.textContent=text;b.className=cls;if(aria)label(b,aria);b.onclick=()=>{b.blur();if(mode==='run')fn()};$('#controls').append(b);return b
}
function info(t){let el=document.createElement('span');el.textContent=t;$('#controls').append(el)}
function point(e){
 let r=stage.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*stage.height/r.height;
 return stage.height===920?[(x-400)/1.57+400,(y-460)/1.57+260]:[x,y]
}
const narrow=()=>window.matchMedia('(max-width: 620px) and (orientation: portrait)').matches;
addEventListener('resize',()=>{if(game&&mode!=='run')game.draw()});
stage.onpointerdown=e=>{if(mode==='run'){stage.setPointerCapture(e.pointerId);game.down?.(...point(e))}};
stage.onpointermove=e=>{if(mode==='run'&&stage.hasPointerCapture(e.pointerId))game.drag?.(...point(e))};
stage.onpointerup=stage.onpointercancel=e=>{if(mode==='run')game.up?.(...point(e))};
const dirs={arrowleft:'left',a:'left',arrowright:'right',d:'right',arrowup:'up',w:'up',arrowdown:'down',s:'down'};
addEventListener('keydown',e=>{
 if($('#cabinet').open)return; if(e.ctrlKey||e.metaKey||e.altKey)return;
 let k=e.key.toLowerCase(),dir=dirs[k];
 if(k==='enter'||k===' '){
  if(e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return;
  e.preventDefault();if(e.repeat)return;
  if(mode==='home')openGame(Math.max(0,chosen));else if(mode!=='run')action?.();else game.key?.(k);return
 }
 if(dir){e.preventDefault();keys.add(dir)}
 if(e.repeat)return;
 if(mode==='home'&&dir){document.activeElement?.blur();select(chosen<0?0:(chosen+(['right','down'].includes(dir)?1:2))%3);cards[chosen].scrollIntoView({block:'nearest'});tone(500,.06);return}
 if(k==='escape'||k==='p'){if(mode==='run'||mode==='paused')pause();else if(mode!=='home')home();return}
 if(mode==='run')game.key?.(dir||k)
});
addEventListener('keyup',e=>keys.delete(dirs[e.key.toLowerCase()]));
addEventListener('blur',()=>{keys.clear();if(mode==='run')pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='run')pause()});
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function circle(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
function txt(s,x,y,size=18,c='#fff',align='center'){
 ctx.font=size+'px Midnight, monospace';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle='#0b081b';ctx.fillText(String(s).toUpperCase(),x+2,y+3);ctx.fillStyle=c;ctx.fillText(String(s).toUpperCase(),x,y)
}
function grad(y,y2,...colors){let g=ctx.createLinearGradient(0,y,0,y2);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g}
function poly(c,...p){ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);ctx.closePath();ctx.fill()}
function sprite(rows,pal,x,y,scale){
 ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(scale,scale);let w=rows[0].length;
 rows.forEach((row,j)=>{for(let i=0;i<row.length;i++)if(pal[row[i]]){ctx.fillStyle=pal[row[i]];ctx.fillRect(i-w/2,j-rows.length/2,1.03,1.03)}});ctx.restore()
}
function lives(n){for(let i=0;i<3;i++)sprite(['.xx.xx.','xxxxxxx','xxxxxxx','.xxxxx.','..xxx..','...x...'],{x:i<n?'#ff617e':'#524365'},696+i*35,28,4)}
function burst(pool,x,y,c,n=15,s=150){for(let j=0;j<n;j++)pool.push({x,y,vx:rnd(-s,s),vy:rnd(-s,s),c,t:rnd(.18,.57)})}
function sparks(pool,dt){for(let p of pool){p.x+=p.vx*dt;p.y+=p.vy*dt;p.t-=dt}while(pool[0]?.t<0)pool.shift()}
function particles(pool){for(let p of pool)if(p.t>0)rect(p.x,p.y,p.t*10+2,p.t*10+2,p.c)}
let last=performance.now();
function frame(now){let dt=Math.min(.06,(now-last)/1000);last=now;
 if(mode==='run'){beat();while(dt>0&&mode==='run'){let d=Math.min(dt,.016);game.update(d);clock+=d;dt-=d}game.draw()}
 requestAnimationFrame(frame)}
requestAnimationFrame(frame);
