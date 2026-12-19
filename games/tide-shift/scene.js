const T=THREE,V=T.Vector3,C=T.Color,vec=(x,y,z)=>new V(x,y,z);
function offset(a,x,y,z=0){return a.pos.clone().addScaledVector(a.r,x).addScaledVector(a.up,y).addScaledVector(a.f,z)}
function texture(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;return t
}
function mesh(parent,g,m){
 const o=new T.Mesh(g,m);parent.add(o);return o
}
function batch(parent,map=null,split=true){
 const points=[],colors=[],uv=[],idx=[];let n=0;
 function face(a,b,c,d,col,u=0,v=0,U=1,W=1){
  const h=col.isColor?col:new C(col);
  for(const p of [a,b,c,d]){points.push(p.x,p.y,p.z);colors.push(h.r,h.g,h.b)}
  uv.push(u,v,U,v,U,W,u,W);idx.push(n,n+1,n+2,n,n+2,n+3);n+=4
 }
 function block(pos,w,h,d,col,frame){
  const f=frame||{r:vec(1,0,0),up:vec(0,1,0),f:vec(0,0,-1)},p=(x,y,z)=>offset({...f,pos},x*w/2,y*h/2,z*d/2);
  const a=p(-1,-1,-1),b=p(1,-1,-1),c=p(1,1,-1),e=p(-1,1,-1),aa=p(-1,-1,1),bb=p(1,-1,1),cc=p(1,1,1),ee=p(-1,1,1);
  let h0=new C(col);
  face(e,c,cc,ee,h0);face(a,b,c,e,h0.clone().multiplyScalar(.82));face(aa,bb,cc,ee,h0.clone().multiplyScalar(.88));face(b,bb,cc,c,h0.clone().multiplyScalar(.58));face(a,aa,ee,e,h0.clone().multiplyScalar(.68));face(a,b,bb,aa,h0.clone().multiplyScalar(.34))
 }
 function make(){
  if(!n)return;
  // Group world geometry into patches to skip distant and off-screen surfaces.
  if(split&&n>8000){
   const tiles=new Map(),pt=i=>vec(points[i*3],points[i*3+1],points[i*3+2]);
   for(let i=0;i<n;i+=4){
    const key=Math.floor(points[i*3]/112)*1000+Math.floor(points[i*3+2]/112);
    if(!tiles.has(key))tiles.set(key,batch(parent,map,false));
    const k=i*2;tiles.get(key).face(pt(i),pt(i+1),pt(i+2),pt(i+3),new C().fromArray(colors,3*i),uv[k],uv[k+1],uv[k+4],uv[k+5]);
   }
   for(const t of tiles.values())t.make();
   return;
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));if(map)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
  const obj=mesh(parent,g,new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide}));return obj
 }
 return {face,block,make}
}
function scenery(scene,track){
 const id=track.id,night=id===2,canyon=id===1,{frames,L,at}=track;
 let seed=8865;function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 const horizon=[0xbcefff,0xffd49d,0x58347f][id],sky=[0x0a83f5,0xf46542,0x080b37][id],water=[0x00bfc7,0xcf5b32,0x0a1959][id],rail=[0xff5724,0xffc627,0xec42fa][id],light=night?0x2dfbff:0xf7fcff;
 scene.background=new C(horizon);scene.fog=new T.FogExp2(horizon,night?.0029:.00335);
 const skyMesh=mesh(scene,new T.SphereGeometry(680,32,24),new T.ShaderMaterial({
  uniforms:{topC:{value:new C(sky)},baseC:{value:new C(horizon)},sun:{value:new C(night?0xffaaf9:0xfff9df)}},side:T.BackSide,depthWrite:false,
  vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 v;uniform vec3 topC,baseC,sun;
  void main(){vec3 d=normalize(v);float h=max(d.y,0.);float s=distance(d,normalize(vec3(.38,.30,-1.)));gl_FragColor=vec4(mix(baseC,topC,smoothstep(.0,.5,h)) +sun*(1.-smoothstep(.080,.084,s)+.28*exp(-s*5.)),1.);
  #include <colorspace_fragment>
  }`
 }));skyMesh.renderOrder=12;
 const sea=mesh(scene,new T.PlaneGeometry(2000,2000),new T.MeshBasicMaterial({color:water}));sea.rotation.x=-Math.PI/2;
 const b=batch(scene),{block,face}=b;
 for(let i=0;i<2600;i++){
  const x=rand()*940-350,z=rand()*910-480,w=1+rand()*10;
  face(vec(x,.05,z),vec(x+w,.05,z),vec(x+w+1,.05,z+.35),vec(x+1,.05,z+.35),night?(rand()<.5?0x6944c2:0x2285dd):canyon?0xffa156:rand()<.3?0xffffff:0x5deeee)
 }
 // A tiled road surface with a solid shoulder, expansion joints, lane marks and grit.
 const asphalt=texture(1024,1024,(c,w,h)=>{
  const bg=c.createLinearGradient(0,0,w,0);for(let [x,k] of [[0,'#202744'],[.15,'#56617a'],[.48,'#667287'],[.88,'#525d75'],[1,'#212944']])bg.addColorStop(x,k);c.fillStyle=bg;c.fillRect(0,0,w,h);
  for(let i=0;i<52000;i++){c.fillStyle=rand()<.5?'#ffffff12':'#0007251b';c.fillRect(rand()*w,rand()*h,1.3,rand()*6)}
  for(let x of [90,930,345,675]){c.fillStyle='#171f3f66';c.fillRect(x,0,3,h)}
  c.fillRect(0,0,w,3);c.fillRect(0,514,w,1);
  for(let x of [345,675]){c.fillStyle='#f3fbffa8';c.fillRect(x-3,0,7,133);c.fillRect(x-3,512,7,133)}
  for(let x of [56,960]){c.fillStyle='white';c.fillRect(x,0,7,h)}
  for(let x of [0,984]){for(let i=0;i<8;i++){c.fillStyle=i%2?'white':'#'+rail.toString(16);c.fillRect(x,i*128,40,128)}}
 });
 asphalt.wrapS=asphalt.wrapT=T.RepeatWrapping;
 const road=batch(scene,asphalt);
 for(let i=0;i<L;i+=2){
  const a=frames[i],d=frames[(i+2)%L],A=(x,y)=>offset(a,x,y),D=(x,y)=>offset(d,x,y);
  const day=night?0x8890cf:canyon?0xffe4d3:0xffffff;
  road.face(A(-HALF,0),A(HALF,0),D(HALF,0),D(-HALF,0),day,0,i/32,1,(i+2)/32);
  for(const t of [-1,1]){
   const x=t*HALF,z=t*12;
   face(A(x,-.02),A(x,1.02),D(x,1.02),D(x,-.02),night?0x272057:0x485e77);
   const stripe=x-t*.035;face(A(stripe,.49),A(stripe,.84),D(stripe,.84),D(stripe,.49),i%16<12?rail:light);
   face(A(x,1.02),A(z,1.02),D(z,1.02),D(x,1.02),light);
   face(A(z,1.02),A(z,-1.6),D(z,-1.6),D(z,1.02),night?0x352983:0x779cc4);
   if(i%10===0)block(A(t*11.62,.55),.45,1.35,.5,light,a);
   if(i%40===0){
    const base=A(t*12.6,0);block(base.clone().add(vec(0,3,0)),.3,9,.35,0x253d65);
    block(A(t*12.65,6),.36,4,.56,rail,a);
    block(A(t*11.4,7.95),3,.29,.55,light,a)
   }
  }
  if(i%44===0){block(A(0,-.88),23.8,1.5,2.5,0x32446b,a);block(a.pos.clone().multiply(vec(1,.48,1)),4,a.pos.y,3,0x4e6782)}
 }
 road.make();
 // Arrows on the outside of tight corners point into the bend.
 for(let i=0;i<L;i+=6){
  const a=frames[i];if(Math.abs(a.k)<.009||i<20)continue;
  const dir=Math.sign(a.k),q=(x,y,z)=>offset(a,-dir*11.68+x*dir,y,z);
  face(q(0,1,-2.96),q(0,1,2.96),q(0,3.82,2.96),q(0,3.82,-2.96),0x071638);
  for(let u of [-1.6,1.2])for(let s of [-1,1])face(q(.08,2.4,u+.9),q(.08,2.4+s*1.12,u-.3),q(.08,2.4+s*1.12,u-1.15),q(.08,2.4,u),night?0xfe60ef:0xffdb23)
 }
 for(let x=-11;x<11;x++)for(let z=-1;z<=0;z++){const q=(a,b)=>offset(frames[0],a,.035,b);face(q(x,z),q(x+1,z),q(x+1,z+1),q(x,z+1),(x+z)%2?0xffffff:0x071426)}
 const gate=texture(1024,128,(c,w,h)=>{
  c.fillStyle='#081735';c.fillRect(0,0,w,h);c.fillStyle='#ffdf00';c.fillRect(0,0,w,6);c.fillRect(0,h-6,w,6);
  for(let x of [30,809])for(let j=0;j<7;j++)for(let i=0;i<4;i++){c.fillStyle=(i+j)%2?'#fff':'#15234d';c.fillRect(x+j*26,12+i*26,26,26)}
  c.fillStyle='white';c.font='italic 900 89px Arial';c.textAlign='center';c.fillText('TIDE SHIFT',512,96)
 });
 for(let s of [0,Math.floor(L/2)]){
  const f=frames[s],g=(x,y)=>offset(f,x,y);
  for(let t of [-1,1]){block(g(t*12,4),1,10,1.5,0x182d50,f);block(g(t*11.44,4),.14,8,.7,rail,f)}
  block(g(0,9),25,3,1,0x081b34,f);const banner=mesh(scene,new T.PlaneGeometry(24,3),new T.MeshBasicMaterial({map:gate}));
  banner.position.copy(offset(f,0,9,-.53));banner.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(f.r,f.up,f.f.clone().negate()))
 }
 for(const pad of track.pads){
  let pt=(x,z,y=.08)=>offset(at(pad.s+z),x+pad.x,y);
  for(let z=-5;z<7;z++)face(pt(-3.2,z),pt(3.2,z),pt(3.2,z+1),pt(-3.2,z+1),0x008eff);
  for(let t of [-1,1]){
   face(pt(t*3.2,-5,.13),pt(t*3.43,-5,.13),pt(t*3.43,7,.13),pt(t*3.2,7,.13),0x53ffff);
   for(let z of [-4,0,4])face(pt(0,z+1.4,.12),pt(t*3,z,.12),pt(t*3,z+1.45,.12),pt(0,z+2.85,.12),0xadffff)
  }
 }
 function palm(x,y,z,h){
  let o=vec(x,y+h,z),w=h*.023;
  for(let i=0;i<4;i++){let p=o.clone().add(vec(w*(1-i*.25),-h*(i+.5)*.25,0));block(p,2*w,.26*h,2*w,0x825235)}
  for(let i=0;i<10;i++){
   const a=TAU*i/10+.19,q=(r,t,s)=>o.clone().add(vec(r*Math.cos(a)+s*Math.sin(a),t,r*Math.sin(a)-s*Math.cos(a)).multiplyScalar(h));
   const m=i%2?.12:.04;
   face(q(0,0,0),q(.23,m,.046),q(.42,m-.14,0),q(.23,m,-.046),[0x2b9960,0x57be36,0x057663][i%3])
  }
 }
 function hill(x,z,h,w,cloud=false){
  const ring=(i,y,r)=>vec(x+Math.cos(i*TAU/9)*r*w,y,z+Math.sin(i*TAU/9)*r*w*.8);
  const levels=cloud?[[0,.6],[h*.52,1],[h*.9,.65],[h,.02]]:canyon?[[0,1.25],[h*.27,.81],[h*.65,.76],[h*.68,.58],[h,.54],[h,.01]]:[[0,1.2],[h*.42,.83],[h*.93,.34],[h,0]];
  for(let j=1;j<levels.length;j++)for(let i=0;i<9;i++){
   const a=levels[j-1],b0=levels[j],k=cloud?[0,0xc6e7ff,0xf1faff,0xffffff]:canyon?[0,0xde6431,0xaf402a,0xff9d49,0xd85b34,0xffbe76]:[0,0xe4dca3,0x299076,0x63b843];
   const color=new C(k[j]).multiplyScalar(.83+.17*Math.sin(i*.7));
   const p=(i,ar)=>ring(i,...ar).add(vec(0,cloud?65:0,0));
   face(p(i,a),p(i+1,a),p(i+1,b0),p(i,b0),color)
  }
 }
 for(let i=0;i<104;i++){
  let x=rand()*850-285,z=rand()*815-445,dist=Infinity;
  for(let j=0;j<L;j+=9){let v=frames[j].pos;dist=Math.min(dist,Math.hypot(v.x-x,v.z-z))}
  if(dist<43)continue;
  const w=Math.min(16+rand()*30,(dist-18)*.68);
  if(canyon||(!night&&rand()<.4)){hill(x,z,25+rand()*(canyon?93:36),w);continue}
  let h=28+rand()*105;
  block(vec(x,h/2,z),w*.65,h,w*.73,night?0x101040:0x4e92cc);
  block(vec(x,h,z),w*.69,2,w*.76,night?rail:light);
  block(vec(x,h+5,z),w*.48,8,w*.52,night?0x24175c:0xd0eeff);
  for(let k=7;k<h-2;k+=night?6:9)block(vec(x,k,z),w*.68,night?1:1.55,w*.75,night?(rand()<.55?0x435ad4:rand()<.6?0xfd53dc:0x2bfaff):0xc9ebff);
  if(i%3===0)block(vec(x,h+15,z),.78,22,.78,light)
 }
 if(id===0){
  for(let i=0;i<L;i+=37){
   const a=frames[i],p=offset(a,(i%2?1:-1)*21,0);
   if(frames.some((f,j)=>j%8===0&&Math.hypot(f.pos.x-p.x,f.pos.z-p.z)<17))continue;
   block(vec(p.x,1,p.z),11,3,10,0xffeda3);palm(p.x,2,p.z,a.pos.y+3+rand()*8)
  }
  for(let i=0;i<60;i++){let a=i*2.4;hill(154+Math.cos(a)*285,Math.sin(a)*303,22+rand()*39,30+rand()*72,true)}
 }

 // Danger markings, striped plasma barriers and launch decks follow the banking.
 for(const h of track.barriers){
  const f=at(h.s),w=h.width/2,q=(x,y,z=0)=>offset(f,x+h.x,y,z);
  for(let j=-24;j<0;j+=3){
   const u=(x,z)=>offset(at(h.s+z),x+h.x,.065);
   face(u(-w,j),u(w,j),u(w,j+1),u(-w,j+1),0xff2855)
  }
  block(q(0,1.01),w*2,2.02,.6,0x6e0628,f);
  for(let t of [-1,1]){
   block(q(t*w,1.34),.28,2.68,.71,0x17102f,f);
   block(q(t*w,2.64),.33,.35,.76,0xff3363,f);
   for(let j of [0,.81,1.62]){
    const x=t*(w-.13-j);
    if(Math.abs(x)<.75)continue;
    face(q(x,.35,-.33),q(x-t*.39,.35,-.33),q(x-t*1.5,1.74,-.33),q(x-t*1.11,1.74,-.33),0xff4866)
   }
   face(q(t*.36,.35,-.41),q(t*.88,.35,-.41),q(-t*.36,1.73,-.41),q(-t*.88,1.73,-.41),0xfff5bb)
  }
  for(let y of [.2,1.91])block(q(0,y,-.34),2*w,.16,.1,0xff163c,f)
 }
 for(const r of track.ramps){
  const q=(x,z,y=0)=>offset(at(r.s+z),x+r.x,.08+(z+10)*.14+y);
  for(let i=-10;i<0;i++){
   face(q(-3.36,i),q(3.36,i),q(3.36,i+1),q(-3.36,i+1),0x432265);
   for(let t of [-1,1])face(q(3.36*t,i),q(3.62*t,i),q(3.62*t,i+1),q(3.36*t,i+1),0xffd718)
  }
  for(let i=-10;i<-1;i+=3)for(let t of [-1,1])
   face(q(0,i+1,.055),q(t*3.28,i,.055),q(t*3.28,i+1.3,.055),q(0,i+2.3,.055),0xffec36)
 }
 // Light tunnels and floating pennants mark fast sections.
 for(let i=0;i<L;i+=29){
  const sector=i/L;
  if((sector>.13&&sector<.18)||(sector>.69&&sector<.755)){
   for(let z=0;z<29;z+=9.7){
    const f=at(i+z),q=(x,y,d)=>offset(f,x,y,d);
    for(let j=0;j<16;j++){
     const pt=(j,r,d)=>q(Math.cos(j*Math.PI/16)*r,Math.sin(j*Math.PI/16)*r,d);
     face(pt(j,12.3,-.38),pt(j+1,12.3,-.38),pt(j+1,13.35,-.38),pt(j,13.35,-.38),night?0x271653:0x284674);
     face(pt(j,12.32,-.41),pt(j+1,12.32,-.41),pt(j+1,12.62,-.41),pt(j,12.62,-.41),j%3===1?0xffffff:0x32faff);
     face(pt(j,12.3,-.38),pt(j+1,12.3,-.38),pt(j+1,12.3,.6),pt(j,12.3,.6),rail)
    }
   }
  }else if(i%2===0){
   const f=at(i);
   for(let t of [-1,1]){
    const q=(x,y,z=0)=>offset(f,t*x,y,z);
    block(q(13,4.5),.135,9,.135,light,f);
    face(q(13,3),q(15,4.5),q(15,9),q(13,9),rail);
    for(let y of [5,6])face(q(13,y,-.045),q(15,y+1,-.045),q(15,y+1.45,-.045),q(13,y+.45,-.045),0xffffff)
   }
  }
 }
 if(night){
  for(let i=0;i<720;i++){
   const a=rand()*TAU,p=vec(160+Math.cos(a)*420,65+rand()*240,Math.sin(a)*410);
   block(p,.57,.57,.57,0xfffbfb)
  }
 }
 b.make();return skyMesh
}
function craft(scene,index,shadowMap,plumeMap,model=0){
 const body=new T.Group();scene.add(body);
 const m=batch(body),{face,block}=m,paint=[craftSpecs[model].color,0x0067ff,0xf92170,0xfab708,0x1abee4,0x7cdf20][index],
 white=index?0xe6edf5:[0xfffdf6,0x142a4a,0x1b1039,0x191a2c][model],dark=0x09162f,silver=0x8695b2;
 // Loft the cockpit and engine housings from octagonal sections.
 function loft(cx,sections,cols){
  let prev;
  for(let [z,y,w,h] of sections){
   const ring=[[-1,-.55],[-1,.38],[-.66,1],[.66,1],[1,.38],[1,-.55],[.6,-1],[-.6,-1]].map(([u,v])=>vec(cx+w*u,y+h*v,z));
   if(prev)for(let i=0;i<8;i++){let j=(i+1)%8;face(prev[i],prev[j],ring[j],ring[i],cols[i])}
   prev=ring
  }
  face(prev[0],prev[1],prev[4],prev[5],dark);face(prev[1],prev[2],prev[3],prev[4],dark);face(prev[5],prev[6],prev[7],prev[0],dark)
 }
 loft(0,[[-3.22,.02,.08,.04],[-1.25,0,.66,.31],[.65,.04,.94,.43],[1.94,.06,.73,.31],[2.15,.05,.56,.25]],[silver,white,paint,white,silver,dark,dark,dark]);
 loft(0,[[-1.86,.24,.04,.05],[-.62,.5,.47,.22],[.36,.51,.53,.41],[1.31,.4,.44,.15],[1.53,.33,.32,.05]],[dark,0x295681,0x132649,0x5489b9,dark,dark,dark,dark]);
 block(vec(0,.41,1.56),.82,.09,.2,paint);block(vec(0,.15,2.16),.86,.102,.05,0xff1d39);
 for(let s of [-1,1]){
  const q=(x,y,z)=>vec(x*s,y,z);
  face(q(.4,.2,-1.45),q(1.4,.18,-.6),q(1.82,.15,1.61),q(.42,.2,1.33),white);
  const x=1.26*s;
  loft(x,[[-2.45,-.02,.034,.05],[-.75,.01,.37,.28],[.29,.06,.47,.43],[1.68,.05,.44,.41],[2.02,.04,.36,.36]],[paint,paint,white,paint,paint,silver,dark,dark]);
  for(let i=0;i<4;i++)block(q(1.26,.472,.36+.135*i),.44,.033,.067,dark);
  for(let dx of [0,.084]){
   face(q(1.21+dx,.4,.85),q(1.47+dx,1.36,1.87),q(1.47+dx,1.36,2.42),q(1.21+dx,.41,1.7),paint);
   face(q(1.4+dx,1.1,1.59),q(1.446+dx,1.24,1.74),q(1.446+dx,1.24,2.32),q(1.4+dx,1.1,2.21),white)
  }
  face(q(1.21,.4,.85),q(1.47,1.36,1.87),q(1.554,1.36,1.87),q(1.294,.4,.85),white);
  face(q(1.21,.41,1.7),q(1.47,1.36,2.42),q(1.554,1.36,2.42),q(1.294,.41,1.7),dark);
  for(let [z,r,d,col] of [[2,.385,.32,dark],[2.18,.34,.12,silver],[2.26,.32,.1,dark],[2.32,.26,.04,0x00deff],[2.35,.19,.04,0xffffff]]){
   const hub=mesh(body,new T.CylinderGeometry(r,r,d,12),new T.MeshBasicMaterial({color:col}));hub.rotation.x=Math.PI/2;hub.position.set(x,.04,z)
  }
 }
 for(let t of [-1,1]){
  const q=(x,y,z)=>vec(x*t,y,z);
  block(q(.59,.08,2.055),.12,.2,.13,silver);
  for(let i=0;i<4;i++)block(q(.11+i*.122,-.087,2.163),.063,.15,.09,silver);
  face(q(.05,.933,.35),q(.44,.933,.35),q(.36,.69,.97),q(.05,.69,.97),0x254673);
  if(!index&&model===1){
   face(q(.79,.32,-1),q(1.98,.5,-2.38),q(1.77,.45,.47),q(1,.3,1.1),paint);
   block(q(1.74,.48,-.72),.1,.1,1.68,0x94fff7)
  }
  if(!index&&model>=2){
   face(q(.84,.18,.42),q(2.13,.83,2.37),q(2.19,.77,2.7),q(1.06,.25,1.54),paint);
   block(q(.58,.66,1.72),.12,.52,.18,dark)
  }
 }
 if(!index&&model>=2){block(vec(0,.93,1.76),2.43,.09,.45,paint);block(vec(0,.93,2.01),1.96,.045,.048,0xff6753)}
 m.make();
 const shadow=mesh(scene,new T.PlaneGeometry(5.3,7.5),new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false}));
 const jets=[];
 for(let s of [-1,1]){
  let obj=mesh(body,new T.PlaneGeometry(.83,1),new T.MeshBasicMaterial({map:plumeMap,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));
  obj.rotation.x=-Math.PI/2;obj.position.set(s*1.26,.05,2.37);jets.push(obj)
 }
 return {body,shadow,jets}
}
function buildWorld(renderer,track,model=0){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(66,1,.18,800);
 const sky=scenery(scene,track);
 const shadow=texture(128,128,c=>{let g=c.createRadialGradient(64,64,15,64,64,64);g.addColorStop(0,'#020619cc');g.addColorStop(.56,'#02113699');g.addColorStop(1,'#01031600');c.fillStyle=g;c.fillRect(0,0,128,128)});
 const jet=texture(128,256,c=>{for(let i=0;i<256;i++){let w=58*(i/256)**.62;c.fillStyle='rgba(0,189,255,'+i/256+')';c.fillRect(64-w,255-i,w*2,1);c.fillStyle='rgba(120,255,255,'+i/300+')';c.fillRect(64-w*.5,255-i,w,1)}});
 const ships=pilots.map((_,i)=>craft(scene,i,shadow,jet,model));
 const rot=new T.Matrix4();
 function height(a){
  if(a.air>0)return 1.4*a.air/1.08+4.3*Math.sin(Math.PI*a.air/1.08);
  for(const r of track.ramps){
   const d=mod(r.s-a.s,track.L);
   if(d<10&&Math.abs(a.x-r.x)<3.65)return (10-d)*.14
  }
  return 0
 }
 function draw(race,dt){
  for(const a of race.ships){
   const {body,shadow,jets}=ships[a.i],u=track.at(a.s);
   body.visible=shadow.visible=!a.finish||!a.i;if(!body.visible)continue;
   body.position.copy(offset(u,a.x,1.02+height(a)+.052*Math.sin(race.time*6+a.i)));
   body.quaternion.setFromRotationMatrix(rot.makeBasis(u.r,u.up,u.f.clone().negate()));
   shadow.position.copy(offset(u,a.x,.165));shadow.quaternion.copy(body.quaternion);shadow.rotateX(-Math.PI/2);
   body.rotateY(-a.lean*.29);body.rotateZ(-a.lean+a.roll);
   if(a.air)body.rotateX((a.air-.54)*.44);
   if(!a.i&&race.drift)body.rotateY(-a.lean*.65);
   if(!a.i)for(let j of jets)j.material.color.set(race.over?0xff9bff:race.drift?0xffc16a:0xffffff);
   
   const len=(a.boost>0?6.4:1.2+a.v/55)*(.95+.09*Math.sin(race.time*59));
   for(let j of jets){j.scale.y=len;j.position.z=2.38+len/2}
  }
  const p=race.player,f=track.at(p.s),next=track.at(p.s+14);
  const aspect=innerWidth/innerHeight,back=aspect<.85?13:10.1,noise=race.shake;
  cam.fov=mix(cam.fov,(aspect<.85?76:63)+p.v*.074+(p.boost?9:0),1-Math.exp(-dt*6));
  cam.aspect=aspect;cam.updateProjectionMatrix();
  cam.position.copy(offset(f,p.x*.92+noise*(Math.random()-.5),4.5+height(p)*.85+noise*(Math.random()-.5),-back));
  cam.up.copy(f.up).lerp(vec(0,1,0),.48);cam.lookAt(offset(next,p.x*.76,1.15+height(p)*.49));
  sky.position.copy(cam.position);
  renderer.render(scene,cam)
 }
 function dispose(){
  let assets=new Set();
  scene.traverse(o=>{if(o.geometry)assets.add(o.geometry);if(o.material){assets.add(o.material);if(o.material.map)assets.add(o.material.map)}});
  assets.forEach(x=>x.dispose())
 }
 return {draw,dispose,model}
}
