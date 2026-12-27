// Fight design as data: enemy roles, boss phases, map modifiers, boons and run goals. No DOM, no drawing.
import * as D from './data.js';
export const GOAL = 20;                     // clearing this wave wins the run; going on is a choice
export const DRAFTS = [5, 10, 15];
export const TOKENS = { melee: 6, ranged: 4 }; // how many common monsters may attack one target at the same moment
export const ROLES = Object.freeze({
  shield:  { k: 'warrior', n: 'Cầm Khiên', d: 'Đỡ nửa sát thương từ phía trước. Đánh từ sau lưng hoặc lúc nó vừa ra đòn.', front: .5 },
  captain: { k: 'archer',  n: 'Đội Trưởng', d: 'Vạch đường bắn trước, tên bay sau. Bước ngang để tránh.', aim: .9 },
  mender:  { k: 'wraith',  n: 'Tế Sư', d: 'Hồi máu cho quái đứng gần. Hạ trước.', every: 5, heal: .12, max: 3, r: 7 },
});
const BAD = [['Nhanh Nhẹn', 'Hung Bạo'], ['Hồi Sinh', 'Bọc Thép'], ['Khổng Lồ', 'Hồi Sinh']];      // pairs that leave no fair answer
export function fairAffixes(list, n) {
  const out = []; for (const a of list) { if (out.length >= n) break; if (!out.some(b => BAD.some(p => p.includes(a.n) && p.includes(b.n)))) out.push(a); } return out;
}
export function pickRole(k, rar, R, depth) {      // depth: world tier, or the wave divided by four
  const id = Object.keys(ROLES).find(r => ROLES[r].k === k); if (!id || depth < 1) return null;
  return R() < Math.min(.45, (rar ? .3 : .06) + depth * .02) ? id : null;
}
export const PHASES = Object.freeze({ brute: [.6], king: [.65, .3], wraith: [.65, .35] });
export const phaseOf = (k, share) => (PHASES[k] || []).filter(q => share <= q).length;

// Chosen at the camp for the next trip into one of the three zones. Points decide the reward.
export const MODS = Object.freeze({
  armour: { n: 'Giáp Dày', d: 'Quái hiếm giảm 40% sát thương nhận', pts: 2, not: ['regen'] },
  swift:  { n: 'Bước Gấp', d: 'Quỷ Ăn Xác nhanh hơn 25%', pts: 2, not: ['crowd'] },
  crowd:  { n: 'Đông Đúc', d: 'Mỗi bầy thêm 2 quái', pts: 2, not: ['swift'] },
  chill:  { n: 'Đất Lạnh', d: 'Bạn đi chậm hơn 10%', pts: 1, not: [], m: { ms: -10 } },
  dry:    { n: 'Khô Mana', d: 'Hồi mana giảm 50', pts: 1, not: [], m: { mr: -50 } },
  boom:   { n: 'Xác Nổ', d: 'Quái hiếm nổ khi chết', pts: 2, not: [] },
  regen:  { n: 'Lành Nhanh', d: 'Quái hiếm hồi 2,5% máu mỗi giây', pts: 2, not: ['armour'] },
  lord:   { n: 'Trùm Mạnh', d: 'Trùm thêm 50% máu và 15% sát thương', pts: 3, not: [] },
});
export const MODS_MAX = 3;
export function validMods(L) {
  return Array.isArray(L) && L.length <= MODS_MAX && new Set(L).size === L.length && L.every(id => Object.hasOwn(MODS, id) && !MODS[id].not.some(q => L.includes(q)));
}
export const modPoints = L => L.reduce((n, id) => n + MODS[id].pts, 0);
export const modReward = L => { const n = modPoints(L); return { mf: n * 20, xp: n * 6, gem: n >= 5 ? 1 : 0 }; };

// Picked after waves 5, 10 and 15. They last until the run ends.
export const BOONS = Object.freeze({
  might:  { n: 'Lưỡi Mài', d: '+25% sát thương', max: 3, m: { dmg: 25 } },
  haste:  { n: 'Tay Gió', d: '+15% tốc độ đánh', max: 2, m: { cs: 15 } },
  hide:   { n: 'Da Trâu', d: '+20% máu, hồi thêm 3 máu mỗi giây', max: 3, m: { lifeP: 20, lr: 3 } },
  eye:    { n: 'Mắt Sáng', d: '+6 chí mạng, +25% sát thương chí mạng', max: 2, m: { crit: 6, cm: 25 } },
  reach:  { n: 'Tầm Rộng', d: '+20% vùng ảnh hưởng', max: 2, m: { aoe: 20 } },
  sign:   { n: 'Sở Trường', d: '+30% sức mạnh đòn đặc trưng', max: 2, m: { sig: 30 } },
  spring: { n: 'Suối Mana', d: '+60 hồi mana, chiêu hồi nhanh hơn 10%', max: 2, m: { mr: 60, cdr: 10 } },
  greed:  { n: 'Đánh Cược', d: 'Đồ rơi tốt hơn 100%, quái thêm 15% máu', max: 2, m: { mf: 100 }, risk: 1 },
  team:   { n: 'Chung Lửa', d: 'Đồng đội mạnh hơn 25%', max: 3, siege: 1 },
  wall:   { n: 'Vách Than', d: 'Ngọn lửa hồi 40% và nhận ít hơn 15% sát thương', max: 3, siege: 1 },
  tithe:  { n: 'Thuế Quái', d: '+30% vàng từ quái', max: 2, siege: 1 },
  mud:    { n: 'Đường Lầy', d: 'Quái đi chậm hơn 12%', max: 2, siege: 1 },
});
export function offers(R, have, siege) {      // three different ones that still do something; a siege always shows one for the team
  const open = Object.keys(BOONS).filter(id => (have[id] || 0) < BOONS[id].max && (siege || !BOONS[id].siege)), out = [];
  if (siege) { const t = open.filter(id => BOONS[id].siege); if (t.length) out.push(R.pick(t)); }
  while (out.length < 3) { const rest = open.filter(id => !out.includes(id)); if (!rest.length) break; out.push(R.pick(rest)); }
  return out;
}
export function runStats(boons, mods) {      // everything the current trip adds to the hero
  const s = {}; for (const [id, n] of Object.entries(boons)) for (const k in BOONS[id].m || {}) s[k] = (s[k] || 0) + BOONS[id].m[k] * n;
  for (const id of mods) for (const k in MODS[id].m || {}) s[k] = (s[k] || 0) + MODS[id].m[k]; if (mods.length) s.mf = (s.mf || 0) + modReward(mods).mf; return s;
}
const share = (q, a, b) => q < a ? 2 : q < a + b ? 1 : 0;
export const rarityOf = (q, n) => share(q, Math.min(.12, .018 + n * .004), Math.min(.35, .07 + n * .01));      // never more than about half of a wave
export function endlessWave(n, pool, R, PRE, shuffle) {
  const q = [], kinds = pool.filter(k => (k !== 'wraith' || n > 2) && (k !== 'brute' || n > 3));
  for (let i = 0, c = Math.min(110, 8 + n * 4); i < c; i++) { const rar = rarityOf(R(), n), k = R.pick(kinds) === 'brute' && R() < .6 ? 'ghoul' : R.pick(kinds); q.push({ k, rar, role: pickRole(k, rar, R, n / 4), pre: rar ? fairAffixes(shuffle(PRE, R), rar) : [] }); }
  if (n % 5 === 0) q.push(n % 10 ? { k: 'brute', body: 'digger', rar: 3, boss: 1, hp: 4.5, dmg: 1, s: 1.5, name: 'Kẻ Săn Đuổi' } : { k: 'king', rar: 3, boss: 1, hp: 1.1, dmg: 1, s: 1, name: 'Vua Hài Cốt' });
  return { n, q };
}
export const siegeHp = n => (1 + .09 * (Math.min(n, GOAL) - 1)) * 1.05 ** Math.max(0, n - GOAL);
const LEAN = [['warrior', 'ghoul'], ['archer', 'wraith'], ['brute', 'warrior']];      // what each road tends to bring; it rotates every five waves
export function siegeWave(n, pool, R, PRE, shuffle) {
  const q = [], hk = siegeHp(n), open = n < 3 ? 1 : n < 6 ? 2 : 3, kinds = pool.filter(k => (k !== 'archer' || n > 1) && (k !== 'wraith' || n > 3) && (k !== 'brute' || n > 4));
  for (let i = 0, c = Math.min(100, 10 + n * 3); i < c; i++) {
    const gate = i % open, lean = LEAN[(gate + Math.floor((n - 1) / 5)) % 3].filter(k => kinds.includes(k)), k = lean.length && R() < .55 ? R.pick(lean) : R.pick(kinds), rar = rarityOf(R(), n - 1);
    q.push({ k, rar, hk, gate, role: pickRole(k, rar, R, n / 4), pre: rar ? fairAffixes(shuffle(PRE, R), rar) : [] });
  }
  if (n % 5 === 0) q.push(n % 10 ? { k: 'brute', body: 'digger', rar: 3, boss: 1, hk, gate: n / 5 | 0, hp: 5, dmg: 1, s: 1.5, name: 'Kẻ Phá Thành' } : { k: 'king', rar: 3, boss: 1, hk, gate: n / 5 | 0, hp: 1.3, dmg: 1, s: 1, name: 'Vua Hài Cốt' });
  return { n, q, open };
}
export function forecast(plan, gates = 3) {      // what the player may know before the wave starts
  return Array.from({ length: gates }, (_, g) => {
    const L = plan.q.filter(o => (o.gate ?? 0) % gates === g), kinds = {}; for (const o of L) if (!o.boss) kinds[o.k] = (kinds[o.k] || 0) + 1;
    return { gate: g, total: L.length, elite: L.filter(o => o.rar === 2).length, boss: L.find(o => o.boss)?.name || '', kinds: Object.entries(kinds).sort((a, b) => b[1] - a[1]).map(([k, c]) => ({ k, n: D.MOBS[k].n, c })) };
  });
}
