// For each quadrant, split the angular interval at a cell's far corner.
// A ray can only leave by the x or z edge, and stops at the first solid wall.
// The reflected camera has the same x,z. Both views share this visibility set.
function sightGrid(){
 const width=grid[0].length;
 const visible=new Uint8Array(width*grid.length);
 let x0=0,z0=0,dx=1,dz=1,px=0,pz=0;
 function visit(x,z,lo,hi){
  if(!openAt(x,z))return;
  visible[z*width+x]=1;
  const slope=Math.max(0,(z-pz)*dz+.5)/Math.max(1e-10,(x-px)*dx+.5);
  if(lo<=slope)visit(x+dx,z,lo,Math.min(slope,hi));
  if(hi>=slope)visit(x,z+dz,Math.max(slope,lo),hi);
 }
 let lastX=NaN,lastZ=NaN;
 return (x,z)=>{
  if(x===lastX&&z===lastZ)return visible;
  lastX=x;lastZ=z;px=x/S;pz=z/S;x0=cell(x);z0=cell(z);
  visible.fill(0);
  for(dx=-1;dx<=1;dx+=2)for(dz=-1;dz<=1;dz+=2)visit(x0,z0,0,Infinity);
  return visible;
 }
}
