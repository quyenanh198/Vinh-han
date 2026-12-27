// node tools/balance.mjs [seeds] : five classes, both masteries, three budgets, three fights, real rules.
import {pathToFileURL} from 'node:url';
import * as D from '../game/data.js';
import {Game,fresh} from '../tests/harness.mjs';
import {progress} from './progress.mjs';
import {pilot} from './pilot.mjs';
const HZ=60,LIMIT=150;
export const BUDGETS=[1,3,8];
export function profile(champ,way,tier,seed){
  const P={...fresh(champ),...progress(champ,tier,{seed,way})};
  for(const id of ['nova','spikes','storm','shield','blink'])P.rank[id]||=1;
  P.gems=Object.fromEntries(Object.keys(P.rank).filter(id=>D.TREE[id].sk).map(id=>[id,{sup:[]}]));P.bag=[];
  for(const it of Object.values(P.eq))if(it)it.id||=D.newId();
  return P;
}
export function fight(P,kind,seed,tier){
  D.use(P.champ);
  const G=new Game(null,null,structuredClone(P),{seed,cosmeticSeed:1});
  const zone=D.ZONES.find(z=>z.id==='frost');G.enter('endless');G.z=zone;G.wave=null;G.zoneTier=tier-1;G.lv=D.zoneLv(zone,tier-1);
  G.recalc(true);G.mobs=[];const at=(a,r)=>G.g.near(24+Math.sin(a)*r,24+Math.cos(a)*r);G.p.x=G.p.z=24;
  if(kind==='boss'){const b=zone.boss;G.spawn(b.k,...at(0,7),{rar:3,boss:1,hp:b.hp,dmg:b.dmg,s:b.s,name:b.n});}
  if(kind==='pack')for(let i=0;i<14;i++)G.spawn(['warrior','ghoul','archer','warrior'][i%4],...at(i/14*6.28,6),{rar:i?0:2});
  if(kind==='hold')for(let i=0;i<8;i++)G.spawn(i%4?'warrior':'brute',...at(i,5),{rar:i%4?1:0});
  for(const m of G.mobs)m.awake=true;
  G.P.lv=P.lv;G.xp=()=>{};let t=0,deaths=0;
  for(;t<LIMIT*HZ;t++){
    if(!G.mobs.some(m=>!m.dead))break;
    pilot(G);G.tick(1/HZ);
    if(G.p.dead){deaths++;if(kind!=='boss'||deaths>8)break;G.p.dead=0;G.recalc(true);G.p.inv=2;}
  }
  return {won:!G.mobs.some(m=>!m.dead),seconds:t/HZ,deaths};
}
const mid=a=>{const s=[...a].sort((x,y)=>x-y);return s.length?s[s.length>>1]:null;};
export function table(seeds=4,champs=Object.keys(D.CHAMPS)){
  const rows=[],was=D.champ;
  try{for(const champ of champs)for(const way of [0,1])for(const tier of BUDGETS){
    const row={champ,way,tier};
    for(const kind of ['boss','pack','hold']){
      const r=Array.from({length:seeds},(_,i)=>fight(profile(champ,way,tier,7+i),kind,100+i,tier));
      row[kind]=+(mid(r.filter(q=>q.won).map(q=>q.seconds))??NaN).toFixed(1);row[kind+'Won']=r.filter(q=>q.won).length+'/'+seeds;row[kind+'Deaths']=+(r.reduce((n,q)=>n+q.deaths,0)/seeds).toFixed(1);
    }
    rows.push(row);
  }}finally{D.use(was);}
  return rows;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const rows=table(+process.argv[2]||4,process.argv[3]?.split(','));
  if(process.argv[4]==='json')console.log(JSON.stringify(rows));else console.table(rows);
}
