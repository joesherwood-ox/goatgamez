// visual.js
/* New transfer items built around the visual rules in Ox's pilot.
   Every key is constructed before its foils. Option order is immaterial. */
(() => {
  'use strict';
  const ink='#17334A',teal='#08776E',line='#aec2c9',mist='#d9eeed',paper='#fff';
  const seq=(n,f=i=>i)=>Array.from({length:n},(_,i)=>f(i));
  const rep=(n,f)=>seq(n,f).join('');
  const mod=(v,n)=>(v%n+n)%n;
  const svg=(w,h,label,art)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+label+'" preserveAspectRatio="xMidYMid meet">'+art+'</svg>';
  const rect=(x,y,w,h,fill,stroke='none',thickness=0,rx=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+thickness+'"/>';
  const circle=(x,y,r,fill,stroke='none',sw=0)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
  const path=(d,stroke=ink,w=2.8,fill='none',extra='')=>'<path d="'+d+'" stroke="'+stroke+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round" fill="'+fill+'" '+extra+'/>';
  const g=(attr,s)=>'<g transform="'+attr+'">'+s+'</g>';
  const tr=(x,y,s)=>g('translate('+x+' '+y+')',s);
  const turn=(n,s)=>g('rotate('+n+')',s);
  const cell=(w,i)=>[i%w,Math.floor(i/w)];
  const coords=(w,positions)=>positions.map(i=>'row '+(Math.floor(i/w)+1)+', column '+(i%w+1)).join(' and ');
  const cmp=(a,b)=>a-b;
  const col=['up','upper right','right','lower right','down','lower left','left','upper left'];
  const families={matrix:['Directional progression','Shape cycles','Grid logic'],spatial:['Planar rotation','Paper folding','Cube nets']};
  const shapeNames=['circle','square','triangle'];
  const innerNames=['dot','cross','dash'];
  function figure(n,fill,stroke,sw) {
    return n===0?circle(0,0,21,fill,stroke,sw):n===1?rect(-19,-19,38,38,fill,stroke,sw,3):path('M0 -24L23 18H-23Z',stroke,sw,fill);
  }
  // All cube marks are invariant to a quarter-turn in their own face.
  const signs=[
    ['dot',circle(0,0,11,ink)],['ring',circle(0,0,11,'none',ink,4.5)],
    ['plus',path('M-12 0H12M0 -12V12',ink,5)],
    ['square',rect(-10,-10,20,20,'none',teal,5,1)],
    ['cross',path('M-10 -10L10 10M10 -10L-10 10',teal,5)],
    ['four dots',rep(4,i=>circle(i%2*14-7,(i>>1)*14-7,4.8,teal))]
  ];
  const neg=v=>v.map(x=>-x);
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
  // Each face has local right, down, outward axes. Net coordinates are only
  // a template. Compute the folded orientation when building the question.
  function foldFaces(rows) {
    const f=[];
    rows.forEach((row,y)=>[...row].forEach((q,x)=>{if(q==='#') f.push({x,y});}));
    f[0].axes=[[1,0,0],[0,1,0],[0,0,1]];
    const todo=[f[0]];
    for(const a of todo){
      const [u,v,n]=a.axes;
      for(const b of f){
        const dx=b.x-a.x,dy=b.y-a.y;
        if(b.axes||Math.abs(dx)+Math.abs(dy)!==1)continue;
        b.axes=dx===1?[neg(n),v,u]:dx===-1?[n,v,neg(u)]:dy===1?[u,neg(n),v]:[u,n,neg(v)];
        todo.push(b);
      }
    }
    if(f.length!==6||new Set(f.map(v=>v.axes[2].join())).size!==6)throw Error('Invalid net');
    return f;
  }
  const nets=[
    ['.#..','####','.#..'],['.#..','####','..#.'],
    ['#...','####','...#'],['.##','.#.','##.','#..'],
    ['..#','.##','##.','#..'],['#...','####','..#.']
  ].map(foldFaces);
  function itemId(s) {
    let h=2166136261;
    for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);
    return (h>>>0).toString(36);
  }
  function generate(domain,rank,rng=Math.random,preferredFamily='') {
    rank=Math.max(1,Math.min(6,Math.round(+rank)||1));
    const ri=n=>Math.min(n-1,Math.floor(rng()*n));
    const pick=a=>a[ri(a.length)];
    const perm=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=ri(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
    const available=families[domain];
    if(!available)throw Error('Expected matrix or spatial');
    const family=preferredFamily ? window.visualFamily(domain,preferredFamily) : pick(available);
    const nopt=rank<=2?4:6;
    function finish(prompt,graphic,key,foils,render,explanation,seconds){
      const right=render(key),unique=new Set([right]);
      for(const value of foils){unique.add(render(value));if(unique.size===nopt)break;}
      if(unique.size!==nopt)throw Error('Not enough distinct choices for '+family);
      const options=perm([...unique]),answer=options.indexOf(right);
      return {id:'vx-'+domain[0]+available.indexOf(family)+'-'+itemId(prompt+graphic),domain,family,rank,prompt,graphic,options,answer,explanation,seconds};
    }
    function matrix(values,foils,draw,describe,prompt,explanation,seconds){
      const label='Three rows. '+rep(3,r=>'Row '+(r+1)+'. '+seq(3,c=>r+c===4?'Missing':describe(values[r*3+c])).join('. ')+'. ');
      const art=rep(9,i=>{
        const x=i%3*98+48,y=Math.floor(i/3)*98+48;
        const tile=rect(-44,-44,88,88,i===8?mist:paper,i===8?teal:line,1.8,9);
        return tr(x,y,tile+(i===8?path('M-10 -10C-10 -24 11 -24 11 -10C11 0 0 -2 0 7',teal,4)+circle(0,17,3,teal):draw(values[i])));
      });
      return finish(prompt,svg(292,292,label,art),values[8],foils,v=>svg(76,76,describe(v),tr(38,38,draw(v))),explanation,seconds);
    }
    if(family===families.matrix[0]){
      const dual=rank>=4, angled=rank>=3;
      const step=()=>pick(angled?[1,2,3,5,6,7]:[2,6]);
      const a=ri(8),b=ri(8),dr=rank===1?0:rank===2?pick([1,2,6,7]):step(),dc=step(),dp=step(),dq=pick([1,2,3,5,6,7].filter(i=>i!==dc));
      const twist=rank<5?0:pick([1,-1,2,-2].filter(i=>mod(dc+2*i,8)!==0));
      const shift=rank<6?0:pick([1,-1,2,-2].filter(i=>mod(dq+2*i,8)!==0));
      const vals=seq(9,i=>{
        const [x,y]=cell(3,i);
        return [mod(a+x*dc+y*dr+x*y*twist,8),dual?mod(b+x*dq+y*dp+x*y*shift,8):0];
      });
      const [m,k]=vals[8];
      const d=rank<3?2:1;
      const foils=dual?perm([[m,k+d],[m,k-d],[m+d,k],[m-d,k],[m+2,k+2],[m-2,k+1]]).map(v=>v.map(n=>mod(n,8))):
        perm(seq(8/d,i=>[i*d+m%d,0]));
      const draw=([angle,mark])=>(dual?circle(0,0,30,'none',line,2.1)+turn(mark*45,circle(0,-30,5,teal)):'')+
        turn(angle*45,path('M0 18V-19M-11 -8L0 -19L11 -8',ink,4.7)+circle(0,18,3.3,ink));
      const desc=([a,b])=>'Arrow pointing '+col[a]+(dual?', dot at '+col[b]:'');
      function turnText(n){n=mod(n,8);return !n?'stays still':n===4?'turns 180°':'turns '+(Math.min(n,8-n)*45)+'° '+(n>4?'counterclockwise':'clockwise');}
      const descEnd=' In the last row, the arrow '+turnText(dc+2*twist)+' per step'+(dual?' and the dot '+turnText(dq+2*shift)+' per step':'')+'. '+desc(vals[8])+'.';
      return matrix(vals,foils,draw,desc,rank<5?'Which figure completes the pattern?':'Within each row, each part turns by a fixed amount. Which dial is missing?',
        (dual?'Track the arrow and dot separately.':'Compare the first two arrows in each row.')+descEnd,[0,15,19,24,31,38,44][rank]);
    }
    if(family===families.matrix[1]){
      const parts=rank<4?2:rank===4?3:4;
      const base=seq(parts,()=>ri(3)),dx=seq(parts,()=>pick([1,2])),dy=seq(parts,()=>pick([1,2]));
      if(rank===1){dx[0]=0;dy[1]=0;}
      if(rank===2)dy[1]=0;
      if(rank===3){dx[1]=dx[0];dy[1]=3-dy[0];}
      if(rank>=4){
        dx[1]=3-dx[0];dy[1]=dy[0];
        if(rank>4)dx[2]=0;
        if(rank>5)dy[3]=0;
      }
      let vals=seq(9,i=>seq(parts,j=>(base[j]+(i%3)*dx[j]+Math.floor(i/3)*dy[j])%3).join(''));
      if(rank===6){
        // Enforce the same-or-third rule independently in all four slots.
        const third=(a,b)=>seq(parts,j=>mod(-a[j]-b[j],3)).join('');
        const [a,b,c,d]=seq(4,()=>seq(parts,()=>ri(3)).join(''));
        vals=[a,b,third(a,b),c,d,third(c,d),third(a,c),third(b,d),third(third(a,b),third(c,d))];
      }
      const foils=seq(parts*2,i=>[...vals[8]].map((s,j)=>j===(i>>1)?(+s+1+i%2)%3:s).join(''));
      const options=perm(foils).concat(perm(seq(3**parts,i=>i.toString(3).padStart(parts,'0'))));
      const named=v=>rank<4?shapeNames[+v[0]]+' with a '+innerNames[+v[1]]:[...v].map(x=>shapeNames[+x]).join(', ');
      function draw(v){
        if(rank<4)return figure(+v[0],'none',ink,3.7)+tr(0,+v[0]===2?4:0,
          [circle(0,0,5.5,teal),path('M-5 -5L5 5M5 -5L-5 5',teal,3.8),path('M-6 0H6',teal,4)][+v[1]]);
        return rep(parts,i=>tr(i%2*34-17,parts===2?0:Math.floor(i/2)*34-17,
          g('scale(.54)',figure(+v[i],[ink,'none',teal][+v[i]],+v[i]===2?teal:ink,+v[i]===1?5:2))));
      }
      return matrix(vals,options,draw,named,rank<=3?'Which figure fits the empty tile?':'Which tile completes all the patterns?',
        (rank<4?'Compare the outline and inner mark separately.':'Compare each position separately, in reading order.')+
        ' Across each row, each feature either stays the same or uses all three values once. The missing tile has '+named(vals[8])+'.',[0,17,21,25,29,35,42][rank]);
    }
    if(family===families.matrix[2]){
      const n=rank<3?2:3,N=n*n;
      const op=rank<=2?'union':rank===3?pick(['union','intersection']):rank===4?pick(['intersection','xor']):rank===5?pick(['union','xor']):'xor';
      const trans=rank===5?pick(['flip','half']):rank===6?pick(['right','left']):'none';
      const instruction={flip:'Reflect the first grid left to right',half:'Turn the first grid 180°',right:'Turn the first grid 90° clockwise',left:'Turn the first grid 90° counterclockwise',none:''}[trans];
      const mapMask=(a,inverse=false)=>{
        let z=0;
        for(let i=0;i<N;i++){
          const [x,y]=cell(n,i);
          const right=(trans==='right')!==inverse;
          const j=trans==='none'?i:trans==='flip'?y*n+n-1-x:trans==='half'?N-1-i:right?x*n+n-1-y:(n-1-x)*n+y;
          if(a&(1<<i))z|=1<<j;
        }
        return z;
      };
      const rule=(a,b)=>op==='union'?a|b:op==='intersection'?a&b:a^b;
      const vals=[];
      for(let r=0;r<3;r++){
        // Each demonstration includes overlap and non-overlap so OR, AND,
        // and XOR cannot accidentally give the same displayed answer.
        const parts=n===2?(rank===1?[0,0,1,2]:[0,1,2,3]):[0,1,2,3,1,2,3,ri(4),ri(4)];
        let a=0,b=0;
        perm(parts).forEach((v,i)=>{if(v&1)a|=1<<i;if(v&2)b|=1<<i;});
        vals.push(mapMask(a,true),b,rule(a,b));
      }
      const draw=v=>rep(N,i=>{const s=60/n;return rect(-30+(i%n)*s+1.5,-30+Math.floor(i/n)*s+1.5,s-3,s-3,(v>>i)&1?ink:paper,(v>>i)&1?ink:line,1.5,2.3);});
      const desc=v=>'Filled cells at '+coords(n,seq(N).filter(i=>(v>>i)&1));
      const [a,b,z]=vals.slice(-3),u=mapMask(a);
      const swapOne=seq(N,i=>z^(1<<i)).filter(i=>i!==0);
      const bits=seq(N,i=>1<<i),on=bits.filter(i=>z&i),off=bits.filter(i=>!(z&i));
      const shifts=perm(on.flatMap(i=>off.map(j=>z^i^j)));
      const foils=shifts.slice(0,rank<3?2:3).concat(perm([rule(a,b),u|b,u&b,u^b,a,b].filter(Boolean)),perm(swapOne),shifts);
      const why={union:'Keep any square filled in either grid, including overlaps.',intersection:'Only keep squares that are filled in both grids.',xor:'Keep squares filled in exactly one grid. Overlaps cancel.'}[op];
      return matrix(vals,foils,draw,desc,(instruction?instruction+' in every row. ':'')+(rank===1?'Combine the two grids. Which grid is missing?':'Which grid finishes the last row?'),
        (instruction?instruction+'. ':'')+why+' The last grid has '+on.length+' filled squares.',[0,17,21,27,32,39,46][rank]);
    }
    if(family===families.spatial[0]){
      const size=rank<=2?3:rank<=4?4:5;
      const count=[0,4,5,7,8,10,12][rank];
      const cells=[[1,1,0]];
      // A frontier expansion keeps every generated shape connected.
      while(cells.length<count){
        const frontier=[];
        for(const [x,y] of cells)for(const [u,v] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
          if(u>=0&&v>=0&&u<size&&v<size&&!cells.some(c=>c[0]===u&&c[1]===v))frontier.push([u,v,0]);
        }
        cells.push(pick(frontier));
      }
      const tags=perm(cells);tags[0][2]=1;
      if(rank>=3)tags[1][2]=2;
      if(rank>=5)tags[2][2]=3;
      if(rank===6)tags[3][2]=1;
      // Normalize bounding boxes so translations and symmetric rotations
      // do not accidentally produce two copies of the correct answer.
      const transform=(c,t,mirror=false)=>{
        let a=c.map(([x,y,m])=>{
          if(mirror)x=-x;
          for(let k=0;k<t;k++)[x,y]=[-y,x];
          return [x,y,m];
        });
        const dx=Math.min(...a.map(i=>i[0])),dy=Math.min(...a.map(i=>i[1]));
        return a.map(([x,y,m])=>[x-dx,y-dy,m]).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
      };
      const render=a=>{
        const w=1+Math.max(...a.map(c=>c[0])),h=1+Math.max(...a.map(c=>c[1])),s=Math.max(w,h)+.6;
        const marks=['',circle(.5,.5,.245,paper),circle(.5,.5,.26,'none',paper,.13),path('M.25 .25L.75 .75M.75 .25L.25 .75',paper,.127)];
        const art=a.map(([x,y,m])=>tr(x,y,rect(0,0,1,1,ink,ink,.028)+marks[m])).join('');
        const names=['plain','dot','ring','cross'];
        const label='Piece. '+a.map(([x,y,m])=>'Row '+(y+1)+' column '+(x+1)+' '+names[m]).join('. ');
        return svg(s,s,label,tr((s-w)/2,(s-h)/2,art));
      };
      const sameShape=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
      if(sameShape(transform(cells,0),transform(cells,1))){
        const spare=cells.find(c=>!c[2]);
        tags[0][2]=0;spare[2]=1;
      }
      const orig=transform(cells,0);
      const rotations=seq(4,i=>transform(orig,i));
      const allowed=[1,2,3].filter(i=>!sameShape(rotations[i],orig));
      const t=pick(allowed),key=rotations[t];
      const turnName=['','90° clockwise','180°','90° counterclockwise'][t];
      const foils=[];
      const add=a=>{
        if(sameShape(key,a)||rank>=3&&rotations.some(b=>sameShape(a,b)))return;
        if(!foils.some(b=>sameShape(b,a)))foils.push(a);
      };
      if(rank<=2)for(const i of perm([1,2,3]))add(rotations[i]);
      for(const i of perm([t,(4-t)%4,0,2]).slice(0,rank>=5?2:4))add(transform(orig,i,true));
      const changes=[];
      for(let i=0;i<orig.length;i++)if(orig[i][2]){
        for(let j=0;j<orig.length;j++){
          if(orig[i][2]===orig[j][2])continue;
          const copy=orig.map(c=>c.slice());
          [copy[i][2],copy[j][2]]=[copy[j][2],copy[i][2]];
          changes.push(copy);
        }
      }
      for(const a of perm(changes)){
        add(transform(a,t));
        if(rank>2)add(transform(a,pick([1,2,3])));
        if(foils.length>=nopt+4)break;
      }
      const p=rank<3?'Turn the shape '+turnName+'. Which result keeps the dot in place on the shape?':'Which piece is a rotation of this one? Keep every mark attached. Do not flip it over.';
      const marker=key.find(c=>c[2]===1);
      return finish(p,render(orig),key,foils.slice(0,nopt-1),render,
        'Turn the whole piece '+turnName+'. A white dot lands in row '+(marker[1]+1)+', column '+(marker[0]+1)+' of its bounding box. The outline and all marks turn together.',[0,14,18,23,29,34,40][rank]);
    }
    if(family===families.spatial[1]){
      const n=rank<3?4:rank<6?6:8;
      const axes=perm([0,1]).slice(0,rank<=2?1:2);
      const folds=axes.map(axis=>{
        const reverse=ri(2),half=n/2,depth=rank<5?half:rank<6?2:pick([2,3]);
        const start=reverse?n-depth:depth;
        return {axis,reverse,depth,start};
      });
      const k=[0,1,2,1,2,2,3][rank];
      const original=seq(n*n);
      const history=[original];
      let current=original;
      for(const {axis,reverse,start} of folds){
        current=current.map(i=>{
          const pos=cell(n,i),v=pos[axis];
          if(reverse?v>=start:v<start)pos[axis]=start*2-1-v;
          return pos[1]*n+pos[0];
        });
        history.push(current);
      }
      const left=[...new Set(current)];
      const preimage=at=>original.filter(i=>at.includes(current[i]));
      const shuffled=perm(left);
      const punches=(rank<5?shuffled.slice(0,k):[shuffled.find(i=>preimage([i]).length===4),shuffled.find(i=>preimage([i]).length===2)]);
      if(punches.length<k)punches.push(shuffled.find(i=>!punches.includes(i)));
      const full=preimage(punches);
      const print=(positions,dots,fold)=>{
        let s='';
        const filled=new Set(positions);
        for(let i=0;i<n*n;i++){
          const [x,y]=cell(n,i);
          s+=rect(x,y,1,1,filled.has(i)?(fold?mist:paper):'#f6f8f8',filled.has(i)?'#7794a1':'#dee6e8',.044);
          if(dots.includes(i))s+=circle(x+.5,y+.5,.313,ink);
        }
        if(fold){
          const {axis,reverse,depth,start}=fold;
          const widths=positions.map(i=>cell(n,i)[1-axis]);
          const lo=Math.min(...widths),hi=Math.max(...widths)+1;
          const delta=reverse?-1:1;
          const base=depth*.77,k=(lo+hi)/2;
          const curve='M'+(start-delta*base)+' '+k+'q'+(delta*base)+' -1.05 '+(delta*base*2)+' 0';
          const arrow=g('translate('+(start+delta*base)+' '+k+') scale('+delta+' 1)',path('M-.54 -.58L0 0L-.69 .085',teal,.17));
          const group=path('M'+start+' '+lo+'V'+hi,ink,.08,'none','stroke-dasharray=".19 .15"')+
            path(curve,paper,.314)+path(curve,teal,.16)+arrow;
          s+=axis?g('matrix(0 1 1 0 0 0)',group):group;
        }
        return s;
      };
      let art='';
      for(let i=0;i<history.length;i++){
        art+=tr(3+116*i,3,g('scale('+(94/n)+')',print(history[i],i===folds.length?punches:[],folds[i])));
        if(i<folds.length)art+=tr(i*116+102,50,path('M0 0H12M7 -5L12 0L7 5',ink,2.3));
      }
      const dir=f=>f.axis?(f.reverse?'bottom rows upward':'top rows down'):(f.reverse?'right columns left':'left columns right');
      const label='Fold the '+folds.map(dir).join(', then the ')+'. Punch at '+coords(n,punches)+'.';
      const body=svg(100+116*folds.length,100,label,art);
      const render=dots=>svg(n+.24,n+.24,'Holes at '+coords(n,dots),tr(.12,.12,print(original,dots,null)));
      const changes=[];
      for(const m of perm(shuffled.filter(i=>!punches.includes(i))))for(const old of perm(punches)){
        changes.push(preimage(punches.map(p=>old===p?m:p)));
      }
      const equal=changes.filter(h=>h.length===full.length);
      const diff=changes.filter(h=>h.length!==full.length);
      const foils=equal.slice(0,rank>=5?3:nopt-1).concat(diff,equal.slice(3));
      return finish('Fold in the direction of each arrow. Punch through every layer at the dots. Which sheet opens out?',body,full,foils,render,
        'Undo the folds from right to left. Reflect each hole across the dashed line only where paper overlapped. '+punches.map(i=>'The punch at '+coords(n,[i])+' makes '+preimage([i]).length+' hole'+(preimage([i]).length===1?'':'s')+'.').join(' '),[0,16,21,26,34,41,50][rank]);
    }
    if(family===families.spatial[2]){
      const net=nets[rank<=2?rank-1:rank===3?ri(2):rank===4?pick([1,2,5]):pick([3,4,5])];
      const marks=perm(seq(6));
      const lab=i=>signs[marks[i]][0],symbol=i=>signs[marks[i]][1];
      const face=(i,bg)=>rect(0,0,48,48,bg,ink,1.55,1.2)+tr(24,24,symbol(i));
      const body=svg(48*(Math.max(...net.map(f=>f.x))+1)+8,48*(Math.max(...net.map(f=>f.y))+1)+8,
        'Net. '+net.map(({x,y},i)=>lab(i)+' in row '+(y+1)+' column '+(x+1)).join('. '),
        net.map(({x,y},i)=>tr(4+48*x,4+48*y,face(i,'#f2f9f8'))).join(''));
      const normal=i=>net[i].axes[2],lookup=v=>net.findIndex(f=>f.axes[2].join()===v.join()),opp=i=>lookup(neg(normal(i)));
      if(rank<3){
        const q=ri(6),answer=opp(q);
        const render=i=>svg(48,48,lab(i),tr(24,24,symbol(i)));
        return finish('Fold this net into a cube. Which symbol is opposite the '+lab(q)+'?',body,answer,perm(seq(6).filter(i=>i!==q)),render,
          'Imagine the '+lab(q)+' as the base. Four faces rise around it. The '+lab(answer)+' closes the cube across from the base.',rank===1?17:24);
      }
      // For the illustrated top, left and right faces the outward normals
      // obey left × top = right. A mirror has the opposite handedness.
      const top=rank===3?0:ri(6);
      const left=rank===3?2:pick(seq(6).filter(i=>i!==top&&i!==opp(top)));
      const right=lookup(cross(normal(left),normal(top)));
      const key=[top,left,right];
      const isValid=([a,b,c])=>lookup(cross(normal(b),normal(a)))===c;
      const rotations=t=>seq(3,i=>[t[i],t[(i+1)%3],t[(i+2)%3]]);
      const mirrored=rotations([top,right,left]);
      const wrong=perm([[top,opp(top),right],[top,left,opp(left)],[opp(right),left,right],[left,right,opp(right)],[right,opp(left),left]]);
      let foils=rank===3?wrong:mirrored.slice(0,rank-3).concat(wrong);
      if(rank>=5)foils=[...foils.slice(0,2),[opp(top),left,right],[top,opp(left),right],...(rank===6?[[top,left,opp(right)]]:wrong)];
      if(foils.some(isValid)||!isValid(key))throw Error('Invalid cube transform');
      const axes=['42 21 -42 21 50 5','42 21 0 46 8 26','42 -21 0 46 50 47'];
      const desc=v=>lab(v[0])+' on top, '+lab(v[1])+' on the left, '+lab(v[2])+' on the right';
      const render=v=>svg(100,100,desc(v),rep(3,i=>g('matrix('+axes[i]+') scale(0.0208333333)',face(v[i],[paper,'#e9f5f4','#d4e9ea'][i]))));
      return finish('Fold the net with the marks on the outside. Which cube could you see after turning it?',body,key,foils,render,
        'Opposite pairs are '+seq(6).filter(i=>opp(i)>i).map(i=>lab(i)+' and '+lab(opp(i))).join(', ')+'. Folding the net gives a corner with '+desc(key)+'. A mirror image reverses that order.',[0,17,24,29,34,41,49][rank]);
    }
  }
  window.freshVisual=generate;
  window.freshVisualFamilies=domain=>(families[domain]||[]).slice();
  window.visualFamily=(domain,rule)=>{
    const a=families[domain];
    if(!a)return rule;
    if(a.includes(rule))return rule;
    if(domain==='spatial')return /fold/i.test(rule)?a[1]:/cube|net/i.test(rule)?a[2]:a[0];
    if(/(rotation|direction|dial)/i.test(rule))return a[0];
    if(/(shape|cycle|categor|count|cyclic positions)/i.test(rule))return a[1];
    return a[2];
  };
})();

;
// words.js
/* New practice forms. Keys and explanations are recomputed from the same facts
   as each question. No dependencies, remote requests, or personal responses. */
(() => {
  'use strict';
  const families = Object.freeze({
    verbal:['Ordering','Conditional logic','Analogies','Constraint elimination'],
    quantity:['Number sequences','Ratios','Weighted totals','Combined rates'],
    practical:['Reading schedules','Packing','Code matching','Comparing prices','Checking records','Applying rules','Planning a route','Survey evidence','Fair comparison'],
    analysis:['Missing responses','Combined percentages','Parallel scheduling','Cost threshold','Duplicate detection','Decision under uncertainty','Rule exceptions','Resource allocation','Causal evidence']
  });
  const similar = {
    'Functional analogy':'Analogies','Relational analogy':'Analogies','Word meaning':'Analogies','Meaning in context':'Analogies','Semantic contrast':'Analogies',
    'Constrained order':'Ordering','Class inclusion':'Conditional logic','Sufficient condition':'Conditional logic','Conditional chain':'Conditional logic','Quantified inference':'Conditional logic',
    'Constant step':'Number sequences','Changing differences':'Number sequences','Alternating steps':'Number sequences','Interleaved progressions':'Number sequences','Recursive rule':'Number sequences',
    'Part-to-whole ratio':'Ratios','Reverse percentage':'Ratios','Linked proportions':'Ratios','Unit rate':'Combined rates','Fractional average':'Weighted totals',
    'Elapsed time':'Reading schedules','Planning a route':'Reading schedules','Checking records':'Code matching','Planning capacity':'Packing','Comparing rates':'Comparing prices',
    'Conditional rates':'Combined percentages','Group composition':'Combined percentages','Change comparison':'Combined percentages','Resource allocation':'Cost threshold','Survey evidence':'Missing responses'
  };
  // The relationship is explicit in each pair. Different categories give distractors.
  const links=[
    ['a young animal to its adult form','kitten/cat','puppy/dog','calf/cow','lamb/sheep','foal/horse','gosling/goose','duckling/duck','tadpole/frog'],
    ['an animal to the sound it makes','lion/roar','cow/moo','horse/neigh','duck/quack','sheep/bleat','wolf/howl','bee/buzz','dog/bark'],
    ['a tool to its usual action','broom/sweep','shovel/dig','key/unlock','pencil/write','eraser/rub out','scissors/cut','whisk/mix','hammer/pound'],
    ['a part to the whole it belongs to','petal/flower','chapter/book','sleeve/shirt','finger/hand','spoke/wheel','minute/hour','branch/tree','verse/poem'],
    ['an object to the material it is made from','windowpane/glass','brick/clay','candle/wax','jumper/wool','tire/rubber','nail/metal','sheet of paper/wood pulp','bottle cap/plastic'],
    ['an instrument to what it measures','scale/weight','ruler/length','clock/time','speedometer/speed','rain gauge/rainfall','altimeter/altitude','thermometer/temperature','voltmeter/voltage'],
    ['a worker to the product they make','baker/bread','painter/painting','potter/vase','composer/music','poet/poem','architect/blueprint','novelist/novel','weaver/cloth'],
    ['a weaker description to a stronger one','cold/freezing','warm/scorching','small/tiny','big/enormous','tired/exhausted','angry/furious','hungry/starving','wet/soaked'],
    ['a branch of study to its subject','botany/plants','geology/rocks','astronomy/stars','zoology/animals','meteorology/weather','ecology/ecosystems','linguistics/language','anatomy/body structure'],
    ['a cause to a typical result','friction/heat','drought/water shortage','frost/ice crystals','rain/puddle','collision/dent','neglect/disrepair','practice/improvement','spinning/dizziness']
  ].map(([rule,...pairs])=>({rule,pairs:pairs.map(s=>s.split('/'))}));
  const serial=(xs,word='and')=>xs.length<3?xs.join(' '+word+' '):xs.slice(0,-1).join(', ')+', '+word+' '+xs.at(-1);
  const ords=['first','second','third','fourth','fifth','sixth'];
  const times=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
  function tagOf(s){
    let n=2166136261;
    for(let i=0;i<s.length;i++)n=Math.imul(n^s.charCodeAt(i),16777619);
    return (n>>>0).toString(36);
  }
  window.freshWordFamilies=families;
  window.wordFamily=(domain,f)=>{
    const fs=families[domain]||[];
    if(fs.includes(f))return f;
    if(domain==='analysis'&&f==='Combined rates')return 'Combined percentages';
    if(fs.includes(similar[f]))return similar[f];

  };
  window.freshWords=function(domain,rank,rng=Math.random,preferredFamily){
    rank=Math.max(1,Math.min(6,Math.round(Number(rank)||1)));
    const list=families[domain];
    if(!list)throw new Error('Unknown word domain');
    // Make the finite choice lists robust even for a fixed RNG in a test fixture.
    const int=(a,b)=>a+Math.floor(rng()*(b-a+1));
    const pick=xs=>xs[int(0,xs.length-1)];
    const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
    function shuffle(items){
      const xs=items.slice();
      for(let i=xs.length-1;i>0;i--){const j=int(0,i);[xs[i],xs[j]]=[xs[j],xs[i]];}
      return xs;
    }
    const fam=window.wordFamily(domain,preferredFamily);
    const family=list.includes(fam)?fam:pick(list);
    const r=rank;
    const size=r<3?4:r<5?5:6;
    function result(prompt,key,decoys,explanation,seconds,stimulus=''){
      const right=String(key);
      const alt=[...new Set(decoys.map(String))].filter(x=>x!==right);
      const options=shuffle([right,...alt.slice(0,size-1)]);
      if(options.length<4)throw Error('Too few answers: '+family);
      const id='new-'+domain+'-'+tagOf([family,prompt,stimulus,right].join('|'));
      return {id,domain,family,rank,prompt,stimulus,options,answer:options.indexOf(right),explanation,seconds};
    }
    function number(prompt,key,mistakes,explanation,seconds,stimulus='',suffix='',upper=Infinity){
      const extras=shuffle([1,-1,2,-2,3,-3,4,-4,5,-5,6,-6]);
      const valid=n=>Number.isSafeInteger(n)&&n>=0&&n<=upper&&n!==key;
      const decoys=[...new Set([...shuffle(mistakes).filter(valid),...extras.map(n=>key+n).filter(valid)])];
      return result(prompt,key+suffix,decoys.map(v=>v+suffix),explanation,seconds,stimulus);
    }


    // Data in each grid is completely generated and carries its own item identity.
    function grid(q,rows){
      q.table=rows.map(row=>row.map(String));
      q.id+='-'+tagOf(JSON.stringify(q.table));
      return q;
    }
    const teams=()=>shuffle(['Pine','Hill','Lake','Vale','Dock','Bay','Field','Ridge','Mill','Cove']).slice(0,size);
    if(family==='Checking records'){
      const names=teams(),err=int(0,size-1);
      const offsets=[-3,-2,-1,1,2,3],delta=pick(offsets);
      const table=[['Bin','Start','In',...(r>1?['Out']:[]),...(r>=4?['Damaged']:[]),'Final']];
      let explanation='';
      for(let i=0;i<size;i++){
        const a=int(7,12)*r,b=int(2,6)*r,c=r>1?int(1,4)*r:0,d=r>=4?int(1,8):0,total=a+b-c-d;
        table.push([names[i],a,b,...(r>1?[c]:[]),...(r>=4?[d]:[]),total+(i===err?delta:0)]);
        if(i===err)explanation=`For ${names[i]}, ${a} + ${b}${r>1?' − '+c:''}${r>=4?' − '+d:''} = ${total}. The recorded final count is ${total+delta}.`;
      }
      return grid(result(`Add incoming parts${r>1?', subtract outgoing parts':''}${r>=4?' and remove damaged parts':''}. Which bin has the wrong final count?`,
        names[err],names,explanation,12+6*r),table);
    }
    if(family==='Planning a route'){
      const stops=shuffle(['Lab','Shop','Dock','Mill','Park','Hill','Bay','Port','Farm','Inn']).slice(0,r<=2?3:r<=4?4:5);
      const rules=stops.slice(1).map((x,i)=>r>=3&&i%2===0?`${x} comes right after ${stops[i]}.`:`${stops[i]} comes before ${x}.`);
      const show=a=>a.join(' → ');
      const bad=[];
      for(let i=0;i<stops.length;i++)for(let j=i+1;j<stops.length;j++){
        const a=stops.slice();[a[i],a[j]]=[a[j],a[i]];bad.push(show(a));
      }
      if(r>=5)rules[1]=`${stops[2]} comes after ${stops[1]}.`;
      return result('Which route follows all the directions?',show(stops),shuffle(bad),`Link each pair of stops, starting with ${stops[0]}. The only order that fits is ${show(stops)}.`,
        13+4*r,(r===1?rules:shuffle(rules)).join(' '));
    }
    if(family==='Applying rules'||family==='Rule exceptions'){
      const names=teams(),cut=int(4,10)*5,high=r>=4,base=int(2,7),needPass=r>=3;
      const records=[];
      for(const loc of [0,1])for(const signed of [0,1])for(const clear of [0,1])for(const days of [cut-base,cut-1,cut,cut+base,cut+base+2]){
        const ok=r===1?(signed&&days<cut):r===2?signed||days<cut:
          r===3?(signed||days<cut)&&clear:
          r===4?(signed||(!loc&&days<cut))&&clear:
          r===5?(signed||(!loc&&days<cut))&&(!loc||clear):
          (signed||(!loc&&days<cut))&&(!(loc||days>=cut)||clear);
        records.push({ok,values:[...(high?[loc?'Away':'Local']:[]),days,signed?'Yes':'No',...(needPass?[clear?'Yes':'No']:[])]});
      }
      const legal=pick(records.filter(o=>o.ok)),invalid=shuffle([...new Set(records.filter(o=>!o.ok).map(o=>JSON.stringify(o.values)))].map(s=>JSON.parse(s)));
      const rows=shuffle([legal.values,...invalid.slice(0,size-1)]),key=names[rows.indexOf(legal.values)];
      const rule=[
        `A trip must be signed and under ${cut} days.`,
        `A trip must be signed or under ${cut} days, or both.`,
        `A trip must be signed or under ${cut} days. Every trip needs review too.`,
        `A signature is required unless a trip is local and under ${cut} days. Every trip needs review.`,
        `A signature is required unless a trip is local and under ${cut} days. Only away trips require review.`,
        `A signature is required unless a trip is local and under ${cut} days. Every away trip and every trip of at least ${cut} days needs review.`
      ][r-1];
      return grid(result(rule+' Which trip qualifies?',key,names,
        `${key} fits. Check the signature and duration first. Under ${cut} means at most ${cut-1} days.${needPass?' Check all required reviews separately.':''}`,15+5*r),
        [['Trip',...(high?['Site']:[]),'Days','Signed',...(needPass?['Reviewed']:[])],...rows.map((row,i)=>[names[i],...row])]);
    }
    if(family==='Fair comparison'||family==='Causal evidence'){
      const fields=shuffle([['Floor','Tile','Wood'],['Noise','Quiet','Loud'],['Light','Dim','Bright'],['Maze','Short','Long'],['Food','Seed','Nuts'],['Cue','Tone','Flash']]).slice(0,Math.min(5,size-1));
      const focus=int(0,fields.length-1),target=fields[focus][0].toLowerCase();
      const base=fields.map(()=>int(1,2)),names=teams();
      const changes=[...fields.keys()].map(i=>[i]);
      if(changes.length<size)changes.push([0,1,2]);
      if(r>=4){
        for(let i=0;i<changes.length;i++)if(i!==focus&&!changes[i].includes(focus)&&int(0,1))changes[i].push(focus);
      }
      const rows=shuffle(changes),key=names[rows.indexOf(changes[focus])];
      const config=xs=>fields.map((v,i)=>v[xs.includes(i)?3-base[i]:base[i]]);
      const effect=fields[focus];
      return grid(result(`Compare another maze trial with the baseline. To isolate the effect of ${target}, which trial changes only that factor?`,
        key,names,`${key} switches ${target} from ${effect[base[focus]]} to ${effect[3-base[focus]]}. All other listed conditions match the baseline.`,
        13+4*r),[['Trial',...fields.map(v=>v[0])],['Base',...config([])],...rows.map((xs,i)=>[names[i],...config(xs)])]);
    }
    if(family==='Duplicate detection'){
      const names=teams(),base=int(2,7),fees=names.map(()=>int(2,6+r)*base),copies=names.map((_,i)=>i<1?2:i===1?1:int(1,2));
      const included=names.map((_,i)=>r<4||i!==2);
      if(r>=3)fees[1]=fees[0];
      let rows=names.flatMap((label,i)=>seq(copies[i],()=>[label,fees[i],...(r>=4?[included[i]?'Yes':'No']:[])]));
      // Each row is one partial delivery of its order.
      const total=fees.reduce((s,x,i)=>s+(included[i]?x:0),0);
      const sum=fees.reduce((s,x,i)=>s+(included[i]?x*copies[i]:0),0);
      const rebate=r===6?base:0,orders=fees.filter((_,i)=>included[i]).length;
      const key=total-rebate*orders;
      return grid(number(`Every delivery row repeats the full order price. Count each ${r>=4?'paid ':''}order once by ID.${rebate?' Deduct $'+rebate+' for each paid order.':''} What is the total in dollars?`,
        key,[sum,total-fees[1],total,total+fees[2],key-base,key+base,sum-rebate*orders],
        `Use one row per ${r>=4?'paid ':''}ID. The prices give ${fees.filter((_,i)=>included[i]).join(' + ')} = ${total}.${rebate?' Subtract '+orders+' × '+rebate+' to get '+key+'.':''}`,18+5*r),
        [['Order ID','Full price',...(r>=4?['Paid']:[])],...(r>1?shuffle(rows):rows)]);
    }
    if(family==='Decision under uncertainty'){
      const names=teams(),n=r<=2?2:r<=5?3:4;
      const best=seq(n,()=>int(12,20)*5);
      // Every plan has a distinct worst shortfall. Each column has a zero,
      // hence its maximum is exactly the specified reference score.
      const worst=shuffle(seq(size,i=>i+1+int(0,3)*size));
      const rows=names.map((name,i)=>{
        const peak=i%n;
        return [name,...best.map((max,j)=>max-(j===peak?worst[i]:j===(peak+1)%n?0:int(0,worst[i]-1)))];
      });
      let key,why,prompt;
      if(r<3){
        const col=int(0,n-1);
        const vals=rows.map(row=>row[col+1]),target=Math.min(...vals);
        key=names[vals.indexOf(target)];
        for(let i=0;i<size;i++)if(names[i]!==key&&rows[i][col+1]===target)rows[i][col+1]++;
        prompt=`In case ${col+1}, which plan scored the fewest points?`;
        why=`Read only the column for case ${col+1}. ${key} scored ${target}, below every other plan.`;
      }else{
        const winner=worst.indexOf(Math.min(...worst));key=names[winner];
        prompt='In each case, a plan falls short by the best score in that column minus its own score. Which plan has the smallest worst shortfall?';
        why=`The column highs are ${serial(best)}. ${key} falls short by ${serial(best.map((x,j)=>x-rows[winner][1+j]))}. Its largest gap, ${worst[winner]}, is the smallest of all plans.`;
      }
      return grid(result(prompt,key,names,why,r<3?15:30+5*r),[['Plan',...seq(n,i=>'Case '+(i+1))],...rows]);
    }
    if(family==='Resource allocation'){
      const costA=int(2,5),costB=costA+int(1,4),priceA=costA+int(2,7),priceB=priceA+int(2,7);
      const n=size+int(0,3),maxB=int(1,size-1),minB=r>=4?int(0,maxB-1):0;
      const limit=(n-maxB)*costA+maxB*costB;
      const labor=(n-minB)*costB+minB*costA;
      const combo=k=>`${n-k} X + ${k} Y`;
      const budget=r>=4?`${limit} coins and ${labor} hours`:`${limit} coins`;
      const prompt=`You have ${budget}. Build exactly ${n} machines. Which mix earns the most points within budget?`;
      return grid(result(prompt,combo(maxB),seq(size,combo),
        `Y earns more points, so use as many Y machines as possible. ${combo(maxB)} uses exactly ${limit} coins${r>=4?' and '+((n-maxB)*costB+maxB*costA)+' hours':''}. Another Y would cost too much.`,20+5*r),
        [['Type','Coins',...(r>=4?['Hours']:[]),'Points'],['X',costA,...(r>=4?[costB]:[]),priceA],['Y',costB,...(r>=4?[costA]:[]),priceB]]);
    }


    if(family==='Ordering'){
      const names=shuffle(['Amber','Blue','Coral','Gold','Green','Indigo','Lime','Pink','Red','Silver','Violet','White']).slice(0,size);
      const pos=r===1?pick([0,size-1]):r===6?pick([0,1,4,5]):r>=4?int(2,size-2):int(1,size-2);
      const reverse=r>=4&&int(0,1)===1;
      const statements=[];
      for(let i=0;i<size-1;i++){
        const a=names[i],b=names[i+1];
        if(r>=4&&i===1)continue;
        if(r===6&&i===3)continue;
        statements.push(r>1&&int(0,1)?`${b} finishes after ${a}.`:`${a} finishes before ${b}.`);
      }
      // Two chains split by a removed link. A fixed place for the last runner in
      // each left block consumes every earlier slot and forces the next block.
      if(r===4||r===5)statements.push(`${names[1]} finishes second.`);
      if(r===6){
        // Force two disjoint adjacent pairs around a known middle pair.
        statements.length=0;
        statements.push(`${names[1]} finishes right after ${names[0]}.`,`${names[5]} finishes right after ${names[4]}.`,
          `${names[2]} finishes third.`,`${names[3]} finishes right after ${names[2]}.`,`${names[0]} finishes before ${names[4]}.`);
      }
      const clue=(r===1?statements:shuffle(statements)).join(' ');
      return result(`${size} mice race without ties. Who finishes ${ords[reverse?size-1-pos:pos]}${reverse?' from the end':''}?`,
        names[pos],names,`${r===6?'Fill slots 3 and 4 first. Keep the two other pairs together. ':r>=4?'The second finisher has exactly one runner ahead. ':''}From first to last, the mice are ${serial(names)}. The requested runner is ${names[pos]}.`,
        [18,23,31,35,41,55][r-1],clue);
    }

    if(family==='Conditional logic'){
      const words=shuffle(['moon','star','bell','flag','leaf','key','fish','crown','heart','sun','shell','kite']).slice(0,6);
      const [a,b,c,d,e,f]=words;
      const needs=(x,y)=>`A ${x} requires a ${y}.`;
      const forbid=(x,y)=>`A ${x} and a ${y} cannot appear together.`;
      const absent=x=>`No ${x}`;
      const pair=(x,y)=>`A ${x} requires a ${y} or a ${d}, possibly both.`;
      let rules,known,key,choices,why;
      if(r===1){
        rules=[needs(a,b),needs(c,a)];known=`has a ${a}`;key=b;
        choices=[c,d,e,f];why=`A ${a} requires a ${b}. The rule about a ${c} only works in the other direction.`;
      }else if(r===2){
        rules=[needs(a,b),needs(b,c),needs(d,c)];known=`has a ${a}`;key=c;
        choices=[d,e,f,absent(b)];why=`Follow the requirements. The ${a} forces a ${b}, which in turn forces a ${c}.`;
      }else if(r===3){
        rules=[needs(a,b),needs(b,c),needs(c,d),needs(e,d)];known=`has no ${c}`;key=absent(a);
        choices=[a,d,absent(d),absent(e),f];why=`Every ${a} needs a ${b}, and every ${b} needs a ${c}. Without a ${c}, the card cannot carry a ${a}.`;
      }else if(r===4){
        rules=[pair(a,b),forbid(d,c),needs(b,e)];known=`has a ${a} and a ${c}`;key=e;
        choices=[f,d,absent(b),absent(f),absent(e)];why=`The ${c} rules out a ${d}. That leaves a ${b} as the only way to satisfy the ${a}, so a ${e} is required.`;
      }else if(r===5){
        rules=[pair(a,b),needs(b,e),needs(d,e),needs(c,f)];known=`has no ${e}`;key=absent(a);
        choices=[absent(c),absent(f),c,f,a];why=`Without a ${e}, both the ${b} and the ${d} are impossible. A ${a} would need at least one of those two symbols.`;
      }else{
        rules=[pair(a,b),needs(b,e),forbid(e,f),needs(d,c),needs(c,f)];known=`has a ${a} and no ${e}`;key=f;
        choices=[absent(f),b,absent(c),absent(d),absent(a)];why=`No ${e} rules out a ${b}. The ${a} now forces a ${d}. The ${d} requires a ${c}, which requires a ${f}.`;
      }
      return result(`A card ${known}. Which statement about it must be true?`,key[0]==='N'?key:'Has a '+key,
        choices.map(x=>x[0]==='N'?x:'Has a '+x),why,[16,21,28,36,43,50][r-1],shuffle(rules).join(' '));
    }

    if(family==='Analogies'){
      const pool=r===1?[0,1,2]:r===2?[0,1,2,3,4,5]:r===3?[3,4,5,6,7,8]:r===4?[4,5,6,7,8,9]:r===5?[3,4,5,6,7,8,9]:[5,6,7,8,9];
      const k=pick(pool),relation=links[k];
      const [ref,match,...rest]=shuffle(relation.pairs);
      const show=p=>p.join(' → ');
      if(r<4){
        const reverse=r===3||r===2&&int(0,1)===1;
        const hole=reverse?0:1;
        const target=match.slice();target[hole]='?';
        return result('Which word completes the second pair in the same way?',match[hole],rest.map(p=>p[hole]),
          `Each pair links ${relation.rule}. The second pair is ${show(match)}.`,[13,16,21][r-1],
          `${show(ref)}     /     ${show(target)}`);
      }
      const wrongs=shuffle(links.filter((_,i)=>i!==k)).map(x=>show(pick(x.pairs)));
      if(r>=5)wrongs.unshift(show(rest[0].slice().reverse()));
      if(r===6)wrongs.unshift(show([rest[1][0],rest[2][1]]));
      return result('Which pair has the same relationship, in the same direction?',show(match),wrongs,
        `The link goes from ${relation.rule}. That describes both ${show(ref)} and ${show(match)}.`,[0,0,0,24,28,35][r-1],show(ref));
    }

    if(family==='Constraint elimination'){
      const count=r<=2?2:3;
      const labels=shuffle([...'ABCDEFGHJKLMNPQRSTUVXYZ']).slice(0,r<3?5:r===3?6:7).sort();
      const [a,b,c,d,e,f,g]=shuffle(labels);
      const good=count===2?[a,b]:[a,b,c];
      const rules=[
        [`Choosing ${a} requires ${b}.`,xs=>!xs.includes(a)||xs.includes(b)],
        [`${b} and ${d} cannot both go.`,xs=>!xs.includes(b)||!xs.includes(d)]
      ];
      if(r>=2)rules.push([`Choose exactly one of ${a} and ${e}.`,xs=>xs.includes(a)!==xs.includes(e)]);
      if(r>=3)rules.push([`Choosing ${c} rules out ${f}.`,xs=>!xs.includes(c)||!xs.includes(f)]);
      if(r>=4)rules.push([`Choose at least one of ${c} and ${g}.`,xs=>xs.includes(c)||xs.includes(g)]);
      if(r>=5)rules.push([`Either both ${b} and ${c} go or neither does.`,xs=>xs.includes(b)===xs.includes(c)]);
      if(r>=6)rules.push([`If ${g} goes, ${d} must stay.`,xs=>!xs.includes(g)||!xs.includes(d)]);
      const combos=[];
      function add(sofar,i){
        if(sofar.length===count){combos.push(sofar);return;}
        for(let k=i;k<labels.length;k++)add([...sofar,labels[k]],k+1);
      }
      add([],0);
      const fails=xs=>rules.filter(([,ok])=>!ok(xs));
      const wrong=shuffle(combos.filter(xs=>fails(xs).length)).sort((x,y)=>fails(x).length-fails(y).length);
      const key=good.slice().sort().join(' + ');
      return result(`Choose exactly ${count} tags. Which listed set meets every rule?`,key,wrong.map(z=>z.join(' + ')),
        `Check each requirement against the listed sets. ${key} includes ${a} with ${b} and leaves out ${d}.${r>=2?' It has '+a+' without '+e+'.':''}${r>=3?' It includes '+c+' without '+f+'.':''}${r>=4?' The '+c+' satisfies the at-least-one rule without '+g+'.':''}`,
        [16,22,29,35,45,53][r-1],shuffle(rules).map(z=>z[0]).join(' '));
    }


    if(family==='Number sequences'){
      const a=int(2,9),d=int(2,8),s=int(1,4);
      let xs,why,wrong=[];
      if(r===1){
        const down=int(0,1);
        xs=seq(6,i=>a+d*(down?5-i:i));
        why=`Each step ${down?'subtracts':'adds'} ${d}. ${xs[4]} ${down?'−':'+'} ${d} = ${xs[5]}.`;
        wrong=[xs[4],xs[4]+(down?d:-d),xs[5]+s,xs[5]-s];
      } else if(r===2){
        xs=seq(6,i=>a+i*d+s*i*(i-1)/2);
        why=`The steps grow by ${s} each time, from ${d} to ${d+4*s}. Add ${d+4*s} to ${xs[4]} for ${xs[5]}.`;
        wrong=[xs[4]+d,xs[5]-s,xs[5]+s,xs[4]+s];
      } else if(r===3){
        const t=d+s;
        xs=seq(8,i=>a+s*Math.floor(i/2)+(i%2)*t);
        why=`Alternate adding ${t} and subtracting ${d}. The next step adds ${t} to ${xs[6]} for ${xs[7]}.`;
        wrong=[xs[6]-d,xs[6]+d,xs[6]+s,xs[5],xs[7]+d];
      } else if(r===4){
        const start=10*d+int(10,25);
        xs=seq(8,i=>i%2?start-d*Math.floor(i/2):a*2**(i/2));
        why=`Read every other term. One sequence doubles from ${a}. The other starts at ${start} and drops by ${d}. Its next term is ${xs[5]} − ${d} = ${xs[7]}.`;
        wrong=[2*xs[6],xs[6]-d,xs[5]+d,xs[5]-d*2,xs[6]+d];
      } else if(r===5){
        xs=[a+d+s];
        for(let i=0;i<5;i++)xs.push(2*xs[i]-(d+i*s));
        why=`Double each term and subtract ${d}, then ${d+s}, increasing that subtraction by ${s} each step. Finally, 2 × ${xs[4]} − ${d+4*s} = ${xs[5]}.`;
        wrong=[xs[4]*2,xs[5]-s,xs[5]+s,xs[4]*2-d,xs[5]+d];
      } else {
        const sign=int(0,1)?1:-1;
        xs=[a+d+s+4];
        for(let i=0;i<6;i++)xs.push(i%2?xs[i]-d-s*Math.floor(i/2):2*xs[i]+sign*a);
        why=`Alternate two operations. First double and ${sign===1?'add':'subtract'} ${a}. Then subtract a growing amount (${d}, ${d+s}, ${d+2*s}). The next term is ${xs[5]} − ${d+2*s} = ${xs[6]}.`;
        wrong=[xs[5]-d,xs[5]-d-s,xs[5]-d-3*s,xs[5]-a,xs[5]+d,xs[5]-2*d];
      }
      const key=xs.pop();
      return number('Which number comes next?',key,wrong,why,[12,18,22,32,40,48][r-1],xs.concat('?').join('   '));
    }
    if(family==='Ratios'){
      const x=int(2,5),y=int(x+1,9),k=int(3,10),total=(x+y)*k;
      const [left,right]=pick([['red','blue'],['brass','silver'],['round','square'],['black','white']]);
      const item=pick(['tiles','tokens','buttons','beads']);
      if(r===1)return number(`A box holds ${k} ${left} ${item}. It has ${x} times as many ${right} ${item}. How many are ${right}?`,x*k,[x+k,x*(k+1),x*(k-1),k*(x+1)],`Each of the ${k} ${left} ${item} stands for ${x} ${right} ones. ${k} × ${x} = ${k*x}.`,13);
      if(r===2)return number(`There are ${y} ${right} ${item} for every ${x} ${left} ones. How many are ${right} if there are ${x*k} ${left}?`,y*k,[x*k,x*y,total,k+y,k*x+y],
        `Divide ${x*k} by ${x} to get ${k} groups. Each group holds ${y} ${right} ${item}, so there are ${k*y}.`,20);
      if(r===3)return number(`The ${total} ${item} are either ${left} or ${right}. For every ${x} ${left} ones there are ${y} ${right} ones. How many are ${left}?`,x*k,[y*k,x*y,total-x,k*y+x,k],
        `One group has ${x+y} ${item}. There are ${total} ÷ ${x+y} = ${k} groups, each with ${x} ${left} ones. That gives ${x*k}.`,24);
      if(r===4){
        const pct=pick([10,15,20,25,30,35,40,45,60]),start=20*int(3,14),end=start*(100-pct)/100;
        return number(`A batch of ${item} shrank by ${pct}% after inspection. It now has ${end} ${item}. How many did it have at first?`,
          start,[end+pct,Math.round(end*(100+pct)/100),start+start*pct/100,start-10,start+10,start+20],`The remaining ${end} ${item} represent ${100-pct}% of the original. ${end} × 100 ÷ ${100-pct} = ${start}.`,30);
      }
      if(r===5){
        const add=(y-x)*k;
        return number(`A bag holds only ${left} and ${right} ${item} in the ratio ${x} to ${y}. Adding ${add} ${left} ${item} makes the counts equal. How many were in the bag originally?`,total,
          [x*k,y*k,total+add,total-add,add*(x+y),2*add,total+k],`The gap is ${y-x} ratio parts and equals ${add}. One part is ${k}. The original ${x+y} parts total ${total}.`,39);
      }
      const p=int(2,4),q=p+int(1,3),count=int(2,6),final=p*q*count,add=(q-p)*count;
      return number(`A jar contains only ${left} and ${right} ${item}. Add ${add} ${left} ones and 1/${p} of all ${item} are ${left}. Instead add ${add} ${right} ones to the original jar and 1/${q} are ${left}. How many ${item} were in the original jar?`,
        final-add,[final,final+add,final/p,final/q,add*p*q,final-2*add,final/q+add],`Both trials end at the same total. The change in ${left} count is ${add}, equal to 1/${p} − 1/${q} = ${q-p}/${p*q} of the final total. This gives ${final} after adding and ${final-add} before.`,60);
    }
    if(family==='Weighted totals'){
      const m=int(10,23),p=int(1,5),q=int(2,5),k=int(2,5);
      if(r===1){
        const scores=shuffle([m-p,m+p,m]);
        return number(`Three mice score ${serial(scores)} points. What is their average score?`,m,[m+p,m-p,3*m,p+m+1],`Add to get ${3*m} points. Divide by 3 to get ${m}.`,13);
      }
      if(r===2){
        const mean=m+q;
        return number(`Four games average ${mean} points. Three scores are ${m-p}, ${m+p} and ${m}. What is the other score?`,m+4*q,[m,m+q,m+2*q,4*mean,4*q,3*m],
          `The total must be 4 × ${mean} = ${4*mean}. The known scores add to ${3*m}, leaving ${m+4*q}.`,20);
      }
      if(r===3){
        const high=m+q*(k+1);
        return number(`One team of ${p+1} mice averages ${high} points. Another team of ${(p+1)*k} averages ${m}. What is the average across both teams?`,m+q,
          [high,m,Math.round((m+high)/2),high-q,high+1,m+2*q],`Count the total points first. ${p+1} × ${high} + ${(p+1)*k} × ${m} = ${(p+1)*(1+k)*(m+q)}. Divide by ${(p+1)*(k+1)} mice to get ${m+q}.`,29);
      }
      if(r===4){
        const mean=m+k*q;
        return number(`A team of ${(p+1)*(k+1)} mice averages ${mean} points. After ${p+1} mice leave, the remaining average is ${mean+q}. What was the average of those who left?`,
          m,[mean,mean-q,m+p,m-q,(p+1)*m,q*k],`Originally ${(p+1)*(k+1)*mean} points. The remaining ${(p+1)*k} mice have ${(p+1)*k*(mean+q)}. Divide the missing ${(p+1)*m} points by ${p+1} to get ${m}.`,36);
      }
      if(r===5){
        const n=k*(p+1), joined=m+q*(k+1);
        return number(`The average score is ${m}. Then ${p+1} mice with an average of ${joined} join and raise the overall average to ${m+q}. How many mice played before they joined?`,n,
          [n+p+1,joined-m,k,n-q,n+q,k+p,k*(p+2)],`The newcomers add ${p+1} × (${joined} − ${m+q}) = ${n*q} points above the new average. Each original player needs ${q} of these points. ${n*q} ÷ ${q} = ${n}.`,47);
      }
      const n=int(7,14),gone=m+p,join=m+p+n*q,after=m+q;
      return number(`A team averages ${m} points. A mouse who scored ${gone} leaves. A new mouse who scored ${join} takes that place, raising the average to ${after}. What was the total score of the players who stayed?`,n*m-gone,
        [n*m,n*after,n*m+gone,(n-1)*after,(n-1)*m,n*m-join,n*after-gone],`The change of ${join-gone} points raised the mean by ${q}, so there were ${n} players. The original total was ${n*m}. Subtract the departing score of ${gone} to get ${n*m-gone}.`,52);
    }
    if(family==='Combined rates'){
      const a=int(3,9),b=int(2,7),t=int(2,6),u=int(3,8),both=a+b;
      const unit=pick(['labels','tickets','tags','cards']);
      if(r===1)return number(`A printer makes ${a} ${unit} each minute. How many in ${t} minutes?`,a*t,[a+t,a*t+a,a*t-t,a*t-1],`At a steady rate, multiply ${a} by ${t} for ${a*t} ${unit}.`,12);
      if(r===2)return number(`A printer makes ${a*t} ${unit} in ${t} minutes at a steady rate. How many in ${t+u} minutes?`,a*(t+u),[a*u,a*(t+u-1),a*t+u,a*t*(t+u),both*t],
        `The printer makes ${a*t} ÷ ${t} = ${a} per minute. ${a} × ${t+u} = ${a*(t+u)}.`,17);
      if(r===3)return number(`Printer A makes ${a} ${unit} per minute. Printer B makes ${b} per minute. How many minutes will they need together to make ${both*u} ${unit}?`,u,
        [both,u+t,both+u,Math.ceil(both*u/a),Math.ceil(both*u/b)],`Together they make ${both} per minute. ${both*u} ÷ ${both} = ${u} minutes.`,22);
      const rem=u*b;
      if(r===4)return number(`A makes ${a} ${unit} a minute and B makes ${b}. Both run for ${t} minutes, then A stops. How many more minutes must B run to reach ${t*both+rem} ${unit} in total?`,u,
        [t,t+u,rem,Math.ceil(rem/a),Math.ceil((t*both+rem)/both),u+1],`The printers finish ${t} × ${both} = ${t*both} together. B needs ${rem} ÷ ${b} = ${u} more minutes.`,29);
      if(r===5)return number(`A prints ${a} ${unit} each minute, B prints ${b}. Both start together. A stops early, but B keeps printing for the full ${t+u} minutes. At that point they have made ${t*both+rem} ${unit}. How many minutes did A run?`,t,
        [u,t+u,Math.ceil((t*both+rem)/both),t+1,t+2,Math.ceil(rem/a)],`B made ${b*(t+u)}. That leaves ${a*t} from A. At ${a} each minute, A ran for ${t} minutes.`,35);
      const lead=int(2,6),leak=int(1,Math.min(a,b)-1);
      const fill=lead*(a-leak)+t*(both-leak)+u*(b-leak);
      return number(`An empty tank leaks ${leak} L per minute as it fills. Pump A adds ${a} L per minute and B adds ${b}. A runs alone for ${lead} minutes, then both run for ${t}. A stops. How many more minutes until the tank holds ${fill} L?`,u,
        [t,lead,u+t,lead+t+u,Math.ceil(u*(b-leak)/b),u+1,u-1],`Net flow is ${a-leak}, then ${both-leak}, then ${b-leak} L per minute. The first two stages supply ${fill-u*(b-leak)} L. The final ${u*(b-leak)} L take ${u} minutes.`,50);
    }


    if(family==='Reading schedules'){
      const depart=int(6,11)*60+int(1,11)*5,duration=int(4,13)*5,walk=int(2,6)*5,prep=int(2,4)*5;
      const earliest=depart+duration;
      const timeOptions=(prompt,key,distractors,explanation,secs)=>{
        const wrong=[...new Set([...shuffle(distractors),...shuffle([-20,-15,-10,-5,5,10,15,20]).map(v=>key+v)])].filter(x=>x!==key).map(times);
        return result(prompt,times(key),wrong,explanation,secs,'Use the 24-hour clock.');
      };
      if(r===1)return timeOptions(`A race starts at ${times(depart)} and lasts ${duration} minutes. When does it finish?`,earliest,[depart,earliest+5,earliest-10,earliest+10],
        `Add ${duration} minutes to ${times(depart)}. Every 60 minutes counts as an hour, so the finish is at ${times(earliest)}.`,14);
      if(r===2||r===3){
        const finish=earliest+walk+prep;
        const worked=duration+walk+(r===2?prep:0);
        return number(`A shift runs from ${times(depart)} to ${times(finish)}.${r===3?' One '+prep+'-minute break is unpaid.':''} How many paid minutes are there?`,worked,
          [worked+prep,worked-prep,worked+60,worked-10,worked+10],`From ${times(depart)} to ${times(finish)} is ${finish-depart} minutes.${r===3?' Subtract '+prep+' minutes for the break.':''} That gives ${worked} paid minutes.`,r===2?20:26);
      }
      if(r===4)return timeOptions(`Be at the gate by ${times(earliest+walk+prep)}. Allow ${walk} minutes to walk, ${duration} to ride a shuttle and ${prep} for the final walk. With no waiting, when can you leave at the latest?`,depart,
        [depart+walk,depart+duration,depart+prep,depart-prep,depart-walk,earliest+walk],`The trip takes ${walk+duration+prep} minutes. Count back from ${times(earliest+walk+prep)} to get ${times(depart)}.`,28);
      const interval=pick([10,15,20,25]),loops=int(2,5),slack=int(1,interval-1);
      const bus=depart+loops*interval,deadline=bus+duration+prep+slack;
      const prompt=`Shuttles start at ${times(depart)} and leave every ${interval} minutes. Each ride takes ${duration} minutes, then you walk ${prep} minutes. Arrive by ${times(deadline)}.`;
      if(r===5)return timeOptions(prompt+' What is the last shuttle you can take?',bus,
        [bus-interval,bus+interval,bus+slack,bus+2*interval,depart,bus-2*interval],`You must board by ${times(bus+slack)}. After ${loops} intervals the shuttle leaves at ${times(bus)}. The next one is too late.`,37);
      return timeOptions(prompt+` It takes ${walk} minutes to reach the stop, and you must be there 3 minutes before departure. When can you leave home at the latest?`,bus-walk-3,
        [bus-walk,bus-walk+slack-3,bus-3,bus-walk-3+interval,bus-walk-3-interval,bus],`Subtract the ride and final walk to get a departure deadline of ${times(bus+slack)}. Use the ${times(bus)} shuttle. Count back ${walk+3} minutes for the first walk and early arrival, giving ${times(bus-walk-3)}.`,50);
    }

    if(family==='Packing'){
      const pack=int(4,10),k=int(3,9),extra=int(1,pack-1),n=pack*k+extra;
      const unit=pick(['batteries','vials','tiles','gears','samples']);
      if(r===1)return number(`Each box holds ${pack} ${unit}. How many full boxes can you fill with ${n} ${unit}?`,k,[k+1,k+2,k-1,extra],
        `${n} ÷ ${pack} gives ${k} full boxes with ${extra} left over.`,12);
      if(r===2)return number(`Each box can hold up to ${pack} ${unit}. How many boxes do you need at minimum to store all ${n}?`,k+1,[k,k+2,k-1,extra],
        `${k} boxes hold ${k*pack} ${unit}. You need one more box for the remaining ${extra}, for ${k+1} in total.`,17);
      const remove=int(4,12),add=int(2,9);
      if(r===3){
        const cap=n+add+extra;
        return number(`A van carries ${n} ${unit} and holds ${cap}. Unload ${remove} and load ${add}. How many more will fit?`,
          cap-n+remove-add,[cap-n,cap-n+remove,n-remove+add,cap-n+add,n+remove-add,cap-n+add+remove],
          `The new load is ${n} − ${remove} + ${add} = ${n-remove+add}. Subtract from ${cap} for ${cap-n+remove-add} spaces.`,23);
      }
      const per=int(2,5),slots=int(2,5);
      if(r===4){
        const teams=int(2,6);
        return number(`Each of ${teams} teams has ${n} ${unit}. A case holds ${pack}. Different teams cannot share cases. What is the minimum number of cases?`,teams*(k+1),
          [Math.ceil(teams*n/pack),teams*k,k+1,k*teams+extra,teams*(k+1)+1],`Each team needs ${k} full cases and another for ${extra} left over. ${teams} × ${k+1} = ${teams*(k+1)} cases.`,28);
      }
      if(r===5){
        const kits=(n-remove)*per-add,boxes=Math.ceil(kits/pack);
        return number(`You need ${n} kits. You already have ${remove} complete kits plus ${add} loose ${unit}. Every kit uses ${per} ${unit}. How many more packs of ${pack} ${unit} must you buy at minimum?`,
          boxes,[boxes-1,boxes+1,Math.ceil(per*n/pack),Math.ceil(per*(n-remove)/pack),Math.ceil((n-remove-add)*per/pack)],
          `Make ${n-remove} more kits. They use ${per*(n-remove)} ${unit}. After the loose ones, you need ${kits}. Round ${kits} ÷ ${pack} up to ${boxes} packs.`,35);
      }
      const teams=int(3,7),boxes=teams*(k+1),vans=Math.ceil(boxes/slots);
      return number(`Each of ${teams} labs ships ${n} ${unit}. A crate holds ${pack} and cannot mix labs. A cart carries ${slots} crates, even from different labs. What is the fewest carts for one trip?`,vans,
        [Math.ceil(teams*n/pack/slots),Math.floor(boxes/slots),teams*Math.ceil((k+1)/slots),vans-1,vans+1,Math.ceil(teams*k/slots)],
        `Each lab needs ${k+1} crates, including one partial crate. ${teams} labs need ${boxes} crates. Round ${boxes} ÷ ${slots} up to ${vans} carts.`,42);
    }

    if(family==='Code matching'){
      const letters=shuffle([...'ABCDEFGHJKLMNPQRSTUVWXYZ']).slice(0,3).join('');
      const digits=shuffle([...'1234567890']).slice(0,r<3?4:r<5?6:8);
      const n=digits.length/2;
      const a=digits.slice(0,n).join(''),b=digits.slice(n).join('');
      const rev=x=>[...x].reverse().join('');
      const prefix=r<=2?letters.slice(0,2):letters;
      const keyParts=[r>=5?rev(prefix):prefix,r===3?b:r>=4?rev(b):a,r===3?a:r>=6?rev(a):r>=4?a:b];
      const show=xs=>xs.join('-');
      const key=show(keyParts);
      let rule='Find the exact copy.';
      if(r===3)rule='Swap the two number groups.';
      if(r>=4)rule='Swap the two number groups. Then reverse the digits in '+(r===6?'both number groups.':'the new first number group.');
      if(r>=5)rule+=' Reverse the letters too.';
      const decoys=[];
      for(let i=0;i<3;i++){
        const parts=keyParts.slice();parts[i]=rev(parts[i]);decoys.push(show(parts));
        if(parts[i].length>2){
          parts[i]=keyParts[i].slice(1)+keyParts[i][0];decoys.push(show(parts));
        }
      }
      decoys.push(show([keyParts[0],keyParts[2],keyParts[1]]));
      const flat=[...key];[flat[prefix.length+1],flat[prefix.length+2+n]]=[flat[prefix.length+2+n],flat[prefix.length+1]];decoys.push(flat.join(''));
      const input=[prefix,a,b].join('-');
      if(r===1)decoys.push(input.replace(a,'XX'),input.replace(b,'XX'));
      if(r>=3)decoys.push(input);
      return result(rule+' Which label is correct?',key,shuffle(decoys),
        r<3?`Compare one group at a time. All three groups must match ${input}.`:`After swapping, the number groups are ${b} and ${a}. ${r>=4?'Reversing the required parts gives ':'The final label is '}${key}.`,
        [10,12,17,24,29,35][r-1],input);
    }
    if(family==='Comparing prices'){
      const count=int(3,10),a=int(3,9),b=int(2,8),fee=int(2,7);
      const item=pick(['coils','gears','batteries','clips']);
      if(r===1)return number(`You have $${a*count+b}. Buy ${count} ${item} for $${a} each. How many dollars remain?`,b,
        [a*count,a*count+b-a,a+b,b+count,b+1],`Pay $${count*a}. Subtract it from $${a*count+b} to leave $${b}.`,13);
      if(r===2)return number(`A pack of ${count} ${item} costs $${a*count}. What do ${count+fee} cost at the same price per item? Give the total in dollars.`,a*(count+fee),
        [a*count+fee,a*fee,a*(count+fee-1),count*fee],`One costs $${a*count} ÷ ${count} = $${a}. Multiply by ${count+fee} for $${a*(count+fee)}.`,18);
      const target=a*count+int(1,a-1),packs=count+1,cost=packs*b;
      if(r===3)return number(`Buy at least ${target} ${item} in packs of ${a} for $${b} per pack. What is the least you can pay in dollars?`,cost,
        [cost-b,cost+b,packs,target*b,target,Math.floor(target*b/a)],`${count} packs give only ${count*a}. Buy ${packs} packs for $${packs*b}.`,24);
      const free=Math.floor(packs/3),pay=packs-free;
      if(r===4)return number(`You need at least ${target} ${item}. A pack of ${a} costs $${b}. Every third pack is free. What is the least cost in dollars?`,pay*b,
        [cost,free*b,(pay+1)*b,(pay-1)*b,(packs-1)*b,pay],`Buy ${packs} packs. ${free} are free, so pay for ${pay} at $${b} each, or $${pay*b}.`,30);
      const deal=pick([10,15,20,25,30,35,40]),price=20*int(2,8);
      const base=price*(100-deal)/100;
      if(r===5)return number(`A machine costs $${price}. Take ${deal}% off the price, then apply a $${fee} coupon. Delivery adds $${fee+b}. How many dollars do you pay?`,base+b,
        [base,price+b,base-fee,base+fee+b,base+2*fee+b,base-b],`The discount leaves $${base}. Subtract $${fee} and add $${fee+b} for a final $${base+b}.`,37);
      const after=base*5,final=after*4/5;
      return number(`A seller takes ${deal}% off a machine and then another 20% off the reduced price. With a $${fee} shipping fee, the bill is $${final+fee}. What was the original price in dollars?`,price*5,
        [after,final,price*5+fee,price*5-fee,Math.round(final*100/(80-deal)),Math.round(after*(100+deal)/100)],
        `Subtract $${fee} shipping to get $${final}. Undo the 20% cut by dividing by 0.8 to get $${after}. Divide by ${(100-deal)/100} to get $${price*5}.`,48);
    }


    if(family==='Missing responses'||family==='Survey evidence'){
      const yes=int(7,30),no=int(4,18),missing=int(3,19),heard=yes+no,n=heard+missing;
      const intro=`Of ${n} mice, ${heard} have voted yes or no. ${yes} voted yes.`;
      if(r===1)return number(intro+' How many mice still need to vote?',missing,[no,yes,n-yes,heard],`Subtract the ${heard} votes from ${n} mice to find ${missing} missing votes.`,13);
      if(r===2)return number(intro+' Once everyone votes, what is the largest possible number of yes votes?',yes+missing,
        [heard,yes,no+missing,missing,n],`All ${missing} missing votes could be yes. That would make ${yes} + ${missing} = ${yes+missing}.`,18);
      if(r===3){
        const max=yes+missing;
        const range=(low,high)=>low+' to '+high;
        return result(intro+' Once everyone votes, what is the narrowest possible range of yes totals?',range(yes,max),
          [range(yes,n),range(0,max),range(yes+1,max),range(yes,max-1),range(yes,heard)],
          `At least ${yes} votes are yes. If all ${missing} remaining votes are yes, the total becomes ${max}. Both bounds can occur.`,24);
      }
      if(r===4){
        const min=int(1,missing-1),max=int(min,missing);
        return number(intro+` Between ${min} and ${max} of the remaining mice will vote no, endpoints included. What is the smallest possible final yes count?`,
          yes+missing-max,[yes+missing-min,yes+max,yes+missing,yes,missing-max,no+max,n-max],
          `A low yes count needs as many no votes as possible. Of ${missing} missing, at most ${max} can vote no. That leaves at least ${missing-max} more yes votes, for ${yes+missing-max} in total.`,32);
      }
      if(r===5){
        const common=int(2,8),a=yes+common,b=no+common,total=yes+no+common;
        return number(`In a group of ${total} mice, ${a} picked fruit and ${b} picked nuts. Mice may pick both or neither. What is the smallest number that must have picked both?`,
          common,[Math.abs(a-b),Math.min(a,b),yes,no,common+1,common-1,0],`There are ${a+b} choices for ${total} mice. At least ${common} choices must overlap. This minimum occurs when everyone chose at least one food.`,39);
      }
      const both=int(3,12),neither=int(2,10),first=yes+both,second=no+both,all=yes+no+both+neither;
      return number(`Of ${all} mice, ${first} solved puzzle A, ${second} solved B, and ${neither} solved neither. How many solved exactly one puzzle?`,yes+no,
        [all-neither,both,first+second,all-both,first-both,second-both,first+second-both],
        `At least one puzzle was solved by ${all-neither} mice. Adding the two solve counts gives ${first+second}, which double-counts ${both} mice. Remove those ${both} from the union to leave ${yes+no} who solved just one.`,48);
    }
    if(family==='Combined percentages'){
      const k=int(2,7),p=5*int(4,14),t=int(1,3)*5;
      const n=20*k,hits=p*k/5;
      if(r===1)return number(`A team solved ${hits} of ${n} puzzles. What percentage did it solve?`,p,
        [100-p,p+10,p-10,hits,p+5],`Divide ${hits} by ${n} and multiply by 100 to get ${p}%.`,16,'','%',100);
      if(r===2)return number(`A sensor found ${hits} real faults and raised ${n-hits} false alarms. Another ${k+1} faults went undetected. What percentage of the alarms were real faults?`,
        p,[100-p,p+10,p-10,hits,p+5],`Use all alarms as the denominator. ${hits} ÷ (${hits} + ${n-hits}) = ${p}%. Undetected faults made no alarm.`,24,'','%',100);
      const a=int(2,5),b=int(1,a-1),m=int(1,4),base=int(5,12)*5;
      const left=base+b*m,right=base-a*m;
      const leftHits=a*left,rightHits=b*right;
      if(r===3)return number(`Team A solves ${left}% of ${100*a} trials. Team B solves ${right}% of ${100*b}. What percentage of all trials do they solve?`,
        base,[left,right,Math.round((left+right)/2),100-base,base+1,base-1],`A solves ${leftHits} trials and B solves ${rightHits}. Divide the combined ${leftHits+rightHits} by ${100*(a+b)} to get ${base}%.`,34,'','%',100);
      if(r===4)return number(`Of ${100*(a+b)} trials, ${base}% succeeded. The first ${100*a} trials had a ${left}% success rate. What was the success rate among the rest?`,
        right,[base,left,base-1,base+1,100-base,base-a*m+2,right-2],`There were ${leftHits+rightHits} successes. Subtract the first ${leftHits} and divide by the remaining ${100*b} trials for ${right}%.`,39,'','%',100);
      if(r===5){
        const sa=int(35,55),sb=int(35,55),gain=t+int(1,7);
        return number(`Team A improved from ${sa}% to ${sa+gain}%. Team B improved from ${sb}% to ${sb+t}%. By how many percentage points did A’s gain exceed B’s?`,
          gain-t,[gain,t,Math.abs(sa-sb),Math.abs(sa+gain-sb-t),gain+t,gain-t+2,gain-t+1],
          `Subtract each team’s starting percentage from its ending percentage. A gained ${gain} points and B gained ${t}. The gap between gains is ${gain-t} points.`,39);
      }
      return number(`Overall, ${base}% of ${100*(a+b)} trials succeeded. Success rates were ${left}% for type A and ${right}% for type B. Each trial was one type. How many were type A?`,
        a*100,[b*100,(a+b)*50,(a-1)*100,(a+1)*100,(a+b)*100-50,a*100+50,a*100-50],
        `All B trials would yield ${right*(a+b)} successes. The real count is ${base*(a+b)}, or ${(base-right)*(a+b)} more. Each 100 type A trials adds ${left-right} successes in place of type B. That takes ${a} groups of 100, or ${a*100}.`,56);
    }
    if(family==='Parallel scheduling'){
      const a=int(2,8),b=int(2,9),c=int(2,8),d=int(2,7),e=int(1,6),f=int(2,7);
      const over=Math.max(a,b);
      if(r===1)return number(`Two teams start together. Digging takes ${a} hours. Wiring takes ${b} hours. How many hours until both tasks are finished?`,over,[a+b,Math.abs(a-b),over+1,over-1],
        `They work at the same time. Both jobs are done when the longer one ends at hour ${over}.`,12);
      if(r===2)return number(`Digging takes ${a} hours. Wiring takes ${b}. They start together. An inspection of ${c} hours follows both. What is the total time in hours?`,over+c,
        [a+b+c,a+c,b+c,over,a+b,over+c+1],`Both tasks finish by hour ${over}. Add ${c} for inspection to get ${over+c} hours.`,18);
      const pre=`Preparation takes ${a} hours. Then separate teams start assembly (${b} hours) and wiring (${c} hours) together.`;
      if(r===3)return number(pre+` Packing takes ${d} hours after both are done. What is the total in hours?`,a+Math.max(b,c)+d,
        [a+b+c+d,a+b+d,a+c+d,a+Math.max(b,c),a+b+c,b+c+d],`Allow ${a} hours for preparation, ${Math.max(b,c)} for the longer branch, then ${d} to pack. The total is ${a+Math.max(b,c)+d}.`,26);
      const review=r>=5?f:0, pack=r>=5?e:e+1;
      const spec=pre+` Wiring needs ${d} extra hours of tests afterward.`+(review?` Assembly needs ${review} extra hours of checks afterward. Tests and checks can overlap.`:'')+` Packing takes ${pack} hours after all work is done.`;
      const span=Math.max(b+review,c+d),end=a+span+pack;
      if(r===4||r===5)return number(spec+' What is the total in hours?',end,
        [a+b+c+d+review+pack,a+b+review+pack,a+c+d+pack,end-pack,end-a,end-d,end+review+d],`The assembly branch takes ${b+review} hours. The wiring branch takes ${c+d}. Use the longer branch, then add preparation and packing. ${a} + ${span} + ${pack} = ${end} hours.`,r===4?32:42);
      const branch=b+review>c+d?'wiring':'assembly',gap=Math.abs(b+review-c-d);
      return number(spec+` How many hours could the start of ${branch} be delayed without moving the earliest finish?`,gap,
        [b+review,c+d,span,gap+pack,gap+a,gap+1,gap+2,Math.abs(b-c)],`Counting checks and tests, the branches take ${b+review} and ${c+d} hours. The shorter path can start up to ${gap} hours later. Shared preparation and packing do not change that gap.`,51);
    }
    if(family==='Cost threshold'){
      const fee=int(2,9)*10,a=int(1,5),diff=int(2,6),b=a+diff,n=int(4,15),credit=int(2,9);
      if(r===1)return number(`A day pass costs $${fee} plus $${a} per ride. How many dollars do ${n} rides cost in all?`,fee+a*n,
        [fee+n,fee+a,a*n,fee+a*(n-1),fee+a*n+1],`The rides cost ${n} × $${a} = $${a*n}. Add the pass for $${fee+a*n}.`,13);
      if(r===2)return number(`A day pass costs $${fee} plus $${a} per ride. The total is $${fee+a*n}. How many rides were taken?`,n,[a*n,fee,n+a,n+1,n-1],
        `Remove the $${fee} pass. Divide the remaining $${a*n} by $${a} per ride to get ${n}.`,19);
      const start=fee+diff*n;
      if(r===3||r===4){
        const key=r===3?n:n+1;
        return number(`Pass A costs $${start} plus $${a} per ride. B costs $${fee} plus $${b} per ride. ${r===3?'At how many rides do the costs tie?':'What is the first whole number of rides at which A costs less?'}`,
          key,[n,n+1,n-1,n+2,n+3,diff*n,diff,n*2],
          `A starts $${diff*n} higher and saves $${diff} each ride. The costs tie at ${n} rides.${r===4?' A wins on the next ride, number '+key+'.':''}`,r===3?28:34);
      }
      const upfront=fee,limit=n+credit,extra=n+Math.ceil(a*limit/diff);
      const setup=fee+diff*extra-a*limit,breakEven=limit+extra;
      const desc=`A costs $${setup} plus $${a} per ride. B costs $${upfront} for up to ${limit} rides, then $${b} for each extra ride.`;
      const advantage=r===5?1:int(2,7)*diff-int(0,diff-1);
      const key=breakEven+Math.ceil(advantage/diff);
      return number(desc+(r===5?' At what ride count does A first cost less?':` At what ride count is A first at least $${advantage} cheaper?`),
        key,[breakEven,breakEven-1,breakEven+1,n,limit,key+1,key-1,key+diff,breakEven+advantage],
        `At ${limit} rides A costs $${setup+a*limit}, while B costs $${upfront}. A saves $${diff} per extra ride. They tie at ${breakEven} rides. To save at least $${advantage}, add ${key-breakEven} more for ${key} rides.`,r===5?43:58);
    }
  };
})();

;
// training.js
/* Adaptive practice. All estimates are local difficulty controls for the game. */
window.Brain=(()=>{
  'use strict';
  const labels={verbal:'Verbal',matrix:'Matrices',quantity:'Numbers',spatial:'Spatial',practical:'Practical',analysis:'Analytical',tables:'Times tables'};
  const domains=Object.keys(labels);
  const modes=['Easy','Standard','Hard','Expert'];
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const imageDomain=d=>d==='matrix'||d==='spatial';

  const familys=d=>d==='tables'?['Products','Missing factors','Division','Linked products']:imageDomain(d)?
    (typeof window.freshVisualFamilies==='function'?window.freshVisualFamilies(d):window.freshVisualFamilies[d]):window.freshWordFamilies[d];
  const rankFor=(c,l)=>clamp(1+c.difficulty+Math.floor((l-1)/2),1,6);
  function shuffled(xs,random){
    const copy=xs.slice();
    for(let i=copy.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}
    return copy;
  }
  const choose=(xs,r)=>xs[Math.floor(xs.length*r())];
  function weight(xs,fn,r){
    const ww=xs.map(fn),sum=ww.reduce((a,b)=>a+b,0);
    let t=r()*sum;
    return xs.find((_,i)=>(t-=ww[i])<0)||xs.at(-1);
  }
  function newProfile(){return {n:0,wins:0,top:0,best:0,areas:{},skills:{},recent:[],reviews:[],records:{}};}
  function room(){return {asked:0,right:0,quick:0,seconds:0,areas:{},skills:{}};}
  const empty=()=>({n:0,yes:0,avg:0,pace:1,precision:.67,streak:0,last:0});
  function observe(stats,ok,t,par,at){
    stats.n++;stats.yes+=Number(ok);stats.avg+=(t-stats.avg)/stats.n;
    const alpha=stats.n===1?.65:.32;
    stats.precision+=alpha*(Number(ok)-stats.precision);
    if(ok)stats.pace+=alpha*(clamp(t/par,.24,2.6)-stats.pace);
    stats.streak=ok?stats.streak+1:0;stats.last=at;
  }
  function need(s){
    if(!s?.n)return .54;
    return (1-s.precision)*.79+.21*clamp((s.pace-.65)/.85,0,1);
  }
  function record(profile,stats,q,ok,t){
    const p=profile,d=q.domain,k=d+'|'+q.track;
    p.n++;stats.asked++;stats.right+=Number(ok);stats.seconds+=t;
    if(ok&&t<=q.par*.68)stats.quick++;
    for(const group of [p,stats]){
      observe(group.areas[d]??=empty(),ok,t,q.par,p.n);
      observe(group.skills[k]??=empty(),ok,t,q.par,p.n);
    }

    p.recent.push({id:q.id,d,k,sig:q.sig,review:!!q.review});p.recent=p.recent.slice(-75);
    p.reviews=p.reviews.filter(x=>x.k!==k&&p.n-x.at<70);
    if(!ok||t>q.par*1.12)p.reviews.push({d,k,f:q.track,at:p.n,due:p.n+(ok?3:1),miss:!ok});
    return ok&&t<=q.par*.68;
  }
  function fact(qr,c,r,f){
    // A fixed table needs more than five multipliers for the recent-item filter.
    const rank=qr,lim=rank===1&&c.table?8:[0,5,8,10,12,12,12][rank],lo=rank<3?2:rank<5?3:6;
    const pickInt=(a,b)=>a+Math.floor((b-a+1)*r());
    const a=Number(c.table)||pickInt(lo,lim), b=pickInt(lo,lim);
    const p=a*b, block=rank===1?1:rank<4?3:4;
    const valid=familys('tables');
    const family=f&&valid.includes(f)?f:choose(valid.slice(0,block),r);
    let value=p,prompt=a+' × '+b+' = ?',explanation=a+' groups of '+b+' make '+p+'.';
    if(family==='Missing factors'){value=b;prompt=a+' × ? = '+p;explanation=p+' ÷ '+a+' = '+b+'.';}
    if(family==='Division'){value=b;prompt=p+' ÷ '+a+' = ?';explanation=a+' × '+b+' = '+p+'.';}
    if(family==='Linked products'){
      const v=pickInt(2,lim),w=rank<5?1:pickInt(3,lim),extra=v*w;
      value=p+extra;prompt='('+a+' × '+b+') + ('+v+' × '+w+') = ?';
      explanation=a+' × '+b+' = '+p+'. Add '+extra+' to get '+value+'.';
    }else if(rank>=5){
      const off=pickInt(2,lim), left=pickInt(3,lim),x=rank===5?off:off*left, op=rank===5?off:'('+off+' × '+left+')';
      if(family==='Products'){value+=x;prompt=a+' × '+b+' + '+op+' = ?';explanation='Add '+x+' to '+p+' to get '+value+'.';}
      else if(family==='Division'){value+=x;prompt='('+p+' ÷ '+a+') + '+op+' = ?';explanation=p+' ÷ '+a+' = '+b+'. Add '+x+' to get '+value+'.';}
      else{prompt=a+' × ? + '+op+' = '+(p+x);explanation='Subtract '+x+' to leave '+p+'. The missing factor is '+b+'.';}
    }
    const wrong=new Set();
    for(const delta of shuffled([1,-1,2,-2,3,-3,a,-a,b,-b,4,5,6,7],r))if(value+delta>0)wrong.add(value+delta);
    return {domain:'tables',family,id:'T-'+prompt,prompt,options:[value,...[...wrong].slice(0,rank>=3?5:3)].map(String),answer:0,rank,explanation,seconds:[0,8,10,12,15,21,26][rank]};
  }
  function next(profile,cfg,l,stats,exam=null,r=Math.random){
    const p=profile,allowed=cfg.focus,prev=p.recent.at(-1);
    // Alternate due reviews with normal practice so a run of misses cannot
    // monopolize the queue. After each focus has appeared, cap long absences.
    const freshAreas=allowed.filter(d=>!stats.areas[d]);
    const age=d=>p.n-(p.areas[d]?.last||0);
    const overdue=!exam&&!freshAreas.length&&allowed.filter(d=>age(d)>=Math.max(3,2*allowed.length-1))
      .sort((a,b)=>age(b)-age(a))[0];
    const review=!exam&&!overdue&&!prev?.review&&p.reviews.filter(x=>allowed.includes(x.d)&&p.n>=x.due&&x.k!==prev?.k)
      .sort((a,b)=>Number(b.miss)-Number(a.miss)||a.due-b.due)[0];
    let d=exam?.d||overdue||review?.d;
    if(!d){
      const options=(freshAreas.length?freshAreas:allowed).filter(d=>d!==prev?.d);
      d=weight(options.length?options:(freshAreas.length?freshAreas:allowed),x=>{
        const gap=p.areas[x]?p.n-p.areas[x].last:8;
        return (.28+3.4*need(p.areas[x])**1.55)*(1+Math.min(gap,12)/13);
      },r);
    }
    const s=p.areas[d],base=rankFor(cfg,l);
    let rank=exam?.rank||base;
    if(!exam&&s?.n){
      if(s.streak>=2&&s.precision>.78&&s.pace<.8)rank++;
      else if((s.precision<.52&&s.n>=2)||s.pace>1.42)rank--;
    }
    rank=clamp(rank,1,6);
    let f=exam?.family||review?.f;
    let q;
    {
      const families=familys(d);
      if(!f||!families.includes(f)){
        if(d==='tables'&&rank<=3&&!exam)f=undefined;
        else{
          const alt=families.filter(x=>d+'|'+x!==prev?.k);
          f=weight(alt.length?alt:families,x=>.22+2.4*need(p.skills[d+'|'+x]),r);
        }
      }
      for(let i=0;i<48;i++){
        q=d==='tables'?fact(rank,cfg,r,f):imageDomain(d)?window.freshVisual(d,rank,r,f):window.freshWords(d,rank,r,f);
        q.sig=q.id;
        if(!p.recent.slice(d==='tables'?-5:-22).some(old=>old.sig===q.sig||old.id===q.id))break;
      }
    }
    q.track=q.track||q.family;q.sig=q.sig||q.id;
    const perm=shuffled(q.options.map((_,i)=>i),r);
    q.options=perm.map(i=>q.options[i]);q.answer=perm.indexOf(q.answer);

    q.par=Math.ceil(q.seconds*[1.4,1.1,1,.9][cfg.difficulty]*Math.max(.82,1-.015*(l-1)));
    q.review=!!review;q.limit=cfg.clock?Math.ceil(q.par*(exam?1.05:1.35)):0;
    return q;
  }
  function locks(p,cfg,l,stats){
    const rank=rankFor(cfg,l),checks=cfg.focus.length>1&&l>=4?2:1;
    const available=cfg.focus.filter(d=>stats.areas[d]);
    const pool=available.length?available:cfg.focus;
    const score=d=>.74*need(stats.areas[d])+.26*need(p.areas[d]);
    const goal=l<=2?2:l<=5?3:4;
    return pool.slice().sort((a,b)=>score(b)-score(a)).slice(0,checks).map(d=>{
      const fs=familys(d),keys=Object.keys(stats.skills).filter(k=>k.startsWith(d+'|')&&fs.includes(k.split('|')[1]));
      keys.sort((a,b)=>need(stats.skills[b])-need(stats.skills[a]));
      const weak=keys[0]?.split('|')[1];
      const f=weak||(d==='tables'?'Products':fs[(l-1)%fs.length]);
      return {d,family:f,rank,goal,window:goal+(l>=9?0:1),history:[],tries:0};
    });
  }
  function check(lock,correct,q){
    if(!q||q.domain!==lock.d||q.family!==lock.family||q.rank!==lock.rank)return false;
    lock.tries++;lock.history.push(!!correct);lock.history=lock.history.slice(-lock.window);
    return lock.history.filter(Boolean).length>=lock.goal;
  }
  return {labels,domains,modes,rankFor,newProfile,room,need,record,next,locks,check};
})();

;
// sprites.js
/* Hand-pixelled lab inhabitants. Build each pose once on a 32 px grid. */
(() => {
  'use strict';
  const ink='#050d21', steel='#162849', slate='#365072', mid='#56769a', light='#91b4cc', frost='#ceeafa', white='#fffef4';
  const rose='#ff8a9c', lip='#b54170', peach='#ffcbba', wine='#771e50', red='#f42d62', hot='#ff6974';
  const teal='#056181',blue='#097ead', sky='#09ced7', aqua='#6dfcf1',green='#32e995',mint='#c3ffe3';
  const bark='#83372b',copper='#d66321', amber='#ff9e21', yellow='#ffdb47', lemon='#fff7a1';
  const plum='#482371', violet='#874ae5',purple='#c57aff',ice='#ffc8ff';
  const palette={
    k:ink,s:steel,b:slate,m:mid,l:light,f:frost,w:white,
    p:rose,h:lip,c:peach,r:red,v:wine,R:hot,
    d:teal,o:blue,t:sky,a:aqua,g:green,i:mint,
    B:bark,u:copper,O:amber,y:yellow,Y:lemon,
    P:plum,V:violet,U:purple,I:ice
  };
  const poses=new Map(), auras=new Map();
  let pixels;
  function dot(x,y,col) { if(x>=0&&x<32&&y>=0&&y<32)pixels[y*32+x]=col; }
  function rect(x,y,w,h,col) { for(let j=0;j<h;j++) for(let i=0;i<w;i++)dot(x+i,y+j,col); }
  function oval(x,y,rx,ry,col) {
    for(let j=-ry;j<=ry;j++){
      const s=Math.floor((rx+.28)*Math.sqrt(1-j*j/((ry+.28)**2)));
      rect(x-s,y+j,2*s+1,1,col);
    }
  }
  function line(x,y,u,v,col,size=1) {
    const steps=Math.max(Math.abs(u-x),Math.abs(v-y),1);
    for(let i=0;i<=steps;i++)rect(Math.round(x+(u-x)*i/steps),Math.round(y+(v-y)*i/steps),size,size,col);
  }
  function map(x,y,rows) {
    for(let j=0;j<rows.length;j++){
      const row=rows[j]; for(let i=0;i<row.length;i++){const c=palette[row[i]];if(c)dot(x+i,y+j,c);}
    }
  }
  function star(x,y,c,n) {
    if(n===0)return;
    line(x-n,y,x+n,y,c);line(x,y-n,x,y+n,c);dot(x,y,white);
  }
  const wave=[0,1,1,1,0,-1,-1,-1];
  function mouse(f,run,look,blink) {
    const bob=run?[-1,-2,-2,-1,0,0,0,0][f]:wave[f];
    const head=bob+look;
    // The curved pink tail ripples behind the hips.
    const tip=wave[(f+1)%8]*(run?2:1);
    const root=23+bob;
    const trail=[[10,root],[7,root+2],[4,root+2],[2,root],[1,root-3],[2,root-5+tip],[4,root-6+tip],[5,root-5+tip]];
    for(let pass=0;pass<2;pass++)for(let i=1;i<trail.length;i++){
      let [x,y]=trail[i-1],[u,v]=trail[i];
      line(x,y,u,v,pass?rose:lip,pass?1:2);
    }
    // Feet move on separate stepping cycles.
    const rear=run?[6,6,8,10,12,12,10,8][f]:9;
    const front=run?[20,21,21,20,18,16,16,18][f]:18;
    const r=run?[25,24,25,27,27,27,27,26][f]:27;
    const a=run?[26,25,26,27,27,27,26,26][f]:27;
    map(rear,r,['hppp.','hcppph','hhhhhh']);
    map(front,a,['hpppp.','pcpppph','hhhhhhh']);
    // Back leg, shoulder and white belly.
    oval(14,20+bob,7,7,slate);oval(14,19+bob,6,6,mid);
    oval(14,18+bob,5,5,light);oval(17,22+bob,4,4,frost);
    rect(13,25+bob,6,2,light);
    oval(11,23+bob,4,3,slate);oval(11,22+bob,3,3,mid);
    rect(10,20+bob,3,1,light);
    // Loose scarf ends stream in the opposite direction of travel.
    const flutter=wave[(f+2)%8];
    line(14,19+bob,6,16+bob+flutter,teal,3);line(7,16+bob+flutter,2,17+bob+flutter,teal,3);
    line(14,18+bob,6,15+bob+flutter,sky,2);line(7,15+bob+flutter,2,16+bob+flutter,sky,2);
    line(9,16+bob,6,15+bob+flutter,aqua);
    line(6,16+bob+flutter,2,13+bob+flutter,sky,2);dot(2,13+bob+flutter,aqua);
    // Far ear and head silhouette.
    oval(21,9+head,4,5,slate);oval(21,9+head,3,4,light);oval(21,9+head,2,3,lip);
    oval(19,15+head,7,6,slate);oval(20,14+head,6,5,light);
    rect(15,10+head,8,2,frost);
    map(17,13+head,[
      'lllllllll...',
      'llllllllll..',
      'lllllllllff.',
      'lllllllfffff',
      'mllllffffff.',
      'mlllfffffw..',
      'mmllfffff...',
      'bmmlllll....',
      'bbmmmmm.....'
    ]);
    // Black eye with catchlight, whiskers and nose.
    const eye=13+head+(look===1?1:0);
    if(!blink) map(21,eye,['.kk.','kwkk','kkkk','.kk.']);
    else line(21,eye+2,24,eye+2,ink);
    rect(20,17+head,2,1,rose);
    dot(25,17+head,slate);dot(26,18+head,slate);
    line(25,17+head,30,19+head,light);line(25,17+head,30,17+head,mid);
    rect(28,15+head,3,2,lip);rect(28,15+head,2,1,peach);dot(30,15+head,rose);
    // Near ear has a pink folded rim. Its bounce lags the head.
    const ear=head+wave[(f+6)%8];
    map(8,Math.max(1,5+ear),[
      '...bbbbb....',
      '..bfffffbb..',
      '.bffllllllb.',
      'bfllhhhhlmlb',
      'bflhpppphhmb',
      'blhpccppphmb',
      'blhpchhpphmb',
      'blhphhppphmb',
      'bmhhpppphmmb',
      '.bmhppphmmb.',
      '..bmmhhmmb..',
      '...bbmmm....'
    ]);
    map(12,19+bob,[
      'dttttaaaaaat',
      'dotttttttttd',
      '.ddooootttd.',
      '..ddddddd...'
    ]);
    map(17,22+bob,['bbmml..','mmlllhp','bmlfhpc','..b.hhp']);
  }
  function brain(y) {
    map(5,y,[
      '.....vvvv.vvvv.......',
      '...vvRpppvpccpvv.....',
      '..vRppccpvpccpppvv...',
      '.vpcchppphpppRhccpv..',
      '.vpchhpRhhpppRhppppv.',
      'vpppphppphppphhhpccpv',
      'vpchhpppchpppccphpppv',
      'vpcphhhpphphhhhppppRv',
      'vppppphpphpppphpphhRv',
      '.vRhpphRphpccphpppRhv',
      '.vRhhhppphppphhhhhhv.',
      '..vRppRphhpppRppRhv..',
      '...vhhhvvvRphhRhhv...',
      '....vvv...vRRvvv.....',
      '...........vRhv......',
      '............vv.......'
    ]);
  }
  function gate(f) {
    // Projector and scanning particles.
    oval(15,26,11,3,steel);oval(15,25,10,3,teal);
    oval(15,24,10,2,sky);oval(15,24,8,1,steel);
    rect(12,24,7,1,aqua);rect(13,28,5,1,aqua);dot(7,26,sky);dot(23,26,sky);
    line(6,22,6,19-(f+3)%4,teal);line(24,22,24,18+f%4,teal);
    rect(8,19+f%4,1,2,aqua);rect(21,21-(f+1)%4,1,2,sky);
    brain(4+wave[f]);star(27,7,aqua,f===2?2:f===1||f===3?1:0);
    dot(4,15-(f%4),aqua);dot(26,21-(f%6),aqua);
  }
  function cheese(f) {
    map(5,9,[
      '...............BB.....',
      '.............BBYYB....',
      '...........BBYYYYYB...',
      '.........BBYYYuuYYOB..',
      '.......BBYYYOOOYYYyB..',
      '.....BBYYYYYYYYYyyOB..',
      '...BBYYOOYYYYyyOOuuB..',
      '.BBYYYYYYYYyyOOOOuyB..',
      'BYYYYYYyyOOOOOOuyyyB..',
      'BYyyyOOOOOOOuyyyyOuB..',
      'ByyOOyuuOyyyuuyyuuOB..',
      'ByyyyyuuyyyuBuyyyyyB..',
      'ByyuuuyyyyyuuyyyOOB...',
      'ByyuBuyyOyyyyyOOB.....',
      'ByyuuuyyyyyOOBB.......',
      'BOyyyyyyOOBB..........',
      '.BOOOOBB..............',
      '..BBBB................'
    ]);
    star(22,7,lemon,[0,0,1,2,3,2,1,0][f]);star(8,12,lemon,f===0?1:0);
  }
  function ladder(){
    for(const x of [8,20]){
      rect(x,5,4,23,bark);rect(x,5,3,21,copper);rect(x,6,2,20,amber);
      rect(x,6,1,19,lemon);
      for(const y of [5,25]){rect(x-1,y,6,3,slate);rect(x,y,4,2,light);rect(x,y,3,1,frost);}
    }
    for(let y=8;y<25;y+=5){
      rect(11,y,10,3,bark);rect(11,y,10,2,amber);rect(11,y,10,1,yellow);
      dot(10,y+1,bark);dot(21,y+1,bark);
    }
  }
  function shot(){
    map(5,5,[
      '.BB...............BB.',
      'BYYB.............BYYB',
      'BOOB....kkk......BOOB',
      'BrrrR..kflmk....RrrrB',
      'BvhhRRRkllmkRRRRhhhvB',
      '.BuuB..kbbbk....BuuB.',
      '.BYOB...kkk.....BOOB.',
      '..BYOB.........BYOB..',
      '..BYYOB.......BYOOB..',
      '...BYOOB.....BYOOB...',
      '....BYOOBBBBBYOOB....',
      '.....BYyyOOOyOOB.....',
      '......BBYyyyOOB......',
      '.......BYOOOOB.......',
      '.......BtdtttB.......',
      '.......BatttdB.......',
      '.......BdtoodB.......',
      '.......BatttdB.......',
      '.......BdttodB......',
      '.......BYYOOOB.......',
      '.......BuuuOOB.......',
      '........BBBBB........'
    ]);
  }
  function potion(f){
    map(7,4,[
      '......BBBBBB......',
      '.....ByyOOOuB.....',
      '.....BuOuuuOB.....',
      '....baaffffllb....',
      '....blttttttmb....',
      '.....kafddolb.....',
      '.....kafddolb.....',
      '....kafddooolb....',
      '...kafddooootlb...',
      '..kafddooooooolb..',
      '.kafddoooUUoUUtlb.',
      'kaffoUUUUIIUUUUtmb',
      'kafUIIUUUUUUUUVVmb',
      'kfUIUUUUUUUVVUUVmb',
      'kfIUUUVVUVUVVVVVmb',
      'kfUUVVUVUVVUVVVVmb',
      'kaVUVUVVVVVVVPPVmb',
      'kaVUVVVVVVUVVPPVmb',
      '.ktVVVVVVVVVPPVmb.',
      '.kltVVVVVVPPPVlmb.',
      '..kmltVVVPPVVllb..',
      '...kmltttllllmb...',
      '....kbmmmmmbbk....',
      '.....kkkkkkkk.....'
    ]);
    rect(20,19-f,2,2,ice);dot(15,20-(f+3)%8,ice);
    star(24,9,ice,Math.max(0,2-Math.abs(f-5)));
  }
  function flag(f,open){
    oval(15,27,9,2,slate);rect(10,25,11,2,light);rect(13,24,5,2,mid);
    rect(10,4,2,22,mid);rect(10,4,1,21,frost);rect(9,3,4,3,yellow);
    for(let x=0;x<15;x++){
      let w=wave[(x+8-f)%8];
      let h=x>10?4+(14-x):10;
      rect(12+x,6+Math.max(0,5-h)+w,1,h,open?green:sky);
      rect(12+x,6+w,1,1,open?mint:aqua);
      rect(12+x,5+h+w,1,1,teal);
    }
    if(open){line(14,10,16,12,steel);line(16,12,20,8,steel);}
    else{rect(16,8,2,6,white);rect(14,10,6,2,white);}
  }
  function trap(f){
    rect(3,10,26,17,steel);rect(4,9,24,17,mid);rect(5,10,22,15,ink);
    for(let i=0;i<22;i++)for(const y of [8,22])for(let j=0;j<3;j++){
      dot(5+i,y+j,((i+j)%6<3)?amber:ink);
    }
    for(let i=0;i<4;i++){
      const x=7+i*5,y=14+wave[f];
      line(x,21,x+2,y,slate,2);line(x+2,y,x+4,21,mid);
      line(x+2,y,x+2,20,light);rect(x+2,y,1,3,white);
    }
    rect(3,12,2,7,lip);rect(27,12,2,7,lip);
    if(f<4){rect(3,13,2,5,red);rect(27,13,2,5,red);}
  }
  function exit(f,open) {
    const signal=open?green:amber,shine=open?mint:lemon;
    rect(4,4,24,25,ink);rect(6,2,20,28,ink);rect(5,5,22,23,slate);
    rect(7,3,18,3,mid);rect(8,3,16,1,light);
    rect(6,5,20,23,mid);rect(8,6,16,22,ink);
    rect(9,7,14,20,open?'#083443':steel);
    if(!open){
      rect(15,7,2,20,ink);rect(10,8,3,17,slate);rect(19,8,3,17,slate);
      rect(10,14,12,9,bark);rect(10,13,12,9,signal);
      rect(10,13,12,2,shine);rect(11,15,10,6,yellow);
      oval(15,17,1,1,ink);rect(15,17,2,3,ink);
      for(const x of [12,18])rect(x,10,2,4,signal);
      rect(13,9,6,2,shine);
    }else{
      for(let k=0;k<3;k++){
        const y=10+5*k;
        const color=(f>>1)%3===2-k?shine:signal;
        line(11,y+3,15,y,color,2);line(15,y,19,y+3,color,2);
      }
      rect(10,26,12,1,signal);
    }
    for(const x of [5,25]){
      rect(x,6,2,2,frost);rect(x,12,2,9,signal);rect(x,24,2,3,light);
    }
    rect(3,28,26,2,slate);rect(5,28,22,1,light);rect(12,4,8,2,signal);rect(13,4,6,1,shine);
  }
  function drone(f,active) {
    const y=6+wave[f],lit=active?hot:red;
    line(15,y,15,y+5,mid,2);rect(13,y+1,6,2,slate);
    const length=[13,9,3,9][f%4];
    rect(16-length,y,length*2,1,light);rect(16-length,y+1,length*2,1,slate);
    rect(14,y-1,4,2,hot);
    for(const x of [2,24]){
      rect(x,y+8,6,8,slate);rect(x+1,y+8,4,6,mid);
      rect(x,y+7,6,2,light);rect(x+1,y+13,4,2,red);
      rect(x+2,y+16,2,3+f%2,sky);rect(x+2,y+16,2,1,aqua);
    }
    map(6,y+4,[
      '......bbbbbbbb......',
      '...bblfffffffflbb...',
      '..bffllmmlllmmlllb..',
      '.bfmlmmmmmmmmmmmllb.',
      'blmmmbbbbbbbbbbmmmlb',
      'blbbkkkkkkkkkkkkbbmb',
      'bmbkkkklrrrrlkkkkbmb',
      'bmbkkkrrrrrrrrkkkbmb',
      'bmbkkkrrRccRrrkkkbmb',
      'bmbkkkkrRccRrkkkkbmb',
      '.bbkkkkrrrrrrkkkkbb.',
      '..bbssssssssssssbb..',
      '...bbmmmmbbmmmmbb...',
      '.....bbrrrrrrbb.....',
      '.......bbbbbb.......'
    ]);
    rect(14,y+11,4,2,lit);rect(15,y+11,2,2,white);
  }
  function bot(f,active){
    const y=6+wave[f];
    // Rat sentry with a segmented tail and mechanical feet.
    line(9,y+16,3,y+15,slate,2);line(3,y+15,2,y+11,mid,2);
    rect(1,y+9,4,3,red);rect(2,y+10,2,1,hot);
    rect(10,22,4,4,mid);rect(18,22,4,4,slate);
    for(const x of [8+wave[f],18-wave[f]]){
      rect(x,25,7,3,slate);rect(x+1,25,5,1,light);rect(x+2,27,4,1,hot);
    }
    oval(15,y+13,9,6,slate);oval(15,y+12,8,5,mid);rect(7,y+12,5,3,copper);
    for(let i=0;i<2;i++)rect(7+i*3,y+12,1,3,yellow);
    oval(21,y+2,4,4,mid);oval(21,y+2,3,3,steel);oval(21,y+2,2,2,red);
    map(10,y+2,[
      '.....blllllb........',
      '...bllfffffflb......',
      '..bflmmmmllmmlb.....',
      '.bflmmmmmmmmmmmb....',
      'blmmmbbbuOOuuumb....',
      'bmmbbbbbbbbbbbbb....',
      'bmmbskkkkkkkkkkkb...',
      'bmmbskkrrrrrkslmbb..',
      'bmbbbskkRrrrkslmlbb.',
      '.bbbbbskkrRrksllmlb.',
      '..bbbbbbkkkksllllbb.',
      '...bbbbbsssssbbbbbb.',
      '.....buOuuOubbfwf...'
    ]);
    oval(12,y+4,5,5,steel);oval(12,y+4,4,4,light);
    oval(12,y+4,3,3,slate);oval(12,y+4,2,2,copper);rect(11,y+3,2,2,yellow);
    rect(27,y+9,3,2,red);rect(19,y+10,3,1,active?white:hot);
    rect(14,y+16,6,1,copper);rect(14,y+17,6,1,amber);
  }
  function cat(f,active) {
    const y=6+wave[f];
    const shift=wave[(f+2)%8];
    line(21,23,28,21,plum,2);line(28,21,28,12+shift,violet,2);
    rect(27,9+shift,4,4,plum);rect(28,9+shift,2,3,red);
    oval(16,20,9,6,steel);oval(17,20,7,5,slate);
    for(const x of [7,18]){
      const k=wave[(f+(x===7?4:0))%8];
      rect(x,20+k,6,7,steel);rect(x+2,21+k,3,5,slate);
      rect(x,25+k,7,3,plum);rect(x,25+k,7,1,violet);
      for(let j=0;j<3;j++)rect(x+1+j*2,27+k,1,2,ice);
    }
    map(3,y-3,[
      '..b..................b..',
      '..mb................bm..',
      '..mmb..............bmm..',
      '..mVmb............bmVm..',
      '..mVVPb..bbbbbb..bPVVm..',
      '..mVVVPbmllllllmbPVVVm..',
      '..mVVbmmmmmmmmmmmmbVVm..',
      '..mmmbbbbmmmmmbbbbmmmm..',
      '..mmbssssbbbbbbssssmbm..',
      '..bbskkkksssssskkkksbb..',
      '.bVskkRrkkksskkkrRkksVb.',
      '.bPskkRrrrkkkkrrrRkksPb.',
      '.bPsskkRrcrkkrcrRkkssPb.',
      '..bbsskkrrrkkrrrkkssbb..',
      '..bbmbbkkksssskkkbbmbb..',
      '...bmmmbbbrRrRbbbmmmb...',
      '..V...bmbkkkkkkbmb...V..',
      '.P..P...bfkkkkfb...P..P.',
      '...P.....fbbbbf.....P...'
    ]);
    if(active){rect(10,y+9,2,1,white);rect(18,y+9,2,1,white);}
  }
  function vat(f,active) {
    const s=wave[f],h=active?white:ice;
    for(let x of [2,23]){
      const dx=x===2?1:-1;
      line(x+3,20,x+1,24,slate,3);line(x+1,24,x+4*dx+1,27,mid,2);
      rect(x,18,7,4,plum);rect(x+1,18,5,2,purple);
      rect(x+1,21,5,2,steel);rect(x+1,23,4,2,red);
    }
    // Curved containment vessel and a brain suspended inside it.
    rect(5,4,22,20,plum);rect(4,6,24,15,violet);
    rect(6,5,20,16,ink);rect(5,6,22,14,steel);
    brain(4+s);
    for(const x of [4,26]){
      rect(x,6,2,15,violet);rect(x,7,1,9,purple);rect(x,7,1,5,ice);
    }
    rect(7,3,18,3,slate);rect(9,2,14,2,mid);
    rect(10,2,11,1,light);rect(13,4,6,2,purple);
    rect(7,7,1,4,white);dot(8,7,white);
    rect(4,19,24,7,plum);rect(4,19,24,1,purple);rect(5,20,22,1,violet);
    rect(8,21,16,5,steel);rect(10,22,12,3,ink);
    for(const x of [6,24])rect(x,21,2,3,red);
    for(const x of [10,20])rect(x,26,3,3,violet);
    rect(9,29,5,1,purple);rect(19,29,5,1,purple);
    const scan=12+(s+1)*3;
    rect(11,23,10,1,violet);rect(scan,22,3,3,purple);rect(scan+1,23,1,1,h);
  }
  const drawers={mouse,gate,cheese,ladder,shot,potion,trap,flag,exit,drone,bot,cat,vat};
  const glow={gate:'#ff589e',cheese:'#ffae23',mouse:'#75e8ff',ladder:'#ffb752',potion:'#b364ff',flag:'#23dce7',shot:'#ffa735',trap:'#ff4558',drone:'#f93456',bot:'#ff7c31',cat:'#f03c65',vat:'#bc61fc'};
  function surface(ctx,n){
    let c;
    if(typeof OffscreenCanvas==='function')c=new OffscreenCanvas(n,n);
    else if(typeof document!=='undefined' && document.createElement){
      c=document.createElement('canvas');c.width=c.height=n;
    }else if(ctx.canvas && ctx.canvas.constructor && ctx.canvas.constructor.name==='CanvasElement'){
      c=new ctx.canvas.constructor(n,n);
    }
    return c && c.getContext && c.getContext('2d') ? c:null;
  }
  function bake(ctx,type,f,active,look,blink){
    pixels=Array(1024);
    drawers[type](f,active,look,blink);
    const runs=[];
    for(let y=0;y<32;y++){
      let prev='',x0=0;
      for(let x=0;x<=32;x++){
        const i=y*32+x;
        let c='';
        if(x<32)c=pixels[i]||((x&&pixels[i-1]||x<31&&pixels[i+1]||pixels[i-32]||pixels[i+32])?ink:'');
        if(c!==prev){if(prev)runs.push([x0,y,x-x0,prev]);prev=c;x0=x;}
      }
    }
    const draw=c=>{for(const [x,y,w,color] of runs){c.fillStyle=color;c.fillRect(x,y,w,1);}};
    const image=surface(ctx,32);
    if(image)draw(image.getContext('2d'));
    pixels=null;
    return image||draw;
  }
  function aura(ctx,color){
    if(!auras.has(color)){
      const c=surface(ctx,64);
      if(c){
        const g=c.getContext('2d'),grad=g.createRadialGradient(32,32,2,32,32,32);
        grad.addColorStop(0,color+'c0');grad.addColorStop(.53,color+'65');grad.addColorStop(1,color+'00');
        g.fillStyle=grad;g.fillRect(0,0,64,64);
      }
      auras.set(color,c);
    }
    return auras.get(color);
  }
  const idle={ladder:1,shot:1};
  window.paintSprite=function(ctx,type,x,y,size,t=0,opts={}){
    if(!Object.prototype.hasOwnProperty.call(drawers,type)||!(size>0))return;
    const hero=type==='mouse', face=opts.face===-1?-1:1;
    const active=hero?!!opts.moving:!!opts.active;
    const look=hero?Math.sign(opts.dy||0):0;
    const blink=hero&&!active&&(t%3.7>3.53);
    const f=idle[type]?0:hero&&active?Math.floor((opts.walk==null?t*4:opts.walk)*8)&7:Math.floor(t*(hero?3.5:7))&7;
    const id=type+'-'+f+(active?'a':'')+(look||'')+(blink?'b':'');
    if(!poses.has(id))poses.set(id,bake(ctx,type,f,active,look,blink));
    const pose=poses.get(id);
    ctx.save();ctx.translate(x,y);
    const base=ctx.globalAlpha*(opts.alpha==null?1:opts.alpha);
    ctx.globalAlpha=base;
    if(type!=='trap'&&type!=='exit'){
      ctx.fillStyle='#02071a99';ctx.beginPath();ctx.ellipse(0,.345*size,size*.36,size*.089,0,0,Math.PI*2);ctx.fill();
    }
    const color=type==='exit'?(active?green:amber):glow[type];
    if(color&&ctx.drawImage){
      const halo=aura(ctx,color);
      if(halo){
        const r=size*(hero?.76:type==='gate'||type==='exit'||type==='vat'?.77:.57);
        ctx.globalAlpha=base*((hero?.42:type==='gate'||type==='vat'?.67:active?.6:.37)+.06*Math.sin(4*t));
        ctx.drawImage(halo,-r,-r,2*r,2*r);ctx.globalAlpha=base;
      }
    }
    if((hero||type==='bot')&&face<0)ctx.scale(-1,1);
    ctx.imageSmoothingEnabled=false;
    if(typeof pose==='function'){ctx.scale(size/32,size/32);ctx.translate(-16,-16);pose(ctx);}
    else ctx.drawImage(pose,-size/2,-size/2,size,size);
    ctx.restore();
  };
})();

;
// lab.js
window.Lab=(()=>{
 'use strict';
 const rooms=['Intake tunnels','Coolant ducts','The foundry','Servo stacks','Cold storage','Neon sewers','Reactor core','Signal vault','Cat patrol','The last lock'];
 const themes=[
  ['#173459','#316198','#244d80','#16305b','#0b1a39','#5fe2ff','#07152c','#0d203d','#122744'],
  ['#2e2a57','#59519c','#433d83','#2b295a','#19153c','#c099ff','#15112c','#211b42','#231e49'],
  ['#124655','#28717f','#1a556a','#143a4d','#0d293a','#51f6c9','#081929','#0a2436','#102e3d'],
  ['#502b4a','#89466b','#6b3455','#462244','#231736','#ff996e','#1c1225','#2b1830','#321b33']
 ];
 const directions=(u,w)=>[u-w,u+1,u+w,u-1];
 const walk=(m,i)=>directions(i,m.w).filter(j=>m.tiles[j]===0);
 function route(m,a,b,blocked){
   if(a===b||m.tiles[b]!==0)return [];
   let q=[a], back=new Int16Array(m.tiles.length);back.fill(-1);back[a]=a;
   for(let j=0;j<q.length;j++){
     const u=q[j];
     for(let v of walk(m,u)){
       if(back[v]!==-1||(blocked&&blocked.has(v)&&v!==b))continue;
       back[v]=u;
       if(v===b){
         const p=[];for(let i=b;i!==a;i=back[i])p.push(i);return p.reverse();
       }
       q.push(v);
     }
   }
   return [];
 }
 function path(m,a,b){return route(m,a,b,new Set(m.items.filter(i=>i.kind==='trap').map(i=>i.i)))||[];}
 function build(level,cfg,r=Math.random){
   // One extra row or column of rooms per tier.
   const tier=Math.floor((level-1)/3),w=[19,19,23,25][tier],h=[11,13,13,15][tier];
   const pick=list=>list[Math.floor(r()*list.length)];
   const start=w+1,exit=w*(h-1)-2,tiles=new Array(w*h).fill(1);
   let stack=[start];tiles[start]=0;
   while(stack.length){
     const u=stack.at(-1),x=u%w,y=Math.floor(u/w);
     const next=[x>2?u-2:0,x<w-3?u+2:0,y>2?u-2*w:0,y<h-3?u+2*w:0].filter(v=>v&&tiles[v]);
     if(!next.length){stack.pop();continue;}
     const v=pick(next);tiles[(v+u)/2]=tiles[v]=0;stack.push(v);
   }
   const m={w,h,tiles,start,exit,items:[],mobs:[],seed:Math.floor(70000*r()),level,theme:level===10?3:Math.floor((level-1)/2)%4};
   const spots=()=>tiles.flatMap((v,i)=>!v?[i]:[]);
   // Add cross-passages so a wrong turn rarely means retracing an entire corridor.
   for(let i of spots()){
     if(walk(m,i).length>1||r()>.55)continue;
     const jumps=directions(i,w).filter(v=>tiles[v]===1&&tiles[2*v-i]===0&&v%w>0&&v%w<w-1&&v>=w&&v<w*(h-1));
     if(jumps.length)tiles[pick(jumps)]=0;
   }
   let main=route(m,start,exit);
   for(let j=0;main.length>38+tier*7&&j<20;j++){
     const candidates=[];
     for(let u=1;u<main.length-5;u++)for(let v=u+5;v<main.length;v++){
       const a=main[u],b=main[v];
       if((Math.abs(a-b)===2*w||Math.abs(a-b)===2)&&tiles[(a+b)/2]===1)candidates.push((a+b)/2);
     }
     if(!candidates.length)break;
     tiles[pick(candidates)]=0;main=route(m,start,exit);
   }
   // Give the main route one extra fork, but don't shorten the escape.
   const onPath=new Set([start,...main]), forks=[];
   for(const i of main.slice(4,-3)){
     if((i%w)%2===0||Math.floor(i/w)%2===0||walk(m,i).length!==2)continue;
     for(const v of directions(i,w)){
       if(v%w===0||v%w===w-1||v<w||v>=w*(h-1))continue;
       if(tiles[v]===1&&!onPath.has(2*v-i))forks.push(v);
     }
   }
   while(forks.length){
     const [v]=forks.splice(Math.floor(r()*forks.length),1);
     tiles[v]=0;
     const alternative=route(m,start,exit);
     if(alternative.length===main.length){main=alternative;break;}
     tiles[v]=1;
   }
   const used=new Set([start,exit]), add=(i,kind)=>{if(i==null||used.has(i))return;used.add(i);m.items.push({i,kind});};
   const gap=[8,5,3][cfg.cadence],startGap=[4,2,2][cfg.cadence];
   const max=[9,13,18][cfg.cadence],min=[4,6,8][cfg.cadence];
   m.total=Math.min(max,Math.max(min+tier,Math.ceil((main.length-startGap)/gap)));
   const span=main.length-2-startGap;
   // Distribute actual scanners around bends and junctions. Keep the opening
   // and last scanner stable, and leave breathing room between objects.
   let previous=-1;
   const maxSpace=gap+2;
   for(let i=0;i<m.total;i++){
     const nominal=startGap-1+Math.round(span*i/(m.total-1));
     let k=nominal;
     if(i>0&&i<m.total-1){
       const next=startGap-1+Math.round(span*(i+1)/(m.total-1));
       const minSpace=span>=2*(m.total-1)?2:1;
       const choices=[k-1,k,k+1].filter(v=>v-previous>=minSpace&&v-previous<=maxSpace&&next-v>=minSpace&&next-v<=maxSpace);
       const turns=choices.filter(v=>Math.abs(main[v+1]-main[v-1])!==2&&Math.abs(main[v+1]-main[v-1])!==2*w);
       if(choices.length)k=pick(turns.length&&r()<.55?turns:choices);
     }
     previous=k;add(main[k],'gate');
   }
   m.total=m.items.length;
   m.gap=gap+2;
   add(main[0],'cheese');
   const branch=spots().filter(i=>!main.includes(i)&&!used.has(i));
   const take=list=>pick(list.filter(i=>!used.has(i)));
   for(let i=1;i<main.length;i+=4)if(!used.has(main[i]))add(main[i],'cheese');
   for(let i=0;i<6+tier*3;i++)add(take(branch),'cheese');
   for(let kind of ['ladder','shot','potion','cheese','cheese'])add(take(branch),kind);
   for(let k=0;k<Math.min(5,level-1);k++)add(take(branch.filter(i=>walk(m,i).length===1)),'trap');
   for(let j=0;j<1+Math.floor(level/2);j++){
     const i=take(branch.filter(p=>Math.floor(p/w)+p%w>9))??take(branch);
     if(!i)break;
     used.add(i);
     const kind=j===0&&level%5===0?'vat':level>=4&&j%3===0?'cat':level>=2&&j%2===0?'bot':'drone';
     m.mobs.push({i,from:i,face:-1,slide:0,kind,cool:2+r()*2,awake:false,hp:kind==='vat'?3:kind==='cat'?2:1});
   }
   return m;
 }
 function target(m,u){
   const goals=m.items.filter(x=>x.kind==='gate').map(x=>x.i);
   if(!goals.length)goals.push(m.exit);
   let best=null;
   goals.forEach(i=>{const p=path(m,u,i);if(p.length&&(!best||p.length<best.length))best=p;});
   if(!best)goals.forEach(i=>{const p=route(m,u,i);if(p.length&&(!best||p.length<best.length))best=p;});
   return best||[];
 }
 // Draw the static world once per maze. The live layer adds animated light, FX and sprites.
 function texture(ctx,m,s){
   const w=m.w,h=m.h,colors=themes[m.theme];
   const [rim,top,mid,face,base,light,shade,floor1,floor2]=colors;
   const fill=(x,y,dx,dy,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,dx,dy);};
   fill(0,0,w*s,h*s,shade);
   for(let i=0;i<m.tiles.length;i++){
     const x=i%w,y=Math.floor(i/w),px=x*s,py=y*s;
     const rnd=(k=0)=>Math.abs(Math.sin(824*i+42*k+m.seed)*4231)%1;
     ctx.save();ctx.translate(px,py);ctx.scale(s/48,s/48);
     if(!m.tiles[i]){
       fill(0,0,48,48,shade);fill(1,1,47,47,rnd()<.55?floor1:floor2);
       fill(2,2,43,1,'#b9eaff0b');fill(2,3,1,42,'#ffffff0b');
       if(rnd(1)<.13){
         fill(10,12,28,24,'#030c1d70');
         for(let k=0;k<4;k++)fill(13,14+k*6,22,2,'#8ec5ed21');
       }else if(rnd(4)<.5){
         for(let k=0;k<3;k++)fill(6+Math.floor(rnd(k+9)*33),9+Math.floor(rnd(k+4)*30),2+Math.floor(rnd(k+1)*5),2,'#c5d8ff10');
       }
       if(m.tiles[i-w]){fill(0,0,48,7,'#02051860');fill(0,7,48,3,'#03082230');}
       if(m.tiles[i-1])fill(0,0,4,48,'#03082234');
       if(m.tiles[i+1])fill(45,0,3,48,'#03082236');
     }else{
       const l=x>0&&m.tiles[i-1],r=x<w-1&&m.tiles[i+1],n=y>0&&m.tiles[i-w],b=y<h-1&&m.tiles[i+w];
       const a=l?0:2, len=48-a-(r?0:2);
       fill(0,0,48,48,'#050c20');
       if(!b){
         fill(a,32,len,14,base);fill(a+2,33,len-4,8,face);fill(a+4,42,len-8,2,'#03071980');
         if(rnd()<.38){
           fill(10,35,28,5,base);fill(13,36,22,2,light);fill(14,39,20,1,light+'66');
         }else for(let j=0;j<3;j++)fill(14+j*8,35,4,5,base);
       }
       let hi=n?0:2,bt=b?48:32;
       fill(a,hi,len,bt-hi,rim);fill(a+2,hi+2,len-4,bt-hi-4,mid);
       if(!n){fill(a+2,hi,len-4,3,top);fill(a+4,hi,len-8,1,light+'6b');}
       if(!b){fill(a,bt-4,len,4,face);fill(a+2,bt-4,len-4,1,top);}
       if(!l)fill(a,hi+3,2,bt-hi-7,top);
       if(!r)fill(43,hi+4,3,bt-hi-8,face);
       fill(5,8,2,2,'#d9faff60');fill(40,8,2,2,'#0b143390');
       // Recessed service pipes with right-angle joints and ribbed collars.
       const pipe=(x,y,dx,dy,v)=>{
         fill(x,y,dx,dy,face);fill(x+(v?2:0),y+(v?0:2),dx-(v?5:0),dy-(v?0:5),top);
         fill(x+(v?3:0),y+(v?0:3),v?2:dx,v?dy:2,'#b9edff40');
       };
       if(l)pipe(0,13,30,11,0);if(r)pipe(18,13,30,11,0);
       if(n)pipe(18,0,11,24,1);if(b)pipe(18,13,11,35,1);
       if(l&&r&&!n&&!b){
         fill(6,11,5,15,face);fill(7,11,2,13,top);fill(7,11,2,2,light+'aa');
       }else if(n&&b&&!r&&!l){fill(16,7,15,5,face);fill(16,8,12,2,top);}
       else{
         fill(16,11,16,16,rim);fill(18,13,12,11,top);
         fill(20,15,8,8,base);fill(21,16,6,4,rnd(2)<.4?light:mid);
       }
       if((x===0||x===w-1)&&y%4===2){
         fill(16,6,16,30,base);fill(19,8,10,25,mid);
         for(let k=0;k<3;k++)fill(21,11+7*k,6,4,light);
       }
     }
     ctx.restore();
   }
 }
 return {rooms,themes,route,path,target,build,texture,walk,directions};
})();

;
// icons.js
/* Small controls are single-stroke glyphs. Skill emblems are 16px pixel maps. */
(() => {
  'use strict';
  const line={
    stats:'M3 3v14h14M7 13V9m4 4V4m4 9V7',
    help:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M7.6 7.5a2.5 2.5 0 1 1 4 2c-1 .7-1.6.9-1.6 2.3M10 14.6h.01',
    pause:'M5 4h3v12H5zM12 4h3v12h-3z',
    sound:'M2 7h3l4-4v14l-4-4H2zM12 7a4 4 0 0 1 0 6m2.5-9a8 8 0 0 1 0 12',
    mute:'M2 7h3l4-4v14l-4-4H2zm11 1 4.5 4.5M13 12.5 17.5 8',
    flask:'M6 2h8M8 2v5.5L3 15c-.8 1.3-.2 2.7 1.6 2.7h10.8c1.8 0 2.4-1.4 1.6-2.7l-5-7.5V2M6.5 11c2-1 4 1.5 7 0M9 14h.01',
    play:'M6 3l11 7-11 7Z',
    map:'M2 5l5-2 6 2 5-2v12l-5 2-6-2-5 2ZM7 3v12m6-10v12',
    bag:'M3.5 7h13l1 9.3c0 .9-.6 1.3-1.4 1.3H3.9c-.8 0-1.4-.4-1.4-1.3zM7 8V5a3 3 0 0 1 6 0v3',
    left:'M13 3l-7 7 7 7',
    up:'M3 13l7-7 7 7',
    down:'M3 7l7 7 7-7',
    right:'M7 3l7 7-7 7',
    close:'M4 4l12 12m0-12L4 16',
    check:'M3 10l4 4L17 4',
    again:'M3 4v5h5M3 9a7 7 0 1 1 1 5',
    home:'M2 9l8-7 8 7M4 8v9h4v-6h4v6h4V8',
    time:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M10 5v5l3.5 2.5',
    lock:'M5 8h10a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 15 18H5a1.5 1.5 0 0 1-1.5-1.5v-7A1.5 1.5 0 0 1 5 8M6 8V6a4 4 0 0 1 8 0v2M10 12v2',
    bolt:'M12 1 3.5 11H9l-1 8 8.5-11H11z',
    arrow:'M2.5 10h15M11 3.5l6.5 6.5-6.5 6.5',
    heart:'M10 17 3.3 10C-1 5 5.1-.2 10 5c4.9-5.2 11 0 6.7 5Z',
    trophy:'M5 3h10v3c0 4-2.5 6-5 6S5 10 5 6ZM5 5H2c0 4 1.2 5 4.5 5M15 5h3c0 4-1.2 5-4.5 5M10 12v4m-4 1h8M8 16h4'
  };
  window.icon=name=>'<svg class="ico" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" fill="'+(name==='play'||name==='pause'||name==='bolt'?'currentColor':'none')+'"><path d="'+(Object.hasOwn(line,name)?line[name]:'')+'"/></svg>';
  const palette={
    k:'#071224',b:'#1b335b',m:'#42638f',l:'#82acdc',f:'#d4f4ff',w:'#fffef7',
    d:'#117589',s:'#0facc4',t:'#40ede7',a:'#b6fffb',g:'#49ee94',j:'#b3ffbb',
    h:'#973967',r:'#e94364',p:'#ff7881',c:'#ffccaf',
    B:'#9b4827',o:'#ed8826',y:'#ffd742',Y:'#fff7a5',
    P:'#4d2c85',v:'#8150e2',V:'#b87dff',I:'#f2caff'
  };
  const marks={
    mix:[
      '.......kk.......',
      '.....kkwwkk.....',
      '...kkwwwwwwkk...',
      '.kkwwwrrrwwwwkk.',
      '.kfwwwrrrwwwwfk.',
      '.kffkwwwwwwkaak.',
      '.kfwwkkwwkkattk.',
      '.kfbfwwkkttbtsk.',
      '.kfbbwwkattbbsk.',
      '.kfffwwkattstsk.',
      '.klffbbkatbttsk.',
      '.kkllfbkattbdkk.',
      '...kklfkttdkk...',
      '.....kklskk.....',
      '.......kk.......',
      '................'
    ],
    verbal:[
      '................',
      '..kkkk....kkkk..',
      '.kwwwwkkkkwwwwk.',
      'krwYYYwwwwYYYwrk',
      'krwBBBYwwYBBYwrk',
      'krwYYYfcfYYYYwrk',
      'krwBBBYcfYBBYwrk',
      'krwYYYfcfYYYYwrk',
      'krwBBYfcfYBBYwrk',
      'krwYYYfcfYYYYwrk',
      'krwfffcfcfttfwrk',
      'kprrrrffrrrrrprk',
      'khhhhhrrhhtthhhk',
      '.kkkkkhhkkttkkk.',
      '......kk..tk....',
      '................'
    ],
    matrix:[
      '................',
      '.aaak.lllk.aaak.',
      '.attk.lmmk.attk.',
      '.tssk.mbbk.tssk.',
      '.kkkk.kkkk.kkkk.',
      '................',
      '.lllk.aaak.lllk.',
      '.lmmk.attk.lmmk.',
      '.mbbk.tssk.mbbk.',
      '.kkkk.kkkk.kkkk.',
      '................',
      '.aaak.lllk.YYYk.',
      '.attk.lmmk.Yyyk.',
      '.tssk.mbbk.yook.',
      '.kkkk.kkkk.kkkk.',
      '................'
    ],
    quantity:[
      '...kkkkkkkkkk...',
      '..kIIIIIIIIIvk..',
      '..kVbbbbbbbbvk..',
      '..kVkjgggggkvk..',
      '..kVkgbgbgbkvk..',
      '..kVbbbbbbbbvk..',
      '..kVvvvvvvvvvk..',
      '..kVwwbwwbyyvk..',
      '..kVlfblfboovk..',
      '..kVbbbbbbbbvk..',
      '..kVwwbwwbttvk..',
      '..kVlfblfbttvk..',
      '..kVvvvvvvvPVk..',
      '..kPPPPPPPPPPk..',
      '...kkkkkkkkkk...',
      '................'
    ],
    spatial:[
      '.......kk.......',
      '.....kkIIkk.....',
      '...kkIIIIIIkk...',
      '.kkIIIIVVVVIIkk.',
      '.kIIIVVVVVVVVIk.',
      '.kVkkIVVVVIIkvk.',
      '.kVVVkkIIkkvvPk.',
      '.kVVVVVkkvvvvPk.',
      '.kVVVVVIkvvvvPk.',
      '.kVVVVVIkvvvvPk.',
      '.kVVVVVIkvvvvPk.',
      '.kkVVVVIkvvvPkk.',
      '...kkVVIkvPkk...',
      '.....kkIPkk.....',
      '.......kk.......',
      '................'
    ],
    practical:[
      '.........kkkk...',
      '........kfwwk...',
      '.......kfwfk..k.',
      '.......kfflk.kfk',
      '.......kffllllfk',
      '.......kfflllmmk',
      '......kYYflmmmk.',
      '.....kYYokkkk...',
      '....kYYoBk......',
      '...kYYoBk.......',
      '..kYYoBk........',
      '.kYYoBk.........',
      'kYYoBk..........',
      'kYkoBk..........',
      'kyoBk...........',
      '.kkk............'
    ],
    analysis:[
      '................',
      '..........kkkkk.',
      '.........kjjjjk.',
      '..........kgggk.',
      '.....kk..kggkgk.',
      '....kjgkkggk.kk.',
      '...kjgkgggk.....',
      '..kjgkkkkk.kaak.',
      '.kjgk..kyykattk.',
      '.kgk...kyykattk.',
      '..k.kjjkookattk.',
      '.kppkggkookattk.',
      '.krrkggkooktssk.',
      '.khhkddkBBksddk.',
      '.kkkkkkkkkkkkkk.',
      '................'
    ],
    tables:[
      '................',
      '...kk......kk...',
      '..kcck....kcck..',
      '.kcppck..kcppck.',
      '.kpppppkkpppppk.',
      '.khrrpppppprrhk.',
      '..khrrpppprrhk..',
      '...khrrpprrhk...',
      '...kcpprrpcck...',
      '..kcppprrpppck..',
      '.kcppprhhppppck.',
      '.kppprhkkhrpppk.',
      '.khrrhk..khrrhk.',
      '..khhk....khhk..',
      '...kk......kk...',
      '................'
    ]
  };
  const cache=Object.create(null);
  for(const [name,rows] of Object.entries(marks)){
    const ink={};
    rows.forEach((r,y)=>{
      for(let x=0;x<r.length;){
        const c=r[x],a=x;
        while(r[x]===c)x++;
        if(c!=='.')ink[c]=(ink[c]||'')+'M'+a+' '+y+'h'+(x-a)+'v1H'+a+'Z';
      }
    });
    cache[name]='<svg class="px" aria-hidden="true" width="32" height="32" viewBox="0 0 16 16" shape-rendering="crispEdges">'+Object.keys(ink).map(c=>'<path fill="'+palette[c]+'" d="'+ink[c]+'"/>').join('')+'</svg>';
  }
  window.pixel=name=>cache[name]||'';
})();

;
// escape.js
// A private route budget. Only the totals survive generation.
// All odd/odd rooms are floor, separated by one corridor, gate or wall.
// Search that small, directed graph for routes without any backtracking.
window.Escape=(()=>{
 'use strict';
 function plan(m,r=Math.random,trace){
   const {w,h,tiles,start,exit}=m;
   const item=new Map(m.items.map(p=>[p.i,p.kind])), guards=new Set(m.mobs.map(p=>p.i));
   const ordinary=new Set(window.Lab.route(m,start,exit));
   const select=a=>a[Math.floor(r()*a.length)];
   const gear=['ladder','shot','potion'];
   // Keep the low-cost prefixes separately until a route has used at least
   // three charges. Two starting tools alone cannot pay for that route.
   function search(relax){
     const states=[];
     states[start]=[{cost:0,uses:0,free:0,ladder:true,shot:true,phase:0}];
     for(let y=1;y<h-1;y+=2)for(let x=1;x<w-1;x+=2){
       const u=x+y*w;
       if(!states[u])continue;
       for(const dir of [1,2]){
         if(dir===1?x>=w-2:y>=h-2)continue;
         const step=dir===1?1:w,mid=u+step,to=mid+step;
         const first=item.get(mid)==='gate',second=item.get(to)==='gate';
         const hazard=(i)=>guards.has(i)||item.get(i)==='trap';
         if(!relax&&(hazard(to)||hazard(mid)))continue;
         const slots=states[to]??=[];
         for(const last of states[u]){
           if(!last)continue;
           const opening=tiles[mid]===1||first&&!last.phase;
           // A one-tile wall can be vaulted, or broken and walked through.
           const choices=opening?['ladder','shot']:['walk'];
           for(const how of choices){
             const hop=how==='ladder';
             let {ladder,shot,free,uses,phase,cost}=last;
             const need=[],actions=[],land=[];
             const use=(tool)=>{
               if(tool==='ladder'&&ladder)ladder=false;
               else if(tool==='shot'&&shot)shot=false;
               else {free--;need.push(tool);}
               actions.push({tool,dir});uses++;
             };
             const move=(i,jumped=false)=>{
               if(!jumped)actions.push({tool:null,dir});
               phase=Math.max(0,phase-1);
               if(i!==exit&&!tiles[i]&&item.get(i)!=='gate'&&!hazard(i)&&i!==start+w&&i!==start+1){
                 land.push(i);free++;
               }
             };
             // Cover a landing on a scanner beyond a wall. No shot can
             // reach it while that wall is still intact.
             if(second&&phase<(hop?1:2)){
               if(!opening&&!first&&shot)use('shot');
               else if(!opening&&!first&&free&&r()<.3)use('shot');
               else {use('potion');phase=5;}
             }
             if(opening)use(how);
             if(free<0)continue;
             if(!hop)move(mid);
             move(to,hop);
             const shotCost=last.shot&&!last.ladder ? -.08 : .2;
             cost+=(uses-last.uses)*1.7+(how==='shot' ? shotCost : 0)
                    +(ordinary.has(to) ? .13 : 0)+(hazard(to)||hazard(mid)?20:0)
                    +r()*.26;
             const bucket=Math.min(3,uses);
             if(slots[bucket]&&slots[bucket].cost<=cost)continue;
             slots[bucket]={last,cost,free,uses,ladder,shot,phase,actions,need,land,to,mid,hop};
           }
         }
       }
     }
     return states[exit]?.[3];
   }
   const path=search(false)||search(true);
   // Degenerate layouts can have no monotone path with three usable
   // charges. In that case retain the standard route and provision a
   // slingshot refill between each pair of scanners.
   if(!path){
     const actions=[],spots=[];
     let from=start,uses=0;
     for(const to of ordinary){
       const dir=window.Lab.directions(from,w).indexOf(to);
       if(item.get(to)==='gate'){
         if(uses){
           const i=select(spots),pickup=m.items.find(o=>o.i===i);
           if(pickup)pickup.kind='shot';
           else m.items.push({i,kind:'shot'});
         }
         actions.push({dir,tool:'shot'});uses++;spots.length=0;
       }else spots.push(to);
       actions.push({dir,tool:null});from=to;
     }
     if(trace)trace(actions);
     return {moves:ordinary.size,energy:ordinary.size+uses,uses,pickups:uses-1};
   }
   const edges=[];
   for(let e=path;e.last;e=e.last)edges.push(e);
   edges.reverse();
   const actions=[],available=[],supplies=new Map(),safe=new Set([start,exit]);
   let moves=0;
   for(const e of edges){
     for(const tool of e.need){
       // Prefer existing pickups, then unused side corridors. Never put a
       // pickup on a scanner or on the first cheese at the maze entrance.
       const score=i=>item.get(i)===tool?0:gear.includes(item.get(i))?10:
          (ordinary.has(i)?4:2)+(item.has(i)?1:0);
       const best=Math.min(...available.map(score));
       const pos=select(available.filter(i=>score(i)===best));
       supplies.set(pos,tool);available.splice(available.indexOf(pos),1);
     }
     available.push(...e.land);actions.push(...e.actions);
     safe.add(e.to);if(!e.hop)safe.add(e.mid);
     moves+=e.hop?1:2;
   }
   // If every monotone path hit a spawn or trap, move only that obstacle
   // to a free branch. This leaves the ordinary route and all walls intact.
   const occupied=new Set([...item.keys(),...guards,...safe]);
   for(const p of [...m.mobs,...m.items.filter(o=>o.kind==='trap')]){
     if(!safe.has(p.i))continue;
     const cells=tiles.flatMap((wall,i)=>!wall&&!occupied.has(i)&&!ordinary.has(i)?[i]:[]);
     const ends=p.kind==='trap'?cells.filter(i=>window.Lab.walk(m,i).length===1):[];
     const i=select(ends.length?ends:cells);
     if(i==null)continue;
     p.i=i;if('from' in p)p.from=i;occupied.add(i);
   }
   for(const [i,kind] of supplies){
     const p=m.items.find(p=>p.i===i);
     if(p)p.kind=kind;
     else m.items.push({i,kind});
   }
   if(trace)trace(actions);
   return {moves,energy:moves+path.uses,uses:path.uses,pickups:supplies.size};
 }
 return {plan};
})();

;
// night.js
// The second campaign. All distances are in world units, time in visible seconds.
window.Night=(()=>{
'use strict';
const chapters=[
 null,
 {name:'The gap behind the dial',stamp:'18:42  /  Testing room',speaker:'Pip',
  story:['The little green door was painted on a wheel. I could see the same ten mazes bolted around its rim. This time I was standing on the other side of the glass.',
  'I heard my sister Kit through a grille. Two taps, a pause, then one. Our signal from the nest. I tapped back.',
  'The man in the white coat dropped his clipboard. “Nobody open that door.”'],
  goal:'Reach any green hiding spot before he catches you.',verb:'Stay out of reach',
  win:['I slid into the dark. His hand swept past twice. When the lights went out, the bolt scraped shut.',
  'From somewhere inside the machine came the sound of a lever dropping. Then another. Then another.']},
 {name:'The night shift',stamp:'21:08  /  Testing room',speaker:'Kit',
  story:['“They call it food restriction. The lever pays out a crumb. They leave us hungry enough to press it all night.”',
  'Kit showed me a row of empty cages. The injections had left her shaking too hard to stand. Our father had gone quiet after his last one. They had taken his cage away before morning.',
  '“There’s a loose pin in the tool cart. Get me out first. I know where they keep the others.”'],
  goal:'Find the wire pin and open Kit’s cage.',verb:'Free the family',
  win:['Kit and Bram pushed the feeder while I pulled. Sol crawled out of the chute with a folded strip of paper in her teeth.',
   'It was a receipt for 12,480 mice. Someone had signed across the bottom in green ink.']},
 {name:'Four sets of feet',stamp:'22:16  /  Service wing',speaker:'Sol',
  story:['“The cage number gets reused. A new mouse gets the same number the next day.” Sol turned the receipt over. She had written names all the way to the edges.',
  'Six banks of cages ran the length of the service wing. We could open them together. The release needed three separate floor switches held down while someone turned the wheel.',
  '“Call a mouse at each plate. I’ll take the one nearest the guard.”'],
  goal:'Post a mouse at each of three pressure plates.',verb:'Open the service wing',
  win:['The loading door rose an inch. Kit counted noses as mice streamed into the delivery yard. We could smell wet grass.',
  'The next truck was already at the gate. It carried six more banks of cages. Bram looked back at the building. “Who keeps ordering us?”']},
 {name:'The name on the badge',stamp:'23:37  /  Research offices',speaker:'Bram',
  story:['We followed the green signature back inside. The man in the white coat had left his badge beside a half-eaten sandwich.',
  'ELIAS VENN · PhD STUDENT · TEMPORARY ACCESS',
  'A voice memo was still playing. “My mother died waiting for this treatment. If I have to run ten thousand more trials to cure this cancer, I will.”',
  'His badge opened one floor. Someone else paid for the whole building.'],
  goal:'Collect Venn’s badge and find the signed orders.',verb:'Trace the money',
  win:['The institute director had ordered the deaths left out of the progress report. The green signature belonged to the chair of the Aster Foundation.',
  'The next grant would renew automatically at dawn. Its release console was across the courtyard.']},
 {name:'Before the board wakes',stamp:'04:53  /  Aster Foundation',speaker:'Kit',
  story:['“If we cut the power, they switch it back on. If we take the records, they call us a loss.”',
  'Kit spread the paper out. Every cage number had a name beside it. “Send them both. To every person who signed.”',
  'Two of us had to hold the archive open. A third would keep the transmitter alive. I would take the files to the board console.'],
  goal:'Station two mice at the archive switches.',verb:'Stop the next shipment',
  win:['At 05:12 the unedited ledger reached every trustee and the outside inspectors. By 05:19 the foundation had frozen the grant. The order for the next shipment disappeared from the screen.',
   'Back at the loading dock, the workers opened the cages by hand. Elias sat on the steps with his badge in his palm.',
   'Kit took my paw. Beyond the fence was a field with a thousand paths through it. We walked slowly, because we could.']}
];
const layouts=[
 [],
 ['machine 4.4 5.6 5 2.5','bench 12 4.7 5.5 2.4','cages 23 4 6.5 2.6','rack 9 10.7 2.3 4.8','tank 15 10 3 3','bench 22 10.2 5.6 2.1','box 4.1 12 3.1 2.5','bench 15.2 15.5 7.2 2.3','cages 24.1 16.5 4 2.6','crate 7.1 16.7 2.5 2.3'],
 null,
 ['cages 4.5 4.8 6 2.5','cages 5 10.2 6 2.3','cages 4.4 15.4 5.5 2.4','machine 12.9 5.8 3.4 6.5','rack 13.6 14.1 3 5.1','bench 21.5 5 6.7 2.5','machine 21 10.4 3.8 2.8','crate 19.5 16.4 3.5 2.6','box 25.1 14.7 2.7 3.3'],
 ['desk 5.5 4 6 2.5','desk 5.5 9.3 6 2.6','rack 5.5 14.3 5.5 2.4','server 12 6.2 2.4 7.6','desk 14 14.3 6 2.4','rack 18 5.4 3.1 4.4','desk 23.8 4.3 4.8 2.6','desk 22.8 11.1 6 2.5','server 23 16.8 5.6 2.2','box 15.8 9.9 2.2 2.1'],
 ['server 4 5.3 3 5.9','server 9.6 5.3 3 5.9','rack 6 12 6 2.5','desk 7.5 16.8 6 2.4','machine 15 4.4 3.3 3.8','server 15 12.3 3 7.6','server 21 5.4 3.1 6','server 24 11.5 4.7 2.8','desk 22.6 16.6 6.5 2.2','box 18.8 11.7 2 2']
];
layouts[2]=layouts[1];
const P=(id,x,z,kind,label,requires='',msg='',test=0)=>({id,x,z,kind,label,req:requires.split(' ').filter(Boolean),msg,test});
const points=[
 [],
 [P('vent',2,2,'hide','Floor vent'),P('cloth',26,7,'hide','Linen bin'),P('pipe',17.4,18.5,'hide','Drain pipe')],
 [P('pin',7,7.4,'tool','Take wire pin','','The bent pin fits the latch on Kit’s cage.'),
  P('kit',24,14.2,'cage','Pick Kit’s lock','pin','Kit is out. She can lift the cover on the fuse drawer.',1),
  P('fuse',11,2.4,'tool','Lift the fuse with Kit','kit','Kit passes you the glass fuse. Restore power to the release panel.'),
  P('panel',2.3,7.6,'power','Repair the feeder','fuse','The feeder lights turn green. Two locks are still engaged.',1),
  P('bram',21.3,6.45,'cage','Release Bram','panel','Bram remembers the way to the loading dock.',1),
  P('sol',12.1,13.45,'cage','Unjam Sol’s chute','panel','Sol is carrying a receipt. The maintenance hatch is clear.',1),
  P('hatch',26.5,11.9,'vent','Enter the service duct','sol bram')],
 [P('north',3,2.1,'pad','Hold the north plate','','Kit is holding the north plate.'),
  P('east',23,7.45,'pad','Hold the east plate','','Bram locks the east plate down.'),
  P('south',9.6,17.6,'pad','Hold the south plate','','Sol stays behind at the south plate.'),
  P('release',16.8,10.2,'switch','Turn the release wheel','north east south','Every cage opens. The others are waiting by the loading door.',1),
  P('yard',26.4,2,'exit','Slip into the yard','release')],
 [P('badge',6.7,11.45,'tool','Borrow Venn’s badge','','It opens the records cabinet. The director’s desk is on the right.'),
  P('order',22.8,6.6,'file','Copy the orders','badge','Standing order signed by the institute director. Find the missing pages.',1),
  P('ledger',4.2,1.8,'file','Take the original ledger','badge','The deaths are missing from the funded report.'),
  P('contract',19,14.1,'terminal','Compare the ledgers','order ledger','Aster Foundation · Adjacent building · Renewal at 06:00.',2),
  P('bridge',26.5,8.5,'exit','Cross the courtyard','contract')],
 [P('archive1',1.4,3,'pad','Hold archive A','','Kit braces the first archive relay.'),
  P('archive2',25.6,6,'pad','Hold archive B','','Bram catches the second relay.'),
  P('files',11.55,10.6,'terminal','Attach both ledgers','archive1 archive2','Both files are attached. Bring Sol to the transmitter.',2),
  P('relay',24.7,14.3,'pad','Power the transmitter','files','Sol holds the contacts shut. The board console is live.'),
  P('board',15,1.35,'terminal','Send the evidence','relay','The evidence is out. Reach the service lift.',2),
  P('field',1.4,18.3,'exit','Ride down to the yard','board')]
];
const starts=[null,[3.3,17.6],[2,17.4],[1.35,18.4],[2.4,17.7],[14.6,18.5]];
const patrols=[
 [],
 [[[12,10.8],[2,9],[12,1.7],[26,8.1],[18.6,13.6],[9,18.2]]],
 [],
 [[[16.9,6.8],[16.7,17],[9.9,10.4],[2,7.3],[9.7,1.5],[23,2.1]]],
 [[[10,5],[1.25,7],[9.5,16.4],[14,11.5]],[[20.4,15],[26.5,8.5],[14.5,1.7],[19.8,8.4]]],
 [[[1.5,10.4],[11.7,9.7],[12.1,18.4],[2,14.8]],[[25.4,3],[18,9],[18,18.4],[26.6,14.5]],[[14.4,7.5],[7,1.3],[18.2,1.3],[20,10]]]
];
const map=stage=>({w:28,h:20,stage,points:points[stage],blocks:layouts[stage].map(row=>{
 const [kind,x,z,w,d]=row.split(' ');return {kind,x:+x,z:+z,w:+w,d:+d};
})});
const actor=(x,z)=>({x,z,yaw:Math.PI,moving:false});
const family=()=>['Kit','Bram','Sol'];
function start(stage,location){
 const [x,z]=location||starts[stage],n=stage>=3?3:0;
 const a={...actor(x,z),stage,elapsed:0,done:{},active:[],target:null,guards:[],friends:[],energy:1,noise:0,lure:0,grace:1.25,caught:0,flash:0,checked:{},log:[],mode:'intro',checkpoint:[x,z],trail:[],journal:[],hidden:false};
 for(let i=0;i<n;i++)a.friends.push({...actor(x,z),name:family()[i],hold:null});
 resetGuards(a);
 return a;
}
function resetGuards(a){
 a.guards=patrols[a.stage].map(([p],j)=>({...actor(...p),j,way:1,alert:a.stage===1,seen:a.stage===1?9:0,last:{x:a.x,z:a.z},repath:0,path:[],yaw:Math.atan2(a.x-p[0],a.z-p[1])}));
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function free(m,x,z,r=.27){
 if(x<r||z<r||x>m.w-r||z>m.h-r)return false;
 return !m.blocks.some(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r);
}
function sight(m,a,b,r=.05){
 const n=Math.ceil(dist(a,b)*4);
 for(let i=1;i<n;i++)if(!free(m,a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,r))return false;
 return true;
}
function slide(m,a,dx,dz,r){
 const x=a.x,z=a.z;
 if(free(m,x+dx,z,r))a.x+=dx;
 if(free(m,a.x,z+dz,r))a.z+=dz;
 a.moving=Math.abs(a.x-x)+Math.abs(a.z-z)>.0001;
 if(a.moving)a.yaw=Math.atan2(a.x-x,a.z-z);
}
const grids=new WeakMap();
function nav(m,r){
 if(!grids.has(m))grids.set(m,{});
 const grid=grids.get(m);
 if(grid[r])return grid[r];
 const w=2*m.w,h=2*m.h,pts=Array.from({length:w*h},(_,i)=>({x:(i%w+.5)/2,z:(Math.floor(i/w)+.5)/2}));
 const ok=pts.map(p=>free(m,p.x,p.z,r));
 const adj=pts.map((p,i)=>!ok[i]?[]:[i+w,i-w,i+1,i-1].filter(j=>ok[j]&&dist(p,pts[j])<.6));
 const nearest=p=>{
  const i=Math.floor(p.z*2)*w+Math.floor(p.x*2);
  if(ok[i])return i;
  let best=1e6,n;
  pts.forEach((u,j)=>{if(ok[j]&&dist(p,u)<best){best=dist(p,u);n=j;}});return n;
 };
 return grid[r]={nearest,pts,adj};
}
function pathTo(m,a,b,r=.27){
 if(sight(m,a,b,r)&&free(m,b.x,b.z,r))return [{x:b.x,z:b.z}];
 const {nearest,pts,adj}=nav(m,r),u=nearest(a),v=nearest(b);
 const q=[u],back=new Int32Array(pts.length);back.fill(-1);back[u]=u;
 for(let i=0;i<q.length&&back[v]<0;i++)for(const j of adj[q[i]])if(back[j]===-1){back[j]=q[i];q.push(j);}
 if(back[v]<0)return [];
 const path=[];for(let i=v;i!==u;i=back[i])path.unshift(pts[i]);
 if(free(m,b.x,b.z,r))path.push({x:b.x,z:b.z});
 return path;
}
function walkTo(m,a,dest,r,speed,dt){
 a.repath=(a.repath||0)-dt;
 if(a.repath<=0||!a.path?.length){
  a.path=pathTo(m,a,dest,r);a.repath=.34;
 }
 while(a.path.length>1&&(dist(a,a.path[0])<.13||sight(m,a,a.path[1],r)))a.path.shift();
 const p=a.path[0];if(!p){a.moving=false;return;}
 const n=dist(a,p),move=Math.min(1,speed*dt/Math.max(.001,n));
 slide(m,a,(p.x-a.x)*move,(p.z-a.z)*move,r);
}


function nearby(m,a){
 let best=null;
 for(const p of m.points){
  if(a.done[p.id]||dist(a,p)>1.26||!sight(m,a,p,.01))continue;
  if(!best||dist(a,p)<dist(a,best))best=p;
 }
 return best;
}
function update(m,a){
 const next=m.points.filter(p=>!a.done[p.id]&&p.req.every(k=>a.done[k]));
 a.active=next.map(p=>p.id);
 next.sort((p,q)=>dist(p,a)-dist(q,a));
 a.target=next[0]?.id||null;
 return next[0];
}
function restart(m,a){
 a.x=a.checkpoint[0];a.z=a.checkpoint[1];a.grace=3;a.lure=0;a.noise=0;a.energy=1;
 a.trail=[];a.moving=false;a.mode='play';a.exhausted=false;
 for(const f of a.friends)if(!f.hold)Object.assign(f,actor(a.x,a.z),{path:[]});
 resetGuards(a);update(m,a);
}
function complete(m,a,p){
 a.done[p.id]=true;a.checkpoint=[p.x,p.z];a.flash=1.9;a.grace=1.5;
 if(p.kind==='cage')a.friends.push({...actor(p.x,p.z),name:p.id[0].toUpperCase()+p.id.slice(1),hold:null});
 if(p.kind==='pad'){
  const names={north:'Kit',east:'Bram',south:'Sol',archive1:'Kit',archive2:'Bram',relay:'Sol'};
  const f=a.friends.find(f=>f.name===names[p.id]);if(f){f.hold=p.id;f.repath=0;}
 }
 if(p.id==='release'||p.id==='board')for(const f of a.friends)f.hold=null;
 if(p.msg)a.journal.push(p.msg);
 update(m,a);
 if(p.kind==='hide'||p.kind==='vent'||p.kind==='exit')a.mode='won';
 return p.msg;
}
function act(m,a){
 const p=nearby(m,a);
 if(!p)return {msg:'Move closer to a glowing marker.'};
 if(!a.active.includes(p.id))return {msg:'First · '+m.points.find(x=>x.id===a.target)?.label};
 if(['release','files','board'].includes(p.id)){
  const late=a.friends.find(f=>f.hold&&dist(f,m.points.find(x=>x.id===f.hold))>.43);
  if(late)return {msg:'Wait for '+late.name+' to reach the switch.'};
 }
 if(p.test>(a.checked[p.id]||0))return {puzzle:p.id};
 return {msg:complete(m,a,p)};
}
function solve(m,a,id,ok){
 const p=m.points.find(x=>x.id===id);
 if(!p?.test||a.mode!=='play'||!a.active.includes(id)||nearby(m,a)!==p)return {msg:'Move closer to an active lock.'};
 if(!ok)return {msg:'Lock held. Try again or move away.'};
 const n=a.checked[p.id]=(a.checked[p.id]||0)+1;
 if(n<p.test)return {msg:'First contact closed. One more to go.',again:true};
 return {msg:complete(m,a,p)};
}
function lure(a){
 if(a.noise>0||!a.guards.length)return false;
 a.lure=4.3;a.noise=12;a.decoy={x:a.x,z:a.z};return true;
}
function tick(m,a,cmd,dt){
 if(a.mode!=='play')return;
 a.elapsed+=dt;a.grace=Math.max(0,a.grace-dt);a.flash=Math.max(0,a.flash-dt);
 a.noise=Math.max(0,a.noise-dt);a.lure=Math.max(0,a.lure-dt);
 const n=Math.hypot(cmd.x,cmd.z),running=n>0&&cmd.run&&!a.exhausted;
 const v=(running?6.35:3.85)*dt/Math.max(1,n);
 slide(m,a,cmd.x*v,cmd.z*v,.27);
 a.energy=Math.max(0,Math.min(1,a.energy+(running?-.34:.19)*dt));
 if(a.energy<=0)a.exhausted=true;
 if(a.energy>.37)a.exhausted=false;
 update(m,a);
 if(a.stage===1){
  const p=nearby(m,a);
  if(p?.kind==='hide'){complete(m,a,p);return;}
 }
 if(!a.trail.length||dist(a,a.trail[0])>.17){
  a.trail.unshift({x:a.x,z:a.z});a.trail.length=Math.min(a.trail.length,32);
 }
 a.friends.forEach((f,i)=>{
  const p=f.hold?m.points.find(x=>x.id===f.hold):a.trail[Math.min(a.trail.length-1,(i+1)*4)];
  if(dist(f,p)>(f.hold?.07:.28))walkTo(m,f,p,.2,6.95,dt);
  else f.moving=false;
 });
 for(const g of a.guards){
   const d=dist(g,a),cos=(Math.sin(g.yaw)*(a.x-g.x)+Math.cos(g.yaw)*(a.z-g.z))/Math.max(.01,d);
   const sees=d<8&&(cos>.5736||d<2.2||g.alert&&d<4.8)&&sight(m,g,a);
   const heard=running&&d<5.5;
   if(a.lure>0&&d>1.35){
    g.last=a.decoy;g.seen=.65;
   }else if(sees||heard){
    g.last={x:a.x,z:a.z};g.seen=sees?3.6:1.2;
   }else g.seen=Math.max(0,g.seen-dt);
   g.alert=g.seen>0;
   const route=patrols[a.stage][g.j];
   if(!g.alert&&dist(g,routePoint(route[g.way]))<.7){g.way=(g.way+1)%route.length;g.repath=0;}
   const target=g.alert?g.last:routePoint(route[g.way]);
   const speed=g.alert?(a.stage===1?4.2:3.84+a.stage*.19):1.48+a.stage*.14;
   walkTo(m,g,target,.41,speed,dt);
   if(dist(g,a)<.83&&a.grace<=0&&sight(m,g,a)){
     a.caught++;a.mode='caught';return;
   }
 }
}
function routePoint([x,z]){return {x,z};}
return {map,chapters,start,free,sight,dist,pathTo,tick,act,solve,restart,update,lure,nearby};
})();


;
// actors.js
/* Lab cast. Build each rigid part as one indexed, vertex-coloured mesh. */
(()=>{
'use strict';
const TAU=Math.PI*2;
window.labActor=function(type,index=0){
 const T=window.THREE||THREE;
 const material=new T.MeshStandardMaterial({vertexColors:true,metalness:.026,roughness:.69});
 const root=new T.Group();root.name=type+' '+index;
 function pivot(parent,x=0,y=0,z=0){
   const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o;
 }
 const pending=new Map(),shapes={};
 const V=(x,y,z)=>new T.Vector3(x,y,z);
 const sphere=(a=10,b=7)=>shapes[a+'/'+b]??=new T.SphereGeometry(1,a,b);
 const cube=new T.BoxGeometry(1,1,1);
 const axis=V(0,1,0);
 const temp=new T.Matrix4(),quat=new T.Quaternion(),norm=new T.Matrix3(),v=V(),n=V(),color=new T.Color();
 function batch(parent,g,c,x,y,z,w=1,h=1,d=1,ax=0,ay=0,az=0){
   if(!pending.has(parent))pending.set(parent,{p:[],c:[],n:[],i:[]});
   const dst=pending.get(parent),start=dst.p.length/3;
   const a=g.attributes.position,b=g.attributes.normal;
   temp.compose(V(x,y,z),ax?.isQuaternion?ax:quat.setFromEuler(new T.Euler(ax,ay,az,'YXZ')),V(w,h,d));
   norm.getNormalMatrix(temp);color.set(c);
   const gain=c===0x25ddff||c===0xff5554||c===0xffdd68?1.45:1;
   for(let i=0;i<a.count;i++){
     v.fromBufferAttribute(a,i).applyMatrix4(temp);n.fromBufferAttribute(b,i).applyNormalMatrix(norm);
     dst.p.push(v.x,v.y,v.z);dst.n.push(n.x,n.y,n.z);
     const k=gain*(.948+.052*n.y);
     dst.c.push(color.r*k,color.g*k,color.b*k);
   }
   if(g.index){for(let i=0;i<g.index.count;i++)dst.i.push(start+g.index.getX(i));}
   else for(let i=0;i<a.count;i++)dst.i.push(start+i);
 }
 function ball(o,c,x,y,z,w,h,d,ax=0,ay=0,az=0,detail=10){
   batch(o,sphere(detail,Math.max(4,Math.round(detail*.67))),c,x,y,z,w,h,d,ax,ay,az);
 }
 function box(o,c,x,y,z,w,h,d,ax=0,ay=0,az=0){batch(o,cube,c,x,y,z,w,h,d,ax,ay,az);}
 function rod(o,c,a,b,r,s=r,segments=8,aspect=1){
   const start=V(...a),end=V(...b),delta=end.clone().sub(start),len=delta.length(),mid=start.lerp(end,.5);
   const key=[s/r,segments].join(':');
   const g=shapes[key]??=new T.CylinderGeometry(s/r,1,1,segments,1);
   batch(o,g,c,mid.x,mid.y,mid.z,r,len,r*aspect,new T.Quaternion().setFromUnitVectors(axis,delta.normalize()));
 }
 function cat(o,c,coords,r,seg=9,sides=5){
   const curve=new T.CatmullRomCurve3(coords.map(p=>V(...p)));
   batch(o,new T.TubeGeometry(curve,seg,r,sides,false),c,0,0,0);
 }
 function mesh(parent,g,mat=material){
   const m=new T.Mesh(g,mat);m.castShadow=m.receiveShadow=true;parent.add(m);return m;
 }
 function finish(){
   for(const [o,data] of pending){
     const g=new T.BufferGeometry();
     for(const [attr,name] of [['position','p'],['normal','n'],['color','c']])g.setAttribute(attr,new T.Float32BufferAttribute(data[name],3));
     g.setIndex(data.i);g.computeBoundingSphere();mesh(o,g);
   }
   pending.clear();
 }
 const leader=type==='mouse',phase=index*2.33+(leader?0:1.4);
 const result=type==='guard'?scientist():mouse();
 finish();return result;

 function mouse(){
   const [fur,back,light,trim,high]=leader?[0xa9b4d9,0x6677a8,0xf5f1fa,0x026dc4,0x25ddff]:
      [[0xeab387,0xb66d59,0xffefd6,0xa32049,0xff617f],
       [0xf4e3d4,0xae9d9b,0xfffaf4,0x077865,0x44ffd0],
       [0x667390,0x394765,0xb8c3d2,0xaa600d,0xffdd68],
       [0xbca79f,0x886c71,0xffeddb,0x7126a6,0xe8a2ff]][index%4];
   const pink=0xff99a9,rose=0xca557b,ink=0x142039;
   const body=pivot(root,0,.184,0),head=pivot(body,0,.119,.176);
   ball(body,fur,0,.001,-.048,.15,.141,.227,.02,0,0,14);
   ball(body,light,0,-.055,.008,.136,.099,.18,-.12);
   ball(body,back,0,.053,-.062,.129,.102,.20,.08);
   for(const s of [-1,1])ball(body,fur,s*.089,-.018,-.133,.084,.109,.119,.45);
   // Double-fold scarf and tied knot.
   ball(body,trim,0,.081,.086,.169,.111,.117,-.65);
   ball(body,high,0,.104,.081,.171,.101,.098,-.64);
   ball(body,trim,-.076,.17,.022,.062,.047,.055);
   ball(body,high,-.087,.182,.025,.046,.035,.052);
   const streamer=pivot(body,-.07,.178,.016);
   cat(streamer,high,[[0,0,0],[-.057,.04,-.056],[-.084,.025,-.122],[-.139,.056,-.193]],.027);
   rod(streamer,high,[-.136,.055,-.188],[-.158,.076,-.254],.029,.003,7);
   cat(streamer,trim,[[0,0,0],[-.014,.05,-.087],[-.025,.017,-.158]],.021);
   rod(streamer,trim,[-.025,.017,-.158],[-.018,.018,-.22],.022,.002,7);
   // Head slopes into the muzzle. Highlight the back of the ears from overhead too.
   ball(head,fur,0,0,0,.166,.151,.163,.08,0,0,16);
   ball(head,light,0,-.057,.066,.16,.088,.129,.05,0,0,12);
   ball(head,fur,0,-.015,.139,.091,.072,.09,.10);
   ball(head,ink,0,-.076,.16,.064,.036,.044);
   ball(head,pink,0,-.084,.178,.042,.017,.024);
   ball(head,rose,0,-.02,.218,.039,.03,.027);
   ball(head,pink,0,-.014,.222,.038,.026,.029);
   ball(head,0xfff9ea,-.013,-.004,.247,.009,.006,.006,0,0,0,6);
   for(let i=0;i<3;i++)rod(head,i===1?light:fur,[(i-1)*.043,.128,.02],[(i-1)*.054,.174-i*.009,-.068],.046,.002);
   const eyes=pivot(head,0,.013,.115),ears=[];
   for(const s of [-1,1]){
     const ear=pivot(head,s*.122,.111,-.051);ears.push({s,ear});
     ball(ear,back,0,0,0,.111,.124,.046,0,0,0,12);
     ball(ear,fur,0,.006,.002,.108,.119,.045,0,0,0,12);
     ball(ear,rose,0,-.001,.017,.093,.102,.04,0,0,0,12);
     ball(ear,pink,0,-.01,.024,.082,.085,.037);
     ball(ear,0xf7a0b4,0,.007,-.027,.079,.089,.028);
     ball(head,light,s*.072,-.049,.141,.077,.061,.061,0,s*.33);
     box(head,0xfffee9,s*.014,-.07,.203,.024,.044,.018,-.12,s*.16);
     ball(eyes,0xfdf5ff,s*.101,0,-.006,.051,.064,.034,-.10,s*.6);
     ball(eyes,ink,s*.104,.004,.006,.044,.059,.034,-.08,s*.59,0,12);
     ball(eyes,0x040d23,s*.104,.008,.014,.033,.048,.035,0,s*.58);
     ball(eyes,0xffffff,s*.117,.029,.04,.013,.016,.012,0,0,0,7);
     ball(eyes,0x72d9ff,s*.123,-.014,.035,.006,.007,.005,0,0,0,6);
     rod(head,back,[s*.066,.089,.114],[s*.131,.093,.065],.011,.005);
     for(const v of [-1,1])rod(head,light,[s*.094,-.057,.177],[s*.217,-.041+v*.033,.175-v*.035],.0036,.001,4);
   }
   const paws=[];
   for(const s of [-1,1])for(const front of [true,false]){
     const x=s*(front?.102:.113),z=front?.104:-.138;
     const paw=pivot(root,x,0,z);
     ball(paw,front?fur:back,0,.088,0,.049,.079,.05,front?-.32:.35,0,0,8);
     ball(paw,pink,0,.035,.039,.047,.031,.072,-.14,0,0,8);
     for(const f of [-1,0,1])ball(paw,pink,.023*f,.029,.088-.01*Math.abs(f),.015,.015,.031,0,.19*f,0,6);
     paws.push({paw,x,z,s,front});
   }
   // A tapered, flexing tail with a fixed index stream.
   const seg=14,sides=6,tailGeo=new T.BufferGeometry(),idx=[],P=new Float32Array((seg+1)*sides*3),N=new Float32Array(P.length);
   const pos=new T.BufferAttribute(P,3).setUsage(T.DynamicDrawUsage),normal=new T.BufferAttribute(N,3).setUsage(T.DynamicDrawUsage);
   tailGeo.setAttribute('position',pos);tailGeo.setAttribute('normal',normal);
   for(let u=0;u<seg;u++)for(let j=0;j<sides;j++){
     const a=u*sides+j,b=u*sides+(j+1)%sides;
     idx.push(a,a+sides,b,b,a+sides,b+sides);
   }
   tailGeo.setIndex(idx);tailGeo.boundingSphere=new T.Sphere(V(0,.14,-.311),.32);
   const tailMesh=mesh(root,tailGeo,new T.MeshStandardMaterial({color:pink,roughness:.66}));
   tailMesh.castShadow=false;
   const ring=Array.from({length:sides},(_,i)=>[Math.cos(TAU*i/sides),Math.sin(TAU*i/sides)]);
   function tail(t,moving){
     let k=0;
     for(let j=0;j<=seg;j++){
       const u=j/seg,r=.021-.017*u;
       const a=Math.sin(4.9*u-t*(moving?6:1.8)),x=u*(.096*a+.076),y=.156-.074*Math.sin(2.3*u)+u*(.026*Math.cos(6*u-t*3)+.057*u);
       for(const [co,si] of ring){
         N[k]=co;P[k++]=x+co*r;N[k]=si;P[k++]=y+si*r;N[k]=0;P[k++]=-.226-.211*u;
       }
     }
     pos.needsUpdate=normal.needsUpdate=true;
   }
   function animate(t,moving,alert){
     const tm=t+phase,p=tm*26,rest=Math.sin(tm*3.25),stride=Math.sin(p);
     body.position.y=.188+(moving?.014*Math.sin(2*p):.005*rest);
     body.rotation.set(moving?.053*stride:-.017*rest,moving?.051*stride:.012*rest,moving?.033*Math.cos(p):0);
     head.rotation.set((moving?.082:-.075)+(alert?-.18:0)-rest*.052,(moving?.038*stride:.23*Math.sin(tm*1.9)),moving?0:.052*rest);
     eyes.scale.y=(tm*1.29)%4.9<.102?.055:1;
     streamer.rotation.x=.046+(moving?.34*Math.cos(p*.58):.066*rest);
     streamer.rotation.y=.25*Math.sin(tm*(moving?11:2.15));
     for(const {ear,s} of ears){
       const flick=!moving&&Math.sin(tm*2.81+s)>.91?.18*Math.sin(tm*40):0;
       ear.rotation.set(-.06+(moving?-.101*stride:flick),s*.4,s*(-.55+.105*rest+(alert?.21:0)));
     }
     for(const {paw,x,z,s,front} of paws){
       const f=p+(front?0:Math.PI)+(s>0?0:Math.PI);
       const lift=moving?Math.max(0,Math.sin(f)):0;
       paw.position.set(x+s*.013*lift,.047*lift,z+(moving?-.068*Math.cos(f):0));
       paw.rotation.x=-.25*lift;
     }
     tail(tm,moving);
   }
   animate(.26,false,false);return {root,animate};
 }


 function scientist(){
   const senior=index>0;
   const coat=senior?0x42516a:0xe6f0fb,seam=senior?0x202839:0x9eadc2,lapel=senior?0x718998:0xffffff;
   const skin=[0xe7ae90,0xb17b65,0xe7c19e][index%3],shadow=[0xad7663,0x734737,0x987869][index%3];
   const hair=senior?0x383444:0x39222a,glint=senior?0x5f6775:0x644136,ink=0x172035,blue=senior?0x24344c:0x126acc,teal=0x25ddff;
   const legs=[],arms=[],torso=pivot(root,0,1.80,0),head=pivot(torso,0,1.73,0);
   const suit=0x30384f,sole=0x11192c;
   ball(torso,suit,0,.025,0,.437,.257,.266);
   rod(torso,coat,[0,.16,0],[0,1.42,0],.435,.562,14,.59);
   ball(torso,coat,0,1.36,0,.578,.23,.333,0,0,0,14);
   // Coat skirts, center opening, storm flap belt and topstitch.
   rod(torso,coat,[0,-.54,0],[0,.28,0],.563,.438,16,.61);
   rod(torso,seam,[0,.218,0],[0,.266,0],.462,.456,16,.61);
   box(torso,seam,0,.092,-.294,.033,1.20,.021,-.041);
   box(torso,seam,0,1.189,-.313,.02,.668,.018,-.068);
   box(torso,ink,0,1.193,.306,.291,.565,.052,.07);
   box(torso,senior?0xf8bc59:0x1c819d,0,1.245,.346,.068,.53,.024,.054);
   rod(torso,skin,[0,1.519,0],[0,1.872,0],.179,.165,10);
   for(const s of [-1,1]){
     box(torso,lapel,s*.187,1.199,.321,.149,.832,.039,.055,0,-s*.41);
     box(torso,lapel,s*.269,1.451,.29,.185,.309,.058,.07,s*.23,s*.72);
     box(torso,seam,s*.319,.037,.228,.239,.29,.036,.04,s*.41);
     box(torso,coat,s*.317,.023,.234,.224,.246,.038,.04,s*.41);
     box(torso,seam,s*.107,-.159,.297,.014,.751,.022,-.097,0,-s*.204);
     box(torso,lapel,s*.123,.943,-.285,.015,.592,.017,-.077);
   }
   for(let i=0;i<4;i++)ball(torso,seam,.04,.703-.198*i,.307-.014*i,.023,.023,.013,0,0,0,6);
   // ID, lab insignia, pocket card and marker pens.
   box(torso,ink,-.319,1.065,.307,.216,.275,.033,0,-.327);
   box(torso,0xf5ffff,-.324,1.065,.323,.19,.239,.023,0,-.327);
   box(torso,0x138aad,-.332,1.15,.339,.181,.05,.012,0,-.327);
   box(torso,0x314764,-.371,1.052,.328,.06,.074,.016,0,-.327);
   box(torso,seam,-.298,1.055,.349,.069,.028,.01,0,-.327);
   box(torso,0x253548,-.326,.987,.34,.136,.021,.013,0,-.327);
   box(torso,seam,.304,1.039,.291,.215,.163,.045,0,.312);
   for(let j=0;j<3;j++)box(torso,[teal,0xde5756,ink][j],.224+j*.047,1.168,.314-.013*j,.026,.129,.031,0,.31,.02*j);
   if(senior){
     for(let k=0;k<3;k++)box(torso,0xffdd68,0,1.02+.13*k,-.337,.45,.053,.023,-.09);
   }else{
     box(torso,0x1e395d,0,1.188,-.333,.51,.261,.03,-.07);
     box(torso,teal,0,1.193,-.35,.322,.042,.017,-.07);
     box(torso,teal,0,1.193,-.353,.043,.209,.02,-.07);
   }
   // Cheeks, lower jaw, nose, swept brows, wire rims and temple arms.
   ball(head,skin,0,.332,.024,.306,.372,.302,0,0,0,16);
   ball(head,shadow,0,.181,.09,.244,.192,.213);
   ball(head,skin,0,.194,.105,.241,.188,.205);
   ball(head,skin,0,.221,.276,.06,.109,.093,-.23);
   cat(head,0x6d3635,[[-.108,.126,.298],[-.025,.106,.308],[.108,.139,.299]],.011,5);
   for(const s of [-1,1]){
     ball(head,skin,s*.287,.261,.001,.061,.092,.049);
     ball(head,shadow,s*.312,.262,.02,.038,.061,.029);
     ball(head,0xa66c61,s*.119,.31,.27,.091,.053,.04,0,s*.275);
     ball(head,0xfff6ec,s*.12,.292,.285,.074,.034,.039,0,s*.28);
     ball(head,0x008096,s*.11,.289,.323,.029,.033,.013,0,s*.27);
     ball(head,ink,s*.11,.284,.333,.014,.025,.01);
     rod(head,hair,[s*.041,.336,.34],[s*.224,.39,.25],.027,.013);
     const ring=new T.TorusGeometry(.103,.0095,5,16);
     batch(head,ring,0x293950,s*.129,.272,.326,1,.92,1,.06,s*.235);
     rod(head,ink,[s*.226,.276,.297],[s*.305,.329,.002],.011,.009);
     rod(head,teal,[s*.113,.206,.344],[s*.196,.219,.319],.009,.006);
     rod(head,0xa8effa,[s*.17,.351,.33],[s*.207,.315,.319],.009,.003);
     rod(head,shadow,[s*.13,.088,.264],[s*.16,.126,.268],.012,.004);
   }
   cat(head,ink,[[-.032,.29,.345],[0,.303,.353],[.032,.29,.345]],.011,5);
   ball(head,hair,0,.471,-.048,.33,.295,.323,-.31,0,0,14);
   ball(head,hair,0,.334,-.158,.305,.231,.17);
   for(const s of [-1,1]){
     ball(head,hair,s*.261,.454,.031,.062,.176,.152,.322);
     rod(head,hair,[s*.259,.537,.051],[s*.28,.224,.107],.076,.009);
     rod(head,hair,[s*.213,.404,-.135],[s*.28,.134,-.188],.092,.011);
     if(senior)ball(head,ink,s*.309,.296,.011,.058,.105,.106);
   }
   for(let j=0;j<8;j++){
     const x=(j-3.5)*.073,dy=.069*Math.sin(j*4.5);
     const hz=.178-x*x;
     ball(head,j%3===1?glint:hair,x,.576+dy*.48,hz,.097,.131,.166,-.56,.13,-.33,8);
     if(!senior)rod(head,j%3===1?glint:hair,[x,.543+dy,hz+.074],[x-.065,.384+dy,hz+.183],.064,.006);
   }
   for(const s of [-1,1]){
     const thigh=pivot(root,s*.197,1.788),shin=pivot(thigh,0,-.846,0),foot=pivot(shin,0,-.846,0);
     legs.push({s,thigh,shin,foot});
     rod(thigh,suit,[0,0,0],[0,-.849,0],.189,.137,10,1.1);
     ball(shin,suit,0,0,0,.139,.139,.147);
     rod(shin,suit,[0,0,0],[0,-.814,0],.141,.11,10,1.09);
     rod(shin,ink,[0,-.644,0],[0,-.803,0],.131,.129);
     box(foot,sole,0,-.145,.081,.269,.067,.482);
     ball(foot,ink,0,-.062,.093,.145,.116,.248);
     ball(foot,ink,0,.014,-.016,.127,.14,.141);
     for(let i=0;i<2;i++)box(foot,0x60718e,0,.027+.025*i,.198-.061*i,.159,.022,.023);
     const shoulder=pivot(torso,s*.562,1.427,0),lower=pivot(shoulder,0,-.656,0);
     arms.push({s,shoulder,lower});
     ball(shoulder,coat,0,-.074,0,.183,.226,.192);
     rod(shoulder,coat,[0,-.08,0],[0,-.662,0],.184,.142,10);
     if(senior)rod(shoulder,0xffdd68,[0,-.276,0],[0,-.324,0],.184,.181);
     ball(lower,coat,0,0,0,.15,.155,.149);
     rod(lower,coat,[0,0,0],[0,-.585,0],.147,.112,10);
     rod(lower,seam,[0,-.461,0],[0,-.55,0],.136,.128);
     rod(lower,blue,[0,-.54,0],[0,-.678,0],.119,.091);
     ball(lower,blue,0,-.736,0,.109,.158,.126);
     ball(lower,blue,-s*.078,-.706,.075,.058,.109,.061,-.56);
     for(let k=0;k<4;k++)ball(lower,blue,-s*.028,-.82,.078-.052*k,.063,.078,.036,0,0,-s*.41,6);
     if(s===1){
       // Handheld assay reader with a bright lens.
       rod(lower,ink,[-.067,-.749,-.189],[-.067,-.749,.199],.071,.086);
       rod(lower,0x6792ac,[-.067,-.749,.139],[-.067,-.749,.265],.071,.125);
       rod(lower,ink,[-.067,-.749,.245],[-.067,-.749,.309],.125,.125);
       rod(lower,senior?0xffdd68:0xff5554,[-.067,-.749,.301],[-.067,-.749,.321],.108,.108);
     }
   }
   function animate(t,moving,alert){
     const tm=t+phase,rest=Math.sin(tm*2.8);
     const phi=tm*(alert?11.4:7.5),walk=moving?1:0,bob=walk*.041*Math.cos(2*phi);
     const y=1.798-bob+(moving?0:.009*rest);
     torso.position.y=y;
     torso.rotation.set((alert?.333:.158)+.022*rest,walk*.13*Math.cos(phi)+(!moving?.115*Math.sin(tm*1.67):0),walk*.052*Math.sin(phi));
     head.rotation.set((alert?.253:.273)+.064*rest,alert?.07*Math.sin(tm*2.1):.374*Math.sin(tm*1.8),.048*Math.cos(tm*1.71));
     for(const {s,thigh,shin,foot} of legs){
       const swing=phi+(s>0?0:Math.PI),lift=walk*Math.max(0,-Math.sin(swing));
       const dz=moving?(alert?.483:.342)*Math.cos(swing):s*.132;
       const dy=y-.18-(alert?.287:.203)*lift;
       const bend=Math.acos(Math.min(1,Math.hypot(dz,dy)/1.692));
       thigh.position.y=y;
       thigh.rotation.x=-Math.atan2(dz,dy)-bend;shin.rotation.x=2*bend;
       foot.rotation.x=-thigh.rotation.x-shin.rotation.x+.39*lift;
     }
     for(const {s,shoulder,lower} of arms){
       const swing=walk*s*Math.cos(phi);
       shoulder.rotation.set((alert?-.71:-.10)+swing*(alert?.417:.344)+.054*rest,0,s*(.18+.08*walk));
       lower.rotation.x=(s>0?-.712:-.349)+.118*swing-.043*rest;
     }
   }
   animate(.16,false,false);return {root,animate};
 }
};
})();

;
// world.js
// Real-time laboratory scene. All materials, instruments and floor art are local.
window.createWorld=function createWorld(canvas,map){
 'use strict';
 const T=window.THREE||globalThis.THREE;
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(46,1,.15,68);
 const {w:W,h:H,stage}=map, PI=Math.PI, TAU=PI*2;
 const sat=v=>Math.max(0,Math.min(1,v)), clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const own=new Set(),keep=x=>(own.add(x),x);
 const add=(parent,mesh,x=0,y=0,z=0)=>{parent.add(mesh);mesh.position.set(x,y,z);return mesh;};
 const group=(parent,...pos)=>add(parent,new T.Group(),...pos);
 let seed=4152+13*(stage===2?1:stage);
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const navy=0x102034,metal=0x617c93,frost=0xb6ccd4,coal=0x172938,rubber=0x0b131e;
 const lamps=[0x59efff,0x85adff,0x6af6c2,0xffc788,0xe799ff],accent=lamps[stage-1]||lamps[0];
 const mint=0x6ef6bf,red=0xff5160,gold=0xffcd60,cyan=0x58eeff;
 const hex=v=>'#'+v.toString(16).padStart(6,'0');
 const room=['Behavioral research','Behavioral research','Service division','Records office','Executive suite'][stage-1]||'Research floor';
 const night=stage===2;
 scene.background=new T.Color(night?0x030a19:0x061020);
 scene.fog=new T.FogExp2(night?0x0a1230:0x0d2034,night?.035:.029);
 add(scene,new T.HemisphereLight(night?0x99b8ff:0xc5e2ff,0x526584,night?1.26:1.56),0,10,0);
 add(scene,new T.DirectionalLight(night?0xd3dcff:0xfff4e6,night?1.28:1.75),-6,11,6);
 add(scene,new T.DirectionalLight(accent,1.27),5,4,-8);
 const key=add(scene,new T.PointLight(0xc4f4ff,4.7,5,1.55),1,2,1);
 const alarm=add(scene,new T.PointLight(0xff2c24,0,5.5,1.5),2,1.5,2);
 function texture(w,h,fn,lit=true){
  const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);
  const tx=keep(new T.CanvasTexture(c));tx.colorSpace=T.SRGBColorSpace;
  if(lit)tx.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4);
  return tx;
 }
 const plane=keep(new T.PlaneGeometry(1,1));
 function decal(parent,tex,x,y,z,w,d,params={}){
  const mesh=add(parent,new T.Mesh(plane,keep(new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,...params}))),x,y,z);
  mesh.scale.set(w,d,1);mesh.rotation.x=-PI/2;return mesh;
 }
 const soft=texture(96,96,c=>{
  const g=c.createRadialGradient(48,48,0,48,48,47);
  for(const [dist,alpha] of [[0,1],[.3,.68],[.6,.24],[1,0]])g.addColorStop(dist,'rgba(255,255,255,'+alpha+')');
  c.fillStyle=g;c.fillRect(0,0,96,96);
 },false);
 const glow=(parent,x,y,z,w,d,color,opacity=.45)=>decal(parent,soft,x,y,z,w,d,{color,opacity,blending:T.AdditiveBlending});
 const shadow=(parent,w,d,o=.77)=>decal(parent,soft,0,.018,0,w,d,{color:0,opacity:o});
 // Bake fixture shadows, drains, route paint and light pools into a single floor texture.
 const floor=texture(2048,1536,(c,w,h)=>{
  c.scale(w/W,h/H);
  const fill=(x,z,a,b,col)=>{c.fillStyle=col;c.fillRect(x,z,a,b);};
  const pool=(x,z,r,s,col)=>{
   c.save();c.translate(x,z);c.scale(r,s);
   const g=c.createRadialGradient(0,0,0,0,0,1);
   g.addColorStop(0,col);g.addColorStop(1,'rgba(5,20,37,0)');fill(-1,-1,2,2,g);c.restore();
  };
  fill(0,0,W,H,'#111d2a');
  for(let i=0;i<W;i+=1.25)for(let j=0;j<H;j+=1.25){
   const l=(night?18:23)+rand()*4;
   fill(i+.01,j+.01,1.23,1.23,'hsl('+(stage>=4?218:209)+',29%,'+l+'%)');
   fill(i+.02,j+.025,1.21,.016,'#8098a354');
   fill(i+.026,j+.04,.015,1.18,'#8ab3c535');
   for(let k=0;k<2;k++)fill(i+.075+k*1.055,j+.08+k*1.055,.04,.04,'#1d273088');
   if(rand()<.053){
    fill(i+.12,j+.12,1,1,'#7897a366');fill(i+.15,j+.15,.94,.94,'#142132');
    for(let k=0;k<12;k++)fill(i+.18,j+.18+k*.074,.88,.032,'#627784');
   }
  }
  for(let i=0;i<16000;i++)fill(rand()*W,rand()*H,rand()*.06+.01,.013,rand()<.5?'#c7e5ff11':'#00112720');
  for(let z=2.2;z<H-1;z+=5.5){
   c.setLineDash([.55,.12]);c.lineWidth=.032;c.strokeStyle=hex(accent)+'56';
   c.beginPath();c.moveTo(.25,z);c.lineTo(W-.25,z);c.stroke();
   fill(.25,z+.11,W-.5,.018,'#b4cbdf45');
   for(let x=1;x<W;x+=5.7){
    c.fillStyle='#a0d5ef55';c.font='900 .34px sans-serif';c.fillText(String.fromCharCode(65+Math.floor(z/5))+' / 0'+(1+Math.floor(x/5)),x,z-.1);
   }
  }
  c.setLineDash([]);
  for(let k=0;k<W;k+=4.5){
   pool(k,.1,2.5,4.4,hex(accent)+'7e');pool(k+.5,H,2,3.5,'#498bff5e');
   fill(k+.18,.45,2.8,.045,'#d5f8f75e');
   for(let i=0;i<12;i++)fill(k+.18+.25*i,.58,.12,.18,'#e2bc5d9f');
  }
  for(let k=1;k<H;k+=6){pool(0,k,3.4,2,'#6ae0f558');pool(W,k,3.4,2,'#95b7ff69');}
  for(const b of map.blocks){
   const x=b.x-b.w/2,z=b.z-b.d/2;
   if(b.kind!=='box'&&b.kind!=='crate'){
    c.lineWidth=.032;c.setLineDash([.23,.15]);c.strokeStyle=b.kind==='machine'?'#ffe48cbe':'#bbf0ff73';
    c.strokeRect(x-.18,z-.18,b.w+.36,b.d+.36);c.setLineDash([]);
   }
   if(['tank','machine','server','cages'].includes(b.kind))pool(b.x,b.z+b.d/2,b.w*.65+1,1.6,hex(b.kind==='tank'?mint:accent)+'72');
   for(let k=11;k>0;k--){
    const r=.045*k;fill(x-r*.55+r*.33,z-r*.85,b.w+r*1.26,b.d+r*1.27,'#000b1b20');
   }
   fill(x-.026,z-.026,b.w+.052,b.d+.052,'#010812a5');
  }
  for(let k=0;k<16;k++)pool(rand()*W,rand()*H,2.6,3.5,rand()>.35?'#5fd6ff28':'#02091f43');
  for(let k=0;k<4;k++)pool((k+.4)*W/4,H*.62,3.7,4,'#96d5ff1d');
 });
 const ground=add(scene,new T.Mesh(plane,keep(new T.MeshBasicMaterial({map:floor}))),W/2,0,H/2);
 ground.scale.set(W,H,1);ground.rotation.x=-PI/2;
 // Merge each fixture into two draw calls with vertex colors. The floor beneath stays visible when a fixture cuts away.
 const shades=[keep(new T.MeshLambertMaterial({vertexColors:true})),keep(new T.MeshBasicMaterial({vertexColors:true}))];
 const cube=keep(new T.BoxGeometry()),cylinder=keep(new T.CylinderGeometry(.5,.5,1,12)),ball=keep(new T.SphereGeometry(.5,10,7));
 const temp=new T.Object3D(),v=new T.Vector3(),norm=new T.Matrix3(),rgb=new T.Color();
 function fixture(parent,x,y,z,draw){
  const root=group(parent,x,y,z);
  const lists=shades.map(()=>({p:[],n:[],c:[],i:[]}));
  function put(g,col,X,Y,Z,w,h,d,rx=0,ry=0,rz=0,on=false){
   const l=lists[+!!on],offset=l.p.length/3;
   temp.position.set(X,Y,Z);temp.scale.set(w,h,d);temp.rotation.set(rx,ry,rz);temp.updateMatrix();
   norm.getNormalMatrix(temp.matrix);rgb.set(col);
   const {position:p,normal:n}=g.attributes;
   for(let k=0;k<p.count;k++){
    v.fromBufferAttribute(p,k).applyMatrix4(temp.matrix);l.p.push(v.x,v.y,v.z);
    v.fromBufferAttribute(n,k).applyNormalMatrix(norm);l.n.push(v.x,v.y,v.z);l.c.push(rgb.r,rgb.g,rgb.b);
   }
   if(g.index){for(const i of g.index.array)l.i.push(offset+i);}
   else for(let k=0;k<p.count;k++)l.i.push(offset+k);
  }
  const box=(...a)=>put(cube,...a),rod=(...a)=>put(cylinder,...a),orb=(...a)=>put(ball,...a);
  const light=(col,x,y,z,w,h,d)=>box(col,x,y,z,w,h,d,0,0,0,true);
  function pipe(col,r,...pts){
   const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
   const g=new T.TubeGeometry(curve,pts.length*3,r,6,false);put(g,col,0,0,0,1,1,1);g.dispose();
  }
  draw(box,rod,orb,light,pipe);
  lists.forEach((l,i)=>{
   if(!l.p.length)return;
   const geo=keep(new T.BufferGeometry());
   for(const [name,a] of [['position',l.p],['normal',l.n],['color',l.c]])geo.setAttribute(name,new T.Float32BufferAttribute(a,3));
   geo.setIndex(l.i);
   root.add(new T.Mesh(geo,shades[i]));
  });
  return root;
 }
 const ident=texture(1024,128,(c,w,h)=>{
  c.fillStyle='#091e38';c.fillRect(0,0,w,h);c.fillStyle=hex(accent);c.fillRect(0,0,16,h);
  c.fillStyle='#deeffa';c.font='bold 58px sans-serif';c.fillText(room.toUpperCase(),46,84,818);
  c.fillStyle=hex(accent);c.font='bold 80px monospace';c.fillText('0'+(stage===2?1:stage),892,91);
 });
 const badge=decal(scene,ident,W*.5,3.55,.038,6.5,.81);badge.rotation.x=0;
 fixture(scene,0,0,0,(box,rod,orb,light,pipe)=>{
  box(coal,W/2,2.75,-.15,W+.2,5.5,.3);
  for(let x=1;x<W;x+=2){
   box(0x304865,x,2.78,-.045,1.93,5.4,.09);
   box(0x24384d,x,1.09,.016,1.86,1.86,.028);
   for(let i=0;i<7;i++)box(navy,x,.33+i*.071,.035,1.53,.04,.035);
  }
  for(let side of [-1,1]){
   const x=side<0?-.13:W+.13;
   box(coal,x,1.64,H/2,.25,3.28,H);
   for(let j=1;j<H;j+=2){
    box(0x2a4864,x,1.79,j,.255,3.24,1.92);
    if(j%4===1)light(accent,x-side*.128,1.98,j,.038,.085,1.72);
   }
  }
  for(let i=0;i<3;i++){
   const y=4.34+i*.36;
   rod(i===0?0xf2ad3d:metal,W/2,y,.1,.24,W,.24,0,0,PI/2);
   for(let x=1.5;x<W;x+=4)rod(navy,x,y,.1,.29,.18,.29,0,0,PI/2);
  }
  for(let x=1.5;x<W;x+=4.5){
   box(navy,x,2.54,.064,3.32,.28,.17);light(accent,x,2.54,.151,3.12,.085,.04);
   box(metal,x-1.75,1.4,.075,.12,2.8,.15);
  }
  for(const z of [.055,H-.055]){
   box(metal,W/2,.1,z,W,.2,.11);light(accent,W/2,.2,z,W,.02,.072);
  }
 });


 // Furniture faces into the longer aisle. Heights and cutaway volumes are measured in the same units as the collision map.
 const solids=map.blocks.map((b,index)=>{
  const turn=b.w<b.d, w=Math.max(b.w,b.d), d=Math.min(b.w,b.d), hw=w/2, hd=d/2;
  const model=fixture(scene,b.x,0,b.z,(box,rod,orb,light,pipe)=>{
   function computer(x,y,z,a){
    box(coal,x,y+.033,z,a*.58,.066,.39);
    box(metal,x,y+.27,z,.068,.53,.1);
    box(navy,x,y+.51,z,a,.61,.09);
    light(0x13305c,x,y+.51,z+.052,a*.93,.543,.022);
    for(let j=0;j<8;j++)light(j%3?accent:0xf76480,x-a*.18,y+.7-j*.058,z+.069,a*(.29+.23*rand()),.017,.01);
    for(let j=0;j<8;j++)light(mint,x+a*(.16+.035*j),y+.4+.076*Math.sin(j*2),z+.069,a*.026,.09,.01);
    light(mint,x+a*.38,y+.23,z+.055,.06,.018,.02);
   }
   function flask(x,y,z,c,r){
    rod(c,x,y+.16*r,z,.24*r,.32*r,.24*r);
    rod(0xc7dedd,x,y+.38*r,z,.125*r,.14*r,.125*r);
    rod(navy,x,y+.47*r,z,.162*r,.053*r,.162*r);
    box(frost,x,y+.2*r,z+.119*r,.11*r,.117*r,.011*r);
   }
   if(b.kind==='box'||b.kind==='crate'){
    const shipping=b.kind==='box',n=Math.max(1,Math.round(w/1.35));
    for(let i=0;i<n;i++){
     const a=w/n-.035,x=-hw+(i+.5)*w/n;
     let y=0;
     for(let j=0;j<(i%2?2:1);j++){
      const h=(shipping?.7:.79)+rand()*.42;
      if(shipping){
       const paper=[0xb88653,0xb49767,0x9d714a][(i+j)%3];
       box(paper,x,y+h*.5,0,a,h,d-.02);
       box(0xe1b17e,x,y+h*.5,0,a*.16,h+.014,d+.004);
       box(0x634637,x,y+h+.01,0,.014,.015,d);
       box(frost,x+a*.26,y+h+.014,.15*d,.29*a,.02,.27*d);
       for(let k=0;k<6;k++)box(coal,x+a*(.16+.028*k),y+h+.027,.15*d,.015,.008,.18*d);
       box(0xe2d7ba,x-a*.24,y+h*.52,hd,.3*a,h*.34,.02);
       for(let k=0;k<3;k++)box(0x564e49,x-a*.24,y+h*(.42+.08*k),hd+.013,.22*a,.031,.01);
      }else{
       box(coal,x,y+h*.5,0,a,h,d);
       box(0x466075,x,y+h,0,a-.052,.05,d-.05);
       for(const sign of [-1,1]){
        box(metal,x+a*sign*.36,y+h*.5,0,.09,h+.09,d+.036);
        box(navy,x,y+h-.08,sign*hd,a,.126,.052);
       }
       for(let k=0;k<4;k++)box(0xd49b36,x+(k-1.5)*.112,y+h*.68,hd+.016,.06,.124,.02,0,0,-.38);
      }
      y+=h+.05;
     }
    }
   }else if(b.kind==='tank'){
    const n=Math.max(1,Math.round(w/d));
    for(let i=0;i<n;i++){
     const x=(i+.5)*w/n-hw,diam=Math.min(w/n,d)*.94, h=2.6+.39*(i%2),l=i%2?accent:mint;
     rod(coal,x,h*.5,0,diam,h,diam);
     rod(l,x,h*.51,0,diam*1.02,h*.64,diam*1.02);
     rod(0x105568,x,h*.51,0,diam*1.034,h*.59,diam*1.034);
     for(let j=0;j<8;j++){
      const angle=-PI/2+rand()*PI;
      orb(j%2?l:0x71b8c9,x+diam*.52*Math.sin(angle),h*(.27+rand()*.5),diam*.52*Math.cos(angle),.075,.08,.075);
     }
     for(const angle of [0,PI*.5,PI,PI*1.5]){
      const u=x+diam*.52*Math.sin(angle),v=diam*.52*Math.cos(angle);
      rod(metal,u,h*.5,v,.095,h,.095);light(l,u,h*.54,v+.049,.028,h*.65,.022);
     }
     for(const y of [.17,h*.84,h-.06])rod(metal,x,y,0,diam*1.065,.098,diam*1.065);
     rod(navy,x,h+.055,0,diam*.7,.133,diam*.7);
     pipe(metal,.046,[x,h,0],[x,h+.28,0],[x+diam*.32,h+.21,-.13],[x+diam*.32,h-.04,-.2]);
    }
   }else if(b.kind==='bench'||b.kind==='desk'){
    const h=1.82;
    for(const side of [-1,1]){
     const x=(hw-.25*w*.5)*side;
     box(coal,x,h/2-.06,0,w*.24,h-.12,d*.88);
     for(let j=0;j<4;j++){
      box(j===0?0x5987a1:metal,x,.31+j*.395,d*.446,w*.22,.34,.056);
      box(navy,x,.38+j*.395,d*.48,w*.118,.054,.054);
     }
    }
    box(0x3c5464,0,h-.23,-hd+.11,w,.2,.147);
    box(0x9bafbb,0,h-.06,0,w,.12,d);
    box(0x28435a,0,h+.014,0,w-.03,.034,d-.032);
    light(accent,0,h-.115,hd+.01,w*.76,.035,.018);
    const unit=Math.min(1,w*.31);
    computer(-w*.22,h+.036,-d*.15,unit);
    box(coal,-w*.22,h+.06,d*.21,unit*.88,.05,d*.21);
    for(let j=0;j<3;j++)box(metal,-w*.22,h+.089,d*(.15+j*.05),unit*.75,.009,d*.024);
    if(b.kind==='desk'){
     for(let j=0;j<5;j++)box(j%2?0x89a6ac:frost,w*.19,h+.058+.032*j,.005*j,w*.28,.036,d*.46,0,rand()*.22-.11);
     for(let k=0;k<4;k++)box(0x314354,w*.175,h+.24,d*(k-1.5)*.062,w*.19,.009,.018);
     rod(0xdb6956,w*.38,h+.19,-d*.25,.23,.34,.23);
    }else{
     for(let j=0;j<Math.min(6,Math.floor(w));j++){
      flask(.02*w+j*.235,h+.035,-.23*d+(j%2)*.20,[0x189c9e,0xe29747,0xa669a9][j%3],.8+rand()*.39);
     }
     box(0xc5d3d2,.225*w,h+.08,d*.3,w*.28,.083,.19);
     for(let j=0;j<5;j++){
      const u=w*(.128+j*.05);
      rod(0x9ec4d0,u,h+.21,d*.3,.075,.25,.075);rod(j%3?0x55c8ff:0xff7076,u,h+.344,d*.3,.09,.049,.09);
     }
    }
    pipe(rubber,.026,[-w*.22,h+.38,-d*.21],[-w*.1,h+.075,-d*.36],[0,h+.047,-d*.42],[w*.17,h+.05,-d*.44]);
   }else if(b.kind==='cages'||b.kind==='rack'||b.kind==='server'){
    const h=b.kind==='rack'?2.53:3.04;
    const n=Math.max(1,Math.round(w/(b.kind==='server'?1.3:1.06)));
    box(navy,0,h/2,-hd+.056,w,h,.119);
    for(let j=0;j<=3;j++)box(metal,0,.068+(h-.136)*j/3,0,w,.112,d);
    for(let i=0;i<=n;i++)box(0x35566c,-hw+.04+i*(w-.08)/n,h/2,0,.082,h,d);
    for(let i=0;i<n;i++)for(let j=0;j<3;j++){
     const a=w/n,x=-hw+a*(i+.5),y=.124+(h-.136)*j/3;
     if(b.kind==='rack'){
      const m=Math.max(2,Math.floor(a/.245));
      for(let k=0;k<m;k++){
       const f=x+a*((k+.5)/m-.5),height=.37+rand()*.27;
       box([0x406684,0xae9c76,0x832f3b,0x58858a][(i+j+k)%4],f,y+height*.5,0,a/m-.02,height,d*.72);
       box(0xd2dfdb,f,y+height*.7,d*.365,a/m*.6,height*.22,.028);
      }
     }else if(b.kind==='server'){
      box(rubber,x,y+.418,0,a*.92,.835,d-.018);
      for(let k=0;k<5;k++){
       box(0x274660,x,y+.071+k*.15,hd,a*.87,.127,.018);
       light(rand()>.21?mint:red,x-a*.299,y+.071+k*.15,hd+.015,a*.095,.038,.018);
       box(rubber,x+a*.103,y+.071+k*.15,hd+.013,a*.48,.048,.019);
      }
      light(accent,x,y+.81,hd+.025,a*.83,.027,.035);
     }else{
      box(0x395165,x,y+.38,-hd+.156,a*.92,.76,.12);
      box(0xc2ab85,x,y+.074,0,a*.85,.112,d*.81);
      for(let k=0;k<6;k++)box(0x79969c,x+a*(k-2.5)*.145,y+.41,hd-.027,.023,.84,.035);
      box(metal,x,y+.37,hd,a,.038,.038);
      box(frost,x+a*.22,y+.65,hd+.014,a*.31,.17,.035);
      light((j+i)%3?gold:red,x-a*.24,y+.795,hd+.01,.09,.033,.037);
     }
    }
    if(b.kind==='server'){
     for(let j=0;j<7;j++)box(0x173148,0,h+.007,d*(j-3)*.108,w*.77,.025,d*.053);
     light(accent,0,h+.024,-d*.416,w*.87,.018,.059);
    }
   }else{
    box(0x39586a,0,.75,0,w,1.5,d);
    box(metal,0,1.52,0,w+.06,.13,d+.06);
    for(let j=0;j<7;j++)box(coal,0,.22+j*.106,hd,w*.78,.052,.056);
    light(gold,0,1.267,hd,w*.92,.065,.085);
    for(let j=0;j<Math.max(1,Math.floor(w/2));j++){
     const x=-hw+1+j*2;
     rod(coal,x,1.675,0,.69,.27,.69);
     rod(0xe79735,x,1.96,0,.36,.67,.36);
     box(0xe69841,x-.17,2.464,0,.296,1.078,.38,0,0,.42);
     box(metal,x+.07,2.898,0,1.204,.274,.36,0,0,-.36);
     for(const [u,v] of [[x,2.03],[x-.39,2.99],[x+.59,2.73]]){
      rod(navy,u,v,0,.472,.514,.472,PI/2);rod(accent,u,v,.272,.213,.034,.213,PI/2);
     }
     box(rubber,x+.59,2.474,0,.207,.46,.222);
     for(let k=-1;k<=1;k+=2)box(metal,x+.59+k*.117,2.196,0,.04,.197,.13,0,0,k*.25);
     pipe(coal,.044,[x,1.683,-.2],[x-.646,2.334,-.218],[x-.61,3.139,-.199],[x+.14,3.13,-.209],[x+.59,2.77,-.22]);
    }
   }
  });
  if(turn)model.rotation.y=-PI/2;
  return {b,model,height:new T.Box3().setFromObject(model).max.y};
 });


 const colors={hide:mint,tool:gold,cage:0xffbc77,switch:cyan,exit:mint,file:gold,vent:mint,pad:0xd999ff,terminal:cyan,power:0xff8b55};
 const mark=texture(192,192,c=>{
  c.translate(96,96);c.lineWidth=6;c.strokeStyle='#ffffff';
  for(let j=0;j<4;j++){c.beginPath();c.arc(0,0,83,j*PI/2+.1,(j+1)*PI/2-.1);c.stroke();}
  c.lineWidth=2;c.beginPath();c.arc(0,0,72,0,TAU);c.stroke();
  c.fillStyle='#fff';for(let i=0;i<24;i++){c.rotate(PI/12);c.fillRect(-2,75,4,6);}
 });
 const decoy=group(scene);
 fixture(decoy,0,.03,0,(box,rod,orb,light)=>{
  rod(gold,0,.055,0,.39,.083,.39);
  rod(navy,0,.10,0,.305,.026,.305);
  light(0xffca42,0,.124,0,.195,.022,.074);
 });
 const soundwave=[0,1,2].map(()=>decal(decoy,mark,0,.056,0,1,1,{color:gold,blending:T.AdditiveBlending}));
 const pointer=texture(96,96,c=>{
  c.fillStyle='#091728ed';c.beginPath();c.arc(48,48,45,0,TAU);c.fill();
  c.lineWidth=4;c.strokeStyle='#ffdc75';c.stroke();
  c.beginPath();c.moveTo(49,15);c.lineTo(78,71);c.lineTo(48,58);c.lineTo(19,71);c.closePath();c.fillStyle='#ffda68';c.fill();
 });
 function sticker(parent,tex){
  const sm=keep(new T.SpriteMaterial({map:tex,depthTest:false,depthWrite:false,transparent:true,fog:false}));
  const sprite=add(parent,new T.Sprite(sm));sprite.renderOrder=35;return sprite;
 }
 const bearing=sticker(scene,pointer);
 const pin=(p,col)=>texture(384,96,c=>{
  const name=String(p.label||p.kind).toUpperCase();
  c.fillStyle='#071428ea';c.fillRect(2,4,380,66);c.fillStyle=hex(col);c.fillRect(2,4,380,5);
  c.fillStyle='#effcff';c.font='bold 37px sans-serif';c.textAlign='center';c.textBaseline='middle';
  c.fillText(name,192,39,342);
  c.fillStyle=hex(col);c.beginPath();c.moveTo(169,70);c.lineTo(215,70);c.lineTo(192,94);c.closePath();c.fill();
 });
 const markers=map.points.map((p,index)=>{
  const color=colors[p.kind]||mint,base=group(scene,p.x,0,p.z);
  const stuff=fixture(base,0,.025,0,(box,rod,orb,light,pipe)=>{
   if(p.id==='pipe'){
    rod(metal,0,.411,0,.914,.924,.914,PI/2);
    rod(rubber,0,.411,.475,.785,.065,.785,PI/2);
    rod(coal,0,.411,.451,.973,.044,.973,PI/2);
    for(let k=0;k<8;k++)light(mint,.415*Math.cos(k*PI/4),.411+.415*Math.sin(k*PI/4),.495,.058,.058,.03);
   }else if(p.id==='cloth'){
    box(metal,0,.352,0,.943,.694,.924);
    box(navy,0,.684,0,1.03,.073,1.013);
    box(rubber,0,.753,0,.937,.075,.911);
    for(let j=0;j<6;j++)orb(j%2?frost:0xb3d7f2,-.36+j*.143,.771+.06*Math.sin(j),0,.223,.183,.83);
    light(mint,0,.632,.478,.72,.037,.074);
   }else if(p.kind==='cage'||p.kind==='hide'){
    box(metal,0,.04,0,1.12,.08,.95);
    box(coal,0,.39,-.426,1.09,.77,.088);
    for(const s of [-1,1])box(navy,s*.51,.38,0,.09,.75,.95);
    for(let j=0;j<5;j++)box(metal,0,.84,j*.181-.362,1.13,.082,.124);
    light(color,0,.808,.462,1.07,.054,.036);
    if(p.kind==='cage'){
     for(let k=0;k<8;k++)box(frost,k*.13-.445,.398,.417,.026,.77,.03);
     box(rubber,0,.42,.46,.204,.19,.112);light(red,0,.42,.523,.078,.082,.025);
     orb(0xe6ddd4,0,.266,-.04,.408,.29,.54);
     for(let j=-1;j<=1;j+=2)orb(0xf5b9bd,.128*j,.451,.14,.172,.167,.123);
     orb(frost,0,.341,.187,.271,.256,.248);
    }else{
     box(rubber,0,.39,-.38,.919,.591,.032);
     for(let k=0;k<3;k++)light(color,0,.075,-.12+k*.227,.56,.027,.058);
    }
   }else if(p.kind==='exit'||p.kind==='vent'){
    box(coal,0,.043,0,1.07,.082,1.07);box(rubber,0,.084,0,.92,.028,.92);
    for(let i=-3;i<=3;i++)box(metal,0,.12,i*.123,.92,.058,.048);
    for(const j of [-1,1]){
     light(color,j*.502,.099,0,.051,.026,1.03);
     box(navy,j*.566,.29,-.465,.126,.58,.186);
     light(color,j*.566,.59,-.465,.122,.073,.171);
    }
   }else if(p.kind==='pad'){
    rod(navy,0,.054,0,1.18,.096,1.18);rod(color,0,.112,0,1.065,.036,1.065);
    rod(coal,0,.146,0,.887,.036,.887);
    for(const s of [-1,1])light(color,.188*s,.168,-.061,.126,.014,.421);
   }else if(p.kind==='file'){
    box(0xffb037,0,.045,0,.782,.07,.562);
    box(0xf4eedf,.038,.093,-.045,.585,.071,.743,0,.132);
    for(let i=0;i<5;i++)box(0x334e6d,0,.133,i*.071-.221,.34,.013,.027);
    box(0xdd1c33,.116,.135,.204,.231,.018,.099);
   }else if(p.kind==='tool'){
    box(0xf88638,0,.169,0,.764,.331,.46);
    box(0x29363f,0,.283,0,.806,.066,.485);
    for(const j of [-1,1])box(navy,j*.168,.412,0,.05,.197,.072);
    box(navy,0,.49,0,.336,.052,.073);light(color,0,.28,.254,.13,.093,.028);
   }else if(p.kind==='power'){
    rod(metal,0,.33,0,.502,.64,.502);rod(coal,0,.344,0,.533,.46,.533);
    rod(0xca9641,0,.69,0,.231,.081,.231);
    for(let j=-1;j<=1;j++)light(gold,0,.342+j*.1,.272,.199,.059,.021);
   }else if(p.kind==='switch'){
    box(coal,0,.211,0,.594,.421,.511);box(metal,0,.452,0,.644,.088,.578);
    rod(navy,0,.66,0,.09,.5,.09,0,0,.41);
    orb(0xe84437,-.102,.893,0,.224,.224,.224);
    light(color,0,.419,.302,.404,.051,.031);
   }else{
    box(navy,0,.42,0,.734,.852,.447);box(metal,0,.91,0,.812,.416,.438);
    box(0x0c2538,0,.93,.223,.741,.328,.032);
    light(color,0,.93,.25,.572,.033,.025);light(color,0,1.132,0,.574,.021,.177);
    for(let k=0;k<4;k++)box(metal,0,.211+k*.092,.23,.538,.031,.021);
   }
  });
  const hoop=decal(base,mark,0,.041,0,1.95,1.95,{color});
  const halo=glow(base,0,.034,0,3,3,color,.58);
  const name=sticker(base,pin(p,color));name.position.set(0,1.55,0);
  return {p,base,stuff,hoop,halo,name,index};
 });
 const actors={mouse:[],friend:[],guard:[]};
 function actor(type,index,o,t){
  let a=actors[type][index];
  if(!a){
   const {root,animate}=window.labActor(type,index),isGuard=type==='guard';
   const pivot=group(scene,0,0,0);pivot.add(root);
   shadow(pivot,isGuard?2.46:1.1,isGuard?1.95:1.32);
   const aura=glow(pivot,0,.022,0,isGuard?3.85:2.04,isGuard?3.85:2.04,isGuard?red:type==='mouse'?cyan:mint,.19);
   const ring=type==='mouse'?decal(pivot,mark,0,.038,0,1.33,1.33,{color:cyan,opacity:.87}):null;
   a=actors[type][index]={pivot,root,animate,aura,ring};
  }
  const {pivot,root,animate,aura,ring}=a;
  pivot.visible=true;pivot.position.set(o.x,0,o.z);root.rotation.y=Number.isFinite(o.yaw)?o.yaw:0;
  root.scale.setScalar(type==='mouse'?1.23:type==='friend'?1.13:1);
  animate(t,!!o.moving,!!o.alert);
  if(ring)ring.rotation.z=t*.45;
  aura.material.opacity=type==='guard'?(o.alert?.58+.22*Math.sin(t*7):.12):type==='mouse'?.19:.12;
 }
 const particleGeo=keep(new T.BufferGeometry()),dust=[];
 for(let i=0;i<220;i++)dust.push(rand()*W,rand()*4.4,rand()*H);
 particleGeo.setAttribute('position',new T.Float32BufferAttribute(dust,3));
 const specks=add(scene,new T.Points(particleGeo,keep(new T.PointsMaterial({map:soft,color:0xb7d9ff,size:.053,transparent:true,opacity:.57,depthWrite:false,blending:T.AdditiveBlending}))));
 const center=new T.Vector3(),look=new T.Vector3(),projected=new T.Vector3(),back=new T.Vector3();
 let lastT=-1,width=0,height=0,disposed=false;
 function render(s,t){
  if(disposed)return;
  const w=canvas.clientWidth||canvas.width||960,h=canvas.clientHeight||canvas.height||600;
  if(width!==w||height!==h){
   width=w;height=h;
   renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65,Math.sqrt(2048000/(w*h))));
   renderer.setSize(w,h,false);
   camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  const dt=lastT<0||t<lastT?1:Math.min(.17,t-lastT);lastT=t;
  const zoom=clamp(1.29/Math.sqrt(camera.aspect),.98,1.28);
  const margin=Math.min(4.7,2.83*zoom*camera.aspect),desired=look.set(clamp(s.x,margin,W-margin),0,clamp(s.z-1.13,2.31,H-3.52*zoom));
  if(center.distanceTo(desired)>3.3||dt===1)center.copy(desired);
  else center.lerp(desired,1-Math.exp(-13.5*dt));
  camera.position.set(center.x,7.95*zoom,center.z+7.27*zoom);
  camera.lookAt(center);camera.updateMatrixWorld();
  // Project a wedge from the mouse toward the camera and lower obstructions only within it.
  for(const {b,model,height:bh} of solids){
   const near=b.z-b.d*.5-s.z,far=near+b.d;
   const reach=(camera.position.z-s.z)*bh/camera.position.y;
   const slide=(camera.position.x-s.x)*bh/camera.position.y;
   const gap=Math.abs(b.x-s.x-slide*.5)-b.w*.5-Math.abs(slide)*.5;
   const cut=sat((.9-gap)*2.5)*sat((reach+.68-near)*2.1)*sat((far+.6)*3);
   const k=1-cut*(1-.19/Math.max(.2,bh));
   model.scale.y+= (k-model.scale.y)*(1-Math.exp(-(k<model.scale.y?30:12)*dt));
  }
  actor('mouse',0,s,t);
  const guards=s.guards||[],friends=s.friends||[];
  let danger=null,dist=Infinity;
  for(const [type,list] of [['guard',guards],['friend',friends]]){
   for(let j=0;j<list.length;j++){
    const o=list[j];actor(type,j,o,t);
    if(type==='guard'&&o.alert){
     const d=(o.x-s.x)**2+(o.z-s.z)**2;
     if(d<dist){dist=d;danger=o;}
    }
   }
   for(let j=list.length;j<actors[type].length;j++)actors[type][j].pivot.visible=false;
  }
  key.position.set(s.x,1.91,s.z+.47);alarm.intensity=danger?8.2+3*Math.sin(t*8.5):0;
  if(danger)alarm.position.set(danger.x,2.09,danger.z+.35);
  specks.position.set(.25*Math.sin(t*.37),Math.cos(t*.63)*.22,.37*Math.cos(t*.31));
  decoy.visible=s.lure>0&&!!s.decoy;
  if(decoy.visible){
   decoy.position.set(s.decoy.x,0,s.decoy.z);
   for(let j=0;j<3;j++){
    const ring=soundwave[j],f=(t*.89+j/3)%1;
    ring.scale.setScalar(.57+f*4.62);ring.rotation.z=-t;
    ring.material.opacity=(1-f)**1.4*.72;
   }
  }
  const goal=markers.find(m=>m.p.id===s.target);
  for(const {base,stuff,hoop,halo,name,p,index} of markers){
   const used=!!s.done?.[p.id],target=goal?.p===p,active=target||!!s.active?.includes(p.id);
   base.visible=!used||active||['switch','power','terminal','pad','vent'].includes(p.kind);
   if(!base.visible)continue;
   const dist=Math.hypot(s.x-p.x,s.z-p.z);
   stuff.scale.y=.18+.82*sat((dist-.39)/.67);
   hoop.visible=halo.visible=active;
   const pulse=Math.sin(t*3+index);
   hoop.rotation.z=t*.6;hoop.material.opacity=(target?.92:.61)+pulse*.08;
   halo.material.opacity=(target?.59:.33)+pulse*.12;
   name.visible=active&&(target||dist<4.55);
   if(name.visible){
    name.position.y=1.44+pulse*.06;
    const worldDistance=camera.position.distanceTo(back.set(p.x,name.position.y,p.z));
    const u=Math.max(23,Math.min(34,h*.057))*2*Math.tan(camera.fov*PI/360)*worldDistance/h;
    name.scale.set(4*u,u,1);name.renderOrder=target?41:37;
   }
  }
  bearing.visible=false;
  if(goal){
   const {p}=goal;
   projected.set(p.x,.47,p.z).project(camera);
   if(Math.abs(projected.x)>.91||Math.abs(projected.y)>.87||projected.z>1){
    const dx=p.x-s.x,dz=(p.z-s.z)*.76;
    const xx=dx/w,yy=-dz/h,scale=Math.min(.87/(Math.abs(xx)||1e-8),.78/(Math.abs(yy)||1e-8));
    let ax=xx*scale,ay=yy*scale;
    if(ax>1-Math.min(.74,347/w)&&ay>1-Math.min(.84,251/h)){
     if(Math.abs(dx)>Math.abs(dz))ay=1-Math.min(.84,251/h);
     else ax=1-Math.min(.74,347/w);
    }
    bearing.position.set(ax,ay,.83).unproject(camera);
    const size=clamp(w*.044,26,39)*(2*Math.tan(camera.fov*PI/360)*bearing.position.distanceTo(camera.position)/h);
    bearing.scale.set(size,size,1);bearing.material.rotation=-Math.atan2(dx,-dz);bearing.renderOrder=47;bearing.visible=true;
   }
  }
  renderer.render(scene,camera);
 }
 function dispose(){
  if(disposed)return;disposed=true;
  for(const list of Object.values(actors))for(const a of list)a.root.traverse(o=>{
   if(o.geometry)own.add(o.geometry);
   for(const mat of (Array.isArray(o.material)?o.material:[o.material]))if(mat)own.add(mat);
  });
  scene.clear();for(const x of own)x.dispose();own.clear();renderer.dispose();
 }
 return {render,dispose};
};


;
// radar.js
// North-up instrument display and an offline cabinet-style projection for older GPUs.
(()=>{
  'use strict';
  const tau=Math.PI*2, mint='#69ffbd', cyan='#70eaff', rose='#ff626c', amber='#ffc370';
  const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  function path(c,pts,fill,stroke,width=1,loop=true){
    c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
    if(loop)c.closePath();
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  function dot(c,x,y,r,fill,stroke,w=1,scale=1){
    c.beginPath();c.ellipse(x,y,r,r*scale,0,0,tau);
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
  }
  function halo(c,x,y,r,col){
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
    rect(c,x-r,y-r,2*r,2*r,g);
  }
  function icon(c,x,y,way,s,color){
    c.save();c.translate(x,y);c.rotate(-way);
    path(c,[0,s,-s*.83,-s*.85,0,-s*.49,s*.83,-s*.85],color,'#081023',2);
    c.restore()
  }
  // Clip the display at furniture instead of projecting threat areas through solid cover.
  function cone(c,m,g,p,mini){
    const half=g.halfAngle||55*Math.PI/180,reach=g.range||8,xx=p.x(g.x),yy=p.z(g.z);
    const color=g.alert?rose:'#ff995f',pts=[],dir=g.yaw||0;
    const angles=[-half-.0001,-half,half,half+.0001];
    for(let j=-36;j<36;j++)angles.push(j*Math.PI/36);
    // Cast just either side of each silhouette for crisp shadows at cover edges.
    for(const b of m.blocks)for(let i of [-1,1])for(let j of [-1,1]){
      const x=b.x-g.x+i*(b.w*.5+.05),z=b.z-g.z+j*(b.d*.5+.05);
      if(x*x+z*z>reach*reach)continue;
      const a=Math.atan2(x,z)-dir,v=Math.atan2(Math.sin(a),Math.cos(a));
      angles.push(v-.0001,v+.0001);
    }
    for(const a of angles.sort((x,y)=>x-y)){
      const yaw=dir+a,dx=Math.sin(yaw)||1e-7,dz=Math.cos(yaw)||1e-7;
      let len=Math.abs(a)<=half?reach:g.alert?4.8:2.2;
      for(const b of m.blocks){
        const a=(b.x-g.x)/dx,h=Math.abs((.5*b.w+.05)/dx),v=(b.z-g.z)/dz,d=Math.abs((.5*b.d+.05)/dz);
        const lo=Math.max(a-h,v-d,0),hi=Math.min(a+h,v+d,len);
        if(hi>=lo)len=lo;
      }
      pts.push(p.x(g.x+dx*len),p.z(g.z+dz*len));
    }
    const grad=c.createRadialGradient(xx,yy,0,xx,yy,reach*p.sx);
    grad.addColorStop(0,color+(g.alert?'8e':'5a'));grad.addColorStop(1,color+'09');
    path(c,pts,grad,color+'66',mini?1.6:1);
  }
  function ping(c,p,s,t){
    if(!s.decoy||s.lure<=0)return;
    const x=p.x(s.decoy.x),y=p.z(s.decoy.z);
    for(let j=0;j<2;j++){
      const f=(t*1.6+.5*j)%1;
      dot(c,x,y,(.35+f)*p.sx,null,'#ffca52'+Math.round(220-190*f).toString(16),2,p.sz/p.sx);
    }
    dot(c,x,y,3,amber)
  }
  function proj(m,w,h,l,t,b=t){
    const sx=(w-l*2)/m.w,sz=(h-t-b)/m.h;
    return {x:v=>l+v*sx,z:v=>t+v*sz,sx,sz,l,t,w:w-l*2,h:h-t-b}
  }
  function clip(c,p){c.beginPath();c.rect(p.l,p.t,p.w,p.h);c.clip()}
  function coords(b,p){return [p.x(b.x-b.w/2),p.z(b.z-b.d/2),b.w*p.sx,b.d*p.sz]}
  function available(s,id){return s.target===id||s.active?.includes(id)}
  window.radar=(canvas,m,s,t=0)=>{
    const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,p=proj(m,w,h,9,9);
    c.clearRect(0,0,w,h);c.save();c.lineJoin='round';
    rect(c,0,0,w,h,'#040e21d9');rect(c,p.l,p.t,p.w,p.h,'#0b2536b0');
    for(let x=2;x<m.w;x+=2)rect(c,p.x(x),p.t,1,p.h,'#a1d2ea12');
    for(let z=2;z<m.h;z+=2)rect(c,p.l,p.z(z),p.w,1,'#a1d2ea12');
    c.strokeStyle='#68b1ce99';c.lineWidth=1.4;c.strokeRect(p.l,p.t,p.w,p.h);
    for(let x of [9,w-9])for(let y of [9,h-9]){
      rect(c,x-1,y-1,x===9?14:-12,2,'#b3efff');rect(c,x-1,y-1,2,y===9?14:-12,'#b3efff');
    }
    c.save();clip(c,p);
    for(const b of m.blocks){
      const [x,y,bw,bh]=coords(b,p);
      rect(c,x,y,bw,bh,'#385873');rect(c,x,y,bw,2,'#547896');
    }
    for(const g of s.guards)cone(c,m,g,p,true);
    ping(c,p,s,t);
    c.restore();
    for(const obj of m.points){
      const x=p.x(obj.x),y=p.z(obj.z),select=s.target===obj.id,active=available(s,obj.id);
      if(!active&&s.done[obj.id])continue;
      if(!active){rect(c,x-2,y-2,4,4,'#abbfde8a');continue}
      const r=select?8:6;
      if(select)dot(c,x,y,13+Math.sin(t*4)*2,null,mint+'cc',1.6);
      path(c,[x,y-r,x+r,y,x,y+r,x-r,y],mint,'#063227',1.6);
      if(select)dot(c,x,y,2.6,'#11573a');
    }
    for(const f of s.friends)dot(c,p.x(f.x),p.z(f.z),4.7,amber,'#120b23',1.45);
    for(const g of s.guards){
      const x=p.x(g.x),y=p.z(g.z);dot(c,x,y,8,rose+'63');
      icon(c,x,y,g.yaw||0,6.7,g.alert?'#ff555d':'#ff9059');
    }
    const x=p.x(s.x),y=p.z(s.z);dot(c,x,y,11,'#107d94b3',cyan,1.8);
    icon(c,x,y,s.yaw||0,9.1,'#f5ffff');
    c.restore();
  };
  function floor(c,m,p,accent){
    const {l,t,w,h}=p;
    rect(c,0,0,1152,648,'#030c1a');
    rect(c,l-14,t-25,w+28,h+39,'#142941');
    for(let z=0;z<m.h;z++)for(let x=0;x<m.w;x++){
      const xx=p.x(x),yy=p.z(z),shade=Math.sin(x*12.78+z*8.9);
      rect(c,xx+.5,yy+.5,p.sx-1,p.sz-1,shade>.45?'#162d43':shade<-.45?'#122539':'#132a3f');
      rect(c,xx+2,yy+2,p.sx-4,1,'#87c2d716');rect(c,xx+3,yy+3,2,1,'#060e1b8c');
      if(x%5===3&&z%5===3){
        rect(c,xx-4,yy-.5,8,1,'#6595b47a');rect(c,xx-.5,yy-4,1,8,'#6595b47a')
      }
    }
    for(let y of [t-24,t+h]){
      rect(c,l-10,y,w+20,15,'#102638');
      rect(c,l-10,y,w+20,3,'#48637e');rect(c,l-8,y+9,w+16,2,'#425973');
      for(let i=0;i<10;i++){
        const xx=l+i*w/10;
        rect(c,xx,y-2,10,17,'#081523');rect(c,xx+2,y,6,14,'#304968');
        if(i%3===0){rect(c,xx+15,y+4,60,3,accent);halo(c,xx+45,y+4,53,accent+'49')}
      }
    }
    for(let x of [l-11,l+w]){
      rect(c,x,t-9,11,h+17,'#37506a');rect(c,x+2,t-9,6,h+17,'#152d49');
      for(let z=0;z<m.h;z+=3)rect(c,x,p.z(z),11,5,'#7188a1');
    }
    rect(c,l,t-9,w,9,'#010f20');
    c.save();clip(c,p);
    for(let j=0;j<4;j++){
      const x=p.x(3.5+7*j);
      halo(c,x,p.z(j%2?14:4),230,accent+'20');
      halo(c,x,p.z(j%2?19:1),160,accent+'1e');
    }
    // Thin service conduits meet at right angles along the tiled floor.
    for(const [i,b] of m.blocks.entries())if(b.kind==='machine'||b.kind==='server'||b.kind==='tank'){
      const x=p.x(b.x),z=p.z(b.z),end=b.x>m.w*.5?l+w:l;
      for(let j=0;j<2;j++){
        const z1=z+Math.sin(i*23)*38+4*j;
        path(c,[x+4*j,z,x+4*j,z1,end,z1],null,j?'#51748760':'#030b1c9e',2.5,false)
      }
    }
    for(const b of m.blocks){
      const [x,y,bw,bh]=coords(b,p);
      rect(c,x-4,y+5,bw+15,bh+7,'#02091480');
      rect(c,x-1,y+3,bw+8,bh+4,'#010811bf');
    }
    c.restore();
  }
  function fixture(c,b,p,i,a){
    const [x,top,w,d]=coords(b,p);
    const kind=b.kind,crate=kind==='box'||kind==='crate',storage=kind==='cages'||kind==='rack'||kind==='server';
    const h=crate?14:storage?22:kind==='tank'?20:15,y=top-h,end=y+d;
    const shades=crate?['#8a634d','#573944','#bc956d']:storage?['#405c7e','#1d3351','#7e9db8']:['#436889','#223953','#92b3cb'];
    c.save();c.translate(x,0);
    path(c,[-5,y,-5,end,0,end+h,0,top],shades[1],'#020b1d');
    rect(c,0,top,w,d,shades[1]);
    rect(c,0,end,w,h,shades[1]);rect(c,0,end,w,2,'#0a182b');rect(c,0,end+h-3,w,3,'#0a1428');
    rect(c,2,end+2,w-4,2,shades[0]);
    c.transform(1,0,5/d,1,-5-y*5/d,0);
    rect(c,0,y,w,d,shades[0]);rect(c,0,y,w,2,shades[2]);rect(c,0,y,2,d,shades[2]);rect(c,w-3,y,3,d,shades[1]);
    rect(c,3,y+d-2,w-6,2,'#b3ddfb66');
    // Clip top details to the physical footprint, even for narrow furniture.
    c.save();c.beginPath();c.rect(3,y+2,w-6,d-4);c.clip();
    if(crate){
      rect(c,w*.5-5,y,10,d,'#cfa36e');rect(c,w*.5,y,1,d,'#654449');
      rect(c,w*.64,y+7,17,10,'#d9c5ae');rect(c,w*.64+2,y+9,13,2,'#493b4b');
      for(let k=2;k<14;k+=3)rect(c,w*.64+k,y+13,1,3,'#493b4b');
      if(kind==='crate')for(let j of [.17,.83])rect(c,w*j,y,4,d,'#403744');
    }else if(kind==='tank'){
      const r=Math.min(d*.45,w*.42),cy=y+d*.5;
      dot(c,w/2,cy,r,'#132744','#89b1ca',2,.82);
      dot(c,w/2,cy,r*.8,'#156464',a,2,.82);
      halo(c,w/2,cy,r,a+'9d');
      for(let n=0;n<7;n++)dot(c,w/2+r*.46*Math.sin(n*1.6),cy+r*.5*Math.cos(n*2),1+n%2,'#dbffff9e');
      rect(c,w/2-r*.58,cy-r*.4,r*.47,2,'#eaffff');
    }else if(storage||kind==='machine'){
      rect(c,6,y+5,w-12,d-11,'#162b46');
      const face=kind==='machine'?a:kind==='cages'?'#a7d7ee':'#6187ac';
      for(let j=9;j<w-7;j+=6){
        rect(c,j,y+8,2,d-17,face+'8c');rect(c,j+2,y+8,1,d-17,'#07172b');
      }
      if(kind==='machine'||kind==='server'){
        rect(c,w*.23,y+5,w*.55,d-10,'#142742');
        rect(c,w*.23+3,y+8,w*.55-6,d-16,'#22607a');
        rect(c,w*.23+6,y+11,w*.37,2,a);
        for(let j=0;j<4;j++)rect(c,w*.23+6,y+17+j*5,w*(.15+.13*Math.abs(Math.cos(i+j))),1,a);
      }
    }else{
      rect(c,5,y+4,w-10,d-9,'#91b8cc');
      rect(c,6,y+5,w-12,d-11,'#64879f');
      const k=Math.max(1,Math.floor(w/51));
      for(let j=0;j<k;j++){
        const cx=(j+.5)*w/k,cy=y+d*.48;
        if((i+j)%3===1||kind==='desk'){
          rect(c,cx-17,cy-10,35,16,'#0c1b36');rect(c,cx-14,cy-8,29,11,'#195271');
          rect(c,cx-11,cy-6,17,2,a);rect(c,cx-11,cy-2,9,1,'#c3ffff');
          rect(c,cx-12,cy+7,24,6,'#293c59');
          for(let z=-10;z<12;z+=3)rect(c,cx+z,cy+8,1,3,'#698ba7');
        }else{
          rect(c,cx-19,cy-5,36,16,'#2b3b59');
          for(let k=0;k<4;k++){
            const left=cx-16+k*8;
            rect(c,left,cy-4,6,13,'#b6e6ee');rect(c,left,cy+1,6,7,[a,amber,'#b79cf7',cyan][k]);
            rect(c,left+1,cy-10,4,7,'#deffff');rect(c,left,cy-10,6,3,'#56729a');
            rect(c,left+1,cy-1,1,8,'#e6ffff');
          }
        }
      }
    }
    c.restore();c.restore();
    if(storage){
      const n=Math.max(1,Math.floor(w/28));
      for(let j=0;j<n;j++){
        const xx=x+w*j/n+3,ww=w/n-5;
        rect(c,xx,end+5,ww,h-10,'#09182a');
        if(kind==='server'){
          for(let k=0;k<3;k++)rect(c,xx+3,end+7+k*3,ww-6,1,'#627996');
          rect(c,xx+ww-5,end+7,2,3,a)
        }else{
          for(let z=2;z<ww;z+=5)rect(c,xx+z,end+5,1.5,h-10,'#7090aa');
          dot(c,xx+ww-5,end+h*.5,1.9,amber)
        }
      }
    }else if(crate)rect(c,x+w*.5-5,end,10,8,'#bf8a56');
    else{
      const n=Math.max(1,Math.floor(w/36));
      for(let j=0;j<n;j++){
        const xx=x+w*j/n+3;
        rect(c,xx,end+4,w/n-5,h-8,'#385774');
        rect(c,xx+w*.5/n-6,end+5,8,2,'#99c1dd');
      }
      if(kind==='machine'||kind==='tank'){rect(c,x+6,end+5,w-12,3,a);halo(c,x+w*.5,end+4,28,a+'55')}
    }
  }
  function scientist(c,x,y,g,t,index){
    const run=g.moving,step=run?Math.sin(t*(g.alert?15:9)):0;
    c.save();c.translate(Math.round(x),Math.round(y));c.scale(Math.sin(g.yaw||0)<0?-1:1,1);
    const shadow='#081326',coat=index?'#7999bd':'#dae6ed',lapel=index?'#4a608b':'#91aac1';
    dot(c,0,-1,22,'#010716ad',null,0,.27);
    for(const k of [-1,1]){
      const xx=k*(7+step*4),h=Math.round(Math.max(0,step*k)*5);
      rect(c,xx-5,-28,10,25-h,shadow);rect(c,xx-3,-27,6,20-h,'#364765');
      rect(c,xx-5,-8-h,14,7,'#091329');rect(c,xx-3,-7-h,10,3,'#526380')
    }
    c.translate(0,-Math.round(Math.abs(step)*2));
    path(c,[-14,-16,-11,-45,0,-51,13,-44,15,-16,5,-16,2,-22,0,-16],coat,shadow,2.5);
    rect(c,-12,-38,4,20,lapel);rect(c,2,-44,2,23,lapel);
    path(c,[-6,-44,4,-27,9,-44],shadow);
    rect(c,-7,-32,6,8,'#26435a');rect(c,-6,-30,4,4,g.alert?rose:amber);
    for(let side of [-1,1]){
      const a=side*(13+step*3),h=Math.round(6*step*side);
      path(c,[side*10,-45,side*17,-42,a+side*7,-29+h,a,-24+h,side*9,-34],coat,shadow,2);
      rect(c,a-3,-29+h,9,8,'#2994a7');rect(c,a-1,-27+h,6,4,cyan);
    }
    c.translate(2,0);
    rect(c,-12,-63,24,19,shadow);rect(c,-10,-61,20,15,'#d99871');
    rect(c,-6,-57,16,11,'#f5c79f');rect(c,2,-47,6,2,'#87515c');
    rect(c,-13,-64,23,6,shadow);rect(c,-12,-59,5,8,shadow);
    rect(c,-7,-67,10,7,shadow);rect(c,5,-66,8,5,shadow);
    rect(c,-10,-63,11,2,'#445679');
    if(Math.cos(g.yaw||0)>-.66){
      rect(c,-10,-57,22,7,'#17243c');
      for(let j=0;j<2;j++)rect(c,-6+j*10,-56,7,5,g.alert?rose:cyan);
    }else rect(c,-10,-59,20,11,'#13243b');
    if(g.alert){
      dot(c,0,-78,9,'#cd3350','#ff9390',1.7);
      rect(c,-1.5,-84,3,7,'#fff');rect(c,-1.5,-75,3,3,'#fff');
    }
    c.restore()
  }
  const glyph={tool:'+',switch:'↻',hide:'↓',cage:'▤',exit:'→',vent:'≡',file:'▥',pad:'◎',power:'ϟ',terminal:'>'};
  function mark(c,p,s,obj,t){
    const x=p.x(obj.x),y=p.z(obj.z),select=s.target===obj.id,active=available(s,obj.id);
    if(!active&&s.done[obj.id]&&obj.kind!=='pad')return;
    const color=active?mint:s.done[obj.id]?amber:'#8eacc7',r=active?15:10;
    if(active){
      halo(c,x,y,47,mint+'46');
      dot(c,x,y,20+3*Math.sin(t*4),mint+'12',mint+'a0',2,.75);
    }
    const z=y-(active?4+Math.sin(t*4):0);
    path(c,[x,z-r,x+r,z,x,z+r,x-r,z],'#061628',color,active?2:1);
    c.textAlign='center';c.textBaseline='middle';c.font='bold '+(active?16:12)+'px sans-serif';c.fillStyle=color;c.fillText(glyph[obj.kind]||'•',x,z);
    if(select){
      const a=z-23+Math.sin(t*5)*2;
      path(c,[x-7,a-6,x,a,x+7,a-6,x+7,a-10,x,a-4,x-7,a-10],mint);
    }
  }
  function textTag(c,p,s,obj){
    const x=p.x(obj.x),y=p.z(obj.z),up=y>75;
    c.font='600 14px Lab, sans-serif';c.textBaseline='middle';c.textAlign='center';
    const w=Math.min(220,Math.ceil(c.measureText(obj.label).width)+18),xx=Math.max(w/2+8,Math.min(x,1144-w/2));
    let yy=up?y-53:y+38;
    if(Math.abs(xx-p.x(s.x))<w/2+18&&Math.abs(yy-p.z(s.z)+13)<37){
      if(up&&y<570)yy=y+38;
      else if(!up)yy=Math.max(17,y-40);
    }
    rect(c,xx-w/2-1,yy-13,w+2,26,'#061820ec');
    rect(c,xx-w/2,yy+11,w,1.5,mint);
    c.fillStyle='#b0ffe1';c.fillText(obj.label,xx,yy,w-12)
  }
  window.createFallback=(canvas,map)=>{
    canvas.width=1152;canvas.height=648;
    const c=canvas.getContext('2d'),p=proj(map,1152,648,38,41,29);
    const a=[cyan,cyan,'#ac90ff','#57f2ce','#ffd79a','#ff99bb'][map.stage]||cyan;
    const blocks=map.blocks.slice().sort((b,d)=>b.z+b.d/2-d.z-d.d/2);
    let back;
    if(typeof OffscreenCanvas==='function')back=new OffscreenCanvas(1152,648);
    else if(typeof document!=='undefined'){back=document.createElement('canvas');back.width=1152;back.height=648;}
    function backdrop(ctx){
      floor(ctx,map,p,a);
      blocks.forEach((b,i)=>fixture(ctx,b,p,i,a))
    }
    if(back)backdrop(back.getContext('2d'));
    return {
      render(s,t=0){
        c.save();c.lineJoin='round';
        if(back)c.drawImage(back,0,0);else backdrop(c);
        c.save();clip(c,p);
        for(const g of s.guards)cone(c,map,g,p,false);
        ping(c,p,s,t);
        c.restore();
        for(const obj of map.points)mark(c,p,s,obj,t);
        
        const rodent=(r,hero,j)=>{
          const x=p.x(r.x),z=p.z(r.z),dir=r.yaw||0,sz=hero?48:34;
          const color=hero?cyan:amber;
          dot(c,x,z,hero?19:13,color+'38',color,hero?2.5:1.5,.6);
          if(window.paintSprite)window.paintSprite(c,'mouse',x,z-sz*.34,sz,t+j*.09,{moving:r.moving,face:Math.sin(dir)<0?-1:1,dy:Math.abs(Math.cos(dir))>.75?Math.sign(Math.cos(dir)):0});
          else dot(c,x,z-5,hero?12:8,color);
          if(!hero){dot(c,x,z-27,4,amber,'#542c0e',1)}
          else{
            const u=x+Math.sin(dir)*22,v=z+Math.cos(dir)*17;
            icon(c,u,v,dir,6,cyan);
          }
        };
        for(let i=0;i<s.guards.length;i++){
          const g=s.guards[i];scientist(c,p.x(g.x),p.z(g.z),g,t,i)
        }
        s.friends.forEach((f,i)=>rodent(f,false,i));rodent(s,true,0);
        const target=map.points.find(obj=>s.target===obj.id);
        if(target)textTag(c,p,s,target);
        if(s.guards.some(g=>g.alert)){
          c.lineWidth=4;c.strokeStyle='#ff626c'+(110+Math.round(40*Math.sin(t*6))).toString(16);c.strokeRect(2,2,1148,644)
        }
        c.restore()
      },
      dispose(){back=null}
    };
  };
})();

;
// game.js
(()=>{
'use strict';
const {Brain:B,Lab:L,paintSprite:paint,icon,pixel}=window;
const $=id=>document.getElementById(id), $$=s=>Array.from(document.querySelectorAll(s));
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const format=n=>String(n).padStart(2,'0'), pct=s=>s?.n?Math.round(100*s.yes/s.n)+'%':'–';
const button=(action,text,cls='secondary',sym='')=>`<button data-action="${action}" class="${cls}">${sym?icon(sym):''}${text}</button>`;
const dismiss=(action='dismiss')=>`<button class="x" data-action="${action}" aria-label="Close">${icon('close')}</button>`;
const header=(title,action)=>`<div class="sectionhead"><h2 id="dlgTitle">${title}</h2>${dismiss(action)}</div>`;
const prefix='goatgamez.mb4.';
let volatile=false;
function write(key,val){
 try{if(val==null)localStorage.removeItem(prefix+key);else localStorage.setItem(prefix+key,JSON.stringify(val));}
 catch(e){if(!volatile){volatile=true;notice('Storage is unavailable. Progress lasts for this tab.');}}
}
function read(k,f=null){try{return JSON.parse(localStorage.getItem(prefix+k))??f;}catch{return f;}}
const base=()=>({difficulty:1,cadence:1,clock:false,focus:B.domains.slice(),table:0});
let cfg=read('settings',base()),profile=read('profile',B.newProfile()),run=read('run'),practice=null,sound=read('sound',true);
let view='home',panel='',returnTo='',last=0,audio,notifyTimer,toastTimer,oldFocus;
const level=()=>run.m.level,rem=()=>run.m.items.filter(x=>x.kind==='gate').length;
const session=()=>practice||run;
function save(){write('profile',profile);write('run',run);}
function notice(msg){$('message').textContent=msg;$('message').hidden=false;clearTimeout(notifyTimer);notifyTimer=setTimeout(()=>$('message').hidden=true,3600);}
function toast(msg,ms=2300){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,ms);}
function effects(note=0){
 if(!sound)return;
 try{
  audio??=new (window.AudioContext||window.webkitAudioContext)();
  if(audio.state==='suspended')audio.resume();
  const notes=[[435],[659,880],[440,660,880,1318],[270,165],[523,783,1046,1318,1568],[520,710],[275,415]][note];
  notes.forEach((v,i)=>{
   const t=audio.currentTime+i*.068,osc=audio.createOscillator(),amp=audio.createGain();
   osc.type=note===3?'triangle':'sine';osc.frequency.value=v;
   amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(.057,t+.01);amp.gain.exponentialRampToValueAtTime(.0001,t+.17);
   osc.connect(amp);amp.connect(audio.destination);osc.start(t);osc.stop(t+.2);
  });
 }catch{}
}
function audioUI(){
 $('sound').innerHTML=icon(sound?'sound':'mute');
 $('sound').setAttribute('aria-label',sound?'Mute sounds':'Enable sounds');$('sound').setAttribute('aria-pressed',String(sound));
}
const cadence=['Steady','Frequent','Rapid'],hues=['#76eab4','#64dcff','#ffc95c','#ff8699'];
function settings(){
 const levelBars=n=>`<i class="bars" style="color:${hues[n]}">${Array.from({length:n+1},(_,i)=>`<em style="height:${5+3*i}px"></em>`).join('')}</i>`;
 $('diff').innerHTML=B.modes.map((v,i)=>`<button data-diff="${i}" aria-pressed="${cfg.difficulty===i}">${levelBars(i)}${v}</button>`).join('');
 $('freq').innerHTML=cadence.map((v,i)=>`<button data-freq="${i}" title="${['Fewer scanners','Standard scanner density','More scanners'][i]}" aria-pressed="${cfg.cadence===i}">${v}</button>`).join('');
 const all=cfg.focus.length===B.domains.length;
 $('areas').innerHTML=['mix',...B.domains].map(d=>`<button data-focus="${d}" aria-pressed="${d==='mix'?all:!all&&cfg.focus.includes(d)}">${pixel(d)}${d==='mix'?'Mix all':B.labels[d]}</button>`).join('');
 $('focusnote').textContent=all?'Choose one or combine skills':cfg.focus.length===1?'One focus · Add more to mix':cfg.focus.length+' skills selected';
 $('clock').setAttribute('aria-checked',String(cfg.clock));
 $('clockTip').textContent=cfg.clock?'Battles get 25% less time':'Battles always timed';
 $('tablepick').hidden=all||!cfg.focus.includes('tables');
 $('tableN').value=String(cfg.table);
 $('resume').hidden=!run;
 if(run)$('resume').innerHTML=button('resume',run.night?'Continue · '+N.chapters[run.night.stage].name:'Continue maze '+format(level())+' · '+L.rooms[level()-1],'','play');
 $('extraStart').hidden=!profile.outside;
 if(!$('extraStart').hidden)$('extraStart').innerHTML=button('chapters','Beyond the glass · Chapters','flat','flask');
 write('settings',cfg);
}
function setup(){
 dropWorld();practice=null;view='home';close();$('shell').classList.remove('playing');
 $('maze').hidden=$('pause').hidden=true;$('home').hidden=false;settings();save();window.scrollTo(0,0);
}
function modal(id,html,cls=''){
 clearInput();
 if(!panel)oldFocus=document.activeElement;
 panel=id;$('overlay').hidden=false;$('shell').setAttribute('inert','');
 document.body.classList.add('modal-open');const d=$('dialog');d.className='modal '+cls;d.innerHTML=html;d.scrollTop=0;d.focus({preventScroll:true});
}
function close(){
 panel='';returnTo='';$('shell').removeAttribute('inert');$('overlay').hidden=true;$('dialog').innerHTML='';document.body.classList.remove('modal-open');
 if(view==='home'&&oldFocus?.isConnected)oldFocus.focus({preventScroll:true});
 oldFocus=null;last=performance.now();
}
function paused(){
 if(!run||practice)return;
 if(view==='night'){pauseNight();return;}
 save();
 modal('pause',header('Game paused','resume')+`<p>Level ${level()} · ${L.rooms[level()-1]}<br>${B.modes[run.cfg.difficulty]} · ${cadence[run.cfg.cadence]} · ${run.cfg.focus.length===7?'All skills':run.cfg.focus.map(d=>B.labels[d]).join(', ')}</p>
 <div class="btns">${run.previous?button('review','Last answer','flat','again'):''}${button('guide','How to play','flat','help')}${button('progress','Progress','flat','stats')}</div>
 <div class="btns">${button('retry','Retry maze','flat','again')}${button('home','Save & quit','secondary','home')}${button('resume','Resume','primary','play')}</div>`);
}
function leavePanel(){if(returnTo==='pause')paused();else if(returnTo==='nightPause')pauseNight();else close();}
const pics={};
function pic(k){
 if(!pics[k]){
   const c=document.createElement('canvas');c.width=c.height=64;
   paint(c.getContext('2d'),k,32,32,64,.2,{active:true});pics[k]=c.toDataURL();
 }
 return `<img alt="" src="${pics[k]}">`;
}
function guide(){
 if(view==='night'){pauseNight();return;}
 returnTo=panel;
 const how=(k,h,t)=>`<div class="guide">${pic(k)}<div><h3>${h}</h3><p>${t}</p></div></div>`;
 modal('guide',header('How to play')+
 how('mouse','Find the green door','Move with the arrow keys or WASD, swipe, or tap a floor tile. Route (H) draws a path to the exit. Only touching a scanner, guard or exit reader starts a puzzle.')+
 how('gate','Pink scanners','Click once or press A S D F, plus J K for choices five and six. Number keys 1–6 also work. Each answer takes effect instantly. Use R to review the last one.')+
 how('exit','Prove your weakest skill','Once a scanner or guard records you, the exit reader tests your weakest skill. Early labs need 2 right in your last 3 attempts. The last two labs require 4 straight. Missing never lowers the exit standard.')+
 how('drone','Outsmart the guards','Battles always have a countdown. Turn on Timed puzzles for 25% less time in battle. Solve a puzzle for each hit. A miss or timeout costs your streak and brings a new question.')+
 how('cheese','Spend cheese in the shop','Buy tools with B. Select a ladder or slingshot, then choose a direction. Vault walls and scanners, disable a target, or use a cloak to pass undetected for five steps. A trap sends you to your checkpoint.')+
 '<p>Accuracy and response time shape the next puzzles, even with the countdown off. A fast correct answer earns bonus cheese. Practice trains the same profile without moving your saved mouse.</p><div class="btns">'+button('dismiss','Got it','primary','check')+'</div>');
}
const metrics=entries=>'<div class="metrics">'+entries.map(([a,b])=>`<div><b>${a}</b><span>${b}</span></div>`).join('')+'</div>';
function progress(){
 returnTo=panel;const p=profile;
 modal('progress',header('Your progress')+metrics([[p.n,'Answered'],[p.best,'Best streak'],[p.top+'/10','Labs cleared']])+
 B.domains.map(d=>{
   const s=p.areas[d],weak=Object.entries(p.skills).filter(([k])=>k.startsWith(d+'|')).sort((a,b)=>B.need(b[1])-B.need(a[1]))[0];
   return `<div class="report">${pixel(d)}<div>${B.labels[d]}<br><small>${s?.n?s.yes+' / '+s.n+' correct · '+s.avg.toFixed(1)+'s avg':'No attempts yet'}</small>${weak&&B.need(weak[1])>.42?'<br><small>Practice '+esc(weak[0].split('|')[1].toLowerCase())+'</small>':''}</div><b>${pct(s)}</b></div>`;
 }).join('')+`<p>${p.n} puzzles tried · ${p.wins} escapes</p><div class="muted">Game practice only. ${volatile?'Progress lasts for this tab.':'Progress is saved in this browser on this device.'}</div><div class="btns">${button('dismiss','Done','primary','check')}</div>`);
}


// Simulation and drawing use cell indices. Real elapsed time is used only for visible questions.
const stage=$('stage'),ctx=stage.getContext('2d',{alpha:false}),tile=64;
let terrain=null,motion=null,keys=[],pending=null,pressed=null,path=[],hint=[],armed='',burst=[],blink=0,playingTime=0,saveDue=0;
const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
const inventory=[['ladder','Ladder',3,'Vault a wall or pink scanner.'],['shot','Slingshot',4,'Disable a scanner, guard or wall in a straight line.'],['potion','Cloak',5,'Slip past scanners and guards for five moves.']];
const enemies={bot:'Rat bot',drone:'Drone',cat:'Cyber cat',vat:'Brain vat'};
function clearInput(){releaseControls();keys=[];pending=null;pressed=null;path=[];armed='';}
const clone=x=>JSON.parse(JSON.stringify(x));
function initRoom(l,retry=false){
 if(retry){
  const before=run.initial;
  run=clone(before);run.initial=before;
 }else{
  let m,budget;
  for(let i=0;i<20&&!budget;i++){
   m=L.build(l,run.cfg);
   try{budget=window.Escape.plan(m);}catch(e){if(i===19)throw e;}
  }
  delete run.initial;delete run.previous;
  for(const k of ['ladder','shot'])run.tools[k]=Math.max(1,run.tools[k]);
  Object.assign(run,{m,i:m.start,dir:m.tiles[m.start+1]?2:1,face:1,cp:m.start,steps:0,cool:1,shroud:0,
   stats:B.room(),quiz:null,locks:null,lockIndex:0,budget,trip:{moves:0,uses:0,found:0,salvage:{ladder:0,shot:0,potion:0},usedFind:false,clock:0,started:false,traps:0,logged:false},finished:false,result:null,contact:null,shade:false});
  run.initial=clone(run);
 }
 enter();effects(2);
}
function fresh(){
 run={cfg:clone(cfg),cheese:0,tools:{ladder:1,shot:1,potion:0},streak:0,route:true,asked:0,correct:0,marks:0};
 initRoom(1);
}
function spend(k){
 const a=run,r=a.trip;r.started=true;r.uses++;a.tools[k]--;
 if(r.salvage[k]>0){r.salvage[k]--;r.usedFind=true;}
}
function instrument(){
 const a=run,r=a.trip,e=r.moves+r.uses;
 const label=format(Math.floor(r.clock/60))+'·'+format(Math.floor(r.clock%60));
 const txt=r.moves+' steps   /   '+e+' energy   /   '+label;
 if($('meter').textContent!==txt)$('meter').textContent=txt;
}
function trail(m,i){return L.path(m,i,m.exit);}
function backdrop(){
 const m=run.m;
 stage.width=m.w*tile;stage.height=m.h*tile;
 $('shell').style.setProperty('--ratio',String(m.w/m.h));
 terrain=document.createElement('canvas');terrain.width=stage.width;terrain.height=stage.height;
 L.texture(terrain.getContext('2d'),m,tile);
}
function enter(){
 if(run.night){enterNight();return;}
 dropWorld();practice=null;view='maze';clearInput();close();motion=null;burst=[];blink=0;playingTime=0;$('toast').hidden=true;
 $('shell').classList.add('playing');$('home').hidden=true;$('maze').hidden=$('pause').hidden=false;
 backdrop();hud();draw();window.scrollTo(0,0);save();
 if(run.quiz){
   // Migrate saves made on the previous confirmation screen without scoring twice.
   if(run.quiz.pick!==null)nextQuestion();
   else present();
 }
 else if(run.finished)cleared();
}
function hud(){
 const a=run,m=a.m,n=rem();
 $('hud').innerHTML=`<div class="level"><span class="lvl">Level ${format(m.level)}</span><span class="roomname">${L.rooms[m.level-1]}</span></div>
 <div class="counts"><span title="Scanners disabled" class="gates">${pic('gate')}${m.total-n}/${m.total}</span><span title="Cheese" class="hot">${pic('cheese')}${a.cheese}</span><span title="Correct streak">${icon('bolt')}${a.streak}</span></div>`;
 $('powers').innerHTML=inventory.map(([k,name,price,desc],i)=>`<button data-use="${k}" title="${name} · ${desc}" aria-label="${name}, ${a.tools[k]} left" class="${armed===k?'armed':''}">${pic(k)}<span>${name}</span>${a.tools[k]}<kbd>${i+1}</kbd></button>`).join('');
 $('route').setAttribute('aria-pressed',String(a.route));hint=a.route?trail(m,a.i):[];
 $('objective').textContent=armed?'Choose a direction with an arrow or tap the maze.':a.trip.logged?'Reach the exit reader · Last scanner is your checkpoint.':'Reach the green door · Pink scanners test you.';
 instrument();
}
function shop(){
 const row=([k,name,price,desc])=>`<div class="shopitem">${pic(k)}<div><h3>${name} × ${run.tools[k]}</h3><p>${desc}</p></div><button class="raised" data-buy="${k}" ${run.cheese<price?'disabled':''}>Buy · ${price}</button></div>`;
 modal('shop',header('Cheese shop')+'<div class="mini hot">'+pic('cheese')+' '+run.cheese+' available</div>'+inventory.map(row).join('')+'<div class="btns">'+button('dismiss','Back to maze','primary','play')+'</div>');
}
function use(k,dir){
 const a=run,m=a.m;if(motion||a.contact)return;
 path=[];
 if(!a.tools[k]){shop();return;}
 if(k==='potion'){
   a.shroud+=5;spend(k);armed='';toast('Cloaked · '+a.shroud+' moves');effects(1);hud();save();return;
 }
 if(dir==null){armed=armed===k?'':k;hud();if(armed)toast('Choose a direction');return;}
 const u=a.i,step=L.directions(u,m.w)[dir]-u,v=u+step,n=v+step;
 const outer=i=>i<m.w||i>=m.w*(m.h-1)||i%m.w===0||i%m.w===m.w-1;
 armed='';face(dir);
 if(k==='ladder'){
  if(outer(v)||(!m.tiles[v]&&!m.items.some(x=>x.i===v&&x.kind==='gate'))||m.tiles[n]!==0){toast('Aim across a wall or scanner with a floor tile beyond it.');hud();return;}
  spend(k);go(n,true);
 }else{
  let i=v,b,scanner;
  while(!outer(i)&&m.tiles[i]===0&&!(b=m.mobs.find(t=>t.i===i))&&!(scanner=m.items.find(t=>t.i===i&&t.kind==='gate')))i+=step;
  if(outer(i)){toast('The outer wall is reinforced.');hud();return;}
  if(b)m.mobs.splice(m.mobs.indexOf(b),1);
  else if(scanner){m.items.splice(m.items.indexOf(scanner),1);toast('Scanner disabled',800);}
  else {m.tiles[i]=0;backdrop();}
  pop(i,'#9ce8ff',20);effects(6);spend(k);
 }
 hud();if(!motion)save();
}
function face(dir){run.dir=dir;if(dir===1||dir===3)run.face=dir===1?1:-1;}
function step(dir){
 path=[];if(armed){use(armed,dir);return;}
 face(dir);
 const j=L.directions(run.i,run.m.w)[dir];
 if(run.m.tiles[j]===0)go(j);
}
function go(j,hop=false){
 const a=run;a.trip.started=true;
 motion={from:a.i,to:j,f:0,hop,duration:hop?.245:.146};
 if(!hop)face(L.directions(a.i,a.m.w).indexOf(j));
}
// Only these three physical contacts can start a question in the maze.
function contact(kind){
 const a=run;
 if(a.contact||panel)return;
 clearInput();a.contact={kind,delay:reduce?0:.26};
 if(kind!=='exit')a.trip.logged=true;
 const mob=kind==='battle'?fight():null;
 if(mob)mob.slide=0;
 toast(kind==='gate'?'Scanner triggered':kind==='exit'?'Exit reader':enemies[mob.kind]+' intercepted you',560);
 save();
}
function land(){
 const a=run,m=a.m;a.i=motion.to;motion=null;a.trip.moves++;saveDue=.2;
 a.shade=a.shroud>0;if(a.shade)a.shroud--;instrument();
 hint=a.route?trail(m,a.i):[];
 const it=m.items.find(x=>x.i===a.i);
 if(it?.kind==='gate'){
   if(!a.shade){contact('gate');return;}
   pop(a.i,'#6effff',5);
 }else if(it){
  m.items.splice(m.items.indexOf(it),1);
  if(it.kind==='trap'){
   pop(a.i,'#ff677d',20);a.i=a.cp;path=[];a.streak=0;blink=.4;a.trip.traps++;toast('Trap! Back to your checkpoint.');effects(3);
  }else if(it.kind==='cheese'){a.cheese++;pop(a.i,'#ffd143');effects(5);}
  else {a.tools[it.kind]++;a.trip.found++;a.trip.salvage[it.kind]++;pop(a.i,'#a4fcff');effects(1);toast('+1 '+inventory.find(([k])=>k===it.kind)[1],930);}
  hud();
 }
 if(a.i===m.exit){
  if(!a.trip.logged){a.locks=[];cleared();return;}
  a.locks??=B.locks(profile,a.cfg,level(),a.stats);contact('exit');return;
 }
 if(!a.shade&&fight())contact('battle');
}
function march(dt){
 const a=run,m=a.m;
 a.cool=Math.max(0,a.cool-dt);
 for(const b of m.mobs){
   b.slide=Math.max(0,b.slide-dt*4.5);
   if(panel||a.cool)continue;
   if(!motion&&b.i===a.i&&!a.shroud&&!a.shade){contact('battle');return;}
   b.cool-=dt;if(b.cool>0||b.slide)continue;
   b.cool=(b.kind==='cat'?.66:b.kind==='bot'?.85:1.05)-m.level*.025;
   const track=L.route(m,b.i,a.i);
   b.awake=!a.shroud&&!a.shade&&(track.length<6+Math.floor(m.level/2)||b.kind==='vat');
   const choices=L.walk(m,b.i).filter(j=>j!==b.from),next=b.awake?track[0]:choices[Math.floor(Math.random()*choices.length)]??b.from;
   if(next==null||m.mobs.some(t=>t.i===next))continue;
   b.from=b.i;b.i=next;b.slide=1;if(Math.abs(next-b.from)===1)b.face=next-b.from;
 }
}
function tick(dt,wallTime=dt){
 playingTime+=dt;
 if(run.contact){
  const hit=run.contact;
  if((hit.delay-=dt)<=0){run.contact=null;ask(hit.kind);}
  return;
 }
 if(run.trip.started){run.trip.clock+=wallTime;instrument();}
 blink=Math.max(0,blink-dt);
 for(const p of burst){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=500*dt;p.life-=dt;}
 burst=burst.filter(p=>p.life>0);
 if(motion){
   motion.f=Math.min(1,motion.f+dt/motion.duration);
   if(motion.f>=1)land();
 }
 if(panel||run.contact)return;
 march(dt);if(panel||run.contact)return;
 if(!motion){
  const d=pending??pressed??keys.at(-1);pending=null;
  if(d!=null)step(d);
  else if(path.length)go(path.shift());
 }
 if(saveDue>0&&(saveDue-=dt)<=0)write('run',run);
}
function pos(u){return [(u%run.m.w+.5)*tile,(Math.floor(u/run.m.w)+.5)*tile];}
function blend(a,b,f){const p=pos(a),q=pos(b);return p.map((x,i)=>x+(q[i]-x)*f);}
function pop(i,color,n=12){
 if(reduce)return;
 for(let j=0;j<n;j++){
  const [x,y]=pos(i),t=Math.random()*Math.PI*2,s=30+Math.random()*100;
  burst.push({x,y,vx:Math.cos(t)*s,vy:Math.sin(t)*s-65,life:.25+Math.random()*.35,color,size:3+Math.random()*5});
 }
}


function draw(){
 const a=run,m=a.m,t=reduce?0:playingTime;
 ctx.drawImage(terrain,0,0);
 const at=(k,i,size=tile,opts={})=>paint(ctx,k,...pos(i),size,t+i*.036,opts);
 for(const [j,i] of (path.length?path:hint).entries()){
   const [x,y]=pos(i),pulse=.5+.5*Math.sin(t*4-j*.65);
   ctx.fillStyle=path.length?'#fef2ac':'#66c8ff';ctx.globalAlpha=.32+.48*pulse;
   ctx.fillRect(x-3,y-3,6,6);ctx.globalAlpha=1;
 }
 at('exit',m.exit,tile,{active:true});
 if(a.cp!==m.start&&a.cp!==a.i)at('flag',a.cp,40,{active:true,alpha:.65});
 for(const it of m.items){
  const [x,y]=pos(it.i),kind=it.kind,gate=kind==='gate';
  const float=reduce||kind==='trap'?0:Math.sin(t*3+it.i)*2.5;
  paint(ctx,kind,x,y+float,gate?tile:kind==='cheese'?48:54,t+it.i*.17,{active:gate});
 }
 for(const b of m.mobs){
   const [x,y]=blend(b.from,b.i,1-b.slide);
   paint(ctx,b.kind,x,y+(reduce?0:Math.sin(t*4+b.i)*2),b.kind==='vat'?72:63,t,{active:b.awake,face:b.face});
   if(b.hp>1)for(let j=0;j<b.hp;j++){ctx.fillStyle='#ff8ba8';ctx.fillRect(x-5*b.hp+10*j,y-31,7,4);}
 }
 const f=motion?.f||0,[x,y]=motion?blend(motion.from,motion.to,f):pos(a.i);
 const dy=motion&&!reduce?Math.sin(Math.PI*f)*(motion.hop?25:5):0;
 if(reduce||!playingTime||playingTime<4){
   const col=L.themes[m.theme][5];ctx.strokeStyle=col;ctx.lineWidth=2.5;ctx.globalAlpha=reduce?.65:.68+.2*Math.sin(t*4);
   ctx.beginPath();ctx.arc(x,y,29,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
 }
 if(armed){
   ctx.fillStyle='#63eaff55';for(const n of L.directions(a.i,m.w)){const [xx,yy]=pos(n);ctx.fillRect(xx-27,yy-27,54,54);}
 }
 if(a.contact){
  ctx.save();ctx.lineWidth=4;ctx.strokeStyle=a.contact.kind==='exit'?'#7affd3':'#ff97c3';
  ctx.beginPath();ctx.arc(x,y,31+a.contact.delay*53,0,Math.PI*2);ctx.stroke();ctx.restore();
 }
 paint(ctx,'mouse',x,y-dy,72,t,{moving:!!motion,walk:f,face:a.face,dy:a.dir===0?-1:a.dir===2?1:0,alpha:a.shroud?.54:1});
 if(a.shroud>0){
  ctx.strokeStyle='#69ffff';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,33,-Math.PI/2,Math.min(1,a.shroud/5)*Math.PI*2-Math.PI/2);ctx.stroke();
  ctx.font='bold 17px sans-serif';ctx.fillStyle='#acffff';ctx.fillText(a.shroud+'×',x-10,y-33);
 }
 for(const p of burst){ctx.fillStyle=p.color;ctx.globalAlpha=Math.min(1,p.life*4);ctx.fillRect(p.x,p.y,p.size,p.size);}
 ctx.globalAlpha=1;
 if(blink>0&&!reduce){ctx.fillStyle='rgba(255,85,120,'+blink/2+')';ctx.fillRect(0,0,stage.width,stage.height);}
}
function frame(now){
 const elapsed=Math.max(0,(now-last)/1000);last=now;
 if(!document.hidden){
   if(panel==='quiz')updateTime(now);
   else if(view==='night'&&!panel){nightFrame(Math.min(.06,elapsed));}
   else if(view==='maze'&&!panel){tick(Math.min(.07,elapsed),elapsed);draw();}
 }
 requestAnimationFrame(frame);
}
function fight(){return run.m.mobs.find(b=>b.i===run.i);}
let clockStart=0;
const answerKeys='ASDFJK';
function ask(kind,chain=false){
 const a=session(),q=B.next(profile,a.cfg,practice?1:view==='night'?Math.min(10,3+a.night.stage):level(),a.stats,kind==='exit'?a.locks[a.lockIndex]:null);
 a.quiz={q,kind,elapsed:0,pick:null,chain};a.steps=0;
 if(!practice&&view==='maze'){hud();draw();}
 present();
 if(!practice)save();
 if(!chain)effects(6);
}
function updateTime(now=performance.now()){
 const z=session()?.quiz;
 if(panel!=='quiz'||!z||z.pick!==null)return;
 z.elapsed+=Math.max(0,(now-clockStart)/1000);clockStart=Math.max(now,clockStart);
 if(z.q.limit){
  const left=Math.max(0,Math.ceil(z.q.limit-z.elapsed));
  if($('left').textContent!==String(left))$('left').textContent=left;
  $('timer').classList.toggle('rush',left<=5);
  $('timeBar').style.transform='scaleX('+Math.max(0,1-z.elapsed/z.q.limit)+')';
  if(!left){z.elapsed=z.q.limit;answer(-1);}
 }
}
function trial(a){
 const lock=a.locks[a.lockIndex],list=lock.history;
 let pips='';
 for(let i=0;i<lock.window;i++)pips+=`<i class="${i<list.length?list[i]?'yes':'no':''}"></i>`;
 const goal=lock.goal===lock.window?lock.goal+' correct in a row':lock.goal+' correct in your last '+lock.window+' attempts';
 return `<div class="trial"><div class="between"><b>Exit test ${a.lockIndex+1}/${a.locks.length} · ${esc(lock.family)}</b><div class="pips" aria-label="${list.filter(Boolean).length} correct">${pips}</div></div><small>${goal} · ${list.filter(Boolean).length}/${lock.goal} correct</small></div>`;
}
const safeArt=s=>/^<svg\b/.test(s)&&!/<(?!\/?(?:svg|title|desc|g|circle|rect|ellipse|line|polygon|polyline|path|text|tspan|defs|clipPath|pattern|marker|use|linearGradient|stop)\b)|\bon\w+\s*=|href\s*=\s*['"](?!#)|javascript:/i.test(s)?s:'';
function tableMarkup(rows){
 if(!rows)return '';
 return '<div class="tablewrap"><table>'+rows.map((r,i)=>'<tr>'+r.map(v=>i?'<td>'+esc(v)+'</td>':'<th>'+esc(v)+'</th>').join('')+'</tr>').join('')+'</table></div>';
}
function resultText(z){
 const key=answerKeys[z.q.answer];
 return z.ok?'Correct · '+key:(z.pick===-1?'Time’s up':'Miss')+' · Answer was '+key;
}
function present(feedback=false){
 const a=session(),z=feedback?a.previous:a.quiz,{q,kind}=z;
 const battle=!feedback&&kind==='battle';
 if(battle)q.limit=q.par*(a.cfg.clock ? .75 : 1);
 const visual=!!q.graphic,letter=answerKeys.slice(0,q.options.length);
 const heading=feedback?'Last answer':battle?enemies[fight()?.kind]||'Guard':({exit:'Exit test',gate:'Scanner',practice:'Practice',device:'Device lock'})[kind];
 const longest=Math.max(...q.options.map(o=>String(o).length));
 const six=q.options.length>4&&(visual||longest<=22);
 const long=!visual&&longest>63;
 const options=q.options.map((o,i)=>{
   const result=!feedback?'':i===q.answer?'ok':i===z.pick?'bad':'';
   const val=String(o).startsWith('<svg')?'<div class="art">'+safeArt(String(o))+'</div>':esc(o);
   return `<button class="answer ${result}" aria-keyshortcuts="${letter[i]} ${i+1}" data-answer="${i}" ${feedback?'disabled':''}><span class="key">${letter[i]}</span>${val}</button>`;
 }).join('');
 const vb=(q.graphic||'').match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/),strip=vb&&Number(vb[1])>Number(vb[2])*1.65;
 const answers=`<div class="answers ${six?'six':''} ${long?'long':''} ${visual?'diagram':''}">${options}</div>`;
 const pane=visual?`<div class="figpair ${strip?'strip':''}"><div class="figure">${safeArt(q.graphic)}</div>${answers}</div>`:answers;
 const timed=!feedback&&q.limit>0;
 const seconds=timed?Math.ceil(Math.max(0,q.limit-z.elapsed)):0;
 const toolbar=feedback?dismiss('backReview'):practice?dismiss('endPractice'):button('pause','','x','pause').replace('<button','<button aria-label="Pause"');
 const cap=`<div class="cap"><div class="kicker">${pixel(q.domain)}<strong>${B.labels[q.domain]}</strong><span class="tag ${battle?'combat':''}">${heading}</span></div><div class="row"><span class="tag rank">Rank ${q.rank}/6</span>
 ${timed?`<span class="timer ${seconds<=5?'rush':''}" id="timer" role="timer">${icon('time')}<span><span id="left">${seconds}</span>s</span></span>`:''}${toolbar}</div></div>`;
 const bar=timed?`<div class="timeTrack ${battle?'combat':''}" aria-hidden="true"><div id="timeBar" style="transform:scaleX(${Math.max(0,1-z.elapsed/q.limit)})"></div></div>`:'';
 const what=feedback?'':kind==='device'?deviceHeading():kind==='exit'?trial(a):battle&&fight()?.hp>1?`<div class="trial">${fight().hp} more hits to defeat this guard</div>`:'';
 const previous=a.previous;
 const source=q.review?'Skill review':q.domain==='tables'?'Times tables':'Fresh variation';
 const status=practice?a.stats.right+' / '+a.stats.asked+' correct':view==='night'?'Chapter '+a.night.stage:'Maze '+format(level());
 const lastResult=previous&&z.chain?`<span class="${previous.ok?'goodText':'badText'}" role="status">${resultText(previous)}</span>`:source;
 const foot=`<div class="footnote"><span>${lastResult} · ${status}</span><span class="kbHint">${letter.split('').join(' ')} or 1–${letter.length}</span>${previous?button('review','Review last','flat','again'):''}</div>`;
 modal(feedback?'review':'quiz',cap+bar+what+`<h2 class="prompt ${q.domain==='tables'?'numeral':''}" id="dlgTitle">${esc(q.prompt)}</h2>`+
 (q.stimulus?`<div class="reading">${esc(q.stimulus)}</div>`:'')+tableMarkup(q.table)+pane+(feedback?answerSummary(z):foot),'quiz'+(visual?' visual':''));
 clockStart=performance.now();
 if(feedback){
  const dlg=$('dialog');if(dlg.scrollHeight>dlg.clientHeight)dlg.scrollTop=dlg.scrollHeight;
 }
}
function answerSummary(z){
 const {q,elapsed,ok}=z;

 let why=q.explanation||'';

 return `<div class="feedback ${ok?'':'fail'}"><h3>${resultText(z)} · ${elapsed.toFixed(1)}s</h3><p>${esc(why)}</p></div><div class="btns">${button('backReview','Back','secondary','left')}</div>`;
}
function reviewLast(){
 if(panel==='review'){backReview();return;}
 if(run?.contact&&!practice||!session()?.previous||!['','quiz','pause','nightPause'].includes(panel))return;
 if(panel==='quiz')updateTime();
 returnTo=panel;
 present(true);
}
function backReview(){
 const from=returnTo;returnTo='';
 if(from==='pause'||from==='nightPause')paused();
 else if(from==='quiz')present();
 else close();
}
function answer(i){
 const a=session(),z=a?.quiz;
 if(!z||z.pick!==null||panel!=='quiz'||i<-1||i>=z.q.options.length)return;
 if(i!==-1){updateTime();if(z.pick!==null)return;}
 const {q,kind}=z;
 z.ok=i===q.answer;z.pick=i;
 const quick=B.record(profile,a.stats,q,z.ok,z.elapsed);
 a.streak=z.ok?a.streak+1:0;
 profile.best=Math.max(profile.best,a.streak);
 z.note=z.ok?'Streak × '+a.streak:'A fresh problem is next.';
 if(!practice){
  a.asked++;a.correct+=Number(z.ok);
  const reward=z.ok?(1+Number(quick)+Number(a.streak%5===0)):0;
  a.cheese+=reward;
  z.note=z.ok?(quick?'Quick solve · ':'')+'+'+reward+' cheese':'Try a fresh puzzle.';
  if(kind==='exit'){
   z.pass=B.check(a.locks[a.lockIndex],z.ok,q);
   z.cleared=z.pass&&a.lockIndex===a.locks.length-1;
   if(z.pass)z.note=z.cleared?'Exit unlocked!':'Skill passed!';
   else if(!z.ok)z.note='Stay on this skill.';
  }else if(kind==='gate'){
   z.more=!z.ok;
   if(z.ok){a.m.items=a.m.items.filter(x=>x.i!==a.i||x.kind!=='gate');a.cp=a.i;pop(a.i,'#ff99d4',22);}
   else z.note='This gate is still locked.';
  }else if(kind==='battle'){
   const enemy=fight();z.enemy=enemies[enemy.kind];
   if(z.ok)enemy.hp--;
   z.more=enemy.hp>0;
   if(!z.more){
     a.m.mobs.splice(a.m.mobs.indexOf(enemy),1);pop(a.i,'#eab9ff',25);a.cheese+=2;z.note=z.enemy+' defeated · +'+(reward+2)+' cheese';
   }else z.note=enemy.hp+' hit'+(enemy.hp===1?'':'s')+' left';
  }
  if(view==='maze'){hud();draw();}
 }
 effects(z.pass?4:z.ok?2:3);
 nextQuestion();
}
function nextQuestion(){
 const a=session(),z=a.quiz;if(!z||z.pick===null)return;
 a.previous=z;a.quiz=null;
 if(practice){write('profile',profile);ask('practice',true);return;}
 if(z.kind==='device'){finishDevice(z);return;}
 if(z.kind==='exit'){
  if(z.pass)a.lockIndex++;
  if(z.cleared){cleared();return;}
  ask('exit',true);return;
 }
 if(z.more){ask(z.kind,true);return;}
 // Frequent gates can be less than a second apart. Keep patrols moving
 // between puzzles while retaining the original post-battle grace period.
 a.cool=z.kind==='battle'?1:.25;save();close();hud();draw();
 if(!rem()&&z.kind==='gate')toast('Scanners clear! Reach the green door.');
 else toast(resultText(z)+' · '+z.note,z.ok?1050:1700);
}

const lines=[
 'Clever mouse. Let’s see what you do with two doors.',
 'You remembered the corner. I moved the cheese.',
 'I could swear you were watching my hands.',
 'Wait until you see my next maze.',
 'You know which light comes on before the bell.',
 'Again. I need a clean result.',
 'A second off your time. Let’s try it in the dark.',
 'You used to stop when I rang the bell.',
 'One more. Then I can go home.',
 'There. A perfect little circle. Shall we go again?'
];
function rating(a){
 const b=a.budget,t=a.trip,e=t.moves+t.uses,d=Math.min(2,a.marks);
 const limits={moves:b.moves+3-d,energy:b.energy+3-d,seconds:Math.ceil(b.moves*[2.05,1.65,1.32][d])};
 const clean=!t.logged&&!t.traps;
 const valid=clean&&t.usedFind&&t.uses>=2&&t.moves<=limits.moves&&e<=limits.energy&&t.clock<=limits.seconds;
 return {valid,clean,limits,energy:e};
}
function cleared(){
 const l=level(),a=run,s=a.stats,win=l===10,t=a.trip;
 if(!a.finished){
  a.finished=true;a.result=rating(a);
  profile.top=Math.max(l,profile.top);
  if(a.result.valid)a.marks++;
  if(win)profile.wins++;
  const key=a.cfg.difficulty+'|'+l;
  if(s.asked)profile.records[key]=Math.max(profile.records[key]||0,Math.round(s.right*100/s.asked));
 }
 const r=a.result,open=a.marks>=3;
 const score=metrics([[t.moves,'Steps'],[r.energy,'Energy'],[t.clock.toFixed(1)+'s','Time']]);
 const summary=s.asked?s.right+' of '+s.asked+' correct · '+(a.m.total-rem())+' scanners offline':'No tests recorded · '+t.uses+' tools used';
 let note='';
 if(open)note='<div class="fault">REAR LATCH OPEN</div><p>The wheel keeps turning. For one second, you can see light between the teeth.</p>';
 else if(r.valid)note=`<div class="fault">UNCLASSIFIED ROUTE &nbsp; ${a.marks} / 3</div>`;
 else if(r.clean)note=`<div class="fault quiet">READER BYPASSED</div><div class="muted">${!t.usedFind||t.uses<2?'Use at least two tools, including one found in this maze.':'Calibration · '+r.limits.moves+' steps / '+r.limits.energy+' energy / '+r.limits.seconds+'s'}</div>`;
 else if(a.marks>0)note=`<div class="muted">Unclassified routes · ${a.marks} / 3</div>`;
 let quote=lines[l-1];
 if(open)quote='Wait. How did you get behind the wheel?';
 else if(r.valid)quote=a.marks===1?'You didn’t touch a single lever. Do that again.':'Clever mouse. Once more, then.';
 else if(r.clean)quote='That path was shorter. Can you do it with less?';
 save();effects(open?6:4);
 modal('cleared',`<div class="observer"></div><div class="reportBody"><div class="eyebrow">Maze ${format(l)} &nbsp; / &nbsp; ${win?'Series complete':'Complete'}</div>
 <h2 class="quote" id="dlgTitle">“${quote}”</h2>${score}<div class="muted">${summary}</div>${note}
 <div class="btns">${button('home','Save & quit','flat','home')}${open?'':button('retry','Retry maze','secondary','again')}${button('advance',open?'Slip through':win?'Finish run':'Next maze','primary','right')}</div></div>`,'center scientist');
}


// Nothing in the normal menu points to the chapters before the latch opens.
const N=window.Night;
let map=null,world=null,nightTime=0,nightSave=0,stickX=0,stickZ=0,running=false,sceneId='',altView=false,holdingRun=false;
const held=new Set();
const story=()=>N.chapters[run.night.stage];
function releaseControls(){stick=null;$('stick').hidden=true;held.clear();running=holdingRun=false;stickX=stickZ=0;if($('knob'))$('knob').style.transform='';}
function dropWorld(){
 releaseControls();
 if(world){world.dispose();world=null;}
 map=null;sceneId='';$('outside').hidden=true;$('shell').classList.remove('outsideMode');
}
function setDisplay(fallback=false){
 if(world){world.dispose();world=null;}
 const old=$('scene'),c=document.createElement('canvas');
 c.id='scene';c.width=1152;c.height=648;c.setAttribute('aria-label','Laboratory, viewed from behind Pip. Move with arrow keys or WASD.');old.parentNode.replaceChild(c,old);
 try{
   if(fallback)throw new Error('map');
   world=window.createWorld(c,map);altView=false;
 }catch(error){
   if(!fallback){setDisplay(true);return;}
   world=window.createFallback(c,map);altView=true;
 }
 $('radar').hidden=altView;
 $('display').innerHTML=icon('map')+(altView?'3D':'Map');
}
function renderNight(){
 if(!world)return;
 const a=run.night;
 try{world.render(a,nightTime);}
 catch(error){
  if(altView)throw error;
  setDisplay(true);world.render(a,nightTime);notice('3D unavailable. Using the room map.');
 }
 if(!altView)window.radar($('radar'),map,a,nightTime);
}
function chapterSelect(){
 const max=Math.min(5,profile.outside||0);
 let rows='';
 for(let n=1;n<=max;n++)rows+=`<button class="chapterChoice raised" data-action="chapter-${n}"><span>${format(n)}</span>${N.chapters[n].name}${icon('right')}</button>`;
 modal('chapters',header('Beyond the glass')+
 '<p>Start a chapter with your current puzzle settings.'+(run?' This replaces the active checkpoint.':'')+'</p>'+rows);
}
function launchChapter(stage,fromMenu=false){
 if(fromMenu){
  if(stage>(profile.outside||0))return;
  run={cfg:clone(cfg),streak:0,cheese:0,correct:0,asked:0,marks:3};
 }
 const a=run,from=stage===2&&a.night?.stage===1?[a.night.x,a.night.z]:null;
 dropWorld();a.night=N.start(stage,from);delete a.initial;delete a.m;delete a.previous;
 a.quiz=null;a.stats=B.room();a.locks=null;a.finished=false;
 profile.outside=Math.max(profile.outside||0,stage);
 enterNight();
}
function enterNight(){
 practice=null;view='night';close();
 $('home').hidden=$('maze').hidden=true;$('outside').hidden=$('pause').hidden=false;
 $('shell').classList.remove('playing');$('shell').classList.add('outsideMode');
 const a=run.night;
 if(!map||map.stage!==a.stage||!world){map=N.map(a.stage);setDisplay();nightTime=0;sceneId='';}
 N.update(map,a);nightHud();renderNight();save();window.scrollTo(0,0);
 if(run.quiz)present();
 else if(a.mode==='intro'||a.mode==='won')narrate();
 else if(a.mode==='caught')caught();
}
function narrate(){
 const a=run.night,c=story(),win=a.mode==='won',end=win&&a.stage===5;
 const lines=win?c.win:c.story;
 const title=end?'An open field':win?['','Under cover','All four of us','Fresh air','Follow the signature'][a.stage]:c.name;
 const next=win?(end?'End story':'Next chapter'):a.stage===1?'Run':'Continue';
 if(end)profile.liberated=true;
 save();
 modal('narrative',`<div class="storyArt">${pic(win?'flag':'mouse')}<div><div class="eyebrow">Chapter ${format(a.stage)} &nbsp; / &nbsp; ${c.stamp}</div><h2 id="dlgTitle">${title}</h2></div></div>
 ${lines.map(t=>`<p>${esc(t)}</p>`).join('')}
 ${win?'':`<div class="missionHint"><b>${c.goal}</b><small>${a.stage===1?'Move with WASD or arrows. Hold Shift to sprint. X drops a noise lure.':'Move with WASD or arrows. Press E at a glowing marker. R reviews your last answer.'}</small></div>`}
 <div class="btns">${button('home','Save & quit','flat','home')}${button('storyNext',next,'primary','right')}</div>`,'storyCard');
}
function storyNext(){
 const a=run.night;
 if(a.mode==='won'){
  if(a.stage===5){run=null;setup();return;}
  launchChapter(a.stage+1);return;
 }
 a.mode='play';close();save();effects(1);
}
function pauseNight(){
 const a=run.night;
 save();
 modal('nightPause',header('Chapter '+a.stage+' · '+story().name,'resume')+
 `<p>${story().goal}</p><div class="missionHint"><b>WASD or arrows · Shift to sprint · E to interact</b><small>Drag on the scene to move on touchscreens. Green markers are active. Hide behind furniture to break sight. Drop a noise lure with X to draw guards away from you.</small></div>
 ${a.journal.length?'<h3 class="fieldTitle">Field notes</h3>'+a.journal.map(t=>'<p class="entry">'+esc(t)+'</p>').join(''):''}
 <div class="btns">${run.previous?button('review','Last answer','flat','again'):''}${button('restartNight','Restart chapter','flat','again')}</div>
 <div class="btns">${button('home','Save & quit','secondary','home')}${button('resume','Resume','primary','play')}</div>`);
}
function caught(){
 const a=run.night;
 save();effects(3);
 modal('caught',`<div class="eyebrow">Chapter ${format(a.stage)} / Contact</div><h2 class="big" id="dlgTitle">Caught in the light</h2>
 <p>${a.stage===1?'Aim for a green marker. Hold Shift and turn around the benches. X leaves a decoy where you’re standing.':'The others held their positions. Regroup at your last checkpoint and slip around the patrol.'}</p>
 <div class="btns">${button('home','Save & quit','flat','home')}${button('regroup','Try again','primary','again')}</div>`);
}
function nightHud(){
 const a=run.night,c=story(),p=N.nearby(map,a),target=map.points.find(x=>x.id===a.target);
 const alarm=a.guards.some(g=>g.alert)&&a.lure<=0;
 const near=p&&a.active.includes(p.id),name=near?p.label:target?.label||'Complete';
 const title=near?'E · '+name:name;
 const dur=Math.ceil(a.noise);
 const level=alarm?'Pursuit':a.lure>0?'Decoy':a.guards.length?'Unseen':'Lights out';
 const id=[a.stage,title,level,dur,a.friends.length,a.journal.length,a.flash>0].join('/');
 if(id!==sceneId){
  sceneId=id;
  $('chapterLabel').textContent='CH. '+format(a.stage);$('chapterName').textContent=c.name;
  $('alert').textContent=level;$('alert').classList.toggle('alarm',alarm);
  $('friendCount').textContent=(a.friends.length+1)+' / 4';
  $('lure').hidden=!a.guards.length;$('lure').disabled=a.noise>0;
  $('lure').textContent=dur?'Lure · '+dur+'s':'Lure · X';
  $('useLab').hidden=a.stage===1;$('useLab').disabled=!near;
  $('taskLine').textContent=a.stage===1?'Reach any green hiding spot':title;
  $('taskLine').classList.toggle('ready',!!near);
  $('news').hidden=a.flash<=0||!a.journal.length;$('news').textContent=a.journal.at(-1)||'';
 }
 $('stamina').style.transform=`scaleX(${a.energy})`;
 $('stamina').classList.toggle('spent',!!a.exhausted);
}
function nightFrame(dt){
 const a=run.night;
 const cmd={x:stickX+Number(held.has(1))-Number(held.has(3)),z:stickZ+Number(held.has(2))-Number(held.has(0)),run:running||holdingRun};
 nightTime+=dt;nightSave+=dt;
 if(a.stage===1&&a.elapsed===0&&!cmd.x&&!cmd.z&&!a.lure){
   $('taskLine').textContent='Move to start · Reach a green hiding spot';sceneId='';renderNight();return;
 }
 if(dt>.03){N.tick(map,a,cmd,dt*.5);N.tick(map,a,cmd,dt*.5);}
 else N.tick(map,a,cmd,dt);
 nightHud();renderNight();
 if(a.mode==='caught')caught();
 else if(a.mode==='won'){effects(4);narrate();}
 else if(nightSave>2){write('run',run);nightSave=0;}
}
// The feeder is a six-contact rotary switch. Wires light only when both ends meet.
function voltage(masks){
 const lit=new Set(),queue=[];
 if(masks[0]&8){lit.add(0);queue.push(0);}
 for(let i=0;i<queue.length;i++){
  const u=queue[i];
  for(const [v,a,b] of [[u-3,1,4],[u+1,2,8],[u+3,4,1],[u-1,8,2]]){
   if(v<0||v>5||Math.abs(v%3-u%3)>1||lit.has(v))continue;
   if(masks[u]&a&&masks[v]&b){lit.add(v);queue.push(v);}
  }
 }
 return {lit,on:lit.size===6&&!!(masks[5]&2)};
}
const turnMask=v=>((v<<1)&15)|(v>>3);
function circuit(){
 const a=run.night;
 a.circuit??=[12,6,12,3,9,3].map(start=>{
   let v=start;for(let i=1+Math.floor(Math.random()*3);i>0;i--)v=turnMask(v);return v;
 });
 const {lit}=voltage(a.circuit);
 const contacts=a.circuit.map((v,i)=>{
   const arms=['M40 40 V0','M40 40 H80','M40 40 V80','M40 40 H0'].filter((_,j)=>v&(1<<j)).join(' ');
   return `<button data-action="turn-${i}" aria-label="Rotate contact ${answerKeys[i]}" class="contact ${lit.has(i)?'live':''}"><svg viewBox="0 0 80 80"><path d="${arms}" fill="none" stroke="#081424" stroke-width="15"/><path d="${arms}" fill="none" stroke="currentColor" stroke-width="7"/><circle fill="#172138" stroke="currentColor" stroke-width="3" cx="40" cy="40" r="11"/><text x="40" y="44" text-anchor="middle" font-size="12" fill="white">${answerKeys[i]}</text></svg></button>`;
 }).join('');
 modal('wire',header('Feeder relay','leaveWire')+
 `<p>The fuse is in. Connect the input to the output through all six contacts. Click a tile or press its letter to turn it clockwise.</p>
 <div class="circuit"><b class="inlet">IN</b><div class="wires">${contacts}</div><b class="outlet">OUT</b></div><div class="between"><span class="muted">${lit.size} of 6 contacts live</span>${button('leaveWire','Step away','flat','left')}</div>`);
 save();
}
function turnWire(i){
 if(panel!=='wire'||i<0||i>=6)return;
 const a=run.night;
 a.circuit[i]=turnMask(a.circuit[i]);
 if(voltage(a.circuit).on){
  a.wired=true;effects(2);close();
  afterAct(N.solve(map,a,'panel',true));
 }else{effects(0);circuit();}
}


function deviceHeading(){
 const a=run.night,p=map.points.find(o=>o.id===a.device);
 return `<div class="trial"><b>${esc(p.label)}</b> &nbsp; · &nbsp; Contact ${(a.checked[p.id]||0)+1} / ${p.test}</div>`;
}
function afterAct(result){
 const a=run.night;
 if(result.puzzle==='panel'&&!a.wired){circuit();return;}
 if(result.puzzle){a.device=result.puzzle;ask('device');return;}
 nightHud();renderNight();save();
 if(a.mode==='won'){effects(4);narrate();}
 else if(result.msg&&result.msg!==a.journal.at(-1))notice(result.msg);
 else effects(1);
}
function finishDevice(z){
 const a=run.night,result=N.solve(map,a,a.device,z.ok);
 if(result.again){ask('device',true);return;}
 a.device=null;
 close();afterAct(result);

}
function nightAction(k){
 const a=run?.night;
 switch(k){
 case 'leaveWire':close();break;
 case 'chapters':chapterSelect();break;
 case 'storyNext':storyNext();break;
 case 'regroup':N.restart(map,a);close();nightHud();renderNight();save();break;
 case 'restartNight':launchChapter(a.stage);break;
 case 'display':setDisplay(!altView);renderNight();break;
 case 'device':if(!panel)afterAct(N.act(map,a));break;
 case 'lure':if(!panel&&N.lure(a)){effects(6);nightHud();}break;
 default:if(/^turn-[0-5]$/.test(k))turnWire(Number(k.at(-1)));else if(/^chapter-[1-5]$/.test(k))launchChapter(Number(k.at(-1)),true);
 }
}
const floor=$('viewport');
let stick=null;
function drag(e){
 if(!stick||stick.id!==e.pointerId)return;
 const x=e.clientX-stick.x,y=e.clientY-stick.y,scale=Math.max(34,Math.hypot(x,y));
 stickX=x/scale;stickZ=y/scale;
 $('knob').style.transform=`translate(${stickX*23}px,${stickZ*23}px)`;
}
floor.addEventListener('pointerdown',e=>{
 if(panel||stick)return;
 e.preventDefault();floor.setPointerCapture?.(e.pointerId);
 stick={x:e.clientX,y:e.clientY,id:e.pointerId};
 const r=floor.getBoundingClientRect();
 $('stick').style.left=(e.clientX-r.left)+'px';$('stick').style.top=(e.clientY-r.top)+'px';$('stick').hidden=false;
});
floor.addEventListener('pointermove',drag);
$('sprint').addEventListener('pointerdown',e=>{e.preventDefault();$('sprint').setPointerCapture?.(e.pointerId);holdingRun=true;});
for(const ev of ['pointerup','pointercancel','lostpointercapture']){
 floor.addEventListener(ev,e=>{if(stick?.id===e.pointerId){stick=null;stickX=stickZ=0;$('stick').hidden=true;}});
 $('sprint').addEventListener(ev,()=>holdingRun=false);
}

function train(){
 practice={cfg:JSON.parse(JSON.stringify(cfg)),stats:B.room(),streak:0};ask('practice');
}
function endPractice(){
 const s=practice.stats;
 modal('results',header('Practice complete','home')+
 metrics([[s.right+'/'+s.asked,'Correct'],[s.quick,'Quick solves'],[s.asked?(s.seconds/s.asked).toFixed(1)+'s':'–','Average']])+
 '<p>Your answers will help tune your next puzzles. '+(run?'Your saved maze is still here.':'')+'</p><div class="btns">'+button('home','Back to setup','primary','home')+'</div>');
 save();
}
function action(k){
 switch(k){
  case 'start':
   if(run)modal('confirm',header('Start a new run?')+'<p>This replaces your saved maze on level '+level()+'. You’ll keep your skill progress and records.</p><div class="btns">'+button('dismiss','Cancel')+button('fresh','Start over','primary','play')+'</div>');
   else fresh();break;
  case 'fresh':fresh();break;
  case 'sound':sound=!sound;audioUI();write('sound',sound);effects(1);break;
  case 'clock':cfg.clock=!cfg.clock;settings();break;
  case 'practice':train();break;
  case 'progress':progress();break;
  case 'guide':guide();break;
  case 'resume':enter();break;
  case 'pause':updateTime();paused();break;
  case 'dismiss':leavePanel();break;
  case 'shop':shop();break;
  case 'route':run.route=!run.route;hud();write('run',run);break;
  case 'review':reviewLast();break;
  case 'backReview':backReview();break;
  case 'retry':initRoom(level(),true);break;
  case 'advance':if(run.marks>=3)launchChapter(1);else if(level()===10){run=null;setup();}else initRoom(level()+1);break;
  case 'home':setup();break;
  case 'endPractice':endPractice();break;
  default:nightAction(k);break;
 }
}
function changeChoice(el){
 const {diff,freq,focus}=el.dataset;
 let sel;
 if(diff!=null){cfg.difficulty=+diff;sel='diff';}
 if(freq!=null){cfg.cadence=+freq;sel='freq';}
 if(focus){
  const f=cfg.focus;
  if(focus==='mix')cfg.focus=B.domains.slice();
  else if(f.length===B.domains.length)cfg.focus=[focus];
  else if(f.includes(focus))cfg.focus=f.length===1?B.domains.slice():f.filter(d=>d!==focus);
  else cfg.focus=f.concat(focus);
  if(cfg.focus.length===B.domains.length||!cfg.focus.includes('tables'))cfg.table=0;
  sel='focus';
 }
 if(sel){settings();document.querySelector('[data-'+sel+'="'+el.dataset[sel]+'"]')?.focus({preventScroll:true});effects(0);}
}
document.addEventListener('click',e=>{
 const el=e.target.closest?.('button');
 if(!el||el.disabled||(panel&&!$('dialog').contains(el)))return;
 const {answer:pick,action:k,use:power,buy,dir}=el.dataset;
 if(pick!=null){if(e.detail<=1||e.detail==null)answer(Number(pick));return;}
 if(k){if(view==='maze'&&!panel&&run.contact&&k!=='pause')return;action(k);return;}
 if(buy){
  const cost=inventory.find(x=>x[0]===buy)?.[2];
  if(panel==='shop'&&run.cheese>=cost){run.cheese-=cost;run.tools[buy]++;effects(1);hud();shop();save();}return;
 }
 if(power){use(power);return;}
 if(dir!=null&&!e.detail){pending=+dir;return;}
 changeChoice(el);
});
$('tableN').addEventListener('change',e=>{cfg.table=Number(e.target.value);write('settings',cfg);});
const directions={arrowup:0,w:0,arrowright:1,d:1,arrowdown:2,s:2,arrowleft:3,a:3};
function escAction(){
 if(panel==='wire')close();
 else if(panel==='review')backReview();
 else if(!panel&&view!=='home')paused();
 else if(panel==='quiz'){if(practice)endPractice();else{updateTime();paused();}}
 else if(panel==='pause'||panel==='nightPause')enter();
 else if(['guide','shop','progress','confirm','chapters'].includes(panel))leavePanel();
 else if(panel==='results')setup();
}
window.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey)return;
 const k=e.key.toLowerCase(),dir=directions[k];
 if(k==='escape'){if(!e.repeat)escAction();e.preventDefault();return;}
 if(k==='r'&&(view!=='home'||practice)&&!e.repeat){e.preventDefault();reviewLast();return;}
 if(panel){
  if(k==='tab'){
    const buttons=Array.from($('dialog').querySelectorAll('button:not([disabled])'));
    if(buttons.length){const x=buttons.indexOf(document.activeElement);
     if(e.shiftKey&&x<=0){buttons.at(-1).focus();e.preventDefault();}
     else if(!e.shiftKey&&x===buttons.length-1){buttons[0].focus();e.preventDefault();}
    }return;
  }
  if(e.repeat)return;
  if(panel==='wire'){const i=answerKeys.indexOf(k.toUpperCase());if(i>=0){e.preventDefault();turnWire(i);}return;}
  if(panel==='quiz'){
   const pick=/^[1-6]$/.test(k)?Number(k)-1:answerKeys.indexOf(k.toUpperCase());
   if(pick>=0){e.preventDefault();answer(pick);}
  }else if(k==='enter'&&e.target.tagName!=='BUTTON'){
    if(panel==='pause'||panel==='nightPause'){e.preventDefault();enter();}
    else if(panel==='narrative'){e.preventDefault();storyNext();}
    else if(panel==='caught'){e.preventDefault();nightAction('regroup');}
    else if(panel==='cleared'){e.preventDefault();action('advance');}
  }
  return;
 }
 if(view==='night'){
  if(dir!=null){e.preventDefault();if(!e.repeat)held.add(dir);return;}
  if(k==='shift'){running=true;return;}
  if(e.repeat)return;
  if(k==='e'){e.preventDefault();nightAction('device');}
  if(k==='x')nightAction('lure');
  if(k==='p')paused();
  if(k==='m')nightAction('display');
  return;
 }
 if(view!=='maze'||run.contact)return;
 if(dir!=null){e.preventDefault();if(!e.repeat){keys=keys.filter(n=>n!==dir).concat(dir);pending=dir;path=[];}return;}
 if(e.repeat)return;
 if(/^[123]$/.test(k))use(inventory[+k-1][0]);else if(k==='b')shop();else if(k==='h')action('route');else if(k==='p')paused();
});
window.addEventListener('keyup',e=>{held.delete(directions[e.key.toLowerCase()]);if(e.key==='Shift')running=false;keys=keys.filter(k=>k!==directions[e.key.toLowerCase()]);});
window.addEventListener('blur',()=>{clearInput();if(view!=='home'&&!panel)paused();});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){updateTime();clearInput();if(view!=='home'&&!panel)paused();save();}
 last=clockStart=performance.now();
});
window.addEventListener('pagehide',()=>{if(!document.hidden)updateTime();save();});
let startPointer;
stage.addEventListener('pointerdown',e=>{
 if(panel||run.contact)return;e.preventDefault();startPointer=[e.clientX,e.clientY];stage.setPointerCapture?.(e.pointerId);
});
stage.addEventListener('pointerup',e=>{
 if(!startPointer||panel||run.contact)return;
 const [sx,sy]=startPointer;startPointer=null;
 const rect=stage.getBoundingClientRect(),m=run.m;
 const x=Math.floor((e.clientX-rect.left)*m.w/rect.width),y=Math.floor((e.clientY-rect.top)*m.h/rect.height);
 const dir=(dx,dy)=>Math.abs(dx)>Math.abs(dy)?dx>0?1:3:dy>0?2:0;
 if(Math.hypot(e.clientX-sx,e.clientY-sy)>21){pending=dir(e.clientX-sx,e.clientY-sy);path=[];return;}
 if(x<0||y<0||x>=m.w||y>=m.h)return;
 if(armed){pending=dir(x-run.i%m.w,y-Math.floor(run.i/m.w));return;}
 if(m.tiles[y*m.w+x]){toast('Tap a floor tile to walk.');return;}
 const from=motion?.to??run.i;
 path=L.path(m,from,y*m.w+x);if(!path.length)path=L.route(m,from,y*m.w+x);
});
stage.addEventListener('pointercancel',()=>{startPointer=null;});
$$('[data-dir]').forEach(b=>{
 b.addEventListener('pointerdown',e=>{if(panel)return;e.preventDefault();b.setPointerCapture?.(e.pointerId);pressed=pending=+b.dataset.dir;path=[];});
 for(const ev of ['lostpointercapture','pointerup','pointercancel'])b.addEventListener(ev,()=>{pressed=null;});
});
$$('[data-ico]').forEach(i=>i.innerHTML=icon(i.dataset.ico));
$('tableN').innerHTML='<option value="0">All tables</option>'+Array.from({length:11},(_,i)=>`<option value="${i+2}">${i+2} × table</option>`).join('');
$('sparkles').innerHTML=[[9,22],[25,13],[32,81],[3,72],[76,17],[53,41],[72,80],[84,69],[91,63],[96,50],[44,78],[57,19],[20,86]].map(([x,y],i)=>`<i style="--x:${x}%;--y:${y}%;--t:-${(i*.73).toFixed(2)}s;--c:${i%2?'#fff2a7':'#99fcff'}"></i>`).join('');
settings();audioUI();requestAnimationFrame(frame);

})();
