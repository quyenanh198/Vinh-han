import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import * as D from '../game/data.js';

// Only browser-only dependencies are replaced. The actual Game and rules run.
const gameURL = new URL('../game/game.js', import.meta.url).href;
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL === gameURL && specifier === './sfx.js')
      return { url: 'data:text/javascript,export const play=()=>{}', shortCircuit: true };
    if (context.parentURL === gameURL && specifier === './world.js')
      return { url: 'data:text/javascript,export function build(){throw new Error("World not available in socket tests")}', shortCircuit: true };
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
  const old = Math.random;
  try {
    Math.random = () => .1; G.fire('nova', {x:0,z:1});
    assert.equal(G.later.length, 4);
    G.later = [];
    Math.random = () => .9; G.fire('nova', {x:0,z:1});
    assert.equal(G.later.length, 3);
  } finally { Math.random = old; }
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
