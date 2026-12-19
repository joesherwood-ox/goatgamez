'use strict';
const $=id=>document.getElementById(id),world=$('world'),touchDevice=matchMedia('(pointer:coarse)').matches;
let state='menu',sim,view,held={},muted=false,clock=0,notification=0,prevStep=0,hb=0,swipe=null,stickId=null,ax=0,az=0,locked=false,autoRun=false;
let audio,mix,drone;
const noises=new Map();
let mobile=touchDevice;
document.addEventListener('pointerdown',e=>{
 if(state!=='play'&&state!=='locking')mobile=e.pointerType==='touch'||e.pointerType==='pen';
},true);
function soundInit(){
 if(!window.AudioContext)return;
 if(!audio){
  audio=new AudioContext();
  mix=audio.createGain();mix.connect(audio.destination);
  drone=audio.createGain();drone.gain.value=0;drone.connect(mix);
  for(let hz of [40,41.2,59,81.3,123.8]){
   let o=audio.createOscillator();o.frequency.value=hz;o.connect(drone);o.start()
  }
 }
 audio.resume().catch(()=>{});mix.gain.value=muted?0:.38
}
function tone(hz,to,dur,volume,type='sine',delay=0){
 if(!audio||muted)return;
 let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+delay;
 o.type=type;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(to,t+dur);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.013);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 o.connect(g);g.connect(mix);o.start(t);o.stop(t+dur+.01)
}
function noise(len,hz,vol){
 if(!audio||muted)return;
 let src=audio.createBufferSource(),fil=audio.createBiquadFilter(),g=audio.createGain();
 let b=noises.get(len);
 if(!b){
  b=audio.createBuffer(1,Math.ceil(audio.sampleRate*len),audio.sampleRate);
  const d=b.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length)**3;
  noises.set(len,b);
 }
 src.buffer=b;fil.type='lowpass';fil.frequency.value=hz;g.gain.value=vol;
 src.connect(fil);fil.connect(g);g.connect(mix);src.start()
}
function mute(){
 muted=!muted;
 if(audio)mix.gain.value=muted?0:.38;
 $('waves').setAttribute('d',muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8m3-11q7 7 0 14');
 $('sound').title=muted?'Enable sound':'Mute sound';$('sound').setAttribute('aria-label',$('sound').title);
 if(state==='play')note(muted?'Sound off':'Sound on',1.3)
}
$('sound').onclick=mute;
if(!document.fullscreenEnabled)$('full').hidden=true;
$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>{$('full').hidden=true})};
function note(msg,sec=3.2){$('notice').textContent=msg;$('notice').hidden=false;notification=sim.t+sec}
function resetInputs(){held={};swipe=stickId=null;ax=az=0;autoRun=false;$('run').textContent='Run';$('stick').firstChild.style.transform='';$('plan').hidden=true}
// Only native pointer lock can supply continuous relative motion at a screen edge.
let attempt=0,timeoutId,keyboardOnly=false;
function unlock(){
 ++attempt;clearTimeout(timeoutId);
 document.body.classList.remove('playing','captured');
 locked=false;
 if(document.pointerLockElement===world)document.exitPointerLock();
}
function denied(id){
 if(id!==attempt||state!=='locking'||document.pointerLockElement===world)return;
 panel('capture','Mouse unlocked',
  'The game is paused. Click Lock mouse to try again. If your browser blocks it, open the game in its own tab and allow mouse control.',
  'Lock mouse',()=>play(false));
}
function lock(){
 const id=++attempt;
 state='locking';
 world.focus({preventScroll:true});
 if(document.pointerLockElement===world){onCapture();return}
 if(!world.requestPointerLock){denied(id);return}
 timeoutId=setTimeout(()=>denied(id),5000);
 try{
  // Synchronous inside Play, Resume, or Lock mouse. No timer or network before it.
  const request=world.requestPointerLock();
  if(request?.then)request.then(onCapture,err=>{console.warn('Pointer lock',err.name,err.message);denied(id)});
 }catch(err){console.warn('Lock failure',err.name,err.message);denied(id)}
}
function onCapture(){
 if(document.pointerLockElement!==world)return;
 if(state==='play'&&locked)return;
 if(state!=='locking'){unlock();return}
 clearTimeout(timeoutId);locked=true;swipe=null;
 document.body.classList.add('captured');
 startMoving();
}
document.addEventListener('pointerlockchange',()=>{
 if(document.pointerLockElement===world)onCapture();
 else if(locked){locked=false;pause()}
});
document.addEventListener('pointerlockerror',()=>denied(attempt));
function menu(){
 state='menu';unlock();resetInputs();$('layer').hidden=$('hud').hidden=world.hidden=true;$('cover').hidden=false;
 if(drone)drone.gain.value=0
}
function panel(type,title,text,button,cb){
 state=type;resetInputs();unlock();if(drone)drone.gain.value=0;
 $('recovery').hidden=type!=='capture';
 $('keys').hidden=type!=='help';$('layer').hidden=false;
 $('eyebrow').textContent=type==='lost'||type==='won'?('Breakers '+sim.count+'/3   |   '+timeString(sim.t)):'Hollow Line';
 $('heading').textContent=title;$('message').textContent=text;$('primary').textContent=button;$('primary').onclick=cb;
 $('secondary').hidden=type==='error';
}
function timeString(t){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}
function play(fresh,keysOnly=false){
 if(state==='locking'||state==='play')return;
 resetInputs();keyboardOnly=keysOnly;
 if(fresh){sim=new Shift();prevStep=hb=0;notification=0}
 world.hidden=false;$('layer').hidden=$('cover').hidden=$('hud').hidden=true;
 if(!mobile&&!keyboardOnly)lock();
 try{soundInit()}catch(e){console.warn('Audio unavailable',e);audio=mix=drone=null}
 if(mobile||keyboardOnly)startMoving();
}
function startMoving(){
 if(!view){
  try{view=station(world,sim)}
  catch(e){console.error(e);panel('error','3D unavailable','This game needs WebGL. Try opening the game in Chrome or Safari with graphics acceleration enabled.','Back',menu);return}
 }
 state='play';document.body.classList.add('playing');
 $('hud').hidden=false;$('touch').hidden=!mobile;
 $('mapBtn').textContent=mobile?'Map':'Map [M]';
 const hint=$('lookHint');clearTimeout(hint.hideTime);
 hint.hidden=mobile;
 hint.textContent=locked?'Mouse locked · Esc to pause':'Arrow keys to look · Click to lock mouse';
 if(locked)hint.hideTime=setTimeout(()=>hint.hidden=true,2600);
 if(sim.t===0){
  tone(233,42,1.6,.31,'triangle');
  note(mobile?'Drag to look. Tap Map for directions.':'Find the generators. M opens the map.',5);
 }
 if(drone)drone.gain.value=.052;
 clock=performance.now();
}
function pause(){
 if(state!=='play'&&state!=='locking')return;
 panel('pause','Paused',mobile?'Drag to look. Tap a nearby switch prompt to use it. Turn off your light to recharge.':keyboardOnly?'Use the arrow keys to look, E to interact, M for the map and F for your flashlight. Click inside the game to lock your mouse.':'Resume locks your mouse inside the game. Press Esc to release it. Use E or click to interact, M for the map and F for your flashlight.','Resume',resume)
}
function resume(){play(false,keyboardOnly)}
$('keyboard').onclick=()=>play(false,true);
$('popout').href=location.href;
function finish(){
 const won=sim.status==='won';
 panel(won?'won':'lost',won?'You escaped':'It found you',won?'The lift doors slide shut. From the other side, you hear three soft knocks.':'Keep your beam on the creature to freeze it. Back away, turn a corner, then sprint. Switch the light off when you’re safe to recharge.',won?'Play again':'Try again',()=>play(true));
 if(won){[196,247,293,392].forEach((f,i)=>tone(f,f,1.75,.17,'sine',i*.23))}
 else{noise(1.15,1100,.54);tone(200,23,1.7,.47,'sawtooth');tone(93,27,2,.4)}
}
$('begin').onclick=()=>play(true);$('pause').onclick=pause;$('secondary').onclick=menu;
$('help').onclick=()=>panel('help','Controls','Find the generators marked A, B and C, then return to the lift. Your light freezes the creature. Turn it off to recharge. On touchscreens, use the stick to move and drag to look. Tap the prompt to interact.','Play game',()=>play(true));
function actionTarget(){
 if(!$('plan').hidden)return;
 const f=sim.near();
 if(!f||f.on||(f.id==='LIFT'&&sim.count<3&&Math.cos(sim.p.yaw)>-.35))return;
 return f;
}
function use(){
 if(state!=='play'||!actionTarget())return;
 const event=sim.use();if(!event)return;
 if(event==='Escape'){finish();return}
 if(event==='Lift offline'){note('Find all three orange breakers');tone(133,90,.36,.19,'triangle');return}
 tone(145,38,.54,.38,'square');noise(.44,2350,.46);tone(500,511,.4,.09,'sine',.17);
 if(sim.count===1){note('It woke up. Aim your light at it to freeze it.',5.5);tone(90,37,3,.28,'triangle',.5)}
 else if(sim.count===2)note('Breaker '+event+' on. One more to go.');
 else{note('Power restored. Get back to the lift!',4);tone(625,625,.65,.1,'sine',.46)}
}
function light(){if(state!=='play')return;note(sim.toggle(),1.35);noise(.12,3200,.35)}
function map(){if(state==='play'){$('plan').hidden=!$('plan').hidden;$('mapBtn').textContent=$('plan').hidden?(mobile?'Map':'Map [M]'):(mobile?'Close':'Close [M]')}}
$('action').onclick=use;$('mapBtn').onclick=map;$('lamp').onclick=light;
$('run').onclick=()=>{autoRun=!autoRun;$('run').textContent=autoRun?'Walk':'Run'};
window.addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
addEventListener('keydown',e=>{
 const k=e.code;
 if(state!=='play'){
  if(e.repeat)return;
  if(k==='Escape'&&state==='help')menu();
  if(k==='Escape'&&state==='locking')pause();
  if(k==='Escape'&&state==='capture')menu();
  if(k==='KeyP'&&state==='pause')resume();
  if(k==='Enter'&&state==='menu'&&document.activeElement===document.body)play(true);
  return
 }
 if(e.metaKey||e.ctrlKey||e.altKey)return;
 e.preventDefault();held[k]=true;if(e.repeat)return;
 if(k==='KeyE'||k==='Space')use();
 if(k==='KeyF')light();if(k==='KeyQ')mute();
 if(k==='KeyP'||k==='Escape')pause();if(k==='KeyM'||k==='Tab')map();
});
addEventListener('keyup',e=>{held[e.code]=false});
function turn(x,y){
 if(state!=='play')return;
 sim.p.yaw+=x;sim.p.pitch=clamp(sim.p.pitch-y,-1.26,1.26)
}
document.addEventListener('mousemove',e=>{
 if(state!=='play'||!locked||document.pointerLockElement!==world||!$('plan').hidden)return;
 // Consume every delta, even during a fast flick. Never depend on cursor coordinates.
 turn(e.movementX*.00215,e.movementY*.00215);
});
world.oncontextmenu=e=>{if(locked)e.preventDefault()};
world.onpointerdown=e=>{
 if(state!=='play')return;
 if(!$('plan').hidden){map();return}
 if(e.pointerType==='mouse'){
  if(!locked){mobile=false;pause();play(false);return}
  if(e.button===0)use();
  return
 }
 swipe={x:e.clientX,y:e.clientY,id:e.pointerId};world.setPointerCapture(e.pointerId);
};
world.onpointermove=e=>{if(!locked&&swipe&&e.pointerId===swipe.id){
 turn((e.clientX-swipe.x)*.005,(e.clientY-swipe.y)*.005);swipe.x=e.clientX;swipe.y=e.clientY
}};
world.onpointerup=world.onpointercancel=world.onlostpointercapture=e=>{if(swipe?.id===e.pointerId)swipe=null};
let stick=$('stick');
stick.onpointerdown=e=>{stickId=e.pointerId;stick.setPointerCapture(stickId);stick.onpointermove(e)};
stick.onpointermove=e=>{
 if(stickId!==e.pointerId)return;
 let rect=stick.getBoundingClientRect(),x=e.clientX-rect.x-50,z=e.clientY-rect.y-50,d=Math.max(35,Math.hypot(x,z));
 ax=x/d;az=-z/d;stick.firstChild.style.transform='translate('+ax*31+'px,'+(-az*31)+'px)'
};
stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{if(e.pointerId!==stickId)return;stickId=null;ax=az=0;stick.firstChild.style.transform=''};
const mp=$('plan').getContext('2d');
function drawMap(){
 mp.setTransform(2,0,0,2,0,0);
 const tx=x=>40+40*x,tz=z=>40+33*z;
 mp.clearRect(0,0,560,520);
 mp.fillStyle='#e3eded';mp.font='bold 17px monospace';mp.textAlign='left';mp.fillText('STATION 13   /   POWER GRID',36,30);
 mp.fillStyle='#395052';
 for(let r=1;r<grid.length;r++)for(let c=1;c<grid[r].length;c++)if(openAt(c,r))mp.fillRect(tx(c)-20,tz(r)-16.5,40,33);
 mp.textAlign='center';
 for(let f of sim.targets){
  let a=tx(f.x/S),b=tz(f.z/S)+(f.id==='LIFT'?9:0),w=f.id==='LIFT'?58:28;
  mp.fillStyle=(f.on||(f.id==='LIFT'&&sim.count===3))?'#60efbc':'#ffb451';mp.fillRect(a-w/2,b-14,w,28);
  mp.fillStyle='#091818';mp.fillText(f.id,a,b+6)
 }
 let p=sim.p;mp.save();mp.translate(tx(p.x/S),tz(p.z/S));mp.rotate(p.yaw);mp.fillStyle='white';mp.strokeStyle='#061517';mp.lineWidth=3;
 mp.beginPath();mp.moveTo(0,-15);mp.lineTo(11,11);mp.lineTo(0,7);mp.lineTo(-11,11);mp.closePath();mp.stroke();mp.fill();mp.restore();
 mp.fillStyle='#effffb';mp.font='16px monospace';mp.fillText('▲ YOU',120,471);mp.fillStyle='#ffb451';mp.fillText('■ OFFLINE',270,471);mp.fillStyle='#60efbc';mp.fillText('■ ONLINE',434,471);mp.fillStyle='#effffb';mp.fillText('Time keeps moving. Close the map to look.',280,498)
}
let lastMission=-1,lastGame=null;
function render(){
 view.draw(sim);let f=actionTarget();
 if(lastGame!==sim||lastMission!==sim.count){
 lastMission=sim.count;lastGame=sim;
 $('count').textContent='Breakers   '+sim.count+' / 3';
 $('goal').textContent=sim.count===3?'Return to the lift':'Find '+sim.targets.slice(0,3).filter(f=>!f.on).map(f=>f.id).join(' · ');
 }
 $('action').hidden=!f;
 if(f){const prompt=(mobile?'Tap':'[E]')+(f.id==='LIFT'?(sim.count===3?'  Escape':'  Lift offline'):'  Switch on '+f.id);
 if($('action').textContent!==prompt)$('action').textContent=prompt;
 }
 $('danger').style.opacity=clamp((7-sim.distance)/6,0,1)*(sim.m.stuck?.38:.77+.18*Math.cos(sim.t*7));
 $('battery').style.transform='scaleX('+sim.charge+')';$('battery').style.background=sim.charge<.2?'#ff6647':sim.light?'#f3e1b5':'#51dda6';
 $('lungs').style.transform='scaleX('+sim.energy+')';
 $('notice').hidden=sim.t>=notification||!$('plan').hidden;
 if(!$('plan').hidden)drawMap();
}
function dtUpdate(dt){

 let key=k=>held[k]?1:0;
 turn((key('ArrowRight')-key('ArrowLeft'))*dt*2.24,(key('ArrowDown')-key('ArrowUp'))*dt*1.57);
 let stuck=sim.m.stuck,empty=sim.empty;
 sim.tick(dt,key('KeyD')-key('KeyA')+ax,key('KeyW')-key('KeyS')+az,held.ShiftLeft||held.ShiftRight||autoRun);
 if(!empty&&sim.empty)note('Light empty. Press '+(mobile?'Light':'F')+' after charging.',2.6);
 if(stuck!==sim.m.stuck&&sim.m.stuck){tone(370,52,.75,.21,'triangle');noise(.46,2900,.2)}
 if(sim.steps-prevStep>.86){prevStep=sim.steps;noise(.31,670,.49);tone(92,39,.21,.19)}
 if(sim.distance<14&&sim.t>hb){
  hb=sim.t+.32+sim.distance*.049;tone(73,41,.2,.38);tone(62,40,.16,.29,'sine',.19)
 }
}
function frame(){
 requestAnimationFrame(frame);
 if(state!=='play')return;
 if(!mobile&&!keyboardOnly&&document.pointerLockElement!==world){pause();return}
 const t=performance.now();
 let dt=clamp((t-clock)*.001,0,.185);clock=t;view.adjust(dt);
 while(dt>0&&sim.status==='active'){dtUpdate(Math.min(.025,dt));dt-=.025}
 if(sim.status==='lost'){
  state='caught';unlock();$('hud').hidden=true;
  view.draw(sim,1);
  setTimeout(finish,680);
 }else render()
}
requestAnimationFrame(frame);
