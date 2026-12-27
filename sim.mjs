// node sim.mjs [tiers] [champion] : plays the numbers only, zone after zone, to see whether the endless curve stays level.
import * as D from './game/data.js';
import {progress} from './tools/progress.mjs';
const T=+process.argv[2]||60,who=process.argv[3]||'ice';D.use(who);
progress(who,T,{onZone(P,z,t,l){
  if(!(t<3||t%10===9&&z==='frost'||t===T-1))return;
  const s=D.stats(P),d=D.dps(P,s,'basic')*.6,hp=D.MOBS.warrior.hp*D.mobHp(l),raw=8*D.mobDmg(l),h=raw*(1-D.armCut(s.arm,raw))*(1-s.dr/100);
  console.log(`${z} t${t+1} mob${l}`.padEnd(18),`lv${P.lv}`.padEnd(7),`kills ${P.kills}`.padEnd(14),`kill ${(hp/d).toFixed(2)}s boss ${(D.MOBS.wraith.hp*26*D.mobHp(l)/d).toFixed(0)}s`.padEnd(28),`dies in ${((s.maxLife+s.maxEs)/h).toFixed(1)} hits`.padEnd(20),`dmg+${s.dmg.toFixed(0)}% cs${s.cs.toFixed(0)} cr${s.crit.toFixed(0)} cm${s.cm.toFixed(0)} res${s.res.toFixed(0)} life${s.maxLife.toFixed(0)} basic${P.rank.basic} st${P.st.pow} soul${P.soul.str.toFixed(0)} up${Math.max(0,...Object.values(P.up))}`);
}});
