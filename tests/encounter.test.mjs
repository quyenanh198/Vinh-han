import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../game/data.js';
import * as S from '../game/save.js';
import * as En from '../game/encounter.js';
import {TEAM,RANK_MAX,FORT_MAX} from '../game/siege.js';
import {Game,fresh,migrate,run,buildLayout} from './harness.mjs';
const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`);
function start(zone,champ='ice',o={}){
  D.use(champ);const G=new Game(null,null,Object.assign(fresh(champ),{auto:false},o.P),{seed:o.seed??5});
  if(o.mods)G.P.mods=o.mods;G.enter(zone);return G;
}
const wipe=G=>{for(const m of [...G.mobs])if(!m.dead)G.kill(m);};
// Clears the current wave at once: everything spawns, everything dies.
function clear(G){
  const w=G.wave;let guard=0;G.god=true;
  while(!w.on&&guard++<4000){if(G.draft)G.pickBoon(G.draft.ids[0]);if(w.goal)G.pushOn();G.tick(1/60);}
  const n=w.n;while(w.on&&w.n===n&&guard++<9000){wipe(G);G.tick(1/60);}
  return n;
}

test('maps: start, boss, exit, packs, chests and gates connect for many seeds',()=>{
  for(const z of D.ZONES)for(let seed=1;seed<=(z.kind==='camp'?1:12);seed++){
    const W=buildLayout(z,seed*7919),g=W.grid,F=g.field(...W.start,1500),ok=(p,what)=>{const [x,y]=g.near(...p);assert.ok(F[g.i(x,y)]<1e8,`${z.id} ${seed} ${what}`);};
    assert.ok(g.near(...W.start));
    if(W.end)ok(W.end,'boss');if(W.exit)ok([W.exit[0],W.exit[1]],'exit');
    W.packs.forEach(p=>{ok(p,'pack');assert.ok(F[g.i(...p)]>10,'safe start');});W.chests.forEach(c=>ok([c.x,c.z],'chest'));
    if(W.core){W.gates.forEach(p=>{const q=g.near(...p);assert.ok(W.cf[g.i(...q)]<1e8,'road');});W.pads.forEach(p=>ok(p,'pad'));}
  }
});
test('every road leads a walking monster to the fire',()=>{
  const G=new Game(null,null,fresh('ice'),{seed:3,worldFactory:buildLayout});D.use('ice');G.enter('defend');G.team=[];G.p.dead=1;
  G.W.gates.forEach((q,i)=>{const [x,z]=G.g.near(...q),m=G.spawn('warrior',x,z,{wave:1});m.gate=i;m.hp=m.max=1e9;});
  const life=G.core.life;G.wave.t=1e9;run(G,60);
  assert.ok(G.core.life<life);for(const q of G.wave.log.gates)assert.ok(q.leak>0);
});

test('affixes never combine into an unfair pair and rare monsters stay below half',()=>{
  const names=D.PRE.map(p=>p.n);
  for(const a of D.PRE)for(const b of D.PRE){const L=En.fairAffixes([a,b],2);assert.ok(L.length>=1&&L.length<=2);}
  assert.equal(En.fairAffixes([D.PRE[names.indexOf('Nhanh Nhẹn')],D.PRE[names.indexOf('Hung Bạo')]],2).length,1);
  const share=n=>Array.from({length:1000},(_,i)=>En.rarityOf(i/1000,n)).filter(Boolean).length;
  for(const n of [1,20,100,5000])assert.ok(share(n)<=480);
});
test('at most six common melee and four ranged monsters attack at once',()=>{
  const G=start('endless');G.wave=null;G.god=true;
  for(let i=0;i<30;i++){const m=G.spawn(i%2?'warrior':'archer',G.p.x+Math.sin(i)*1.3,G.p.z+Math.cos(i)*1.3);m.awake=true;m.hp=m.max=1e9;}
  let most={melee:0,ranged:0};
  run(G,20,()=>{const c={melee:0,ranged:0};for(const m of G.mobs)if(m.st==='atk')c[D.MOBS[m.k].shot?'ranged':'melee']++;most.melee=Math.max(most.melee,c.melee);most.ranged=Math.max(most.ranged,c.ranged);});
  assert.ok(most.melee>0&&most.melee<=6&&most.ranged>0&&most.ranged<=4,JSON.stringify(most));
});
test('shield guards its front only, mender heals a limited number of times, captain warns first',()=>{
  const G=start('endless');G.wave=null;G.god=true;
  const s=G.spawn('warrior',G.p.x,G.p.z+3,{role:'shield'});s.ang=Math.PI;
  assert.equal(G.weak(s,G.p.x,G.p.z),.5);s.ang=0;assert.equal(G.weak(s,G.p.x,G.p.z),1);G.mobs=[];
  const h=G.spawn('wraith',30,30,{role:'mender'}),q=G.spawn('warrior',31,30);q.hp=q.max*.1;h.awake=true;
  for(let i=0;i<20;i++){h.roleT=0;G.mend(h,.1);}near(q.hp/q.max,.1+.12*3,1e-6);
  G.mobs=[];const c=G.spawn('archer',G.p.x+6,G.p.z,{role:'captain'});G.aimed(c,G.p);
  const warn=G.areas.filter(a=>a.k==='tele');assert.ok(warn.length>=5&&warn.every(a=>a.l>=.9));
});

test('three bosses change phase once per threshold, open up, and add no loot',()=>{
  for(const [k,n] of [['brute',1],['king',2],['wraith',2]]){
    const G=start('endless','ice');G.wave=null;G.god=true;
    const b=G.spawn(k,G.p.x,G.p.z+4,{rar:3,boss:1,hp:20});b.awake=true;
    let opened=false,most=0,adds=0;const loot=G.loot.length;
    for(let i=0;i<60*60;i++){b.hp=Math.max(1,b.max*(1-i/(60*62)));G.tick(1/60);opened||=b.openUntil>G.time;most=Math.max(most,G.mobs.filter(m=>!m.dead&&m!==b).length);adds=Math.max(adds,G.mobs.filter(m=>m.rewardSource==='summon').length);if(i%600===599)for(const m of G.mobs)if(m!==b&&!m.dead){const n=G.loot.length;G.kill(m);assert.equal(G.loot.length,n,'an add dropped loot');}}
    assert.equal(b.phase,n,k);assert.ok(opened,k);assert.ok(most<=8,k+most);
    wipe(G);assert.ok(adds>0);assert.ok(G.loot.length>loot);
  }
});
test('bond halves damage until a guardian falls or time runs out',()=>{
  const G=start('endless');G.wave=null;const b=G.spawn('king',30,30,{rar:3,boss:1});b.awake=true;b.hp=b.max*.6;G.phases(b);
  assert.equal(b.bond.length,2);assert.equal(G.weak(b,0,0),.5);
  G.time+=13;assert.equal(G.weak(b,0,0),1);G.phases(b);assert.equal(b.bond,null);
});
test('after meeting a boss the hero returns near it, at a safe distance and never inside a wall',()=>{
  for(const zone of ['grave','crypt','frost'])for(const seed of [1,2,3]){
    D.use('ice');const G=new Game(null,null,fresh('ice'),{seed,worldFactory:buildLayout});G.enter(zone);G.mobs=[G.boss];
    const far=Math.hypot(G.p.x-G.boss.x,G.p.z-G.boss.z);G.p.dead=1;G.revive();
    near(Math.hypot(G.p.x-G.boss.x,G.p.z-G.boss.z),far,3);
    G.bossSeen=true;G.p.dead=1;G.revive();const d=Math.hypot(G.p.x-G.boss.x,G.p.z-G.boss.z);
    assert.ok(d>=13.9&&d<32,zone+d);assert.ok(G.g.free(G.p.x,G.p.z));assert.equal(G.boss.awake,false);
  }
});

test('map modifiers: exclusions, limits, reward and save check',()=>{
  assert.ok(En.validMods(['armour','lord']));
  for(const bad of [['armour','regen'],['swift','crowd'],['lord','lord'],['nope'],['armour','chill','dry','lord']])assert.equal(En.validMods(bad),false);
  for(const [id,m] of Object.entries(En.MODS))for(const q of m.not)assert.ok(En.MODS[q].not.includes(id));
  const P=migrate(fresh('ice'));P.mods=['swift','crowd'];assert.throws(()=>S.validatePayload(P,'ice'),/modifiers/);
  const G=start('grave','ice',{mods:['lord','chill','dry']}),H=start('grave','ice');
  near(G.boss.max/H.boss.max,1.5);assert.ok(G.s.speed<H.s.speed);assert.ok(G.s.manaR>0);assert.equal(G.s.mf,H.s.mf+100);
  G.enter('camp');assert.equal(G.s.mf,H.s.mf);
});
test('boons: three different eligible offers, limits hold, effects end with the run',()=>{
  const R=D.rng(4);
  for(let i=0;i<300;i++){const have={might:3,team:3,wall:3,tithe:2,mud:i%3},siege=!!(i%2),L=En.offers(R,have,siege);
    assert.equal(new Set(L).size,3);for(const id of L){assert.ok((have[id]||0)<En.BOONS[id].max);if(!siege)assert.ok(!En.BOONS[id].siege);}}
  const G=start('endless');const base=G.s.dmg;G.draft={n:5,t:9,ids:['might','eye','hide']};
  assert.equal(G.pickBoon('greed'),false);assert.ok(G.pickBoon('might'));assert.equal(G.pickBoon('might'),false);near(G.s.dmg,base+25,1.5);
  G.enter('camp');near(G.s.dmg,base);
});
test('twenty waves of both modes: three drafts, one goal, one reward, and going on',()=>{
  for(const zone of ['endless','defend']){
    const G=start(zone);let drafts=0,goals=0,taken=null;G.ui=new Proxy({draft:d=>d&&drafts++,goalWon:s=>{goals++;taken=s;}},{get:(o,k)=>o[k]||(()=>{})});
    for(let n=1;n<=20;n++)assert.equal(clear(G),n);
    assert.equal(drafts,3);assert.equal(goals,1);assert.ok(taken.won);assert.equal(G.P.runs[zone],1);assert.ok(G.wave.goal);
    const t=G.wave.t;run(G,3);assert.equal(G.wave.t,t,'waits for a choice');
    assert.ok(G.pushOn());assert.equal(clear(G),21);assert.equal(goals,1);assert.equal(G.P.runs[zone],1);
    const n=G.loot.length,have=D.owned(G.P).reduce((a,q)=>a+q.c,0);G.enter('camp');assert.ok(!n||D.owned(G.P).reduce((a,q)=>a+q.c,0)>have);
    assert.ok(!G.P.filt);S.validatePayload(structuredClone(G.P),'ice');
  }
});
test('siege purchases: never below zero, limits, refusal costs nothing',()=>{
  const G=start('defend'),w=G.wave,a=G.team[0];
  w.gold=44;assert.equal(G.train(a),false);assert.equal(w.gold,44);
  w.gold=1e6;let n=0;while(G.train(a))n++;assert.equal(a.lv,RANK_MAX);assert.equal(n,RANK_MAX-1);
  assert.equal(G.train(G.core),false,'full fire');const max=G.core.max;while(G.fortify());assert.equal(G.core.fort,FORT_MAX);near(G.core.max,max*1.15**FORT_MAX,1);
  G.core.life=1;const p1=G.price(G.core);assert.ok(G.train(G.core));assert.ok(G.price(G.core)>p1);assert.ok(w.gold>=0);assert.equal(w.gold+w.spent,1e6);
  assert.equal(G.train({champ:'x',lv:1}),false);w.over=true;assert.equal(G.fortify(),false);
});
test('ally strength depends on the siege, not on the gear of the hero; training adds at most 15%',()=>{
  const G=start('defend'),a=G.team[0],pow=a.pow;G.base*=50;G.s.maxLife*=50;G.rate(a);assert.equal(a.pow,pow);
  a.own=1e6;G.rate(a);near(a.pow/pow,1.15);
});
test('stances, orders and every role signature work and leave no stale target after travel',()=>{
  const G=start('defend');G.god=true;
  for(const a of G.team){assert.ok(TEAM[a.champ]);for(const s of ['elite','core','follow','hold']){a.stT=0;assert.ok(G.stance(a,s));assert.equal(G.stance(a,'hold'),false);}a.stT=0;a.lv=6;G.rate(a);}
  assert.ok(G.post(G.team[1],24,20));assert.equal(G.post({},1,1),false);
  for(let i=0;i<12;i++){const m=G.spawn('warrior',G.team[i%4].home[0]+1,G.team[i%4].home[1]+1,{wave:1,rar:i%3});m.hp=m.max=1e7;}
  G.wave.t=1e9;run(G,6);for(const k in G.wave.log.team)assert.ok(G.wave.log.team[k]>0,k);
  G.enter('camp');assert.equal(G.team.length,0);run(G,1);assert.equal(G.core,null);
});
test('forecast describes exactly the wave that comes',()=>{
  const G=start('defend');for(let n=1;n<=6;n++){const plan=G.wave.next,F=En.forecast(plan);assert.equal(F.reduce((a,f)=>a+f.total,0),plan.q.length);
    const q=[...plan.q];G.god=true;let i=0;while(!G.wave.on&&i++<5000){if(G.draft)G.pickBoon(G.draft.ids[0]);G.tick(1/60);}assert.equal(G.wave.n,n);assert.ok(G.wave.q.every(o=>q.includes(o)));clear(G);}
});
test('losing names the road that leaked and pays nothing',()=>{
  const G=start('defend');G.core.life=1;const m=G.spawn('warrior',0,0,{wave:1});m.gate=1;let text='';G.ui=new Proxy({dead:t=>text=t},{get:(o,k)=>o[k]||(()=>{})});
  G.harm(G.core,50,0,m);assert.match(text,/Đường tây bắc lọt nhiều nhất/);assert.ok(!G.P.runs);const n=G.loot.length;run(G,5);assert.equal(G.loot.length,n);
});
test('a ranged straggler beyond every leash still walks to the fire and the wave ends',()=>{
  D.use('ice');const G=new Game(null,null,fresh('ice'),{seed:11,worldFactory:buildLayout});G.enter('defend');G.god=true;G.P.auto=false;
  const w=G.wave;w.on=true;w.n=1;w.q=[];const a=G.team.find(q=>q.champ==='warrior'),[x,z]=G.g.near(a.home[0],a.home[1]-9),m=G.spawn('archer',x,z,{wave:1,pre:[D.PRE.at(-1)],rar:1});m.gate=2;
m.hp=m.max=1e9;
  run(G,25);assert.notEqual(m.tg,G.core);const life=G.core.life;run(G,50);assert.equal(m.tg,G.core);assert.ok(G.core.life<life);
});
