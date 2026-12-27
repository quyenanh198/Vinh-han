// The class resource: what builds it, what spends it, when it is lost. docs/CLASS_RESOURCES.md holds the same table in words.
// Runtime state only (player.res and marks on monsters). Nothing here is saved.
export const RESOURCE = Object.freeze({
  ice:     Object.freeze({ id: 'frost', n: 'Dấu băng', max: 5, spender: 'nova' }),
  fire:    Object.freeze({ id: 'heat',  n: 'Nhiệt',    max: 100, spender: null, gain: 22, basic: 3, cool: 10, hot: 70, hotBonus: .15, vent: Object.freeze({ blink: 25, shield: 40 }), lockCool: 20, reopen: 40, stacks: 5, stackTime: 4, perStack: .12 }),
  archer:  Object.freeze({ id: 'focus', n: 'Tập trung', max: 100, spender: 'spikes', still: 22, moving: 12, payoff: .8 }),
  warrior: Object.freeze({ id: 'guard', n: 'Thủ lực', max: 100, spender: 'shield' }),
  brawler: Object.freeze({ id: 'combo', n: 'Chuỗi đòn', max: 5, spender: 'nova', keep: 4, perStack: .14, heal: .01 }),
});
export const resourceOf = champ => RESOURCE[champ] || RESOURCE.ice;
export const freshResource = () => ({ v: 0, lock: false, until: 0 });
export function resetResource(G) { G.p.res = freshResource(); G.p.boosts = {}; }

// How much stronger the payoff of the class is (nodes of a mastery add to it).
const payoff = G => 1 + (G.s.sig || 0) / 100;

// A damaging fire skill cannot start while overheated. Every other class always casts, only without the bonus.
export const blocked = (G, id) => G.P.champ === 'fire' && G.p.res.lock && G.skills[id].dmg > 0 && id !== 'basic';

// Runs once when a cast is released. The bonus is fixed here so that echoes and later ticks of the same cast agree.
export function onRelease(G, id) {
  const p = G.p, r = p.res, d = resourceOf(G.P.champ), cap = G.capstone;
  let k = 1;
  if (d.id === 'heat') {
    if (d.vent[id]) { r.v = Math.max(0, r.v - d.vent[id]); if (r.lock && r.v <= d.reopen) r.lock = false; }
    else if (G.skills[id].dmg) {
      if (r.v >= d.hot) k += d.hotBonus * payoff(G);
      r.v = Math.min(d.max, r.v + d.gain * (cap === 'f_sky' ? .75 : 1));
      if (r.v >= d.max) { r.lock = true; G.say(p.x, 2.1, p.z, 'Quá nhiệt!', '#ff8a4a', 1.1, 1.2); }
    }
  }
  if (d.id === 'focus' && id === d.spender) {
    k += d.payoff * r.v / d.max * payoff(G);
    p.sure = cap === 'a_true' && r.v >= d.max;
    r.v = 0;
  }
  if (d.id === 'combo' && id === d.spender && r.v) {
    k += d.perStack * r.v * payoff(G);
    if (cap === 'w_break' && r.v >= d.max) k += .4;
    const heal = d.heal * r.v * (cap === 'w_blood' ? 3 : 1);
    p.life = Math.min(G.s.maxLife, p.life + G.s.maxLife * heal);
    if (r.v >= d.max) G.say(p.x, 2.1, p.z, 'Dứt điểm!', '#ffc64b', 1.1, 1);
    r.v = 0;
  }
  p.boosts[id] = k;
}
export function onBasicCast(G) {
  const d = resourceOf(G.P.champ), r = G.p.res;
  if (d.id === 'heat' && !r.lock) r.v = Math.min(d.max - 1, r.v + d.basic);      // the basic attack alone never overheats
}
// Once per swing that touched something, however many monsters it touched.
export function onCombo(G) {
  const d = resourceOf(G.P.champ), r = G.p.res;
  if (d.id !== 'combo') return;
  r.v = Math.min(d.max, r.v + 1); r.until = G.time + d.keep;
}
export const ignited = (G, m) => m.ignUntil > G.time ? m.ign || 0 : 0;
export function addIgnite(G, m, n) {
  const d = RESOURCE.fire;
  m.ign = Math.min(d.stacks, ignited(G, m) + n); m.ignUntil = G.time + d.stackTime;
}
// Damage of one hit after the class rules. The frost marks and the guard keep their own code in game.js.
export function onHit(G, m, id, dmg) {
  const p = G.p;
  dmg *= p.boosts?.[id] || 1;
  if (G.P.champ !== 'fire') return dmg;
  const d = RESOURCE.fire;
  if (id === 'basic') addIgnite(G, m, 1);
  else if (id === 'nova') {
    const n = ignited(G, m);
    if (n) {
      dmg *= 1 + d.perStack * n * payoff(G) * (G.capstone === 'f_sky' ? 1.5 : 1);
      m.ign = 0;
      if (n >= d.stacks) { G.say(m.x, 2 * m.s, m.z, 'Bùng nổ', '#ffb15c'); G.fx.impact?.('combust', m.x, m.z, 0); }
      if (G.capstone === 'f_volcano') for (const q of G.mobs) if (q !== m && !q.dead && Math.hypot(q.x - m.x, q.z - m.z) < 2.5 + q.r) addIgnite(G, q, 2);
    }
  }
  return dmg;
}
export function tickResource(G, dt) {
  const p = G.p, d = resourceOf(G.P.champ), r = p.res;
  if (d.id === 'heat') { r.v = Math.max(0, r.v - (r.lock ? d.lockCool : d.cool) * dt); if (r.lock && r.v <= d.reopen) r.lock = false; }
  if (d.id === 'focus') r.v = Math.max(0, Math.min(d.max, r.v + (p.move < .5 ? d.still : -d.moving) * dt));
  if (d.id === 'combo' && r.v && G.time > r.until) r.v = 0;
}
// What the HUD shows. The state is a word as well as a colour.
export function resourceView(G) {
  const d = resourceOf(G.P.champ), p = G.p, r = p.res;
  const v = d.id === 'frost' ? G.frostMarks() : d.id === 'guard' ? p.guardMeter ?? 100 : r.v;
  const ready = d.id === 'heat' ? v >= d.hot : d.id === 'guard' ? v >= 25 : v >= d.max;
  const state = d.id === 'heat' && r.lock ? 'locked' : v <= 0 ? 'empty' : ready ? 'ready' : 'part';
  const word = { frost: { ready: 'dùng Vòng Sương' }, heat: { ready: 'Nóng, chiêu mạnh thêm', locked: 'quá nhiệt, chờ nguội' }, focus: { ready: 'dùng Tên Xuyên Phá' }, guard: { empty: 'cạn', part: 'yếu', ready: '' }, combo: { ready: 'dùng Đấm Đất' } }[d.id][state] || '';
  return { id: d.id, n: d.n, v, max: d.max, pips: d.max <= 5, state, word };
}
