// Pure 2D collision helpers, independent of the renderer.
// Return a segment fraction in [0,1], or Infinity when there is no impact.
export function circleTime(x,z,X,Z,cx,cz,r) {
  const dx=X-x,dz=Z-z,ox=x-cx,oz=z-cz;
  const c=ox*ox+oz*oz-r*r;
  if(c<=0)return 0;
  const a=dx*dx+dz*dz;
  if(!a)return Infinity;
  const b=ox*dx+oz*dz, disc=b*b-a*c;
  if(b>=0 || disc<0)return Infinity;
  const t=(-b-Math.sqrt(disc))/a;
  return t>=0 && t<=1?t:Infinity;
}

// Grid traversal (supercover). 1 is a solid wall, 2 is deliberately shot-passable.
// Corner contact with either adjacent wall blocks the shot; walls win impact ties.
export function wallTime(grid,x,z,X,Z) {
  const dx=X-x,dz=Z-z,sx=Math.sign(dx),sz=Math.sign(dz);
  let i=Math.floor(x),j=Math.floor(z);
  const wall=(a,b)=>grid.at(a+.5,b+.5)===1;
  if(wall(i,j))return 0;
  const tx=sx?Math.abs(1/dx):Infinity,tz=sz?Math.abs(1/dz):Infinity;
  let a=sx?((sx>0?i+1:i)-x)/dx:Infinity;
  let b=sz?((sz>0?j+1:j)-z)/dz:Infinity;
  while(Math.min(a,b)<=1) {
    if(Math.abs(a-b)<=1e-10) {
      if(wall(i+sx,j)||wall(i,j+sz)||wall(i+sx,j+sz))return Math.min(a,b);
      i+=sx;j+=sz;a+=tx;b+=tz;
    } else if(a<b) {
      i+=sx;if(wall(i,j))return a;a+=tx;
    } else {
      j+=sz;if(wall(i,j))return b;b+=tz;
    }
  }
  return Infinity;
}

// Stable ordering: nearest time first, then runtime entity identifier or input order.
export function impacts(targets,x,z,X,Z,r,radius,wall=Infinity) {
  return targets.map((target,index)=>({target,index,t:circleTime(x,z,X,Z,target.x,target.z,r+radius(target))}))
    .filter(hit=>hit.t!==Infinity && hit.t<wall)
    .sort((a,b)=>a.t-b.t || (a.target.eid??a.index)-(b.target.eid??b.index));
}

// Blink can cross low scenery, never solid walls; physical moves stop at the first
// blocked footprint. Sample short steps for the existing four-corner body radius.
export function movementEnd(grid,x,z,dx,dz,blink,r=.38) {
  const d=Math.hypot(dx,dz);if(!d)return [x,z];
  const wall=wallTime(grid,x,z,x+dx,z+dz);
  const n=Math.ceil(d/.1);
  let best=[x,z];
  for(let i=1;i<=n;i++) {
    const t=i/n;if(t>=wall)break;
    const X=x+dx*t,Z=z+dz*t;
    if(grid.free(X,Z,r))best=[X,Z];
    else if(!blink)break;
  }
  return best;
}
