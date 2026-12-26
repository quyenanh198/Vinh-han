import {Grid} from './layout.js';

function arena() {
  const grid=new Grid(32);
  for(let i=1;i<31;i++) grid.a.fill(0,i*32+1,i*32+31);
  return {N:32,grid,start:[14,14],packs:[]};
}

// The simulation has no UI, save callback, equipment references or RNG shared with the player.
export function practice(game,seconds,seed=42) {
  if(game.z?.kind!=='camp' || ![15,30,60].includes(seconds)) throw new RangeError('Invalid practice session');
  const profile=structuredClone(game.P);
  profile.auto=true;
  const noop=()=>{};
  const G=new game.constructor(new Proxy({},{get:()=>noop}),null,profile,{seed,worldFactory:arena});
  G.enter('camp');
  G.lv=1;
  const m=G.spawn('warrior',G.p.x,G.p.z+1.6);
  m.awake=true;
  m.max=m.hp=10000;
  const r=m.practice={seconds,seed,direct:0,secondary:0,hits:0,crit:0};
  for(let i=0;i<seconds*60;i++) {
    G.tick(1/60);
    if(i===179) r.opening=r.direct+r.secondary;
  }
  return {...r,dps:(r.direct+r.secondary)/seconds,casts:G.shoots||0};
}
