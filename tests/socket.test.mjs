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
