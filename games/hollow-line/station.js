function station(canvas,sim){
 const T=THREE, PI=Math.PI, H=3.45;
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(74,1,.045,46),mirror=cam.clone();
 scene.fog=new T.FogExp2(0x09191b,.051);
 const rt=new T.WebGLRenderTarget(512,288),uni={
  beacons:{value:sim.targets.slice(0,3).map(f=>new T.Vector4(f.x-dirs[f.d][0]*.71,2.33,f.z-dirs[f.d][1]*.71,0))},
  time:{value:0},torch:{value:1},facing:{value:new T.Vector3()},eye:{value:new T.Vector3()},
  screen:{value:new T.Vector2()},reflectTex:{value:rt.texture}};
 const textureLoader=new T.TextureLoader();
 function load(name){let t=textureLoader.load(name+'.jpg');t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
 const vert=`
 varying vec2 vUv; varying vec3 wp,n,tint;
 attribute vec3 color;
 void main(){
 vUv=uv;wp=(modelMatrix*vec4(position,1.)).xyz;n=normalize(mat3(modelMatrix)*normal);tint=color;
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`;
 const frag=`
 varying vec2 vUv; varying vec3 wp,n,tint;
 uniform vec3 eye,facing;
 uniform float time,torch;
 uniform vec4 beacons[3];
 uniform sampler2D tex,reflectTex;
 uniform vec2 screen;
 void main(){
 vec3 v=wp-eye;
 float d=length(v);vec3 dir=v/max(.001,d);
 float angle=dot(dir,facing);
 float beam=(smoothstep(.77,.955,angle)*.52+smoothstep(.897,.91,angle)*.24+smoothstep(.935,1.,angle)*.49);
 beam*=torch*(1.+.06*sin(angle*390.))*max(.04,dot(n,-dir))*7./(2.8+.135*d*d);
 vec2 cell=floor(wp.xz/3.6+.5);
 vec2 loc=wp.xz-cell*3.6;
 float type=mod(cell.x+cell.y*3.-7.,5.);
 float red=1.-step(.1,type);
 float fluoro=mod(cell.x+cell.y+1.,2.);
 float flicker=1.-.52*step(.952,sin(time*4.8+cell.y*3.7))*step(.25,sin(time*32.+cell.x));
 float height=3.15-wp.y;
 vec3 ld=vec3(-loc.x,height,-loc.y);
 float diffuse=max(.1,dot(normalize(ld),n));
 float light=(.17+.83*diffuse);
 light*=1.-.64*smoothstep(1.28,2.4,length(loc));
 vec3 area=mix(vec3(.49,1.03,1.02),vec3(1.85,.135,.065),red);
 area*=light*flicker*(1.-.92*fluoro)*3.7/(1.+dot(ld,ld)*.61);
 vec3 stone=texture2D(tex,vUv).rgb;
 vec3 base=stone*tint;
 float wear=texture2D(tex,vUv*.647+vec2(.167,.217)).g;
 float ao=1.;
 #ifdef WALL
 float stain=smoothstep(.31,.72,stone.g);
 ao=(.58+.42*smoothstep(.0,.124,min(vUv.x,1.-vUv.x)))*(.86+stain*.165);
 #endif
 #ifdef METAL
 ao=.64+.75*wear;
 #endif
 for(int i=0;i<3;i++){
  vec3 q=beacons[i].xyz-wp;
  float radius=dot(q,q);
  vec3 glow=mix(vec3(2.3,.155,.016),vec3(.08,1.34,.8),beacons[i].w);
  area+=glow*(.072+.75*max(0.,dot(normalize(q),n)))/(radius+.22)*(1.-smoothstep(1.,11.,radius));
 }
 vec3 illum=vec3(.068,.118,.135)+area+vec3(1.,.953,.81)*beam;
 vec3 col=base*illum*ao;
 vec3 grad=vec3(dFdx(stone.g),dFdy(stone.g),0.);
 vec3 N=normalize(n+grad*.29);
 float glint=pow(max(0.,dot(normalize(normalize(ld)-dir),N)),29.);
 col+=glint*area*.65+vec3(.24,.258,.24)*beam*pow(max(0.,dot(N,-dir)),19.)*(.17+wear);
 #ifdef FLOOR
 vec2 coord=gl_FragCoord.xy/screen;
 float rough=texture2D(tex,wp.xz*vec2(.36,.93)).r;
 float wave=sin(39.*wp.z+sin(wp.x*3.+time*1.3)+time*2.)*.0017;
 vec2 offset=vec2((rough-.38)*.023,(rough-.38)*.087+wave);
 vec3 refl=texture2D(reflectTex,vec2(coord.x,1.-coord.y)+offset).rgb;
 float wet=clamp(1.01-base.r-abs(dir.y)*.58,.13,.84);
 col+=wet*refl;
 col+=area*.18;
 #endif
 float fog=1.-exp(-max(0.,d-1.)*.048);
 col=mix(col,vec3(.022,.105,.121),fog)+vec3(.033,.056,.052)*beam*min(d*.45,1.);
 gl_FragColor=vec4(col,1.);
 }`;
 const mats=['wall','floor','cement','iron'].map((name,i)=>new T.ShaderMaterial({uniforms:{...uni,tex:{value:load(name)}},vertexShader:vert,fragmentShader:frag,defines:i===1?{FLOOR:1}:i===0?{WALL:1}:i===3?{METAL:1}:{}}));
 // Bake the station into four material batches.
 const groups=mats.map(()=>({position:[],normal:[],uv:[],color:[],indices:[]}));
 const batches=[],sections=[],width=grid[0].length,trace=sightGrid();
 function section(c,r){
  sections.push({c,r,x:c*S,z:r*S,id:r*width+c,begin:groups.map(g=>g.indices.length),start:scene.children.length,draw:null})
 }
 function endSection(){
  const tile=sections[sections.length-1];
  tile.end=groups.map(g=>g.indices.length);
  tile.props=scene.children.slice(tile.start).filter(o=>!o.isSprite);
 }

 const boxGeo=new T.BoxGeometry(),cylGeo=new T.CylinderGeometry(1,1,1,10),v=new T.Vector3();
 function bake(shape,x,y,z,w,h,b,mat,tint,rot,rx=0,rz=0){
  const data=groups[mat],a=shape.attributes,e=new T.Euler(rx,rot,rz,'YXZ');
  const col=new T.Color(tint).convertLinearToSRGB();
  const offset=data.position.length/3,index=shape.index.array;
  for(let i=0;i<index.length;i++)data.indices.push(offset+index[i]);
  for(let i=0;i<a.position.count;i++){
   v.fromBufferAttribute(a.position,i);v.set(v.x*w,v.y*h,v.z*b).applyEuler(e);
   data.position.push(v.x+x,v.y+y,v.z+z);
   v.fromBufferAttribute(a.normal,i).applyEuler(e);data.normal.push(v.x,v.y,v.z);
   data.color.push(col.r,col.g,col.b);
   data.uv.push(a.uv.getX(i),a.uv.getY(i));
  }
 }
 function box(x,y,z,w,h,b,mat=3,tint=0xffffff,rot=0){bake(boxGeo,x,y,z,w,h,b,mat,tint,rot)}
 function pipe(x,y,z,rad,len,rot,tint){bake(cylGeo,x,y,z,rad,len,rad,3,tint,rot,PI/2)}
 const lit=(color)=>new T.MeshBasicMaterial({color});
 const cube=new T.BoxGeometry();
 function mesh(geo,mat,x,y,z,parent=scene){
  let o=new T.Mesh(geo,mat);o.position.set(x,y,z);parent.add(o);return o
 }
 function solid(x,y,z,w,h,b,m,rot=0){
  let o=mesh(cube,m,x,y,z);o.scale.set(w,h,b);o.rotation.y=rot;return o
 }
 const plane=new T.PlaneGeometry(1,1);
 function sign(x,y,z,w,h,rot,txt,bg,fg='#f6f6d7'){
  const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);
  let g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);
  g.strokeStyle=fg;g.lineWidth=5;g.strokeRect(9,9,c.width-18,c.height-18);g.fillStyle=fg;
  g.textBaseline='middle';g.textAlign='center';g.font='bold '+Math.round(c.height*.66)+'px Arial';g.fillText(txt,256,c.height*.53,458);
  for(let i=0;i<1900;i++){g.fillStyle='rgba(0,0,0,.29)';g.fillRect(Math.random()*512,Math.random()*c.height,Math.random()*4,Math.random()*7)}
  let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
  let o=mesh(plane,new T.MeshBasicMaterial({map:t}),x,y,z);o.scale.set(w,h,1);o.rotation.y=rot;return o
 }
 let gc=document.createElement('canvas');gc.width=gc.height=128;
 let ctx=gc.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64);
 grad.addColorStop(0,'#fff');grad.addColorStop(.13,'#ffffff78');grad.addColorStop(.48,'#ffffff20');grad.addColorStop(1,'#ffffff00');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
 let halo=new T.CanvasTexture(gc);
 function glow(x,y,z,w,h,color,opacity){
  const spr=new T.Sprite(new T.SpriteMaterial({map:halo,color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending}));
  spr.scale.set(w,h,1);spr.position.set(x,y,z);scene.add(spr);return spr
 }
 let lights=[],fixtures=[],floor;
 const details=detailing(T,scene,uni,mats[3].uniforms.tex.value);
 const {part,bake:finishPart,wire,rod}=details;

 function cable(c,r,angle){
   const g=part(scene,c*S,0,r*S);g.rotation.y=angle;
   for(let i=0;i<3;i++){
    let low=2.59+.082*i;
    wire(g,i===0?0x573331:0x171b1d,.016,[[1.46,3.23,-1.6],[1.42,low,-.38],[1.37,low+.06,.3],[1.44,3.2,1.56]]);
   }
   finishPart(g);
 }

 for(let r=1;r<grid.length;r++)for(let c=1;c<grid[r].length;c++)if(openAt(c,r)){
  section(c,r);
  let x=c*S,z=r*S,rot=openAt(c,r-1)||openAt(c,r+1)?0:PI/2;
  if((c*7+r*3)%4===1||c===6&&r===10)cable(c,r,rot);
  box(x,-.06,z,S,.12,S,1);box(x,H+.05,z,S,.1,S,2);
  for(let i=0;i<4;i++){
   let [dx,dz]=dirs[i];if(openAt(c+dx,r+dz))continue;
   let yaw=-i*PI/2,xx=x+dx*1.86,zz=z+dz*1.86;
   box(xx,H/2,zz,S,H,.12,0,0xffffff,yaw);
   for(let side of [-1,1]){
    box(x+dx*1.73+dz*1.74*side,H/2,z+dz*1.73-dx*1.74*side,.116,H,.142,3,0x9d9b88,yaw);
    box(x+dx*1.7+dz*1.74*side,.31,z+dz*1.7-dx*1.74*side,.15,.62,.18,3,0x655e53,yaw);
   }
   box(x+dx*1.72,.13,z+dz*1.72,S,.12,.12,3,0x595753,yaw);
   for(let j=0;j<2;j++){
    let y=.33+j*.105;
    pipe(x+dx*1.676,y,z+dz*1.676,.038,S,yaw+PI/2,0xaaa494);
    for(let k of [-1,1])pipe(x+dx*1.676+dz*k*1.03,y,z+dz*1.676-dx*k*1.03,.056,.083,yaw+PI/2,0x857b6d);
   }
   const has=sim.targets.some(f=>f.c===c&&f.r===r&&f.d===i);
   if(!has&&((r*7+c+i)%6===0)){
    box(x+dx*1.73,1.25,z+dz*1.73,1.48,2.5,.12,3,0x948e7c,yaw);
    box(x+dx*1.64,1.25,z+dz*1.64,1.28,2.42,.08,3,0x576160,yaw);
    sign(x+dx*1.59,1.75,z+dz*1.59,.79,.22,yaw,'NO ENTRY','#582318','#c59b73');
    for(let j=0;j<5;j++)box(x+dx*1.58,.3+j*.07,z+dz*1.58,.78,.032,.046,3,0x33322c,yaw)
   }else if(!has&&(r+c*2+i)%5===0){
    sign(x+dx*1.786,1.97,z+dz*1.786,1.45,.44,yaw,'STATION   13','#102121','#869c92');
   }
  }
  for(let side of [-1,1]){
   let dx=Math.cos(rot)*side,dz=-Math.sin(rot)*side;
   for(let j=0;j<3;j++){
    const off=1.48-j*.23,rad=[.137,.08,.055][j];
    pipe(x+dx*off,3.08+j*.025,z+dz*off,rad,S,rot,j===0?0xb57046:0x848f88);
    pipe(x+dx*off,3.08+j*.025,z+dz*off,rad+.029,.125,rot,0x787469);
   }
   box(x+dx*.99,.006,z+dz*.99,.057,.009,S,3,0xdca039,rot)
  }
  box(x,3.288,z,3.6,.19,.1,3,0x6e766f,rot);
  if((r+c)%2===1){
   let red=(c+r*3-7)%5===0,color=red?0xff240e:0xb5ffff,mat=lit(red?0xff422e:0xecffff);
   box(x,3.17,z,.48,.13,1.46,3,0x77776a,rot);
   for(let side of [-1,1])solid(x+.09*side*Math.cos(rot),3.08,z-.09*side*Math.sin(rot),.08,.055,1.34,mat,rot);
   let light=glow(x,3.03,z,4.4,2.75,color,.58);
   for(let i of [-1,1])box(x+i*.17*Math.cos(rot),3.072,z-i*.17*Math.sin(rot),.025,.072,1.47,3,0x3e4141,rot);
   lights.push({light,mat,c,r})
  }
  endSection();
 }
 for(let f of sim.targets){
  section(f.c,f.r);
  let [dx,dz]=dirs[f.d],rot=-f.d*PI/2;
  let b=(side,y,inset,w,h,depth,color)=>box(f.x-dx*inset+dz*side,y,f.z-dz*inset-dx*side,w,h,depth,3,color,rot);
  let s=(y,inset,w,h,txt,bg,fg)=>sign(f.x-dx*inset,y,f.z-dz*inset,w,h,rot,txt,bg,fg);
  const lamp=lit(0xff411c);let machine=null;
  if(f.id==='LIFT'){
   b(0,1.38,-.06,2.6,2.76,.25,0x858989);
   for(let i of [-1,1]){b(i*.548,1.22,.071,1.072,2.44,.052,0xa9b5af);b(i*.548,1.18,.116,1.06,.093,.04,0x381e15)}
   s(2.57,.13,1.42,.34,'EXIT   /   LIFT','#105047','#cefff4');
   s(1.54,.12,.72,.22,'LEVEL 13','#161917');
   solid(f.x-.21*dx,2.86,f.z-.21*dz,1.5,.074,.1,lamp,rot);
  }else{
   machine=details.cabinet(f,rot,lamp);
   s(2.748,.056,.41,.412,f.id,'#392914','#ffc660');
  }
  let offset=f.id==='LIFT'?.4:.68;
  fixtures.push({lamp,machine,glow:glow(f.x-dx*offset,f.id==='LIFT'?2.86:2.37,f.z-dz*offset,2.9,1.8,0xff3010,.68)})
  endSection();
 }
 // Wayfinding boards at the two main crossings.
 for(let [r,text] of [[10,'POWER  A   ›'],[7,'‹   B       C   ›'],[4,'‹   POWER  B']]){
  section(6,r);
  let z=r*S-.15;
  box(6*S,2.66,z,2.03,.43,.1);
  sign(6*S,2.66,z+.059,1.98,.4,0,text,'#282419','#e8c779');
  sign(6*S,2.66,z-.059,1.98,.4,PI,'EXIT  LIFT    ↑','#114640','#b0ead4');
  for(let side of [-1,1])box(6*S+.8*side,2.99,z,.035,.67,.035)
  endSection();
 }
 for(let i=0;i<4;i++){
  let g=new T.BufferGeometry();
  const ArrayType=groups[i].position.length/3>65535?Uint32Array:Uint16Array;
  const source=new ArrayType(groups[i].indices);delete groups[i].indices;
  const active=new T.BufferAttribute(new ArrayType(source.length),1).setUsage(T.DynamicDrawUsage);
  g.setIndex(active);
  batches.push({g,active,source});
  for(let [key,data] of Object.entries(groups[i]))g.setAttribute(key,new T.Float32BufferAttribute(data,key==='uv'?2:3));
  let o=mesh(g,mats[i],0,0,0);if(i===1)floor=o
 }
 // Upload only index ranges on visibility changes. Vertices stay on the GPU.
 for(const tile of sections)tile.ranges=batches.map(({source},i)=>source.subarray(tile.begin[i],tile.end[i]));
 groups.length=0;
 function selectTiles(p,catching){
  const seen=trace(p.x,p.z);
  const forwardX=Math.sin(p.yaw),forwardZ=-Math.cos(p.yaw);
  const diagonal=Math.atan(Math.tan(cam.fov*PI/360)*Math.hypot(1,cam.aspect));
  const sinA=Math.sin(diagonal)/Math.cos(p.pitch);
  const cosA=Math.sqrt(Math.max(0,1-sinA*sinA));
  let changed=false;
  for(const tile of sections){
   const x=tile.x-p.x,z=tile.z-p.z;
   const front=x*forwardX+z*forwardZ,side=Math.abs(x*forwardZ-z*forwardX);
   // Circumscribed tile radius, plus room for trim and pipes.
   const draw=!!seen[tile.id]&&(catching>0||sinA>=1||side*cosA-front*sinA<2.81);
   if(draw===tile.draw)continue;
   changed=true;tile.draw=draw;
   for(const prop of tile.props)prop.visible=draw;
  }
  if(!changed)return;
  for(let i=0;i<batches.length;i++){
   const {active,g}=batches[i];
   let count=0;
   for(const tile of sections)if(tile.draw){
    const range=tile.ranges[i];
    active.array.set(range,count);count+=range.length
   }
   g.setDrawRange(0,count);
   active.clearUpdateRanges();active.addUpdateRange(0,count);active.needsUpdate=true
  }
 }
 const place=details.pursuer();
 const shadow=mesh(plane,new T.MeshBasicMaterial({map:halo,color:0x000000,transparent:true,depthWrite:false}),0,.016,0);
 shadow.scale.set(2.8,1.7,1);shadow.rotation.x=-PI/2;
 // Keep the main scene at native resolution. Reduce reflection cost first.
 let samples=0,cost=0,low=false,frame=0;
 // A depth-only pass prevents shading the many rooms behind the first wall.
 const depthOnly=new T.ShaderMaterial({colorWrite:false,vertexShader:vert,fragmentShader:'void main(){gl_FragColor=vec4(0.);}',polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:4});
 const blockers=scene.children.filter(o=>o.material===mats[0]||o.material===mats[1]||o.material===mats[2]);
 const early=new T.Scene();
 for(let o of blockers)early.add(new T.Mesh(o.geometry,depthOnly));
 renderer.autoClear=false;
 function adjust(dt){
  samples++;cost+=dt;
  if(samples>=40||cost>1.1){
   let mean=cost/samples;
   if((!low&&mean>.046)||(low&&samples>=40&&mean<.016)){
    low=!low;resize();
   }
   samples=cost=0
  }
 }
 function resize(){
  const ratio=Math.min(devicePixelRatio,2,Math.sqrt((low?2300000:4600000)/innerWidth/innerHeight));
  renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight,false);
  uni.screen.value.set(canvas.width,canvas.height);
  let frac=low?.28:.55;rt.setSize(Math.ceil(canvas.width*frac),Math.ceil(canvas.height*frac));frame=0;
  for(let camera of [cam,mirror]){camera.aspect=innerWidth/innerHeight;camera.fov=innerWidth<innerHeight?88:72;camera.updateProjectionMatrix()}
 }
 resize();addEventListener('resize',resize);
 function draw(game,catching=0){
  const {p,m,t}=game;
  cam.position.set(p.x,1.61+Math.sin(game.steps*3.7)*.034+Math.sin(t*2.5)*.008,p.z);
  cam.rotation.set(p.pitch,-p.yaw,Math.sin(game.steps*1.85)*.004,'YXZ');
  if(catching){
   let a=Math.atan2(m.x-p.x,p.z-m.z);
   cam.rotation.set(.42,-a,.05*catching,'YXZ');
   cam.position.y=1.74;
  }
  uni.eye.value.copy(cam.position);cam.getWorldDirection(uni.facing.value);
  uni.torch.value=game.light?(game.charge<.12?.69+.23*Math.sin(t*42):1):0;
  uni.time.value=t;
  if(catching)uni.torch.value=.86;
  selectTiles(p,catching);
  place(game,catching);
  shadow.visible=game.count>0;shadow.position.set(m.x,.018,m.z);
  for(let {light,mat,c,r} of lights){
   let off=Math.sin(t*4.8+r*3.7)>.952&&Math.sin(t*32+c)>.25;
   light.material.opacity=off?.09:.62;mat.color.set(off?0x263f40:(c+r*3-7)%5===0?0xff5338:0xd8ffff)
  }
  fixtures.forEach(({machine,lamp,glow},i)=>{
   let on=i===3?game.count===3:game.targets[i].on;
   if(machine){machine(game.targets[i],t);uni.beacons.value[i].w=on?1:0}
   lamp.color.set(on?0x3affbc:0xff421b);glow.material.color.copy(lamp.color);glow.material.opacity=on?.56:.77+.17*Math.sin(t*4)
  });
  mirror.position.copy(cam.position);mirror.position.y*=-1;mirror.rotation.set(-p.pitch,-p.yaw,0,'YXZ');
  renderer.setClearColor(0x06181b);
  if(!low||frame++%2===0){
   // Only the floor samples this texture. Include roll, wave distortion and filtering.
   const horizon=.5+.5*Math.tan(cam.rotation.x)/(Math.tan(cam.fov*PI/360)*Math.cos(cam.rotation.z));
   const bottom=clamp(Math.floor((horizon-.5*cam.aspect*Math.abs(Math.tan(cam.rotation.z))-.04)*rt.height)-2,0,rt.height-1);
   rt.scissor.set(0,bottom,rt.width,rt.height-bottom);rt.scissorTest=true;
   floor.visible=false;renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,mirror);
  }
  floor.visible=true;renderer.setRenderTarget(null);renderer.clear();renderer.render(early,cam);renderer.render(scene,cam);
 }
 return {draw,adjust}
}
