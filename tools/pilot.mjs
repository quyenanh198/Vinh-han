// A simple player for headless fights: keeps its range, steps out of warnings, uses the class resource on purpose.
import {resourceView} from '../game/resource.js';
export function pilot(G,{move=true}={}){
  const p=G.p;if(p.dead)return;
  const live=G.mobs.filter(m=>!m.dead&&m.awake),d=m=>Math.hypot(m.x-p.x,m.z-p.z),t=live.sort((a,b)=>d(a)-d(b))[0];
  G.input.dx=G.input.dz=0;
  if(move){
    const danger=G.areas.find(a=>a.k==='tele'&&a.dmg>0&&!a.cancelled&&Math.hypot(a.x-p.x,a.z-p.z)<a.r+.5);
    if(danger&&G.P.champ!=='warrior'||danger&&p.guardMeter<25){let x=p.x-danger.x,z=p.z-danger.z,l=Math.hypot(x,z);if(l<.05){x=1;z=.3;l=1;}G.input.dx=x/l;G.input.dz=z/l;}
    else if(t&&!G.hero.melee&&d(t)<3.2&&!(G.P.champ==='archer'&&resourceView(G).v>60)){G.input.dx=(p.x-t.x)/d(t);G.input.dz=(p.z-t.z)/d(t);}
    else if(t&&G.hero.melee&&d(t)>G.sk.basic.r){G.input.dx=(t.x-p.x)/d(t);G.input.dz=(t.z-p.z)/d(t);}
  }
  if(p.life<G.s.maxLife*.4)G.flask(0);if(p.mana<G.s.maxMana*.2)G.flask(1);
  if(!t||p.cast)return;
  const r=resourceView(G),close=live.filter(m=>d(m)<(G.sk.nova?.r||0)+m.r).length,ok=id=>G.sk[id]&&!(p.cd[id]>0),go=id=>ok(id)&&G.cast(id,{x:t.x,z:t.z});
  const need={ice:r.v>=5||close>=4,fire:close>=1&&(t.ign||0)>=4||close>=4,archer:close>=3,warrior:close>=2,brawler:r.v>=5||close>=5}[G.P.champ];
  const threat=G.areas.some(a=>a.k==='tele'&&a.dmg>0&&a.l<.3&&Math.hypot(a.x-p.x,a.z-p.z)<a.r+1)||live.some(m=>m.st==='atk'&&!m.hitd&&d(m)<3.5);
  if(threat&&p.life<G.s.maxLife*.75&&go('shield'))return;
  if(need&&close&&go('nova'))return;
  if(d(t)<9&&go('storm'))return;
  if(d(t)<7&&(G.P.champ!=='archer'||r.v>=90)&&go('spikes'))return;
}
