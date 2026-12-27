import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../game/data.js';
import * as S from '../game/save.js';
import * as M from '../game/mastery.js';
import {RESOURCE,resourceView} from '../game/resource.js';
import {capture,apply,validLoads} from '../game/loadout.js';
import {Game,fresh,migrate,run} from './harness.mjs';

const heroes=Object.keys(D.CHAMPS);
function arena(champ,skills=Object.keys(D.SKILLS),lv=1){
  D.use(champ);
  const P=fresh(champ);P.lv=lv;P.auto=false;
  const G=new Game(null,null,P,{seed:5});G.enter('camp');
  for(const id of skills)G.learn(id);
  G.recalc(true);return G;
}
function dummy(G,dx=0,dz=1.6){
  const m=G.spawn('warrior',G.p.x+dx,G.p.z+dz);
  m.awake=true;m.hp=m.max=1e9;m.practice={direct:0,hits:0,crit:0,secondary:0};return m;
}
const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`);
const cast=(G,id,m)=>{G.p.mana=G.s.maxMana;G.p.cd[id]=0;assert.ok(G.cast(id,{x:m.x,z:m.z}),id);run(G,1.2);};

test('every class has one resource and starts, travels, dies and respecs with a clean one',()=>{
  for(const id of heroes){
    const G=arena(id),v=resourceView(G);
    assert.equal(v.id,RESOURCE[id].id);
    const start=structuredClone(G.p.res);
    for(const reset of [()=>G.enter('camp'),()=>{G.enter('grave');G.mobs=[];G.p.life=1;G.hurt(1e9,1);G.revive();},()=>G.resetTree()]){
      G.p.res.v=4;G.p.res.lock=true;G.p.boosts={nova:3};reset();
      assert.deepEqual(G.p.res,start,id);assert.deepEqual(G.p.boosts,{});
    }
  }
});
test('no class is locked out of a skill by an empty resource',()=>{
  for(const id of heroes){const G=arena(id),m=dummy(G);for(const k of ['nova','spikes','storm','shield'])cast(G,k,m);}
});
test('fire overheats at 100, basic and dash stay usable, the lock ends at 40',()=>{
  const G=arena('fire'),m=dummy(G);
  G.p.res.v=90;cast(G,'nova',m);
  assert.ok(G.p.res.lock);
  assert.equal(G.cast('spikes',m),false);
  const mana=G.p.mana;G.cast('nova',m);assert.equal(G.p.mana,mana,'refused cast is free');
  G.P.auto=true;const n=G.shoots||0;run(G,1);assert.ok(G.shoots>n);G.P.auto=false;
  G.p.res.v=90;G.p.res.lock=true;cast(G,'blink',m);assert.ok(G.p.res.v<65);
  run(G,3);assert.equal(G.p.res.lock,false);assert.ok(G.cast('spikes',m));
  const H=arena('fire');H.p.res.v=99;for(let i=0;i<5;i++){H.p.at=0;H.P.auto=true;dummy(H);H.auto(1/60);}assert.equal(H.p.res.lock,false);
});
test('ignite stacks reach five, expire, and combust once',()=>{
  const G=arena('fire'),m=dummy(G);
  for(let i=0;i<9;i++)G.hit(m,'basic');
  assert.equal(m.ign,5);
  G.random.combat=Object.assign(()=>.99,{r:()=>1});
  const hit=()=>{const a=m.practice.direct;G.hit(m,'nova');return m.practice.direct-a;};
  const big=hit(),plain=hit();near(big/plain,1.6);
  G.hit(m,'basic');G.time+=5;near(hit()/plain,1);
});
test('archer focus grows standing, falls running, and pays out in one shot',()=>{
  const G=arena('archer'),m=dummy(G,0,3);
  run(G,5);assert.equal(G.p.res.v,100);
  G.input.dx=1;run(G,1);assert.ok(G.p.res.v<95&&G.p.res.v>70);G.input.dx=0;
  run(G,3);cast(G,'spikes',m);near(G.p.boosts.spikes,1.8);assert.ok(G.p.res.v<30);
});
test('brawler combo counts swings, not targets, drops after four seconds and is spent by the finisher',()=>{
  const G=arena('brawler'),m=dummy(G);dummy(G,.3);dummy(G,-.3);
  G.jab(m,G.sk.basic,0);assert.equal(G.p.res.v,1);
  run(G,3.9);assert.equal(G.p.res.v,1);run(G,.3);assert.equal(G.p.res.v,0);
  for(let i=0;i<7;i++)G.jab(m,G.sk.basic,0);assert.equal(G.p.res.v,5);
  G.p.life=1;G.s.lifeR=0;cast(G,'nova',m);near(G.p.boosts.nova,1.7);assert.equal(G.p.res.v,0);assert.ok(G.p.life>G.s.maxLife*.05);
});
test('recovery from hits is limited per second for any crowd size',()=>{
  const G=arena('brawler');G.s.lifeR=0;const ms=Array.from({length:40},()=>dummy(G));
  G.p.life=1;for(let k=0;k<10;k++)for(const m of ms)G.hit(m,'basic');
  assert.ok(G.p.life<=1+G.s.maxLife*.08+1e-6);
  const H=arena('ice'),gem={id:9,t:'gem',k:'siphon',n:'Ngọc',rar:0,c:1};H.P.bag.push(gem);H.socket('nova',0,gem);
  const q=dummy(H);H.p.mana=0;for(let i=0;i<500;i++)H.hit(q,'nova');assert.ok(H.p.mana<=12.001);
});

test('gems fit exactly the skills their tag allows, for every class',()=>{
  for(const hero of heroes)for(const sk of Object.keys(D.SKILLS))for(const [k,g] of Object.entries(D.SUP)){
    const q=D.skillsOf(hero)[sk];
    assert.equal(D.fits(k,sk,hero),q.dmg>0&&(!g.tag||q.tags.includes(g.tag)),`${hero} ${sk} ${k}`);
  }
});
test('every gem pair on every skill gives finite numbers and at most four repeats',()=>{
  const kinds=Object.keys(D.SUP);
  for(const hero of heroes)for(const sk of Object.keys(D.SKILLS))for(const a of kinds)for(const b of kinds){
    if(a===b||!D.fits(a,sk,hero)||!D.fits(b,sk,hero))continue;
    const P=fresh(hero);P.lv=80;P.rank[sk]=25;P.gems[sk]={sup:[{t:'gem',k:a},{t:'gem',k:b}]};
    const s=D.stats(P);s.u_echo=1;const o=D.skillStats(P,s,sk);
    for(const v of Object.values(o))if(typeof v==='number')assert.ok(Number.isFinite(v)&&v>=0);
    assert.ok(1+o.echo+1<=4);assert.ok(D.dps(P,s,sk)>0);
  }
});

test('ten masteries: points, order, capstone, and never two at once',()=>{
  assert.equal(M.mastPoints(9),0);assert.equal(M.mastPoints(10),1);assert.equal(M.mastPoints(500),M.MAST_MAX);
  let caps=new Set();
  for(const hero of heroes){
    assert.equal(M.waysOf(hero).length,2);
    for(const w of M.waysOf(hero)){
      caps.add(w.cap.id);
      for(const n of w.nodes)for(const k in n.m)assert.ok(k in D.STAT,k);
      const G=arena(hero,[],80);
      assert.equal(G.raiseMastery('cap'),false);
      assert.ok(G.pickMastery(w.id));
      assert.equal(G.raiseMastery('cap'),false);
      for(const n of w.nodes)while(M.mastSpent(G.P)<M.CAP_NEEDS&&G.raiseMastery(n.id));
      assert.ok(G.raiseMastery('cap'));assert.equal(G.cap,w.cap.id);
      assert.equal(G.raiseMastery('cap'),false);
      S.validatePayload(structuredClone(G.P),hero);
      const other=M.waysOf(hero).find(q=>q!==w);
      assert.equal(G.raiseMastery(other.nodes.find(n=>!w.nodes.some(q=>q.id===n.id)).id),false);
      assert.ok(G.pickMastery(other.id));assert.equal(M.mastSpent(G.P),0);assert.equal(G.cap,'');
      G.enter('grave');assert.equal(G.pickMastery(w.id),false);
    }
  }
  assert.equal(caps.size,10);
});
test('each capstone changes an outcome',()=>{
  const seen={};
  const out=(hero,pick,cap,f)=>{
    const G=arena(hero,undefined,80);G.P.mast={pick,rank:{}};G.recalc(true);G.cap=cap;
    G.random.combat=Object.assign(()=>.99,{r:()=>1});return f(G);
  };
  const both=(hero,pick,f)=>{const cap=M.waysOf(hero).find(w=>w.id===pick).cap.id;const a=out(hero,pick,'',f),b=out(hero,pick,cap,f);seen[cap]=[a,b];assert.notEqual(a,b,cap);return [a,b];};
  const shatter=G=>{const m=dummy(G),q=dummy(G,1.5);m.frost=5;m.frostUntil=9;G.hit(m,'nova');return [Math.round(m.practice.direct),Math.round(q.practice.secondary),q.frost||0].join();};
  both('ice','i_lance',shatter);both('ice','i_age',shatter);
  both('fire','f_hill',G=>{const m=dummy(G),q=dummy(G,1);m.ign=5;m.ignUntil=9;G.hit(m,'nova');return q.ign||0;});
  both('fire','f_star',G=>{const m=dummy(G);m.ign=5;m.ignUntil=9;G.hit(m,'nova');return Math.round(m.practice.direct);});
  both('archer','a_sharp',G=>{const m=dummy(G);G.p.res.v=100;cast(G,'spikes',m);return m.practice.crit;});
  both('archer','a_rain',G=>{const m=dummy(G);G.p.res.v=0;G.hit(m,'storm');return G.p.res.v;});
  both('warrior','k_wall',G=>{const m=dummy(G);G.p.ang=0;G.p.shield=1;G.p.parryUntil=9;G.p.life=10;G.hurt(5,0,m);return G.p.guardMeter+':'+(G.p.life>10);});
  both('warrior','k_blade',G=>{const m=dummy(G),q=dummy(G,1);G.p.riposteUntil=9;G.hit(m,'basic');return q.practice.secondary>0;});
  both('brawler','b_fist',G=>{const m=dummy(G);G.p.res.v=5;G.p.res.until=99;cast(G,'nova',m);return G.p.boosts.nova;});
  both('brawler','b_blood',G=>{const m=dummy(G);G.s.lifeR=0;G.p.life=1;G.p.res.v=5;G.p.res.until=99;cast(G,'nova',m);return G.p.life;});
  assert.equal(Object.keys(seen).length,10);
});

test('saved builds restore choices, keep every copy, and refuse what the profile cannot pay',()=>{
  const G=arena('ice',[],30),P=G.P;P.auto=true;P.pts=D.legacyEarned(P)-D.paid(P);P.tierPoints=undefined;D.initTierPoints(P);
  const R=D.rng(3);for(let i=0;i<40;i++)D.put(P,D.rollItem(R,20,300,-1,'ice'));for(let i=0;i<12;i++)D.put(P,D.rollGem(R));
  const total=()=>[...D.owned(P),...Object.values(P.gems).flatMap(g=>g.sup.filter(Boolean))].reduce((n,it)=>n+(it.c||1),0),n0=total();
  for(const it of [...P.bag])if(it.t==='gear'&&!P.eq[it.slot])G.equip(it);
  for(const id of ['nova','basic','basic','a_touch','spikes'])assert.ok(G.upgrade(id),id);
  const gem=P.bag.find(q=>q.t==='gem'&&D.fits(q.k,'nova','ice'));G.socket('nova',0,gem);const kind=P.gems.nova.sup[0].k;
  G.pickMastery('i_age');G.raiseMastery('sig');
  assert.ok(G.saveLoad(0,'Bão'));const eq=capture(P,'x').eq,budget=D.earned(P);
  G.resetTree();for(const s of D.EQ)G.unequip(s);G.pickMastery('i_lance');
  assert.ok(G.useLoad(0));
  assert.equal(P.rank.basic,3);assert.equal(P.gems.nova.sup[0].k,kind);assert.equal(P.mast.pick,'i_age');
  assert.deepEqual(capture(P,'x').eq,eq);assert.equal(total(),n0);assert.equal(P.pts+D.paid(P),budget);
  for(let i=0;i<6;i++){G.useLoad(0);assert.equal(total(),n0);}
  S.validatePayload(structuredClone(P),'ice');
  const before=JSON.stringify(P),big=structuredClone(P.loads[0]);big.rank.basic=40;
  assert.ok(apply(P,big).why);assert.equal(JSON.stringify(P),before);
  assert.equal(validLoads([{...big,rank:{nope:1,basic:1}}],'ice',30),false);
  G.enter('grave');assert.equal(G.useLoad(0),false);
});
test('a forged mastery or build is refused by the save check',()=>{
  const P=migrate({...fresh('ice'),lv:12});
  P.mast={pick:'i_age',rank:{sig:3}};assert.throws(()=>S.validatePayload(P,'ice'),/mastery/);
  P.mast={pick:'k_wall',rank:{}};assert.throws(()=>S.validatePayload(P,'ice'),/mastery/);
  P.mast=undefined;P.loads=[{n:'<b>'}];assert.throws(()=>S.validatePayload(P,'ice'),/loadouts/);
});
