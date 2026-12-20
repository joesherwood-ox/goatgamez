'use strict';
(()=>{
const $=id=>document.getElementById(id),land=$('land'),ctx=land.getContext('2d',{alpha:false}),map=$('map'),mm=map.getContext('2d'),panel=$('panel'),body=panel.querySelector('.body');
const {sin,cos,min,max,abs,floor,ceil,round,hypot,atan2,PI}=Math,{W,H,count,dist,species}=Game,tau=PI*2,clamp=(x,a,b)=>max(a,min(b,x));
const pict={
 sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
 moon:'M20 15A9 9 0 0 1 9 3a9.5 9.5 0 1 0 11 12Z',
 rain:'M4 15a4 4 0 0 1 2-8 6 6 0 0 1 12 1 4 4 0 0 1 1 8M9 14l-2 6m7-6-2 6m7-3-1 3',
 sound:'M3 9h4l5-5v16l-5-5H3ZM15 8q4 4 0 8m3-11q7 7 0 14',
 mute:'M3 9h4l5-5v16l-5-5H3ZM16 10l5 5m-5 0 5-5',
 pause:'M8 5v14M16 5v14',play:'M6 3l14 9-14 9Z',menu:'M3 6h18M3 12h18M3 18h18',close:'M5 5l14 14M19 5 5 19',
 sword:'M14 9 20 3h2l-1 5-5 5m-6 3-6 6-2-2 6-6m-3-1 6 6M3 3h3l16 17-2 2L3 6Zm16 10-6 6',
 aim:'M12 2v5m0 10v5M2 12h5m10 0h5M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 12h.1',
 flag:'M5 22V3m0 1c6-4 8 3 15 0v11c-7 3-9-4-15 0',
 crown:'M3 6l5 5 4-7 4 7 5-5-2 11H5Zm3 14h12',
 arrow:'M4 12h15m-7-6 7 6-7 6',
};
const svg=(name,size=20)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(name==='pause'?3.6:1.8)+'" stroke-linejoin="round" stroke-linecap="round"><path d="'+pict[name]+'"/></svg>';
$('menu').innerHTML=svg('menu');$('focus').innerHTML=svg('aim');$('objicon').innerHTML=svg('sword',27);$('rivalicon').innerHTML=svg('flag',17);$('direction').innerHTML=svg('arrow',16);
const bg=new Image(),objects=new Image(),art=new Image();bg.src='clearing.webp';objects.src='objects.webp';art.src='art.webp';
let g,side=0,selected=new Set(),group='home',mode='',paused=false,start=false,speed=1,sound=false,modal='',duel=false,host=false,suspended=false;
let w,h,px,clock=0,acc=0,camera={x:0,y:0,z:1},dest=null,hover=null,drag=null,pinch=null,pointers=new Map(),lastH=-5;
let lastHud='',lastQ='',timer=0,lastSave=0,seen=0,sky='',particles=[],marks=[],savedGroups={},keys={},lastNet=0,guestWait=false,dayTime=0;
const me=()=>g.cols[side],rival=()=>g.cols[1-side],own=()=>g.units.filter(a=>a.side===side),army=()=>own().filter(a=>selected.has(a.id));
const team=s=>s===side?'#73efd0':s===2?'#fbd18a':'#ff765e',username=s=>s===side?'Your':'Rival';
const specName=(s)=>Object.hasOwn(species,s)?species[s].name:'Ants';
const txt=(id,t)=>{if($(id).textContent!==String(t))$(id).textContent=t};
const xy=(x,y)=>({x:camera.x+(x-w/2)/camera.z,y:camera.y+(y-h/2)/camera.z});
const screen=a=>({x:w*.5+(a.x-camera.x)*camera.z,y:h*.5+(a.y-camera.y)*camera.z});
function canvasSize(cv,c){
 let r=cv.getBoundingClientRect();const W=round(r.width*px),H=round(r.height*px);
 if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
 c.setTransform(px,0,0,px,0,0);
 return [r.width,r.height]
}
function resize(){
 px=min(1.8,devicePixelRatio||1);[w,h]=canvasSize(land,ctx);canvasSize(map,mm);
 if(!start||!camera.z)center(true);
 constrain();
}
function constrain(){
 camera.z=clamp(camera.z,max(w/W,h/H),max(2.5,w/W,h/H));
 const cw=w/2/camera.z,ch=h/2/camera.z;
 camera.x=clamp(camera.x,cw,W-cw);camera.y=clamp(camera.y,ch,H-ch);
}
function center(instant=false){
 const c=me(),z=max(max(w/W,h/H),min(w/(w<560?690:w<760?890:1020),h/615,1.65),w<560?.51:0);
 let x=c.x+(side?-1:1)*(w<760?17:64);
 if(instant){camera={x,y:c.y,z};dest=null;constrain()}else dest={x,y:c.y,z}
}
function zoom(f,x=w/2,y=h/2){
 let p=xy(x,y);camera.z*=f;dest=null;constrain();let q=xy(x,y);camera.x+=p.x-q.x;camera.y+=p.y-q.y;constrain()
}
function moveCamera(dt){
 const x=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),y=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);
 if((x||y)&&!modal){dest=null;camera.x+=x*540*dt/camera.z;camera.y+=y*540*dt/camera.z}
 if(dest){let k=1-Math.exp(-dt*10);for(let a of ['x','y','z'])camera[a]+=(dest[a]-camera[a])*k}
 constrain()
}
const vis=a=>a.side===side||dist(a,me())<330+g.daylight*80||g.sites.some(s=>s.side===side&&dist(a,s)<260)||g.units.some(u=>u.side===side&&abs(u.x-a.x)<282&&dist(u,a)<196+g.daylight*86);
const visible=(a,margin=105)=>abs(a.x-camera.x)<w*.5/camera.z+margin&&abs(a.y-camera.y)<h*.5/camera.z+margin;
function ring(c,x,y,rx,ry,color,width,fill=false){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);
 if(fill){c.fillStyle=color;c.fill()}else{c.lineWidth=width;c.strokeStyle=color;c.stroke()}
}
function box(c,x,y,w,h,r,fill,stroke){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
 if(stroke){c.lineWidth=1;c.strokeStyle=stroke;c.stroke()}
}
function object(id,x,y,W,H){
 if(!objects.naturalWidth)return;
 const half=objects.naturalWidth/2;
 ctx.drawImage(objects,(id%2)*half+(id%2?3:0),floor(id/2)*half,half-4,half-2,x-W/2,y-H/2,W,H);
}
function itemIcon(i,x,y,size){
 if(!art.naturalWidth)return;
 let d=art.naturalWidth/4;ctx.save();ctx.beginPath();ctx.arc(x,y,size/2,0,tau);ctx.clip();ctx.drawImage(art,(i%4)*d,floor(i/4)*d,d,d,x-size/2,y-size/2,size,size);ctx.restore()
}
function label(c,name,x,y,color,hp,icon=-1){
 c.save();c.font='600 13px -apple-system,Arial,sans-serif';let length=c.measureText(name).width+20+(icon>=0?20:0),bar=hp!=null;
 const h=bar?33:25;x=round(x);y=round(y);
 c.shadowBlur=5;c.shadowColor='#180e0a80';c.shadowOffsetY=2;box(c,x-length/2,y-h/2,length,h,6,'#111b16ed',color+'b8');c.shadowBlur=c.shadowOffsetY=0;
 c.fillStyle='#fff5de';c.textAlign='center';c.textBaseline='middle';c.fillText(name,x+(icon>=0?10:0),y-(bar?4:0)+.5);
 if(icon>=0)itemIcon(icon,x-length/2+13,y-(bar?4:0),18);
 if(bar){box(c,x-length*.5+7,y+6,length-14,4,2,'#070806');box(c,x-length*.5+7,y+6,max(0,(length-14)*hp),4,2,color)}
 c.restore()
}
function paintCol(c){
 const r=88+(c.level-1)*4;const sel=c===me()&&!selected.size;
 ctx.save();ctx.translate(c.x,c.y);
 ring(ctx,3,7,r+1,r*.82,'#2d180b88',1,true);
 if(sel||hover===c){
   ring(ctx,0,0,r+11,r*.83+11,'#15211b90',5);
   ring(ctx,0,0,r+11,r*.83+11,team(c.side),2.2);
   ring(ctx,0,0,r+15,r*.83+15,'#fff1bd90',.9);
   for(let i of [-1,1]){ctx.fillStyle=team(c.side);ctx.beginPath();ctx.moveTo(i*(r+6),0);ctx.lineTo(i*(r+14),-6);ctx.lineTo(i*(r+20),0);ctx.lineTo(i*(r+14),6);ctx.fill()}
 }
 object(0,0,0,r*2.24,r*1.85);
 if(c.work){
  ctx.strokeStyle='#ffe598';ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(0,0,r+7,r*.83+7,0,-PI/2,-PI/2+tau*(1-c.work.left/c.work.time));ctx.stroke()
 }
 ctx.restore()
}
const foodArt={leaf:7,protein:5,nectar:4},foodType={nectar:1,protein:2,leaf:3},foodColor={nectar:'#fbd36d',protein:'#ff9770',leaf:'#bfe786'};
function paintFood(a){
 const d=(a.cap<60?80:114)*(.68+.32*min(1,a.stock/15));
 ctx.save();ctx.translate(a.x,a.y);
 if(a.stock<1)ctx.globalAlpha=.36;
 if(hover===a)ring(ctx,0,2,d*.58,d*.49,foodColor[a.type],2.5);
 ring(ctx,3,9,d*.45,d*.33,'#35220b63',0,true);object(foodType[a.type],0,0,d,d*.92);
 ctx.restore()
}
function paintSite(s){
 ctx.save();ctx.translate(s.x,s.y);
 const tint=s.side===-1?'#f4d285':team(s.side);
 ctx.setLineDash([9,8]);ring(ctx,0,0,110,96,tint+'bc',1.8);ctx.setLineDash([]);
 ring(ctx,0,0,110,96,tint+'17',0,true);
 if(s.control){ctx.beginPath();ctx.ellipse(0,0,107,93,0,-PI/2,-PI/2+abs(s.control)*tau/100);ctx.lineWidth=4;ctx.strokeStyle=team(s.control>0?0:1);ctx.stroke()}
 object(0,0,0,90,71);
 ctx.lineWidth=4;ctx.strokeStyle='#3d2612';ctx.beginPath();ctx.moveTo(-6,6);ctx.lineTo(-6,-64);ctx.stroke();
 ctx.beginPath();ctx.moveTo(-6,-61);ctx.quadraticCurveTo(14,-68+sin(clock*3)*6,35,-53+sin(clock*3)*6);ctx.lineTo(20,-45);ctx.lineTo(35,-34+sin(clock*3)*6);ctx.lineTo(-6,-38);ctx.closePath();ctx.fillStyle=tint;ctx.fill();ctx.lineWidth=1.7;ctx.stroke();
 ctx.restore()
}
const memoRoutes=new Map();
function trails(){
 ctx.save();ctx.lineCap='round';
 const pairs=new Set();
 for(const a of g.units){
  if(a.side!==side||!a.target||!['auto','forage'].includes(a.order)||pairs.has(a.target))continue;
  const f=g.food.find(f=>f.id===a.target);if(!f)continue;pairs.add(a.target);
  const c=me();ctx.beginPath();ctx.moveTo(c.x,c.y);
  let tag=[c.x,c.y,f.x,f.y].join('/');if(!memoRoutes.has(tag))memoRoutes.set(tag,Game.path(c,f));let route=memoRoutes.get(tag);for(let id of route){const p=Game.vertices[id];ctx.lineTo(p.x,p.y)}
  ctx.lineTo(f.x,f.y);ctx.strokeStyle='#ffeb9a99';ctx.setLineDash([2,12]);ctx.lineWidth=3;ctx.lineDashOffset=-clock*16;ctx.stroke()
 }
 ctx.setLineDash([]);ctx.restore()
}
function drawMini(){
 const mw=map.clientWidth,mh=map.clientHeight,mx=mw/W,my=mh/H;
 mm.fillStyle='#302513';mm.fillRect(0,0,mw,mh);
 if(bg.naturalWidth)mm.drawImage(bg,0,0,mw,mh);
 mm.fillStyle='#1019127a';mm.fillRect(0,0,mw,mh);
 for(let a of g.food)if(a.stock>2)ring(mm,a.x*mx,a.y*my,1.7,1.7,foodColor[a.type],1,true);
 for(let a of g.sites){mm.fillStyle=a.side===-1?'#fff5cf':team(a.side);mm.fillRect(a.x*mx-2.5,a.y*my-2.5,5,5)}
 for(let a of g.units)if(vis(a)){mm.fillStyle=team(a.side);mm.fillRect(a.x*mx-1,a.y*my-1,2.5,2.5)}
 for(let a of g.cols){
  ring(mm,a.x*mx,a.y*my,5,5,'#111913',1,true);ring(mm,a.x*mx,a.y*my,4,4,team(a.side),1,true);
 }
 const view=xy(0,0);mm.strokeStyle='#fff5dc';mm.lineWidth=1.35;
 mm.strokeRect(view.x*mx+.7,view.y*my+.7,mx*w/camera.z-1.4,my*h/camera.z-1.4)
}
function paint(){
 const c=ctx,z=camera.z;
 c.setTransform(px,0,0,px,0,0);c.save();c.translate(w/2,h/2);c.scale(z,z);c.translate(-camera.x,-camera.y);
 if(bg.naturalWidth)c.drawImage(bg,0,0,W,H);else {c.fillStyle='#67482c';c.fillRect(0,0,W,H)}
 c.fillStyle='rgba(32,21,13,.095)';c.fillRect(0,0,W,H);
 trails();
 for(let a of g.sites)if(visible(a))paintSite(a);
 for(let a of g.food)if((a.stock>=1||a.refill)&&visible(a))paintFood(a);
 for(let a of g.cols)if(visible(a,180))paintCol(a);
 if(me().rally&&!selected.size){
  const p=me().rally;
  c.save();c.setLineDash([6,7]);c.beginPath();c.moveTo(me().x,me().y);c.lineTo(p.x,p.y);c.strokeStyle=team(side);c.lineWidth=2;c.stroke();c.setLineDash([]);ring(c,p.x,p.y,24,17,team(side),2);
  c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x,p.y-49);c.lineTo(p.x+35,p.y-41);c.lineTo(p.x,p.y-31);c.fillStyle=team(side);c.fill();c.strokeStyle='#193129';c.stroke();c.restore()
 }
 for(const a of g.units){
   if(!visible(a,64)||!vis(a))continue;
   let L=a.side===2?65:a.kind==='major'?42:32;
   let sel=selected.has(a.id);
   if(sel||a===hover){ring(c,a.x,a.y,L*.69,L*.52,'#0d231a8f',3.7/z);ring(c,a.x,a.y,L*.69,L*.52,team(a.side),1.9/z)}
   if(a.px!=null){
     const k=.42;
     a.px+=(a.x-a.px)*k;a.py+=(a.y-a.py)*k;
     a.pa+=atan2(sin(a.angle-a.pa),cos(a.angle-a.pa))*k;
     a.pp+=atan2(sin(a.phase-a.pp),cos(a.phase-a.pp))*k
   }
   Creatures.draw(c,a.kind,a.px??a.x,a.py??a.y,a.pa??a.angle,L,a.pp??a.phase,{side:a.side===2?2:a.side===side?0:1,moving:a.speed>1,attack:a.atk,cargo:a.cargo,t:clock});
   if(a.hp<a.max*.97||a===hover){box(c,a.x-14,a.y-L*.74,28,4,1,'#160d0a');box(c,a.x-13,a.y-L*.74+1,26*a.hp/a.max,2,1,team(a.side))}
 }
 for(let p of particles){let age=clock-p.t;if(age>=.7)continue;
  c.globalAlpha=1-age/.7;ring(c,p.x+p.vx*age,p.y+p.vy*age+age*age*85,p.r,p.r,p.color,1,true);
 }
 c.globalAlpha=1;
 for(let p of marks){
   const age=clock-p.t;if(age>=1.2)continue;
   c.globalAlpha=1-age/1.2;ring(c,p.x,p.y,10+age*43,7+age*32,p.color,3/z);
   ring(c,p.x,p.y,5,4,p.color,2/z,true);
 }
 c.restore();c.globalAlpha=1;
 if(g.daylight<1){c.fillStyle='rgba(12,29,65,'+(.57*(1-g.daylight))+')';c.fillRect(0,0,w,h)}
 if(g.rain){
   c.fillStyle='#50668640';c.fillRect(0,0,w,h);c.beginPath();c.strokeStyle='#c8e5ff70';c.lineWidth=1;
   for(let i=0;i<w*.25;i++){let x=(i*159.43+clock*240)%w,y=(i*391.23+clock*650)%h;c.moveTo(x,y);c.lineTo(x+5,y+14)}c.stroke()
 }else{
   for(let i=0;i<36;i++){
    c.globalAlpha=.4+.35*sin(clock*1.4+i);ring(c,((i*87.32+clock*13)%w),((i*413.35+sin(clock*.72+i)*22+h)%h),1.3,1.3,'#fff6a5',0,true)
   }
   c.globalAlpha=1
 }
 for(let a of g.cols)if(visible(a)){
  let p=screen(a);if(a.side!==side&&!vis(a))label(c,'Rival nest',p.x,p.y-92*z-19,team(a.side),null);
  else label(c,a.side===side?'Queen’s Nest':'Rival queen',p.x,p.y-(91+4*(a.level-1))*z-18,team(a.side),a.hp/a.max,2)
 }
 for(let a of g.sites)if(visible(a)){
  const p=screen(a);label(c,a.side<0?'Outpost':a.side===side?'Your outpost':'Rival outpost',p.x,p.y-67*z-16,a.side<0?'#ebcd84':team(a.side),a.control!==0?abs(a.control)/100:null)
 }
 for(let a of g.food)if(visible(a)&&a.stock>=1){
  if(a.type==='leaf'&&me().species!=='leaf'&&hover!==a)continue;
  const p=screen(a);if(p.x<0||p.x>w||p.y<0||p.y>h-8)continue;const name=a===hover?(a.type[0].toUpperCase()+a.type.slice(1)+'  '):'';
  label(c,name+floor(a.stock),clamp(p.x,name?62:34,w-(name?62:34)),p.y-(a.cap<60?35:51)*z-10,foodColor[a.type],null,foodArt[a.type])
 }
 if(hover?.side===2&&hover.hp>0&&vis(hover)){let p=screen(hover);label(c,hover.kind==='spider'?'Wolf spider':'Ground beetle',p.x,p.y-58*z-12,team(2),hover.hp/hover.max)}
 if(drag?.moved&&drag.action==='box'){
   c.lineWidth=1.5;c.strokeStyle='#c3ffe5';c.fillStyle='#99ffe039';
   c.fillRect(drag.x,drag.y,drag.ex-drag.x,drag.ey-drag.y);c.strokeRect(drag.x,drag.y,drag.ex-drag.x,drag.ey-drag.y);
 }
 drawMini()
}

const effects=(k)=>{if(sound)AntSound.event(k)};
function notice(s,alarm=false){
 clearTimeout(timer);txt('message',s);$('message').className=alarm?'show alert':'show';
 timer=setTimeout(()=>$('message').className='',alarm?4600:2450)
}
function feedback(){
 for(const e of g.events){
  if(e.id<=seen)continue;seen=e.id;
  if(e.key==='death'&&visible(e)){
    const color=e.side===side?'#093e31':'#7e210c';
    for(let i=0;i<9;i++)particles.push({...e,t:clock,r:1.3+Math.random()*2.6,color,vx:Math.random()*100-50,vy:Math.random()*65-70});
    if(e.side===side)effects('hurt');
  }
  if(e.side!==-1&&e.side!==side)continue;
  if(e.key==='ping')marks.push({...e,t:clock,color:e.text==='attack'?'#ff765e':'#bdffe1'});
  if(e.key==='hatch'&&['major','worker'].includes(e.text))marks.push({...e,t:clock,color:'#fbe6ae'});
  else if(['hatch','danger','weather','claim','slain'].includes(e.key))notice(e.text,e.key==='danger');
  if(e.key!=='ping'&&e.key!=='death'&&e.key!=='deposit')effects(e.key);
 }
 particles=particles.filter(p=>clock-p.t<.7);marks=marks.filter(p=>clock-p.t<1.2)
}
const prices=(kind,c=me())=>{const [n,p,t]=Game.price(c,kind);return n+' nectar · '+p+' protein · '+t+'s'};
const nestActions=[
 ['worker',0,'Worker','Q','Raise a worker to collect nectar and protein.'],
 ['major',1,'Soldier','E','Raise a large worker to defend your colony and raid rivals.'],
 ['expand',3,'Expand','X','Dig another chamber. Gain 15 capacity and faster brood care.'],
 ['rally',8,'Rally','T','Set where new soldiers gather. Target your nest to reset it.'],
 ['nest',11,'Inside nest','N','Visit the queen and develop your colony.']
];
const orders=[
 ['move',8,'Move','Q','Move to a point without stopping to fight.'],
 ['forage',7,'Forage','E','Choose a flower or insect. Soldiers guard gathering workers.'],
 ['attack',9,'Attack','R','Attack a target or advance through enemies to a location.'],
 ['guard',10,'Guard','G','Defend a location. Guard outposts to claim them.'],
 ['return',3,'Recall','X','Return to the nest. Workers resume gathering.']
];
const helpMode={rally:'Choose where new soldiers should gather',attack:'Choose an enemy or the rival nest',move:'Choose a destination',forage:'Choose a flower or fallen insect',guard:'Choose an area or outpost to defend'};
const artIcon=i=>'<i class="art rowart a'+i+'"></i>';
function drawCommands(){
 const c=me(),units=selected.size>0;
 const list=units?orders:nestActions;
 $('actions').innerHTML=list.map(([k,i,n,key,desc])=>'<button data-do="'+k+'" data-help="'+n+' · '+key+'\n'+desc+(Game.price(c,k)?'\n'+prices(k):'')+'" id="cmd-'+k+'" class="command"><div class="pic art a'+i+'"><kbd>'+key+'</kbd><i class="progress"></i></div><span>'+n+'</span></button>').join('');
 $('portrait').dataset.do=units?'focus':'nest';$('portrait').ariaLabel=units?'Focus on selection':'View queen chamber';
}
function seconds(n){return String(floor(n/60)).padStart(2,'0')+':'+String(floor(n%60)).padStart(2,'0')}
function hud(force=false){
 const c=me(),workers=count(g,side,'worker'),soldiers=count(g,side,'major'),total=workers+soldiers,ants=army();
 selected=new Set(ants.map(a=>a.id));
 if(!ants.length){if(mode!=='rally')mode='';group='home'}
 $('launch').hidden=start||!!ants.length||!!modal||!!mode;
 $('split').hidden=ants.length<2;$('gall').hidden=ants.length>1&&w<520;
 const multi=!!ants.length,sw=ants.filter(a=>a.kind==='worker').length,ss=ants.length-sw;
 let key=[group,c.species,c.level,sw,ss].join('-');
 if(key!==lastHud||force){
  drawCommands();lastHud=key;
  const title=multi?(sw&&ss?'Mixed group':sw?'Worker'+(sw===1?'':'s'):'Soldier'+(ss===1?'':'s')):'Queen’s Nest';
  txt('title',title+(multi?' × '+ants.length:''));txt('type',specName(c.species));
  $('portrait').innerHTML='<i class="art a'+(multi?(ss?1:0):2)+'"></i>';
  for(let k of ['home','workers','soldiers','all'])$('g'+k).classList.toggle('active',group===k);
 }
 const maxHP=multi?ants.reduce((sum,a)=>sum+a.max,0):c.max,hp=multi?ants.reduce((sum,a)=>sum+a.hp,0):c.hp;
 const q=c.queue,task=c.work;
 $('hp').style.width=clamp(hp/maxHP*100,0,100)+'%';
 $('hp').style.backgroundColor=hp/maxHP<.4?'#e07854':'';
 const descr={move:'Moving',guard:'Guarding',attack:'Attacking',forage:'Foraging',auto:'Foraging',return:'Returning'};
 const status=multi?(ants.every(a=>a.order===ants[0].order)?descr[ants[0].order]:'Mixed orders'):'Level '+c.level;
 const statusLine=task&&!multi?({expand:'Expanding',power:'Strong jaws',armor:'Cuticle',repair:'Repair'})[task.kind]+' · '+ceil(task.left)+'s':status;
 txt('values',ceil(hp)+' / '+maxHP+' HP    ·    '+statusLine);
 for(let [key,val] of Object.entries({nectar:floor(c.nectar),protein:floor(c.protein),pop:total,cap:' / '+c.cap,workers,soldiers,all:total,brood:q.length,day:'Day '+(floor(g.t/Game.day)+1),time:seconds(g.t),speed:speed+'×'}))txt(key,val);
 const qq=q.map(a=>a.kind).join(':')+(multi?'s':'');
 if(lastQ!==qq||force){
  lastQ=qq;
  $('queue').innerHTML=multi?'':q.map((a,i)=>'<button class="art a'+(a.kind==='worker'?0:1)+'" aria-label="Cancel queued '+(a.kind==='worker'?'worker':'soldier')+'" data-do="cancel-'+i+'" data-help="Cancel brood for a full refund"></button>').join('')
 }
 if(!multi&&q.length)$('queue').firstChild?.style.setProperty('--pct',100*(1-q[0].left/q[0].time)+'%');
 for(let [k] of multi?orders:nestActions){
  let el=$('cmd-'+k);el.classList.toggle('armed',mode===k);
  if(k!=='nest'&&k!=='rally'&&!multi){
   el.classList.toggle('dim',!!Game.purchase(g,side,k,false));
   let progress=k==='expand'?task:q[0];
   el.style.setProperty('--pct',progress?.kind===k?100*(1-progress.left/progress.time)+'%':'0%');
  }
 }
 const skyState=g.rain?'rain':g.daylight>.44?'sun':'moon';
 if(sky!==skyState||force){$('sun').innerHTML=svg(skyState,26);sky=skyState}
 let held=g.sites.filter(s=>s.side===side).length,them=g.sites.filter(s=>s.side===1-side).length;
 txt('control',them===3?'Rival controls all · '+ceil(35-rival().held)+'s left':held===3?'Hold for '+ceil(35-c.held)+'s to win':held+them>0?'Outposts   '+held+' / 3   ·   Rival   '+them+' / 3':'Or hold all 3 outposts for 35s');
 $('control').classList.toggle('alert',them===3);
 const diff=atan2(rival().y-camera.y,rival().x-camera.x);
 $('direction').style.transform='rotate('+diff+'rad)';
 $('rival').hidden=visible(rival(),-48);
 $('hint').hidden=!multi&&!mode;
 if(multi||mode)txt('hint',mode?helpMode[mode]:matchMedia('(pointer:coarse)').matches?'Tap a target to give orders':'Right-click to give orders');
 if(force){
  $('pause').innerHTML=svg(paused?'play':'pause');$('pause').ariaLabel=paused?'Resume':'Pause';$('banner').hidden=!paused||!!modal;
  $('sound').innerHTML=svg(sound?'sound':'mute');$('speed').disabled=duel;$('pause').disabled=duel;
 }
}
function soundToggle(){
 sound=!sound;let ok=AntSound.enable(sound);if(ok===false)sound=false;
 hud(true);if(sound)effects('open')
}
function pick(groupName='home',ids=[],focus=false){
 group=groupName;mode='';
 const chosen=own().filter(a=>group==='custom'?ids.includes(a.id):group==='all'||group==='workers'&&a.kind==='worker'||group==='soldiers'&&a.kind==='major');
 selected=new Set(chosen.map(a=>a.id));
 if(!selected.size&&group!=='home'){notice('No ants in that group');group='home'}
 if(focus)focusCamera();effects('select');hud()
}
function focusCamera(){
 const list=army();
 if(!list.length)return center();
 const avg=k=>list.reduce((s,a)=>s+a[k],0)/list.length;
 dest={x:avg('x'),y:avg('y'),z:camera.z}
}
function pause(){
 if(duel||g.won!==-1)return;
 if(!start)start=true;
 paused=!paused;hud(true);effects('open')
}
function issue(o){
 if(guestWait)return;
 if(!start){for(let a of g.units){const p=Game.free(a.x,a.y);a.x=p.x;a.y=p.y}}
 let error;
 if(!host&&duel){Duel.send({cmd:o})}
 else error=Game.command(g,side,o);
 if(error){notice(error,true);effects('cancel');return}
 start=true;mode='';effects(o.act==='buy'?'build':['guard','attack','forage'].includes(o.act)?o.act:'order');hud()
}
function hit(p){
 const radius=max(23,16/camera.z);
 let a=g.units.filter(u=>dist(p,u)<(u.side===2?40:radius)&&vis(u)).sort((a,b)=>dist(a,p)-dist(b,p))[0];
 const col=g.cols.find(u=>dist(u,p)<78);
 const f=g.food.find(u=>u.stock>=1&&dist(u,p)<58);
 const site=g.sites.find(u=>dist(u,p)<57);
 if(mode==='forage'&&f)return f;
 if(selected.size&&(col===rival()||f||site))return col||f||site;
 return a||col||f||site
}
function tap(p,right=false,touch=false,add=false,double=false){
 if(mode==='rally'){
   issue({act:'rally',x:p.x,y:p.y});notice(dist(p,me())<92?'Rally point cleared':'New soldiers will guard this point');return
 }
 const u=hit(p),squad=army();
 if(!mode&&!right&&u?.kind&&u.side===side&&(!touch||!squad.length||double)){
   let list=double?own().filter(a=>a.kind===u.kind).map(a=>a.id):[u.id];
   if(add)list=selected.has(u.id)?[...selected].filter(id=>id!==u.id):[...selected,...list];
   pick('custom',list);return
 }
 if(u===me()&&!mode&&!right){if(!selected.size)showNest();else pick();return}
 if(!squad.length){
   if(u?.type){if(u.type==='leaf'&&me().species!=='leaf'){notice('Leafcutters use leaves to grow fungus');return}
     pick('workers');notice('Workers assigned to '+u.type)
   }else if(u&&u!==me()){pick('soldiers')}
   else{pick();return}
 }else if(!right&&!touch&&!mode&&!u){pick();return}
 const kind=mode||(u===me()?'return':u?.type?(army().some(a=>a.kind==='worker')?'forage':'guard'):u?.control!=null?'guard':u&&u.side!==side?'attack':'move');
 let target=(u&&(u.type||u.species||u.control!=null||kind==='attack'))?u:p;
 issue({act:kind,x:target.x,y:target.y,id:target.id||0,ids:[...selected]})
}
function pos(e){const r=land.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
function gesture(){
 const [a,b]=[...pointers.values()];return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:dist(a,b)}
}
land.oncontextmenu=e=>e.preventDefault();
land.onpointerdown=e=>{
 if(modal)return;
 const p=pos(e);land.setPointerCapture(e.pointerId);pointers.set(e.pointerId,p);
 if(pointers.size===2){drag=null;pinch=gesture();return}
 if(pointers.size>2)return;
 const touch=e.pointerType!=='mouse';
 drag={...p,ex:p.x,ey:p.y,touch,right:e.button===2,action:e.button!==0||touch||e.altKey?'pan':'box',add:e.shiftKey,moved:false};
};
land.onpointermove=e=>{
 let p=pos(e);
 if(pointers.has(e.pointerId))pointers.set(e.pointerId,p);
 if(pointers.size===2&&pinch){
  const now=gesture();zoom(now.d/max(1,pinch.d),now.x,now.y);camera.x-=(now.x-pinch.x)/camera.z;camera.y-=(now.y-pinch.y)/camera.z;pinch=now;constrain();return
 }
 hover=e.pointerType==='mouse'?hit(xy(p.x,p.y)):null;
 land.style.cursor=mode?'crosshair':drag?.action==='pan'?'grabbing':hover?'pointer':'default';
 if(!drag)return;
 if(dist(p,drag)>5)drag.moved=true;
 if(drag.moved&&drag.action==='pan'){
   dest=null;camera.x-=(p.x-drag.ex)/camera.z;camera.y-=(p.y-drag.ey)/camera.z;constrain()
 }
 drag.ex=p.x;drag.ey=p.y
};
land.onpointerleave=()=>hover=null;
land.onpointercancel=e=>{pointers.delete(e.pointerId);drag=pinch=null};
let lastTap={x:-100,y:-100,t:0};
land.onpointerup=e=>{
 pointers.delete(e.pointerId);pinch=null;
 const d=drag;drag=null;if(!d)return;
 const p=pos(e);
 if(!d.moved){
   let dbl=dist(p,lastTap)<15&&performance.now()-lastTap.t<300;
   lastTap={...p,t:performance.now()};tap(xy(p.x,p.y),d.right,d.touch,d.add,dbl);
 }else if(d.action==='box'){
   const ids=own().filter(a=>{const pt=screen(a);return (pt.x-p.x)*(pt.x-d.x)<=0&&(pt.y-p.y)*(pt.y-d.y)<=0}).map(a=>a.id);
   if(d.add)ids.push(...selected);pick('custom',ids);
 }
};
land.addEventListener('wheel',e=>{e.preventDefault();let p=pos(e);
 if(e.shiftKey){dest=null;camera.x+=(e.deltaX||e.deltaY)/camera.z;constrain()}else zoom(Math.exp(-e.deltaY*.0018),p.x,p.y)
},{passive:false});
function mapPoint(e){let r=map.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H}}
map.oncontextmenu=e=>e.preventDefault();
map.onpointerdown=e=>{map.setPointerCapture(e.pointerId);const t=mapPoint(e);
 if(mode==='rally'||(e.button===2||mode)&&selected.size)tap(t,true);else dest={...t,z:camera.z}
};
map.onpointermove=e=>{if(map.hasPointerCapture(e.pointerId)&&e.buttons===1)dest={...mapPoint(e),z:camera.z}};

const saveKey='goatgamez.dominion.solo.v1';
function storeMatch(){
 if(!g||!start||duel||g.won!==-1)return false;
 try{localStorage.setItem(saveKey,JSON.stringify(g));return true}catch{return false}
}
function loadMatch(){
 try{const d=JSON.parse(localStorage.getItem(saveKey));if(d?.version===1&&!d.pvp&&d.won===-1&&d.cols.length===2&&d.units.length<200)return d}catch{}
}
function close(){
 if(panel.open)panel.close();modal='';$('tip').hidden=true;hud(true);keys={}
}
function show(name,title,content,wide=false,sub='Ant Warz · Dominion'){
 $('tip').hidden=true;modal=name;keys={};drag=pinch=null;pointers.clear();mode='';$('banner').hidden=true;
 body.innerHTML='<div class="dhead"><div><div class="eyebrow">'+sub+'</div><h2>'+title+'</h2></div>'+(name!=='over'?'<button class="icon" data-do="close" aria-label="Close">'+svg('close')+'</button>':'')+'</div>'+content;
 panel.className=wide?'wide':'';
 if(!panel.open)panel.showModal();panel.scrollTop=0;effects('open')
}
const btn=(key,label,primary=false)=>'<button class="bt'+(primary?' prime':'')+'" data-do="'+key+'">'+label+'</button>';
function gameMenu(){
 if(duel){show('menu','Duel in progress','<p>The match continues while this menu is open.</p><div class="bts">'+btn('close','Return',true)+btn('guide','How to play')+btn('sound','Sound '+(sound?'off':'on'))+btn('exit','Leave duel')+'</div>');return}
 show('menu','Game menu','<img class="menu-art" src="dominion.webp" alt="Ant Warz Dominion"><div class="options">'+btn('new','New skirmish',true)+btn('duel','Two-player duel')+btn('guide','How to play')+btn('nest','Inside nest')+btn('sound','Turn sound '+(sound?'off':'on'))+btn('speed','Speed · '+speed+'×')+(start?btn('save','Save game'):'')+(loadMatch()?btn('load','Load save'):'')+'</div><p id="menunote">'+(start?'Solo matches autosave on this device every 15 seconds.':'Choose a colony in New skirmish, or play the fire ants already on the field. The clock starts with your first order.')+'</p><div class="bts"><a class="bt home-link" href="../../">GoatGamez</a>'+btn('close','Back to field',true)+'</div>')
}
function guide(){
 show('guide','Field guide',`
 <h3>Two ways to win</h3><p>Kill the rival queen or hold all three outposts for 35 seconds. Guard the flags to claim them. Workers can unload at captured outposts, and defenders heal there.</p>
 <h3>Start small</h3><p>Workers already forage. Flowers supply <b>nectar</b> to sustain the colony. Fallen insects provide <b>protein</b> for the brood. Use the nest bar to raise soldiers before the first raid. Expand for more room. Soldiers can hunt predators for extra protein. At night, enemies stay hidden until they get closer.</p>
 <h3>Command the colony</h3><p>Drag a box to select ants, use <b>Half</b> to split a squad, or choose <b>Workers</b> or <b>Soldiers</b>. Right-click a destination, or tap a command and then a target. Pick <b>Attack</b>, then tap <b>Rival nest</b> to launch a raid. Choose <b>Recall</b> to restore normal duties. Set <b>Rally</b> to send new soldiers to the front. Rally on the queen to clear it.</p>
 <p>Pan with WASD, a right-button drag, or Alt + drag. Scroll to zoom. On phones, drag to pan and pinch to zoom. Tap the minimap to travel.</p>
 <h3>Know your species</h3><p>${specName(me().species)} · ${species[me().species].detail} Rival colony · ${specName(rival().species)}.</p>
 <p><b>H</b> nest · <b>1</b> workers · <b>2</b> soldiers · <b>3</b> all · <b>F</b> focus · <b>N</b> inside nest · <b>Space</b> pause · <b>Shift</b> add selection · <b>Ctrl + 4–9</b> save squads</p>
 <div class="bts">${btn('menu','Game menu')}${btn('close','Back to field',true)}</div>`)
}
const traits=['fire','leaf','army','weaver'];
let race='fire',level=1;
function setup(){
 if(duel)return gameMenu();
 show('setup','Choose your colony','<div class="options">'+traits.map((s,i)=>'<button data-do="species-'+s+'" id="s-'+s+'" class="choice">'+artIcon([1,7,9,10][i])+'<div>'+specName(s)+'<small>'+species[s].trait+'</small></div></button>').join('')+'</div><p id="detail"></p><h3>Rival difficulty</h3><div id="levels">'+['Gentle','Standard','Fierce'].map((k,i)=>'<button data-do="level-'+i+'" class="setting" id="l-'+i+'">'+k+'</button>').join('')+'</div><p>Protect your queen. Take the rival nest or hold all three outposts for 35 seconds.</p><div class="bts">'+btn('duel','Two-player duel')+btn('play','Start skirmish',true)+'</div>',false,'New skirmish');
 setupUI()
}
function setupUI(){
 traits.forEach(s=>$('s-'+s).classList.toggle('active',s===race));
 for(let i=0;i<3;i++)$('l-'+i).classList.toggle('active',i===level);
 txt('detail',species[race].detail)
}
const projects={expand:['Expand nest',3,'+15 capacity, faster brood'],armor:['Thick cuticle',10,'+12 health per ant'],power:['Strong jaws',9,'+30% bite damage'],repair:['Repair nest',11,'Restore 215 nest health']};
function showNest(){
 const c=me();
 show('nest','Queen’s chamber','<canvas id="burrow"></canvas><div id="shopinfo"></div><div id="projects">'+Object.entries(projects).map(([k,[name,i,desc]])=>'<button data-do="project-'+k+'" class="project" id="p-'+k+'">'+artIcon(i)+'<div>'+name+'<small>'+desc+'</small><small id="cost-'+k+'"></small></div></button>').join('')+'</div><div id="buildnote" role="status"></div><div class="bts">'+btn('close','Back to field',true)+'</div>',true,specName(c.species)+' · '+species[c.species].trait);
 nestUI()
}
function nestUI(){
 const c=me(),task=c.work;
 txt('shopinfo',floor(c.nectar)+' nectar   ·   '+floor(c.protein)+' protein   ·   '+c.queue.length+' brood'+(c.species==='leaf'?'   ·   '+floor(c.storage)+' leaves fermenting':''));
 for(let k in projects){
  const done=(k==='armor'&&c.armor)||(k==='power'&&c.power)||(k==='expand'&&c.level===4);
  const full=k==='repair'&&c.hp>=c.max;
  $('p-'+k).disabled=!!task||done||full;
  txt('cost-'+k,done?'Complete':full?'Full health':task?.kind===k?'In progress · '+ceil(task.left)+'s':prices(k,c))
 }
}
function end(){
 if(modal==='over')return;
 const victory=g.won===side,c=me();
 effects(victory?'win':'loss');
 if(!duel)try{localStorage.removeItem(saveKey)}catch{}
 show('over',victory?'Victory':'Colony lost','<p>'+(g.why==='queen'?(victory?'Your colony defeated the rival queen.':'Your queen has fallen.'):(victory?'You':'Your rivals')+' held every outpost for 35 seconds.')+'</p><div class="score">'+[['Time',seconds(g.t)],['Food',c.collected],['Hatched',c.born],['Defeated',c.kills],['Lost',c.lost]].map(([k,v])=>'<div>'+k+'<b>'+v+'</b></div>').join('')+'</div><div class="bts">'+btn(duel?'exit':'new',duel?'Leave duel':'New skirmish',true)+(!duel?btn('again','Rematch'):'')+'</div>',false,specName(c.species))
}
panel.oncancel=e=>{e.preventDefault();if(modal!=='over')close()};
panel.onclick=e=>{if(e.target===panel&&modal!=='over'){
 let r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
}};
function newMatch(next,which=0,active=true){
 side=which;g=next;seen=g.serial-1;modal='';start=active;paused=false;speed=1;selected.clear();group='home';mode='';lastSave=g.t;lastHud=lastQ='';acc=0;particles=[];marks=[];savedGroups={};hover=null;clock=0;
 $('message').className='';close();center(true);hud(true)
}
function begin(spec=race,enemy=traits.filter(s=>s!==spec)[floor(Math.random()*3)]){
 newMatch(Game.init(spec,enemy,level,Math.random()*2147483647|0));notice(specName(spec)+' against '+specName(enemy))
}
const gameFields=['t','daylight','rain','won','why','food','cols','sites','events'];
const pack=a=>[a.id,a.kind,a.side,round(a.x),round(a.y),ceil(a.hp),a.max,a.order,a.target||0,round(a.angle*100),round((a.phase%tau)*100),a.speed>0,round(10*a.atk),a.cargo];
function broadcast(){
 const state=Object.fromEntries(gameFields.map(k=>[k,g[k]]));state.units=g.units.map(pack);
 Duel.send({state})
}
function safeFrame(state){
 if(!state||!Array.isArray(state.cols)||state.cols.length!==2||!Array.isArray(state.units)||state.units.length>175||!Array.isArray(state.events)||!Array.isArray(state.food)||!Array.isArray(state.sites))return false;
 if(!state.cols.every(a=>a&&traits.includes(a.species)&&Array.isArray(a.queue)&&a.queue.every(q=>['major','worker'].includes(q.kind))&&(!a.work||Object.hasOwn(projects,a.work.kind))&&['nectar','protein','max','hp','collected','born','kills','lost','level','cap'].every(k=>Number.isFinite(a[k]))))return false;
 if(!state.units.every(a=>Array.isArray(a)&&['major','worker','spider','beetle'].includes(a[1])&&[0,1,2].includes(a[2])))return false;
 return Number.isFinite(state.t)&&[-1,0,1].includes(state.won)&&['','queen','territory'].includes(state.why)
}
let beforeDuel=null,duelClosing=false,lastCmd=0;
function leave(){
 const prior=beforeDuel;beforeDuel=null;duelClosing=true;Duel.close();duelClosing=false;
 duel=host=guestWait=false;newMatch(prior?.game||Game.init(),0,!!prior?.started);if(start)pause();if(g.won>=0)end()
}
function duelOpen(){
 if(duel)return;
 beforeDuel={game:g,started:start};close();modal='lobby';
 Duel.open({
  onCancel(){beforeDuel=null;close()},
  onConnect(isHost){
   duel=true;host=isHost;guestWait=!host;modal='';
   if(host){newMatch(Game.init(race,'leaf',1,Date.now()|0,true));guestWait=true;Duel.send({pick:race})}
   else Duel.send({race});
  },
  onMessage(msg){
   if(!duel||!msg)return;
   if(host){
     if(guestWait&&traits.includes(msg.race)){g.cols[1].species=msg.race;newMatch(Game.init(race,msg.race,1,g.seed,true));guestWait=false;broadcast();notice('Duel started');return}
     if(!guestWait&&msg.cmd&&performance.now()-lastCmd>30){lastCmd=performance.now();let error=Game.command(g,1,msg.cmd);if(error)Duel.send({error})}
   }else if(msg.error&&typeof msg.error==='string')notice(msg.error,true);
   else if(msg.state&&safeFrame(msg.state)){
     const s=msg.state;
     const ants=s.units.map(([id,kind,side,x,y,hp,max,order,target,r,p,v,atk,cargo])=>({id,kind,side,x,y,hp,max,order,target,angle:r/100,phase:p/100,speed:v?1:0,atk:atk/10,cargo}));
     const next={...Object.fromEntries(gameFields.map(k=>[k,s[k]])),units:ants,pvp:true,serial:1};
     if(!guestWait){
       const old=new Map(g.units.map(u=>[u.id,u]));
       for(const a of ants){const prev=old.get(a.id);if(prev){a.px=prev.px??prev.x;a.py=prev.py??prev.y;a.pp=prev.pp??prev.phase;a.pa=prev.pa??prev.angle}}
       hover=hover&&[...ants,...next.food,...next.cols,...next.sites].find(x=>x.id===hover.id)
     }
     if(guestWait){guestWait=false;newMatch(next,1);notice('Duel started')}
     else{g=next;feedback()}
     if(g.won!==-1)end()
   }
  },onClose(){if(!duelClosing&&duel){leave();notice('Duel disconnected. Your solo game is restored.')}}
 })
}
function execute(k){
 if(!g)return;
 $('tip').hidden=true;
 if(k==='close')return close();
 if(k==='sound'){soundToggle();if(modal==='menu')gameMenu();return}
 if(k==='speed'){if(!duel){speed=speed===1?2:speed===2?.5:1;hud();if(modal==='menu')gameMenu()}return}
 if(k==='menu')return gameMenu();if(k==='guide')return guide();
 if(k==='pause')return pause();if(k==='new')return setup();if(k==='nest')return showNest();
 if(k==='duel')return duelOpen();if(k==='exit')return leave();
 if(k==='save'){txt('menunote',storeMatch()?'Saved on this device.':'Save unavailable in this browser.');return}
 if(k==='load'){const m=loadMatch();if(m){level=m.difficulty;race=m.cols[0].species;newMatch(m);notice('Saved colony restored')}return}
 if(k.startsWith('species-')){race=k.slice(8);setupUI();return}
 if(k.startsWith('level-')){level=Number(k.slice(6));setupUI();return}
 if(k==='play')return begin();if(k==='again')return begin(me().species,rival().species);
 if(k.startsWith('project-')){
   const kind=k.slice(8),error=Game.purchase(g,side,kind,false);
   if(error){txt('buildnote',error);return}
   issue({act:'buy',kind});nestUI();txt('buildnote','Project started.');return
 }
 if(k==='rival'){
   if(mode==='attack'&&selected.size)issue({act:'attack',id:rival().id,x:rival().x,y:rival().y,ids:[...selected]});
   dest={x:rival().x,y:rival().y,z:camera.z};return
 }
 if(k==='in'||k==='out')return zoom(k==='in'?1.25:.8);
 if(k==='focus')return focusCamera();
 if(k==='quick'){start=true;notice('Raise soldiers at the nest before the first raid');hud();return}
 if(k==='split'){let list=army();pick('custom',list.slice(0,ceil(list.length/2)).map(a=>a.id));return}
 if(k==='home'){center();pick();return}
 if(['workers','soldiers','all'].includes(k)){pick(k);return}
 if(k.startsWith('cancel-'))return issue({act:'cancel',index:Number(k.slice(7))});
 if(['worker','major','expand'].includes(k)){
    issue({act:'buy',kind:k});return
 }
 if(k==='return'){issue({act:'return',ids:[...selected],x:me().x,y:me().y});return}
 if(Object.hasOwn(helpMode,k)){if(k==='forage'&&!army().some(a=>a.kind==='worker'))return notice('Select workers to gather food');
  mode=mode===k?'':k;effects('select');hud()
 }
}
document.addEventListener('click',e=>{const k=e.target.closest('[data-do]')?.dataset.do;if(k)execute(k)});
document.addEventListener('pointerover',e=>{
 if(e.pointerType!=='mouse'||modal)return;
 const t=e.target.closest('[data-help]'),el=$('tip');
 el.hidden=!t;if(!t)return;
 el.textContent=t.dataset.help;
 const r=t.getBoundingClientRect();
 el.style.left=clamp(r.left+r.width*.5-el.offsetWidth*.5,9,innerWidth-el.offsetWidth-9)+'px';
 el.style.top=(r.y<innerHeight*.5?r.bottom+9:r.y-el.offsetHeight-9)+'px'
});
document.addEventListener('pointerdown',()=>$('tip').hidden=true);
document.addEventListener('keydown',e=>{
 if(!g||modal||e.metaKey||e.altKey)return;const k=e.key.toLowerCase();
 if(e.ctrlKey){if(/^[4-9]$/.test(k)){e.preventDefault();savedGroups[k]=[...selected];notice('Squad '+k+' saved')}return}
 if(k===' '||k.startsWith('arrow'))e.preventDefault();
 if(e.repeat)return;keys[k]=true;
 if(k==='escape'){if(mode){mode='';hud()}else if(selected.size)pick();else gameMenu();return}
 if(savedGroups[k])return pick('custom',savedGroups[k]);
 let command=({h:'home',b:'split',1:'workers',2:'soldiers',3:'all',f:'focus',n:'nest',' ':'pause',m:'sound','+':'in','=':'in','-':'out','?':'guide'})[k]||(selected.size?orders:nestActions).find(b=>b[3]===k.toUpperCase())?.[0];
 if(command)execute(command)
});
window.addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false});
window.addEventListener('blur',()=>{keys={};drag=pinch=null;pointers.clear()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){storeMatch();if(start&&!paused&&!duel&&g.won===-1)pause()}AntSound.suspend(document.hidden);last=performance.now()});
window.addEventListener('pagehide',storeMatch);
function idle(dt){
 // Before any orders, animate the starting colony without running down the match.
 for(let a of g.units){
  if(a.side===2)continue;
  const c=g.cols[a.side];
  const f=g.food.find(f=>f.id===a.target);
  const phase=clock*.18+a.id*tau/6;
  if(a.kind==='major'){
    a.x=c.x+cos(phase)*149;a.y=c.y+sin(phase)*127;a.angle=phase+PI/2;a.speed=26;a.phase+=dt*6
  }else if(f){
    const value=(clock*.096+(a.id%12)/12)%1,frac=.102+.81*(1-abs(value*2-1)),d=value<.5?1:-1;
    a.x=c.x+(f.x-c.x)*frac+sin(a.id*7+clock)*12+d*18;
    a.y=c.y+(f.y-c.y)*frac+cos(a.id*9+clock)*12+d*18;
    a.angle=atan2((f.y-c.y)*d,(f.x-c.x)*d);
    a.cargo=d===1?'':f.type;a.speed=63;a.phase+=dt*13
  }
 }
}
let last=0,lastUI=0,lastCave=0;
// A guest on the foreground tab must still be able to play when the host
// window is behind it. Run the host clock without drawing the hidden map.
setInterval(()=>{
 if(!document.hidden||!host||!duel||guestWait||g.won!==-1)return;
 const now=performance.now();acc+=min(1,(now-last)/1000);last=now;
 while(acc>=1/30){Game.step(g);acc-=1/30}
 broadcast();if(g.won!==-1)end()
},180);
function frame(t){
 requestAnimationFrame(frame);
 if(document.hidden)return;
 if(t-last<(!start&&!duel?32:19))return;
 let dt=min(.12,(t-last)/1000);last=t;
 const freeze=(paused||!!modal&&modal!=='nest')&&!duel;
 if(!freeze)clock+=dt;
 if(!freeze&&!guestWait&&g.won===-1){
  if(!start)idle(dt);
  else if(!duel||host){
   acc+=dt*speed;
   while(acc>=1/30){Game.step(g);acc-=1/30}
   feedback();
   if(host&&(t-lastNet>=96||g.won!==-1)){broadcast();lastNet=t}
   if(!duel&&g.t-lastSave>15){storeMatch();lastSave=g.t}
   if(g.won!==-1)end()
  }
 }
 moveCamera(dt);
 if(t-lastUI>110){hud();if(modal==='nest')nestUI();lastUI=t;if(sound)AntSound.ambience(1-g.daylight,g.rain)}
 if(modal==='nest'&&t-lastCave>40){
   const cv=$('burrow'),c=cv.getContext('2d');let [x,y]=canvasSize(cv,c);Burrow.draw(c,x,y,me(),t/1000,0);lastCave=t
 }
 if((!modal&&(!paused||!!drag||dest||t-dayTime>230))||t-dayTime>600){paint();dayTime=t}
}
function boot(){
 g=Game.init();resize();newMatch(g,0,false);paint();document.body.classList.add('ready');window.addEventListener('resize',resize);
 new ResizeObserver(resize).observe(land);requestAnimationFrame(frame)
}
Promise.all([bg.decode(),objects.decode(),art.decode()]).then(boot).catch(boot)
})();
