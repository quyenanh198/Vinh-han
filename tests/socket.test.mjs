import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import * as D from '../game/data.js';
import * as S from '../game/save.js';
import {circleTime,wallTime,impacts,movementEnd} from '../game/collision.js';
import {makeStreams,shuffled,gameplayRngState} from '../game/random.js';

// Only browser-only dependencies are replaced. The actual Game and rules run.
const gameURL = new URL('../game/game.js', import.meta.url).href;
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL === gameURL && specifier === './sfx.js')
      return { url: 'data:text/javascript,export const play=()=>{}', shortCircuit: true };
    if (context.parentURL === gameURL && specifier === './world.js')
      return { url: 'data:text/javascript,export function build(){return {N:4,start:[0,0],packs:[],grid:{near:(x,z)=>[x,z],sight:()=>true,field:()=>new Float32Array(16),slide:()=>{},down:()=>null,i:()=>0,at:()=>0,free:()=>true}}}', shortCircuit: true };
    return next(specifier, context);
  }
});
const { Game, fresh, migrate } = await import(gameURL);
hooks.deregister();

const gem = (k, c = 1) => ({ id: D.newId(), t: 'gem', k, n: D.SUP[k].n, rar: 0, c });
function game(P = fresh()) { D.use(P.champ); return new Game({}, null, P); }
const count = (P, k) => [...P.bag, ...Object.values(P.gems).flatMap(g => g.sup)].filter(it => it?.k === k).reduce((n, it) => n + (it.c || 1), 0);

test('fresh heroes retain intended basic and base life across all champions', () => {
  for (const [id, hp] of Object.entries({ice:68, fire:64, archer:64, warrior:97.52, brawler:88.2})) {
    const G = game(fresh(id));
    assert.ok(Math.abs(G.s.maxLife - hp) < 1e-8);
    assert.equal(G.sk.basic.orbs, 1);
    assert.equal(G.P.rank.basic, 1);
  }
});

test('rank five third socket works and reset returns only locked gem without losing copies', () => {
  const P = fresh();
  P.rank.basic = 5;
  P.bag.push(gem('deadly', 3), gem('haste'));
  const G = game(P);
  G.socket('basic', 0, P.bag.find(g => g.k === 'haste'));
  G.socket('basic', 2, P.bag.find(g => g.k === 'deadly'));
  assert.equal(G.sk.basic.crit, 17);
  const before = count(P, 'deadly');
  G.resetTree();
  assert.equal(P.rank.basic, 1);
  assert.equal(G.sk.basic.crit, 5);
  assert.equal(P.gems.basic.sup[0].k, 'haste');
  assert.ok(!P.gems.basic.sup[2]);
  assert.equal(count(P, 'deadly'), before);
  assert.equal(P.bag.find(g => g.k === 'deadly').c, 3);
});

test('domain rejects locked, negative, noninteger, or nonexistent slot and unowned gem', () => {
  const P = fresh(), G = game(P);
  const owned = gem('deadly', 2);
  P.bag.push(owned);
  for (const i of [2, -1, 0.5, 100]) G.socket('basic', i, owned);
  G.socket('unknown', 0, owned);
  G.socket('basic', 0, gem('haste'));
  assert.equal(owned.c, 2);
  assert.equal(P.gems.basic.sup.filter(Boolean).length, 0);
  assert.equal(G.sk.basic.crit, 5);
});

test('only unlocked sockets contribute to direct stat calculation even with stale data', () => {
  const P = fresh();
  D.use('ice');
  P.gems.basic.sup[2] = gem('deadly');
  assert.equal(D.skillStats(P, D.stats(P), 'basic').crit, 5);
});

test('legacy migration returns locked gem, is idempotent and preserves unlocked gems', () => {
  D.use('ice');
  const P = fresh();
  P.v = 5;
  P.gems.basic.sup = [gem('haste'), null, gem('deadly')];
  P.bag.push(gem('deadly', 3));
  const before = count(P, 'deadly');
  const M = migrate(P);
  assert.equal(M.gems.basic.sup[0].k, 'haste');
  assert.ok(!M.gems.basic.sup[2]);
  assert.equal(count(M, 'deadly'), before);
  assert.equal(count(migrate(M), 'deadly'), before);
});

test('a version-six save with locked gems is repaired on Game creation', () => {
  const P = fresh('warrior');
  P.gems.basic.sup[2] = gem('deadly');
  const G = game(P);
  assert.equal(G.sk.basic.crit, 5);
  assert.equal(P.bag.find(g => g.k === 'deadly').c, 1);
});

test('warrior damaging blink supports gems, but ice utility blink does not', () => {
  for (const id of ['warrior','ice']) {
    const P = fresh(id);
    const G = game(P);
    G.learn('blink');
    const it = gem('haste');
    P.bag.push(it);
    G.socket('blink', 0, it);
    assert.equal(!!P.gems.blink.sup[0], id === 'warrior');
    assert.equal(P.bag.includes(it), id === 'ice');
  }
});

test('repair uses saved champion even while another champion is active', () => {
  D.use('ice');
  const P = fresh('warrior');
  P.rank.blink = 5;
  P.gems.blink = { sup: [gem('haste'), null, gem('deadly')] };
  D.returnLockedGems(P);
  assert.equal(P.gems.blink.sup[2].k, 'deadly');
  assert.equal(P.bag.length, 0);
});

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`);
const hitMean = o => o.dmg * (1 + Math.min(100, o.crit) / 100 * (o.cm / 100 - 1)) * (1 + o.dot);

test('basic Echo adds a repeat at 70% damage, unique echo does not affect basic', () => {
  const G = game(fresh('ice'));
  const base = D.dps(G.P, G.s, 'basic');
  const it = gem('echo'); G.P.bag.push(it); G.socket('basic', 0, it);
  G.s.u_echo = 1;
  G.hand = {x:1,z:0}; G.auto(.01);
  assert.equal(G.later.length, 2);
  close(D.dps(G.P, G.s, 'basic'), base * 1.4);
});

test('active Echo perk, support and unique proc contribute to expected DPS', () => {
  const G = game(fresh('ice'));
  G.learn('nova'); G.P.rank.nova = 20; G.recalc();
  G.fx = new Proxy({}, {get: () => () => {}});
  const it = gem('echo'); G.P.bag.push(it); G.socket('nova', 0, it);
  G.s.u_echo = 2; // Boolean effect even if more than one copy contributes.
  const o = G.sk.nova;
  assert.equal(o.echo, 2);
  const old = G.random.combat;
  try {
    G.random.combat = () => .1; G.fire('nova', {x:0,z:1});
    assert.equal(G.later.length, 4);
    G.later = [];
    G.random.combat = () => .9; G.fire('nova', {x:0,z:1});
    assert.equal(G.later.length, 3);
  } finally { G.random.combat = old; }
  close(D.dps(G.P, G.s, 'nova'), hitMean(o) * o.sum / Math.max(o.cast, o.cd) * 3.2);
});

test('storm DPS accounts for nominal tick count, duration and cooldown', () => {
  const G = game(fresh('ice')); G.learn('storm');
  G.fx = new Proxy({}, {get: () => () => {}});
  G.s.dur = 30; G.s.cdr = 25;
  const o = D.skillStats(G.P, G.s, 'storm');
  G.go('storm', {x:0,z:0}, 0, o);
  G.mobs = [{x:0,z:0,r:.5}];
  let ticks = 0; G.hit = () => ticks++;
  for (let i = 0; i < 2000 && G.areas.length; i++) G.ground(.01);
  assert.equal(G.areas.length, 0);
  assert.ok(Math.abs(ticks - Math.floor(o.dur / .33)) <= 1);
  close(D.dps(G.P, G.s, 'storm'), hitMean(o) * Math.floor(o.dur / .33) / Math.max(o.cast, o.cd));
});

test('DoT tail is flushed once even for a pool lasting less than one tick', () => {
  const G = game(fresh('ice')); G.fx = new Proxy({}, {get: () => () => {}});
  const m = {x:0,z:0, max:1000,hp:1000, dot:1, frz:100,awake:true,s:1,mix:0,flash:0};
  G.mobs = [m];
  for (let i=0;i<30;i++) G.think(.05);
  close(m.hp, 999);
  assert.equal(m.dot, 0); assert.equal(m.dt2, 0);
});

test('DoT periodic damage plus tail conserves the pool after mitigation', () => {
  const G = game(fresh('ice')); G.fx = new Proxy({}, {get: () => () => {}});
  const m = {x:0,z:0,max:1000,hp:1000,dot:20,def:.4,frz:100,awake:true,s:1,mix:0,flash:0};
  G.mobs = [m];
  for (let i=0;i<100;i++) G.think(.05);
  close(m.hp, 988);
  assert.equal(m.dot, 0); assert.equal(m.dt2, 0);
});

test('high chill DoT multiplier matches the live champion mark', () => {
  const G = game(fresh('fire'));
  G.s.chill = 200;
  const o = D.skillStats(G.P, G.s, 'basic');
  const m = {dot:0, max:10000, fb:0};
  G.mar(m, D.CH, 100, 1 + G.s.chill / 100, 1);
  close(m.dot, 100 * o.dot);
});

function clearBoss(G, zone, tier) {
  G.P.at = tier - 1;
  G.P.tier = Math.max(G.P.tier, G.P.at);
  G.z = D.ZONES.find(z => z.id === zone);
  G.W = {exit:[1,1]};
  G.cleared = false;
  G.fx = {quake(){}};
  G.bossDown({name:'fixture boss'});
}

test('out-of-order boss clears grant each actual tier once and preserve respec budget', () => {
  const G = game(fresh());
  clearBoss(G, 'crypt', 4);
  assert.equal(G.P.pts, 4);
  assert.equal(D.earned(G.P), 4);
  clearBoss(G, 'crypt', 1);
  assert.equal(G.P.pts, 6);
  clearBoss(G, 'crypt', 4);
  assert.equal(G.P.pts, 6);
  G.P.pts -= D.costOf('basic', 1); G.P.rank.basic++;
  G.resetTree();
  assert.equal(G.P.pts, 6);
  assert.equal(D.earned(G.P), G.P.pts + D.paid(G.P));
});

test('legacy skipped tier is not assumed cleared and can be earned on replay', () => {
  const P = fresh(); P.lv = 10; P.tier = 3; P.done.crypt = 4;
  P.rank.basic = 3; P.pts = 20; // 20 level points + 2 boss reward - 2 ranks
  const G = game(P);
  assert.equal(D.earned(P), 22);
  clearBoss(G, 'crypt', 4); assert.equal(P.pts, 20);
  clearBoss(G, 'crypt', 1); assert.equal(P.pts, 22);
  const loaded = migrate(JSON.parse(JSON.stringify(P)));
  assert.equal(loaded.pts, 22);
  const H = game(loaded); clearBoss(H, 'crypt', 1);
  assert.equal(H.P.pts, 22);
});

test('legacy fully prepaid tiers do not award duplicate points when replayed', () => {
  const P = fresh(); P.tier = 3; P.done.crypt = 4; P.pts = 10;
  const G = game(P);
  for (const tier of [2,1,3,4,1]) clearBoss(G, 'crypt', tier);
  assert.equal(P.pts, 10);
  assert.equal(D.earned(P), 10);
  clearBoss(G, 'crypt', 5);
  assert.equal(P.pts, 12);
  assert.equal(D.earned(P), 12);
});

test('duplicate bossDown callback cannot advance frost world tier twice', () => {
  const G = game(fresh());
  clearBoss(G, 'frost', 1);
  assert.equal(G.P.tier, 1);
  G.bossDown({name:'duplicate'});
  assert.equal(G.P.tier, 1);
  assert.equal(G.P.pts, 4);
});

test('legacy ambiguous global credit is consumed once, not fabricated as clears', () => {
  const P = fresh(); P.tier = 3; P.done = {grave:4,crypt:3}; P.pts = 8;
  const G = game(P); // 2 level points, 6 historical boss points: 2 known + 1 unknown.
  assert.equal(P.tierPoints.remaining, 1);
  assert.equal(D.tierClearStatus(P, 'grave', 2), 'unknown');
  assert.equal(D.tierClearStatus(P, 'crypt', 2), 'unknown');
  clearBoss(G, 'grave', 2); assert.equal(P.pts, 8);
  assert.equal(D.tierClearStatus(P, 'crypt', 2), 'unknown');
  clearBoss(G, 'crypt', 2); assert.equal(P.pts, 10);
  clearBoss(G, 'grave', 3); assert.equal(P.pts, 12);
  assert.deepEqual(P.tierPoints.clears.grave, [[2,4]]);
  assert.equal(D.earned(P), 12);
  const before = JSON.stringify(P.tierPoints);
  D.initTierPoints(P);
  assert.equal(JSON.stringify(P.tierPoints), before);
});

test('reward tier is the entered zone tier, not a later selection', () => {
  const G = game(fresh()); G.zoneTier = 0;
  clearBoss(G, 'frost', 4);
  assert.equal(G.P.tier, 3);
  assert.equal(G.P.done.frost, 1);
  assert.equal(D.tierClearStatus(G.P, 'frost', 4), '');
  assert.equal(D.earned(G.P), 4);
});

test('point ledger retains actual budget even with legacy discrepancy and future level or wave points', () => {
  const P = fresh(); P.lv = 5; P.pts = 9; P.done.grave = 2;
  const G = game(P);
  assert.equal(D.earned(P), 9); // no load-time grant or deduction.
  G.fx = {ring(){},burst(){}};
  G.xp(D.need(P.lv)); assert.equal(P.lv, 6);
  assert.equal(D.earned(P), P.pts + D.paid(P));
  P.best = 5; G.points(2, 'fixture');
  assert.equal(D.earned(P), P.pts + D.paid(P));
});

const prepSave = (P,id) => S.prepareLegacy(P,id,{fresh,migrate});
class MemoryStorage {
  data = new Map();
  failKey = null;
  failRead = false;
  getItem(k) { if (this.failRead) throw new Error('unavailable'); return this.data.get(k) ?? null; }
  setItem(k,v) { if (this.failKey===k) throw new Error('quota'); this.data.set(k,v); }
}
function profile(id='ice', version=6) {
  D.use(id);
  const P=fresh(id); P.v=version; P.lv=12; P.pts=24; P.ess=432; P.soul.vit=65;
  P.bag.push(D.rollItem(D.rng(2),12,0,2),gem('haste'));
  P.cur.rise=3; P.done.grave=1; P.tier=1; P.pts+=2;
  return P;
}

test('synthetic v1–v6 saves normalize without losing items or currency', () => {
  for (let version=1;version<=6;version++) {
    const P=profile('ice',version), raw=JSON.stringify(P);
    const q=S.inspect(raw,'ice',prepSave);
    assert.equal(q.status,'legacy',q.error);
    assert.equal(q.profile.lv,P.lv);
    assert.deepEqual(q.profile.cur,P.cur);
    assert.equal(q.profile.bag.length,P.bag.length);
    assert.deepEqual(q.profile.bag.map(it=>it.id).sort(), P.bag.map(it=>it.id).sort());
    assert.equal(q.raw,raw);
    if (version>=5) { assert.equal(q.profile.pts+D.paid(q.profile),P.pts+D.paid(P)); assert.equal(q.profile.ess,P.ess); }
    assert.equal(S.inspect(S.encode(q.profile,'ice',1,123),'ice',prepSave).status,'ok');
  }
});

test('new save envelope round-trips all five champions including signed unique modifiers',()=>{
  for (const id of Object.keys(D.CHAMPS)) {
    const P=profile(id);
    const R=D.rng(8); for(let i=0;i<20;i++) D.put(P,D.rollItem(R,20,0,3));
    const G=game(P); const raw=S.encode(G.P,id,1,123); const q=S.inspect(raw,id,prepSave);
    assert.equal(q.status,'ok',q.error);
    assert.deepEqual(q.profile,JSON.parse(JSON.stringify(G.P)));
  }
});

test('future, malformed JSON, unsafe keys, wrong champion and incomplete payload are blocked',()=>{
  for(const raw of ['{','null','{"v":6}','{"v":6,"__proto__":{}}','x'.repeat(S.MAX_SAVE_CHARS+1)]) assert.equal(S.inspect(raw,'ice',prepSave).status,'invalid');
  assert.equal(S.inspect('{"v":99}','ice',prepSave).status,'future');
  assert.equal(S.inspect('{"schema":99}','ice',prepSave).status,'future');
  assert.equal(S.inspect(JSON.stringify(profile('fire')),'ice',prepSave).status,'invalid');
  const P=profile(); P.rank.basic=1e9;
  assert.equal(S.inspect(JSON.stringify(P),'ice',prepSave).status,'invalid');
});

test('payload corruption, invalid inventory identifiers and unsafe display names fail closed',()=>{
  const P=game(profile()).P;
  const doc=JSON.parse(S.encode(P,'ice',1,123)); doc.payload=doc.payload.replace('"xp":0','"xp":1');
  assert.equal(S.inspect(JSON.stringify(doc),'ice',prepSave).status,'invalid');
  P.bag[1].id=P.bag[0].id;
  assert.throws(()=>S.encode(P,'ice',1,123),/item ID/);
  P.bag[1].id=D.newId(); P.bag[0].n='<img onerror=alert(1)>';
  assert.throws(()=>S.encode(P,'ice',1,123),/item metadata/);
});

test('legacy slot stays byte-identical and previous valid revision is retained',()=>{
  const db=new MemoryStorage(), k=S.saveKeys('ice'), store=S.createSaveStore(db,prepSave,()=>123);
  const raw=JSON.stringify(profile()); db.setItem(k.legacy,raw);
  const a=store.read('ice'); const w=store.write('ice',a.profile,a.snapshot); assert.equal(w.status,'ok',w.error);
  assert.equal(db.getItem(k.legacy),raw);
  const b=store.read('ice'); b.profile.cur.shift++;
  const w2=store.write('ice',b.profile,b.snapshot); assert.equal(w2.status,'ok');
  assert.equal(store.read('ice').revision,2);
  assert.equal(store.read('ice').backup.revision,1);
  assert.equal(db.getItem(k.legacy),raw);
});

test('quota at backup or primary, storage unavailable and stale tab cannot overwrite good data',()=>{
  const db=new MemoryStorage(), k=S.saveKeys('ice'), store=S.createSaveStore(db,prepSave,()=>123);
  const P=game(profile()).P; const first=store.write('ice',P,store.read('ice').snapshot); assert.equal(first.status,'ok');
  const a=store.read('ice'), good=db.getItem(k.primary); P.cur.shift++;
  for(const key of [k.backup,k.primary]) {
    db.failKey=key; assert.equal(store.write('ice',P,store.read('ice').snapshot).status,'failed');
    assert.equal(db.getItem(k.primary),good);
  }
  db.failKey=null; assert.equal(store.read('ice').backup.status,'ok');
  assert.equal(store.write('ice',P,store.read('ice').snapshot).status,'ok');
  assert.equal(store.write('ice',P,a.snapshot).status,'conflict');
  db.failRead=true; assert.equal(store.read('ice').status,'unavailable');
  assert.equal(store.write('ice',P,a.snapshot).status,'blocked');
});

test('corrupt or future primary is never mistaken for a missing save or overwritten',()=>{
  const db=new MemoryStorage(), k=S.saveKeys('ice'), store=S.createSaveStore(db,prepSave,()=>123);
  const P=game(profile()).P;
  for (const [raw,status] of [['{','invalid'],['{"schema":8}','future']]) {
    db.setItem(k.primary,raw); db.setItem(k.backup,S.encode(P,'ice',1,123));
    const a=store.read('ice'); assert.equal(a.status,status); assert.equal(a.backup.status,'ok');
    assert.equal(store.write('ice',P,a.snapshot).status,'blocked');
    assert.equal(db.getItem(k.primary),raw);
  }
});

test('tier ledger corruption and negative currency do not pass current save validation',()=>{
  const P=game(profile()).P;
  const old=P.tierPoints.grants; P.tierPoints.grants++;
  assert.throws(()=>S.encode(P,'ice',1,123),/tier ledger totals/);
  P.tierPoints.grants=old; P.cur.chaos=-1;
  assert.throws(()=>S.encode(P,'ice',1,123),/currency/);
});

test('equipped gear and socketed stack preserve identities and copies on roundtrip',()=>{
  const P=profile(); const G=game(P);
  const gear=P.bag.find(it=>it.t==='gear'), g=P.bag.find(it=>it.t==='gem'); g.c=4;
  G.equip(gear); G.socket('basic',0,g);
  const raw=S.encode(P,'ice',1,123), R=S.inspect(raw,'ice',prepSave);
  assert.equal(R.status,'ok',R.error);
  assert.deepEqual(R.profile,JSON.parse(JSON.stringify(P)));
  assert.equal(count(R.profile,g.k),4);
});

test('legacy raw value placed in v7 primary is blocked rather than silently replaced',()=>{
  const db=new MemoryStorage(), k=S.saveKeys('ice'), store=S.createSaveStore(db,prepSave);
  const P=profile(), raw=JSON.stringify(P); db.setItem(k.primary,raw);
  const a=store.read('ice'); assert.equal(a.status,'invalid');
  assert.equal(store.write('ice',P,a.snapshot).status,'blocked');
});

test('backup recovery archives corrupt primary verbatim and keeps backup intact',()=>{
  const db=new MemoryStorage(), k=S.saveKeys('ice'), store=S.createSaveStore(db,prepSave,()=>123);
  const P=game(profile()).P, backup=S.encode(P,'ice',3,100);
  db.setItem(k.backup,backup); db.setItem(k.primary,'{broken');
  const a=store.read('ice'); assert.equal(a.status,'invalid');
  assert.equal(store.replace('ice',a.backup.raw,a.snapshot).status,'ok');
  assert.equal(db.getItem(k.quarantine),'{broken');
  assert.equal(db.getItem(k.backup),backup);
  const b=store.read('ice'); assert.equal(b.revision,4); assert.deepEqual(b.profile,JSON.parse(JSON.stringify(P)));
});

test('missing primary with backup is recovery, never writable fresh',()=>{
  const db=new MemoryStorage(), k=S.saveKeys('ice'), store=S.createSaveStore(db,prepSave,()=>123);
  const P=game(profile()).P; db.setItem(k.backup,S.encode(P,'ice',2,100));
  const a=store.read('ice'); assert.equal(a.status,'recovery');
  assert.equal(store.write('ice',P,a.snapshot).status,'blocked');
  assert.equal(store.replace('ice',a.backup.raw,a.snapshot).status,'ok');
});

test('restore quota failure preserves raw primary and backup, future versions and stale preview block',()=>{
  const db=new MemoryStorage(), k=S.saveKeys('ice'), store=S.createSaveStore(db,prepSave,()=>123);
  const P=game(profile()).P, backup=S.encode(P,'ice',2,100); db.setItem(k.backup,backup); db.setItem(k.primary,'bad');
  for(const key of [k.quarantine,k.primary]) {
    db.failKey=key; const a=store.read('ice');
    assert.equal(store.replace('ice',backup,a.snapshot).status,'failed');
    assert.equal(db.getItem(k.primary),'bad'); assert.equal(db.getItem(k.backup),backup);
  }
  db.failKey=null; const a=store.read('ice'); db.setItem(k.primary,'different');
  assert.equal(store.replace('ice',backup,a.snapshot).status,'conflict');
  assert.equal(store.replace('ice',backup,store.read('ice').snapshot).reason,'quarantine-exists');
  db.setItem(k.primary,'{"schema":99}');
  assert.equal(store.replace('ice',backup,store.read('ice').snapshot).reason,'future');
});

test('unchanged autosave does not rotate revision or backup; replacement keeps last good destination',()=>{
  const db=new MemoryStorage(), k=S.saveKeys('ice'), store=S.createSaveStore(db,prepSave,()=>123);
  const P=game(profile()).P; store.write('ice',P,store.read('ice').snapshot);
  const a=store.read('ice'), raw=a.raw; assert.equal(store.write('ice',P,a.snapshot).unchanged,true);
  assert.equal(db.getItem(k.backup),null);
  const selected=JSON.parse(JSON.stringify(P)); selected.cur.rise++;
  const imported=S.encode(selected,'ice',42,100);
  const b=store.replace('ice',imported,a.snapshot); assert.equal(b.status,'ok');
  assert.equal(store.read('ice').profile.cur.rise,selected.cur.rise);
  assert.equal(db.getItem(k.backup),raw);
  db.setItem(k.backup,'{"schema":99}'); assert.equal(store.read('ice').status,'future');
});

test('original v1 fixture with empty tier and unlabelled support migrates without inventing history',()=>{
  const P={v:1,lv:9,xp:5,pts:3,tree:[0,1,2],gems:{bolt:{lv:7,xp:3,sup:[{id:5,t:'gem',k:'multi'}]},nova:{lv:2,xp:0,sup:[]}},bar:{lmb:'bolt',rmb:'nova'},eq:{},bag:[],cur:{},done:{grave:1},tier:{},best:4,kills:77,deaths:1};
  const q=S.inspect(JSON.stringify(P),'ice',prepSave);
  assert.equal(q.status,'legacy',q.error); assert.equal(q.profile.lv,9);
  assert.equal(q.profile.tier,0); assert.equal(q.profile.pts,20);
  assert.equal(q.migration.before.tier,null);
  assert.equal(q.migration.after.tier,0);
  assert.equal(q.migration.before.items.socketed,1);
  assert.equal(q.migration.after.items.bag,1);
  assert.equal(q.migration.before.items.gems,q.migration.after.items.gems);
  assert.equal(q.profile.bag[0].k,'multi'); assert.equal(q.profile.bag[0].c,1);
});
test('failed primary write returns exact retry snapshot after saving backup',()=>{
  const db=new MemoryStorage(), k=S.saveKeys('ice'), store=S.createSaveStore(db,prepSave,()=>123);
  const P=game(profile()).P; store.write('ice',P,store.read('ice').snapshot);
  P.cur.shift++; db.failKey=k.primary;
  const a=store.write('ice',P,store.read('ice').snapshot); assert.equal(a.status,'failed');
  assert.deepEqual(a.snapshot,store.read('ice').snapshot);
  db.failKey=null; assert.equal(store.write('ice',P,a.snapshot).status,'ok');
});

const silentFx=()=>new Proxy({}, {get:()=>()=>{}});
test('world enter resets target, cast, pending interaction and movement but retains cooldowns',()=>{
  const G=game(fresh());G.fx=silentFx();G.enter('grave');
  const old=G.spawn('warrior',G.p.x,G.p.z);old.awake=true;
  const generation=G.instance;G.focus=old;G.hand={x:old.x,z:old.z,m:old};G.input.go={x:1,z:1};
  G.input.want=()=>{throw Error('old interaction');};G.input.dx=1;G.input.held.q=1;G.p.cast={id:'nova'};G.p.cd.nova=2;
  G.after(.1,()=>{throw Error('old callback');});
  G.enter('camp');
  assert.equal(G.instance,generation+1);assert.equal(G.focus,null);assert.equal(G.hand,null);
  assert.equal(G.input.want,null);assert.equal(G.input.go,null);assert.equal(G.input.dx,0);assert.deepEqual(G.input.held,{});
  assert.equal(G.p.cast,null);assert.equal(G.p.cd.nova,2);assert.equal(G.later.length,0);assert.equal(G.mobs.length,0);
  assert.equal(G.cast('basic',{x:old.x,z:old.z,m:old}),false);
  const hp=old.hp,kills=G.P.kills;G.hit(old,'basic');G.sap(old,100);G.kill(old);
  assert.equal(old.hp,hp);assert.equal(G.P.kills,kills);
  G.lv=1;const now=G.spawn('warrior',0,0);
  assert.notEqual(now.eid,old.eid);assert.equal(now.generation,G.instance);
});
test('due callback that changes instance cannot allow remaining old callbacks or old-grid tick',()=>{
  const G=game(fresh());G.fx=silentFx();G.enter('grave');
  let old=0,next=0;G.after(0,()=>{G.enter('camp');G.after(0,()=>next++);});
  G.after(0,()=>old++);G.tick(.01);
  assert.equal(old,0);assert.equal(next,0);assert.equal(G.z.id,'camp');
  G.tick(.01);assert.equal(next,1);
});
test('stale manual aim cannot schedule attack and selecting a real target clears pending interaction',()=>{
  const G=game(fresh());G.fx=silentFx();G.enter('grave');
  const old=G.spawn('warrior',G.p.x+1,G.p.z);old.awake=true;
  G.enter('grave');G.P.auto=false;G.hand={x:old.x,z:old.z,m:old};G.focus=old;
  G.auto(.01);assert.equal(G.later.length,0);assert.equal(G.focus,null);
  const now=G.spawn('warrior',G.p.x+1,G.p.z);now.awake=true;
  G.input.want=()=>{throw Error('stale interaction');};G.cast('basic',{x:now.x,z:now.z,m:now});G.auto(.01);
  assert.equal(G.focus,now);assert.equal(G.input.want,null);assert.equal(G.later.length,1);
});
test('death clears player input and cast, prevents duplicate death and dead basic queue',()=>{
  const G=game(fresh());G.fx=silentFx();G.enter('grave');G.learn('nova');
  G.cast('nova',{x:1,z:1});G.input.go={x:4,z:4};G.input.want=()=>{};G.die();G.die();
  assert.equal(G.P.deaths,1);assert.equal(G.p.cast,null);assert.equal(G.input.want,null);
  assert.equal(G.cast('basic',{x:1,z:1}),false);
  G.revive();assert.equal(G.p.dead,0);assert.equal(G.hand,null);
});

test('breaking boss cancels pending owned attacks and visible telegraphs permanently',()=>{
  const G=game(fresh());G.fx=silentFx();G.enter('grave');
  const m=G.spawn('king',G.p.x+2,G.p.z,{boss:1,rar:3});m.bi=1;
  assert.equal(G.bossMove(m,8),true);assert.ok(G.later.length>0);
  const action=G.later[0].action;assert.equal(action.owner,m);
  const visual={token:7,l:1};let cancels=0,impacts=0;
  G.fx={...G.fx,ring:()=>visual,cancelRing:(v,k)=>{assert.equal(v,visual);assert.equal(k,7);v.l=0;cancels++;},burst(){},quake(){}};
  G.tele(m.x,m.z,2,1,50,0,()=>impacts++,action);
  G.mar(m,D.CH,m.max*10,1,1);
  assert.ok(m.brokenUntil>G.time);assert.equal(G.later.length,0);assert.equal(G.areas.length,0);assert.equal(cancels,1);assert.equal(visual.l,0);
  G.time=m.brokenUntil;assert.equal(G.actionValid(action),false);
  G.ground(2);assert.equal(impacts,0);
});
test('death cancels caster windup but committed projectile and corpse explosion persist',()=>{
  const G=game(fresh());G.fx=silentFx();G.enter('grave');
  const m=G.spawn('brute',G.p.x+1,G.p.z);m.pre=['Nổ Xác'];
  let late=0,blasts=0;const action=G.action(m);
  G.after(1,()=>late++,action);G.tele(m.x,m.z,1,1,10,0,()=>late++,action);
  G.shoot(m.x,m.z,0,5,{foe:1,src:m,dmg:2});
  G.kill(m);assert.equal(G.later.length,0);assert.equal(G.shots.length,1);
  assert.equal(G.areas.length,1);assert.equal(G.areas[0].action,null);
  G.blast=()=>blasts++;G.ground(1);G.ground(1);
  assert.equal(blasts,1);assert.equal(late,0);
});
test('player death and revive cancel echo group while allies and world actions continue',()=>{
  const G=game(fresh());G.fx=silentFx();G.enter('grave');G.learn('nova');
  const it=gem('echo');G.P.bag.push(it);G.socket('nova',0,it);G.fire('nova',{x:1,z:1});
  assert.equal(G.later.length,2);assert.equal(G.later[0].action.id,G.later[1].action.id);
  let fired=0,allyFired=0,worldFired=0;G.go=()=>fired++;
  const ally={dead:0};G.team=[ally];G.allies=()=>{};
  G.after(.1,()=>allyFired++,G.action(ally));G.after(.1,()=>worldFired++);
  G.die();G.revive();G.tick(.2);
  assert.equal(fired,0);assert.equal(allyFired,1);assert.equal(worldFired,1);
});
test('respec cancels player windup without erasing enemy or allied scheduled work',()=>{
  const G=game(fresh());G.fx=silentFx();G.enter('grave');
  const enemy=G.spawn('warrior',3,3), ally={dead:0};G.team=[ally];
  G.afterPlayer(1,()=>{});G.after(1,()=>{},G.action(enemy));G.after(1,()=>{},G.action(ally));
  G.resetTree();assert.deepEqual(G.later.map(l=>l.action.owner),[enemy,ally]);
});
test('dead player following storm stops before damage tick; static storm remains',()=>{
  const G=game(fresh());G.fx=silentFx();G.enter('grave');
  const m=G.spawn('warrior',G.p.x,G.p.z);let hits=0;G.hit=()=>hits++;G.p.dead=1;
  G.areas=[{k:'storm',fo:1,l:1,t:.32,id:'storm',r:5,x:m.x,z:m.z},{k:'storm',fo:0,l:1,t:.32,id:'storm',r:5,x:m.x,z:m.z}];
  G.ground(.1);assert.equal(hits,1);assert.equal(G.areas.length,1);assert.equal(G.areas[0].fo,0);
});

const testGrid=(cells={})=>({
  at(x,z){return cells[Math.floor(x)+','+Math.floor(z)]||0;},
  free(x,z,r=.38){return [-r,r].every(dx=>[-r,r].every(dz=>!this.at(x+dx,z+dz)));}
});
test('swept circle finds crossing, initial overlap, tangent and miss',()=>{
  assert.equal(circleTime(0,0,10,0,5,0,1),.4);
  assert.equal(circleTime(0,0,10,0,0,0,1),0);
  assert.equal(circleTime(0,0,10,0,5,1,1),.5);
  assert.equal(circleTime(0,0,10,0,5,2,1),Infinity);
  assert.equal(circleTime(0,0,0,0,5,2,1),Infinity);
});
test('solid cell wins impact ties, low scenery passes, corner contacts block',()=>{
  const g=testGrid({'2,0':1,'1,0':2});
  assert.equal(wallTime(g,.5,.5,4.5,.5),.375);
  assert.equal(wallTime(testGrid({'1,0':1}),.5,.5,1.5,1.5),.5);
  assert.equal(wallTime(testGrid({'1,0':2}),.5,.5,4.5,.5),Infinity);
  assert.equal(impacts([{x:2.5,z:.5}],.5,.5,4.5,.5,.5,()=>0,.375).length,0);
  assert.equal(wallTime(g,4.5,.5,.5,.5),.375);
});
function shotGame() {
  const G=game(fresh());G.fx=silentFx();G.enter('grave');G.g=testGrid();
  G.splash=()=>{};return G;
}
test('actual projectile stops at nearest enemy irrespective of spawn order',()=>{
  const G=shotGame(), far=G.spawn('warrior',8,.5), near=G.spawn('warrior',3,.5);
  let hits=[];G.hit=m=>hits.push(m);
  G.shoot(.5,.5,Math.PI/2,20,{id:'basic',pierce:0,l:1});G.fly(.5);
  assert.deepEqual(hits,[near]);assert.equal(G.shots.length,0);
});
test('actual piercing projectile orders hits before wall and never hits behind it',()=>{
  const G=shotGame();G.g=testGrid({'6,0':1});
  const far=G.spawn('warrior',8,.5), two=G.spawn('warrior',4,.5), one=G.spawn('warrior',2,.5);
  const hits=[];G.hit=m=>hits.push(m);
  G.shoot(.5,.5,Math.PI/2,20,{id:'basic',pierce:4,l:1});G.fly(.5);
  assert.deepEqual(hits,[one,two]);assert.equal(G.shots.length,0);
});
test('enemy shot hits nearest ally rather than player and never crosses wall',()=>{
  const G=shotGame();G.p.x=8;G.p.z=.5;const ally={x:3,z:.5,dead:0};G.team=[ally];
  let hits=[];G.harm=q=>hits.push(q);
  G.shoot(.5,.5,Math.PI/2,20,{foe:1,dmg:1,l:1});G.fly(.5);assert.deepEqual(hits,[ally]);
  G.g=testGrid({'2,0':1});G.shoot(.5,.5,Math.PI/2,20,{foe:1,dmg:1,l:1});G.fly(.5);
  assert.deepEqual(hits,[ally]);assert.equal(G.shots.length,0);
});
test('projectiles respect lifetime and chain restarts at actual contact',()=>{
  const G=shotGame(), a=G.spawn('warrior',3,.5), b=G.spawn('warrior',3,3);
  const hits=[];G.hit=m=>hits.push(m);
  G.shoot(.5,.5,Math.PI/2,20,{id:'basic',l:.05,pierce:0});G.fly(.5);assert.deepEqual(hits,[]);
  G.shoot(.5,.5,Math.PI/2,20,{id:'basic',l:1,pierce:0,chain:1});G.fly(.5);
  assert.deepEqual(hits,[a]);assert.equal(G.shots.length,1);assert.ok(G.shots[0].x<3);
  G.fly(.3);assert.deepEqual(hits,[a,b]);
});
test('physical charge stops at low obstacle while blink may cross it; wall stops both',()=>{
  const low=testGrid({'2,0':2});
  assert.ok(movementEnd(low,.5,.5,4,0,false)[0]<2);
  assert.deepEqual(movementEnd(low,.5,.5,4,0,true),[4.5,.5]);
  const wall=testGrid({'2,0':1});
  for(const blink of [false,true])assert.ok(movementEnd(wall,.5,.5,4,0,blink)[0]<2);
});

test('seeded named streams and unbiased shuffle are stable and independent',()=>{
  const A=makeStreams(987),B=makeStreams(987,1234);
  for(let i=0;i<100;i++)A.cosmetic();
  for(const name of ['world','encounter','combat','loot'])
    assert.deepEqual(Array.from({length:16},()=>A[name]()),Array.from({length:16},()=>B[name]()));
  assert.deepEqual(gameplayRngState(A),gameplayRngState(B));
  const input=[1,2,3,4,5,6,7];const a=shuffled(input,A.encounter), b=shuffled(input,B.encounter);
  assert.deepEqual(a,b);assert.deepEqual([...a].sort((x,y)=>x-y),input);
  assert.deepEqual(input,[1,2,3,4,5,6,7]);
});
test('world/encounter/combat/loot fixture repeats across 30 cosmetic seeds',()=>{
  function run(seed,cosmeticSeed){
    D.use('ice');const G=new Game(silentFx(),null,fresh('ice'),{seed,cosmeticSeed});G.enter('grave');
    G.pack([4,4],G.z,0);const before=G.mobs.map(m=>[m.k,m.x,m.z,m.sp,m.cd,m.hp,m.pre]);
    const m=G.spawn('warrior',G.p.x+2,G.p.z,{rar:2});
    for(let i=0;i<20;i++){G.say(m.x,1,m.z,'test','#fff');G.random.cosmetic();G.hit(m,'basic');if(m.dead)break;}
    const boss=G.spawn('king',4,4,{rar:3,boss:1}); G.kill(boss);
    const result=G.loot.map(({it,x,z})=>{const {id,...rest}=it;return {it:rest,x,z};});
    return {seed:G.worldSeed,before,result,life:G.p.life,mana:G.p.mana,kills:G.P.kills,ess:G.P.ess,hp:m.hp,dead:m.dead,rng:gameplayRngState(G.random)};
  }
  const expected=run(123456,0);for(let i=1;i<=30;i++)assert.deepEqual(run(123456,i),expected);
  assert.notDeepEqual(run(654321,0),expected);
});

test('actual seeded layouts repeat for every zone; renderer-independent geometry is stable',async()=>{
  const {buildLayout}=await import('../game/layout.js');
  const {layoutDigest}=await import('../game/replay.js');
  for(const z of D.ZONES){
    const one=buildLayout(z,2468),two=buildLayout(z,2468);
    assert.equal(layoutDigest(one),layoutDigest(two),z.id);
    assert.deepEqual(one.grid.a,two.grid.a);
    assert.deepEqual(one.packs,two.packs);
    assert.deepEqual(one.chests,two.chests);
  }
  assert.notEqual(layoutDigest(buildLayout(D.ZONES.find(z=>z.id==='crypt'),1)),layoutDigest(buildLayout(D.ZONES.find(z=>z.id==='crypt'),2)));
});

test('fixed tick replay on actual layout and Game matches 30 runs across cosmetic seeds',async()=>{
  const {buildLayout}=await import('../game/layout.js');
  const {runReplay,REPLAY_VERSION}=await import('../game/replay.js');
  const {RNG_VERSION}=await import('../game/random.js');
  const z=D.ZONES.find(z=>z.id==='crypt'), seed=123456;
  function run(cosmeticSeed,dx=1){
    D.use('ice');const G=new Game(silentFx(),null,fresh('ice'),{seed,cosmeticSeed,worldFactory:buildLayout});
    G.enter(z.id);G.learn('nova');G.learn('storm');G.P.auto=false;
    const p=G.p,[x,y]=G.g.near(p.x+2,p.z);
    const m=G.spawn('warrior',x,y,{hp:.05});m.awake=true;
    const tape={version:REPLAY_VERSION,rngVersion:RNG_VERSION,seed,ticks:240,events:[
      {tick:0,type:'cast',id:'basic',x:m.x,z:m.z,eid:m.eid},
      {tick:20,type:'cast',id:'nova',x:p.x,z:p.z},
      {tick:60,type:'move',dx,dz:0},
      {tick:80,type:'move',dx:0,dz:0},
      {tick:100,type:'cast',id:'storm',x:p.x,z:p.z},
      {tick:120,type:'auto',enabled:true},
      {tick:145,type:'flask',index:1},
      {tick:165,type:'move',dx:-dx,dz:0},
      {tick:185,type:'move',dx:0,dz:0}
    ]};
    const res=runReplay(G,tape);assert.ok(G.P.kills>0,'fixture must exercise actual combat rewards');
    return res;
  }
  const expected=run(0);for(let i=1;i<=30;i++)assert.deepEqual(run(i),expected,'cosmetic seed '+i);
  assert.notDeepEqual(run(0,-1).checkpoints,expected.checkpoints);
});

test('replay rejects invalid input before mutating Game and refuses live save callback',async()=>{
  const {runReplay,REPLAY_VERSION}=await import('../game/replay.js');
  const {RNG_VERSION}=await import('../game/random.js');
  const G=new Game(silentFx(),null,fresh('ice'),{seed:7});G.enter('grave');
  const header={version:REPLAY_VERSION,rngVersion:RNG_VERSION,seed:7,ticks:2,events:[]};
  assert.throws(()=>runReplay(G,{...header,events:[{tick:0,type:'move',dx:1,dz:0},{tick:1,type:'move',dx:NaN,dz:0}]}),/Invalid replay command/);
  assert.equal(G.time,0);assert.equal(G.input.dx,0);
  G.save=()=>{throw Error('must not save');};
  assert.throws(()=>runReplay(G,header),/isolated/);assert.equal(G.time,0);
});

test('replay includes siege wave, ally targets and economy without visual state',async()=>{
  const {buildLayout}=await import('../game/layout.js');
  const {runReplay,REPLAY_VERSION}=await import('../game/replay.js');
  const {RNG_VERSION}=await import('../game/random.js');
  const seed=123;const tape={version:REPLAY_VERSION,rngVersion:RNG_VERSION,seed,ticks:240,events:[{tick:0,type:'rush'}]};
  function run(cosmeticSeed){
    D.use('ice');const G=new Game(silentFx(),null,fresh('ice'),{seed,cosmeticSeed,worldFactory:buildLayout});
    G.enter('defend');const res=runReplay(G,tape);
    assert.equal(G.wave.n,1);assert.ok(G.mobs.length>0);assert.equal(G.team.length,4);assert.ok(G.wave.gold>60);
    return res;
  }
  assert.deepEqual(run(1),run(2));
});

// F-09: reproduce duplicate/stale reward and inventory mutations at domain boundaries.
test('summoned minions give reduced XP only, never permanent stats, loot, flask charge or siege gold',()=>{
  const G=game(fresh());G.fx=silentFx();G.enter('grave');G.wave={def:1,n:1,gold:60};
  const normal=G.spawn('warrior',4,4), m=G.spawn('warrior',5,5,{source:'summon'});
  assert.equal(m.rewardSource,'summon');assert.equal(m.xp,normal.xp*.3);
  const before={ess:G.P.ess,soul:{...G.P.soul},xp:G.P.xp,charge:[...G.p.charge],gold:G.wave.gold};
  G.kill(m);G.kill(m);
  assert.equal(G.P.kills,1);assert.equal(G.P.kinds.warrior,1);
  assert.equal(G.P.xp,before.xp+m.xp);assert.equal(G.P.ess,before.ess);assert.deepEqual(G.P.soul,before.soul);
  assert.deepEqual(G.p.charge,before.charge);assert.equal(G.wave.gold,before.gold);assert.equal(G.loot.length,0);
});

test('normal, wave and boss spawn sources tag rewards; duplicate kill and reward cannot pay twice',()=>{
  const G=game(fresh());G.fx=silentFx();G.enter('grave');
  const normal=G.spawn('warrior',3,3);const wave=G.spawn('archer',4,4,{wave:1});
  const boss=G.spawn('king',5,5,{boss:1,rar:3});const waveBoss=G.spawn('king',6,6,{wave:1,boss:1,rar:3});
  assert.deepEqual([normal,wave,boss,waveBoss].map(m=>m.rewardSource),['normal','wave','boss','wave-boss']);
  assert.equal(G.reward(boss),false);assert.equal(G.loot.length,0);
  G.kill(boss);const loot=G.loot.length,ess=G.P.ess,xp=G.P.xp;
  assert.ok(loot>=2);assert.ok(G.loot.every(l=>l.source.kind==='boss'&&l.source.eid===boss.eid&&l.source.instance===G.instance));
  G.kill(boss);assert.equal(G.reward(boss),false);
  assert.equal(G.loot.length,loot);assert.equal(G.P.ess,ess);assert.equal(G.P.xp,xp);assert.equal(G.P.kills,1);
  const l=G.loot[0];G.take(l);const bag=JSON.stringify(G.P.bag),cur=JSON.stringify(G.P.cur);
  G.take(l);assert.equal(JSON.stringify(G.P.bag),bag);assert.equal(JSON.stringify(G.P.cur),cur);
});

function ringFixture(c=1){
  const R=D.rng(44);let it;
  for(let i=0;i<500;i++){const q=D.rollItem(R,10,0,0);if(q.slot==='ring1'){it=q;break;}}
  assert.ok(it,'ring fixture');it.c=c;return it;
}
const allItems=P=>[...D.owned(P),...Object.values(P.gems).flatMap(g=>g.sup.filter(Boolean))];
const totalCopies=P=>allItems(P).reduce((sum,it)=>sum+(it.c||1),0);
const assertUnique=P=>assert.equal(new Set(allItems(P).map(it=>it.id)).size,allItems(P).length);
test('inventory rejects stale or unowned equipment, craft, upgrade and salvage without changes',()=>{
  const G=game(fresh());G.fx=silentFx();const P=G.P,it=ringFixture(8);
  const snap=JSON.stringify(P);
  assert.equal(G.equip(it),false);assert.equal(G.craft('shift',it),null);
  assert.equal(G.levelUp(it),false);assert.equal(G.scrap(it,1),false);
  assert.equal(JSON.stringify(P),snap);
  P.bag.push(it);assert.equal(G.equip(it,'ring1'),true);
  assert.equal(G.equip(it,'ring2'),false);assertUnique(P);
  const equipped=JSON.stringify(P);
  assert.equal(G.scrap(it,0),false);assert.equal(G.scrap(it,-1),false);assert.equal(G.scrap(it,1.5),false);
  assert.equal(G.scrap(it,it.c),false);assert.equal(G.craft('constructor',it),null);
  assert.equal(JSON.stringify(P),equipped);
});

test('equip, craft split, upgrade and salvage conserve copies and currency and never duplicate identity',()=>{
  const G=game(fresh());G.fx=silentFx();const P=G.P,it=ringFixture(8);D.put(P,it);D.put(P,it);
  assert.equal(totalCopies(P),8);assertUnique(P);
  assert.equal(G.equip(it,'ring1'),true);const cost=D.cost(P,it);
  assert.equal(G.levelUp(it),true);assert.equal(totalCopies(P),8-cost);
  const before=totalCopies(P),shift=P.cur.shift;
  const crafted=G.craft('shift',it);assert.ok(crafted);assert.notEqual(crafted.id,it.id);assert.equal(P.eq.ring1,it);
  assert.equal(P.cur.shift,shift-1);assert.equal(totalCopies(P),before);assertUnique(P);
  assert.equal(G.unequip('ring1'),true);assert.equal(totalCopies(P),before);assertUnique(P);
  const cur=P.cur.shift;assert.equal(G.scrap(crafted,1),true);assert.equal(P.cur.shift,cur+1);assert.equal(totalCopies(P),before-1);assertUnique(P);
  assert.equal(G.scrap(crafted,1),false);
  const roundtrip=S.inspect(S.encode(P,'ice',1,123),'ice',prepSave);
  assert.equal(roundtrip.status,'ok');assert.equal(totalCopies(roundtrip.profile),before-1);assertUnique(roundtrip.profile);
});

test('actual king summon telegraph spawns reward-restricted minions',()=>{
  const G=game(fresh());G.fx=silentFx();G.enter('grave');
  const boss=G.spawn('king',G.p.x+4,G.p.z,{boss:1,rar:3});boss.bi=2;
  assert.equal(G.bossMove(boss,4),true);G.ground(1);
  const minions=G.mobs.filter(m=>m!==boss);assert.equal(minions.length,4);
  assert.ok(minions.every(m=>m.rewardSource==='summon'));
  for(const m of minions)G.kill(m);
  assert.equal(G.P.kills,4);assert.equal(G.P.ess,0);assert.equal(G.loot.length,0);
});

test('wave-clear rewards carry provenance and do not regenerate on the next tick',()=>{
  const G=game(fresh());G.fx=silentFx();G.enter('grave');G.wave={n:5,on:true,q:[],t:0};
  G.waves(.01);const loot=G.loot.length;assert.equal(loot,5);
  assert.ok(G.loot.every(l=>l.source.kind==='wave-clear'&&l.source.wave===5));
  const points=G.P.pts;G.waves(.01);assert.equal(G.loot.length,loot);assert.equal(G.P.pts,points);
});

test('same inventory or ground item cannot be dropped again by stale reward work',()=>{
  const G=game(fresh());G.fx=silentFx();G.enter('grave');const it=ringFixture(1);
  assert.equal(G.drop(it,4,4),true);assert.equal(G.drop(it,4,4),false);assert.equal(G.drop({...it},4,4),false);
  assert.equal(G.loot.length,1);G.take(G.loot[0]);assert.equal(G.drop(it,4,4),false);
  assert.equal(G.drop({...it},4,4),false);assert.equal(totalCopies(G.P),1);assertUnique(G.P);
  const merged={...it,id:D.newId()};assert.equal(G.drop(merged,4,4),true);G.take(G.loot[0]);
  assert.equal(G.P.bag.length,1);assert.equal(totalCopies(G.P),2);
  assert.equal(G.drop(merged,4,4),false);assert.equal(G.drop({...merged},4,4),false);
  assert.equal(totalCopies(G.P),2);assertUnique(G.P);
});

// Historical shapes from the original click.mjs v2–v4 fixtures, not modern
// profiles relabelled as old versions. v5–v6 are explicit synthetic fixtures.
const historicalGem=(id,c)=>({id,t:'gem',k:'multi',n:'Ngọc Đa Tiễn',rar:0,...(c===undefined?{}:{c})});
const historicalHat=(id,n,v)=>({id,t:'gear',slot:'head',rar:2,ilvl:3,n,base:'Mũ Vải',imp:{es:6},mods:[['life',v,1]]});
function historicalSave(v){
  const common={v,lv:20,xp:5,pts:1,rank:{basic:10,bolt:7,orb:3,a_crit:2},soul:{str:9,vit:0,dex:0,int:0,end:0},kinds:{},auto:true,gems:{basic:{sup:[]},bolt:{sup:[historicalGem(5,1)]},orb:{sup:[]}},bar:{lmb:'basic',rmb:'bolt',r:'orb'},eq:{},bag:[historicalGem(9,4)],up:{'g:multi':3},cur:{shift:1,rise:0,chaos:0},done:{grave:1},tier:0,best:0,kills:4,deaths:0};
  if(v===2)return {...common,lv:9,pts:3,rank:{basic:4,bolt:2},gems:{basic:{sup:[historicalGem(5)]},bolt:{sup:[]}},bar:{lmb:'basic',rmb:'bolt'},eq:{head:historicalHat(1,'Nanh Gào',5)},bag:[historicalHat(2,'Quạ Khát',9),historicalHat(3,'Bão Mù Loà',2),historicalGem(6),historicalGem(7)],seen:{},up:{}};
  if(v===3)return common;
  if(v===4)return {...common,pts:4,rank:{basic:20,nova:8,a_dmg:4},soul:{str:90,vit:40,dex:10,int:0,end:0},kinds:{warrior:50},gems:{basic:{sup:[historicalGem(5,1)]},nova:{sup:[]}},bar:{lmb:'basic',rmb:'nova'},bag:[],up:{},done:{grave:2,crypt:1,frost:1},tier:1,best:7,kills:600};
  return {...fresh('ice'),v,lv:12,pts:29,xp:5,soul:{str:9,vit:65,dex:0,int:0,end:0},ess:432,bag:[historicalGem(9,4)],cur:{shift:1,rise:3,chaos:0},done:{grave:1},tier:1,at:0,best:5,kills:77,deaths:1};
}
for(const v of [2,3,4,5,6])test('historical save v'+v+' migrates repeatably without rewriting legacy bytes',()=>{
  D.use('ice');
  const P=historicalSave(v), raw=JSON.stringify(P), db=new MemoryStorage(),k=S.saveKeys('ice'),store=S.createSaveStore(db,prepSave,()=>123);
  db.setItem(k.legacy,raw);
  const a=store.read('ice'),again=store.read('ice');
  assert.equal(a.status,'legacy',a.error);
  assert.deepEqual(a.profile,again.profile);
  assert.deepEqual(a.migration,again.migration);
  const {before,after}=a.migration;
  assert.equal(before.version,v);
  assert.equal(after.version,6);
  assert.equal(before.xp,P.xp);
  assert.deepEqual(before.currencies,P.cur);
  assert.deepEqual(before.upgrades,P.up);
  assert.deepEqual(before.clears,P.done);
  for(const field of ['level','xp','currencies','clears','best','tier','upgrades'])
    assert.deepEqual(before[field],after[field],field);
  for(const field of ['gear','gems'])assert.equal(before.items[field],after.items[field],field);
  if(v===2){
    assert.deepEqual(before.items,{gear:3,gems:3,bag:4,equipped:1,socketed:1});
    assert.equal(after.items.equipped,3);
  }
  if(v===3){
    assert.equal(before.items.socketed,1);
    assert.equal(after.items.socketed,0);
    assert.equal(after.items.bag,5);
    assert.equal(before.upgrades['g:multi'],3);
  }
  const Q=a.profile;
  for(const field of ['lv','xp','kills','deaths','best','tier','done','cur','soul'])assert.deepEqual(Q[field],P[field],field);
  assert.equal(Q.pts+D.paid(Q),D.earned(Q));
  if(v===2){assert.equal(Q.eq.head.c,3);assert.equal(Q.eq.head.mods[0][1],9);assert.equal(count(Q,'multi'),3);assert.equal(Q.rank.basic,4);assert.equal(Q.bar.rmb,null);}
  if(v===3){assert.equal(count(Q,'multi'),5);assert.equal(Q.up['g:multi'],3);assert.equal(Q.bar.rmb,null);assert.equal(Q.bar.r,null);assert.equal(Q.rank.basic,10);}
  if(v===4){assert.ok(Q.ess>1000);assert.equal(Q.at,1);}
  if(v>=5){assert.equal(Q.ess,P.ess);assert.equal(count(Q,'multi'),4);assert.equal(Q.at,0);}
  const w=store.write('ice',Q,a.snapshot);assert.equal(w.status,'ok',w.error);
  assert.equal(db.getItem(k.legacy),raw);
  const now=store.read('ice');assert.equal(now.status,'ok',now.error);
  assert.deepEqual(now.profile,JSON.parse(JSON.stringify(Q)));
  assert.equal(store.write('ice',now.profile,now.snapshot).unchanged,true);
});

test('migration diagnostics stay separate from mutable profiles and v7 storage',()=>{
  D.use('ice');
  const q=S.inspect(JSON.stringify(historicalSave(3)),'ice',prepSave);
  assert.equal(q.status,'legacy',q.error);
  assert.ok(q.migration);
  const snapshot=JSON.stringify(q.migration);
  q.profile.cur.rise++;q.profile.up['g:multi']++;
  assert.equal(JSON.stringify(q.migration),snapshot);
  const raw=S.encode(q.profile,'ice',1,123);
  assert.equal(Object.hasOwn(JSON.parse(JSON.parse(raw).payload),'migration'),false);
  assert.equal(S.inspect(raw,'ice',prepSave).migration,undefined);
  for(const invalid of ['{','{"schema":99}','{"v":6}'])
    assert.equal(S.inspect(invalid,'ice',prepSave).migration,undefined);
});

test('one active press snapshots aim, buffers through a short cooldown and spends once',()=>{
  const G=game(fresh('ice'));G.fx=silentFx();G.enter('camp');G.learn('nova');G.P.bar.q='nova';
  const point={x:4,z:2};G.p.cd.nova=.08;
  assert.ok(G.queueSkill('q',point));point.x=99;
  for(let i=0;i<6;i++)G.tick(1/60);
  assert.deepEqual(G.p.cast.a,{x:4,z:2});
  assert.equal(G.input.pending,null);
  for(let i=0;i<240;i++)G.tick(1/60);
  assert.equal(G.p.castN,1);
});
test('skill buffer expires, newest valid press wins, travel and respec clear it',()=>{
  const G=game(fresh('ice'));G.fx=silentFx();G.enter('camp');G.learn('nova');G.P.bar.q='nova';
  const aim={x:4,z:2};
  G.p.cd.nova=.2;G.queueSkill('q',aim);
  for(let i=0;i<18;i++)G.tick(1/60);
  assert.equal(G.input.pending,null);assert.ok(!G.p.castN);
  G.queueSkill('q',aim);G.queueSkill('q',{x:3,z:1});assert.equal(G.input.pending.x,3);
  G.enter('camp');assert.equal(G.input.pending,null);
  G.queueSkill('q',aim);G.resetTree();assert.equal(G.input.pending,null);
  assert.equal(G.queueSkill('q',aim),false);
});

test('hard walls stop cleave, jab and nova while low scenery passes',async()=>{
  const {Grid}=await import('../game/layout.js');
  for(const id of ['warrior','brawler']){
    const G=game(fresh(id));G.fx=silentFx();G.enter('camp');G.learn('nova');
    G.g=new Grid(12);G.g.a.fill(0);G.p.x=4.9;G.p.z=5.5;
    const m=G.spawn('warrior',6.1,5.5);m.max=m.hp=1e5;
    for(const obstacle of [1,2]){
      G.g.a[G.g.i(5.5,5.5)]=obstacle;
      for(const skill of ['basic','nova']){
        const before=m.hp;G.go(skill,m,Math.PI/2,G.sk[skill]);
        assert.equal(m.hp<before,obstacle===2,id+' '+skill);
      }
    }
  }
});
test('melee auto approach respects manual motion and new danger across its route',()=>{
  const G=game(fresh('warrior'));G.fx=silentFx();G.enter('camp');
  const m=G.spawn('warrior',G.p.x+5,G.p.z);m.awake=true;
  G.input.dx=1;G.auto(1/60);assert.ok(!G.input.go);
  G.input.dx=0;G.auto(1/60);assert.ok(G.input.go?.auto);
  G.tele(G.p.x+2,G.p.z,1,1,45);G.walk(1/60);assert.ok(!G.input.go);
  G.auto(1/60);assert.ok(!G.input.go);
});
test('actual game movement and active skill state match across render rates',async()=>{
  const {makeClock}=await import('../game/clock.js');
  const {buildLayout}=await import('../game/layout.js');
  const run=fps=>{
    D.use('ice');
    const G=new Game(silentFx(),null,fresh('ice'),{seed:42,worldFactory:buildLayout});
    G.enter('camp');G.learn('nova');G.P.auto=false;
    const clock=makeClock();let ticks=0;
    for(let i=0;i<fps*2;i++)clock.advance(1/fps,dt=>{
      if(ticks===20)G.queueSkill('q',{x:5,z:8});
      G.input.dx=ticks<60?1:0;
      G.tick(dt);ticks++;
    });
    assert.equal(ticks,120);assert.equal(G.p.castN,1);
    return [G.p.x,G.p.z,G.p.mana,G.p.cd.nova,G.time];
  };
  assert.deepEqual(run(30),run(60));assert.deepEqual(run(120),run(60));
});
test('active skill lifecycle charges once, emits one release and cancels stale windups',()=>{
  const G=game(fresh('ice'));G.fx=silentFx();G.enter('camp');G.learn('nova');
  const events=[];G.onCastPhase=e=>events.push(e);
  const start=G.p.mana;
  assert.ok(G.cast('nova',{x:2,z:3}));
  assert.equal(G.cast('nova',{x:2,z:3}),false);
  assert.equal(G.p.mana,start-G.sk.nova.cost);
  for(let i=0;i<90;i++)G.tick(1/60);
  assert.deepEqual(events.map(e=>e.phase),['windup','active','recovery','finished']);
  assert.equal(new Set(events.map(e=>e.castId)).size,1);
  assert.ok(Math.abs(events[1].time-G.sk.nova.cast*.42)<=1/60);
  G.p.cd.nova=0;G.cast('nova',{x:2,z:3});
  const spent=G.p.mana;
  G.interrupt(G.p);assert.equal(G.p.mana,spent);
  for(let i=0;i<60;i++)G.tick(1/60);
  assert.deepEqual(events.slice(4).map(e=>e.phase),['windup','cancelled']);
});

function combatPair(champ) {
  const G=game(fresh(champ));G.fx=silentFx();G.enter('camp');G.lv=1;
  const m=G.spawn('warrior',G.p.x,G.p.z+1);
  m.hp=m.max=100000;
  return {G,m};
}
test('ice marks cap, expire independently and shatter once inside sight',async()=>{
  const {G,m}=combatPair('ice');G.learn('nova');
  const other=G.spawn('warrior',m.x+1,m.z);
  other.hp=other.max=100000;
  for(let i=0;i<7;i++)G.hit(m,'basic');
  assert.equal(G.frostMarks(),5);
  G.hit(other,'basic');G.time+=4;
  assert.equal(G.frostMarks(m),0);
  for(let i=0;i<5;i++)G.hit(m,'basic');
  const before=other.hp;
  G.hit(m,'nova');assert.ok(other.hp<before);
  const after=other.hp;
  G.hit(m,'nova');assert.equal(other.hp,after);
  for(let i=0;i<5;i++)G.hit(m,'basic');
  const {Grid}=await import('../game/layout.js');
  G.g=new Grid(12);G.g.a.fill(0);G.g.a[G.g.i(5.5,5.5)]=1;
  m.x=4.9;other.x=6.1;m.z=other.z=5.5;G.hit(m,'nova');assert.equal(other.hp,after);
  G.enter('camp');assert.equal(G.frostMarks(),0);
});
test('guard requires facing and stamina, parry protects once and grants one riposte',()=>{
  const {G,m}=combatPair('warrior'),p=G.p;
  G.learn('shield');p.ang=0;p.inv=0;
  G.go('shield',m,0,G.sk.shield);
  const life=p.life;
  m.z=p.z-1;assert.equal(G.block(m),0);
  m.z=p.z+1;m.unblockable=true;assert.equal(G.block(m),0);
  m.unblockable=false;G.hurt(10,false,m);
  assert.equal(p.life,life);assert.equal(p.guardMeter,85);
  assert.equal(G.block(m),.6);assert.equal(p.guardMeter,60);
  assert.ok(p.riposteUntil>G.time);
  G.hit(m,'basic');G.hit(m,'basic');
  assert.equal(G.texts.filter(x=>x.t==='Phản công').length,1);
  p.guardMeter=10;assert.equal(G.block(m),0);
  p.shield=0;G.tick(.05);assert.equal(p.guardMeter,11);
});
test('guard window ends at 150ms and travel clears riposte',()=>{
  const {G,m}=combatPair('warrior'),p=G.p;
  G.learn('shield');p.ang=0;
  G.go('shield',m,0,G.sk.shield);G.time+=.15;
  assert.equal(G.block(m),.6);
  G.go('shield',m,0,G.sk.shield);G.time+=.149;
  assert.equal(G.block(m),1);G.enter('camp');
  assert.equal(p.riposteUntil,0);
});
test('camp practice is seeded, does not save or change live state and covers all classes',async()=>{
  const {practice}=await import('../game/practice.js');
  for(const id of ['ice','warrior','fire','brawler','archer']){
    const G=game(fresh(id));G.fx=silentFx();G.enter('camp');G.P.auto=false;
    G.save=()=>assert.fail('practice must never save');
    const snapshot=()=>JSON.stringify([G.P,G.p,G.time,G.mobs,gameplayRngState(G.random)]);
    const before=snapshot();
    for(const seed of [17,42,91]){
      const r=practice(G,15,seed);
      assert.ok(r.hits>0 && r.casts>0 && r.dps>0 && r.opening>0,id);
      assert.equal(r.dps,(r.direct+r.secondary)/15);
      if(seed===42)assert.deepEqual(practice(G,15,seed),r);
    }
    assert.equal(snapshot(),before);
    assert.throws(()=>practice(G,600));
  }
});

test('walls stop storm placement, hostile melee, blast and fire splashes',async()=>{
  const {Grid}=await import('../game/layout.js');
  for(const wall of [1,2]){
    const {G,m}=combatPair('ice');G.g=new Grid(12);G.g.a.fill(0);
    G.g.a[G.g.i(5.5,5.5)]=wall;
    G.p.x=4.9;m.x=6.1;m.z=G.p.z=5.5;
    G.learn('storm');G.go('storm',m,Math.PI/2,G.sk.storm);
    assert.equal(G.areas[0].x<5,wall===1);
    let hits=0;G.harm=()=>hits++;
    m.ang=-Math.PI/2;G.strike(m,2);G.blast(m.x,m.z,3,10,false);
    assert.equal(hits,wall===1?0:2);
    const q=G.spawn('warrior',4.9,5.5);q.hp=q.max=10000;
    G.mar(m,D.CHAMPS.fire,10,1,100000);
    assert.equal(q.hp<q.max,wall===2);
  }
});
test('boss break replaces freeze, lasts 3s and resists new buildup for another 12s',()=>{
  const {G,m}=combatPair('ice');m.boss=1;G.learn('nova');
  for(let i=0;i<5;i++)G.hit(m,'basic');
  G.hit(m,'nova');assert.ok(m.stagger>=.4 && m.stagger<1);
  G.mar(m,D.CH,m.max*.7,1,1);
  assert.ok(!m.frz);assert.equal(m.brokenUntil,3);
  G.time=3;G.stagger(m,1);assert.equal(m.stagger,0);
  G.time=14.99;G.stagger(m,1);assert.equal(m.brokenUntil,3);
  G.time=15;G.stagger(m,1);assert.equal(m.brokenUntil,18);
});
test('brute warns for four or seven impacts at the half health boundary, break cancels both',()=>{
  for(const [ratio,count] of [[.5,4],[.499,7]]){
    const {G}=combatPair('ice');
    const m=G.spawn('brute',G.p.x+2,G.p.z,{boss:1,rar:3});
    m.hp=m.max*ratio;m.bi=2;
    assert.equal(G.bossMove(m,2),true);
    assert.equal(G.texts.at(-1).t,'Địa chấn ×'+count);
    const pending=G.later.filter(a=>a.action?.owner===m);
    assert.equal(pending.length,count);
    pending[0].f();
    assert.equal(G.areas.length,1);
    assert.equal(G.areas[0].l,1);
    G.stagger(m,1);
    assert.equal(G.later.length,0);assert.equal(G.areas.length,0);
  }
});

test('class impact cues fire once at the actual hit or block, never on a failed guard',()=>{
  for(const id of ['ice','warrior']){
    const {G,m}=combatPair(id), events=[];
    G.fx=new Proxy({impact:(kind,x,z)=>events.push([kind,x,z,G.time])},
      {get:(o,k)=>o[k]??(()=>{})});
    if(id==='ice'){
      G.learn('nova');
      for(let i=0;i<5;i++)G.hit(m,'basic');
      assert.deepEqual(events,[]);
      G.time=1;G.hit(m,'nova');G.hit(m,'nova');
      assert.deepEqual(events,[['shatter',m.x,m.z,1]]);
    }else{
      G.learn('shield');G.go('shield',m,0,G.sk.shield);
      G.p.ang=Math.PI;G.block(m);assert.deepEqual(events,[]);
      G.p.ang=0;G.time=.1;G.block(m);G.block(m);
      G.time=.4;G.hit(m,'basic');G.hit(m,'basic');
      assert.deepEqual(events,[['parry',G.p.x,G.p.z,.1],['riposte',m.x,m.z,.4]]);
    }
  }
});

test('telegraph follows simulation time and releases its visual before impact exactly once',()=>{
  const {G}=combatPair('ice');
  const events=[],visual={token:31};
  G.fx={ring:()=>visual,
    syncRing:(o,token,time)=>events.push([o,token,time]),
    cancelRing:(o,token)=>events.push([o,token,'release'])};
  G.blast=()=>events.push('impact');
  G.tele(2,2,1,.5,12);
  G.ground(.125);G.ground(.375);G.ground(.5);
  assert.deepEqual(events,[[visual,31,.375],[visual,31,'release'],'impact']);
});

test('active clip follows simulation through repeated and skipped renders',async()=>{
  const {sampleCast}=await import('../game/cast-timing.js');
  const {makeClock}=await import('../game/clock.js');
  for(const fps of [30,60,120]){
    const G=game(fresh('ice'));G.fx=silentFx();G.enter('camp');G.learn('nova');G.P.auto=false;
    const clock=makeClock(), action={getClip:()=>({duration:1.75})};
    G.p.sw=.2;G.p.cd.nova=1;
    assert.equal(G.cast('nova',{x:2,z:3}),false);
    assert.equal(G.p.sw,.2);
    G.p.cd.nova=0;
    assert.ok(G.cast('nova',{x:2,z:3}));
    assert.equal(G.p.sw,0);
    let seen=false;
    for(let i=0;i<fps && G.p.cast;i++){
      clock.advance(1/fps,dt=>G.tick(dt));
      const c=G.p.cast;
      if(!c)break;
      sampleCast(action,c);
      assert.equal(action.paused,true);
      assert.ok(Math.abs(action.time/1.75-c.t/c.d)<1e-8);
      assert.equal(c.fired,c.t>=.42*c.d);
      seen ||= c.fired;
    }
    assert.ok(seen);
  }
});

test('queued cast observer records only a successful buffered start',()=>{
  const G=game(fresh('ice'));G.fx=silentFx();G.enter('camp');G.learn('nova');G.P.auto=false;
  const starts=[],aim={x:3,z:2};
  G.onQueuedCast=q=>starts.push(q);
  G.p.mana=0;
  assert.ok(G.queueSkill('q',aim));G.resolveSkill();
  assert.equal(starts.length,0);
  G.p.mana=G.s.maxMana;G.p.cd.nova=.04;
  G.queueSkill('q',aim);
  const request=G.input.pending;
  G.tick(1/60);
  assert.equal(starts.length,0);
  for(let i=0;i<5;i++)G.tick(1/60);
  assert.equal(starts.length,1);
  assert.equal(starts[0],request);
});

test('all class skill calculations and guard rules survive interleaved selections',()=>{
  const initial=D.champ;
  try{
    const heroes=Object.keys(D.CHAMPS);
    for(const hero of heroes){
      const G=game(fresh(hero)),P=G.P;
      for(const id of Object.keys(D.SKILLS))G.learn(id);
      const snapshot=()=>{
        const s=D.stats(P);
        return structuredClone([G.guard(),D.attack(P,s),...Object.keys(D.SKILLS).map(id=>D.skillStats(P,s,id))]);
      };
      const expected=snapshot();
      for(const other of heroes){
        D.use(other);
        assert.deepEqual(snapshot(),expected,hero+' after '+other);
      }
    }
  }finally{D.use(initial);}
});

test('champion definitions and nested skill overrides are immutable',()=>{
  for(const hero of Object.keys(D.CHAMPS)){
    const book=D.skillsOf(hero);
    assert.deepEqual(Object.keys(book),Object.keys(D.SKILLS));
    assert.ok(Object.isFrozen(book) && Object.isFrozen(D.CHAMPS[hero].skills));
    for(const skill of Object.values(book)){
      assert.ok(Object.isFrozen(skill) && Object.isFrozen(skill.tags));
      assert.ok(skill.cast>0 && skill.cost>=0 && skill.dmg>=0);
    }
  }
  assert.throws(()=>{D.skillsOf('warrior').shield.guard.dr=1;},TypeError);
  assert.throws(()=>D.skillsOf('ice').basic.tags.push('area'),TypeError);
});
