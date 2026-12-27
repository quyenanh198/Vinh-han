// Matched basic and active rotations. No loot, save callbacks, UI or actual player input.
import {pathToFileURL} from 'node:url';
import * as D from '../game/data.js';
import {arena} from './benchmark.mjs';
const hz=60, seconds=30;
function drill(champ,seed,active,lead=15){
  const g=arena(champ,seed);
  const skill=champ==='ice'?'nova':'shield';
  g.learn(skill);
  g.p.guardMeter=100;
  const m=g.spawn('warrior',8,9.5);
  m.awake=true;
  m.hp=m.max=10000;
  const r=m.practice={hits:0,direct:0,secondary:0,crit:0};
  let taken=0,casts=0;
  const cues={shatter:0,parry:0,riposte:0};
  g.fx=new Proxy({impact:k=>cues[k]++},{get:(o,k)=>o[k]??(()=>{})});
  for(let t=0;t<hz*seconds;t++){
    // One incoming physical attack every 10s. Start shield 250ms before impact.
    if(active && (champ==='ice'?g.frostMarks(m)===5:t%600===120-lead)){
      if(g.cast(skill,{x:m.x,z:m.z})) casts++;
    }
    g.tick(1/hz);
    if(t%600===120){
      const before=g.p.life+g.p.es;
      g.hurt(10,false,m);
      taken+=before-g.p.life-g.p.es;
    }
  }
  const round=x=>+x.toFixed(3);
  return {champ,seed,active,lead:champ==='warrior' && active?lead:null,casts,...cues,dps:round((r.direct+r.secondary)/seconds),taken:round(taken)};
}
export function combatDrill(){
  const original=D.champ;
  try {
    return ['ice','warrior'].flatMap(champ=>[17,42,91].flatMap(seed=>
      [drill(champ,seed,false),...(champ==='warrior'?[30,15,3]:[15]).map(lead=>drill(champ,seed,true,lead))]));
  } finally { D.use(original); }
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) console.table(combatDrill());
