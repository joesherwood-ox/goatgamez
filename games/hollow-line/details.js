// Modelling tools for rigid articulated props. Collapse each part to a single draw.
function detailing(T,scene,uniforms,texture){
 const pi=Math.PI,steel=0x797972,black=0x11161a,brass=0xb18b52,amber=0xc57929,
  cube=new T.BoxGeometry(),oval=new T.SphereGeometry(1,24,16),cylinder=new T.CylinderGeometry(1,1,1,24);
 const surface=new T.ShaderMaterial({
  uniforms:{...uniforms,patina:{value:texture}},
  vertexShader:`
  attribute vec3 color; varying vec3 n,wp,tint; varying vec2 st;
  void main(){
    wp=(modelMatrix*vec4(position,1.)).xyz;
    n=normalize(mat3(modelMatrix)*normal);
    st=uv;tint=color;
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
  }`,
  fragmentShader:`
  uniform sampler2D patina;
  uniform vec3 eye,facing;
  uniform float torch;
  uniform vec4 beacons[3];
  varying vec3 n,wp,tint; varying vec2 st;
  void main(){
   vec3 v=eye-wp;float d=length(v);v=normalize(v);
   vec3 N=normalize(n), tex=texture2D(patina,st).rgb;
   float lit=dot(N,v);
   float beam=(smoothstep(.77,.97,dot(-v,facing))+.34*smoothstep(.95,.995,dot(-v,facing)))*torch/(1.+d*d*.046);
   vec3 albedo=tint*(.42+tex*1.29);
   vec3 l=normalize(vec3(.32,.8,-.3));
   float top=max(0.,dot(N,l));
   float rim=pow(1.-clamp(lit,0.,1.),3.);
   vec3 color=albedo*(vec3(.23,.31,.34)+vec3(.46,.73,.78)*top+max(.17,lit)*beam*vec3(.92,.86,.73));
   color+=vec3(.16,.34,.38)*rim*(.23+top)+.2*pow(max(0.,lit),32.)*beam*tex;
   for(int i=0;i<3;i++){
    vec3 q=beacons[i].xyz-wp;float dist=length(q);
    vec3 rgb=mix(vec3(1.,.13,.02),vec3(.06,.97,.65),beacons[i].w);
    color+=rgb*(albedo+.035)*max(.0,dot(N,normalize(q)))*(.58/(.14+dist*dist));
   }
   gl_FragColor=vec4(mix(color,vec3(.025,.079,.092),1.-exp(-max(d-1.,0.)*.038)),1.);
  }`});
 function part(parent,x=0,y=0,z=0){
  let g=new T.Group();parent.add(g);g.position.set(x,y,z);
  g.data={position:[],normal:[],color:[],uv:[],index:[]};return g
 }
 function bake(g){
  let geo=new T.BufferGeometry();
  geo.setIndex(g.data.index);delete g.data.index;
  for(let [key,data] of Object.entries(g.data))geo.setAttribute(key,new T.Float32BufferAttribute(data,key==='uv'?2:3));
  g.add(new T.Mesh(geo,surface));delete g.data;
 }
 function add(g,shape,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  let a=shape.attributes,mat=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).scale(new T.Vector3(w,h,d)),nm=new T.Matrix3().getNormalMatrix(mat),p=new T.Vector3(),c=new T.Color(color).convertLinearToSRGB(),out=g.data;
  const offset=out.position.length/3;
  for(let k=0;k<(shape.index||a.position).count;k++)out.index.push(offset+(shape.index?shape.index.getX(k):k));
  for(let i=0;i<a.position.count;i++){
   p.fromBufferAttribute(a.position,i).applyMatrix4(mat);
   out.position.push(p.x+x,p.y+y,p.z+z);p.fromBufferAttribute(a.normal,i).applyNormalMatrix(nm);
   out.normal.push(p.x,p.y,p.z);out.uv.push(a.uv.getX(i),a.uv.getY(i));out.color.push(c.r,c.g,c.b)
  }
 }
 const box=(g,c,...a)=>add(g,cube,c,...a),ball=(g,c,...a)=>add(g,oval,c,...a),rod=(g,c,x,y,z,r,h,rx=0,rz=0)=>add(g,cylinder,c,x,y,z,r,h,r,rx,0,rz);
 function wire(g,col,r,points,steps=14){
  let path=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)));
  add(g,new T.TubeGeometry(path,steps,r,7,false),col,0,0,0,1,1,1)
 }
 function plain(g,geo,material,x,y,z,w,h,d){
  let o=new T.Mesh(geo,material);o.position.set(x,y,z);o.scale.set(w,h,d);g.add(o);return o
 }
 function decal(g,x,y,z,w,h,paint){
  let c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*h/w);
  let b=c.getContext('2d');paint(b,c.width,c.height);
  let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
  return plain(g,new T.PlaneGeometry(),new T.MeshBasicMaterial({map:t,transparent:true}),x,y,z,w,h,1)
 }
 function cabinet(f,angle,lamp){
  const g=part(scene,f.x,0,f.z);g.rotation.y=angle;
  box(g,black,0,1.1,.04,1.36,2.18,.48);
  box(g,amber,0,1.12,.105,1.29,2.07,.44);
  box(g,0x394346,0,1.12,.324,1.17,1.96,.052);
  box(g,0x151d20,0,.25,.365,1.22,.35,.064);
  for(let j=0;j<6;j++)box(g,steel,0,.117+j*.048,.41,1.15,.015,.057,.38);
  for(let a of [-1,1]){
   box(g,amber,a*.61,1.1,.37,.08,2.06,.14);
   box(g,steel,a*.46,.027,.05,.26,.054,.66);
   for(let j=0;j<7;j++){
    rod(g,steel,a*.609,.21+j*.295,.441,.017,.019,pi/2);
    box(g,black,a*.608,.21+j*.295,.452,.022,.004,.004,0,0,j)
   }
   for(let j=0;j<2;j++){
    let x=a*(.71+j*.072);
    wire(g,j?black:0x804125,.034,[[a*.57,.71+j*.25,.16],[x,.57+j*.25,.11],[x+a*.13,.74,.09],[x+a*.14,1.74+j*.41,.05],[x,2.36+j*.35,-.04],[x,3.45,-.04]]);
    rod(g,steel,x,2.92,-.04,.046,.073)
   }
  }
  for(let k=-2;k<=2;k++){
   rod(g,k%2?0x633b25:steel,k*.127,2.75,-.11,.044,1.24);
   rod(g,black,k*.127,2.27,-.11,.065,.22);
   rod(g,brass,k*.127,2.39,-.11,.057,.065)
  }
  // Slotted alternator and grille, brass face screws and two mechanical meters.
  rod(g,black,0,.716,.359,.283,.035,pi/2);
  let rotor=part(g,0,.716,.385);
  for(let j=0;j<8;j++){
   let a=pi*j/4;box(rotor,steel,.132*Math.cos(a),.132*Math.sin(a),0,.213,.094,.026,.31,0,a)
  }
  rod(rotor,brass,0,0,.01,.063,.08,pi/2);bake(rotor);
  for(let j=1;j<=5;j++)add(g,new T.TorusGeometry(.052*j,.006,6,52),steel,0,.716,.444,1,1,1);
  for(let a of [-1,1]){
   box(g,steel,0,.716,.451,.54,.016,.014,0,0,a*.8);
   for(let i=0;i<9;i++)box(g,black,.414*a,.482+i*.052,.367,.217,.027,.04,.25);
  }
  box(g,black,0,1.411,.369,1.05,.795,.05);
  box(g,steel,0,1.401,.403,.321,.715,.06);
  box(g,0x191c1c,0,1.401,.438,.243,.655,.045);
  let lever=part(g,0,1.403,.473);
  for(let a of [-1,1]){
   rod(g,brass,a*.15,1.403,.47,.07,.046,0,pi/2);
   box(lever,steel,a*.11,0,.144,.038,.053,.28)
  }
  rod(lever,0xb92e14,0,0,.302,.055,.45,0,pi/2);
  for(let a of [-1,1])rod(lever,black,a*.228,0,.302,.057,.02,0,pi/2);
  bake(lever);
  const needles=[];
  for(let s of [-1,1]){
   const x=.345*s;
   rod(g,brass,x,1.602,.406,.148,.07,pi/2);
   rod(g,black,x,1.602,.443,.136,.015,pi/2);
   decal(g,x,1.602,.452,.25,.25,(b,w,h)=>{
    b.fillStyle='#c9bea1';b.beginPath();b.arc(512,512,503,0,2*pi);b.fill();
    for(let i=0;i<=30;i++){
     b.save();b.translate(512,512);b.rotate((i-15)*.103);b.fillStyle=i>24?'#96240e':'#252724';
     b.fillRect(-8,-465,16,i%5?55:115);b.restore()
    }
    b.textAlign='center';b.font='bold 208px Arial';b.fillStyle='#222622';b.fillText(s<0?'V':'Hz',512,810)
   });
   let needle=part(g,x,1.602,.457);box(needle,0x861403,0,.046,0,.008,.105,.01);rod(needle,black,0,0,0,.016,.016,pi/2);bake(needle);needles.push(needle);
   for(let j=0;j<2;j++){
    rod(g,steel,x+(j-.5)*.135,1.33,.426,.051,.09,pi/2);
    rod(g,0x202c29,x+(j-.5)*.135,1.33,.48,.04,.036,pi/2);
   }
   rod(g,steel,x,1.164,.422,.085,.065,pi/2);
   plain(g,oval,lamp,x,1.164,.451,.067,.067,.043)
  }
  decal(g,0,1.962,.36,1.084,.242,(b,w,h)=>{
   b.fillStyle='#bb8231';b.fillRect(0,0,w,h);b.fillStyle='#171b18';
   for(let x=-140;x<w+200;x+=90){b.beginPath();b.moveTo(x,0);b.lineTo(x+45,0);b.lineTo(x-110,h);b.lineTo(x-155,h);b.fill()}
   b.fillRect(88,0,w-176,h);b.fillStyle='#f9daa0';b.textAlign='center';b.font='bold 125px Arial';b.fillText('GENERATOR  '+f.id,512,h*.69,778)
  });
  box(g,black,0,2.181,.134,1.43,.078,.688);
  for(let i of [-1,1]){
   rod(g,steel,i*.482,2.251,.214,.139,.088);
   plain(g,cylinder,lamp,i*.482,2.38,.214,.096,.2,.096);
   rod(g,black,i*.482,2.49,.214,.107,.029);
   for(let j=0;j<6;j++)rod(g,black,i*.482+.101*Math.cos(j*pi/3),2.39,.214+.101*Math.sin(j*pi/3),.008,.223)
  }
  bake(g);
  return (f,t)=>{
   let delta=f.on?t-f.switched:0;
   let a=Math.min(1,delta*3.8),rise=a*a*(3-2*a);
   lever.rotation.x=1.06-rise*2.12;
   needles.forEach((o,i)=>o.rotation.z=1.35-rise*(2.17+i*.35+.057*Math.sin(16*t+i)));
   rotor.rotation.z=-delta*9*Math.min(1,delta)
  }
 }
 // Sculpt in cross sections, then rig each section to its own pivot.
 function form(g,color,rings,pleat=0,torn=0){
  let p=[],uv=[],tri=[],N=40;
  rings.forEach(([y,rx,rz,z=0],i)=>{
   for(let j=0;j<=N;j++){
    let a=j*2*pi/N,r=1+pleat*(Math.sin(9*a+i*.36)+.46*Math.cos(16*a-i*.26));
    p.push(Math.sin(a)*rx*r,y-(i?0:torn*(.5+.5*Math.sin(311*a))),Math.cos(a)*rz*r+z);
    uv.push(j/N,i/(rings.length-1));
    if(i&&j){let k=i*(N+1)+j;tri.push(k-N-2,k-N-1,k,k,k-1,k-N-2)}
   }
  });
  const shape=new T.BufferGeometry();shape.setAttribute('position',new T.Float32BufferAttribute(p,3));shape.setAttribute('uv',new T.Float32BufferAttribute(uv,2));shape.setIndex(tri);shape.computeVertexNormals();
  add(g,shape,color,0,0,0,1,1,1)
 }
 function pursuer(){
  let root=new T.Group();scene.add(root);
  const coat=0x293433,cloth=0x202929,boot=0x161718,skin=0x817365,mask=0xdbc9a5,voidInk=0x030304;
  let body=part(root,0,1.28,0);
  form(body,coat,[[.02,.226,.17],[.15,.19,.14],[.31,.177,.138],[.52,.261,.177,.018],[.69,.34,.175,.064],[.752,.284,.16,.074],[.8,.16,.115,.083],[.805,.03,.03,.08]],.036);
  form(body,cloth,[[-.32,.307,.206,-.047],[-.27,.299,.198,-.04],[.015,.242,.181],[.17,.21,.158]],.048,.135);
  form(body,boot,[[.115,.226,.179],[.21,.207,.171]],.011);
  box(body,brass,0,.158,.18,.118,.075,.024);box(body,boot,0,.158,.194,.077,.044,.012);
  for(let j=0;j<4;j++)rod(body,brass,-.022,.275+j*.109,.14+j*.022,.018,.018,pi/2);
  for(let s of [-1,1]){
   wire(body,0x47524d,.026,[[s*.16,.738,.209],[s*.135,.636,.231],[s*.177,.575,.202],[s*.025,.327,.157]]);
   box(body,cloth,s*.169,.017,.148,.112,.146,.045,0,s*.32,0);
   box(body,0x46504a,s*.169,.069,.168,.121,.038,.027,0,s*.32,0);
   ball(body,cloth,s*.305,.667,.061,.112,.124,.13);
   ball(body,0x574833,s*.274,.766,.076,.092,.02,.12)
  }
  box(body,brass,.151,.542,.203,.112,.046,.01,0,.34,.09);
  form(body,0x111b1c,[[.725,.152,.129,.089],[.828,.173,.141,.112],[.859,.155,.128,.123]],.015);
  bake(body);
  const head=part(body,0,.765,.114);
  form(head,black,[[-.01,.069,.082],[.159,.091,.098,.057],[.256,.077,.074,.068]]);
  ball(head,boot,0,.244,.096,.177,.221,.173);
  // Chipped bone-white faceplate, recessed sockets, rivets, and a split respirator.
  form(head,mask,[[.033,.05,.065,.172],[.069,.094,.09,.183],[.143,.118,.121,.177],[.203,.15,.128,.162],[.296,.158,.137,.146],[.374,.143,.108,.141],[.427,.048,.043,.123]],.012);
  const eyeGlow=new T.MeshBasicMaterial({color:0xffefc6,fog:false});
  for(let s of [-1,1]){
   ball(head,voidInk,s*.07,.255,.279,.058,.047,.024,.06,s*.31,s*.27);
   ball(head,0x392f27,s*.07,.293,.28,.078,.013,.014,0,s*.31,s*.25);
   plain(head,oval,eyeGlow,s*.066,.254,.302,.012,.017,.009);
   wire(head,0x231e17,.005,[[s*.091,.23,.282],[s*.09,.201,.27],[s*.095,.179,.252],[s*.086,.145,.248]],7);
   for(let i=0;i<3;i++)ball(head,brass,s*(.142-i*.013),.31-i*.066,.19,.011,.011,.012);
   for(let j=0;j<7;j++){
    let x=s*(.13+.008*j),z=.119-j*.034;
    wire(head,j%2?black:0x382e29,.009,[[x,.34,z],[x+s*.016,.156,z+.045],[x+s*.018,.02,z+.022],[x+s*.052,-.128-.067*Math.sin(j*4),z+.052]],9)
   }
  }
  wire(head,0x41362b,.004,[[.005,.38,.248],[-.009,.32,.284],[.014,.289,.286],[-.007,.228,.294],[.002,.191,.295]],9);
  ball(head,0x282b29,0,.132,.283,.09,.106,.043);
  for(let j=-3;j<=3;j++){
   const h=.14-.007*j*j;
   box(head,voidInk,j*.02,.13,.325-.0014*j*j,.011,h,.012,0,j*.088,0)
  }
  // Old railway cap with brass piping and a route badge.
  form(head,cloth,[[.327,.17,.164,.113],[.361,.194,.183,.122],[.419,.221,.201,.151],[.475,.181,.174,.144],[.494,.03,.03,.14]],.014);
  rod(head,black,0,.353,.121,.184,.066);
  rod(head,brass,0,.365,.121,.186,.009);
  ball(head,black,0,.331,.273,.187,.021,.117,.144);
  rod(head,brass,0,.409,.355,.043,.016,pi/2);
  rod(head,black,0,.409,.366,.031,.01,pi/2);
  box(head,brass,0,.409,.376,.012,.052,.013);bake(head);
  let limbs=[];
  for(let s of [-1,1]){
   let thigh=part(root,s*.118,1.282,0);
   form(thigh,cloth,[[-.667,.08,.083,.013],[-.566,.094,.096,.012],[-.504,.085,.092,.017],[-.25,.111,.108],[.04,.102,.1]],.034);bake(thigh);
   let shin=part(thigh,0,-.619,0);
   form(shin,cloth,[[-.525,.075,.075],[-.36,.07,.077,-.012],[-.172,.083,.087,-.029],[.025,.077,.082]],.044);
   form(shin,boot,[[-.58,.081,.116,.027],[-.481,.061,.065],[-.344,.084,.091],[-.306,.089,.092]],.027);
   ball(shin,boot,0,-.565,.084,.087,.077,.187);
   ball(shin,black,0,-.612,.09,.091,.043,.201);
   for(let j=0;j<4;j++)box(shin,0x5b5144,0,-.484+j*.033,.068,.093,.007,.012);
   bake(shin);
   const arm=part(body,s*.33,.67,.063);
   form(arm,coat,[[-.69,.077,.082],[-.61,.088,.087],[-.476,.075,.089],[-.243,.102,.105],[0,.098,.106],[.063,.061,.07]],.038);
   for(let j=0;j<2;j++)rod(arm,brass,0,-.234+j*.048,0,.109,.019);
   bake(arm);
   let fore=part(arm,0,-.637,0);
   form(fore,cloth,[[-.416,.074,.074],[-.378,.079,.086],[-.191,.08,.082],[.015,.068,.074]],.057,.11);
   form(fore,skin,[[-.65,.041,.043],[-.535,.05,.048],[-.372,.063,.068]],.027);bake(fore);
   let hand=part(fore,0,-.622,0);
   ball(hand,skin,0,-.078,0,.067,.127,.039);
   for(let i=0;i<5;i++){
    let x=(i-2)*.027*s,len=[.141,.241,.285,.253,.205][i];
    wire(hand,skin,.0128,[[x,-.108,0],[x*1.68,-.153-len*.27,.027],[x*2,-.142-len*.68,.061],[x*2.35,-.131-len,.12]],9);
    wire(hand,black,.008,[[x*2.35,-.131-len,.12],[x*2.4,-.146-len,.157],[x*2.35,-.132-len,.2]],5)
   }
   bake(hand);limbs.push({s,thigh,shin,arm,fore,hand})
  }
  return function place(game,catching){
   let {m,p,t,distance}=game;
   root.visible=game.count>0&&distance<32;
   if(!root.visible)return;
   const phase=m.walk*3.49,reach=clamp((3.7-distance)/2.8,0,1);
   root.position.set(m.x,0,m.z);root.rotation.y=Math.atan2(p.x-m.x,p.z-m.z);
   body.position.y=1.275+.038*Math.sin(phase*2+.5)-.134*reach;
   body.rotation.set(.102+.213*reach+.027*Math.cos(phase*2),.194*Math.sin(phase),.053*Math.cos(phase));
   head.rotation.set(.145-.085*reach,-body.rotation.y,.21+.17*Math.sin(m.walk*1.4)+.08*Math.cos(phase));
   if(catching)head.rotation.z*=.32;
   for(let {s,thigh,shin,arm,fore,hand} of limbs){
    let w=phase+s*pi/2;
    thigh.rotation.x=.49*Math.sin(w)-.12;shin.rotation.x=.11+.61*Math.max(0.,Math.cos(w));
    arm.rotation.set(-.39*Math.sin(w)-reach*1.27,0,s*(.119+reach*.128));
    fore.rotation.set(-.196-.087*Math.cos(w)-reach*.21,0,-s*.037);
    hand.rotation.set(.11+.23*Math.sin(w),s*.48,s*.096)
   }
  }
 }
 return {part,bake,wire,rod,box,ball,cabinet,pursuer}
}
