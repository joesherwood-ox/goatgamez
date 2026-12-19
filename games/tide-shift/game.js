'use strict';
const $=id=>document.getElementById(id);
let resolution=1,samples=0,elapsed=0;
let current=0,mode='home',race,renderer,view,track,clock,cd,notice=0,pressed={},pointers=new Map(),muted=false;
let audio,out,engine,amp,seq=0,nextNote=0;
let best=[0,0,0];try{best=JSON.parse(localStorage.getItem('ts-records-v2'))||best}catch(e){}
function time(t){return Math.floor(t/60)+':'+(Math.floor(t)%60).toString().padStart(2,'0')+'.'+(Math.floor(t*100)%100).toString().padStart(2,'0')}
function sound(){
 if(!window.AudioContext)return;
 try{
 if(!audio){
  audio=new AudioContext();out=audio.createGain();out.connect(audio.destination);
  engine=audio.createOscillator();engine.type='triangle';amp=audio.createGain();amp.gain.value=0;engine.connect(amp);amp.connect(out);engine.start()
 }
 out.gain.value=muted?0:.37;audio.resume().catch(()=>{})
 }catch(e){audio=null}
}
function beep(from,to,length=.15,gain=.18,type='sine',wait=0){
 if(!audio||muted)return;
 const o=audio.createOscillator(),g=audio.createGain(),a=audio.currentTime+wait;
 o.type=type;o.frequency.setValueAtTime(from,a);o.frequency.exponentialRampToValueAtTime(to,a+length);
 g.gain.setValueAtTime(.001,a);g.gain.linearRampToValueAtTime(gain,a+.012);g.gain.exponentialRampToValueAtTime(.001,a+length);
 o.connect(g);g.connect(out);o.start(a);o.stop(a+length+.01)
}
function music(){
 if(!audio||muted)return;
 const t=audio.currentTime;engine.frequency.setTargetAtTime(30+race.player.v*1.46,t,.06);amp.gain.setTargetAtTime(.095,t,.03);
 if(nextNote<t)nextNote=t;
 while(nextNote<t+.1){
  let root=[[110,87.31,130.81,98],[98,116.54,87.31,103.83],[82.41,123.47,98,110]][current][Math.floor(seq/16)%4],delay=nextNote-t;
  if(seq%4===0)beep(155,32,.18,.27,'sine',delay);
  if(seq%2===1)beep(root,root,.17,.12,'triangle',delay);
  if([0,3,6,10,12,15].includes(seq%16)){
   let n=root*[4,6,8,12,8,6,4,6][Math.floor(seq%16/2)];beep(n,n,.22,.054,'sine',delay)
  }
  if(seq%4===2)beep(1100,3100,.047,.028,'square',delay);nextNote+=[.1171875,.11194,.10417][current];seq++
 }
}
function quiet(){if(amp){amp.gain.cancelScheduledValues(audio.currentTime);amp.gain.setValueAtTime(0,audio.currentTime)}}
document.querySelectorAll('.sound').forEach(b=>b.onclick=()=>{
 muted=!muted;sound();if(!muted)beep(440,660);
 document.querySelectorAll('.sound').forEach(x=>{x.querySelector('use').setAttribute('href',muted?'#off':'#vol');x.setAttribute('aria-label',muted?'Enable sound':'Mute sound')})
});
$('expand').hidden=!document.fullscreenEnabled;
$('expand').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('expand').hidden=true}};
const cards=TRACKS.map(({name,level},i)=>{
 const b=document.createElement('button');b.className='course';b.style.cssText='--y:'+i*50+'%;--c:'+['#83fc77','#ffb632','#ff5b96'][i];
 b.innerHTML='<strong>'+name+'</strong><span class="level"><i></i>'+level+'</span><em aria-hidden="true">✓</em>';
 b.onclick=()=>choose(i);$('courses').appendChild(b);return b
});
function choose(i,tone=true){
 current=mod(i,3);cards.forEach((b,j)=>b.setAttribute('aria-pressed',j===current));
 if(tone){sound();beep(350,610,.12,.17)}
}
choose(0,false);
function clearInput(){pressed={};pointers.clear()}
function home(){
 cup=null;
 quiet();clearInput();mode='home';$('overlay').hidden=$('hud').hidden=$('world').hidden=true;$('home').hidden=false;
}
function modal(name,title,msg,buttons){
 mode=name;quiet();clearInput();$('where').textContent=(cup?'Cup '+(cup.round+1)+' / 3  ·  ':'')+TRACKS[current].name+'  /  2 laps';$('overlay').hidden=false;$('overlay').scrollTop=0;$('title').textContent=title;$('info').innerHTML=msg;
 $('buttons').replaceChildren();
 buttons.forEach(([label,fn],i)=>{const b=document.createElement('button');b.textContent=label;if(!i)b.className='main';b.onclick=fn;$('buttons').appendChild(b)});
 $('buttons').firstChild.focus({preventScroll:true})
}
const touch=matchMedia('(pointer:coarse)').matches;
const line=(k,v)=>'<div class="line"><span>'+k+'</span><b>'+v+'</b></div>';
$('controls').onclick=help;$('garage').onclick=garage;$('prix').onclick=prix;
function pause(){
 if(mode!=='race'&&mode!=='ready')return;
 const prev=mode;
 modal('paused','Paused',line('Race time',time(race.time))+line('Position',(race.order().indexOf(race.player)+1)+' / 6'),[['Resume',()=>{mode=prev;$('overlay').hidden=true;clock=performance.now();sound()}],['Restart',start],['Menu',home]])
}
$('pause').onclick=pause;
function resize(){
 if(!renderer)return;renderer.setPixelRatio(Math.min(1.75,devicePixelRatio,Math.sqrt(2200000/(innerWidth*innerHeight)))*resolution);renderer.setSize(innerWidth,innerHeight,false);
 if(view&&race&&mode!=='home')view.draw(race,.05)
}
function start(){
 clearInput();sound();quiet();notice=0;
 $('toast').textContent='';$('overlay').hidden=true;
 try{
  if(!renderer){
   const probe=document.createElement('canvas').getContext('webgl2'),ext=probe?.getExtension('WEBGL_debug_renderer_info');
   const software=ext&&/swiftshader|llvmpipe|software/i.test(probe.getParameter(ext.UNMASKED_RENDERER_WEBGL));
   probe?.getExtension('WEBGL_lose_context')?.loseContext();
   resolution=software?.62:1;
   renderer=new T.WebGLRenderer({canvas:$('world'),antialias:!software,alpha:false,powerPreference:'high-performance'});resize()
  }
  if(!view||track.id!==current||view.model!==model){if(view)view.dispose();view=null;track=circuit(current);view=buildWorld(renderer,track,model);prepareMap()}
  race=new Race(track,model);cd=3;mode='ready';seq=0;nextNote=0;
  $('home').hidden=true;$('world').hidden=$('hud').hidden=false;
  $('count').textContent=3;view.draw(race,1);hud();clock=performance.now();beep(460,460,.22)
 }catch(e){console.error(e);modal('error','3D unavailable','<p>Try Chrome or Safari with graphics acceleration turned on.</p>',[['Menu',home]])}
}
$('start').onclick=start;
let mx,mz,scale,routeLine;
const mapCtx=$('map').getContext('2d');
function prepareMap(){
 const x=track.frames.map(f=>f.pos.x),z=track.frames.map(f=>f.pos.z);
 let l=Math.min(...x),r=Math.max(...x),t=Math.min(...z),b=Math.max(...z);
 scale=Math.min(327/(r-l),266/(b-t));mx=194-(r+l)*scale/2;mz=164-(b+t)*scale/2;
 routeLine=new Path2D();for(let i=0;i<track.L;i+=5)routeLine.lineTo(mx+x[i]*scale,mz+z[i]*scale);routeLine.closePath()
}
function mapDraw(){
 const c=mapCtx;c.clearRect(0,0,388,328);c.lineJoin='round';
 c.strokeStyle='#051332bf';c.lineWidth=23;c.stroke(routeLine);c.strokeStyle='white';c.lineWidth=7;c.stroke(routeLine);
 for(let i=5;i>=0;i--){
  let a=race.ships[i],f=track.frames[mod(Math.floor(a.s),track.L)];
  c.beginPath();c.arc(mx+f.pos.x*scale,mz+f.pos.z*scale,i?8:14,0,TAU);c.fillStyle=i?'#6cf8ff':'#ffdf00';c.fill();c.lineWidth=4;c.strokeStyle='#051333';c.stroke()
 }
}
function hud(){
 const p=race.player;$('place').textContent=race.order().indexOf(p)+1;$('lap').textContent=race.lap+' / 2';$('timer').textContent=time(race.time);
 $('speed').textContent=Math.round(p.v*3.6);$('meter').firstChild.style.transform='scaleX('+p.energy/100+')';
 $('flash').style.opacity=p.boost>0?.48:race.shake*.53;$('flash').style.boxShadow=p.boost>0?'inset 0 0 100px #00ebff':'inset 0 0 70px #ff5700';
 if(race.time>=notice)$('toast').textContent='';
 mapDraw();effects()
}
function eventSound(e){
 function notify(t,d){notice=race.time+d;$('toast').textContent=t}
 if(e==='lap'){notify('Final lap',1.5);beep(600,1200,.48)}
 if(e==='wall'||e==='bump')beep(115,26,.3,.31,'sawtooth');
 if(e==='jump'){beep(170,770,.32)}
 if(e==='spin'){notify('Barrel roll!',.63);beep(670,1100,.6)}
 if(e==='land'){notify('Landing boost',.8);beep(140,720,.35)}
 if(e==='drift'){notify('Drift boost',.65);beep(310,915,.33)}
 if(e==='over'){notify('Overdrive!',1.35);[392,523,784].forEach((n,i)=>beep(n,2*n,.32,.2,'triangle',i*.07))}
 if(e==='barrier'){notify('Barrier hit',.68);beep(142,28,.42,.32,'sawtooth')}
 if(e==='pad'){notify('Boost +25',.68);beep(330,1160,.42,.22,'triangle')}
 if(e==='turbo')beep(115,462,.4,.16,'triangle')
}
function loop(){
 requestAnimationFrame(loop);
 if(mode!=='ready'&&mode!=='race')return;
 let now=performance.now(),raw=(now-clock)/1000,dt=clamp(raw,0,.19);clock=now;
 if(raw>0){
  samples++;elapsed+=raw;
  if(samples>=24||(samples>=5&&elapsed>1)){
   const avg=elapsed/samples;elapsed=samples=0;
   const next=avg>.055?Math.max(.55,resolution*.78):avg<.019?Math.min(1,resolution+.06):resolution;
   if(next!==resolution){resolution=next;resize()}
  }
 }
 if(mode==='ready'){
  const last=Math.ceil(cd);cd-=dt;
  if(cd<=0){mode='race';$('count').textContent='Go!';beep(900,900,.38)}
  else if(Math.ceil(cd)!==last){$('count').textContent=Math.ceil(cd);beep(460,460,.22)}
 }else{
  if(race.time>.72)$('count').textContent='';
  let on=k=>pressed[k]||Array.from(pointers.values()).includes(k);
  const controls={steer:Number(on('KeyD')||on('ArrowRight'))-Number(on('KeyA')||on('ArrowLeft')),brake:on('KeyS')||on('ArrowDown'),boost:on('Space')};
  for(let remain=dt;remain>0;remain-=1/90)race.tick(Math.min(remain,1/90),controls,eventSound);
  music()
 }
 view.draw(race,dt);hud();if(race.ended)result()
}
addEventListener('keydown',e=>{
 if(e.metaKey||e.altKey||e.ctrlKey)return;let k=e.code;
 if(mode==='race'||mode==='ready'){
  if(['ArrowLeft','ArrowRight','ArrowDown','Space','Tab'].includes(k))e.preventDefault();
  if((k==='Escape'||k==='KeyP')&&!e.repeat)pause();else pressed[k]=true;
 }else if(!e.repeat){
  if(mode==='home'){
   if(k==='ArrowRight'||k==='ArrowLeft'){e.preventDefault();choose(current+(k==='ArrowRight'?1:-1));$('start').focus()}
   if(k==='Enter'&&(document.activeElement===document.body)){e.preventDefault();start()}
  }else if(k==='Escape'||(k==='KeyP'&&mode==='paused')){if(mode==='paused')$('buttons').firstChild.click();else if(mode!=='result'||!cup)home()}
 }
});
addEventListener('keyup',e=>delete pressed[e.code]);
for(let b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,b.dataset.key)};
 b.onlostpointercapture=b.onpointerup=b.onpointercancel=e=>pointers.delete(e.pointerId)
}
addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
addEventListener('resize',resize);requestAnimationFrame(loop);
