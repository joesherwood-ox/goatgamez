"use strict";
const photos={};
for(const key of [['sky0','sky1','sky2'],['scene0','scene2'],['scene1']][entry]){
 const im=new Image();photos[key]=im;
 im.onload=()=>{if(mode==='intro')game?.draw()};
 im.src='../midnight-arcade/'+key+'.webp';
}
function scenic(key,x=0,y=0,w=W,h=H){
 const im=photos[key];
 if(im.naturalWidth){ctx.imageSmoothingEnabled=false;ctx.drawImage(im,Math.round(x),Math.round(y),w,h)}
}
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function glow(x,y,r,color){let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');rect(x-r,y-r,r*2,r*2,g)}
function panel(x,y,w,h,c='#0a081eca'){rect(x+5,y,w-10,h,c);rect(x,y+5,5,h-10,c);rect(x+w-5,y+5,5,h-10,c)}
function closeChoices(){$('#choices').innerHTML='';$('#choices').className=''}
function options(labels,selected,change,cls=''){
 let parent=$('#choices');parent.className=cls;
 const btns=labels.map((title,i)=>{
  const b=document.createElement('button');b.type='button';b.textContent=title;b.className='option';
  b.setAttribute('aria-pressed',i===selected);
  b.onclick=()=>{btns.forEach((v,k)=>v.setAttribute('aria-pressed',k===i));change(i);tone(450+i*25,.1,'triangle',.07);b.blur();game.draw()};
  parent.append(b);return b
 });
 change(selected);return btns
}
let enabled=read('track')!=='off',step=0,nextNote=0;
function noteIcon(){label($('#music'),enabled?'Turn music off':'Turn music on');$('#music').setAttribute('aria-pressed',enabled)}
noteIcon();$('#music').onclick=()=>{enabled=!enabled;write('track',enabled?'on':'off');noteIcon();if(enabled){sound=true;soundIcon();write('quiet',0);tune(true)}$('#music').blur()};
const tracks=[
 [[0,7,12,15,10,7,3,7,0,7,12,19,17,15,10,7],[0,-4,-2,-5],.132,110],
 [[0,7,12,16,19,12,7,4,2,9,14,19,21,14,9,7],[0,5,-3,2],.252,146.83],
 [[0,3,10,12,7,10,15,14,0,7,10,19,15,12,7,3],[0,-2,-5,3],.15,130.81]];
function beat(){
 if(!enabled||!sound||clock<nextNote)return;
 const [mel,bass,tempo,base]=tracks[which],s=step++%64,k=bass[s>>4],freq=n=>base*2**((n+k)/12);
 nextNote=clock+tempo;
 if(!(s%4))tone(freq(0),tempo*3.6,'triangle',.059);
 if(which===1||s%4!==3)tone(freq(mel[s%16]+12),tempo*(which===1?2.9:1.6),which===1?'sine':'triangle',.022);
 if(which!==1){if(!(s%4))tone(138,.14,'sine',.058,39);if(s%4===2)tone(4800,.042,'triangle',.009,1230)}
}
const medals=[
 ['Fast lane','Pass 10 cars in one run.'],['Hot streak','Reach a 5x combo.'],['Road trip','Finish the three-stage tour.'],
 ['First light','Clear a room.'],['Pathfinder','Finish five different rooms at par.'],['Cave master','Clear all 20 rooms.'],
 ['First contact','Beat the first wave.'],['Shockwave','Clear 8 bullets with a single pulse.'],['Star pilot','Defeat the mothership.']
];
let toastTimer;
function owned(i){return !!read('medal'+i)||(i===3&&best(1)>0)}
function counter(){$('#awards').innerHTML=trophy+'<span>'+medals.filter((_,i)=>owned(i)).length+'/9</span>'}
counter();
function award(i){
 if(owned(i))return;
 write('medal'+i,1);counter();let el=$('#toast');el.innerHTML=trophy+' '+medals[i][0];el.hidden=false;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,2400);
 tone(740,.25,'triangle',.085);tone(988,.35,'triangle',.085,988,.12)
}
$('#awards').onclick=()=>{
 if(mode==='run')pause();
 let box=$('#medals');box.innerHTML='';
 medals.forEach(([name,task],i)=>{
  if(i%3===0){let head=document.createElement('h3');head.style.color=games[i/3][1];head.textContent=games[i/3][0];box.append(head)}
  let row=document.createElement('div');row.className='medal'+(owned(i)?' earned':'');
  row.innerHTML=trophy+'<span><strong>'+name+'</strong><br>'+task+'</span><small>'+(owned(i)?'Earned':'Locked')+'</small>';
  box.append(row)
 });$('#cabinet').showModal()
};
$('#close').onclick=()=>$('#cabinet').close();
$('#cabinet').onclick=e=>{if(e.target===$('#cabinet')&&!e.target.matches(':hover'))e.target.close()};
