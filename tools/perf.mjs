// node tools/perf.mjs : cost of one rule step (ms) with crowds, without drawing. Compare runs on the same machine only.
import * as D from '../game/data.js';
import {Game,buildLayout,fresh} from '../tests/harness.mjs';
import {profile} from './balance.mjs';
export function measure(champ,crowd,seconds=10){
  D.use(champ);const G=new Game(null,null,profile(champ,0,8,7),{seed:3,worldFactory:buildLayout});G.enter('endless');G.wave=null;G.god=true;
  for(const id of ['nova','storm'])G.p.cd[id]=0;
  for(let i=0;i<crowd;i++){const a=i*2.4,r=4+i%14,[x,z]=G.g.near(G.p.x+Math.sin(a)*r,G.p.z+Math.cos(a)*r),m=G.spawn(['warrior','ghoul','archer','wraith'][i%4],x,z);m.awake=true;m.hp=m.max=1e12;}
  const T=[];for(let i=0;i<seconds*60;i++){G.p.mana=G.s.maxMana;if(i%90===0)G.cast('storm',G.mobs[0]);if(i%50===25)G.cast('nova',G.mobs[0]);const t=performance.now();G.tick(1/60);T.push(performance.now()-t);}
  T.sort((a,b)=>a-b);const at=q=>+T[Math.floor(T.length*q)].toFixed(3);return {champ,crowd,p50:at(.5),p95:at(.95),p99:at(.99),max:at(.9999),later:G.later.length,shots:G.shots.length};
}
measure('ice',50,2);const rows=[];for(const c of ['ice','fire','archer','warrior'])for(const n of [30,110,220])rows.push(measure(c,n));console.table(rows);
