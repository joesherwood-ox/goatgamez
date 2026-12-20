// Ant Warz: Dominion. Dorsal anatomy is drawn in units of one hundredth of body length.
// Small, reusable layers let each insect steer, step, hunt and carry independently.
(() => {
  'use strict';
  const pi = Math.PI, tau = 2*pi, {sin,cos,abs} = Math;
  const sides = [-1,1], sheets = new Map();
  const shell = [
    // edge, recess, shade, base, gloss, rim, joint
    ['#050812','#080f18','#142536','#225064','#4c9b99','#bffcf2','#885844'],
    ['#270909','#481009','#92200a','#cc3c12','#ff8e3b','#ffe39e','#d76024'],
    ['#241409','#51240a','#8a4308','#ce780e','#ffbd38','#fff4a6','#dc9744'],
    ['#1e120e','#34211e','#65402b','#a56b3b','#dfaa64','#ffe3a2','#bf773a'],
    ['#071014','#0a1c1d','#0b3940','#056664','#39c8a4','#e1ffe1','#c07c33']
  ];
  const anatomy = {
    worker: {g:-31, a:19, b:14.5, jaw:20, head:14.8, neck:20, core:11, n:4, span:1},
    major:  {g:-33, a:17, b:14.3, jaw:22, head:20.5, neck:14, core:12, n:4, span:1.07},
    queen:  {g:-26, a:24, b:20, jaw:17, head:12.6, neck:25, core:15, n:5, span:0.94}
  };
  let small=false;
  function stamp(c,key,x,y,w,h,res,paint) {
    let img=sheets.get(key);
    if (!img) {
      img=document.createElement('canvas');
      img.width=Math.ceil(w*res); img.height=Math.ceil(h*res);
      const s=img.getContext('2d');
      s.scale(img.width/w,img.height/h); s.translate(-x,-y);
      s.lineCap='round'; s.lineJoin='round';
      paint(s);
      sheets.set(key,img);
    }
    // Pre-filter at tactical scales. This also avoids aliasing a one-pixel
    // leg against the ground as it travels across the pixel grid.
    if(small && res>1) {
      const id='small'+key;
      let mini=sheets.get(id);
      if(!mini) {
        mini=document.createElement('canvas');
        mini.width=Math.ceil(w*.84); mini.height=Math.ceil(h*.84);
        const f=mini.getContext('2d');
        f.imageSmoothingQuality='high';
        f.drawImage(img,0,0,mini.width,mini.height);
        sheets.set(id,mini);
      }
      img=mini;
    }
    c.drawImage(img,x,y,w,h);
  }
  function gradient(g,stops) {
    for (let i=0;i<stops.length;i++) g.addColorStop(i/(stops.length-1),stops[i]);
    return g;
  }
  const grad=(c,x,y,X,Y,...stops)=>gradient(c.createLinearGradient(x,y,X,Y),stops);
  const radial=(c,x,y,r,...stops)=>gradient(c.createRadialGradient(x,y,0,x,y,r),stops);
  function oval(c,x,y,a,b,color,angle=0) {
    c.beginPath(); c.ellipse(x,y,a,b,angle,0,tau); c.fillStyle=color; c.fill();
  }
  // [x,y,...] linear or a succession of cubic Bézier segments.
  function path(c,d,color,width=0,curved=false) {
    c.beginPath(); c.moveTo(d[0],d[1]);
    if(curved) for(let k=2;k<d.length;k+=6) c.bezierCurveTo(d[k],d[k+1],d[k+2],d[k+3],d[k+4],d[k+5]);
    else for(let k=2;k<d.length;k+=2) c.lineTo(d[k],d[k+1]);
    if(width){c.lineWidth=width;c.strokeStyle=color;c.stroke();}
    else{c.fillStyle=color;c.fill();}
  }
  const curve=(c,d,color,width=0)=>path(c,d,color,width,true);
  function carapace(c,x,y,a,b,p,angle=0) {
    c.save(); c.translate(x,y); c.rotate(angle); c.scale(a,b);
    oval(c,0,0,1,1,p[0]);
    oval(c,0,-.025,.92,.935,radial(c,-.31,-.53,1.51,p[4],p[3],p[2],p[1],p[0]));
    curve(c,[-.95,-.045,-.97,-.78,-.26,-1.21,.48,-.77],p[4]+'9a',.055);
    curve(c,[-.64,.64,-.43,.91,.1,.96,.39,.8],p[3]+'b5',.06);
    curve(c,[-.75,-.28,-.6,-.75,-.12,-.85,.19,-.67],p[5]+'77',.048);
    oval(c,-.45,-.58,.17,.06,p[5]+'cf',-.56);
    oval(c,-.2,-.67,.05,.03,'#fffdd9af');
    c.restore();
  }
  function mirrored(c,paint) {
    for (const h of sides) {
      c.save(); c.scale(1,h); paint(h); c.restore();
    }
  }
  // The tarsi travel backward during stance. The opposing tripod lifts and
  // swings forward. Joints and toe position are animated at different rates.
  const antLegs=[
    [-7,5,-31,21,-41,33,-54,42],
    [1,6,-7,29,-1,43,-5,51],
    [12,5,18,24,34,28,44,37]
  ];
  const beetleLegs=[
    [-7,9,-28,32,-33,40,-45,45],
    [7,10,-1,32,8,43,2,50],
    [21,8,31,26,42,24,52,32]
  ];
  const spiderLegs=[
    [1,12,-28,43,-58,50,-81,48],
    [10,13,-2,56,-20,61,-35,72],
    [22,12,38,50,48,53,58,70],
    [30,8,59,27,74,21,92,32]
  ];
  function limb(c,pts,p,m,spider,beetle) {
    const [x,y,a,b,u,v,i,j]=pts;
    const dark=p[0];
    const legMid=beetle?'#633b1e':p[2];
    const legLight=beetle?'#e98738':spider?'#edc377':p[4];
    const joint=beetle?'#b65922':p[6];
    path(c,[x,y+2,a+2,b+3,u+2,v+2,i+1,j+1],'#1f10094d',m*1.2);
    // Femur, tibia and segmented tarsus taper toward the foot.
    for (let n=0;n<3;n++){
      const v0=pts[n*2], v1=pts[n*2+1], v2=pts[n*2+2], v3=pts[n*2+3];
      const dx=v2-v0, dy=v3-v1, w=m*[1.14,.83,.48][n];
      path(c,[v0,v1,v2,v3],dark,w);
      path(c,[v0+.08*dx,v1+.08*dy,v2-.18*dx,v3-.18*dy],legMid,w*.65);
      path(c,[v0+.16*dx,v1+.16*dy-w*.14,v2-.26*dx,v3-.26*dy-w*.14],legLight,w*.16);
      if (spider) {
        for(let k=0;k<6;k++) {
          const f=.1+.135*k;
          path(c,[v0+f*dx,v1+f*dy,v0+f*dx-dy*.085,v1+f*dy+dx*.085],dark,.6);
        }
        path(c,[v0+.64*dx,v1+.64*dy,v0+.77*dx,v1+.77*dy],p[4],w*.77);
      }
      if (n!==2) {
        oval(c,v2,v3,w*.59,w*.54,dark);
        oval(c,v2-.24,v3-w*.11,w*.32,w*.29,joint);
        oval(c,v2-.47,v3-w*.19,w*.17,w*.13,p[5]);
      } else {
        const direction=Math.atan2(dy,dx);
        for(const side of sides) path(c,[v2,v3,v2+cos(direction+side*.34)*m*.72,v3+sin(direction+side*.34)*m*.72],dark,1.04);
      }
    }
  }
  const steps=18;
  function legs(c,k,p,col,phase,walk) {
    const spider=k==='spider', beetle=k==='beetle';
    const index=walk ? ((Math.round(phase*steps/tau)%steps)+steps)%steps : -1;
    const frame=tau*index/steps, a=spider?spiderLegs:beetle?beetleLegs:antLegs;
    const span=spider?116:76, halfH=spider?82:58;
    const m=spider?8:beetle?5.1:3.85;
    c.save();
    if (anatomy[k]) { c.translate(k==='queen'?7:k==='major'?-5:0,0); c.scale(1,anatomy[k].span); }
    stamp(c,'steps'+col+'_'+index,-span,-halfH,span*2,halfH*2,spider?1.25:1.68,s=>{
      for (const side of sides) a.forEach(([x,y,h,j,u,v,t,z],n)=>{
        const dir=frame+(n%2?pi:0)+(side===1?pi:0)+(spider?n*.32:0);
        const move=walk?cos(dir)*(spider?14:10):0;
        const lift=walk?Math.max(0,-sin(dir)):0;
        limb(s,[x,y*side,h+move*.53,(j-2*lift)*side,u+move*.84,(v-4*lift)*side,t+move,(z-6*lift)*side],p,m,spider,beetle);
      });
    });
    c.restore();
  }
  function antBody(c,k,p,key) {
    const {g,a,b,neck,core,n}=anatomy[k];
    const queen=k==='queen';
    stamp(c,'body'+key,-55,-25,86,50,queen?3.5:2.7,s=>{
      // Petiole, propodeum and the thoracic plates
      const x=g+a;
      path(s,[x-3,0,neck+2,0],p[0],7);
      carapace(s,x+2,0,5.6,5.7,p);
      carapace(s,x+9,0,7,core*.75,p);
      carapace(s,x+16,0,9,core*.91,p);
      carapace(s,neck-8.6,0,queen?12.5:9.8,core,p);
      if (queen) mirrored(s,()=>{
        carapace(s,11,12,7,2.6,p,.15);
        curve(s,[6,12,7,11,12,11,15,13],p[6],.9);
      });
      // Gaster with a translucent amber rim between tergites
      carapace(s,g,0,a,b,p);
      s.save(); s.translate(g,0); s.scale(a,b);
      s.beginPath(); s.ellipse(0,0,.948,.95,0,0,tau); s.clip();
      for(let i=1;i<n;i++){
        const f=(i/n)*2-1, reach=Math.sqrt(1-f*f);
        const arc=[f+.13,-reach-.05,f-.28,-reach*.6,f-.3,reach*.6,f+.13,reach+.05];
        curve(s,arc,p[0]+'dc',queen?.105:.077);
        curve(s,arc.map((v,k)=>k%2?v:v+.038),queen?'#dea25d':'#ffbc7063',queen?.039:.026);
        curve(s,arc.map((v,k)=>k%2?v:v-.04),p[5]+'55',.025);
      }
      oval(s,.18,-.41,.48,.15,p[5]+'26',.11);
      for(let j=0;j<27;j++) {
        const u=sin(9.97*j)*.92,v=sin(4.91*j)*.94;
        oval(s,u,v,.014,.011,p[5]+'70');
      }
      s.restore();
    });
  }
  function antHead(c,k,p,key) {
    const {jaw:w,head:h}=anatomy[k];
    stamp(c,'head'+key,-6,-25,w+9,50,k==='queen'?3.6:3,s=>{
      const cx=w*.49, rx=w*.53;
      carapace(s,cx,0,rx,h,p);
      mirrored(s,()=>{
        // Rounded temples, jaw adductors, cheek, compound eye and antennal socket.
        carapace(s,cx*.89,h*.47,rx*.88,h*.56,p,-.04);
        curve(s,[w*.28,h*.1,w*.64,h*.12,w*.67,h*.23,w*.95,h*.42],p[1],1.5);
        curve(s,[w*.24,h*.06,w*.61,h*.09,w*.7,h*.23,w*.94,h*.34],p[4],.65);
        const x=w*.63,y=h*.91;
        oval(s,x,y,3.5,2.62,p[4],-.29);
        oval(s,x+.15,y,3.1,2.36,'#090808',-.29);
        oval(s,x+.75,y-.76,1,.76,'#fffcc9');
        oval(s,x-.82,y+.91,.54,.43,'#aad5df');
        oval(s,w*.9,h*.36,1.9,2,p[0]);
        oval(s,w*.9,h*.36,1.1,1.13,p[6]);
      });
      oval(s,.42*w,0,.21*w,.18*h,p[3]+'c8');
      oval(s,.37*w,-.06*h,1.5,.73,p[5]+'94');
      curve(s,[w*.85,-.25*h,w+.8,-2,w+.8,2,w*.85,.25*h],p[1],1.45);
    });
  }
  function jaw(c,k,p,key,attack) {
    const beetle=k==='beetle', major=k==='major';
    const wide=major||beetle;
    mirrored(c,()=>{
      c.translate(-2,wide?8:5.8);
      c.rotate(.52*sin(attack*pi)-.29*attack);
      c.scale(wide?1.23:.9,wide?1.21:.86);
      stamp(c,'fang'+key,-3,-10,18,15,2.4,s=>{
        const fill=grad(s,0,-5,9,2,p[0],p[2],p[6],p[1]);
        curve(s,[-2,-3,3,-6,8,-3,11,-7,10,-2,6,3,0,3],p[0]);
        curve(s,[0,-2,2,-4,7,-2,9,-5,8,-2,6,2,0,2],fill);
        path(s,[4,-3,4,-5,7,-3],p[0]);
        curve(s,[0,1,2,2,6,1,9,-4],p[5]+'99',.7);
      });
    });
  }
  function paintFeelers(c,k,p,t) {
    const ant=!!anatomy[k];
    mirrored(c,side=>{
      const scan=sin(t*2+side*1.7)*.22+.08*sin(t*3+side*1.3);
      const bend=.72+scan;
      const x=cos(bend)*(ant?15:13),y=sin(bend)*(ant?15:13);
      const theta=1.54+.35*sin(t+side*1.7)+scan;
      const u=x+cos(theta)*(ant?16:23),v=y+sin(theta)*(ant?16:23);
      c.translate(-2,ant?5:10);
      path(c,[0,0,x,y,u,v],p[0],ant?1.82:2.2);
      path(c,[x*.1,y*.1,x,y,u,v],p[4],.59);
      oval(c,x,y,1.3,1.38,p[1]);
      oval(c,u,v,3.1,1.37,p[0],theta);
      oval(c,u-.26,v-.34,2,.56,p[6],theta);
    });
  }
  function feelers(c,k,p,t,phase,col) {
    const sweep=t*2.85+.16*sin(phase);
    if(!small) return paintFeelers(c,k,p,sweep);
    const sample=Math.round(sweep*36/tau);
    const index=(sample%36+36)%36;
    stamp(c,'feel'+col+'_'+index,-8,-50,36,100,1,s=>paintFeelers(s,k,p,index*tau/36));
  }
  function spiderBody(c,p) {
    stamp(c,'spider',-58,-34,109,68,3.2,s=>{
      carapace(s,-21,0,29,24,p);
      // Broken chevrons and lateral freckling on the abdomen
      for(let i=0;i<6;i++) mirrored(s,()=>{
        const x=-42+i*7, y=18-abs(i-3)*2.1;
        curve(s,[x,1,x+.6,4,x-7,y*.66,x-6,y],p[0],3.4);
        curve(s,[x+1,2,x+2,6,x-5,y*.78,x-3,y+2],p[4],1.5);
        oval(s,x+1,y*.69,1,1.5,p[5]);
      });
      carapace(s,20,0,25,22,p);
      mirrored(s,()=>{
        curve(s,[-1,5,8,9,27,6,37,9,28,18,12,20,-1,5],p[1]);
        curve(s,[1,10,10,18,25,21,35,13],p[4],2.2);
        for (let i=0;i<4;i++) {
          const x=[19,-21,-24,15][i],r=[22,24,23,22][i];
          for(let j=0;j<27;j++){
            const theta=j/26*pi;
            const px=x+cos(theta)*r,py=sin(theta)*r;
            path(s,[px,py,px+cos(theta)*2-3,py+sin(theta)*3],j%4?p[1]+'ac':p[5]+'b9',.62);
          }
        }
        carapace(s,40,7,8,6,p,.2);
        for(const [x,y,r] of [[36,3.4,3.5],[32,10,2.3],[28,15,1.5],[38,8.4,1.22]]) {
          oval(s,x,y,r+1,r+1,p[4]);
          oval(s,x,y,r,r,'#050808');
          oval(s,x-1,y-.76,r*.36,r*.38,'#b3f4ff');
        }
      });
      curve(s,[0,0,9,-1,24,-1,27,0],'#f2bd78',4);
      curve(s,[0,0,12,2,32,1,34,0],p[5],.93);
    });
  }
  function spiderFangs(c,p,attack,t) {
    mirrored(c,sign=>{
      c.translate(33,12);
      c.rotate(.15*sin(t*6+sign*.5)-.48*attack);
      path(c,[1,0,10,6,18,1],p[0],7);
      path(c,[1,-1,9,5,17,1],p[3],3.5);
      oval(c,18,1,5,3.1,p[1],-.75);
      oval(c,18,.25,3.7,1.3,p[4],-.75);
      c.translate(10,-5+attack*2);
      curve(c,[0,4,8,3,12,-3,11,-8,9,-5,6,-3,0,-3],'#140d0e');
      curve(c,[1,1,7,0,9,-3,10,-5],'#c25e35',1.6);
    });
  }
  function beetleBody(c,p) {
    stamp(c,'beetle',-55,-31,111,62,3.2,s=>{
      carapace(s,38,0,12,13,p);
      mirrored(s,()=>{
        oval(s,40,12,4,3.2,'#11100d');
        oval(s,41,10.8,1.1,1.2,'#fbe79f');
        curve(s,[44,9,49,4,46,3,48,0],p[4],1.6);
      });
      carapace(s,18,0,16,20,p);
      curve(s,[21,-18,27,-15,34,-3,27,9],p[5]+'9d',1.1);
      carapace(s,-17,0,33,25,p);
      // Hard paired elytra with copper margins and fine longitudinal striae.
      mirrored(s,h=>{
        const contour=[-49,1,-48,15,-36,24,-17,24,-2,24,11,20,10,11,9,4,8,1,5,1];
        curve(s,contour,grad(s,0,0,0,25,p[1],p[2],p[h===1?3:4],p[2],p[0]));
        curve(s,contour,'#f0ac4c',1.35);
        for(let i=0;i<7;i++){
          const a=i*2.83;
          curve(s,[-46+a*.55,2+a*.4,-35+a*.6,3+a*1.25,-10,4+a,8-a*.12,3+a*.87],p[0]+'b9',1.2);
          curve(s,[-46+a*.55,3+a*.4,-35+a*.6,4+a*1.25,-10,5+a,8-a*.12,4+a*.87],p[5]+'9c',.52);
        }
      });
      curve(s,[-44,-8,-31,-26,-8,-22,5,-11],p[5]+'8c',1.2);
      oval(s,-15,-13,16,4,'#c0fffa36',.08);
      oval(s,-22,-16,6,1.15,'#faffdecc',-.15);
    });
  }
  function parcel(c,cargo,t) {
    c.save(); c.translate(11,0); c.rotate(.07*sin(t*7));
    if (cargo==='leaf') {
      stamp(c,'leaf',-10,-36,56,56,2.6,s=>{
        curve(s,[-5,0,4,-21,23,-28,43,-32,43,-9,24,13,-5,0],'#192905');
        curve(s,[-4,0,5,-18,24,-26,41,-30,37,-5,21,7,-4,0],grad(s,20,-24,31,-6,'#d2e868','#8eb528','#356120','#254817'));
        curve(s,[-6,1,22,-4,36,-24,41,-29],'#dfef87',1.72);
        for(let i=0;i<4;i++){
          const x=5+i*7,y=-2-i*3.4;
          path(s,[x,y-12,x,y,x+9,y+1],'#dfef8799',.91);
        }
      });
    } else if (cargo==='nectar') {
      stamp(c,'nectar',-11,-12,25,24,3,s=>{
        oval(s,1,1,10.6,10.5,'#643306');
        oval(s,1,0,9.2,9.2,radial(s,4,5,14,'#fff38c','#ffc013','#da6607','#ffb00a'));
        oval(s,-2.5,-4.6,3.8,1.9,'#fffbd7',-.59);
        oval(s,3,-5.7,1.42,1,'white');
        curve(s,[0,7,4,8,7,6,8,2],'#fff697',1.26);
      });
    } else if (cargo==='protein') {
      stamp(c,'protein',-15,-16,31,32,3,s=>{
        path(s,[-12,0,-4,-11,7,-13,14,-2,9,9,-6,12],'#5b1a11');
        path(s,[-11,0,-4,-10,6,-11,12,-2,8,7,-5,10],grad(s,-6,-10,10,7,'#ffdeb6','#ff9372','#d95533','#9e3021'));
        curve(s,[-9,-1,1,-1,-4,-9,7,-7],'#ffe4bc',2.1);
        curve(s,[-3,7,4,2,6,6,10,-2],'#fcaf80',1.5);
      });
    }
    c.restore();
  }
  function draw(c,kind,x,y,angle,length,phase=0,opts={}) {
    if (!(length>0)) return;
    const k=(kind in anatomy || kind==='beetle'||kind==='spider')?kind:'worker';
    const col=k==='spider'?3:k==='beetle'?4:opts.side===1?1:opts.side===2?2:0;
    const p=shell[col], t=opts.t||0, walk=!!opts.moving, A=anatomy[k], key=k+col;
    const attack=Math.max(0,Math.min(1,opts.attack||0));
    const scale=length*.01, bob=walk?sin(phase*2):sin(t*2.25+phase)*.28;
    const lean=walk?sin(phase)*.036:0;
    const transform=c.getTransform();
    small=length*Math.hypot(transform.a,transform.b)<81;
    c.save(); c.translate(x,y); c.scale(scale,scale);
    // Drop shadow falls to screen southeast, independently of heading.
    c.save(); c.translate(3.1,4.1); c.rotate(angle);
    const breadth=k==='spider'?38:k==='beetle'?37:k==='queen'?28:22;
    c.scale(1,breadth/36);
    stamp(c,'shade',-60,-36,120,72,1,s=>{
      s.scale(1,.6); oval(s,0,0,60,60,radial(s,0,0,60,'#110a07ae','#180c0ab0','#1f120c80','#24160b00'));
    });
    c.restore();
    c.rotate(angle);
    legs(c,k,p,col,phase,walk);
    c.translate(attack*7+bob*.75,0); c.rotate(lean);
    if(A) {
      antBody(c,k,p,key);
      c.translate(A.neck-1+attack*1.3,0); c.rotate(.042*sin(t*5+phase)-lean*.48);
      c.save(); c.translate(A.jaw,0);
      feelers(c,k,p,t,phase,col); jaw(c,k,p,key,attack);
      c.restore(); antHead(c,k,p,key);
      c.translate(A.jaw+1,0);
      if (opts.leaf||opts.cargo) parcel(c,opts.leaf?'leaf':opts.cargo,t);
    } else if(k==='spider') {
      spiderBody(c,p);
      spiderFangs(c,p,attack,t);
    } else {
      c.save(); c.translate(49,0);
      feelers(c,k,p,t,phase,col); jaw(c,k,p,key,attack);
      c.restore(); beetleBody(c,p);
    }
    c.restore();
  }
  window.Creatures={draw};
})();
