// The siege: monsters walk three roads to the fire, all five champions hold them off. Mixed into Game.prototype.
import * as D from './data.js';
import * as En from './encounter.js';
import { play } from './sfx.js';
import { shuffled } from './random.js';
const hyp = Math.hypot, TAU = Math.PI * 2;
const ang = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
const turn = (a, b, t) => a + ang(b - a) * Math.min(1, t);
// Base strength against a common monster of the same level, and what rank 3 and rank 6 bring.
export const TEAM = Object.freeze({
  ice:     { n: 'Làm chậm', pow: .8, life: .9, r3: 'Làm chậm mạnh hơn', r6: 'Đòn đánh trúng thêm 2 quái gần' },
  fire:    { n: 'Diệt bầy', pow: .85, life: .85, r3: 'Vụ nổ rộng hơn 40%', r6: 'Để lại vết cháy lâu hơn' },
  archer:  { n: 'Săn quái hiếm', pow: 1, life: .8, r3: '+60% sát thương lên quái hiếm và trùm', r6: 'Tên xuyên 2 mục tiêu' },
  warrior: { n: 'Chặn đường', pow: .8, life: 2.2, r3: 'Kéo quái từ xa hơn', r6: 'Nhận ít hơn 30% sát thương' },
  brawler: { n: 'Phá thế', pow: 1.05, life: 1.6, r3: 'Đòn đánh dễ gây choáng', r6: '+40% sát thương lên quái bị choáng' },
});
export const STANCES = Object.freeze({ hold: 'Giữ chỗ', elite: 'Săn quái hiếm', core: 'Giữ lửa', follow: 'Theo bạn' });
export const RANK_MAX = 8, FORT_MAX = 5;
export const siegeMethods = {
  muster() {
    const W = this.W, [x, z] = W.core; this.core = { x, z, r: 1.5, lv: 1, fort: 0, fixed: 0 }; this.core.max = this.core.life = 8 * D.mobDmg(this.lv) * 170; this.cf = W.cf;
    this.wave = { def: 1, n: 0, t: 12, q: [], on: false, gold: 70, spent: 0, lv0: this.lv, log: { gates: [0, 0, 0].map(() => ({ kills: 0, leak: 0 })), team: {}, falls: 0, core: 0 } }; const L = this.levels?.() || {};
    this.team = Object.keys(D.CHAMPS).filter(k => k !== this.P.champ).map((k, i) => { const C = D.CHAMPS[k], h = W.pads[i]; return { champ: k, C: { ...C, tough: 1 }, stance: 'hold', stT: 0, x: h[0], z: h[1], home: [...h], pad: [...h], ang: Math.PI * 1.25, lv: 1, own: L[k] || 0, life: 1, max: 1, at: this.random.encounter.r(0, 1), sw: 0, swd: .5, castN: 0, move: 0, r: .4, dead: 0 }; }); for (const a of this.team) { this.rate(a); a.life = a.max; this.wave.log.team[a.champ] = 0; }
    this.wave.next = this.planSiege(1);
  },
  planSiege(n) { return En.siegeWave(n, this.z.mobs, this.random.encounter, D.PRE, shuffled); },
  // Strength comes from the level of the siege and the rank bought here. A champion you trained yourself adds at most 15%.
  rate(a) {
    const T = TEAM[a.champ], q = a.max || 1, own = 1 + .15 * Math.min(1, a.own / Math.max(10, this.P.lv)), boon = 1 + .25 * (this.boons.team || 0);
    a.max = 8 * D.mobDmg(this.lv) * 26 * T.life * (1 + .22 * (a.lv - 1)) * own; if (a.life) a.life *= a.max / q;
    a.pow = D.MOBS.warrior.hp * D.mobHp(this.lv) / 1.9 * T.pow * (1 + .42 * (a.lv - 1)) * own * boon; a.C.tough = a.champ === 'warrior' && a.lv >= 6 ? .7 : 1;
  },
  price(a) { return Math.round(a === this.core ? 60 * (1 + a.fixed) ** 1.15 : 45 * a.lv ** 1.35); },
  fortPrice() { return Math.round(80 * 1.5 ** this.core.fort); },
  pay(c) { const w = this.wave; if (!w?.def || w.over) return false; if (w.gold < c) { this.ui?.warn('Chưa đủ vàng'); play('no'); return false; } w.gold -= c; w.spent += c; return true; },
  train(a) {      // an ally gains a rank; the fire is repaired
    const w = this.wave; if (!w?.def || w.over || a !== this.core && !this.team.includes(a)) return false;
    if (a === this.core) { if (a.life >= a.max * .995) { this.ui?.warn('Ngọn lửa còn nguyên vẹn'); play('no'); return false; } if (!this.pay(this.price(a))) return false; a.fixed++; a.lv++; a.life = Math.min(a.max, a.life + a.max * .3); this.fx.burst(a.x, 1, a.z, 40, 4, .9, .5, [1.5, .7, .2]); }
    else { if (a.lv >= RANK_MAX) { this.ui?.warn('Đã đạt bậc cao nhất'); play('no'); return false; } if (!this.pay(this.price(a))) return false; a.lv++; this.rate(a); a.life = a.max; this.fx.ring(a.x, a.z, 2.4, .6, a.C.c); this.fx.burst(a.x, .6, a.z, 26, 3, .8, .3, a.C.c); }
    play('level'); return true;
  },
  fortify() {
    const C = this.core; if (!C || C.fort >= FORT_MAX) { this.ui?.warn('Đã gia cố hết mức'); play('no'); return false; }
    if (!this.pay(this.fortPrice())) return false; C.fort++; C.max *= 1.15; C.life *= 1.15; this.fx.ring(C.x, C.z, 3, .7, [1.5, .7, .2]); play('level'); return true;
  },
  stance(a, id) { if (!this.team.includes(a) || !Object.hasOwn(STANCES, id) || a.stance === id || a.stT > 0) return false; a.stance = id; a.stT = 2; a.tg = a.go = null; if (id !== 'follow') a.home = id === 'core' ? this.g.near(this.core.x + (a.pad[0] - this.core.x) * .35, this.core.z + (a.pad[1] - this.core.z) * .35) : [...a.pad]; play('ui'); return true; },
  post(a, x, z) {
    if (!this.team.includes(a)) return false; const at = this.g.near(x, z); if (this.cf && !(this.cf[this.g.i(...at)] < 1e8)) { this.ui?.warn('Không đi tới đó được'); play('no'); return false; }
    a.home = at; a.pad = [...at]; if (a.stance === 'core' || a.stance === 'follow') a.stance = 'hold'; a.tg = null; a.go = null; this.fx.ring(...a.home, .9, .6, a.C.c, 3); play('ui'); return true;
  },
  lash(a, m, d) {
    if (!this.liveTarget(m)) return; const crit = this.random.combat() < .12, elite = m.rar > 1; d *= this.random.combat.r(.85, 1.15) * (crit ? 1.7 : 1);
    if (a.champ === 'archer' && a.lv >= 3 && elite) d *= 1.6; if (a.champ === 'brawler' && a.lv >= 6 && (m.frz > 0 || m.brokenUntil > this.time)) d *= 1.4;
    this.mar(m, a.C, a.champ === 'fire' && a.lv >= 6 ? d * 1.4 : d, 1, a.champ === 'ice' ? 1.4 : a.champ === 'brawler' && a.lv >= 3 ? 1.8 : .8); if (a.champ === 'ice') m.chK = Math.max(m.chK || 0, a.lv >= 3 ? .45 : .3);
    if (this.wave) this.wave.log.team[a.champ] += Math.min(d, Math.max(0, m.hp)); this.sap(m, d, crit ? '#ffd36b' : '#dfe9f2');
  },
  allies(dt) {
    const g = this.g; for (const a of this.team) {
      a.move = 0; a.stT = Math.max(0, a.stT - dt); a.sw = Math.max(0, a.sw - dt); a.hurtT = Math.max(0, (a.hurtT || 0) - dt); if (a.dead) { if ((a.dead -= dt) <= 0) { a.dead = 0; [a.x, a.z] = a.home; a.life = a.max; this.fx.ring(a.x, a.z, 2, .5, a.C.c); } continue; }
      if (a.stance === 'follow') a.home = [this.p.x, this.p.z]; this.rate(a); a.life = Math.min(a.max, a.life + a.max * (this.wave.on ? .012 : .08) * dt); a.at -= dt; const C = a.C, mel = C.melee, R = C.skills.basic?.r || 9.5, reach = (mel ? 7 : R) * (a.stance === 'elite' ? 1.35 : 1), [hx, hz] = a.home; let t = a.tg;
      if (!t || t.dead || hyp(t.x - hx, t.z - hz) > reach + 1 || (a.look = (a.look || 0) - dt) <= 0) {
        a.look = .4; t = null; let b = 1e9; for (const m of this.mobs) if (!m.dead) { if (hyp(m.x - hx, m.z - hz) > reach + m.r) continue; const near = a.stance === 'core' ? hyp(m.x - this.core.x, m.z - this.core.z) : hyp(m.x - a.x, m.z - a.z), d = near - (m.rar > 1 ? a.stance === 'elite' ? 30 : 1 : 0) - (m.role === 'mender' ? 1.5 : 0) - (m === a.tg ? .6 : 0); if (d < b && g.sight(a.x, a.z, m.x, m.z)) { b = d; t = m; } } a.tg = t;
      }
      const go = (x, z, near) => { const d = hyp(x - a.x, z - a.z); if (d < near) return; let v = [(x - a.x) / d, (z - a.z) / d]; if (!g.sight(a.x, a.z, x, z, 0, .36)) { if (!a.go || hyp(a.go.x - a.home[0], a.go.z - a.home[1]) > 1.5 && (a.goT = (a.goT || 0) - dt) <= 0) { a.goT = .5; a.go = { x: a.home[0], z: a.home[1], F: g.field(...a.home, 200) }; } v = g.down(a.go.F, a.x, a.z) || v; } const x0 = a.x, z0 = a.z, q = C.speed * dt; g.slide(a, v[0] * q, v[1] * q); a.move = hyp(a.x - x0, a.z - z0) / dt; a.ang = turn(a.ang, Math.atan2(v[0], v[1]), dt * 12); };
      if (!t) { go(hx, hz, a.stance === 'follow' ? 2.4 : .35); continue; } const d = hyp(t.x - a.x, t.z - a.z), an = Math.atan2(t.x - a.x, t.z - a.z), r = mel ? R + t.r * .8 : 99; if (d > r) { go(t.x, t.z, r * .8); continue; } a.ang = turn(a.ang, an, dt * 14); if (a.at > 0) continue;
      const cast = C.skills.basic?.cast || .62; a.at = cast; a.sw = a.swd = Math.min(.5, cast); a.castN++; const dm = a.pow * cast, action = this.action(a); this.after(.12, () => {
        if (a.dead) return; if (C.form === 'slash') { this.fx.slash(a.x, a.z, an, R * 1.12, C.c, .26, 1.2); for (const m of [...this.mobs]) if (!m.dead && hyp(m.x - a.x, m.z - a.z) < R + m.r && Math.abs(ang(Math.atan2(m.x - a.x, m.z - a.z) - an)) < 1.25) this.lash(a, m, dm * .8); return; } if (C.form === 'punch') { this.fx.burst(a.x + Math.sin(an) * 1.3, .9, a.z + Math.cos(an) * 1.3, 6, 3, .22, .4, C.c); if (!t.dead) this.lash(a, t, dm * 1.25); return; }
        if (a.champ === 'ice' && a.lv >= 6) { let n = 2; for (const m of this.mobs) if (n && m !== t && !m.dead && hyp(m.x - t.x, m.z - t.z) < 2.5) { n--; this.lash(a, m, dm * .5); } }
        const K = { orbs: 'ice', fire: 'fire', arrow: 'dart' }[C.form]; this.shoot(a.x + Math.sin(an) * .4, a.z + Math.cos(an) * .4, an, K === 'dart' ? 25 : 13, { own: a, dmg: dm * (K === 'fire' ? .85 : 1), c: K === 'ice' ? [.18, .65, 1.2] : C.c, kind: K, y: 1.1, pierce: K === 'dart' && a.lv >= 6 ? 2 : 0, chain: 0, s: K === 'fire' ? 1.9 : K === 'dart' ? 1.15 : .8, l: (R + 2) / (K === 'dart' ? 25 : 13), ...(K === 'dart' ? {} : { tg: t, home: 1, age: .2 }), ...(K === 'fire' ? { boom: a.lv >= 3 ? 2.1 : 1.5 } : {}) }); }, action);
    }
  },
  siege(dt) {
    const w = this.wave, p = this.p, W = this.W, C = this.core; if (w.over) return; C.hit = Math.max(0, (C.hit || 0) - dt);
    if (w.q.length && this.mobs.filter(m => !m.dead).length < 80) { w.st -= dt; while (w.st <= 0 && w.q.length) { w.st += w.gap; const o = w.q.shift(), gate = o.gate % W.gates.length, [x, z] = W.gates[gate], [X, Z] = this.g.near(x + this.random.encounter.r(-1.4, 1.4), z + this.random.encounter.r(-1.4, 1.4)), m = this.spawn(o.k, X, Z, { ...o, wave: 1 }); m.gate = gate; m.sp *= .88 ** (this.boons.mud || 0); m.xp *= .6; if (o.boss) { this.boss = m; play('roar'); this.ui?.big(m.name, 'Trùm đợt ' + w.n); } this.fx.burst(X, .8, Z, 8, 2.5, .6, .4, [1.2, .3, .1]); } }
    w.late = w.on && !w.q.length ? (w.late || 0) + dt : 0;
    if (w.on && !w.q.length && !this.mobs.some(m => !m.dead)) {
      w.on = false; w.t = 9; this.boss = null; const g = 25 + w.n * 6; w.gold += g; if (w.n > this.P.def) { this.P.def = w.n; if (w.n % 5 === 0) this.points(2, `giữ thành ${w.n} đợt`); } C.life = Math.min(C.max, C.life + C.max * .04); p.life = Math.min(this.s.maxLife, p.life + this.s.maxLife * .4);
      for (let i = 0; i < (w.n % 5 ? 2 : 5); i++) this.drop(this.random.loot() < .25 ? D.rollGem(this.R) : this.rollGear(this.lv, 80 + w.n * 12, w.n % 5 || i ? -1 : 2), ...(p.dead ? W.start : [p.x, p.z]), this.rewardTag('siege-clear')); this.xp(D.need(this.P.lv) * .05); w.next = this.planSiege(w.n + 1); this.ui?.big('Giữ được đợt ' + w.n, `+${g} vàng. Nâng đồng đội trước khi đợt sau tới.`); this.milestone(); this.save?.(); }
    if (!w.on && !this.waiting(dt) && (w.t -= dt) <= 0) {
      this.collect(); const plan = w.next; w.on = true; w.n = plan.n; this.lv = w.lv0 + Math.floor(w.n * .3); w.st = 0; w.gap = Math.max(.16, .75 - w.n * .03); w.q = [...plan.q]; w.next = null;
      this.ui?.big('Đợt ' + w.n, `${w.q.length} quái đang tới từ ${plan.open} cổng.`); play('gate'); }
  },
  rush() { const w = this.wave; if (w?.def && !w.on && !w.over && !this.draft && !w.goal && w.t > .3) { const g = Math.min(18, Math.round(w.t * 2)); w.gold += g; this.ui?.note(`Gọi sớm, +${g} vàng`); w.t = .01; return true; } return false; },
  fall() { const w = this.wave, C = this.core; if (w.over) return; w.over = true; C.life = 0; C.dead = 1; this.p.dead = 1; this.p.life = 0; this.p.back = 0; this.fx.quake(1); this.fx.burst(C.x, 1, C.z, 90, 8, 1.4, .7, [1.5, .6, .15]); play('roar'); this.ui?.dead(`Ngọn lửa tắt ở đợt ${w.n}. Kỷ lục giữ thành: ${this.P.def} đợt. ${this.blame()}`); this.save?.(); },
  blame() {      // one sentence on why the fire went out
    const L = this.wave.log, worst = L.gates.map((q, i) => ({ i, ...q })).sort((a, b) => b.leak - a.leak)[0], all = L.gates.reduce((n, q) => n + q.leak, 0); if (!all) return '';
    return `${['Đường tây', 'Đường tây bắc', 'Đường bắc'][worst.i]} lọt nhiều nhất, gây ${Math.round(worst.leak / all * 100)}% sát thương lên lửa. Đồng đội gục ${L.falls} lần.`;
  },
};
