// A profile that has played through the zones by the numbers alone. Shared by sim.mjs and tools/balance.mjs.
import * as D from '../game/data.js';
import {waysOf,mastBlock} from '../game/mastery.js';
export const ROUTE=[['grave',1,105,['warrior','warrior','ghoul','archer']],['crypt',5,75,['warrior','archer','wraith','warrior','brute']],['frost',10,85,['ghoul','wraith','brute','archer','ghoul']]];
export function startProfile(champ){
  return {champ,lv:1,xp:0,pts:2,ess:0,st:{},rank:{basic:1},soul:{str:0,vit:0,dex:0,int:0,end:0},gems:{basic:{sup:[]}},eq:{},bag:[],up:{},done:{},best:0,kills:0};
}
export function progress(champ,tiers,{seed=7,way=null,gear=true,onZone}={}){
  const R=D.rng(seed),P=startProfile(champ);if(way!==null)P.mast={pick:waysOf(champ)[way].id,rank:{}};
  const score=()=>{const s=D.stats(P);return Math.log(D.attack(P,s))+Math.log(s.maxLife+s.maxEs+s.arm*.3)+s.res*.006;};
  let s={soul:0,mf:0};
  for(let t=0;t<tiers;t++)for(const [z,l0,n,ms] of ROUTE){
    const l=D.zoneLv({id:z,lv:l0},t);onZone?.(P,z,t,l);
    for(let i=0;i<=n;i++){
      const q=R(),rar=i===n?3:q<.035?2:q<.29?1:0,k=R.pick(ms);
      P.kills++;const a=D.attrOf(k);P.soul[a]+=D.SOUL[rar]*D.soulPow(l)*(1+s.soul/100);P.ess+=D.essence(rar,l)*(1+s.soul/200);
      P.xp+=D.MOBS[k].xp*D.RANK.xp[rar]*D.mobXp(l)*(1-Math.min(.9,Math.max(0,(P.lv-l-3)*.12)));
      while(P.xp>=D.need(P.lv)){P.xp-=D.need(P.lv);P.lv++;P.pts+=2;}
      const mf=s.mf+[0,40,160,350][rar]+Math.min(400,t*20);
      for(let c=[.11,.28,1.9,4][rar];c>0;c--)if(R()<c&&gear)D.put(P,D.rollItem(R,l,mf,-1,champ));
    }
    D.initTierPoints(P);D.recordTierClear(P,z,t+1);if(D.earned(P)!==P.pts+D.paid(P))throw new Error('Point ledger mismatch');
    for(;;){const id=Object.keys(D.BOARD).sort((a,b)=>D.price(a,P.st[a]||0)-D.price(b,P.st[b]||0))[0];if(!D.buy(P,id))break;}
    for(;;){const o=Object.keys(D.TREE).filter(k=>k!=='k_calm'&&!D.block(P,k));if(!o.length)break;const id=!D.block(P,'basic')&&R()<.5?'basic':R.pick(o);P.pts-=D.costOf(id,P.rank[id]||0);P.rank[id]=(P.rank[id]||0)+1;}
    if(way!==null){const w=waysOf(champ)[way];for(;;){const id=['cap',...w.nodes.map(q=>q.id)].find(q=>!mastBlock(P,q));if(!id)break;P.mast.rank[id]=(P.mast.rank[id]||0)+1;}}
    for(const it of [...P.bag])if(it.t==='gear'){const sl=it.slot,old=P.eq[sl],a=score();P.eq[sl]=it;if(score()>a){P.bag=P.bag.filter(q=>q!==it);if(old)P.bag.push(old);}else P.eq[sl]=old;}
    for(const it of D.owned(P))while(D.ready(P,it)){it.c-=D.cost(P,it);P.up[D.key(it)]=D.upOf(P,it)+1;}
    s=D.stats(P);
  }
  return P;
}
