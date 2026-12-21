'use strict';
const $=id=>document.getElementById(id),T=THREE,pi=Math.PI,{sin,cos,abs,hypot,min,max,random:r}=Math;
let renderer,cam,scene,mode='menu',now=0,light=false,got=false,ammo=0,power=0,stun=0,hidden=false,shake=0,scares=true,sound=true,ac,master,keys={},yaw=0,pitch=0,walk=0,wait=0,alert=0,step=0,beat=0,flash=0,drag,moveX=0,moveY=0,nearest;
const hero={x:0,z:24},bot={x:0,z:-18},blocks=[],units=[],things=[],boxes=[],limbs=[],plates=[],route=[],V=T.Vector3;
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z),set=(o,x,y,z)=>{o.position.set(x,y,z);return o};
function group(parent,x=0,y=0,z=0){let g=new T.Group();parent.add(g);return set(g,x,y,z)}
function paint(n,fn){let c=document.createElement('canvas');c.width=c.height=n;fn(c.getContext('2d'),n);let a=new T.CanvasTexture(c);a.wrapS=a.wrapT=T.RepeatWrapping;return a}
let grain=paint(512,(g,n)=>{g.fillStyle='#999';g.fillRect(0,0,n,n);for(let i=0;i<43000;i++){let w=.5+r()**6*33;g.fillStyle='rgba('+ (r()<.5?'0,0,0':'255,255,255')+','+(.25/w**.45)+')';g.fillRect(r()*n,r()*n,w,w*(.25+r()))}});
const glowTex=paint(128,g=>{let a=g.createRadialGradient(64,64,0,64,64,64);[1,.45,.11,0].forEach((v,i)=>a.addColorStop([0,.09,.42,1][i],'rgba(255,255,255,'+v+')'));g.fillStyle=a;g.fillRect(0,0,128,128)});
const uniforms={inkLevel:{value:0},reflectFloor:{value:false},bounce:{value:grain},waterMatrix:{value:new T.Matrix4()},walls:{value:new T.TextureLoader().load("walls.webp")},atlas:{value:new T.TextureLoader().load("surfaces.webp")},ao:{value:null},grain:{value:grain},lamp:{value:0},power:{value:0},time:{value:0},shock:{value:0},eye:{value:new V()}};
let mat=new T.ShaderMaterial({uniforms,vertexColors:true,vertexShader:`
varying vec3 P,N,C;
void main(){P=(modelMatrix*vec4(position,1.)).xyz;N=normalize(vec3(vec4(normalMatrix*normal,0.)*viewMatrix));C=color;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
fragmentShader:`
varying vec3 P,N,C;
uniform float inkLevel;uniform bool reflectFloor;
uniform sampler2D grain,atlas,ao,bounce,walls;uniform mat4 waterMatrix;
uniform float time,lamp,power,shock;
uniform vec3 eye;
void main(){
 vec3 d=P-cameraPosition;float l=length(d);vec3 v=normalize(d),n=normalize(N);
 vec2 uv=abs(n.y)>.65?P.xz:vec2(abs(n.x)>.65?P.z:P.x,P.y);
 float dirt=texture2D(grain,uv*.15).r;float tex=dirt*.8+texture2D(grain,uv*vec2(.6,1.7)).r*.88;
 float top=.7+.3*n.y;
 float annex=smoothstep(26.1,27.8,abs(P.z));
 float flicker=1.-.15*pow(max(0.,sin(time*3.13+floor(P.z/10.))),18.)*(.5+.5*sin(38.*time));
 bool ground=P.y<.01&&n.y>.95;
 if(reflectFloor&&cameraPosition.y<0.&&P.y<.016)discard;
 bool brick=(abs(P.x)>22.96||(abs(P.z)>26.96&&abs(P.z)<27.44&&P.y>.05))&&P.y<9.85;
 vec3 wallCol=vec3(0.);
 bool wood=abs(C.g-C.b)>.128&&C.r>.50&&C.g>.33&&C.g<.63&&C.b>.15;
 vec2 cell=ground?vec2(0.,1.):(brick?vec2(1.,1.):(wood?vec2(0.,0.):vec2(1.,0.)));
 vec2 st=uv*(ground?.26:(wood?.64:.39));
 vec3 sampleCol=texture2D(atlas,(cell+.008+.984*fract(st))*.5).rgb;
 float aoFactor=texture2D(ao,vec2(.5+P.x/80.,.5-P.z/80.)).r;
 vec3 base=C;
 if(ground)base=sampleCol*1.45;
 else if(brick){
 vec2 wallUV=vec2(fract((abs(P.x)>22.96?P.z:P.x)/17.),clamp(P.y*.101,0.,1.));
 if(abs(P.z+6.)>7.||P.x<22.)wallUV.x=wallUV.x*.51;
 wallCol=texture2D(walls,wallUV).rgb;
 base=wallCol*.87;
 }
 else if(wood)base=C*(.38+sampleCol*1.51);
 else base*=.49+sampleCol*1.16;
 tex=.56+.44*tex;
 vec2 off=mod(P.xz+vec2(5.,6.),vec2(10.,12.))-vec2(5.,6.);
 vec3 a=vec3(-off.x,5.6-P.y,-off.y);
 float spot=pow(max(0.,normalize(a).y),8.)*(.94+.06*sin(time*5.+floor(P.z/12.)));
 float center=-(mat3(viewMatrix)*v).z;
 float beam=smoothstep(.794,.979,center)*(.34+.66*smoothstep(.946,.999,center));
 beam+=.077*smoothstep(.875,.92,center)*(1.-smoothstep(.92,.942,center));
 float facing=max(0.,dot(-v,n));
 float torch=lamp*(.08+.92*beam)*(.4+.6*facing)/(1.+.044*l*l);
 float sky=pow(.5+.5*cos(P.z*.785),3.)*smoothstep(8.,22.,abs(P.x));
 vec3 lit=vec3(.24,.38,.53)*(top+.36*power+1.7*sky)+vec3(1.15,.73,.36)*spot*(.6+.5*dot(normalize(a),n));
 float emergency=smoothstep(17.,20.,abs(P.x))*(1.-smoothstep(2.,8.,abs(P.z)));
 vec3 cool=vec3(.52,.92,1.04);
 vec3 fixture=abs(P.x)<5.?vec3(.94,.7,.43):cool;
 float bounceLight=pow(max(0.,dot(n,normalize(vec3(-sign(P.x),.27,.12)))),2.);
 vec3 sides=vec3(.08,.34,.42)*bounceLight*(.18+sky);
 vec2 delta=vec2(abs(P.x)-14.,abs(P.z)-31.5);
 vec3 roomLight=(P.z>0.?vec3(.98,.64,.32):vec3(.42,.97,1.02))*(.41+.69*max(0.,n.y))*(.7+.3*cos(1.48*delta.y));
 lit=mix(vec3(.16,.32,.39)*(top+.45*power+sky)+sides+fixture*spot*(.62+.6*dot(normalize(a),n))*flicker+vec3(.75,.023,.009)*emergency,roomLight*flicker+vec3(.07,.14,.17),annex);
 lit+=torch*vec3(1.23,1.18,1.07)+vec3(.4,1.,1.4)*shock/(1.+l*.1);
 lit+=vec3(1.,.05,.01)*.019/(.032+dot(P-eye,P-eye));
 float rim=pow(1.-clamp(facing,0.,1.),3.);
 vec3 col=base*lit*tex;
 if(abs(C.r-.50)<.13 && C.r>C.g*1.64 && C.b<.21 && length(eye-P)<1.22){
 vec2 knit=uv*vec2(75.,134.);
 float stitch=sin(6.28*(knit.y+abs(fract(knit.x)-.5)));
 col*=.93+.12*stitch+.09*sin(knit.x*6.28);
 }
 if(brick)col+=wallCol*(.38+1.01*smoothstep(.32,.77,wallCol.g));
 col+=vec3(.018,.089,.101)*max(0.,n.y)*(.5+.5*cos(P.z*.78));
 col+=vec3(.14,.34,.45)*rim*(.13+.42*sky+.16*top);
 float shine=pow(max(0.,dot(reflect(v,n),normalize(a))),39.);
 col+=vec3(.29,.25,.17)*shine*(.2+spot)+.22*torch*pow(facing,29.);
 float shade=1.-smoothstep(.02,.62,length(P.xz-eye.xz));
 col*=mix(.19+.81*aoFactor,1.,smoothstep(0.,.94,P.y))*(1.-.79*shade*(1.-smoothstep(0.,.17,P.y)));
 
 if(P.y<.05 && n.y>.8){
 float wet=smoothstep(.445,.697,dirt)*aoFactor;
 if(ground && reflectFloor){
 vec4 mirrored=waterMatrix*vec4(P,1.);
 vec2 st2=mirrored.xy/max(.001,mirrored.w)*.5+.5;
 vec2 jitter=texture2D(grain,P.xz*vec2(.77,2.4)).rg-.61;
 vec3 shineCol=texture2D(bounce,clamp(st2+jitter*vec2(.019,.09),.001,.999)).rgb;
 col=col*(1.-.37*wet)+pow(shineCol,vec3(.9))*wet*(1.2-.82*facing);
 }
 vec3 re=reflect(v,n);vec2 q=P.xz+re.xz*5.6/max(.05,re.y);
 vec2 b=mod(q+vec2(5.,6.),vec2(10.,12.))-vec2(5.,6.);
 col+=wet*(vec3(.09,.17,.22)+vec3(1.,.59,.21)/(1.+dot(b,b)))*(1.-facing);
 
 }
 col*=.74+.26*smoothstep(0.,.65,P.y);col=pow(max(vec3(0.),col),vec3(1.09));
 float fog=1.-exp(-.00144*l*l-.017*l);col+=.044*vec3(.67,.92,1.)*beam*lamp*smoothstep(.5,8.,l);
 vec3 cold=mix(col,vec3(.018,.102,.119)+.043*power,fog);
 float paper=dot(col,vec3(.36,.52,.12));
 vec3 warm=mix(col*vec3(1.38,.85,.48),paper*vec3(1.42,1.03,.64),.56);
 warm+=.065*vec3(1.,.44,.09)*spot;
 gl_FragColor=vec4(mix(cold,mix(warm,vec3(.123,.061,.027)+.027*power,fog),inkLevel),1.);
}`});
const cube=new T.BoxGeometry(),round=new T.SphereGeometry(.5,20,14),tube=new T.CylinderGeometry(.5,.5,1,20);
let fixed,monster,head,mask,metal,held,dust;
function shape(p,geo,x,y,z,w,h,d,c,rz=0,rx=0){
 let m;if(typeof c=='number'){let g=geo.clone(),a=new Float32Array(g.attributes.position.count*3);for(let i=0;i<a.length;i+=3){a[i]=(c>>16)/255;a[i+1]=(c>>8&255)/255;a[i+2]=(c&255)/255}g.setAttribute('color',new T.BufferAttribute(a,3));m=new T.Mesh(g,mat)}else m=new T.Mesh(geo,c);
 m.scale.set(w,h,d);m.rotation.set(rx,0,rz);p.add(m);return set(m,x,y,z)}
const box=(p,...a)=>shape(p,cube,...a),ball=(p,...a)=>shape(p,round,...a),cyl=(p,...a)=>shape(p,tube,...a),bright=c=>new T.MeshBasicMaterial({color:c}),iron=0x423d39,steel=0x75695d,dark=0x201e1c;
function merge(parent){parent.updateWorldMatrix(true,true);let inv=parent.matrixWorld.clone().invert(),meshes=[],pos=[],norm=[],col=[],idx=[];
parent.traverse(o=>{if(o.material!==mat)return;meshes.push(o);let g=o.geometry;g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));let k=pos.length/3;for(let i of g.index.array)idx.push(k+i);pos.push(...g.attributes.position.array);norm.push(...g.attributes.normal.array);col.push(...g.attributes.color.array)});
for(let o of meshes){o.removeFromParent();o.geometry.dispose()}let g=new T.BufferGeometry();for(let [name,a] of [['position',pos],['normal',norm],['color',col]])g.setAttribute(name,new T.Float32BufferAttribute(a,3));g.setIndex(idx);parent.add(new T.Mesh(g,mat))}
// Combine stationary textured props and matching lights. Keep each switchable lamp independent.
function batchDepot(){
 const batches=new Map(),lamps=new Set(units.map(o=>o.lamp));
 fixed.updateWorldMatrix(true,true);
 fixed.traverse(o=>{
  if(!o.isMesh||o.material===mat||lamps.has(o))return;
  const m=o.material,key=m.isMeshBasicMaterial&&!m.map?m.color.getHex():m;
  if(!batches.has(key))batches.set(key,[]);
  batches.get(key).push(o)
 });
 for(const objects of batches.values()){
  if(objects.length<2)continue;
  const pos=[],normal=[],uv=[],idx=[];
  for(const o of objects){
   const g=o.geometry.clone().applyMatrix4(o.matrixWorld),offset=pos.length/3;
   for(const i of g.index.array)idx.push(i+offset);
   pos.push(...g.attributes.position.array);normal.push(...g.attributes.normal.array);uv.push(...g.attributes.uv.array);
   o.removeFromParent()
  }
  const geo=new T.BufferGeometry();
  for(const [key,data,n] of [['position',pos,3],['normal',normal,3],['uv',uv,2]])geo.setAttribute(key,new T.Float32BufferAttribute(data,n));
  geo.setIndex(idx);fixed.add(new T.Mesh(geo,objects[0].material))
 }
 // Stationary objects no longer need a transform update on every frame.
 fixed.updateMatrixWorld(true);
 fixed.traverse(o=>{o.matrixAutoUpdate=false})
}
function halo(p,x,y,z,c,size,opacity=.65){let s=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:c,blending:T.AdditiveBlending,depthWrite:false,opacity}));p.add(s);s.scale.set(size,size,1);return set(s,x,y,z)}
function solid(x,z,w,d){blocks.push({x,z,w:w/2,d:d/2});box(fixed,x,.009,z,w+.35,.012,d+.35,0x252324)}
function sign(p,x,y,z,label,w,h,rot=0){
let map=paint(256,(g,n)=>{g.fillStyle='#141919';g.fillRect(0,0,n,n);g.strokeStyle=g.fillStyle='#fdb453';g.lineWidth=6;g.strokeRect(6,6,244,244);g.font='bold 150px monospace';g.textAlign='center';g.fillText(label,128,182,222)});
let m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));p.add(m);m.rotation.y=rot;set(m,x,y,z)}
function train(x,z){
 let g=group(fixed,x,0,z);solid(x,z,3.6,12);
 box(g,0,1.15,0,3.3,.5,11.8,iron);box(g,0,2.8,-4.3,3.42,3.3,3.3,0x854227);box(g,0,4.55,-4.3,3.7,.22,3.8,dark);
 cyl(g,0,2.58,1.4,2.55,8.3,2.55,0x253c3e,0,pi/2);
 for(let i=-2;i<=5;i++)cyl(g,0,2.58,i,2.64,.105,2.64,0x68533b,0,pi/2);
 cyl(g,0,2.58,5.55,2.3,.18,2.3,dark,0,pi/2);cyl(g,0,2.58,5.68,1.96,.14,1.96,iron,0,pi/2);
 for(let i=0;i<16;i++)ball(g,1.04*cos(i*pi/8),2.58+1.04*sin(i*pi/8),5.68,.09,.09,.09,steel);
 cyl(g,0,4.17,4,.74,1.5,.74,dark);cyl(g,0,4.91,4,.96,.23,.96,steel);ball(g,0,3.7,.4,1,1.6,1,0x936e41);
 cyl(g,0,2.58,5.82,.53,.17,.53,bright(0xffedbd),0,pi/2);halo(g,0,2.58,6,0xffb452,5.7,.92);
 for(let k=0;k<4;k++)shape(g,new T.TorusGeometry(.34+k*.19,.034,6,38),0,2.58,5.77,1,1,1,k===0?0xb08b52:0x302927);
 for(let s of [-1,1]){
 pipe(g,[[.42*s,1.38,5.99],[.42*s,1.95,5.99],[1.43*s,1.95,5.77],[1.56*s,1.95,4.8],[1.56*s,1.95,1.1]],.037,0x807352);
 for(let k=0;k<13;k++)box(g,1.58*s,1.44,k*.49-1.44,.09,.15,.12,steel)
 }
 box(g,0,1,5.85,3.55,.4,.28,0x922d17);
 for(let s of [-1,1]){
 box(g,s*1.72,3.47,-4.3,.04,1.35,1.9,0x0c1718);
 for(let y of [1.66,3])cyl(g,s*1.34,y,1.42,.12,8.2,.12,0x967248,0,pi/2);
 for(let i=-5;i<6;i+=2){cyl(g,s*1.41,.83,i,1.54,.35,1.54,dark,pi/2);cyl(g,s*1.61,.83,i,1.33,.09,1.33,steel,pi/2);cyl(g,s*1.68,.83,i,1.16,.08,1.16,iron,pi/2)}
 box(g,s*1.74,.75,0,.1,.13,10.3,0xc2905b)}
}
function crate(x,z){
 let g=group(fixed,x,0,z);solid(x,z,2.23,2.23);let o={x,z,type:'Hide in crate',range:2.45};things.push(o);boxes.push(o);
 box(g,0,1.054,0,2.132,2.108,2.132,cargo);
 for(let s of [-1,1])for(let k of [-1,1])for(let y of [.073,2.039]){
 box(g,s*1.041,y,k*1.041,.073,.15,.074,iron);
 box(g,s*.998,y,k*1.073,.037,.037,.018,steel)}
}
function generator(x,z,i){
 let g=group(fixed,x,0,z);solid(x,z,1.86,1.26);let o={x,z,range:2.35,type:'Start generator '+(i+1),on:false};things.push(o);units.push(o);
 box(g,0,.23,0,1.86,.26,1.26,dark);box(g,0,.87,0,1.65,1.12,1.05,0xed9018);
 for(let s of [-1,1]){
 let plate=new T.Mesh(new T.PlaneGeometry(1.64,.991),machineFront);
 g.add(plate);set(plate,0,.882,s*.562);plate.rotation.y=s>0?0:pi;
 sign(g,.36*s,1.418,s*.59,String(i+1).padStart(2,'0'),.263,.138,s>0?0:pi);
 for(let k of [-1,1])cyl(g,s*.87,.87,k*.57,.09,1.42,.09,steel);
 box(g,s*.87,1.56,0,.1,.1,1.23,steel)}
 cyl(g,-.48,1.55,0,.18,.48,.18,dark);cyl(g,.4,1.58,0,.29,.31,.29,iron);
 o.lamp=cyl(g,.4,1.84,0,.22,.23,.22,bright(0xffae22));o.glow=halo(g,.4,1.94,0,0xff9800,2.2);
}
function item(x,z,type){let g=group(scene,x,.85,z);g.scale.setScalar(.72);let o={type,range:2.55,x,z,g};things.push(o);
 let color=type.includes('Flash')?0xffdc89:0x4de3ff;
 cyl(g,0,0,0,.16,.59,.16,steel,pi/2);cyl(g,.22,0,0,.26,.2,.26,dark,pi/2);cyl(g,.33,0,0,.23,.03,.23,bright(color),pi/2);
 for(let k=0;k<8;k++)cyl(g,-.28+k*.043,0,0,.17,.019,.17,dark,pi/2);
 for(let k=-1;k<=1;k+=2)cyl(g,.22+.076*k,0,0,.267,.022,.267,0xbd7e22,pi/2);
 if(color===0x4de3ff)box(g,-.17,-.14,0,.12,.27,.13,iron,-.25);
 merge(g);halo(g,0,0,0,color,1.7);box(fixed,x,.34,z,.85,.68,.73,cargo);solid(x,z,.85,.73)}

const rooms=[{x:-14,s:-1,name:'SIGNAL OFFICE',kind:'radio'},{x:14,s:-1,name:'REPAIR SHOP',kind:'locker'},{x:-14,s:1,name:'CREW ROOM',kind:'poster'}];
const equipment=material('equipment.webp',4),concert=material('easter-egg.webp',4);
function panel(x,y,z,w,h,cell,rotation=0){
 let geo=new T.PlaneGeometry(w,h),a=geo.attributes.uv;
 if(cell>=0)for(let i=0;i<4;i++)a.setXY(i,.5*(cell%2)+.006+a.getX(i)*.488,(cell<2?.5:0)+.006+a.getY(i)*.488);
 let m=new T.Mesh(geo,cell<0?concert:equipment);fixed.add(m);m.rotation.y=rotation;return set(m,x,y,z)
}
function doorWall(s){
 let last=-23;
 for(let {x,name} of rooms.filter(q=>q.s===s)){
 let end=x-1.8;box(fixed,(last+end)*.5,4.95,s*27.2,end-last,10,.4,0x856353);
 last=x+1.8;box(fixed,x,6.55,s*27.2,3.61,6.9,.4,0x856353);
 for(let k of [-1,1]){
 box(fixed,x+1.8*k,1.6,s*27,.21,3.2,.59,0x235455);
 for(let j=0;j<5;j++)box(fixed,x+1.8*k,.36+j*.31,s*26.695,.21,.145,.018,0xe6ab40,k*.3)
 }
 box(fixed,x,3.15,s*27,3.8,.23,.58,0x274139);
 sign(fixed,x,3.87,s*26.69,name,4.4,.8,s<0?0:pi);
 for(let j=0;j<2;j++)box(fixed,x,2.99,s*(26.82+j*.14),2.86,.042,.064,bright(0xb9faff));
 halo(fixed,x,2.9,s*26.62,0x58e5ff,3.9,.46)
 }
 box(fixed,(last+23)*.5,4.95,s*27.2,23-last,10,.4,0x856353)
}
function annex({x,s,kind}){
 const rot=s<0?0:pi,z=n=>s*n;
 box(fixed,x,-.12,z(31.5),10.2,.24,9.1,0x69665e);
 box(fixed,x,3.59,z(31.5),10.2,.21,9.1,0x463f38);
 for(let dx of [-2.5,2.5])panel(x+dx,1.75,z(36),5,3.5,3,rot);
 for(let k of [-1,1]){
 for(let zz of [29.25,33.75])panel(x+k*5,1.75,z(zz),4.5,3.5,3,-k*pi/2);
 for(let yy of [.14,3.31])box(fixed,x+k*4.93,yy,z(31.5),.13,.24,9,0x273739);
 for(let j=0;j<3;j++)cyl(fixed,x+k*(3.66+j*.3),3.27,z(31.5),.17,9,.17,j===1?0x763225:steel,0,pi/2);
 for(let zz of [29.4,33.7]){
 box(fixed,x,3.27,z(zz),3.14,.14,.48,iron);
 box(fixed,x,3.17,z(zz+k*.099),2.92,.049,.06,bright(s>0?0xffdda2:0xc0fbff));
 halo(fixed,x+k*.76,3.08,z(zz),s>0?0xffbd63:0x8cf1ff,3,.38)}
 }
 for(let j=0;j<3;j++)pipe(fixed,[[x-4.85,3,z(29+j*.2)],[x-3,2.71-j*.14,z(29.6)],[x-1.9,2.98,z(30.8)],[x+2,3.47,z(31.5)]],.021,dark);
 crate(x-3.1,z(30.4));
 for(let k of [-1,1]){
 let a=x+3.41*k;solid(a,z(35.5),2.6,.86);box(fixed,a,1.29,z(35.5),2.58,2.58,.81,iron);
 panel(a,1.29,z(35.07),2.53,2.53,kind==='locker'||k<0?0:2,rot);
 box(fixed,a,2.62,z(35.45),2.7,.07,.98,steel)
 }
 let tableX=x+3.42;solid(tableX,z(30.6),1.14,2.8);
 box(fixed,tableX,.95,z(30.6),1.14,.14,2.8,0x805133);
 for(let k of [-1,1])for(let h of [-1,1])box(fixed,tableX+.45*k,.46,z(30.6+h*1.28),.1,.92,.1,iron);
 for(let j=0;j<6;j++)box(fixed,tableX+.06*sin(j),1.026+j*.009,z(30.28+.05*cos(j)),.51,.008,.67,0xbbb29c).rotation.y=.16*j;
 panel(x+4.96,1.88,z(31),2.78,2.2,kind==='locker'?0:1,-pi/2);
 for(let j=0;j<4;j++)cyl(fixed,tableX+.1*cos(j*2.2),1.18,z(31.05+.22*j),.18,.34,.18,j%2?0x975440:steel);
 for(let j=0;j<8;j++)box(fixed,x-1.8+sin(j*3)*1.31,.007+j*.001,z(31.7+cos(5*j)*2.8),.23,.008,.32,0xaa9372).rotation.y=j;
 const add=(type,zz)=>things.push({x,z:z(zz),range:2.46,type,special:kind});
 if(kind==='poster'){
 panel(x-1.03,1.77,z(35.87),1.7,2.55,1,rot);
 panel(x+1.04,1.68,z(35.865),1.93,1.93,-1,rot);
 add('Inspect concert poster',35.75);things.at(-1).x+=1.04;
 solid(x-1.8,z(33.1),3.43,.59);
 for(let j of [-1,1])box(fixed,x-1.8,.52,z(33.1+j*.144),3.41,.088,.26,0x8f6039);
 for(let k of [-1,1])box(fixed,x-1.8+k*1.38,.24,z(33.1),.16,.49,.56,iron);
 }else if(kind==='radio'){
 panel(x,2.25,z(35.9),3.68,1.96,1);
 solid(x,z(34.79),3.28,1.05);box(fixed,x,.91,z(34.79),3.28,.13,1.05,0x694532);
 for(let k of [-1,1])box(fixed,x+k*1.31,.46,z(34.8),.54,.85,.97,iron);
 box(fixed,x,1.25,z(34.6),1.32,.58,.45,0x634c32);
 for(let i=0;i<10;i++)box(fixed,x-.54+i*.063,1.26,z(34.35),.037,.41,.036,dark);
 box(fixed,x+.33,1.38,z(34.35),.49,.119,.035,bright(0xffa449));halo(fixed,x+.33,1.38,z(34.28),0xff8c33,.88);
 for(let i of [.21,.48])cyl(fixed,x+i,1.15,z(34.33),.123,.12,.123,steel,0,pi/2);
 cyl(fixed,x-.58,1.93,z(34.58),.026,.98,.026,steel,.26);add('Switch on decoy radio',34.5)
 }else{
 panel(x,2.14,z(35.93),3.7,2.71,0);solid(x,z(34.18),1.84,.91);
 box(fixed,x,.59,z(34.18),1.83,1.18,.9,0x21444b);box(fixed,x,1.18,z(34.18),1.9,.12,.99,0x356474);
 for(let k of [-1,1])box(fixed,x+.61*k,.64,z(33.71),.12,1.16,.06,steel);
 sign(fixed,x,.72,z(33.68),'STUN',.93,.46);
 for(let k=0;k<4;k++)cyl(fixed,x-.39+k*.26,1.36,z(34.22),.136,.26,.136,bright(0x60e3ff));
 halo(fixed,x,1.44,z(34),0x47cdfa,2.5);add('Take four stun charges',34)
 }
}
function roomZone(x,z,p){
 let t=abs(z);if(t<26.9-p)return true;
 return rooms.some(a=>a.s*z>0&&t<36-p&&abs(x-a.x)<(t<27.48+p?1.68:5)-p)
}
function roomFrame(){
 const room=rooms.find(a=>a.s*hero.z>27.42&&abs(hero.x-a.x)<5.1),name=room?.name||'';
 if(name!==roomNow){roomNow=name;if(name)info(name,1.8)}
}

function warehouse(){
 fixed=group(scene);
 box(fixed,0,-.12,0,46,.24,54,0x69665e);box(fixed,0,10,0,46,.35,54,iron);
 for(let s of [-1,1]){
 doorWall(s);
 box(fixed,23.2*s,4.95,0,.4,10,54,0x8a7263);
 for(let x of [-14,0,14]){if(rooms.some(q=>q.x===x&&q.s===s))continue;
 box(fixed,x,3,s*26.91,6.5,6,.18,iron);
 for(let j=0;j<20;j++)box(fixed,x,j*.3,s*26.78,6.45,.046,.1,steel);
 sign(fixed,x,4.2,s*26.7,'BAY 0'+(2+x/14),3.8,1.2,s<0?0:pi)}
 for(let z=-24;z<=24;z+=8){
 halo(fixed,s*22,6,z,0x88eaff,10,.26);
 for(let x of [7,16]){box(fixed,s*x,4.5,z,.43,9,.5,iron);box(fixed,s*x,.56,z,.72,1.12,.8,steel);solid(s*x,z,.74,.8);
 box(fixed,s*x,1,z,.75,.16,.81,0xce7d27);
 for(let k of [-1,1])box(fixed,s*x+k*1.37,7.12,z,.22,4,.3,iron,-k*.78)}
 }
 for(let i=0;i<4;i++)cyl(fixed,s*(18+i*.46),7.6,0,.31,54,.31,i%2?iron:0x8b4126,0,pi/2)}
 for(let z=-24;z<=24;z+=8){
 for(let y of [8.5,9.6])box(fixed,0,y,z,46,.22,.4,iron);
 for(let j=-22;j<=22;j++)box(fixed,j,9.05,z,.13,1.48,.12,steel,j%2?.76:-.76)}
 for(let z=-24;z<=24;z+=12)for(let x=-20;x<=20;x+=10){
 if(x===0){
 cyl(fixed,x,7.6,z,.046,4,.046,dark);cyl(fixed,x,5.65,z,.85,.18,.85,steel);cyl(fixed,x,5.52,z,.68,.1,.68,bright(0xffdd9e));halo(fixed,x,5.38,z,0xffb85f,4.6,.67)
 }else{
 let warning=abs(x)===20&&z===0;
 box(fixed,x,5.65,z,2.8,.16,.52,iron);
 for(let k of [-1,1]){
 cyl(fixed,x+k,7.6,z,.032,4,.032,steel);
 cyl(fixed,x,5.51,z+k*.128,.084,2.67,.084,bright(warning?0xff3a22:0xc1fafa),pi/2);
 halo(fixed,x+k*.59,5.45,z,warning?0xff1f0d:0x7adfef,3.9,.41)}
 }}
 for(let x of [-12,0,12]){
 for(let i=-26;i<=26;i++)box(fixed,x,.045,i,3,.08,.25,0x493321);
 for(let k of [-1,1]){box(fixed,x+k,.11,0,.115,.13,54,steel);box(fixed,x+k,.18,0,.15,.04,54,0xbab1a6)}}
 train(0,-5);train(-12,9);train(12,3);train(-12,-16);
 for(let [x,z] of [[-4,18],[5,14],[11,17],[17,21],[-9,21],[-18,17],[-19,6],[-5,7],[4,5],[19,9],[16,-4],[5,-6],[-5,-3],[-18,-7],[-8,-12],[2,-15],[10,-14],[18,-18],[-5,-22],[7,-21],[-18,-22]])crate(x,z);
 [[3,20],[-14,19],[20,14],[-20,0],[6,2],[19,-11],[-6,-8],[-20,-17],[0,-24],[14,-22]].forEach(([x,z],i)=>generator(x,z,i));
 item(-.85,22.4,'Pick up Flashlight');item(2.4,11,'Take stun device');item(-17,-2,'Take stun device');item(15,-15,'Take stun device');
 rooms.forEach(annex);for(let o of units)machine(o);decor();merge(fixed);batchDepot();
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:3600},(_,i)=>i%3===1?r()*8:(r()-.5)*44),3));dust=new T.Points(g,new T.PointsMaterial({size:.019,color:0xd7f4ff,opacity:.36,transparent:true}));scene.add(dust)
}
let spine,lowerJaw,visor=[],eyes=[],stride=0,pace=0,rush=0,slump=0,heading=0,lean=0,swivel=0;
const ease=(v,target,k,dt)=>target+(v-target)*Math.exp(-dt*k),clamp=(x,a=0,b=1)=>min(b,max(a,x)),smooth=(x,a,b)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)},angle=x=>Math.atan2(sin(x),cos(x));
function pipe(p,points,thick,c,n=12){let geo=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(x=>new V(...x))),n,thick,7);return shape(p,geo,0,0,0,1,1,1,c)}
// Materials for the moving parts use local UV coordinates, so the surface follows every joint.
function material(url,kind){
 let tex=url?new T.TextureLoader().load(url):grain;
 tex.anisotropy=4;
 return new T.ShaderMaterial({side:T.DoubleSide,uniforms:{albedo:{value:tex},kind:{value:kind},lamp:uniforms.lamp,shock:uniforms.shock,time:uniforms.time,power:uniforms.power},
 vertexShader:`varying vec2 st;varying vec3 pos,norm;
 void main(){st=uv;pos=(modelMatrix*vec4(position,1.)).xyz;norm=normalize(vec3(vec4(normalMatrix*normal,0.)*viewMatrix));gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
 fragmentShader:`uniform float kind,lamp,shock,time,power;uniform sampler2D albedo;
 varying vec2 st;varying vec3 pos,norm;
 void main(){
 vec3 n=normalize(norm),v=normalize(cameraPosition-pos);float d=distance(cameraPosition,pos);
 vec3 c=texture2D(albedo,st).rgb;
 float diff=max(0.,dot(v,n));
 vec2 dv=mod(pos.xz+vec2(5.,6.),vec2(10.,12.))-vec2(5.,6.);
 vec3 toLight=normalize(vec3(-dv.x,5.6-pos.y,-dv.y));
 float spot=pow(max(0.,toLight.y),7.);
 float beam=smoothstep(.836,.987,(mat3(viewMatrix)*v).z)*lamp/(1.+.051*d*d);
 vec3 light=vec3(.23,.4,.48)*(.82+.37*n.y+.43*power)+vec3(1.,.64,.33)*spot*(.35+.69*max(0.,dot(toLight,n)))+vec3(1.,.98,.9)*beam*(.32+.78*diff)+vec3(.19,.33,.58)*shock;
 float indoor=smoothstep(26.,28.,abs(pos.z));
 light+=indoor*(pos.z>0.?vec3(.69,.408,.17):vec3(.24,.53,.57))*(.63+.29*cos(pos.z*1.48));
 float rim=pow(1.-diff,3.);
 vec3 edge=vec3(.12,.39,.49)*rim*(.36+.41*max(n.y,0.));
 if(kind==1.){
 // Soft shadow below the fringe, a pinpoint red iris and scattered light on the eyelids.
 float fade=smoothstep(.23,.65,st.x)*smoothstep(.0,.16,st.y)*(1.-smoothstep(.6,.94,st.y));
 float glow=length((st-vec2(.706,.565))*vec2(.96,1.));
 c=mix(c,vec3(dot(c,vec3(.25,.6,.15))),.38);
 c*=vec3(.78,.81,.82)*(.51+.49*fade);
 light*=.78;
 c=c*light+edge*.47;
 c+=vec3(1.,.027,.004)*((.36+.48*smoothstep(1.,6.,d))*exp(-glow*15.)+1.23*(1.-smoothstep(.016,.035,glow)));
 c+=vec3(1.,.67,.4)*(1.-smoothstep(.001,.009,glow));
 if(!gl_FrontFacing)c=vec3(.06,.083,.094);
 }else if(kind==2.){
 c=c*light*vec3(.72,.79,.87)+edge*.39;
 }else if(kind==3.){
 c=vec3(.46,.32,.236)*(.91+.17*c.r)*light+edge*.45;
 }else if(kind==4.){
 c=c*light*(.55+.45*smoothstep(.02,.78,pos.y))+.08*edge;
 }else{
 c=vec3(.093,.114,.136)*light*(.75+c.r*.39)+edge*.42;
 }
 gl_FragColor=vec4(mix(c,vec3(.019,.106,.128)+.05*power,1.-exp(-.00119*d*d)),1.);
 }`})
}
const mechanism=material("mechanism.webp",4),skinMat=material('carl.webp',1),pullover=material('knit.webp',2),hands=material(null,3),cargo=material('crate.webp',4),denim=material(null,5),machineFront=material('panel.webp',4);
const reducedMeshes=[];
let farCarl=false;
function carlDetail(far){
 if(farCarl===far)return;
 farCarl=far;
 for(const {obj,full,low} of reducedMeshes)obj.geometry=far?low:full;
 for(const {a} of plates)a.children[0].geometry.setDrawRange(0,far?19*16*6:Infinity)
}
function surface(p,material,U,V,fn){
 const geom=new T.PlaneGeometry(1,1,U,V),pos=geom.attributes.position,uv=geom.attributes.uv;
 for(let j=0;j<=V;j++)for(let i=0;i<=U;i++){
 let k=j*(U+1)+i,u=i/U,v=1-j/V,[x,y,z,s=u,t=v]=fn(u,v);
 pos.setXYZ(k,x,y,z);uv.setXY(k,s,t)}
 geom.computeVertexNormals();let obj=new T.Mesh(geom,material);p.add(obj);
 // Reuse the same vertices and textures with a coarser grid beyond arm's reach.
 const low=new T.BufferGeometry(),indices=[];
 for(const k of ['position','normal','uv'])low.setAttribute(k,geom.attributes[k]);
 for(let y=0;y<V;y+=3)for(let x=0;x<U;x+=3){
  const a=y*(U+1)+x,b=min(y+3,V)*(U+1)+x,w=min(3,U-x);
  indices.push(a,b,a+w,b,b+w,a+w)
 }
 low.setIndex(indices);reducedMeshes.push({obj,full:geom,low});return obj
}
function facePanel(p,s){
 surface(p,skinMat,52,66,(u,v)=>{
 let h=v*2-1,y=h*.202,ang=(s<0?u-1:u)*1.57;
 let x=.158*Math.sqrt(max(.0001,1-h*h))*(1-.17*max(0,-h))*sin(ang);
 let z=.166*Math.sqrt(max(.0001,1-h*h))*Math.pow(max(0,cos(ang)),.73);
 let mound=(a,b,w,h)=>Math.exp(-(((abs(x)-a)/w)**2+((y-b)/h)**2));
 z+=.029*mound(0,-.056,.023,.029)+.016*mound(0,-.018,.021,.06)-.013*mound(.066,.012,.043,.028)+.009*mound(.06,.05,.052,.021)+.012*mound(.084,-.046,.048,.04)+.024*mound(0,-.106,.079,.04)+.027*mound(0,-.156,.069,.036);
 return [x,y,z,.50+x*3.115,clamp(.53+y*3.46,.006,.995)]
 })
}
function cloth(parent,profile,m,folds,repeat=1){
 let line=new T.CatmullRomCurve3(profile.map(a=>new V(...a)));
 return surface(parent,m,48,40,(u,v)=>{
 let a=(u-.5)*pi*2,b=line.getPoint(v),w=1+folds*(.034*sin(8*a+v*4)+.025*sin(17*a-3*v)+.041*sin(39*v+sin(a*5)*1.42));
 return [sin(a)*b.x*w,b.y,cos(a)*b.z*w,1-Math.abs(2*u-1),v]
 })
}
const hairMaterial=new T.ShaderMaterial({side:T.DoubleSide,vertexColors:true,uniforms:{lamp:uniforms.lamp},vertexShader:`
 varying vec3 col;varying vec2 st;
 uniform float lamp;
 void main(){
 vec3 n=normalize(normalMatrix*normal);st=uv;
 float sheen=.5+.5*sin(uv.y*9.+uv.x*.4);
 col=color*(.45+.42*lamp+.42*sheen)+vec3(.11,.19,.21)*pow(1.-abs(n.z),3.)*(.3+.7*sheen);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 col;varying vec2 st;
 void main(){
 float f=fract(sin(floor(st.x*21.)*39.73)*829.12);
 if(st.y>.79+.21*f)discard;
 gl_FragColor=vec4(col*(.61+.63*f),1.);}`});
function hair(){
 let seed=128;
 function sample(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 // Overlapping, tapered locks with individual flyaways.
 for(let s of [-1,1])for(let j=0;j<9;j++){
 let obj=group(head,.016,.175,.034),positions=[],colors=[],uv=[],indices=[];
 for(let i=0;i<45;i++){
 let t=(j+sample())/9,fine=i>18,f=(sample()-.5)*(fine?.05:.022),fluff=sample()*.034;
 let h=s<0?.303+.058*sin(t*3)+f:.103+.251*t+f;
 let a=s<0?-.025-.148*t:.086+.11*t;
 let curve=new T.CatmullRomCurve3([
 new V(0,.055,-.068),new V(s*(.009+t*.115+f),.043+fluff,.084-.108*t),
 new V(s*(.020+t*.150+f),-.046+fluff,.151-.155*t*t),
 new V(s*((s<0?.008:.071)+t*(s<0?.176:.112))+f,-h*.63,.168-.143*t*t+fluff),
 new V(a+f-(s<0?.004:.025),-h,.146-.156*t*t+fluff)])
 let width=fine?.00028+sample()*.00083:.004+sample()*.01, shade=.32+.82*sample();
 for(let k=0;k<=16;k++){
 let u=k/16,pt=curve.getPoint(u),w=width*(1-u**2.3),start=positions.length/3;
 for(let b of [-1,1]){
 positions.push(pt.x+b*w+.005*sin(8*u+i)*u,pt.y,pt.z-b*s*t*w+.003*sin(12*u+i));
 colors.push(.105*shade,.081*shade,.067*shade);uv.push((b+1)/2,u)}
 if(k)indices.push(start-2,start-1,start,start,start-1,start+1)
 }}
 let g=new T.BufferGeometry();for(let [key,vals,n] of [['position',positions,3],['color',colors,3],['uv',uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(vals,n));g.setIndex(indices);g.computeVertexNormals();obj.add(new T.Mesh(g,hairMaterial));plates.push({s,a:obj,j})}
}
function buildBot(){
 monster=group(scene);spine=group(monster,0,.68,0);head=group(spine,0,.792,0);mask=group(head);metal=group(head);
 head.scale.setScalar(.694);head.position.y=.744;
 let body=group(spine);
 cyl(spine,0,.635,0,.122,.18,.122,hands);
 cloth(body,[[.16,-.038,.103],[.178,.018,.114],[.186,.049,.121],[.198,.071,.128],[.167,.196,.112],[.18,.347,.125],[.194,.456,.126],[.174,.51,.113],[.119,.535,.087],[.084,.579,.07]],pullover,1);
 cloth(body,[[.107,.503,.1],[.116,.543,.104],[.102,.586,.098],[.109,.61,.098],[.069,.618,.064]],pullover,.47);
 for(let s of [-1,1]){
 let arm=group(spine,.177*s,.46),elbow=group(arm,0,-.298),hand=group(elbow,0,-.283),leg=group(monster,s*.082,.68),knee=group(leg,0,-.32),boot=group(knee,0,-.32),fingers=[];
 limbs.push({arm,leg,elbow,hand,knee,boot,s,fingers});
 let sleeve=group(arm),cuff=group(elbow),palm=group(hand),jeans=group(leg),calf=group(knee);
 cloth(sleeve,[[.059,-.331,.061],[.071,-.279,.074],[.068,-.207,.07],[.076,-.106,.078],[.081,-.017,.083],[.064,.038,.066],[.014,.059,.012]],pullover,.83);
 cloth(cuff,[[.036,-.295,.042],[.046,-.258,.052],[.048,-.238,.053],[.071,-.214,.069],[.071,-.187,.073],[.068,-.156,.068],[.072,-.097,.076],[.069,-.01,.07],[.042,.035,.051]],pullover,1.12);
 ball(palm,0,-.031,0,.098,.128,.055,hands);
 for(let j=-2;j<3;j++){
 let thumb=j===-2,bone=group(hand,s*j*.021,thumb?-.014:-.072,0);fingers.push(bone);
 let len=thumb?.043:.051-.005*abs(j-1);
 ball(bone,0,-len*.38,0,.024,len*1.46,.024,hands);ball(bone,0,-len-.012,-.006,.02,.041,.021,hands,0,.45)}
 cloth(jeans,[[.071,-.347,.072],[.077,-.29,.081],[.075,-.22,.083],[.086,-.071,.096],[.089,.037,.095]],denim,.95);
 cloth(calf,[[.069,-.285,.068],[.077,-.234,.074],[.062,-.206,.061],[.071,-.135,.074],[.077,-.081,.078],[.069,.027,.075]],denim,1.3);
 ball(boot,0,.007,.044,.156,.151,.288,0x29201b);ball(boot,0,-.043,.038,.16,.055,.308,0x171514);
 for(let j=0;j<4;j++)box(boot,0,.08-j*.009,.04+j*.025,.108,.012,.014,0xa08d72);
 merge(boot);
 }
 ball(metal,0,.012,-.038,.351,.399,.29,0x171919);
 surface(metal,mechanism,40,40,(u,v)=>{
 let a=(u-.5)*2,h=(v-.5)*2;
 return [.169*a*Math.sqrt(1-.33*h*h),h*.16-.021,.142-.078*a*a-.059*h*h,u,v]});
 for(let s of [-1,1])for(let j=0;j<3;j++){
 let x=s*(.115+.009*j);
 pipe(metal,[[x,.011,.09],[x*1.05,-.062,.123],[x*.86,-.132,.109],[x*.63,-.153,.112]],.004,j%2?steel:iron);
 }
 box(metal,0,-.059,.125,.218,.08,.065,0x161719);
 lowerJaw=group(head,0,-.12,.127);box(lowerJaw,0,0,0,.212,.044,.08,0x463f39);
 for(let j=-5;j<=5;j++){cyl(lowerJaw,j*.018,-.007,.043,.01,.007,.01,iron,0,pi/2);
 box(lowerJaw,j*.018,-.026,.036,.009,.025,.012,0x27221b)}
 box(lowerJaw,0,-.028,0,.172,.03,.072,iron);
 for(let j=-4;j<=4;j++){cyl(metal,j*.022,-.084,.156,.016,.03,.016,0x5d584f);cyl(lowerJaw,j*.022,.03,.036,.016,.027,.016,0x71604a)}
 merge(lowerJaw);
 for(let s of [-1,1]){
 let half=group(mask);visor.push({s,half});
 facePanel(half,s);
 let lens=group(head,s*.076,.01,.192);eyes.push({s,lens,light:halo(lens,0,0,.01,0xff1802,.156,.9)});
 ball(lens,0,0,0,.032,.032,.012,bright(0xef1000));ball(lens,0,.003,.008,.009,.009,.005,bright(0xffcd8a));
 for(let [z,size,c] of [[.145,.138,0x463e31],[.16,.122,0x242524],[.17,.099,0x644936],[.18,.079,0x181311]])cyl(metal,s*.076,.01,z,size,.018,size,c,0,pi/2);
 for(let j=0;j<3;j++)shape(metal,new T.TorusGeometry(.036+j*.009,.0022,7,34),s*.076,.01,.188,1,1,1,0x80705d);
 for(let j=0;j<12;j++)ball(metal,s*.076+.062*sin(j*pi/6),.01+.062*cos(j*pi/6),.157,.008,.008,.008,iron);
 for(let j=0;j<4;j++)pipe(metal,[[s*.153,.05-j*.02,.068],[s*.143,-.014-j*.019,.099],[s*.105,-.103-j*.013,.129]],.006,[0xa68442,0x841909,0x1a1919,0x927860][j]);
 
 }
 merge(metal);
 ball(head,0,.035,-.066,.366,.421,.282,0x181312);
 ball(head,0,.135,-.026,.321,.155,.241,0x100f0d);
 hair();
 held=group(cam,.265,-.21,-.46);cyl(held,0,0,.12,.122,.38,.122,iron,0,pi/2);cyl(held,0,0,-.057,.163,.12,.163,steel,0,pi/2);
 for(let j=0;j<9;j++)cyl(held,0,0,.03+j*.017,.128,.01,.128,dark,0,pi/2);
 for(let j of [-1,1])cyl(held,0,0,-.06+.047*j,.17,.014,.17,0xde8b20,0,pi/2);
 box(held,0,.065,.039,.038,.014,.062,0x181d20);box(held,0,.074,.031,.025,.007,.026,bright(0x97d6ae));
 merge(held);
 for(let i=0;i<4;i++)ball(held,.043,.01,.103+.038*i,.061,.137,.042,denim,-.39);
 ball(held,.059,-.061,.189,.145,.145,.245,denim);
 
}
function reveal(open,wobble,t){
 for(let {s,half} of visor){half.position.set(s*open*.155,open*.032,-open*.155);half.rotation.y=s*open*.24;half.rotation.z=-s*open*.25}
 for(let {a,s,j} of plates){a.rotation.z=s*open*(.47-j*.024)+wobble*(.48+.11*cos(j))+.021*sin(4*t+j*.6);a.rotation.x=-open*.31+.024*sin(t*5+j)}
 for(let {s,lens,light} of eyes){lens.visible=open>.29;lens.position.z=.182+.012*open;light.material.opacity=.79+.2*sin(4*t)+open*.3;light.scale.setScalar(.23+.13*open)}
 metal.scale.setScalar(.61+.39*open);lowerJaw.visible=open>.12;lowerJaw.position.y=-.12-open*(.036+.014*sin(t*34));lowerJaw.rotation.x=open*.31
}
function animateCarl(dt,speed,visible){
 const distance=dist(hero,bot);
 monster.visible=distance<34;
 carlDetail(!high&&distance>(farCarl?4:5));
 let yawDelta=angle(heading-monster.rotation.y);
 monster.rotation.y+=yawDelta*(1-Math.exp(-dt*11));
 pace=ease(pace,min(1,speed/1.7),11,dt);rush=ease(rush,chasing?1:0,6,dt);slump=ease(slump,stun?1:0,stun?12:4,dt);
 stride+=speed*dt*pi/(.56+.23*rush);
 let sway=cos(stride)*pace,bounce=sin(stride)**2*pace,jerk=slump*(.05*sin(now*51)+.16*Math.exp(-5*(6-stun)));
 set(monster,bot.x,-.04+bounce*(.025+.046*rush)-.165*slump,bot.z);
 spine.rotation.set(.085+.24*rush+slump*.46+.023*sin(now*3),-.155*sway,.052*sway+.065*clamp(yawDelta,-1,1)+jerk);
 let gaze=visible?angle(Math.atan2(hero.x-bot.x,hero.z-bot.z)-monster.rotation.y):.43*sin(now*1.6);
 swivel=ease(swivel,clamp(gaze,-.83,.83),15,dt);
 head.rotation.set(-spine.rotation.x-.04+slump*.76+.025*sin(2*stride),swivel+.125*sway,.16*(1-rush)+jerk+.046*sin(now*3));
 reveal(0,.11*sway+.12*swivel+jerk,now);
 for(let {arm,elbow,hand,fingers,leg,knee,boot,s} of limbs){
 let phase=stride+(s<0?pi:0),swing=cos(phase)*pace,lift=max(0,sin(phase))*pace;
 let bend=.11+.28*abs(swing)+lift*(.63+.58*rush)+slump*1.26;
 leg.rotation.x=swing*(.49+.22*rush)-bend*.5;knee.rotation.x=bend;boot.rotation.x=-leg.rotation.x-bend+.31*lift;
 arm.rotation.set(-swing*(.38+.49*rush)+.14+.27*rush-.5*slump,0,s*(.13+.16*rush+.05*sin(now*4+s)+jerk));
 elbow.rotation.x=-.22-rush*.87+slump*.18-.1*swing;hand.rotation.set(.16+.16*swing,0,0);
 fingers.forEach((finger,j)=>finger.rotation.set(.3+.3*rush+.15*sin(now*3+j),0,s*(j===0?-.72:(j-2)*.09)))
 }
 head.getWorldPosition(uniforms.eye.value);uniforms.eye.value.z+=cos(monster.rotation.y)*.19;uniforms.eye.value.x+=sin(monster.rotation.y)*.19
}
let high=false,maxScale=1,minScale=.6;
function size(){
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();
 const pixels=innerWidth*innerHeight;
 maxScale=min(devicePixelRatio,1.5,Math.sqrt((high?1500000:820000)/pixels));
 minScale=min(maxScale,max(.5*maxScale,Math.sqrt((high?660000:340000)/pixels)));
 renderer.setPixelRatio(maxScale);renderer.setSize(innerWidth,innerHeight);
 slow=stable=0;frameTime=16;mirrorTime=-1;uniforms.reflectFloor.value=false
}
$('quality').onclick=()=>{
 high=!high;$('qualityName').textContent=high?'High':'Smooth';
 if(renderer)size()
};
function init(){
 renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});renderer.domElement.className='scene';$('stage').append(renderer.domElement);scene=new T.Scene();scene.background=new T.Color(0x101f28);scene.fog=new T.FogExp2(0x0c1c24,.042);cam=new T.PerspectiveCamera(73,1,.035,90);scene.add(cam);cam.rotation.order='YXZ';size();window.addEventListener('resize',size);warehouse();buildNavigation();
 worlds[1]=collectWorld(scene.children.filter(o=>o!==cam));buildBot();
}
function free(x,z,p=.33){return abs(x)<22.5&&roomZone(x,z,p)&&!blocks.some(o=>abs(x-o.x)<o.w+p&&abs(z-o.z)<o.d+p)}
function clear(a,b,p=.03){let n=Math.ceil(dist(a,b)*4);for(let i=1;i<n;i++)if(!free(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,p))return false;return true}
// Static collision map with a blocked border. No obstacle scans or garbage during a search.
const width=47,cells=width*73,openCells=new Uint8Array(cells),visitedCells=new Uint8Array(cells),
 parentCell=new Int16Array(cells),pending=new Int16Array(cells),steps=[1,width,-1,-width];
function cell(x,z){return (z+36)*width+x+23}
function buildNavigation(){
 for(let z=-35;z<=35;z++)for(let x=-22;x<=22;x++)openCells[cell(x,z)]=free(x,z,.36)?1:0
}
function findPath(goal){
 const start=cell(Math.round(bot.x),Math.round(bot.z));
 let best=start,score=Infinity,end=1;
 route.length=0;visitedCells.fill(0);pending[0]=start;visitedCells[start]=1;
 for(let i=0;i<end;i++){
  const a=pending[i],dx=a%width-23-goal.x,dz=Math.floor(a/width)-36-goal.z,d=dx*dx+dz*dz;
  if(d<score){best=a;score=d;if(d<.64)break}
  for(let j=0;j<4;j++){
   const b=a+steps[j];
   if(openCells[b]&&!visitedCells[b]){visitedCells[b]=1;parentCell[b]=a;pending[end++]=b}
  }
 }
 for(let n=best;n!==start;n=parentCell[n])route.push({x:n%width-23,z:Math.floor(n/width)-36});
 route.reverse()
}
function label(id,value){const el=$(id);if(el.textContent!==value)el.textContent=value}
let target=null,repath=0,patrol=0,chasing=false;
function hunt(dt,running){
 let prior={...bot},d=dist(bot,hero),visible=!hidden&&d<(light?17:12)+power*.42+(chapter===2?2:0)&&clear(bot,hero),heard=running&&!hidden&&d<(chapter===2?17:13);
 stun=max(0,stun-dt);alert=max(0,alert-dt);repath-=dt;beat-=dt;
 if(visible||heard){target={...hero};alert=chapter===2?5.7:4.3}
 chasing=alert>0&&!stun&&!hidden;dialogue(d,visible,heard);
 label('danger',hidden?'Hidden':stun?'Robot stunned':visible?'He sees you':chasing?'Searching':d<8?'Footsteps nearby':'');
 if(!stun){
 if(beat<=0&&d<16){tone(89,26,.14,.15*(1-d/16));tone(560,155,.06,.023*(1-d/16),'triangle');beat=chasing?.31:.54}
 if(radioUntil>now&&!visible&&!heard){target={x:-14,z:-33};alert=radioUntil-now}
 if(chapter===2&&now<4&&!alert){animateCarl(dt,0,false);return}
 if(!target||(!alert&&(dist(bot,target)<1.4||patrol<now))){
 do target={x:r()*42-21,z:r()*48-24};while(!free(target.x,target.z,.8)||dist(target,bot)<8);patrol=now+19;repath=0}
 const direct=clear(bot,target,.32);
 if(direct)repath=0;
 else if(repath<=0){findPath(target);repath=chapter===2?.28:.45}
 let next=direct?target:route[0];
 if(next){
 let dx=next.x-bot.x,dz=next.z-bot.z,l=hypot(dx,dz),v=min(l,dt*(chapter===2?(chasing?3.67+power*.139:2.27):(chasing?3.06+power*.145:1.83)));
 if(l>.01){heading=Math.atan2(dx,dz);bot.x+=dx*v/l;bot.z+=dz*v/l}
 if(l<.15&&next===route[0])route.shift()}
 if(!hidden&&d<1.03&&clear(bot,hero)){caught();return}
 }
 animateCarl(dt,dist(bot,prior)/max(dt,.0001),visible)
}
const phrases=['I can hear you.','I see you.',"You can’t hide from me.",'Where did you go?','Are you still there?','Come back.','I know that sound.'];
const samples={},spoken=new Set();
let saying,voiceWait=0,subtitleUntil=0,roomNow='',radioUntil=0,secret=false,lastPhrase=-1;
function loadVoices(){
 for(let key of ['knocks','hinge','helpme','screech','air','night','see','shut','rail','ink','out',...phrases.map((_,i)=>'line'+i)]){
  fetch('audio/'+key+'.wav').then(r=>r.arrayBuffer()).then(a=>ac.decodeAudioData(a)).then(buffer=>{
   samples[key]=buffer;
   if(key==='air')sample(key,.038,0,true);
  }).catch(()=>{})
 }
}
function sample(id,volume,pan=0,repeat=false){
 if(!ac||!samples[id])return;
 let src=ac.createBufferSource(),gain=ac.createGain();src.buffer=samples[id];src.loop=repeat;gain.gain.value=volume;
 src.connect(gain);
 if(ac.createStereoPanner){let p=ac.createStereoPanner();p.pan.value=pan;gain.connect(p).connect(master)}else gain.connect(master);
 src.start();return src
}
function silence(){
 if(saying){saying.stop();saying=null}
 $('voice').textContent=''
}
function dialogue(d,visible,heard){
 if(now>subtitleUntil)label('voice','');
 if(stun||now<voiceWait||d>13||d<1.3)return;
 let allowed=hidden?[2,3,4]:heard?[0,6]:visible?[1,0,2,5]:alert?[0,2,3,6]:[4,0,2];
 let index=allowed.find(i=>!spoken.has(i));
 if(index==null){let options=allowed.filter(i=>i!==lastPhrase);index=options[Math.floor(r()*options.length)]}
 lastPhrase=index;spoken.add(index);
 let pan=((bot.x-hero.x)*cos(yaw)-(bot.z-hero.z)*sin(yaw))/d;
 saying=sample('line'+index,.52-.016*d,.78*pan);
 $('voice').textContent='“'+phrases[index]+'”';subtitleUntil=now+2.4;
 voiceWait=now+6+r()*3
}
function specialUse(o){
 if(o.special==='radio'){
 if(radioUntil>now)return info('The radio is playing');
 radioUntil=now+9;target={x:o.x,z:o.z+1.6};alert=9;patrol=now+13;repath=0;info('The radio is drawing Carl here. Run!');
 playTune(1)
 }else if(o.special==='poster'){
 secret=true;info('Secret found! Five Nights at Freddy’s',3.4);playTune(1.33);
 }else if(o.special==='locker'){
 ammo+=4;o.on=true;hud();tone(165,630,.32);info('Four spare stun charges')
 }
}
function playTune(scale){
 if(!ac||!sound)return;
 let t=ac.currentTime;
 [262,311,392,523,466,392,311,294,262].forEach((hz,i)=>{
 let osc=ac.createOscillator(),g=ac.createGain(),at=t+i*.24;
 osc.type='triangle';osc.frequency.value=hz*scale;g.gain.setValueAtTime(.042,at);g.gain.exponentialRampToValueAtTime(.0001,at+.55);osc.connect(g).connect(master);osc.start(at);osc.stop(at+.61)
 })
}

function tone(f,end,d,v=.08,type='sine'){
 if(!sound||!ac)return;let osc=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;osc.type=type;osc.frequency.value=f;osc.frequency.exponentialRampToValueAtTime(end,t+d);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);osc.connect(g).connect(master);osc.start();osc.stop(t+d)}
function audio(){
 if(!window.AudioContext)return;
 if(!ac){ac=new AudioContext();master=ac.createGain();master.connect(ac.destination);loadVoices();
 for(let freq of [44,44.4,66.1,87.8]){let o=ac.createOscillator(),g=ac.createGain();g.gain.value=.019;o.frequency.value=freq;o.connect(g).connect(master);o.start()}}
 ac.resume();master.gain.value=sound?1:0}
function soundIcon(){$('sound').innerHTML='<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z M16 8'+(sound?'q4 4 0 8 M19 5q7 7 0 14':'l6 8m0-8-6 8')+'"/></svg>'}
soundIcon();$('sound').onclick=()=>{sound=!sound;soundIcon();if(master)master.gain.value=sound?1:0};
$('scare').onclick=()=>{$('setting').textContent=(scares=!scares)?'On':'Off'};
$('help').onclick=()=>{$('intro').hidden=true;$('instructions').hidden=false};
$('back').onclick=()=>{$('intro').hidden=false;$('instructions').hidden=true};
function info(msg,t=2.2){$('msg').textContent=msg;wait=t}
function hud(){
 $('count').textContent=power+' / 10';$('ticks').innerHTML=units.map(u=>'<i class="'+(u.on?'on':'')+'"></i>').join('');
 $('items').textContent=(got?'Flashlight '+(light?'ON':'OFF')+'  [F]\n':'')+(ammo?'Stun × '+ammo+'  [SPACE]\n':'')+'Map  [M]';$('slats').hidden=!hidden;held.visible=got&&light&&!hidden}
function updateGen(u,on){u.started=now;u.exhaust.visible=false;u.motor.position.y=0;u.on=on;u.lamp.material.color.set(on?0x60ffc1:0xffae22);u.glow.material.color.set(on?0x21ffaf:0xff9800)}
function reset(){silence();resetInk();roomNow='';secret=false;radioUntil=0;voiceWait=1.2;spoken.clear();lastPhrase=-1;$('stage').style.filter='';
 Object.assign(hero,{x:0,z:24});Object.assign(bot,{x:0,z:-18});target=null;route.length=0;patrol=0;
 power=alert=stun=ammo=now=walk=beat=flash=yaw=repath=step=shake=0;pitch=-.14;got=light=hidden=false;nearest=null;
 stride=pace=rush=slump=heading=lean=swivel=bob=duck=zoom=lagX=lagY=lastYaw=liftTorch=0;lastPitch=pitch;monster.rotation.y=0;reveal(0,0,0);
 for(let o of things){if(o.special)o.on=false;if(o.g)o.g.visible=true;if(o.lamp)updateGen(o,false)}
 info(chapter===2?'Find the flashlight. Stay off the ink.':'Find the flashlight by the entrance',4);hud()}
function stop(m){wantsMouse=false;lockAttempt++;mouseStatus('');clearMouse();silence();
 mode=m;releaseMouse();keys={};moveX=moveY=0;drag=null;$('slats').hidden=$('mapBox').hidden=$('hud').hidden=true;$('menu').hidden=false;
 $('title').textContent=m==='pause'?'PAUSED':m==='win'?'POWER ON':'CAUGHT';
 $('caption').textContent=m==='pause'?'helping carl (beta)':m==='win'?'Depot restored':'Signal lost';
 $('playText').textContent=m==='pause'?'Resume':'Play again';
 $('blurb').textContent=m==='win'?'All 10 generators are running. You made it!':power+' of 10 generators running.';
 $('blackout').style.opacity=0;
 if(chapter===2){
  $('caption').textContent='Chapter II  /  The Inkworks';
  $('playText').textContent=m==='pause'?'Resume':m==='win'?'Replay Chapter II':'Retry Chapter II';
  if(m==='win'){$('title').textContent='DAYBREAK';$('blurb').textContent='The presses stop. The lift carries you back into the sunlight. You escaped Carl!'}
 }
 chapterMenu(m);
 if(master)master.gain.value=0}
let pausedScene='';
function watching(){return mode==='home'||mode==='film'}
function pause(){
 if(mode!=='play'&&!watching())return;
 pausedScene=watching()?mode:'';
 if(pausedScene)$('film').hidden=true;
 stop('pause');
 if(pausedScene)$('blurb').textContent='Resume the scene or press E to skip it after resuming.'
}
function caught(){
 if(!scares){stop('lost');return}
 silence();sample('screech',.31);mode='grab';shake=0;$('hud').hidden=true;held.visible=false;
 tone(135,34,.7,.068,'triangle')}
let steam=[],air=[],bob=0,duck=0,zoom=0,lagX=0,lagY=0,lastYaw=0,lastPitch=0,liftTorch=0;
function decor(){
 const colors=[0x742320,0x165261,0x936423];
 for(let row=-3;row<=3;row++){
 let z=row*8;
 for(let x of [-16,-7,7,16]){
 let color=colors[(row+3+(x>0?1:0))%3];
 box(fixed,x,3.43,z,.46,4.8,.51,color);
 for(let k of [-1,1]){
 box(fixed,x+k*.212,4.5,z,.062,8.86,.604,color);
 for(let j=0;j<4;j++)box(fixed,x,1.2+j*.18,z+k*.27,.42,.085,.03,0xf5b934);
 for(let j=0;j<3;j++)box(fixed,x+.15*k,.25+j*.26,z+.409,.07,.07,.034,dark)}
 }
 for(let s of [-1,1]){
 for(let i=0;i<3;i++){
 let x=s*(6.57-i*.34);
 cyl(fixed,x,6.52+i*.25,z,.298,8,.298,colors[i],0,pi/2);
 cyl(fixed,x,6.52+i*.25,z,.356,.14,.356,steel,0,pi/2)}
 for(let j=0;j<3;j++)pipe(fixed,[[s*7,6,z+j*.13],[s*5,5.6-j*.65,z+.3],[s*2,5.45-j*.24,z+.6],[0,7,z+1]],.035+j*.015,j===1?0xaf4b1c:dark);
 for(let i=0;i<4;i++)box(fixed,s*2.04,.012,z+i*2,.115,.021,1.3,0xeaa11e);
 }
 }
 for(let [x,z] of [[0,-5],[-12,9],[12,3],[-12,-16]]){
 for(let j=0;j<6;j++)steam.push({x,z:z+4,j,s:halo(scene,x,5,z+4,0x91c6cd,1,.15)});
 for(let s of [-1,1]){
 box(fixed,x+s*1.3,1.44,z+.85,.83,.12,9.42,0xc62a13);
 box(fixed,x+s*.99,1,z+6,.57,.32,.15,dark);
 for(let j=0;j<6;j++)box(fixed,x+s*(.14+j*.214),.52,z+6,.069,.79,.11,0xb33418,s*.29);
 cyl(fixed,x+s*.95,3.3,z+5.83,.159,.1,.159,bright(0xff3820),0,pi/2);
 halo(fixed,x+s*.95,3.3,z+5.93,0xff3c19,1.9);
 }
 }
 for(let x of [-20,-10,0,10,20])for(let z of [-24,-12,0,12,24]){
 let cone=new T.Mesh(new T.CylinderGeometry(.28,2.42,5.31,22,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 st;void main(){gl_FragColor=vec4(.73,.86,.88,.042*st.y*st.y);}`}));
 scene.add(set(cone,x,2.8,z));
 }
 for(let i=0;i<37;i++)air.push({s:halo(scene,0,0,0,0x69b6cf,8,.001),x:r()*44-22,z:r()*49-24});
 // Paint a soft contact shadow beneath every fixed obstacle.
 uniforms.ao.value=paint(1024,(g,n)=>{g.fillStyle='white';g.fillRect(0,0,n,n);g.scale(n/80,n/80);g.translate(40,40);
 for(let b of blocks){for(let i=0;i<15;i++){let pad=.05+i*.07;g.fillStyle='rgba(0,0,0,.089)';g.fillRect(b.x-b.w-pad,b.z-b.d-pad,2*(b.w+pad),2*(b.d+pad))}}});
}
function machine(o){
 let g=group(scene,o.x,0,o.z);o.motor=g;o.rotors=[];
 for(let s of [-1,1]){
 let m=group(g,-.405*s,.90,s*.583);m.rotation.y=s<0?pi:0;
 cyl(m,0,0,0,.657,.052,.657,0x0c1016,0,pi/2);
 let rotor=group(m,0,0,.042);o.rotors.push(rotor);
 for(let j=0;j<6;j++){let a=j*pi/3;box(rotor,.157*sin(a),.157*cos(a),0,.089,.251,.025,0x478c98,-a,.22)}
 cyl(rotor,0,0,.023,.145,.05,.145,0xeab64c,0,pi/2);merge(rotor);
 let grille=group(m);
 for(let j=0;j<3;j++)shape(grille,new T.TorusGeometry(.13+j*.092,.009,5,32),0,0,.093,1,1,1,steel);
 for(let j=0;j<3;j++)box(grille,0,0,.084,.014,.634,.022,iron,j*pi/3);
 merge(grille);
 
 
 pipe(fixed,[[o.x-.76,.43,o.z+s*.53],[o.x-.46,.21,o.z+s*.74],[o.x+.62,.23,o.z+s*.75],[o.x+.73,.86,o.z+s*.55]],.029,s>0?0xc62716:0x202023)
 }
 o.exhaust=halo(scene,o.x-.48,1.89,o.z,0x90c3ce,.7,0);o.exhaust.visible=false;
}
function movie(dt,moving,running){
 for(let o of units)o.motor.visible=dist(o,hero)<24;
 bob=ease(bob,moving&&!hidden?1:0,11,dt);duck=ease(duck,hidden?1:0,12,dt);zoom=ease(zoom,running&&!hidden?1:0,6,dt);
 liftTorch=ease(liftTorch,got&&light&&!hidden?1:0,12,dt);
 lagX=ease(lagX,clamp((yaw-lastYaw)*2,-.45,.45),13,dt);lagY=ease(lagY,clamp((pitch-lastPitch)*2,-.35,.35),13,dt);lastYaw=yaw;lastPitch=pitch;
 let breathe=sin(now*2.3)*.009,side=sin(walk*.5)*bob,rise=cos(walk)*bob;
 set(cam,hero.x,1.6-.54*duck+breathe+rise*(.022+zoom*.012),hero.z);cam.rotation.set(pitch+.005*rise,yaw,-side*.009+.017*duck);
 cam.fov=73+zoom*5;cam.updateProjectionMatrix();
 set(held,min(.295,.26*cam.aspect)+.033*side+.043*lagX,-.238-.13*(1-liftTorch)+.012*rise+breathe-.027*zoom,-.46+.024*rise);
 held.rotation.set(.2+lagY+.088*rise-.33*(1-liftTorch),.33+lagX+.072*side,-side*.124);
 for(let o of units){
 let t=now-o.started;
 o.glow.material.opacity=o.on?.85:.52+.23*sin(now*3.2+o.x);
 if(o.on){
 o.motor.position.y=.009*sin(t*41);
 for(let a of o.rotors)a.rotation.z=t*9*smooth(t,0,1.2);
 let f=t%1;o.exhaust.visible=true;o.exhaust.position.y=1.8+f*.83;o.exhaust.scale.setScalar(.49+f);o.exhaust.material.opacity=.43*sin(f*pi)
 }}
 for(let {x,z,j,s} of steam){let f=(now*.36+j/6)%1;set(s,x+f*f*1.8,4.9+3.3*f,z+sin(f*pi)*.4);s.scale.setScalar(.57+3.6*f);s.material.opacity=.21*sin(pi*f)}
 air.forEach(({x,z,s},j)=>{set(s,x+sin(now*.22+j)*2,.44+.34*cos(now*.33+j),z);s.scale.set(11,2.4,1);s.material.opacity=.17+.09*sin(now*.5+j)});
}
function grab(dt){
 carlDetail(false);monster.visible=true;shake+=dt;let t=shake,reach=smooth(t,.03,.39),pull=smooth(t,.4,.72),open=smooth(t,.78,1.14),lunge=smooth(t,1.58,1.82);
 let jitter=smooth(t,.93,1.19)*(1-smooth(t,1.59,1.86)),jolt=Math.exp(-abs(t-.44)*20);
 let gap=1.14-.47*reach-.274*pull-.069*lunge+.079*(1-min(1,cam.aspect));
 cam.fov=69+7*jolt;cam.updateProjectionMatrix();cam.position.set(0,1.47+.04*jolt-.067*pull,24);cam.rotation.set(-.047*(1-reach),0,.031*jolt-.018*jitter*sin(34*t));
 set(monster,0,-.025,24-gap);
 for(let o of things)if(o.g)o.g.visible=false;
 $('stage').style.filter='brightness('+(.95-.19*open)+') saturate(.77)';monster.rotation.y=0;
 spine.rotation.set(.037,0,.045*(1-reach));
 head.rotation.set(.25*(1-reach)-.076*open+.087*jitter*sin(t*31),.27*jitter*sin(41*t),.34*(1-open)+.194*jitter*sin(33*t));
 reveal(open,jitter*.24*sin(36*t),t);uniforms.eye.value.set(.07,1.478,24-gap+.218);uniforms.lamp.value=.69-.41*open;uniforms.shock.value=.17*jitter;
 for(let {arm,s,elbow,hand,fingers} of limbs){
 arm.rotation.set(-.48-1.49*reach+.28*pull,0,s*(.54-.55*reach+.35*pull));elbow.rotation.x=-.61+.57*reach-.41*pull;
 hand.rotation.set(-.33+.75*pull,s*.34,-s*.45*reach);
 fingers.forEach((f,j)=>f.rotation.set(.03+.97*pull,0,s*(j===0?-.8:(j-2)*.22)))}
 for(let [cue,pitch,end] of [[.39,108,24],[.8,675,190],[1.1,212,68],[1.6,480,49]])if(t>=cue&&t-dt<cue)tone(pitch,end,.32,.088,'triangle');
 if(t>2.05)stop('lost')
}
function interact(){
 if(mode!=='play')return;
 if(hidden){hidden=false;info(chapter===2?'Back in the Inkworks':'Back in the depot');hud();return}
 let o=nearest;if(!o){info('Move closer to use something');return}
 if(o.special){specialUse(o);return}
 if(o.g){o.g.visible=false;if(o.type.includes('Flash')){got=light=true;info('Flashlight on  •  F to switch')}else{ammo+=3;info('3 stun charges  •  Space to fire')}tone(330,880,.26)}
 else if(o.lamp){if(o.on)return;updateGen(o,true);power++;tone(61,160,1,.16,'triangle');tone(238,567,.59);target={...hero};alert=6;patrol=now+16;repath=0;info('Generator running. He heard that!');
 if(power===10){if(chapter===1)beginFilm();else stop('win');return}}
 else {hidden=true;alert=0;target=null;info('Stay still until he passes');tone(100,28,.38,.18)}
 nearest=null;hud()}
function toggle(){if(mode!=='play'||hidden)return;if(!got)return info('Find the flashlight near the entrance');light=!light;tone(400,63,.09);hud()}
function zap(){if(mode!=='play'||hidden)return;if(!ammo)return info('Look for a blue stun device');if(dist(hero,bot)>9||!clear(hero,bot))return info('No robot in range');ammo--;flash=.38;stun=chapter===2?3.6:6;alert=0;target=null;tone(890,60,.56,.1,'sawtooth');hud()}
function map(){
 let g=$('plan').getContext('2d');g.fillStyle='#0f1f21';g.fillRect(0,0,480,800);g.save();g.translate(240,400);g.scale(10,10);g.lineWidth=.1;g.strokeStyle='#90a39e';g.strokeRect(-23,-27,46,54);
 for(let q of rooms){
 g.strokeStyle='#95ccd5';g.strokeRect(q.x-5,q.s*27,10,q.s*9);
 g.fillStyle='#55dede';g.fillRect(q.x-1.6,q.s*27-.16,3.2,.32);
 g.fillStyle='#c6e4df';g.font='bold 1.2px monospace';g.textAlign='center';g.fillText(q.name,q.x,q.s*38+.38)}
 if(chapter===2)for(const [x,z,w,h] of spills){g.fillStyle='#844128';g.beginPath();g.ellipse(x,z,w,h,0,0,2*pi);g.fill()}
 for(let b of blocks){g.fillStyle='#465453';g.fillRect(b.x-b.w,b.z-b.d,2*b.w,2*b.d)}
 for(let b of boxes){g.strokeStyle='#b3956a';g.strokeRect(b.x-1,b.z-1,2,2)}
 for(let o of things)if(o.special&&o.special!=='poster'&&!o.on){g.fillStyle='#59e0ff';g.fillRect(o.x-.5,o.z-.5,1,1)}else if(o.lamp||o.g?.visible){g.fillStyle=o.on?'#55c399':o.lamp||o.type.includes('Flash')?'#ffbc42':'#67dbff';g.beginPath();g.arc(o.x,o.z,o.lamp?.84:.42,0,2*pi);g.fill()}
 g.translate(hero.x,hero.z);g.rotate(-yaw);g.fillStyle='#50b7ff';g.beginPath();g.arc(0,0,.8,0,2*pi);g.fill();g.fillRect(-.15,-1.8,.3,1.8);g.restore()}
function toggleMap(){if(mode==='play')$('mapBox').hidden=!$('mapBox').hidden}
function tick(dt){
 if(!pointerOwner()&&(edgeX||edgeY))look(edgeX*dt*2.18,edgeY*dt*1.52);
 now+=dt;step-=dt;flash=max(0,flash-dt);if(wait>0&&(wait-=dt)<=0)label('msg','');
 let k=code=>+!!keys[code],x=k('KeyD')-k('KeyA')+moveX,y=k('KeyW')-k('KeyS')-moveY,n=max(1,hypot(x,y)),running=(keys.ShiftLeft||keys.ShiftRight||hypot(moveX,moveY)>.89)&&!!(x||y);
 yaw+=dt*2.3*(k('ArrowLeft')-k('ArrowRight'));pitch=max(-1.3,min(1.3,pitch+dt*1.65*(k('ArrowUp')-k('ArrowDown'))));
 if(!hidden&&(x||y)){
 let a=dt*(running?5.35:3.02)*(inInk?.64:1)/n,dx=a*(x*cos(yaw)-y*sin(yaw)),dz=a*(-x*sin(yaw)-y*cos(yaw));
 if(free(hero.x+dx,hero.z))hero.x+=dx;if(free(hero.x,hero.z+dz))hero.z+=dz;
 walk+=dt*(running?15:10);if(step<0){tone(122,39,.12,.05,'triangle');step=running?.29:.46}}
 movie(dt,x||y,running);roomFrame();if(chapter===2)inkTick(dt);
 nearest=null;let best=99;
 for(let o of things){
 if(o.g){if(!o.g.visible)continue;o.g.rotation.y=now;o.g.position.y=.917+.031*sin(now*3)}
 if(o.on)continue;
 let d=dist(hero,o),cost=d+.36*((o.x-hero.x)*sin(yaw)+(o.z-hero.z)*cos(yaw))/max(1,d);
 if(d<o.range&&cost<best&&(!(o.special||abs(o.z)>27)||abs(hero.z)>27)){nearest=o;best=cost}}
 label('action',hidden?'[E]  Leave crate':nearest?'[E]  '+nearest.type:'');
 if(!$('mapBox').hidden)map();
 uniforms.time.value=now;uniforms.power.value=power/10;uniforms.lamp.value=light&&!hidden?1:0;uniforms.shock.value=flash*4;dust.position.y=sin(now*.3)*.4;
 hunt(dt,running)}
const waterCam=new T.PerspectiveCamera();
let pool,mirrorTime=-1,frameTime=16,slow=0,stable=0;
function renderGame(dt){
 const u=uniforms;
 if(mode==='play'||watching()){
  frameTime=ease(frameTime,dt*1000,3,dt);
  const scale=renderer.getPixelRatio();
  slow=frameTime>(high?34:24)?slow+dt:0;
  stable=frameTime<18?stable+dt:0;
  if(slow>.6&&scale>minScale+.001){
   renderer.setPixelRatio(max(minScale,scale*(frameTime>40?.73:.86)));slow=stable=0
  }else if(stable>6&&scale<maxScale-.001){
   renderer.setPixelRatio(min(maxScale,scale*1.08));stable=slow=0
  }
 }
 if(high&&mode==='play'&&(now-mirrorTime>(frameTime>28?.16:.066)||now<mirrorTime)){
 pool??=new T.WebGLRenderTarget(480,300);
 mirrorTime=now;
 waterCam.copy(cam,false);waterCam.position.y*=-1;waterCam.rotation.set(-cam.rotation.x,cam.rotation.y,-cam.rotation.z,'YXZ');
 waterCam.updateMatrixWorld(true);
 u.waterMatrix.value.multiplyMatrices(waterCam.projectionMatrix,waterCam.matrixWorldInverse);
 u.bounce.value=grain;u.reflectFloor.value=true;
 renderer.setRenderTarget(pool);renderer.render(scene,waterCam);renderer.setRenderTarget(null);
 u.bounce.value=pool.texture;u.reflectFloor.value=true;
 }
 renderer.render(scene,cam)
}

let last=0,frameId=0;
function loop(t){
 let dt=clamp((t-last)/1000,.0001,watching()?.65:.1);last=t;
 if(mode==='play')tick(dt);else if(mode==='grab')grab(dt);else if(mode==='home')homeTick(dt);else if(mode==='film')filmTick(dt);else return;
 if(mode==='play'||mode==='grab'||mode==='film'||mode==='home'){renderGame(dt);frameId=requestAnimationFrame(loop)}}
let edgeX=0,edgeY=0,mousePos=null,locked=false;
function clearMouse(){edgeX=edgeY=0;mousePos=null}
let wantsMouse=false,lockAttempt=0,lockPending=false;
function mouseStatus(state){
 const hint=$('mouseStatus');
 hint.hidden=!state;hint.textContent=state
}
function canLock(){
 const stage=$('stage');
 return !!(stage.requestPointerLock||stage.webkitRequestPointerLock||stage.mozRequestPointerLock)
}
function pointerOwner(){
 return document.pointerLockElement||document.webkitPointerLockElement||document.mozPointerLockElement
}
function showRetry(){
 if(!wantsMouse||mode!=='play'||pointerOwner())return;
 mouseStatus(canLock()?'Lock Mouse  [L]':'Use mouse edges or arrow keys to turn')
}
function lock(){
 if(pointerOwner()||lockPending)return;
 const stage=$('stage'),request=stage.requestPointerLock||stage.webkitRequestPointerLock||stage.mozRequestPointerLock;
 wantsMouse=true;clearMouse();
 if(!request){showRetry();return}
 const attempt=++lockAttempt;
 lockPending=true;
 function failed(){
  if(attempt!==lockAttempt||pointerOwner())return;
  lockPending=false;showRetry()
 }
 try{
  // Request synchronously on the gesture, before any rendering or audio work.
  stage.focus?.({preventScroll:true});
  const result=request.call(stage);
  result?.then?.(()=>{if(pointerOwner())onCapture()},failed);
 }catch{failed()}
 setTimeout(failed,1400)
}
function onFailure(){
 if(!pointerOwner()){lockPending=false;showRetry()}
}
function onCapture(){
 const had=locked;
 locked=!!pointerOwner();lockPending=false;clearMouse();
 if(locked){
  mouseStatus('');
  if(!had&&mode==='play')info('Mouse locked   •   Esc to pause',1.6);
  if(mode!=='play'&&mode!=='grab'&&!watching())releaseMouse()
 }else if(had)pause()
}
function releaseMouse(){
 lockPending=false;
 const exit=document.exitPointerLock||document.webkitExitPointerLock||document.mozExitPointerLock;
 if(pointerOwner())exit?.call(document)
}
document.onpointerlockerror=onFailure;
document.onpointerlockchange=onCapture;
for(const prefix of ['webkit','moz']){
 window.addEventListener(prefix+'pointerlockchange',onCapture,true);
 window.addEventListener(prefix+'pointerlockerror',onFailure,true)
}
$('mouseStatus').onclick=()=>{if(mode==='play')lock()};
// A real click anywhere on the game, even during either cinematic, can capture.
window.addEventListener('mousedown',e=>{
 if((mode==='play'||watching())&&e.button===0&&!e.sourceCapabilities?.firesTouchEvents&&!e.target?.closest?.('button'))lock()
},true);
$('start').onclick=e=>{
 clearMouse();mouseStatus('');wantsMouse=false;
 if(e.pointerType!=='touch'&&(e.pointerType==='mouse'||matchMedia('(any-pointer:fine)').matches)){
  if(e.detail)mousePos={x:e.clientX,y:e.clientY};
  lock()
 }
 try{if(!renderer)init()}catch(err){console.error(err);releaseMouse();$('blurb').textContent='3D graphics need WebGL. Try Chrome with hardware acceleration enabled.';renderer=null;return}
 const opening=nextChapter===1&&(mode==='menu'||chapter!==1);
 audio();
 const resumeScene=mode==='pause'&&pausedScene;
 if(mode!=='pause'){selectWorld(nextChapter);reset()}else if(!resumeScene)hud();
 mode=resumeScene||'play';pausedScene='';$('menu').hidden=true;$('hud').hidden=!!resumeScene;
 if(resumeScene)$('film').hidden=false;
 else if(opening)startHome();
 if(!lockPending)showRetry();
 last=performance.now();if(frameId)cancelAnimationFrame(frameId);frameId=requestAnimationFrame(loop)};
$('use').onclick=interact;$('torch').onclick=toggle;$('pulse').onclick=zap;$('pause').onclick=pause;$('mapBtn').onclick=toggleMap;
document.onkeydown=e=>{
 if(!watching()&&mode!=='play')return;
 if(e.code==='KeyL'&&!e.repeat&&!e.metaKey&&!e.ctrlKey){e.preventDefault?.();lock();return}
 if(watching()){
  if(e.repeat)return;
  if(e.code==='KeyE'||e.code==='Space'){e.preventDefault?.();if(wantsMouse)lock();skipStory()}
  else if(e.code==='Escape'||e.code==='KeyP')pause();
  return
 }
 keys[e.code]=true;if(e.repeat)return;
 ({KeyE:interact,KeyF:toggle,Space:zap,KeyM:toggleMap,Escape:pause,KeyP:pause})[e.code]?.()
};
document.onkeyup=e=>keys[e.code]=false;
window.onblur=pause;
window.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function look(x,y){yaw-=x;pitch=max(-1.3,min(1.3,pitch-y))}
document.onmousemove=e=>{
 if(mode!=='play'||e.sourceCapabilities?.firesTouchEvents)return;
 if(pointerOwner()){
  look(clamp(e.movementX,-400,400)*.0024,clamp(e.movementY,-400,400)*.0024);
  return
 }
 // In embedded browsers pointer lock may be blocked. Follow the mouse anyway.
 if(e.target?.closest?.('button')){clearMouse();return}
 const x=e.clientX,y=e.clientY;
 if(mousePos)look((x-mousePos.x)*.0036,(y-mousePos.y)*.0036);
 else if(hypot(e.movementX,e.movementY)<180)look(e.movementX*.0036,e.movementY*.0036);
 mousePos={x,y};
 const edge=(v,max)=>clamp((v-max+24)/22)-clamp((22-v)/22);
 edgeX=edge(x,innerWidth);edgeY=edge(y,innerHeight)
};
document.onmouseleave=clearMouse;
$('stage').onpointerdown=e=>{
 if(mode!=='play')return;
 if(e.pointerType==='mouse')return;
 clearMouse();drag=e
};
window.addEventListener('pointermove',e=>{if(mode==='play'&&!pointerOwner()&&drag&&e.pointerId===drag.pointerId){look((e.clientX-drag.clientX)*.005,(e.clientY-drag.clientY)*.005);drag=e}});
window.onpointerup=window.onpointercancel=e=>{if(e.pointerId===drag?.pointerId)drag=null};
let stick=$('stick');stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);stick.onpointermove(e)};
stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId)){let b=stick.getBoundingClientRect();moveX=(e.clientX-b.left-50)/46;moveY=(e.clientY-b.top-50)/46}};
stick.onlostpointercapture=()=>moveX=moveY=0;


// Chapter II. Keep only the active level in the render tree.
let chapter=1,nextChapter=1,unlocked=false,inInk=false,inkWarning=0,darkAt=0;
const worlds={},lists=[blocks,units,things,boxes,steam,air,rooms],drums=[],lamps=[];
const spills=[[-4,16,2.3,1.55],[13,17,2.7,2],[-14,8,2.4,2],[4,4,2,2.7],[-4,-7,2.9,2],[-17,-16,2.7,1.65],[14,-4,3,1.4],[8,-10,2,1.7],[1,-20,3,1.6]];
try{unlocked=localStorage.getItem('hc.inkworks')==='open'}catch{}
function chapterMenu(state){
 nextChapter=chapter;
 $('chapterPick').hidden=!unlocked||state==='pause';
 $('chapterPick').textContent=chapter===2?'Play Chapter I':'Play Chapter II';
 $('inkTip').hidden=!unlocked
}
chapterMenu('menu');
$('chapterPick').onclick=e=>{nextChapter=chapter===1?2:1;$('start').onclick(e)};
function collectWorld(nodes){
 const layer=group(scene);
 for(const node of nodes)layer.add(node);
 return {layer,fixed,dust,ao:uniforms.ao.value,lists:lists.map(a=>a.slice())}
}
function selectWorld(n){
 if(n!==chapter){
  scene.remove(worlds[chapter].layer);
  if(!worlds[n]){
   const before=new Set(scene.children);
   lists.forEach(a=>a.length=0);
   buildPressHall();
   worlds[n]=collectWorld(scene.children.filter(o=>!before.has(o)))
  }else{
   const w=worlds[n];scene.add(w.layer);fixed=w.fixed;dust=w.dust;uniforms.ao.value=w.ao;
   lists.forEach((a,i)=>{a.length=0;a.push(...w.lists[i])})
  }
  chapter=n;buildNavigation()
 }
 uniforms.inkLevel.value=chapter===2?1:0;
 uniforms.reflectFloor.value=false;mirrorTime=-1;
 scene.background.set(chapter===2?0x1c1006:0x101f28);
 $('chapterMark').hidden=chapter===1;
 $('inkTip').hidden=!unlocked;
 nextChapter=n
}
function resetInk(){
 inInk=false;inkWarning=0;darkAt=16;$('blackout').style.opacity=0;
 if(chapter===2){for(const lamp of lamps)lamp.visible=true;for(const {roll} of drums)roll.rotation.x=0}
}
// Original Night Owl Press woodcut, printed onto the walls and paper feeds.
function woodcut(){
 return paint(512,(g,n)=>{
  const black='#20170e',paper='#d9ae68';
  const oval=(x,y,w,h,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,2*pi);g.fill()};
  g.fillStyle=paper;g.fillRect(0,0,n,n);g.strokeStyle=black;g.lineWidth=9;g.strokeRect(13,13,486,486);
  g.lineWidth=2;g.strokeRect(22,22,468,468);
  for(let i=0;i<48;i++){
   g.save();g.translate(256,244);g.rotate(i*pi/24);g.fillStyle='#a86b30';g.fillRect(-3,91,6,91);g.restore()
  }
  oval(256,279,139,135,black);
  for(const s of [-1,1]){
   g.fillStyle=black;g.beginPath();g.moveTo(256,174);g.lineTo(256+164*s,112);g.lineTo(256+131*s,265);g.fill();
   oval(256+63*s,232,63,64,paper);oval(256+63*s,232,48,48,black);oval(256+63*s,228,11,19,'#db5623');
   for(let i=0;i<6;i++)oval(256+s*(24+i*16),339+20*cos(i*.72),5,14,paper)
  }
  g.fillStyle=paper;g.beginPath();g.moveTo(234,285);g.lineTo(278,285);g.lineTo(256,321);g.fill();
  g.fillStyle=black;g.font='900 56px Georgia';g.textAlign='center';g.fillText('NIGHT OWL',256,82,410);
  g.font='bold 39px monospace';g.fillText('PRINT WORKS',256,467,425);
  for(let i=0;i<10000;i++){g.fillStyle=i%2?'#130e0744':'#eecb8622';g.fillRect(r()*512,r()*512,1+r()*4,1+r())}
 })
}
function buildPressHall(){
 fixed=group(scene);
 rooms.push({x:-14,s:-1,name:'RADIO BOOTH',kind:'radio'},{x:14,s:1,name:'TOOL ROOM',kind:'locker'});
 const brass=0xab6526,black=0x17130f,ivory=0xcdb484;
 const logo=new T.MeshBasicMaterial({map:woodcut(),color:0xcaa574,side:T.DoubleSide});
 function print(x,y,z,size,angle=0){
  let m=new T.Mesh(new T.PlaneGeometry(size,size),logo);fixed.add(m);m.rotation.y=angle;set(m,x,y,z)
 }
 box(fixed,0,-.12,0,46,.24,54,0x775435);box(fixed,0,6.55,0,46,.32,54,dark);
 for(const side of [-1,1]){
  doorWall(side);box(fixed,23.2*side,3.2,0,.4,6.4,54,0x854721);
  for(let z=-24;z<=24;z+=8){
   box(fixed,22.81*side,3.1,z,.44,6.2,.46,black);
   for(let j=0;j<3;j++)cyl(fixed,side*(22.4-j*.42),4.81+j*.43,z,.3,8,.3,j===1?brass:dark,0,pi/2);
   if(z<24)print(side*22.92,2.5,z+4,3.4,-side*pi/2)
  }
  for(let z of [-18,0,18]){
   const x=side*8,h=z===0?12:10;
   solid(x,z,.8,h);box(fixed,x,1.98,z,.64,3.96,h,0x49301d);
   for(let j=0;j<=h;j++)box(fixed,x,2,z-h/2+j,.78,4.05,.075,black);
   for(let y of [.28,2.96,3.86])box(fixed,x,y,z,.81,.09,h,brass);
   for(let k of [-1,1])print(x+.42*k,1.73,z,2.19,k*pi/2);
   for(let k of [-1,1])cyl(fixed,x,4.46,z+k*h*.25,.42,h/2,.42,brass,0,pi/2)
  }
  for(const z of [-20,-2,18]){
   let x=side*19;
   solid(x,z,3.6,3.6);cyl(fixed,x,2.45,z,3.58,4.9,3.58,black);
   for(const y of [.25,1.1,3.7,4.75])cyl(fixed,x,y,z,3.7,.14,3.7,brass);
   for(let k=0;k<10;k++)box(fixed,x+1.8*sin(k*.628),2.55,z+1.8*cos(k*.628),.071,2.87,.071,steel);
   sign(fixed,x,2.44,z+1.86,'INK',1.49,.76);
   pipe(fixed,[[x,4.92,z],[x,5.65,z],[x-side*2,5.88,z],[x-side*5,5.87,z]],.21,brass)
  }
 }
 function press(x,z,id){
  solid(x,z,5.2,4.4);box(fixed,x,.42,z,5.2,.84,4.4,black);
  for(let side of [-1,1]){
   box(fixed,x+side*2.25,1.76,z,.66,3.51,4.31,0x624322);
   for(let j of [-1,1]){
    box(fixed,x+side*2.25,1.66,z+j*2.18,.49,3.31,.09,brass);
    for(let k=0;k<7;k++)cyl(fixed,x+side*2.25,.27+k*.45,z+j*2.25,.09,.11,.09,steel,0,pi/2);
   }
   let roll=group(scene,x,2.25,z+side*1.25);drums.push({roll,side});
   cyl(roll,0,0,0,1.4,3.87,1.4,ivory,pi/2);
   for(let j=0;j<8;j++)box(roll,0,.703*cos(j*pi/4),.703*sin(j*pi/4),3.85,.04,.04,black);
   merge(roll);
   cyl(fixed,x,1.12,z+side*1.48,.63,3.84,.63,dark,pi/2);
   sign(fixed,x,.5,z+side*2.23,'PRESS 0'+id,2.45,.51,side===1?0:pi);
   for(let i=0;i<8;i++)box(fixed,x+side*2.61,1.8,z-1.49+i*.413,.15,1.33,.18,black);
  }
  box(fixed,x,3.41,z,5.2,.34,4.45,black);
  box(fixed,x,4.93,z,1.71,2.94,.05,ivory);
  print(x,4.85,z+.036,1.64);print(x,4.85,z-.036,1.64,pi)
 }
 [[0,13],[0,-11],[-14,-7],[14,9],[14,-16],[-14,19]].forEach(([x,z],i)=>press(x,z,i+1));
 for(let z=-24;z<=24;z+=6){
  box(fixed,0,5.92,z,46,.4,.39,iron);
  for(const x of [-14,0,14]){
   cyl(fixed,x,5.61,z,.11,.81,.11,black);cyl(fixed,x,5.16,z,1.16,.2,1.16,brass);
   cyl(fixed,x,5.02,z,.85,.11,.85,bright(0xffbb53));
   lamps.push(halo(fixed,x,4.99,z,0xff9024,5,.62));
   for(let side of [-1,1])box(fixed,x+side*3,.015,z,.09,.02,4.81,brass)
  }
 }
 for(let k of [-1,1]){
  for(let j=0;j<3;j++)cyl(fixed,k*5+j*.26,5.1+j*.17,0,.2,54,.2,j===2?brass:iron,0,pi/2);
  for(let x of [-18,-6,6,18])if(!rooms.some(q=>q.s===k&&abs(q.x-x)<5))print(x,2.9,k*26.94,4.3,k>0?pi:0)
  box(fixed,0,2.6,k*26.88,6.4,5.2,.12,black);
  for(let j=-9;j<=9;j++)box(fixed,j*.34,2.56,k*26.71,.069,5.12,.09,brass);
  sign(fixed,0,3.08,k*26.61,k<0?'LIFT':'LEVEL II',4.15,1.06,k>0?pi:0)
 }
 for(const [x,z] of [[-5,21],[5,16],[-19,13],[11,19],[19,7],[-12,3],[0,2],[-5,-3],[5,-14],[12,-9],[-11,-18],[-5,-23],[19,-11],[17,-24]])crate(x,z);
 [[5,21],[-20,23],[-13,12],[19,13],[12,0],[-20,-10],[3,-4],[-13,-23],[1,-24],[20,-15]].forEach(([x,z],i)=>generator(x,z,i));
 item(-.85,22.4,'Pick up Flashlight');item(-4,9,'Take stun device');item(5,-19,'Take stun device');
 rooms.forEach(annex);units.forEach(machine);
 const ink=new T.ShaderMaterial({uniforms:{time:uniforms.time},vertexShader:`
 varying vec2 st;void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 st;uniform float time;void main(){
 float d=length(st);float a=atan(st.y,st.x);
 float edge=d+.045*sin(a*8.)+.033*cos(a*17.);
 if(edge>.96)discard;
 float ring=pow(.5+.5*sin(19.*d-time*2.+sin(st.y*8.)),12.);
 float beam=pow(max(0.,1.-abs(st.x+.048*sin(28.*st.y+time))),13.);
 vec3 col=vec3(.014,.008,.018)+vec3(.62,.29,.072)*(beam*(.42+.39*ring)+.14*ring+.52*smoothstep(.906,.97,edge));
 gl_FragColor=vec4(col,1.);}`});
 for(const [x,z,w,h] of spills){
  let m=new T.Mesh(new T.PlaneGeometry(w*2,h*2),ink);scene.add(m);m.rotation.x=-pi/2;set(m,x,.039,z);
  pipe(fixed,[[x,6.4,z],[x,5.15,z],[x+.18,4.81,z],[x+.18,4.31,z]],.125,brass);
  cyl(fixed,x+.18,2.21,z,.046,4.2,.046,black)
 }
 for(let j=0;j<22;j++)air.push({s:halo(scene,0,0,0,0xf38933,7,.11),x:r()*43-21.5,z:r()*49-24});
 uniforms.ao.value=paint(1024,(g,n)=>{
  g.fillStyle='white';g.fillRect(0,0,n,n);g.translate(n/2,n/2);g.scale(n/80,-n/80);
  for(const b of blocks)for(let j=0;j<12;j++){let k=j*.105;g.fillStyle='#00000018';g.fillRect(b.x-b.w-k,b.z-b.d-k,2*(b.w+k),2*(b.d+k))}
 });
 merge(fixed);batchDepot();
 dust=worlds[1].dust.clone();dust.material=dust.material.clone();dust.material.color.set(0xffb149);scene.add(dust)
}
function inkTick(dt){
 const wet=!hidden&&spills.some(([x,z,w,h])=>((hero.x-x)/w)**2+((hero.z-z)/h)**2<.91);
 if(wet&&!inInk){
  target={...hero};repath=0;alert=6;patrol=now+9;
  tone(192,37,.49,.11,'triangle');info('The ink slowed you down. Carl heard it!');
  if(now>inkWarning){silence();saying=sample('ink',.46);label('voice','“The ink is listening.”');subtitleUntil=voiceWait=now+2.7;inkWarning=now+18}
 }
 inInk=wet;
 for(const {roll,side} of drums)roll.rotation.x+=side*dt*(.34+.13*power);
 const t=now-darkAt;
 if(t>=0&&t<dt+.001){silence();saying=sample('out',.45);label('voice','“Lights out.”');voiceWait=subtitleUntil=now+2.5;tone(200,40,.69)}
 if(t>=0&&t<4){
  $('blackout').style.opacity=String(smooth(t,.8,1.35)*(1-smooth(t,3.25,4)));
  for(const l of lamps)l.visible=t<1.2||t>3.5
 }else if(t>=4){darkAt=now+19-power*.8;$('blackout').style.opacity=0;for(const l of lamps)l.visible=true}
}

// First-person interlude. The two steel leaves slide over a real opening in the floor.
let booth,filmTime=0,filmAudio=[],leaves=[];
function buildHatch(){
 booth=group(scene);
 const setWalls=group(booth),gold=0xbe761d,rust=0x683317;
 box(setWalls,0,-.13,.96,6,.26,7.92,iron);
 box(setWalls,0,-.13,-6.9,6,.26,1.8,iron);
 box(setWalls,0,4.39,-1.45,6,.26,12.7,iron);
 box(setWalls,0,2.19,-7.8,6,4.4,.29,rust);
 box(setWalls,0,2.19,4.92,6,4.4,.26,rust);
 sign(setWalls,0,2.92,-7.61,'INKWORKS',3.88,.83);
 sign(setWalls,0,1.74,-7.61,'LEVEL II',2.33,.57);
 for(const s of [-1,1]){
  // The player hits the recessed steel bulkhead between two warning lights.
  box(setWalls,s*1.21,1.85,4.08,1.12,3.7,1.41,iron);
  for(let j=0;j<9;j++)box(setWalls,s*.64,.21+.39*j,4.07,.06,.145,1.38,j%2?dark:gold);
  box(setWalls,s*.59,1.56,3.66,.047,1.16,.12,bright(0xff7321));
  halo(booth,s*.56,1.58,3.63,0xff6a14,.78,.57);
  box(setWalls,2.99*s,2,-1.4,.21,4.4,12.8,0x584c45);
  box(setWalls,2.25*s,-.13,-4.5,1.5,.26,3,iron);
  box(setWalls,1.62*s,-3.7,-4.5,.24,7.1,3,iron);
  box(setWalls,0,-3.7,-4.5+s*1.62,3.3,7.1,.24,rust);
  for(let y=-.36;y>-7;y-=.67){
   box(setWalls,s*1.48,y,-4.5,.11,.09,3,steel);
   box(setWalls,0,y,-4.5+s*1.48,3,.09,.11,steel)
  }
  for(let z=-7;z<5;z+=1.5){
   box(setWalls,s*2.79,2.1,z,.17,4.24,.19,iron);
   box(setWalls,s*2.68,1.14,z,.16,.28,.24,gold);
   if(z>-3)box(setWalls,s*.85,.009,z,.075,.02,1.1,gold)
  }
  for(let j=0;j<4;j++)cyl(setWalls,s*2.44,3.6-j*.29,-1.48,.21,12.55,.21,j===1?gold:dark,0,pi/2);
  for(let j=0;j<13;j++)box(setWalls,s*1.71,.018,-5.91+j*.23,.33,.026,.117,j%2?gold:dark);
  for(const z of [-6,-2,2,4.4]){
   box(setWalls,s*2.68,2.04,z,.25,1.1,.39,dark);
   box(setWalls,s*2.51,2.04,z,.09,.76,.18,bright(z===4.4?0xffba6e:0xff3914));
   halo(booth,s*2.39,2.04,z,z===4.4?0xffae57:0xff250a,2,.74)
  }
  const lid=group(booth,s*.75,-.094,-4.5);leaves.push({lid,s});
  box(lid,0,0,0,1.504,.185,3,0x583c27);
  for(let j=0;j<9;j++)box(lid,0,-.109,-1.34+j*.335,1.48,.062,.074,steel);
  box(lid,-s*.67,-.136,0,.12,.051,2.98,gold);merge(lid)
 }
 for(let z=-6;z<5;z+=3){
  box(setWalls,0,4.05,z,5.86,.27,.29,dark);
  box(setWalls,0,3.88,z,2.18,.1,.25,bright(0xffdca2));halo(booth,0,3.73,z,0xffbf68,3.5,.68)
 }
 merge(setWalls)
}
function beginFilm(){
 silence();unlocked=true;
 try{localStorage.setItem('hc.inkworks','open')}catch{}
 mode='film';keys={};moveX=moveY=0;drag=null;clearMouse();filmTime=0;
 $('hud').hidden=$('mapBox').hidden=$('slats').hidden=true;
 $('film').hidden=false;$('dialog').textContent='';$('reel').style.opacity=0;$('fade').style.opacity=1;
 scene.remove(worlds[1].layer);if(!booth)buildHatch();else scene.add(booth);
 held.visible=false;monster.visible=true;carlDetail(false);uniforms.reflectFloor.value=false;
 uniforms.power.value=.53;uniforms.inkLevel.value=.5;monster.rotation.set(0,0,0);
 filmAudio=[];tone(65,28,1.3,.12,'triangle');filmTick(0)
}
function filmTick(dt){
 const t=filmTime+=dt;
 const fade=(a,b)=>smooth(t,a,b);
 function cue(at,id,volume){
  if(t>=at&&t-dt<at){const src=sample(id,volume);if(src)filmAudio.push(src)}
 }
 cue(1.36,'shut',.35);cue(2.06,'night',.59);
 cue(3.93,'rail',.23);cue(5.46,'rail',.25);cue(7.14,'rail',.36);
 cue(9.82,'shut',.49);cue(10.14,'see',.55);
 if(t>=8&&t-dt<8)tone(180,28,1.15,.1,'triangle');
 if(t>=11.9&&t-dt<11.9)playTune(.5);
 label('dialog',t>=2&&t<4?'“Is it night night?”':t>=10.1&&t<11.87?'“See you.”':'');
 $('reel').style.opacity=fade(11.92,12.55)*(1-fade(14.05,14.62));
 $('fade').style.opacity=max(1-fade(.05,.54),fade(9.75,9.89));
 const rush=fade(.47,1.13),pin=fade(1.02,1.4),pull=fade(3.94,7.63),stepBack=fade(6.73,7.42);
 const drop=fade(7.75,8.84),reach=fade(.66,1.25)*(1-fade(6.71,7.37)),jolt=Math.exp(-abs(t-1.38)*23);
 const walking=fade(3.93,4.42)*(1-fade(7.1,7.58)),stride=t*12.2;
 const z=1.39+3.05*pin-8.94*pull,gap=3.38-2.82*rush+.41*fade(3.94,4.58)+.81*stepBack;
 const lean=fade(7.63,8.48)*(1-fade(9.12,9.64));
 cam.position.set(.053*walking*sin(stride),1.52-.14*pin-.114*jolt-.81*fade(3.92,4.67)+.05*walking*sin(2*stride)-3.77*drop,z);
 cam.rotation.set(-.031+.09*pin+.76*fade(3.9,4.68)-.48*stepBack+.86*drop+.07*jolt,0,.084*pin+.16*jolt+.049*walking*sin(stride)-.12*drop);
 cam.fov=70+9*jolt+10*drop;cam.updateProjectionMatrix();
 set(monster,0,.038*walking*abs(sin(stride)),z-gap);
 spine.rotation.set(.046+.38*fade(3.92,4.68)*(1-stepBack)+.61*lean,0,.043*walking*sin(stride));
 head.rotation.set(.23*(1-rush)+.29*lean+.042*sin(2*t),.09*sin(t*2.22),.24*fade(1.75,2.54)*(1-fade(3.2,3.98))+.06*sin(3*t));
 for(const {s,arm,elbow,hand,leg,knee,boot,fingers} of limbs){
  const swing=s*walking*cos(stride);
  arm.rotation.set(-.33-1.46*reach+.87*walking,0,s*(.36-.24*reach));elbow.rotation.set(-.32+.19*reach,0,0);
  hand.rotation.set(-.25+.78*reach,.36*s,-s*.39);
  for(const f of fingers)f.rotation.x=.15+.8*reach;
  leg.rotation.x=.65*swing;knee.rotation.x=.39*max(0,swing);boot.rotation.x=-leg.rotation.x-knee.rotation.x
 }
 reveal(.04*fade(2.07,2.25)*(1-fade(3.2,3.48))*(1+sin(t*24)),.04*sin(3*t)+walking*.11*sin(stride),t);
 head.getWorldPosition(uniforms.eye.value);uniforms.eye.value.z+=.15;
 uniforms.time.value=now+t;uniforms.shock.value=.47*jolt;uniforms.lamp.value=.71-.47*drop;
 const open=fade(7.16,7.87)*(1-fade(9.32,9.83));
 for(const {lid,s} of leaves)lid.position.x=s*(.75+1.56*open);
 if(t>=14.66)finishFilm()
}
function finishFilm(){
 if(mode!=='film')return;
 filmAudio.forEach(src=>src.stop());filmAudio=[];
 scene.remove(booth);selectWorld(2);reset();clearMouse();
 mode='play';$('film').hidden=true;$('hud').hidden=false;showRetry();
 info('Chapter II   •   Stay off the ink. Find 10 generators.',5);
 if(document.hidden===true)pause()
}
function skipStory(){if(mode==='home')endHome();else if(mode==='film')finishFilm()}
$('skip').onclick=e=>{if(e?.pointerType!=='touch'&&wantsMouse)lock();skipStory()};

// Prologue. A moonlit bedroom and the corridor behind its hinged door.
let bedroom,homeDoor,homeLight,bulb,haloLight,redGlint,homeTime=0,homeSounds=[];
function bedroomSet(){
 bedroom=group(scene);
 const room=group(bedroom),oak=0x77452b,walnut=0x412a24,cream=0xe0cdab,blue=0x30516a,trim=0x9e9277;
 homeLight={value:1};
 const finish=new T.ShaderMaterial({vertexColors:true,uniforms:{noiseTex:uniforms.grain,on:homeLight,eye:uniforms.eye},
 vertexShader:`
 varying vec3 P,N,C;
 void main(){
  P=(modelMatrix*vec4(position,1.)).xyz; C=color;
  N=normalize(vec3(vec4(normalMatrix*normal,0.)*viewMatrix));
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`,
 fragmentShader:`
 uniform sampler2D noiseTex;
 uniform float on;
 uniform vec3 eye;
 varying vec3 P,N,C;
 void main(){
  vec3 n=normalize(N);
  vec2 uv=abs(n.y)>.66?P.xz:vec2(abs(n.x)>.66?P.z:P.x,P.y);
  float grain=texture2D(noiseTex,uv*vec2(.73,1.83)).r;
  vec3 base=C*(.77+.44*grain);
  if(C.r>C.g*1.27)base*=.96+.037*sin(uv.y*263.+6.*grain+sin(uv.x*6.7));
  if(C.g>C.r*1.15&&C.b>C.r&&P.y>.98&&abs(n.y)<.2){
   vec2 q=uv*vec2(5.,4.);
   base*=.89+.055*cos(q.x*6.28)+.07*smoothstep(.32,.48,cos(q.y*6.28)*cos(q.x*6.28));
  }
  vec3 d=vec3(-1.46,1.33,1.76)-P;
  float l2=dot(d,d);
  float cone=smoothstep(.08,.74,abs(normalize(d).y));
  vec3 light=vec3(.043,.063,.106)+vec3(1.,.52,.195)*on*(.24+.78*cone)*(.54+.46*max(dot(n,normalize(d)),0.))/(.29+.79*l2);
  vec3 w=vec3(-2.94,1.84,.08)-P;
  light+=vec3(.18,.37,.57)*(.23+.77*max(0.,dot(n,normalize(w))))/(1.+.21*dot(w,w));
  vec2 q=vec2(P.z-.32*P.x+.15,P.y+.39*P.x-.43);
  float glass=(1.-smoothstep(.79,.96,abs(q.x)))*(1.-smoothstep(.77,.94,abs(q.y)))*smoothstep(.01,.06,abs(q.x))*smoothstep(.01,.06,abs(q.y));
  light+=vec3(.153,.303,.47)*glass*max(0.,dot(n,vec3(-.72,.52,-.22)));
  float hall=1.-smoothstep(-2.1,-1.4,P.z);
  light=mix(light,vec3(.072,.109,.15)*(.49+.48*cos(P.z*3.14))+vec3(.33,.17,.055)*smoothstep(1.2,2.9,P.y),hall);
  float occlusion=.58+.42*smoothstep(0.,.15,P.y+max(0.,n.y)*.1);
  vec3 col=base*light*occlusion;
  col+=vec3(.29,.018,.002)*.033/(.068+dot(P-eye,P-eye));
  if(P.y<.05)col*=.39+.61*smoothstep(.09,.44,length((P.xz-eye.xz)*vec2(.96,.7)));
  gl_FragColor=vec4(col,1.);
 }`});
 function bake(g){merge(g);g.children.at(-1).material=finish}
 const plane=(p,x,y,z,w,h,m,angle=0)=>{
  const obj=new T.Mesh(new T.PlaneGeometry(w,h),m);p.add(obj);obj.rotation.y=angle;return set(obj,x,y,z)
 };
 // Recessed panels, chair rail and blue wallpaper.
 function wall(x,z,length,turn=0){
  let g=group(room,x,0,z);g.rotation.y=turn;
  box(g,0,1.5,0,length,3,.11,0x577884);
  box(g,0,.45,.064,length,.9,.041,walnut);
  for(let j=-length/2+.055;j<length/2;j+=.42)box(g,j,.45,.092,.042,.9,.055,oak);
  for(const [y,w] of [[.09,.15],[.84,.053],[.93,.08],[2.88,.07],[2.96,.105]])box(g,0,y,.12,length,w,.127,trim)
 }
 wall(-1.91,-1.5,2.3);wall(1.91,-1.5,2.3);wall(0,3.91,6.1,pi);
 wall(3,1.2,5.4,-pi/2);wall(-3,1.2,5.4,pi/2);
 for(let k of [-1,1])wall(k*1.19,-4.95,6.9,-k*pi/2);
 wall(0,-8.36,2.45);
 box(room,0,2.72,-1.5,1.56,.58,.11,0x577884);
 box(room,0,3.04,-2.22,6.24,.1,12.48,0x94928a);
 for(let j=0;j<32;j++)box(room,-2.945+j*.19,-.055,-2.22,.188,.107,12.47,j%3?oak:0x653824);
 for(let k of [-1,1]){
  box(room,k*.78,1.24,-1.5,.121,2.48,.29,cream);
  box(room,k*.85,1.24,-1.38,.04,2.48,.09,trim)
 }
 box(room,0,2.47,-1.5,1.8,.13,.32,cream);
 homeDoor=group(bedroom,.718,0,-1.48);
 box(homeDoor,-.715,1.2,0,1.43,2.38,.084,oak);
 for(const x of [-.36,-1.07])for(const y of [.55,1.71]){
  box(homeDoor,x,y,0,.55,.89,.115,walnut);
  box(homeDoor,x,y,0,.49,.83,.134,0x74472f)
 }
 for(let k of [-1,1]){
  cyl(homeDoor,-1.268,1.1,k*.075,.12,.08,.12,0xb99455,0,pi/2);
  ball(homeDoor,-1.268,1.1,k*.146,.117,.126,.115,0xce9d49)
 }
 bake(homeDoor);
 for(let z of [-3.2,-5.7,-7.91]){
  cyl(room,0,2.93,z,.38,.15,.38,walnut);ball(room,0,2.82,z,.26,.17,.26,bright(0xffba6d));
  halo(room,0,2.74,z,0xf79d4b,1.6,.53);
  for(const k of [-1,1]){
   box(room,k*1.065,1.57,z,.128,.88,.69,oak);
   box(room,k*.992,1.57,z,.028,.76,.58,trim);
   box(room,k*.965,1.57,z,.027,.6,.45,blue)
  }
 }
 // Carpet, bed, quilt, pillow and bedside clock.
 for(const [j,c] of [walnut,0x88432b,trim,0x46241f,0x713629].entries())box(room,0,.003+j*.001,.35,2.57-.153*j,.006,2.49-.153*j,c);
 for(let j=-8;j<=8;j++)for(let s of [-1,1])box(room,j*.128,.012,.35+s*1.28,.041,.01,.17,trim);
 for(let k of [-1,1]){
  box(room,k*.88,.31,2.82,.09,.49,2.13,walnut);
  box(room,k*.88,.68,3.78,.14,1.36,.15,oak)
 }
 box(room,0,.65,3.75,1.78,1.12,.12,oak);
 box(room,0,.55,2.79,1.77,.37,2.04,cream);
 ball(room,0,.8,3.43,1.42,.28,.62,0xdac8ad);
 box(room,0,.752,2.45,1.84,.08,1.49,blue);
 for(let j=-5;j<=5;j++)box(room,0,.794,2.46+j*.139,1.84,.011,.029,j%2?0x8ba594:0xcaab7d);
 box(room,-1.43,.395,2.02,.87,.79,.98,walnut);
 box(room,-1.43,.803,2.02,.94,.071,1.03,oak);
 for(let j=0;j<3;j++){
  box(room,-.985,.16+j*.242,2.02,.035,.209,.92,oak);
  ball(room,-.93,.16+j*.242,2.02,.088,.082,.08,0xd2ab65)
 }
 const clock=group(room,-1.25,.964,2.21);clock.rotation.y=1.21;
 box(clock,0,0,0,.526,.238,.203,0x282631);
 box(clock,0,.126,0,.23,.027,.124,0x66564b);
 const digits=paint(256,g=>{
  g.fillStyle='#090408';g.fillRect(0,0,256,256);
  g.fillStyle='#ff542b';g.shadowColor='#ed1414';g.shadowBlur=9;g.font='bold 94px monospace';
  g.save();g.scale(1,2.05);g.fillText('2:13',14,99,221);g.restore()
 });
 plane(clock,0,0,.104,.469,.181,new T.MeshBasicMaterial({map:digits}));
 halo(clock,0,0,.14,0xff310d,.6,.17);
 cyl(room,-1.46,.862,1.76,.33,.065,.33,0xa58551);
 cyl(room,-1.46,1.15,1.76,.043,.61,.043,oak);
 bulb=new T.MeshBasicMaterial({color:0xffcd86,side:T.DoubleSide});
 const shade=new T.Mesh(new T.CylinderGeometry(.147,.258,.313,28,1,true),bulb);
 room.add(shade);set(shade,-1.46,1.38,1.76);
 for(const y of [1.22,1.54])cyl(room,-1.46,y,1.76,y>1.4?.31:.53,.014,y>1.4?.31:.53,oak);
 haloLight=halo(room,-1.395,1.39,1.849,0xff9945,1.75,.66);
 // Moonlight, window muntins, curtains and the silhouette of distant pines.
 const glass=paint(512,g=>{
  let sky=g.createLinearGradient(0,0,0,512);sky.addColorStop(0,'#082137');sky.addColorStop(1,'#6999af');g.fillStyle=sky;g.fillRect(0,0,512,512);
  g.fillStyle='#d4e9e5';g.shadowBlur=36;g.shadowColor='#b2ebff';g.beginPath();g.arc(153,104,44,0,pi*2);g.fill();g.shadowBlur=0;
  for(let j=0;j<25;j++){let x=512*r(),y=128+r()*244;g.fillStyle=j<10?'#21425b':'#0a2031';
   for(let i=0;i<12;i++){let z=y+21*i,w=14+i*5;g.beginPath();g.moveTo(x,z);g.lineTo(x-w,z+67);g.lineTo(x+w,z+67);g.fill()}}
  g.fillStyle='#94c4d84a';for(let j=0;j<380;j++)g.fillRect(512*r(),512*r(),1,2+22*r())
 });
 plane(room,-2.79,1.74,.08,1.84,1.72,new T.MeshBasicMaterial({map:glass}),pi/2);
 for(let k of [-1,0,1]){
  box(room,-2.74,1.74,.08+k*.92,.1,1.79,.061,cream);
  box(room,-2.74,1.74+k*.86,.08,.1,.071,1.92,cream)
 }
 for(let k of [-1,1])for(let i=0;i<7;i++)cyl(room,-2.62+.078*cos(i*2.4),1.46,.08+k*(.82+i*.072),.16,2.62,.16,i%2?blue:0x273847);
 // Chest of drawers, books, family pictures, and a small model of the depot engine.
 box(room,2.44,.58,.25,.81,1.16,2.14,walnut);box(room,2.44,1.19,.25,.92,.091,2.19,oak);
 for(let j=0;j<4;j++){
  box(room,2.02,.185+j*.269,.25,.058,.236,2.05,oak);
  for(let k of [-1,1])ball(room,1.96,.185+j*.269,.25+k*.54,.09,.094,.094,0xcfaf6b)
 }
 for(let j=0;j<9;j++){
  const h=.278+.14*sin(3*j);box(room,2.35,1.24+h*.5,.51+j*.085,.3,h,.078,[blue,trim,0x9e4529][j%3]);
  box(room,2.196,1.24+h*.67,.51+j*.085,.024,.023,.076,cream)
 }
 for(let k of [-1,1]){
  const x=k*1.86;
  box(room,x,1.77,-1.39,.99,1.23,.11,oak);box(room,x,1.77,-1.325,.883,1.127,.03,cream);
  box(room,x,1.77,-1.3,.756,.98,.026,blue);cyl(room,x+.138,1.99,-1.277,.255,.021,.255,0xefaa59,0,pi/2);
  for(let j=0;j<5;j++)box(room,x-.274+j*.143,1.41,-1.264,.139,.226+.12*cos(j*2),.03,walnut)
 }
 box(room,-2.12,.34,-.883,1.32,.67,.73,oak);
 box(room,-2.12,.697,-.883,1.37,.067,.765,walnut);
 box(room,-2.11,.847,-.871,.963,.12,.258,0x913025);box(room,-2.44,1.007,-.878,.252,.34,.246,0xb55126);
 cyl(room,-1.977,1.01,-.885,.212,.64,.212,dark,pi/2);cyl(room,-1.79,1.17,-.885,.083,.22,.083,walnut);
 for(let j=0;j<5;j++)cyl(room,-2.469+.179*j,.812,-.727,.151,.04,.151,0x372929,0,pi/2);
 bake(room);
 redGlint=halo(bedroom,0,0,0,0xff230a,.5,.93)
}
function startHome(){
 if(!bedroom)bedroomSet();else scene.add(bedroom);
 mode='home';homeTime=0;homeSounds=[];clearMouse();keys={};moveX=moveY=0;drag=null;
 scene.remove(worlds[1].layer);held.visible=false;carlDetail(false);
 $('hud').hidden=true;$('film').hidden=false;$('reel').style.opacity=0;
 label('act','Chapter I');label('locationCard','Depot 10');
 $('homeNote').hidden=false;homeTick(0)
}
function homeTick(dt){
 const t=homeTime+=dt,progress=(a,b)=>smooth(t,a,b),hit=at=>t>=at&&t-dt<at;
 function cue(at,key,vol,pan=0){
  if(hit(at)){const source=sample(key,vol,pan);if(source)homeSounds.push(source)}
 }
 cue(1.62,'knocks',.49,.42);cue(3.58,'hinge',.28);
 cue(8.27,'helpme',.58);cue(10.56,'shut',scares?.28:.1);
 cue(12.88,'shut',.34);cue(14.14,'rail',.21);
 if(hit(3.85))tone(730,117,.077,.062,'triangle');
 for(const at of [6.25,6.73,7.22,7.7,8.18,8.64,10.12,11.39,11.84,12.29,12.74,13.19]){
  if(hit(at))tone(109,29,.226,.067,'triangle')
 }
 if(hit(14.65)){tone(127,112,1.5,.059);tone(191,167,1.46,.039)}
 const turn=progress(1.81,3.41),sit=progress(2.36,4.36),walkIn=progress(5.9,8.98);
 const grabIn=progress(scares?9.94:9.54,10.57),impact=scares?Math.exp(-abs(t-10.55)*19):0;
 const carry=progress(10.95,13.91),travel=sin(carry*pi),close=progress(12.12,12.88);
 homeLight.value=1-.94*progress(3.8,3.95);
 bulb.color.setRGB(homeLight.value,.58*homeLight.value,.24*homeLight.value);
 haloLight.material.opacity=homeLight.value*.72;
 homeDoor.rotation.y=1.46*progress(3.6,5.99)*(1-close);
 const bob=sin(13*t)*travel;
 if(t<10.99){
  cam.position.set(-.09*(1-turn),1.235+.255*sit+.014*sin(t*2.4)-.073*impact,2.65-1.17*sit+.055*impact);
  cam.rotation.set(-.158*(1-turn)-.046*turn+.039*walkIn+.078*impact,1.225*(1-turn)+.012*sin(t*2)*turn,.038*(1-sit)+.165*grabIn);
  cam.fov=55+9*turn-6*walkIn+12*grabIn
 }else{
  // A blink cuts to a sideways view back at the room as it recedes down the hall.
  cam.position.set(.1*bob,.84+.061*bob,-1.93-4.48*carry);
  cam.rotation.set(.101+.018*bob,pi+.039*travel*cos(t*6.5),-.37+.089*travel*sin(6.5*t));
  cam.fov=72
 }
 cam.updateProjectionMatrix();
 monster.visible=t>=4.8&&t<10.99;
 const walkAmount=progress(5.96,6.36)*(1-progress(8.53,8.96)),phase=(t-6.25)*6.53;
 const strideZ=4.33*walkIn,side=.036*walkAmount*sin(phase);
 set(monster,side,.025*walkAmount*abs(sin(phase)),-3.74+strideZ+.39*grabIn);
 monster.rotation.set(0,0,0);
 spine.rotation.set(.056+.089*walkAmount+.04*grabIn,.083*walkAmount*sin(phase),.022*walkAmount*cos(phase));
 head.rotation.set(-.05+.04*sin(2.25*t)-.11*walkAmount,.045*sin(t*1.83),.095+.23*progress(8.1,8.93)-.31*grabIn);
 for(const {arm,elbow,hand,fingers,leg,knee,boot,s} of limbs){
  const swing=s*cos(phase)*walkAmount,lift=max(0,s*sin(phase))*walkAmount;
  leg.rotation.x=.57*swing-.24*lift;knee.rotation.x=.54*lift;boot.rotation.x=-.43*swing-.12*lift;
  arm.rotation.set(.09-.57*swing-1.91*grabIn-.18*progress(8.49,9.7),0,s*(.13+.27*sin(grabIn*pi)));
  elbow.rotation.set(-.23-.22*walkAmount+.14*grabIn,0,0);
  hand.rotation.set(-.21+.58*grabIn,s*.26,-s*.27*grabIn);
  fingers.forEach((finger,j)=>finger.rotation.set(.19+.77*progress(10.33,10.69),0,s*(j===0?-.76:(j-2)*.16)))
 }
 reveal(0,.065*sin(phase)*walkAmount+.046*sin(t*3),t);
 head.updateWorldMatrix(true,false);
 uniforms.eye.value.set(.069,.009,.182).applyMatrix4(head.matrixWorld);
 redGlint.position.copy(uniforms.eye.value);
 redGlint.visible=monster.visible;
 redGlint.material.opacity=(.86+.12*sin(t*6))*(1-.7*walkIn);
 redGlint.scale.setScalar(.55-.38*walkIn);
 uniforms.time.value=t;uniforms.lamp.value=.055+.54*walkIn;uniforms.shock.value=0;uniforms.power.value=0;
 $('homeNote').style.opacity=progress(.35,1.15)*(1-progress(2.4,3.06));
 label('dialog',t>=8.19&&t<10.23?'“I need your help.”':'');
 $('fade').style.opacity=max(1-progress(0,.71),progress(scares?10.49:10.13,10.81)*(1-progress(11.04,11.47)),progress(13.05,13.88));
 $('reel').style.opacity=progress(14.04,14.69)*(1-progress(15.81,16.26));
 if(t>=16.32)endHome()
}
function endHome(){
 if(mode!=='home')return;
 homeSounds.forEach(src=>src.stop());homeSounds=[];
 scene.remove(bedroom);scene.add(worlds[1].layer);monster.visible=false;
 $('film').hidden=$('homeNote').hidden=true;$('hud').hidden=false;
 label('act','Chapter II');label('locationCard','The Inkworks');label('dialog','');
 $('reel').style.opacity=0;$('fade').style.opacity=0;
 clearMouse();mode='play';cam.fov=73;cam.updateProjectionMatrix();cam.position.set(0,1.6,24);cam.rotation.set(pitch,0,0);
 uniforms.eye.value.set(bot.x,1.43,bot.z);uniforms.lamp.value=uniforms.time.value=0;
 showRetry();
 info('Find the flashlight by the entrance',4);
 if(document.hidden===true)pause()
}
