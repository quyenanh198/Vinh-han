// Offline diagnostic replay for the same ruleset/runtime. Not a save format,
// competitive verification mechanism, or production frame scheduler.
import {RNG_VERSION,gameplayRngState} from './random.js';
import {SKILLS,ZONES} from './data.js';
export const REPLAY_VERSION=1, REPLAY_HZ=60, MAX_REPLAY_TICKS=36000;

function canonical(value) {
  if(value===undefined)return null;
  if(typeof value==='number'&&!Number.isFinite(value))return String(value);
  if(ArrayBuffer.isView(value))return Array.from(value,canonical);
  if(Array.isArray(value))return value.map(canonical);
  if(value && typeof value==='object'){
    return Object.fromEntries(Object.keys(value).sort().filter(k=>typeof value[k]!=='function'&&value[k]!==undefined).map(k=>[k,canonical(value[k])]));
  }
  return value;
}
export function diagnosticHash(value) {
  const s=JSON.stringify(canonical(value));let h=2166136261;
  for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);
  return (h>>>0).toString(16).padStart(8,'0');
}
export function layoutDigest(W) {
  return diagnosticHash({grid:W.grid.a,N:W.N,start:W.start,end:W.end,exit:W.exit,packs:W.packs,
    chests:W.chests?.map(({x,z,a})=>({x,z,a})),gates:W.gates,core:W.core,pads:W.pads,reach:W.reach});
}
// Project live state into stable values; references use runtime actor identifiers.
// Only allocator-dependent inventory IDs, visual fields and derived rendering
// state are ignored. A closure's implementation cannot itself be serialized.
export function gameplaySnapshot(G) {
  const actors=new Map([[G.p,'player'],...G.team.map((a,i)=>[a,'ally:'+i]),...G.mobs.map(m=>[m,'mob:'+m.eid])]);
  if(G.core)actors.set(G.core,'core');
  const encode=(v)=>{
    if(v && typeof v==='object'){
      if(actors.has(v))return actors.get(v);
      if(Number.isSafeInteger(v.eid)&&Number.isInteger(v.generation))return 'mob:'+v.eid;
      if(v instanceof Set)return [...v].map(encode);
      if(ArrayBuffer.isView(v))return Array.from(v,encode);
      if(Array.isArray(v))return v.map(encode);
      return Object.fromEntries(Object.entries(v).filter(([k,val])=>typeof val!=='function'&&val!==undefined&&!(k==='id'&&['gear','gem','cur'].includes(v.t))).map(([k,val])=>[k,encode(val)]));
    }
    return v;
  };
  const project=(o,omit=[])=>o==null?null:Object.fromEntries(Object.entries(o).filter(([k,v])=>!omit.includes(k)&&typeof v!=='function'&&v!==undefined).map(([k,v])=>[k,encode(v)]));
  const mobVisual=['t','ct','pc','pt','mix','mixK','clip','flash','col'];
  const areaVisual=['visual','visualToken','v','then'];
  return canonical({
    version:REPLAY_VERSION, rngVersion:G.rngVersion, rootSeed:G.seed, worldSeed:G.worldSeed, rng:gameplayRngState(G.random),
    zone:G.z?.id, tier:G.zoneTier, lv:G.lv, instance:G.instance, time:G.time, entitySerial:G.entitySerial,
    actionSerial:G.actionSerial, side:G.side, cleared:G.cleared, out:G.out, boss:encode(G.boss), profile:encode(G.P),
    layout:layoutDigest(G.W), chests:G.W.chests?.map(c=>!!c.open),
    player:project(G.p,['kick']), mobs:G.mobs.map(m=>project(m,mobVisual)),
    allies:G.team.map(a=>project(a,['flash','hurtT'])), core:project(G.core),
    input:project(G.input,['want','go']), go:project(G.input.go,['F']), wantsInteraction:typeof G.input.want==='function',
    focus:encode(G.focus), hand:encode(G.hand), wave:encode(G.wave),
    shots:G.shots.filter(s=>!s.ghost).map(s=>project(s,['c','s','y'])),
    areas:G.areas.map(a=>({...project(a,areaVisual),callback:typeof a.then==='function'})),
    pending:G.later.filter(l=>!l.visualOnly).map(l=>project(l,['f','visualOnly'])),
    loot:G.loot.map(l=>project(l,['beam','col'])), dropCount:G.dropIds.size,
    // Path fields are derived, but their cached values influence movement.
    path:diagnosticHash([G.pf,G.pfT,G.cf,G.gf,G.input.go?.F]), bt:G.bt, god:!!G.god
  });
}

const uint32=n=>Number.isInteger(n)&&n>=0&&n<=0xffffffff;
const finite=n=>Number.isFinite(n);
const isZone=id=>ZONES.some(z=>z.id===id);
export function validateTape(tape) {
  if(!tape||tape.version!==REPLAY_VERSION||tape.rngVersion!==RNG_VERSION||!uint32(tape.seed)||
     !Number.isInteger(tape.ticks)||tape.ticks<1||tape.ticks>MAX_REPLAY_TICKS||!Array.isArray(tape.events)||tape.events.length>100000)
    throw new Error('Invalid replay header');
  let prior=-1;
  for(const e of tape.events){
    if(!e||!Number.isInteger(e.tick)||e.tick<prior||e.tick<0||e.tick>=tape.ticks)throw new Error('Invalid replay event tick');
    prior=e.tick;
    switch(e.type){
      case 'move':if(finite(e.dx)&&finite(e.dz)&&Math.abs(e.dx)<=1&&Math.abs(e.dz)<=1)continue;break;
      case 'cast':if(Object.hasOwn(SKILLS,e.id)&&finite(e.x)&&finite(e.z)&&(e.eid===undefined||Number.isSafeInteger(e.eid)&&e.eid>0))continue;break;
      case 'auto':if(typeof e.enabled==='boolean')continue;break;
      case 'flask':if(e.index===0||e.index===1)continue;break;
      case 'travel':if(isZone(e.zone))continue;break;
      case 'revive':case 'rush':continue;
    }
    throw new Error('Invalid replay command: '+e.type);
  }
  return tape;
}
function applyEvent(G,e){
  switch(e.type){
    case 'move':G.input.dx=e.dx;G.input.dz=e.dz;break;
    case 'cast':{
      const m=e.eid===undefined?undefined:G.mobs.find(m=>m.eid===e.eid&&!m.dead);
      if(e.eid===undefined||m)G.cast(e.id,{x:e.x,z:e.z,m});
      break;
    }
    case 'auto':G.P.auto=e.enabled;break;
    case 'flask':G.flask(e.index);break;
    case 'travel':G.enter(e.zone);break;
    case 'revive':if(G.p.dead)G.revive();break;
    case 'rush':G.rush();break;
  }
}
export function runReplay(G,tape,{checkpointEvery=30}={}){
  validateTape(tape);
  if(G.ui||G.save||!G.W||G.seed!==tape.seed||G.rngVersion!==tape.rngVersion)
    throw new Error('Replay requires isolated, initialized Game with matching seed');
  if(!Number.isInteger(checkpointEvery)||checkpointEvery<1)throw new Error('Invalid replay checkpoint interval');
  let at=0;const checkpoints=[];let snapshot;
  for(let tick=0;tick<tape.ticks;tick++){
    while(at<tape.events.length&&tape.events[at].tick===tick)applyEvent(G,tape.events[at++]);
    G.tick(1/REPLAY_HZ);
    if((tick+1)%checkpointEvery===0||tick+1===tape.ticks){
      snapshot=gameplaySnapshot(G);checkpoints.push({tick:tick+1,digest:diagnosticHash(snapshot)});
    }
  }
  return {checkpoints,snapshot};
}
