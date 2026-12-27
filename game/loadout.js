// Three saved builds per champion. A build stores choices (ranks, mastery, keys, gems and gear by kind), never the items themselves.
import * as D from './data.js';
import { validMast, freshMast } from './mastery.js';
export const SLOTS = 3;
const own = Object.hasOwn;
export function capture(P, name) {
  return { n: String(name || 'Bộ').replace(/[<>&"']/gu, '').slice(0, 24) || 'Bộ', rank: { ...P.rank }, mast: structuredClone(P.mast || freshMast()), bar: { ...P.bar },
    gems: Object.fromEntries(Object.entries(P.gems).map(([id, g]) => [id, g.sup.map(u => u ? u.k : null)])), eq: Object.fromEntries(D.EQ.map(s => [s, P.eq[s] ? D.key(P.eq[s]) : null])) };
}
export function validLoads(loads, champ, lv) {
  if (loads === undefined) return true;
  if (!Array.isArray(loads) || loads.length > SLOTS) return false;
  const text = v => typeof v === 'string' && v.length <= 512 && !/[<>&"']/u.test(v), obj = v => v && typeof v === 'object' && !Array.isArray(v);
  return loads.every(L => L === null || obj(L) && text(L.n) && obj(L.rank) && L.rank.basic >= 1 && Object.entries(L.rank).every(([id, r]) => own(D.TREE, id) && Number.isSafeInteger(r) && r >= 0 && r <= D.TREE[id].max)
    && validMast(L.mast, champ, lv) && obj(L.bar) && Object.entries(L.bar).every(([s, id]) => D.SLOTS.some(q => q[0] === s) && (id === null || own(D.SKILLS, id)))
    && obj(L.gems) && Object.entries(L.gems).every(([id, a]) => own(D.SKILLS, id) && Array.isArray(a) && a.length <= 3 && a.every(k => k === null || own(D.SUP, k)))
    && obj(L.eq) && Object.entries(L.eq).every(([s, k]) => D.EQ.includes(s) && (k === null || text(k))));
}
// Points the ranks of a build cost, or a reason why the tree could not have grown that way.
export function rankProblem(P, rank) {
  const Q = { ...P, rank: { basic: 1 }, pts: P.pts + D.paid(P) }, want = Object.entries(rank).filter(([, r]) => r > 0);
  for (let moved = true; moved;) {
    moved = false;
    for (const [id, r] of want) while ((Q.rank[id] || 0) < r) { if (D.block(Q, id)) break; Q.pts -= D.costOf(id, Q.rank[id] || 0); Q.rank[id] = (Q.rank[id] || 0) + 1; moved = true; }
  }
  return want.every(([id, r]) => Q.rank[id] === r) ? { pts: Q.pts } : { why: 'Chưa đủ cấp hoặc điểm cho bộ này' };
}
// Changes P only after every check passed. Returns { missing } with the names of gear or gems that are no longer owned.
export function apply(P, L) {
  if (!L || !validLoads([L], P.champ, P.lv)) return { why: 'Bộ này không dùng được' };
  const plan = rankProblem(P, L.rank); if (plan.why) return plan;
  for (const g of Object.values(P.gems)) for (const u of g.sup) if (u) D.put(P, u);
  P.rank = { ...L.rank }; P.pts = plan.pts; P.mast = structuredClone(L.mast);
  P.gems = {}; for (const id in P.rank) if (P.rank[id] && D.TREE[id].sk) P.gems[id] = { sup: [] };
  for (const s in P.bar) P.bar[s] = L.bar[s] && P.gems[L.bar[s]] ? L.bar[s] : null; P.bar.lmb = 'basic';
  const missing = [];
  for (const [id, kinds] of Object.entries(L.gems)) kinds.forEach((k, i) => {
    if (!k || !P.gems[id] || i >= D.socketCount(P, id) || !D.fits(k, id, P.champ) || P.gems[id].sup.some(u => u?.k === k)) return;
    const have = P.bag.find(q => q.t === 'gem' && q.k === k); if (!have) { missing.push(D.SUP[k].n); return; }
    if (have.c > 1) { have.c--; P.gems[id].sup[i] = { ...have, id: D.newId(), c: 1 }; } else { P.bag = P.bag.filter(q => q !== have); P.gems[id].sup[i] = have; }
  });
  for (const g of Object.values(P.gems)) for (let i = 0; i < g.sup.length; i++) g.sup[i] ||= null;
  for (const s of D.EQ) {
    const want = L.eq[s], now = P.eq[s]; if ((now ? D.key(now) : null) === want) continue;
    if (want === null) { if (now) { P.eq[s] = null; D.put(P, now); } continue; }
    const it = P.bag.find(q => q.t === 'gear' && D.key(q) === want && D.slotOf(s) === q.slot); if (!it) { missing.push(want.split(':')[1]); continue; }
    P.bag = P.bag.filter(q => q !== it); P.eq[s] = it; if (now) D.put(P, now);
  }
  return { missing };
}
