let cup=null,model=0,champion=false;
try{champion=localStorage.getItem('ts-gold')==='1';model=clamp(parseInt(localStorage.getItem('ts-ship'))||0,0,champion?3:2)}catch{}
function shipIcon(i){
 const c='#'+craftSpecs[i].color.toString(16).padStart(6,'0');
 return '<svg viewBox="0 0 110 70"><g transform="skewX(-10) translate(7 2)"><path fill="'+c+'" d="M55 0 72 31 90 18 105 60 71 54 55 65 39 54 5 60 20 18 38 31Z"/><path fill="'+(i?'#091833':'#fff')+'" d="M55 11 73 47 87 26 96 53 69 49 55 61 41 49 14 53 23 26 37 47Z"/><path d="M55 19 66 44 55 50 44 44Z" fill="#4776bf"/><path fill="#5afaff" d="M13 57h21l-5 6h-9zm63 0h21l-7 6h-9z"/></g></svg>'
}
function garage(){
 let html=craftSpecs.map((s,i)=>{
 const locked=i===3&&!champion;
 return '<button class="pick" aria-pressed="'+(model===i)+'" data-model="'+i+'" '+(locked?'disabled':'')+'>'+shipIcon(i)+'<div><b>'+s.name+'</b><small>'+(locked?'Win the Grand Prix to unlock':s.desc+' · '+Math.round(s.boost*3.6)+' km/h')+'</small></div></button>'
 }).join('');
 modal('garage','Garage',html,[['Done',home]]);
 $('where').textContent='Choose your craft';
 for(let el of $('info').querySelectorAll('.pick'))el.onclick=()=>{
  model=+el.dataset.model;try{localStorage.setItem('ts-ship',String(model))}catch{}
  sound();beep(220,650,.2);for(let b of $('info').querySelectorAll('.pick'))b.setAttribute('aria-pressed',+b.dataset.model===model)
 }
}
function prix(){
 modal('prix','Grand Prix','<p>Race all three circuits in order. The pilot with the most points wins the Solar hovercraft. Ties go to the better finish in the last race.</p>'+TRACKS.map((t,i)=>line('Round '+(i+1),t.name)).join('')+line('Points by place',prizes.join(' / '))+line('Your craft',craftSpecs[model].name),[['Start cup',()=>{cup={points:pilots.map(()=>0),round:0};choose(0,false);start()}],['Back',home]]);
 $('where').textContent='Championship  /  6 pilots'
}
function result(){
 const order=race.order(),rank=order.indexOf(race.player)+1,newRecord=!best[current]||race.time<best[current];
 if(newRecord){best[current]=race.time;try{localStorage.setItem('ts-records-v2',JSON.stringify(best))}catch{}}
 const place=rank+(['','st','nd','rd'][rank]||'th')+' place';
 let title=rank===1?'Victory!':place,summary=line('Race time',time(race.time))+line(newRecord?'New best time!':'Best time',time(best[current])),buttons;
 if(cup){
  const last=cup.round===2;
  order.forEach((a,i)=>cup.points[a.i]+=prizes[i]);
  const board=order.slice().sort((a,b)=>cup.points[b.i]-cup.points[a.i]);
  const won=last&&board[0].i===0;
  if(won){
   title='Cup champion!';
   summary='<p>Solar unlocked! Select your gold hovercraft in the garage.</p>'+summary;
   champion=true;try{localStorage.setItem('ts-gold','1')}catch{}
  }else if(last)title='Cup results';
  summary+=line(place,'+'+prizes[rank-1]+' points')+board.map((a,i)=>'<div class="line '+(!a.i?'me':'')+'"><span>'+(i+1)+'. '+a.name+'</span><b>'+cup.points[a.i]+' pts</b></div>').join('');
  buttons=last?[[won?'Garage':'New cup',()=>{home();if(won)garage();else prix()}],['Menu',home]]:[['Next race',()=>{choose(++cup.round);start()}],['Quit cup',home]];
 }else{
  summary+=line('Fastest lap',time(Math.min(race.split,race.time-race.split)))+line('Top speed',Math.round(race.peak*3.6)+' km/h')+line('Best pad streak',race.maxChain)+line('Barrel rolls',race.jumps);
  buttons=[['Race again',start],['Next track',()=>{choose(current+1);start()}],['Menu',home]]
 }
 modal('result',title,summary,buttons);
 [330,440,554,659,880].forEach((f,i)=>beep(f,f,.48,.24,'triangle',i*.11))
}
function help(){
 modal('help','How to race','<p>Acceleration is automatic. Dodge red barriers. Hit three blue pads in a row for overdrive.</p>'+line('Steer',touch?'Left / right':'A / D or ← / →')+line('Boost',touch?'Boost':'Space')+line('Brake or drift',touch?'Drift':'S or ↓')+line('Pause',touch?'Ⅱ':'Esc or P')+'<p class="hint"><strong>Drift</strong> by braking and steering into a bend. Release the brake for a burst. Follow a rival closely to refill boost.</p><p class="hint"><strong>Jump</strong> off yellow ramps and hold boost in the air to barrel roll for a landing bonus.</p>'+ (best[current]?line('Best time',time(best[current])):''),[['Quick race',start],['Back',home]])
}
function effects(){
 const p=race.player,L=track.L;
 const near=arr=>arr.map(obj=>({...obj,d:mod(obj.s-p.s,L)})).sort((a,b)=>a.d-b.d)[0];
 const h=near(track.barriers),r=near(track.ramps);
 let msg='',kind='';
 if(p.air){msg=p.trick?'Barrel roll!':(touch?'Tap boost':'Press Space')+' to roll';kind='gold'}
 else if(r&&r.d<104&&r.d<h.d){msg='Jump ramp · '+(r.x<0?'Left':'Right');kind='gold'}
 else if(h.d<118){msg='Barrier · '+(h.x>1?'Keep left':h.x< -1?'Keep right':'Avoid center');kind='danger'}
 else if(race.time<5&&race.lap===1)msg=touch?'Steer and hold Boost':'A / D  Steer    ·    Space  Boost';
 else if(race.drafting)msg='Slipstream  + energy';
 else if(!race.shake&&race.time<13)msg=touch?'Drift through turns':'Hold S while turning to drift';
 if($('guide').textContent!==msg){$('guide').textContent=msg;$('guide').className=kind}
 const charge=race.over?3:race.chain%3;
 if($('chain').dataset.charge!=charge){
  $('chain').dataset.charge=charge;
  $('chain').innerHTML=(race.over?'Overdrive':'Pad combo')+[0,1,2].map(i=>'<b class="'+(charge>i?'lit':'')+'"></b>').join('')
 }
 $('power').textContent=race.over?'OVERDRIVE':race.drift?'DRIFT '+Math.round(race.drift*100)+'%':p.boost?'BOOSTING':race.drafting?'DRAFTING':'';
 const cv=$('effects'),w=innerWidth,v=innerHeight;
 if(cv.width!==w||cv.height!==v){cv.width=w;cv.height=v}
 const c=cv.getContext('2d');c.clearRect(0,0,w,v);
 if(p.boost||race.sparks||race.drift){
  const sparks=race.sparks||race.drift;
  c.lineWidth=sparks?2.4:1.5;
  c.strokeStyle=sparks?'#ffbc39':race.over?'#ff7fff':'#b9ffff';
  for(let j=0;j<45;j++){
   const a=j*2.39,u=(race.time*(2.4+j%3*.4)+j*.318)%1;
   c.globalAlpha=(1-u)*.72;c.beginPath();
   for(let i=0;i<2;i++){
    const d=sparks?.04+u*.24+i*.013:.34+u*.31+i*.08;
    const x=w*.5+Math.cos(a)*d*w,y=v*(sparks?.73:.49)+Math.sin(a)*d*v;
    if(i)c.lineTo(x,y);else c.moveTo(x,y)
   }
   c.stroke()
  }
 }
}
