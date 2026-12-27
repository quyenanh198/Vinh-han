// node tools/siege-bot.mjs [seeds] [champion,...] [tiers] : whole sieges with a simple buyer, on the real map and rules.
import {pathToFileURL} from 'node:url';
import * as D from '../game/data.js';
import {Game,buildLayout} from '../tests/harness.mjs';
import {profile} from './balance.mjs';
import {pilot} from './pilot.mjs';
export function siege(champ,tier,seed,{waves=20,buy=true,own=0,way=0}={}){
  D.use(champ);const P=profile(champ,way,tier,seed),G=new Game(null,null,P,{seed,worldFactory:buildLayout});
  if(own)G.levels=()=>Object.fromEntries(Object.keys(D.CHAMPS).map(k=>[k,own]));
  G.xp=()=>{};G.enter('defend');const w=G.wave;let ticks=0;
  for(;ticks<60*60*40&&!w.over&&!(w.goal&&waves<=20);ticks++){
    if(G.draft)G.pickBoon(G.draft.ids[0]);if(w.goal)G.pushOn();if(w.n>=waves&&!w.on)break;
    if(buy&&!w.on&&ticks%30===0){
      const C=G.core;if(C.life<C.max*.5&&w.gold>=G.price(C))G.train(C);
      else{const a=[...G.team].sort((x,y)=>x.lv-y.lv)[0];if(a.lv<8&&w.gold>=G.price(a))G.train(a);else if(w.n>8&&C.fort<5&&w.gold>=G.fortPrice()&&a.lv>=5)G.fortify();}
    }
    const near=G.mobs.some(m=>!m.dead&&Math.hypot(m.x-G.p.x,m.z-G.p.z)<14);if(near)pilot(G);else{const c=G.core,d=Math.hypot(c.x-G.p.x,c.z-G.p.z);G.input.dx=d>5?(c.x-G.p.x)/d:0;G.input.dz=d>5?(c.z-G.p.z)/d:0;}
    G.tick(1/60);
  }
  const s=G.summary();return {champ,tier,seed,won:w.n>=waves&&!w.over,wave:w.n,minutes:+(ticks/3600).toFixed(1),core:+s.core.toFixed(2),falls:s.log.falls,spent:s.spent,gold:s.gold,ranks:Object.values(s.ranks).join(''),leak:s.log.gates.map(g=>Math.round(g.leak/G.core.max*100)).join('/')};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const seeds=+process.argv[2]||2,champs=process.argv[3]?.split(',')||Object.keys(D.CHAMPS),tiers=(process.argv[4]||'1,4').split(',').map(Number),rows=[];
  for(const c of champs)for(const t of tiers)for(let s=0;s<seeds;s++)rows.push(siege(c,t,11+s,{buy:process.argv[5]!=='nobuy'}));
  for(const r of rows)console.log(JSON.stringify(r));
}
