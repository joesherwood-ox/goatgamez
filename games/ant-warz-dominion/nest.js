// Queen chamber cutaway. Paint the soil in one pass and keep it off the animation path.
(() => {
  'use strict';
  const W = 680, H = 235, TAU = Math.PI * 2;
  const { sin, cos, abs, min, max, sqrt, floor } = Math;
  let cave, supplies;
  function random(seed) {
    return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  }
  function sheet(w,h) {
    const el = document.createElement('canvas');
    el.width = Math.round(w); el.height = Math.round(h);
    const g = el.getContext('2d');
    g.scale(el.width / W, el.height / H);
    return g;
  }
  function oval(g,x,y,w,h,ink,a=0) {
    g.beginPath(); g.ellipse(x,y,w,h,a,0,TAU); g.fillStyle = ink; g.fill();
  }
  function light(g,x,y,r,...colors) {
    const ink = g.createRadialGradient(x,y,0,x,y,r);
    colors.forEach((s,i) => ink.addColorStop(i/(colors.length-1),s));
    return ink;
  }
  // Overlapping cutouts in packed soil. Shared geometry keeps nurses on the paths.
  function passage(x) { return 117 + 16*sin(x*.0106) - 7*cos(x*.0308) + 4*sin(.06*x); }
  function shaft(y) { return 296 - .39*y + 11*sin(.065*y); }
  const saturate = x => max(0,min(1,x));
  function stone(g,x,y,r,luma,rand) {
    g.save(); g.translate(x,y); g.rotate(rand()-.5);
    g.scale(r, r*(.43+rand()*.56));
    oval(g, .15,.47,1.04,1,'#140a07aa');
    g.beginPath();
    for(let j=0;j<9;j++){
      const a=j/9*TAU,r=.67+rand()*.4;
      g.lineTo(r*cos(a),r*sin(a));
    }
    const warm=rand()>.26;
    const gradient=g.createLinearGradient(0,-1,0,.85);
    const col=k=>'rgb('+Math.round(luma*k)+','+Math.round(luma*k*(warm?.57:.86))+','+Math.round(luma*k*(warm?.26:.72))+')';
    gradient.addColorStop(0,col(1.58)); gradient.addColorStop(.23,col(1.05));
    gradient.addColorStop(.58,col(.75)); gradient.addColorStop(1,col(.39));
    g.fillStyle=gradient; g.fill();
    g.clip();
    oval(g,-.2,-.65,.43,.15,'#ffd58f2a',-.15);
    g.restore();
  }
  function paintCave() {
    const g=sheet(W*1.5,H*1.5), w=g.canvas.width,h=g.canvas.height;
    const rand=random(43), pixels=g.createImageData(w,h), grid=new Float32Array(65536);
    for(let i=0;i<grid.length;i++) grid[i]=rand()-.5;
    function grain(x,y) {
      const i=floor(x),j=floor(y),u=x-i,v=y-j, a=(j&255)*256,b=((j+1)&255)*256;
      return (grid[a+(i&255)]*(1-u)+grid[a+((i+1)&255)]*u)*(1-v)
        +(grid[b+(i&255)]*(1-u)+grid[b+((i+1)&255)]*u)*v;
    }
    const cut=new Float32Array(w*h);
    const rows=Array.from({length:h},(_,j)=>shaft(j*H/h));
    for(let i=0;i<w;i++) {
      const x=i*W/w, y0=passage(x), breadth=14+2.8*sin(x*.14);
      const a=(x-111)/82, b=(x-340)/114, c=(x-562)/81;
      const stratum=12*sin(x/96)+4*cos(x/21);
      for(let j=0;j<h;j++){
        const y=j*H/h,k=j*w+i,p=k*4;
        // Signed distance to the nearest tunnel or chamber. Perturb the edge at
        // several scales, from root-sized ridges to individual crumbs of dirt.
        const coarse=grain(x*.041,y*.055),med=grain(x*.13,y*.20),fine=grain(x*.42,y*.56), grit=rand()-.5;
        const nursery=60*(1-sqrt(a*a+((y-131)/60)**2));
        const royal=81*(1-sqrt(b*b+((y-118)/81)**2));
        const larder=63*(1-sqrt(c*c+((y-104)/63)**2));
        const hall=breadth-abs(y-y0);
        const vent=min(11-abs(x-rows[j]),79-y);
        const d=max(nursery,royal,larder,hall,vent)+coarse*15+med*6+fine*3+grit*1.3;
        cut[k]=d;
        const f=saturate((y+stratum)*.005), bands=sin((y+stratum)*.112 + coarse*.6);
        const depth=saturate(d*.055);
        const rim=saturate(1-abs(d+4)*.13);
        const gn=coarse*22+med*26+fine*30+grit*26;
        const wall=(51 + bands*6 - 22*f + gn*1.2) * (1+.76*saturate(1+ d*.05)) + 66*rim;
        const pool=max(royal*.93,nursery*1.12,larder*1.19);
        const scatter=65*saturate((pool+12)*.016);
        const face=20 + depth*(62+scatter) + gn*(.5+.44*depth) + coarse*27;
        const v=(d>0?face:wall) * (.68+.32*min(1, min(x,W-x,y,H-y)/30));
        const warm=d>0?.57+.05*depth:.53;
        pixels.data[p]=v+6;
        pixels.data[p+1]=v*warm+6;
        pixels.data[p+2]=v*(d>0?.25:.29)+6;
        pixels.data[p+3]=255;
      }
    }
    g.putImageData(pixels,0,0);
    for(let i=0;i<1700;i++) {
      const x=rand()*W,y=rand()*H;
      const d=cut[floor(y/H*h)*w+floor(x/W*w)];
      const edge=d>-14&&d<4;
      if(d>4&&rand()>.36) continue;
      const r=.4+(rand()**3)*(edge?6:d<0?5:2.2);
      stone(g,x,y,r,(edge?109:d<0?62:145)*(.52+rand()*.77),rand);
    }
    // Fibrous branching roots, growing only from the roof of the cutaway.
    g.lineCap='round';
    function root(x,y,len,dx,width){
      let j=0;
      while(j<len) {
        const nx=x+dx+rand()*4-2,ny=y+3;
        g.beginPath(); g.moveTo(x,y); g.lineTo(nx,ny);
        g.lineWidth=width*(1-j/len)+1.25; g.strokeStyle='#160b06bb';g.stroke();
        g.lineWidth=max(.3,width*(1-j/len)); g.strokeStyle='#8e602fec';g.stroke();
        if(width>1.3 && rand()<.16) root(x,y,len*.35,rand()*4-2,width*.43);
        x=nx; y=ny; j+=3;
      }
    }
    for(const x of [29,70,137,200,218,372,445,486,550,623,654]) root(x,-2,19+rand()*53,rand()*2-1,1+rand()*2.4);
    // Sunlight catching the chamber floor below the ventilation shaft.
    g.globalCompositeOperation='screen';
    oval(g,334,116,129,115,light(g,334,116,106,'#ffd87091','#ff99334b','#f6901000'));
    oval(g,107,132,78,65,light(g,107,132,65,'#ffd5848c','#f9891c00'));
    oval(g,563,103,78,67,light(g,563,103,66,'#ffb64d68','#ee810000'));
    const glow=g.createLinearGradient(295,48,353,151);
    glow.addColorStop(0,'#ffedaf5a');glow.addColorStop(1,'#ffdb6d00');
    for(let i=0;i<8;i++){
      const x=277+rand()*18;
      g.beginPath(); g.moveTo(x,51);g.lineTo(x+3,51);g.lineTo(x+119,157);g.lineTo(x+80,177);
      g.fillStyle=glow;g.globalAlpha=.15+rand()*.3;g.fill();
    }
    g.globalAlpha=1;
    oval(g,288,50,45,45,light(g,288,50,45,'#fffbd3a0','#ffa23955','#f78a0400'));
    g.globalCompositeOperation='source-over';
    const vignette=g.createLinearGradient(0,0,0,H);
    vignette.addColorStop(0,'#0d0b08ab');vignette.addColorStop(.24,'#14080400');
    vignette.addColorStop(.72,'#170d0000'); vignette.addColorStop(1,'#090809ce');
    g.fillStyle=vignette;g.fillRect(0,0,W,H);
    return g.canvas;
  }
  function ovalGem(g,x,y,r,angle,colors) {
    g.save();g.translate(x,y);g.rotate(angle);g.scale(r,r*.66);
    oval(g,.1,.28,1,1.1,'#2208048c');
    oval(g,0,0,1,1,light(g,-.34,-.49,1.58,...colors));
    oval(g,-.37,-.58,.32,.13,'#fffbd8df',-.28);
    g.restore();
  }
  function store(c,key,eggs,sugar,food) {
    const g=supplies?.g||sheet(W*1.75,H*1.75),rand=random(311);
    g.clearRect(0,0,W,H);
    const pearl=['#fffdee','#ffe9be','#d7a46c','#66402b'];
    const amber=['#fff6ae','#ffc927','#d96a04','#873307'];
    const protein=['#ffe1bd','#fa9578','#c05d30','#6c2915'];
    const fungus=['#f8fbd6','#d9eaae','#bfb67e','#75631e'];
    // A growing clutch surrounds the first few eggs. Empty nurseries have no eggs.
    for (let i=0;i<eggs;i++){
      const a=i*2.4,d=6.7*sqrt(i);
      const x=102+d*cos(a),y=123+.8*d*sin(a);
      ovalGem(g,x,y,7+rand()*2,rand()*3,pearl);
    }
    function pile(cx,cy,count,colors,seed){
      const local=random(seed);
      for(let i=0;i<count;i++){
        const a=i*2.4,d=6.2*sqrt(i),x=cx+d*cos(a),y=cy+.86*d*sin(a);
        ovalGem(g,x,y,7.7+local()*2.8,local()*3,colors);
      }
    }
    pile(544,88,sugar,amber,319);
    pile(588,118,food,c.species==='leaf'?fungus:protein,795);
    return {key,g,img:g.canvas};
  }
  function draw(ctx,w,h,colony,t,side=0) {
    if(!(w>0&&h>0)) return;
    if(!cave) cave=paintCave();
    const eggs=min(30,(colony.queue?.length||0)*5),sugar=min(18,Math.ceil(colony.nectar/5)),food=min(18,Math.ceil(colony.protein/5));
    const key=[eggs,sugar,food,colony.species].join('.');
    if(supplies?.key!==key) supplies=store(colony,key,eggs,sugar,food);
    ctx.save();
    ctx.scale(w/W,h/H);
    ctx.drawImage(cave,0,0,W,H);ctx.drawImage(supplies.img,0,0,W,H);
    const creatures=window.Creatures;
    if(creatures){
      // Independent cyclic routes along the chamber walls, going around the queen.
      const way=(x,lane)=>passage(x)+lane*max(0,1-((x-340)/121)**2)+2*sin(x*.06+lane);
      const aspect=max(.68,min(1.2,w*H/(h*W)));
      function insect(kind,x,y,a,size,phase,opts) {
        ctx.save();ctx.translate(x,y);ctx.scale(1,aspect);
        creatures.draw(ctx,kind,0,0,a,size,phase,opts);ctx.restore();
      }
      insect('queen',340+sin(t*.78)*1.2,117+cos(t*1.55),-.19+sin(t*.64)*.035,
        99+sin(t*1.8)*.7,t*.15,{side,t,moving:false,attack:0});
      for(let i=0;i<6;i++){
        const forward=i%2===0, lane=forward?51:-52;
        const travel=(t*(32+i*2.4)+i*129)%740;
        const x=forward?travel-30:710-travel;
        const y=way(x,lane);
        const a=Math.atan2((way(x+1,lane)-way(x-1,lane))/2/aspect,1)+(forward?0:Math.PI);
        const cargo=forward?null:x<130?null:i===1&&food?'protein':i===3&&sugar?'nectar':null;
        insect('worker',x,y,a,22,travel*.42,{side,t,moving:true,cargo});
      }
      insect('worker',129+4*cos(t*.7),153+3*sin(t*.72),3.7+.36*sin(t),24,t*4,{side,t,moving:false});
      insect('worker',558+3*cos(t),133+sin(t*1.4),4.8+.4*cos(t*.8),23,t*3,{side,t,moving:false});
    }
    // Slowly drifting dust caught in shafts of light.
    for(let i=0;i<28;i++) {
      const x=339+86*sin(i*51.8)+sin(t*.44+i)*5;
      const y=115+56*cos(i*3.2+t*.21)+sin(t*.67)*4;
      ctx.globalAlpha=.23+.22*sin(i+t*1.3);
      oval(ctx,x,y,1,.78,'#fff3af');
    }
    ctx.restore();
  }
  window.Burrow={draw};
})();
