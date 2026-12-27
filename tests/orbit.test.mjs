import {test} from 'node:test';
import assert from 'node:assert/strict';
import {arena} from '../tools/benchmark.mjs';

// Camera elevation from main.js. Compare projected cores, excluding translucent halos.
test('five Ice cores stay distinct across a full orbit at mobile and desktop zooms',()=>{
  const G=arena('ice',42),p=G.p;
  p.ox=p.oz=0;
  for(const zoom of [11,23,36,45]){
    const up=.72*zoom-.9,back=.70*zoom,dist=Math.hypot(up,back);
    for(let frame=0;frame<600;frame++){
      p.oa=G.time=frame/60;
      const projected=[];
      for(let i=0;i<5;i++){
        const [x,y,z]=G.orbAt(i,5);
        const depth=(x+z)*Math.SQRT1_2;
        const scale=1/(dist-(depth*back+(y-.9)*up)/dist);
        const u=(x-z)*Math.SQRT1_2*scale;
        const v=((y-.9)*back-depth*up)/dist*scale;
        const r=.62*1.35/2.05*scale;
        for(const prior of projected) assert.ok(Math.hypot(u-prior.u,v-prior.v)>r+prior.r,
          'overlap at zoom '+zoom+', frame '+frame+', orb '+i);
        projected.push({u,v,r});
      }
    }
  }
});
