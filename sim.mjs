// node sim.mjs [tiers] [champion] : plays the numbers only, zone after zone, to see whether the endless curve stays level.
import * as D from './game/data.js';
const T=+process.argv[2]||60,R=D.rng(7),who=process.argv[3]||'ice',P={champ:who,lv:1,xp:0,pts:2,ess:0,st:{},rank:{basic:1},soul:{str:0,vit:0,dex:0,int:0,end:0},gems:{basic:{sup:[]}},eq:{},bag:[],up:{},done:{},best:0,kills:0};
D.use(who);const base=[['grave',1,105,['warrior','warrior','ghoul','archer']],['crypt',5,75,['warrior','archer','wraith','warrior','brute']],['frost',10,85,['ghoul','wraith','brute','archer','ghoul']]];
const score=()=>{const s=D.stats(P);return Math.log(D.attack(P,s))+Math.log(s.maxLife+s.maxEs+s.arm*.3)+s.res*.006};
const show=(l,z,k)=>{const s=D.stats(P),d=D.dps(P,s,'basic')*.6,hp=D.MOBS.warrior.hp*D.mobHp(l),raw=8*D.mobDmg(l),h=raw*(1-D.armCut(s.arm,raw))*(1-s.dr/100);console.log(`${z} t${k} mob${l}`.padEnd(18),`lv${P.lv}`.padEnd(7),`kills ${P.kills}`.padEnd(14),`kill ${(hp/d).toFixed(2)}s boss ${(D.MOBS.wraith.hp*26*D.mobHp(l)/d).toFixed(0)}s`.padEnd(28),`dies in ${((s.maxLife+s.maxEs)/h).toFixed(1)} hits`.padEnd(20),`dmg+${s.dmg.toFixed(0)}% cs${s.cs.toFixed(0)} cr${s.crit.toFixed(0)} cm${s.cm.toFixed(0)} res${s.res.toFixed(0)} life${s.maxLife.toFixed(0)} basic${P.rank.basic} st${P.st.pow} soul${P.soul.str.toFixed(0)} up${Math.max(0,...Object.values(P.up))}`)};
for(let t=0;t<T;t++)for(const[z,l0,n,ms]of base){const l=D.zoneLv({id:z,lv:l0},t);if(t<3||t%10===9&&z==='frost'||t===T-1)show(l,z,t+1);
 for(let i=0;i<=n;i++){const q=R(),rar=i===n?3:q<.035?2:q<.29?1:0,k=R.pick(ms),s0=P._s||={soul:0,mf:0};P.kills++;const a=D.attrOf(k);P.soul[a]+=D.SOUL[rar]*D.soulPow(l)*(1+s0.soul/100);P.ess+=D.essence(rar,l)*(1+s0.soul/200);
  P.xp+=D.MOBS[k].xp*D.RANK.xp[rar]*D.mobXp(l)*(1-Math.min(.9,Math.max(0,(P.lv-l-3)*.12)));while(P.xp>=D.need(P.lv)){P.xp-=D.need(P.lv);P.lv++;P.pts+=2}
  const mf=s0.mf+[0,40,160,350][rar]+Math.min(400,t*20);for(let c=[.11,.28,1.9,4][rar];c>0;c--)if(R()<c)D.put(P,D.rollItem(R,l,mf,-1,who));}
 D.initTierPoints(P);D.recordTierClear(P,z,t+1);if(D.earned(P)!==P.pts+D.paid(P))throw new Error("Point ledger mismatch");
 for(;;){const id=Object.keys(D.BOARD).sort((a,b)=>D.price(a,P.st[a]||0)-D.price(b,P.st[b]||0))[0];if(!D.buy(P,id))break}
 for(;;){const o=Object.keys(D.TREE).filter(k=>k!=='k_calm'&&!D.block(P,k));if(!o.length)break;const id=!D.block(P,'basic')&&R()<.5?'basic':R.pick(o);P.pts-=D.costOf(id,P.rank[id]||0);P.rank[id]=(P.rank[id]||0)+1}
 for(const it of [...P.bag])if(it.t==='gear'){const sl=it.slot,old=P.eq[sl],a=score();P.eq[sl]=it;if(score()>a){P.bag=P.bag.filter(q=>q!==it);if(old)P.bag.push(old)}else P.eq[sl]=old}
 for(const it of D.owned(P))while(D.ready(P,it)){it.c-=D.cost(P,it);P.up[D.key(it)]=D.upOf(P,it)+1}
 const s=D.stats(P);P._s={soul:s.soul,mf:s.mf};}
