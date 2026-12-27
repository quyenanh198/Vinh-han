// The rules running: player, monsters, skills, loot, waves. Drawing reads the state after each step.
import * as D from './data.js';
import {CAST_RELEASE} from './cast-timing.js';
import { play } from './sfx.js';
import * as World from './world.js';
import {circleTime,wallTime, impacts, movementEnd} from './collision.js';
import * as Res from './resource.js';
import * as En from './encounter.js';
import { siegeMethods } from './siege.js';
import * as Mast from './mastery.js';
import * as Load from './loadout.js';
import {makeStreams,randomSeed,shuffled,RNG_VERSION} from './random.js';
// every orb has a path of its own: height of its centre, radius, tilt, speed (sign: which way round)
const PATHS = [[1.35, 1.25, .55, 1.9], [1.10, 1.50, -.50, -1.5], [1.62, 1.20, .90, 1.7], [.95, 1.68, .30, -1.25], [1.95, 1.12, -.38, 2.1], [1.32, 1.75, .58, 1.35]];
const PICK = 3.2, { SKILLS, MOBS, PRE, ZONES, RANK } = D, hyp = Math.hypot, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), GLOW = [.35, .8, 1.3], ICE = [.12, .62, 1.1], RED = [1.3, .22, .08];
export const tint = () => { const c = D.CH.c; for (let i = 0; i < 3; i++) { GLOW[i] = c[i]; ICE[i] = D.champ === 'ice' ? [.12, .62, 1.1][i] : c[i] * .75; } };
export const fresh = (champ = 'ice') => ({ v: 6, champ, def: 0, lv: 1, xp: 0, pts: 2, rank: { basic: 1 }, soul: { str: 0, vit: 0, dex: 0, int: 0, end: 0 }, kinds: {}, auto: true, gems: { basic: { sup: [] } }, bar: { lmb: 'basic', rmb: null, q: null, e: null, r: null, space: null }, eq: {}, bag: [], up: {}, ess: 0, st: {}, at: 0, cur: { shift: 2, rise: 0, chaos: 0 }, done: {}, tier: 0, best: 0, kills: 0, deaths: 0 });
// characters saved before the new skill tree keep level, gear and progress, and get their points back
const v1 = P => { const N = fresh(), sup = Object.values(P.gems || {}).flatMap(g => g.sup || []).filter(Boolean); for (const k of ['lv', 'xp', 'eq', 'cur', 'done', 'tier', 'best', 'kills', 'deaths']) if (P[k] != null) N[k] = P[k]; N.bag = [...(P.bag || []), ...sup]; N.pts = 2 * N.lv; return N; };
// characters saved before items stacked: rename everything by its kind and pour the bag into stacks.
// Skills that left the tree give their points and gems back.
export const migrate = P => {
  const old = P.v < 3, N = { ...fresh(), ...(P.v === 1 ? v1(P) : P), v: 6 }; delete N.seen; if (old) { const bag = N.bag; N.up = {}; N.bag = []; for (const it of [...Object.values(N.eq), ...bag]) if (it) { it.n = D.title(it); it.c = 1; } for (const it of bag) D.put(N, it); }
  for (const id in N.rank) if (!D.TREE[id]) { N.pts += N.rank[id]; delete N.rank[id]; } for (const id in N.gems) if (!SKILLS[id]) { for (const u of N.gems[id].sup) if (u) D.put(N, u); delete N.gems[id]; } for (const k in N.bar) if (N.bar[k] && !SKILLS[N.bar[k]]) N.bar[k] = null;
  // the endless rules price ranks and points anew, and pay out essence for what was already killed
  if (P.v < 5) { N.at = N.tier; N.st = {}; N.ess = Math.round(N.kills * 10 * D.mobXp(N.lv * .7)); N.pts = D.legacyEarned(N) - D.paid(N); if (N.pts < 0) { for (const id in N.gems) { for (const u of N.gems[id].sup) if (u) D.put(N, u); } N.gems = { basic: { sup: [] } }; N.rank = { basic: 1 }; for (const k in N.bar) if (k !== 'lmb') N.bar[k] = null; N.pts = D.legacyEarned(N); } } D.returnLockedGems(N); D.initTierPoints(N); return N;
};
export class Game {
  get hero() { return D.CHAMPS[this.P.champ] || D.CHAMPS.ice; }
  get capstone() { return this.cap; }
  get skills() { return D.skillsOf(this.P.champ); }
  constructor(fx, ui, save, {seed=randomSeed(),cosmeticSeed=seed,worldFactory=World.build}={}) { this.boons = {}; this.mods = []; this.draft = null; this.fx = fx; this.ui = ui; this.P = save || fresh(); D.returnLockedGems(this.P); D.initTierPoints(this.P); this.team = []; this.core = null; tint(); this.worldFactory=worldFactory; this.seed=seed>>>0; this.rngVersion=RNG_VERSION; this.random=makeStreams(this.seed,cosmeticSeed); this.R=this.random.loot; this.mobs = []; this.shots = []; this.loot = []; this.dropIds=new Set(); this.areas = []; this.texts = []; this.later = []; this.time = 0; this.instance = 0; this.entitySerial = 0; this.actionSerial = 0; this.runningAction = null; this.p = { x: 0, z: 0, ang: 0, life: 1, mana: 1, es: 0, cd: {}, cast: null, move: 0, hurt: 0, shield: 0, flask: [3, 3], charge: [0, 0], fT: [0, 0], res: Res.freshResource(), boosts: {}, sip: { life: 1, mana: 1 } }; this.input = { dx: 0, dz: 0, mx: 0, mz: 0, held: {}, go: null }; this.recalc(true); }
  recalc(fill) { const s = this.s = D.stats(this.P, En.runStats(this.boons || {}, this.mods || [])), p = this.p; this.cap = Mast.capstoneOf(this.P); if (fill) { p.life = s.maxLife; p.mana = s.maxMana; p.es = s.maxEs; } p.life = Math.min(p.life, s.maxLife); p.mana = Math.min(p.mana, s.maxMana); p.es = Math.min(p.es, s.maxEs); this.sk = {}; for (const id in this.P.gems) if (this.P.rank[id]) this.sk[id] = D.skillStats(this.P, s, id); this.base = D.dps(this.P, s, 'basic'); this.ui?.dirty(); }
  zoneLv(z) { return z.kind === 'camp' ? 0 : z.kind === 'endless' || z.kind === 'defend' ? Math.max(z.lv, this.P.lv) : D.zoneLv(z, this.P.at); }
  clearInput() { this.input.pending=null; const p=this.p; this.interrupt(p); this.focus=this.hand=null; this.input.go=this.input.want=null; this.input.dx=this.input.dz=this.input.mx=this.input.mz=0; this.input.held={}; p.cast=null; p.sw=p.move=p.stuck=0; }
  currentMob(m) { return !!m && this.mobs.includes(m) && (m.generation===undefined || m.generation===this.instance); }
  liveTarget(m) { return this.currentMob(m) && !m.dead; }
  enter(id) {
    const z = ZONES.find(q => q.id === id); if(!z)return false; if (this.wave) this.collect(); this.instance++; this.boons = {}; this.draft = null; this.mods = z.boss && En.validMods(this.P.mods) ? [...this.P.mods] : []; this.bossSeen = false; this.clearInput(); this.onLeave?.(); this.z=z; this.worldSeed=z.kind==='camp'?4:this.random.world.i(0,999999); this.W=this.worldFactory(z,this.worldSeed); this.g = this.W.grid; this.zoneTier = this.P.at; this.mobs = []; this.shots = []; this.loot = []; this.dropIds=new Set(); this.areas = []; this.texts = []; this.later = []; this.fx.clear(); this.lv = this.zoneLv(z); this.boss = null; this.wave = null; this.cleared = false; this.out = null; this.team = []; this.core = null;
    const p = this.p; [p.x, p.z] = this.g.near(this.W.start[0] + 1.6, this.W.start[1] + 1.8); p.guardMeter=100; p.riposteUntil=p.parryUntil=0; p.marked=null; Res.resetResource(this); p.cast = null; if (p.dead) { p.dead = 0; p.life = 1; } p.back = 0; this.input.go = null; this.pf = new Float32Array(this.W.N ** 2); this.pfT = 0; this.gf = null; this.recalc(); if (z.kind === 'camp' || z.kind === 'defend') { this.recalc(true); p.flask = [3, 3]; }
    this.W.packs.forEach((c, i) => this.pack(c, z, i)); if (this.W.end && z.boss) { const m = this.spawn(z.boss.k, ...this.W.end, { rar: 3, name: z.boss.n, hp: z.boss.hp * (this.mods.includes('lord') ? 1.5 : 1), dmg: z.boss.dmg * (this.mods.includes('lord') ? 1.15 : 1), s: z.boss.s, boss: 1, body: z.boss.body }); this.boss = m; }
    if (z.kind === 'endless') this.wave = { n: 0, t: 4, q: [], on: false }; if (z.kind === 'defend') this.muster(); this.onEnter?.(this.W); this.ui?.zone(z, this.lv); this.save?.();
  }
  pack(c, z, i) { const R = this.random.encounter, q = R(), rar = q < .16 ? 2 : q < .42 ? 1 : 0, k = R.pick(z.mobs), n = (k === 'brute' ? R.i(1, 2) : R.i(4, 6 + Math.min(3, this.P.at))) + (this.mods.includes('crowd') ? 2 : 0), ps = En.fairAffixes(shuffled(PRE,R), rar === 2 ? 2 : 1); for (let j = 0; j < n; j++) { const [x, y] = this.g.near(c[0] + this.random.encounter.r(-2.6, 2.6), c[1] + this.random.encounter.r(-2.6, 2.6)); const kk = j && R() < .25 ? R.pick(z.mobs.filter(m => m !== 'brute')) : k; const mr = rar === 2 ? (j ? 0 : 2) : rar; this.spawn(kk, x, y, { pack: i + 1, role: En.pickRole(kk, mr, R, this.zoneTier + (z.id === 'grave' ? 0 : .5)), rar: mr, pre: rar === 2 ? (j ? [] : ps) : rar ? ps : [] }); } }
  spawn(k, x, z, o = {}) {
    const b = MOBS[k], rar = o.rar || 0, m = { eid:++this.entitySerial, generation:this.instance, k, body: o.body || k, x, z, ang: this.random.encounter.r(0, TAU), rar, pack: o.pack || 0, lv: this.lv, hp: b.hp * D.mobHp(this.lv) * (o.hp || RANK.hp[rar]) * (o.hk || 1), dmg: b.dmg * D.mobDmg(this.lv) * (o.dmg || RANK.dmg[rar]), sp: b.sp * this.random.encounter.r(.92, 1.08), r: b.r, s: b.s * (o.s || [1, 1.06, 1.25, 1][rar]), atk: b.atk, rng: b.rng, xp: b.xp * RANK.xp[rar] * D.mobXp(this.lv), name: o.name || (rar ? [b.n, ...(o.pre || []).map(q => q.n)].join(' ') : b.n), boss: o.boss, wave: o.wave, rewardSource:o.source==='summon'?'summon':o.wave?(o.boss?'wave-boss':'wave'):(o.boss?'boss':'normal'), awake: !!o.wave, st: 'idle', t: this.random.cosmetic() * 3, chill: 0, frz: 0, fb: 0, flash: 0, clip: 'idle', ct: this.random.cosmetic(), pc: 'idle', pt: 0, mix: 0, cd: this.random.encounter.r(.2, 1.2), col: rar === 1 ? [.25, .4, 1.5] : rar === 2 ? [1.5, 1.0, .15] : rar === 3 ? o.body || k === 'king' ? [.35, .09, .03] : [1.4, .35, .1] : [0, 0, 0], pre: (o.pre || []).map(q => q.n) };
    if(m.rewardSource==='summon')m.xp*=.3; if (o.s) m.r *= Math.sqrt(o.s); for (const q of o.pre || []) q.f(m); if (o.role) { m.role = o.role; m.name += ' ' + En.ROLES[o.role].n; m.roleT = 2; } if (o.wave && this.boons.greed) m.hp *= 1.15 ** this.boons.greed; if (m.rar && !m.boss && this.mods.length) { if (this.mods.includes('armour')) m.def = Math.max(m.def || 0, .4); if (this.mods.includes('regen')) m.regen = .025; if (this.mods.includes('boom') && !m.pre.includes('Nổ Xác')) m.pre.push('Nổ Xác'); } if (k === 'ghoul' && this.mods.includes('swift')) m.sp *= 1.25; m.max = m.hp; this.mobs.push(m); return m;
  }
  say(x, y, z, t, c, s = 1, l = .8) { if (this.texts.length > 70) this.texts.shift(); this.texts.push({ x: x + this.random.cosmetic.r(-.25, .25), y, z, t, c, s, l, f: l }); }
  // Action tokens own unlaunched work; world-only events (e.g. corpse explosion) are independent.
  action(owner) { return {owner, generation:this.instance, epoch:owner.actionEpoch||0, id:++this.actionSerial}; }
  actionValid(a) {
    if(!a)return true;
    const o=a.owner;
    if(a.generation!==this.instance || !o || o.dead || a.epoch!==(o.actionEpoch||0))return false;
    if(o===this.p || this.team.includes(o))return true;
    return this.liveTarget(o) && !(o.frz>0 || o.brokenUntil>this.time);
  }
  cancelTele(a) { a.l=0; a.cancelled=true; if(a.visual && a.visualToken!==undefined)this.fx.cancelRing?.(a.visual,a.visualToken); }
  castPhase(c,phase) {
    c.phase=phase;
    this.onCastPhase?.({phase,skill:c.id,castId:c.castId,instance:c.instance,time:this.time});
  }
  interrupt(owner) {
    if(owner===this.p&&owner.cast){
      const c=owner.cast;
      owner.cast=null;
      this.castPhase(c,'cancelled');
    }
    owner.actionEpoch=(owner.actionEpoch||0)+1;
    this.later=this.later.filter(l=>l.action?.owner!==owner);
    for(const a of this.areas) if(a.action?.owner===owner)this.cancelTele(a);
    this.areas=this.areas.filter(a=>!a.cancelled);
  }
  after(t, f, action=null, visualOnly=false) { this.later.push({ t, f, generation:this.instance, action, visualOnly }); }
  afterFx(t,f) { this.after(t,f,null,true); }
  afterPlayer(t,f,action=this.runningAction?.owner===this.p?this.runningAction:this.action(this.p)) { this.after(t,f,action); }
  // ---- damage ----
  frostMarks(m=this.p.marked) {
    return m && this.liveTarget(m) && m.frostUntil > this.time ? m.frost : 0;
  }
  shatter(m, damage) {
    m.frost = 0;
    this.stagger(m,.4);
    const alone=this.cap==='i_spear', spread=this.cap==='i_spread';
    this.say(m.x, 2*m.s, m.z, 'Vỡ băng', '#86f4ff');
    this.fx.ring(m.x,m.z,2.5,.35,ICE);
    this.fx.impact?.('shatter',m.x,m.z,0);
    play('shatter');
    if (!alone) for (const q of [...this.mobs]) {
      if (q === m || !this.liveTarget(q) || hyp(q.x-m.x,q.z-m.z)>2.5+q.r) continue;
      if (!this.clearHit(m.x,m.z,q)) continue;
      this.sap(q,damage*(spread?.5:.25),'#86f4ff');
      if (spread && this.liveTarget(q)) { q.frost=Math.min(5,this.frostMarks(q)+2); q.frostUntil=this.time+4; }
    }
  }
  hit(m, id, mul = 1, dir) {
    if (!this.sk[id] || !this.liveTarget(m)) return; const o = this.sk[id], s = this.s, p = this.p, C = this.hero, crit = this.random.combat() * 100 < o.crit || id === 'spikes' && p.sure && !s.k_calm; let d = o.dmg * mul * this.random.combat.r(.88, 1.12) * (crit ? o.cm / 100 : 1); if (this.P.champ === 'ice') {
      const marks=this.frostMarks(m);
      if (id==='basic') {
        p.marked=m;
        m.frost=Math.min(5,marks+1);
        m.frostUntil=this.time+4;
        if (marks===4) this.say(m.x,2*m.s,m.z,'Băng 5/5','#86f4ff');
      } else if (id==='nova' && marks===5) {
        this.shatter(m,d);
        d*=1+.5*(1+(s.sig||0)/100)+(this.cap==='i_spear'?.6:0);
      }
    }
    d = Res.onHit(this, m, id, d) * this.weak(m, p.x, p.z);
    if (this.cap==='a_flood' && id==='storm') { m.flood=this.time+.7; p.res.v=Math.min(100,p.res.v+2); }
    if (this.P.champ==='warrior' && id==='basic' && p.riposteUntil>this.time) {
      p.riposteUntil=0;
      this.stagger(m,.35);
      this.fx.impact?.('riposte',m.x,m.z,Math.atan2(m.x-p.x,m.z-p.z));
      play('riposte');
      d*=1+.5*(1+(s.sig||0)/100);
      if (this.cap==='k_wide') for (const q of [...this.mobs]) if (q!==m && this.liveTarget(q) && hyp(q.x-m.x,q.z-m.z)<2.5+q.r && this.clearHit(m.x,m.z,q)) this.sap(q,d*.6,'#ffd885');
      this.say(m.x,2*m.s,m.z,'Phản công','#ffc64b');
    }
    if (s.k_cold && (m.chill > 0 || m.frz > 0)) d *= 1.35; if (m.def) d *= 1 - m.def; if (m.chill > 0 && m.brk) d *= 1 + m.brk; if (m.practice) {
      m.practice.direct+=d;
      m.practice.hits++;
      if (crit) m.practice.crit++;
    } else m.hp-=d;
    m.flash = .12; m.awake = true; if (m.pack) this.wake(m.pack);
    this.mar(m, C, d, 1 + s.chill / 100, o.frz * (crit ? 1.4 : 1)); if (C.leech) p.life = Math.min(s.maxLife, p.life + this.sip('life', s.maxLife * C.leech * Math.min(1, mul) * (id === 'basic' ? 1 : .5), s.maxLife * .08));
    if (o.siphon) p.mana = Math.min(s.maxMana, p.mana + this.sip('mana', o.siphon, Math.max(12, s.maxMana * .1))); this.say(m.x, 1.5 * m.s, m.z, D.short(Math.max(1, Math.round(d))) + (crit ? '!' : ''), crit ? '#f3180c' : '#ffffff', crit ? 1.75 : 1, crit ? 1.05 : .8); if (s.k_exec && m.hp > 0 && m.hp < m.max * (m.boss ? .04 : .15)) { m.hp = 0; this.say(m.x, 1.9 * m.s, m.z, 'Kết liễu', '#ffb36b', 1); } play('hit'); this.fx.burst(m.x, .9, m.z, crit ? 9 : 4, 3, .3, .2, GLOW); if (this.P.champ === 'ice') this.fx.shard(m.x, .9, m.z, crit ? 4 : 1, 2.5, .6); if (m.hp <= 0) this.kill(m, dir);
  }
  // Recovery from hits is limited to `rate` for each second, however many monsters one swing touches.
  sip(kind, amount, rate) { const have = this.p.sip[kind] * rate, got = Math.min(amount, have); this.p.sip[kind] = Math.max(0, this.p.sip[kind] - got / rate); return got; }
  // what a hit of a champion leaves on a monster: slowness, broken armour, burning or bleeding, and in the end a freeze or a stun
  stagger(m,amount) {
    if (!m.boss || m.recoverUntil>this.time || !(amount>0)) return;
    m.stagger=(m.stagger||0)+amount;
    if (m.stagger<1) return;
    m.stagger=0;
    m.brokenUntil=this.time+3;
    m.recoverUntil=m.brokenUntil+12;
    this.interrupt(m);
    m.st='chase';m.cd=.5;m.y=0;m.sl=null;
    this.say(m.x,2*m.s,m.z,'Choáng 3s','#ffd885');
    this.fx.burst(m.x,.8,m.z,12,2,.5,.25,GLOW);
    play('slam');
  }
  mar(m, C, d, k, frz) {
    m.chill = Math.max(m.chill, 2); m.chK = Math.min(.6, (C.slow || 0) * (C.dot ? 1 : k)); m.cold = C === D.CHAMPS.ice; m.brk = C.sunder || 0; if (C.dot) m.dot = (m.dot || 0) + d * C.dot * k; m.hot = C.form === 'fire';
    if (m.boss && C.form!=='fire') {
      this.stagger(m,d/m.max*frz);
      return;
    }
    m.fb += d / m.max * frz * (m.boss ? .22 : m.rar === 2 ? .6 : 1.35); if (m.fb < 1 || m.frz > 0) return; m.fb = m.boss ? -1.5 : -.2;
    if (C.form === 'fire') { this.fx.ring(m.x, m.z, 2, .35, C.c); this.fx.burst(m.x, .8, m.z, 22, 5, .5, .5, C.c); for (const q of [...this.mobs]) if (q !== m && !q.dead && hyp(q.x - m.x, q.z - m.z) < 2 + q.r && this.clearHit(m.x,m.z,q)) this.sap(q, d * .6); m.dot = (m.dot || 0) + d * .6; return; }      // the fire mage blows up what the others would freeze or stun
    m.frz = 1.6 * (m.cold ? 1 : .7); this.interrupt(m); if (m.st === 'atk' || m.st === 'leap') { m.st = 'chase'; m.cd = .5; m.y=0; m.sl=null; } play(m.cold ? 'frz' : 'slam'); this.fx.burst(m.x, .8, m.z, 12, 2, .5, .25, C.c);
  }
  // plain damage without critical hits or marks: burning, bleeding, splinters, the other champions
  // What a role or a boss phase does to damage: a shield covers the front, a bond halves it, an opening adds to it.
  weak(m, x, z) {
    let k = 1; if (m.role === 'shield' && !(m.st === 'atk' && m.hitd) && !(m.frz > 0) && Math.abs(ang(Math.atan2(x - m.x, z - m.z) - m.ang)) < 1) k *= En.ROLES.shield.front;
    if (m.bondUntil > this.time && m.bond?.some(q => this.liveTarget(q))) k *= .5; if (m.openUntil > this.time) k *= 1.3; return k;
  }
  sap(m, d, show = 0) { if (!this.liveTarget(m)) return; if (m.def) d *= 1 - m.def; if (m.practice) m.practice.secondary+=d; else m.hp-=d; m.flash = .08; m.awake = true; if (show) this.say(m.x, 1.4 * m.s, m.z, D.short(Math.max(1, Math.round(d))), show, .78, .6); if (m.hp <= 0) this.kill(m); }
  clearHit(x,z,target) {
    return !this.g || wallTime(this.g,x,z,target.x,target.z)===Infinity;
  }
  safeApproach(target) {
    const p=this.p;
    return !this.areas.some(a=>a.k==='tele'&&!a.cancelled&&a.l>0&&a.dmg>0&&
      circleTime(p.x,p.z,target.x,target.z,a.x,a.z,a.r+.38)!==Infinity);
  }
  splash(m, part, r) { if (part <= 0) return; for (const q of [...this.mobs]) if (q !== m && !q.dead && hyp(q.x - m.x, q.z - m.z) < r + q.r && this.clearHit(m.x,m.z,q)) this.hit(q, 'basic', part); }
  wake(pk) { for (const q of this.mobs) if (q.pack === pk && !q.awake) { q.awake = true; q.cd = this.random.combat.r(.1, .7); } }
  kill(m, dir) {
    if (!this.liveTarget(m)) return; this.interrupt(m); m.dead = .001; m.st = 'dead'; this.play(m, 'die', .05); const P = this.P, s = this.s, p = this.p; P.kills++; const summon=m.rewardSource==='summon'; if(summon)P.kinds[m.k]=(P.kinds[m.k]||0)+1; else this.gain(m); const held = m.frz > 0, cold = held && m.cold; if (cold) { this.fx.shard(m.x, .8, m.z, 16, 4.5, 1.2); this.fx.burst(m.x, .8, m.z, 16, 4, .5, .35, [.4, .9, 1.4]); m.gone = true; } else this.fx.burst(m.x, .7, m.z, 10, 2.5, .5, .3, m.k === 'wraith' ? [.2, .6, 1.2] : [.5, .30, .18]); if (s.k_burst && (held || m.hot && m.dot > 0)) { this.fx.ring(m.x, m.z, 2.8, .4, ICE); const part = m.hot ? .07 : .12; for (const q of this.mobs) if (!q.dead && q !== m && hyp(q.x - m.x, q.z - m.z) < 2.8) { q.hp -= m.max * part; q.flash = .12; q.chill = 2; q.chK = this.hero.slow || 0; if (q.hp <= 0) this.after(.06, () => this.kill(q)); } } play('die');
    if (m.pre.includes('Nổ Xác')) this.tele(m.x, m.z, 2.6, .9, m.dmg * 1.6, 1); if(!summon){ p.life = Math.min(s.maxLife, p.life + s.lok); p.mana = Math.min(s.maxMana, p.mana + s.mok); for (const i of [0, 1]) { p.charge[i] += [.07, .12, .5, 3][m.rar]; while (p.charge[i] >= 1) { p.charge[i]--; p.flask[i] = Math.min(3, p.flask[i] + 1); } } }
    const gap = clamp((P.lv - m.lv - 3) * .12, 0, .9); this.xp(m.xp * (1 - gap)); this.reward(m); if (!summon && this.wave?.def) { this.wave.gold += Math.round([2, 6, 20, 110][m.rar] * (1 + this.wave.n * .04) * (1 + .3 * (this.boons.tithe || 0))); if (m.gate !== undefined) this.wave.log.gates[m.gate].kills++; } if (m === this.boss) { if (this.wave) this.boss = null; else this.bossDown(m); };
  }
  gain(m) { const P = this.P, a = D.attrOf(m.k), v = D.SOUL[m.rar] * D.soulPow(m.lv) * (1 + this.s.soul / 100); P.ess += D.essence(m.rar, m.lv) * (1 + this.s.soul / 200); P.kinds[m.k] = (P.kinds[m.k] || 0) + 1; if (a) { P.soul[a] += v; this.say(m.x, 1.1 * m.s, m.z, `+${D.short(v)} ${D.ATTR[a].n}`, D.ATTR[a].c, .85, 1.5); } else for (const k in D.ATTR) { P.soul[k] += v / 2; if (k === 'str') this.say(m.x, 1.1 * m.s, m.z, `+${D.short(v / 2)} mọi chỉ số`, '#8a4fd0', 1.1, 2); } this.recalc(); }
  xp(v) { const P = this.P; if (this.mods.length) v *= 1 + En.modReward(this.mods).xp / 100; P.xp += v; while (P.xp >= D.need(P.lv)) { P.xp -= D.need(P.lv); P.lv++; P.pts += 2; this.recalc(true); play('level'); const p = this.p; this.fx.ring(p.x, p.z, 4, .9, [1.2, .8, .3]); this.fx.burst(p.x, .4, p.z, 50, 4, 1, .3, [1.4, .9, .35]); this.ui?.level(P.lv); this.save?.(); } }
  learn(id) { const P = this.P; P.rank[id] ??= 1; if (P.gems[id]) return; P.gems[id] = { sup: [] }; const want = { nova: 'q', spikes: 'e', storm: 'rmb', shield: 'r', blink: 'space' }[id], sl = !P.bar[want] ? want : ['rmb', 'q', 'e', 'r', 'space'].find(k => !P.bar[k]); if (sl) P.bar[sl] = id; this.recalc(); this.ui?.skill(id, sl); }
  upgrade(id) { const P = this.P, why = D.block(P, id); if (why) { this.ui?.warn(why); play('no'); return false; } P.pts -= D.costOf(id, P.rank[id] || 0); P.rank[id] = (P.rank[id] || 0) + 1; if (D.TREE[id].sk) this.learn(id); this.recalc(); play('up'); this.save?.(); return true; }
  resetTree() { this.input.pending=null; Res.resetResource(this); const P = this.P; P.pts += D.paid(P); P.rank = { basic: 1 }; this.p.shield = 0; this.p.riposteUntil=this.p.parryUntil=0; for (const id in P.gems) if (id !== 'basic') { for (const u of P.gems[id].sup) if (u) D.put(P, u); delete P.gems[id]; } D.returnLockedGems(P); for (const k in P.bar) if (k !== 'lmb') P.bar[k] = null; this.areas = this.areas.filter(a => !a.id); this.shots = this.shots.filter(q => q.foe || q.id === 'basic' || q.own); this.interrupt(this.p); this.recalc(); play('drop'); this.save?.(); }
  // ---- mastery and saved builds: both only at the camp ----
  atCamp() { if (this.z?.kind === 'camp') return true; this.ui?.warn('Chỉ đổi được ở trại'); play('no'); return false; }
  changed() { Res.resetResource(this); this.interrupt(this.p); this.p.cd = {}; this.recalc(); this.save?.(); }
  pickMastery(id) { const P = this.P; if (id !== null && !Mast.waysOf(P.champ).some(w => w.id === id) || !this.atCamp()) return false; P.mast = { pick: id, rank: {} }; this.changed(); play('up'); return true; }
  raiseMastery(id) { const P = this.P, why = Mast.mastBlock(P, id); if (why) { this.ui?.warn(why); play('no'); return false; } P.mast.rank[id] = (P.mast.rank[id] || 0) + 1; this.recalc(); play('up'); this.save?.(); return true; }
  resetMastery() { if (!this.P.mast?.pick || !this.atCamp()) return false; this.P.mast.rank = {}; this.changed(); play('drop'); return true; }
  saveLoad(i, name) { if (!Number.isInteger(i) || i < 0 || i >= Load.SLOTS) return false; const L = this.P.loads ||= [null, null, null]; L[i] = Load.capture(this.P, name || L[i]?.n || 'Bộ ' + (i + 1)); play('pick'); this.ui?.dirty(); this.save?.(); return true; }
  useLoad(i) { if (!this.P.loads?.[i] || !this.atCamp()) return false; const r = Load.apply(this.P, this.P.loads[i]); if (r.why) { this.ui?.warn(r.why); play('no'); return false; } this.input.pending = null; this.changed(); this.recalc(true); play('up'); this.ui?.note(r.missing.length ? 'Đã đổi bộ, thiếu: ' + r.missing.join(', ') : 'Đã đổi sang ' + this.P.loads[i].n); return true; }
  points(n, why) { this.P.pts += n; this.ui?.note(`+${n} điểm kỹ năng: ${why}`); }
  buyStat(id, n = 1) { const k = D.buy(this.P, id, n); if (!k) { this.ui?.warn('Chưa đủ Tinh Hoa'); play('no'); return 0; } this.recalc(); play('up'); this.save?.(); return k; }
  setTier(t) { const P = this.P; P.at = clamp(t, 0, P.tier); this.ui?.dirty(); this.save?.(); }
  drop(it, x, z, source=this.rewardTag('unclassified')) {
    if(it.t!=='cur'){
      if(!Number.isSafeInteger(it.id)||it.id<1||this.dropIds.has(it.id))return false;
      const attached=Object.values(this.P.gems).flatMap(g=>g.sup.filter(Boolean));
      if([...D.owned(this.P),...attached,...this.loot.map(l=>l.it)].some(q=>q===it||q.id===it.id))return false;
    }
    const a = this.random.loot.r(0, TAU), [X, Z] = this.g.near(x + Math.cos(a) * this.random.loot.r(.4, 1.5), z + Math.sin(a) * this.random.loot.r(.4, 1.5)); const beam = it.t === 'gem' ? D.GEMC : it.t === 'cur' ? D.CURC : it.rar >= 2 ? D.RCOL[it.rar] : null; this.loot.push({ it, x: X, z: Z, source, beam, col: it.t === 'gem' ? D.GEMC : it.t === 'cur' ? D.CURC : D.RCOL[it.rar], t: 0 }); if(it.t!=='cur')this.dropIds.add(it.id); play(it.rar >= 2 ? 'rare' : 'drop'); return true; }
  rollGear(ilvl, bonus = 0, force = -1) { return D.rollItem(this.R, ilvl, bonus, force, this.P.champ); }
  // A zone boss counts the kills without a unique; siege and endless bosses only use the plain chance.
  bossGear(m) {
    const P = this.P, z = this.z?.id, counted = m.rewardSource === 'boss' && ['grave', 'crypt', 'frost'].includes(z), lucky = this.R() < .35;
    if (!counted) return this.rollGear(m.lv + 1, 0, lucky ? 3 : 2);
    const n = (P.pity ||= {})[z] || 0, due = n >= D.PITY; P.pity[z] = lucky || due ? 0 : n + 1; if (!lucky && !due) return this.rollGear(m.lv + 1, 0, 2);
    const have = new Set(D.owned(P).filter(q => q.rar === 3).map(q => q.n)), fresh = due ? D.uniquesOf(P.champ).filter(u => !have.has(u.n)) : [];
    return D.rollItem(this.R, m.lv + 1, 0, 3, P.champ, fresh.length ? this.R.pick(fresh) : null);
  }
  rewardTag(kind,detail={}) { return {kind,instance:this.instance,zone:this.z?.id,tier:this.zoneTier,wave:this.wave?.n,...detail}; }
  reward(m) {
    if(!this.currentMob(m)||!m.dead||m.rewarded)return false;
    m.rewarded=true;
    if(m.rewardSource==='summon')return true;
    const source=this.rewardTag(m.rewardSource,{eid:m.eid,rar:m.rar});
    const R = this.R, n = [.11, .28, 1.9, 4][m.rar], mf = this.s.mf + [0, 40, 160, 350][m.rar] + Math.min(400, (this.zoneTier ?? this.P.at) * 20); for (let k = n; k > 0; k--) if (R() < k) this.drop(this.rollGear(m.lv, mf), m.x, m.z,source); if (R() < [.018, .06, .35, 1][m.rar]) this.drop(D.rollGem(R), m.x, m.z,source); if (R() < [.03, .10, .6, 1][m.rar]) { const q = R(), k = q < .6 ? 'shift' : q < .87 ? 'rise' : 'chaos'; this.drop({ t: 'cur', k, n: D.CUR[k].n }, m.x, m.z,source); }
    if (m.boss) { this.drop(this.bossGear(m), m.x, m.z,source); this.drop(D.rollGem(R), m.x, m.z,source); if (m.rewardSource === 'boss' && En.modReward(this.mods).gem) this.drop(D.rollGem(R), m.x, m.z,source); }
    return true;
  }
  bossDown(m) { if (this.cleared) return; this.boss = null; this.cleared = true; this.fx.quake(1); const P = this.P, i = ZONES.indexOf(this.z), first = !P.done[this.z.id], tier = this.zoneTier ?? P.at; const status = D.tierClearStatus(P, this.z.id, tier + 1), reward = D.recordTierClear(P, this.z.id, tier + 1); if (reward) this.ui?.note(`+${reward} điểm kỹ năng: hạ ${m.name} ở bậc ${tier + 1}`); else if (status === 'unknown') this.ui?.note('Điểm bậc này đã được tính trong dữ liệu cũ.'); if (this.z.id === 'frost' && tier === P.tier) { P.at = ++P.tier; this.ui?.big('Bóng tối dày thêm', `Mọi vùng tăng 6 cấp. Bậc thế giới ${P.tier + 1}.`); } else this.ui?.big(m.name + ' đã gục', first && ZONES[i + 1] ? 'Đã mở đường tới ' + ZONES[i + 1].n + '. Cổng đang sáng.' : 'Cổng về trại đang sáng.'); this.out = [this.W.exit[0], this.W.exit[1] + .2]; play('gate'); this.save?.(); }
  block(src) {
    const p=this.p;
    if (this.P.champ!=='warrior') return this.guard().dr ?? .45;
    if (!src || src.unblockable || !this.liveTarget(src)) return 0;
    const x=src.x-p.x,z=src.z-p.z;
    if (x*Math.sin(p.ang)+z*Math.cos(p.ang)<.5*hyp(x,z)) return 0;
    const perfect=p.parryUntil>this.time;
    const cost=perfect?(this.cap==='k_guard'?0:15):25;
    if (p.guardMeter<cost) return 0;
    p.guardMeter-=cost;
    if (!perfect) return this.guard().dr;
    p.parryUntil=0;
    p.riposteUntil=this.time+2;
    if (this.cap==='k_guard') p.life=Math.min(this.s.maxLife,p.life+this.s.maxLife*.08);
    this.say(p.x,2,p.z,'Đỡ chuẩn!','#ffc64b');
    this.fx.ring(p.x,p.z,1.8,.25,GLOW);
    this.fx.impact?.('parry',p.x,p.z,p.ang);
    play('parry');
    return 1;
  }
  hurt(d, elem, src) {
    const p = this.p, s = this.s; if (p.dead || p.inv > 0 || this.god) return; d *= 1 - s.dr / 100; if (elem) d *= 1 - s.res / 100; else d *= 1 - D.armCut(s.arm, d); if (p.shield > 0) { d *= 1-this.block(src); if (d<=0) return; } if (s.u_thorn && src) { src.chill = 2.5; src.chK = .5; } p.noes = 2.6; p.hurt = .35; const e = Math.min(p.es, d); p.es -= e; p.life -= d - e; this.fx.quake(Math.min(.5, d / s.maxLife * 2)); play('ouch'); if (p.life <= 0 && s.k_undying && !(p.cdU > 0)) { p.life = s.maxLife * .4; p.cdU = 60; p.inv = 1.5; this.fx.ring(p.x, p.z, 4, .8, ICE); this.fx.burst(p.x, .8, p.z, 50, 5, .9, .35, [.4, 1, 1.5]); play('level'); this.ui?.note('Bất Tử: thoát chết, 60 giây nữa mới dùng lại được'); } if (p.life <= 0) this.die();
  }
  guard() { return this.skills.shield.guard || {}; }
  // whoever stands in the way: the hero, another champion or the fire they all guard
  harm(q, d, elem, src) { if (!q || q === this.p) { this.hurt(d, elem, src); return; } if (q.dead) return; if (q === this.core) { d *= .85 ** (this.boons.wall || 0); q.life -= d; if (this.wave?.log) { this.wave.log.core += d; if (src?.gate !== undefined) this.wave.log.gates[src.gate].leak += d; } q.hit = .3; this.fx.burst(q.x + this.random.cosmetic.r(-1, 1), .8, q.z + this.random.cosmetic.r(-1, 1), 6, 3, .4, .3, [1.4, .6, .2]); play('slam'); if (q.life <= 0) this.fall(); return; } q.life -= d * q.C.tough; q.hurtT = .3; if (q.life <= 0) { this.interrupt(q); q.life = 0; q.dead = 10; if (this.wave?.log) this.wave.log.falls++; this.fx.burst(q.x, .8, q.z, 40, 4, .9, .4, q.C.c); play('roar'); this.ui?.warn(`${q.C.n} gục, 10 giây nữa trở lại`); } }
  blast(x, z, r, d, elem) { for (const q of [this.p, ...this.team, ...(this.core ? [this.core] : [])]) if (!q.dead && hyp(q.x - x, q.z - z) < r + (q === this.core ? q.r : .1) && this.clearHit(x,z,q)) this.harm(q, d * (q === this.core ? .3 : q === this.p ? 1 : .6), elem); }      // a slam is meant to be dodged, which a fire cannot do
  die() { const p = this.p, P = this.P; if(p.dead)return; this.clearInput(); p.shield=0; p.riposteUntil=p.parryUntil=0; Res.resetResource(this); p.life = 0; p.dead = 1; P.deaths++; if (this.wave?.def) { p.back = 6; this.fx.burst(p.x, .8, p.z, 60, 5, 1, .4, GLOW); play('roar'); this.ui?.big('Bạn đã gục', 'Đồng đội giữ thành, 6 giây nữa bạn trở lại.'); this.save?.(); return; } const lose = Math.min(P.xp, D.need(P.lv) * .06); P.xp -= lose; this.fx.burst(p.x, .8, p.z, 60, 5, 1, .4, GLOW); play('roar'); this.ui?.dead(this.wave ? `Bạn trụ được tới đợt ${this.wave.n}. Kỷ lục: ${P.best} đợt.` : `Mất ${Math.round(lose)} kinh nghiệm. Quái trong vùng vẫn còn đó.`); this.save?.(); }
  // Once a boss has been met, falling to it does not mean walking the whole map again.
  checkpoint() {
    const home = this.g.near(this.W.start[0] + 1.6, this.W.start[1] + 1.8), b = this.boss; if (!this.bossSeen || !this.liveTarget(b) || !this.W.end) return home; [b.x, b.z] = this.g.near(...this.W.end); b.y = 0;
    const g = this.g, F = g.field(b.x, b.z, 40), H = g.field(...home, 900); let best = null, d = 1e9;
    for (let i = 0; i < F.length; i++) { const x = i % g.n + .5, z = (i / g.n | 0) + .5, r = hyp(x - b.x, z - b.z); if (F[i] < 15 || F[i] > 30 || r < 14 || H[i] > 1e8 || !g.free(x, z, .5) || this.mobs.some(m => !m.dead && hyp(m.x - x, m.z - z) < 11)) continue; if (F[i] < d) { d = F[i]; best = [x, z]; } } return best || home;
  }
  collect() { const L = [...this.loot]; this.quiet = L.length > 5; for (const l of L) this.take(l); if (this.quiet) this.ui?.note(`Đã gom ${L.length} món rơi trên đường`); this.quiet = false; }      // leaving a run takes everything that already dropped
  waiting(dt) {      // the next wave waits while a boon is offered (30 seconds at most) or the goal was just reached
    if (this.wave.goal) return true; if (!this.draft) return false; if ((this.draft.t -= dt) <= 0) this.pickBoon(this.draft.ids[0]); return true;
  }
  milestone() {      // called once when a wave is cleared
    const w = this.wave, siege = !!w.def; if (En.DRAFTS.includes(w.n)) { this.draft = { n: w.n, t: 30, ids: En.offers(this.random.encounter, this.boons, siege) }; this.ui?.draft?.(this.draft); }
    if (w.n === En.GOAL && !w.won) { w.won = w.goal = true; const id = this.z.id, first = !this.P.runs?.[id]; (this.P.runs ||= {})[id] = (this.P.runs[id] || 0) + 1; this.drop(this.rollGear(this.lv, 0, first ? 3 : 2), this.p.x, this.p.z, this.rewardTag('goal')); for (let i = 0; i < 3; i++) this.drop(D.rollGem(this.R), this.p.x, this.p.z, this.rewardTag('goal')); play('level'); this.ui?.goalWon?.(this.summary()); }
  }
  pickBoon(id) {
    if (!this.draft?.ids.includes(id)) return false; this.draft = null; this.boons[id] = (this.boons[id] || 0) + 1; if (id === 'wall' && this.core) this.core.life = Math.min(this.core.max, this.core.life + this.core.max * .4); this.recalc(); play('up'); this.ui?.draft?.(null); return true;
  }
  pushOn() { if (!this.wave?.goal) return false; this.wave.goal = false; this.wave.t = 6; return true; }
  summary() { const w = this.wave; return { mode: this.z.id, wave: w.n, seed: this.seed, boons: { ...this.boons }, won: !!w.won, deaths: this.runDeaths || 0, ...(w.def ? { core: this.core.life / this.core.max, gold: w.gold, spent: w.spent, log: w.log, ranks: Object.fromEntries(this.team.map(a => [a.champ, a.lv])) } : {}) }; }
  revive() { const p = this.p; this.clearInput(); p.dead = 0; if (this.wave) { this.enter('camp'); return; } this.recalc(true); p.flask = [3, 3]; [p.x, p.z] = this.checkpoint(); this.input.go = null; p.inv = 2; for (const m of this.mobs) if (!m.dead) { m.awake = false; m.st = 'idle'; } }
  // ---- skills ----
  // One pending active skill per hero. Snapshot the ground point on press.
  queueSkill(slot, aim) {
    const id=this.P.bar[slot];
    if(this.p.dead||!id||id==='basic'||!this.sk[id]||!Number.isFinite(aim?.x)||!Number.isFinite(aim?.z))return false;
    this.input.pending={slot,id,x:aim.x,z:aim.z,instance:this.instance,until:this.time+.12};
    return true;
  }
  resolveSkill() {
    const q=this.input.pending;
    if(!q)return;
    if(this.p.dead||q.instance!==this.instance||this.time>q.until||this.P.bar[q.slot]!==q.id||!this.sk[q.id]){
      this.input.pending=null;
      return;
    }
    if(this.p.cast||this.p.cd[q.id]>0)return;
    this.input.pending=null;
    if(this.cast(q.id,{x:q.x,z:q.z}))this.onQueuedCast?.(q);
  }
  cast(id, aim) {
    if (this.p.dead || !aim || !Number.isFinite(aim.x) || !Number.isFinite(aim.z) || (aim.m && !this.liveTarget(aim.m))) return false;
    if (id === 'basic') { this.hand = aim; return true; }
    const p = this.p, o = this.sk[id], k = this.skills[id], s = this.s; if (!o || p.dead || p.cast || (p.cd[id] || 0) > 0) return false; if (Res.blocked(this, id)) { if (!(p.noT > 0)) { p.noT = .8; play('no'); this.ui?.warn('Quá nhiệt, chờ nguội bớt'); } return false; } if (s.k_blood ? p.life <= o.cost * .8 : p.mana < o.cost) { if (!(p.noT > 0)) { p.noT = .8; play('no'); this.ui?.warn(s.k_blood ? 'Không đủ máu' : 'Không đủ năng lượng'); } return false; }
    if (s.k_blood) p.life -= o.cost * .8; else p.mana -= o.cost; const a = { x: aim.x, z: aim.z }; p.cd[id] = o.cd; p.sw=0; p.cast = { id, t: 0, d: o.cast, a, fired: false, castId:++this.actionSerial, instance:this.instance, startedAt:this.time };
    this.castPhase(p.cast,'windup'); if (hyp(a.x - p.x, a.z - p.z) > .1) p.ang = Math.atan2(a.x - p.x, a.z - p.z); p.castN = (p.castN || 0) + 1; return true;
  }
  shoot(x, z, a, sp, o) { this.shots.push({ x, z, vx: Math.sin(a) * sp, vz: Math.cos(a) * sp, l: 1.5, r: .35, seen: new Set(), ...o }); }
  fire(id, a, castId) {
    const p = this.p, o = this.sk[id], s = this.s, fx = this.fx, ang = Math.atan2(a.x - p.x, a.z - p.z); Res.onRelease(this, id); const action=castId===undefined?this.action(p):{id:castId,generation:this.instance,epoch:p.actionEpoch||0,owner:p}, n = 1 + o.echo + (s.u_echo && this.random.combat() < .2 ? 1 : 0); for (let e = 0; e < (this.skills[id].dmg ? n : 1); e++) this.afterPlayer(e * .22, () => this.go(id, a, ang, o),action); play(id); if (id === 'blink') { } else fx.quake(.06);
  }
  novaAt(x, z, r, id, mul = 1) {
    const fx = this.fx, F = this.hero.form, c = GLOW, n = F === 'arrow' ? 18 : 26; if (F === 'slash') { for (let i = 0; i < 3; i++) this.afterPlayer(i * .09, () => fx.slash(x, z, i * 2.1, r * 1.05, c, .3, 3.0)); } else fx.ring(x, z, r * 1.12, .55, F === 'orbs' ? [.2, .8, 1.5] : c);
    for (let i = 0; i < n; i++) { const a = i / n * TAU; if (F === 'orbs') fx.spike(x + Math.sin(a) * r * .72, z + Math.cos(a) * r * .72, this.random.cosmetic.r(.5, 1.1), .6, a, .28, .06); if (F === 'arrow') this.shoot(x, z, a, 24, { l: r / 24, kind: 'dart', ghost: 1, s: .9 }); else if (F === 'punch') fx.p(x + Math.sin(a) * r * .6, .2, z + Math.cos(a) * r * .6, Math.sin(a) * 2, this.random.cosmetic.r(1, 3), Math.cos(a) * 2, .6, .7, .62, .5, .36, -.5); if (F !== 'slash') for (let j = 0; j < (F === 'fire' ? 3 : 1); j++) fx.p(x, .4 + j * .3, z, Math.sin(a) * r * this.random.cosmetic.r(1.8, 2.4), .5, Math.cos(a) * r * this.random.cosmetic.r(1.8, 2.4), .42, F === 'fire' ? .8 : .5, ...(F === 'orbs' ? [.25, .8, 1.4] : c)); }
    if (F === 'punch') fx.quake(.35); const go = () => { for (const m of [...this.mobs]) if (!m.dead && hyp(m.x - x, m.z - z) < r + m.r && this.clearHit(x,z,m)) this.hit(m, id, mul); }; go(); for (let i = 1; i < (this.skills[id].hits || 1); i++) this.afterPlayer(i * .22, go);
  }
  go(id, a, ang, o) {
    const p = this.p, fx = this.fx, s = this.s, F = this.hero.form, c = GLOW; if (p.dead) return;
    if (id === 'basic') this[{ orbs: 'volley', fire: 'hurl', arrow: 'loose', slash: 'cleave', punch: 'jab' }[F]](a, o, ang);
    if (id === 'nova') this.novaAt(p.x, p.z, o.r, id);
    if (id === 'spikes') {
      const st = this.skills[id].long || 7, len = 1.25 * Math.sqrt(o.aoe), seen = new Set(), px = p.x, pz = p.z; if (F === 'arrow') this.shoot(px, pz, ang, len / .025, { l: st * .025, kind: 'dart', ghost: 1, s: 2.6 });
      for (let i = 1; i <= st; i++) { const x = px + Math.sin(ang) * i * len, z = pz + Math.cos(ang) * i * len; if (!this.clearHit(px,pz,{x,z})) break; this.afterPlayer(i * (F === 'arrow' ? .025 : .035), () => {
        if (F === 'orbs') { fx.ring(x, z, o.r * 1.3, .3, [.1, .5, .9], 3); for (let j = 0; j < 5; j++) fx.spike(x + this.random.cosmetic.r(-.6, .6) * o.r, z + this.random.cosmetic.r(-.6, .6) * o.r, this.random.cosmetic.r(.7, 1.5) * (.8 + i * .05), .35, ang + this.random.cosmetic.r(-.8, .8), .5); fx.shard(x, .3, z, 2, 3, .7); }
        else if (F === 'fire') { fx.ring(x, z, o.r * 1.3, .4, c, 3); for (let j = 0; j < 14; j++) fx.p(x + this.random.cosmetic.r(-.6, .6) * o.r, this.random.cosmetic.r(.1, .8), z + this.random.cosmetic.r(-.6, .6) * o.r, Math.sin(ang) * 2, this.random.cosmetic.r(1, 4), Math.cos(ang) * 2, this.random.cosmetic.r(.3, .7), this.random.cosmetic.r(.5, 1), 1.4, this.random.cosmetic.r(.35, .75), .1, .8); }
        else if (F === 'arrow') fx.ring(x, z, o.r, .25, c, 3); else if (F === 'slash') { fx.ring(x, z, o.r * 1.3, .4, c, 3); for (let j = 0; j < 4; j++) fx.spike(x + this.random.cosmetic.r(-.6, .6) * o.r, z + this.random.cosmetic.r(-.6, .6) * o.r, this.random.cosmetic.r(.4, .9), .4, ang + this.random.cosmetic.r(-.9, .9), .35, 0, 1); fx.burst(x, .1, z, 7, 4, .5, .4, [.5, .38, .24], 7); }
        else { fx.ring(x, z, o.r * 1.5, .3, c, 0, .7); fx.burst(x, .8, z, 8, 3, .35, .5, c); }
        for (const m of [...this.mobs]) if (!m.dead && !seen.has(m) && hyp(m.x - x, m.z - z) < o.r + m.r && this.clearHit(x,z,m)) { seen.add(m); this.hit(m, id); } }); } fx.quake(.18); }
    if (id === 'blink') {
      const d = Math.min(o.r, hyp(a.x - p.x, a.z - p.z)), [x,z]=movementEnd(this.g,p.x,p.z,Math.sin(ang)*d,Math.cos(ang)*d,F==='orbs'||F==='fire');
      if (F === 'orbs' || F === 'fire') for (const [X, Z] of [[p.x, p.z], [x, z]]) { fx.burst(X, .9, Z, 26, 3, .5, .4, c); fx.ring(X, Z, 1.8, .4, ICE); } else { const l = hyp(x - p.x, z - p.z); for (let q = 0; q < l; q += .35) for (let j = 0; j < 2; j++) fx.p(p.x + (x - p.x) * q / l + this.random.cosmetic.r(-.3, .3), this.random.cosmetic.r(.2, 1.2), p.z + (z - p.z) * q / l + this.random.cosmetic.r(-.3, .3), 0, .4, 0, this.random.cosmetic.r(.2, .5), .5, ...c, .6); }
      if (s.u_step && this.sk.nova) this.novaAt(p.x, p.z, this.sk.nova.r * .8, 'nova', .8); p.x = x; p.z = z; p.inv = .25; this.input.go = null;
      if (o.dmg) { const r = 2.3 * Math.sqrt(o.aoe); fx.ring(x, z, r * 1.1, .4, c); fx.burst(x, .1, z, 20, 5, .5, .45, [.55, .42, .28], 6); fx.quake(.4); play('slam'); for (const m of [...this.mobs]) if (!m.dead && hyp(m.x - x, m.z - z) < r + m.r && this.clearHit(x,z,m)) { this.hit(m, id); if (!m.dead && !m.boss && m.st !== 'leap') { const l = hyp(m.x - x, m.z - z) || 1; this.step(m, m.x - x, m.z - z, Math.min(1.2, 1.6 / l)); } } } }
    if (id === 'storm') { const fo = this.skills.storm.follow, d = hyp(a.x - p.x, a.z - p.z), q = fo ? 0 : Math.min(1, 11 / (d || 1)), [x,z]=movementEnd(this.g,p.x,p.z,(a.x-p.x)*q,(a.z-p.z)*q,true,0); this.areas.push({ k: 'storm', x, z, r: o.r, l: o.dur, t: 0, id, fo }); if (!fo) fx.ring(x, z, o.r, o.dur, ICE, 2); }
    if (id === 'shield') { p.shield = o.dur;
      if (this.P.champ==='warrior') p.parryUntil=this.time+.15;
       fx.ring(p.x, p.z, 2.4, .5, c); fx.burst(p.x, 1, p.z, 24, 2, .6, .3, c); }
  }
  // ---- basic attacks of the other four champions; the first strike goes to the target, the others look for more monsters ----
  foes(t, r, n) { const p = this.p; return t.hp > 0 ? this.mobs.filter(m => m !== t && !m.dead && m.awake && hyp(m.x - p.x, m.z - p.z) < r + m.r && this.g.sight(p.x, p.z, m.x, m.z)).sort((a, b) => hyp(a.x - t.x, a.z - t.z) - hyp(b.x - t.x, b.z - t.z)).slice(0, n) : []; }
  hurl(t, o) { const n = o.proj, more = this.foes(t, o.r, n), gap = Math.min(.08, .4 / n); for (let i = 0; i < n; i++) this.afterPlayer(i * gap, () => { const p = this.p; if (p.dead) return; const tg = i % 2 && more.length ? more[(i >> 1) % more.length] : t, a = Math.atan2(tg.x - p.x, tg.z - p.z), x = p.x + Math.sin(a) * .45, z = p.z + Math.cos(a) * .45; this.shoot(x, z, a + (i ? (i % 2 ? 1 : -1) * .12 * Math.min(3, i) : 0), 12, { id: 'basic', y: 1.5, tg, home: 1, age: .15, pierce: o.pierce, chain: o.chain, kind: 'fire', boom: 1.5 * Math.sqrt(o.aoe), s: i ? 1.7 : 2.2, l: 1.6 }); this.fx.burst(x, 1.4, z, 6, 2, .25, .35, GLOW); }); }
  loose(t, o) { const n = o.proj, more = this.foes(t, o.r, n), gap = Math.min(.05, .3 / n); for (let i = 0; i < n; i++) this.afterPlayer(i * gap, () => { const p = this.p; if (p.dead) return; const tg = i && more.length ? more[(i - 1) % more.length] : t, d = hyp(tg.x - p.x, tg.z - p.z) || 1; this.shoot(p.x, p.z, Math.atan2(tg.x - p.x, tg.z - p.z) + (tg === t ? this.random.combat.r(-.35, .35) * Math.min(.3, .3 / d) : 0), 25, { id: 'basic', y: 1.05, pierce: o.pierce, chain: o.chain, kind: 'dart', s: 1.15, l: (o.r + 2) / 25 }); }); }
  cleave(t, o, ang) {
    const p = this.p, side = this.side = !this.side; this.fx.slash(p.x, p.z, ang, o.r * 1.12, GLOW, .26, side ? 1.2 : -1.2); for (const m of [...this.mobs]) if (!m.dead) { const d = hyp(m.x - p.x, m.z - p.z); if (d < o.r + m.r && this.clearHit(p.x,p.z,m) && (d < .9 || Math.abs(ang2(Math.atan2(m.x - p.x, m.z - p.z) - ang)) < 1.25)) this.hit(m, 'basic'); } if (t.hp > 0 && this.clearHit(p.x,p.z,t)) this.splash(t, this.s.touch / 100, 1.6);
    const n = o.proj - 1, more = this.foes(t, 7.5, n); for (let i = 0; i < n; i++) this.afterPlayer(.05 + i * .05, () => { if (p.dead) return; const tg = more[i % (more.length || 1)] || t; this.shoot(p.x, p.z, (more.length ? Math.atan2(tg.x - p.x, tg.z - p.z) : ang + (i - (n - 1) / 2) * .28), 15, { id: 'basic', mul: this.hero.part, pierce: 2 + o.pierce, chain: o.chain, kind: 'wave', y: .8, r: .65, s: 1, l: .52 }); });
  }
  jab(t, o, ang) {
    const p = this.p, x = p.x + Math.sin(ang) * Math.min(o.r, 1.5), z = p.z + Math.cos(ang) * Math.min(o.r, 1.5); if (t.hp > 0 && !t.dead && hyp(t.x-p.x,t.z-p.z)<o.r+t.r && this.clearHit(p.x,p.z,t)) { Res.onCombo(this); this.hit(t, 'basic'); this.fx.ring(t.x, t.z, .9, .2, GLOW, 0, .9); } for (const m of [...this.mobs]) if (m !== t && !m.dead && hyp(m.x - x, m.z - z) < 1.15 + m.r && this.clearHit(p.x,p.z,m)) this.hit(m, 'basic', .6); if (t.hp > 0 && this.clearHit(p.x,p.z,t)) this.splash(t, this.s.touch / 100, 1.6); this.fx.burst(x, .9, z, 6, 3, .22, .4, GLOW);
    const n = o.proj - 1, more = this.foes(t, 5.5, n); for (let i = 0; i < n; i++) this.afterPlayer(.05 + i * .045, () => { if (p.dead) return; const tg = more[i % (more.length || 1)] || t; this.shoot(p.x, p.z, Math.atan2(tg.x - p.x, tg.z - p.z) + (more.length ? 0 : this.random.combat.r(-.2, .2)), 17, { id: 'basic', mul: this.hero.part, pierce: 1 + o.pierce, chain: o.chain, kind: 'fist', r: .45, s: 2.3, l: .36 }); });
  }
  // ---- the ice orbs that circle the player and throw the basic attack ----
  orbAt(i, n, back = 0) {
    // Equal phase offsets keep five charged cores apart at the camera's elevation.
    // Use the same path for trails, touch damage and projectile origins.
    if (n===5) {
      const p=this.p,a=(p.oa||0)*1.65+i*TAU/5-back;
      const radius=1.55+.035*Math.sin(2*a);
      return [p.ox+radius*Math.cos(a),1.30+.10*Math.sin(2*a),p.oz+radius*Math.sin(a)];
    }
    const p = this.p, [h, r, t, v] = PATHS[i % 6], az = i * 2.4 + (i > 5 ? .8 : 0), a = (p.oa || 0) * v + i * 2.1 - back * Math.sign(v), c = Math.cos(a) * r, d = Math.sin(a) * r, e = d * Math.cos(t);
    return [p.ox + c * Math.cos(az) - e * Math.sin(az), h + d * Math.sin(t) + .06 * Math.sin(this.time * 2.1 + i * 1.9), p.oz + c * Math.sin(az) + e * Math.cos(az)];
  }
  orbit(dt) {
    const p = this.p, s = this.s, n = this.sk.basic.orbs, k = Math.min(1, dt * 13); if (p.ox === undefined || hyp(p.x - p.ox, p.z - p.oz) > 3) { p.ox = p.x; p.oz = p.z; } p.ox += (p.x - p.ox) * k; p.oz += (p.z - p.oz) * k; p.oa = (p.oa || 0) + dt; if (this.hero.form !== 'orbs') return; p.kick ||= []; for (let i = 0; i < n; i++) p.kick[i] = Math.max(0, (p.kick[i] || 0) - dt * 4);
    if (s.touch && !p.dead) for (let i = 0; i < n; i++) { const [x, , z] = this.orbAt(i, n); for (const m of this.mobs) if (!m.dead && !(m.tc > this.time) && hyp(m.x - x, m.z - z) < m.r + .28) { m.tc = this.time + .5; p.kick[i] = 1; this.hit(m, 'basic', s.touch / 100); } }
  }
  // each orb in turn throws a bolt out to one side, which then bends in on its target; every other bolt looks for a second monster
  volley(t, o) {
    const p = this.p, g = this.g, n = o.proj, N = o.orbs, gap = Math.min(.055, .32 / n), more = t.hp > 0 ? this.mobs.filter(m => m !== t && !m.dead && m.awake && hyp(m.x - p.x, m.z - p.z) < o.r && g.sight(p.x, p.z, m.x, m.z)).sort((a, b) => hyp(a.x - t.x, a.z - t.z) - hyp(b.x - t.x, b.z - t.z)).slice(0, n) : [];
    for (let i = 0; i < n; i++) this.afterPlayer(i * gap, () => {
      if (p.dead) return; const tg = i % 2 && more.length ? more[(i >> 1) % more.length] : t, k = i % N; let [x, y, z] = this.orbAt(k, N); p.kick[k] = 1; if (g.at(x, z) === 1 || !g.sight(x, z, tg.x, tg.z)) { x = p.x; z = p.z; }
      const wide = (i % 2 ? 1 : -1) * ((this.side = !this.side) ? 1 : -1) * this.random.combat.r(.75, 1.35) * clamp(hyp(tg.x - x, tg.z - z) / 5, .3, 1); let off = 0; const to = () => Math.atan2(tg.x - x, tg.z - z);
      const pick = [wide, -wide, wide * .5, -wide * .5, 0].find(q => this.arrives(x, z, to() + q, tg)); if (pick === undefined) { x = p.x; z = p.z; } else off = pick;
      this.shoot(x, z, to() + off, 9, { id: 'basic', kind: 'ice', y, tg, home: 1, age: 0, pierce: o.pierce, chain: o.chain, s: .72, l: 1.9 }); this.fx.burst(x, y, z, 5, 1.6, .25, .2, [.4, .9, 1.4]);
    });
  }
  // flies the bend in advance: does a bolt thrown this way reach the target before a wall?
  arrives(x, z, a, tg) { const s = { x, z, y: 1, vx: Math.sin(a) * 9, vz: Math.cos(a) * 9, home: 1, age: 0, tg: { x: tg.x, z: tg.z, hp: 1 } }; for (let i = 0; i < 70; i++) { this.steer(s, 1 / 40); const X=s.x+s.vx/40,Z=s.z+s.vz/40,wall=wallTime(this.g,s.x,s.z,X,Z); if(impacts([tg],s.x,s.z,X,Z,.7,()=>0,wall).length)return true; if(wall!==Infinity)return false; s.x=X;s.z=Z; } return false; }
  steer(s, dt) {
    s.age += dt; s.y += (.95 - s.y) * Math.min(1, dt * 4); if (s.tg.dead) { let b = 6; for (const m of this.mobs) if (!m.dead && !s.seen.has(m)) { const d = hyp(m.x - s.x, m.z - s.z); if (d < b && this.g.sight(s.x, s.z, m.x, m.z)) { b = d; s.tg = m; } } }
    if (hyp(s.tg.x - s.x, s.tg.z - s.z) < .5 && !(s.tg.hp > 0)) { s.home = 0; return; } const a = turn(Math.atan2(s.vx, s.vz), Math.atan2(s.tg.x - s.x, s.tg.z - s.z), (2.5 + s.age * 24) * dt), v = Math.min(20, 9 + s.age * 22); s.vx = Math.sin(a) * v; s.vz = Math.cos(a) * v;
  }
  tele(x, z, r, t, dmg, elem = 0, then, action=null) { if(!this.actionValid(action))return; const visual=this.fx.ring(x,z,r,t,RED,1); const a={k:'tele',x,z,r,l:t,f:t,dmg,elem,then,action,visual,visualToken:visual?.token}; this.areas.push(a); return a; }
  flask(i) { const p = this.p; if (p.dead || p.flask[i] < 1 || p.fT[i] > 0) { play('no'); return; } p.flask[i]--; p.fT[i] = 2.2; play('flask'); }
  // the basic attack has its own rhythm: it never costs mana and never stops the player from running
  auto(dt) {
    const p = this.p, o = this.sk.basic, near = m => hyp(m.x - p.x, m.z - p.z), can = m => !m.dead && near(m) < o.r + m.r && this.g.sight(p.x, p.z, m.x, m.z); p.at = Math.max(0, (p.at || 0) - dt * (p.shield > 0 ? 1 + (this.guard().cs || 0) : 1)); p.sw = Math.max(0, (p.sw || 0) - dt); const h = this.hand; this.hand = null; if(this.focus && !this.liveTarget(this.focus))this.focus=null; let t = null;
    if (h?.m && this.liveTarget(h.m)) { this.focus = h.m; this.input.want=null; if (!can(h.m)) { if (!this.input.go || hyp(this.input.go.x - h.m.x, this.input.go.z - h.m.z) > 1) { const [x, z] = this.g.near(h.m.x, h.m.z); this.input.go = { x, z, near: 1 }; } return; } this.input.go = null; t = h.m; } else if (h && !h.m) t = h; if (p.cast || p.at > 0) return;
    if (!t && this.P.auto) { if (this.focus && can(this.focus) && this.focus.awake) t = this.focus; else { let b = 1e9; for (const m of this.mobs) if (!m.dead && m.awake) { const d = near(m) - (m.rar > 1 ? 1 : 0); if (d < b && can(m)) { b = d; t = m; } } } if (!t && this.hero.melee && !this.input.go && !this.input.dx && !this.input.dz && p.move < .5) { let b = 6; for (const m of this.mobs) if (!m.dead && m.awake) { const d = near(m); if (d < b && this.safeApproach(m) && this.g.sight(p.x, p.z, m.x, m.z, 0, .4)) { b = d; t = m; } } if (t) this.input.go = { x: t.x, z: t.z, near: Math.max(.8, o.r * .75), auto: 1 }; t = null; } } if (!t) return; if (this.input.go?.auto) this.input.go = null;
    const a = Math.atan2(t.x - p.x, t.z - p.z); p.at = o.cast; p.sw = p.swd = Math.min(.5, o.cast); if (p.move < .5) { p.ang = a; p.castN = (p.castN || 0) + 1; } this.shoots = (this.shoots || 0) + 1; Res.onBasicCast(this); const action=this.action(p); for (let e = 0; e <= o.echo; e++) this.afterPlayer(.07 + e * .16, () => { if (this.sk.basic === undefined || p.dead || (t.eid!==undefined && !this.currentMob(t))) return; play('basic'); this.go('basic', t, Math.atan2(t.x - p.x, t.z - p.z), o); },action);
  }
  // ---- one step ----
  tick(dt) {
    this.time += dt; const p = this.p, s = this.s, g = this.g, generation=this.instance; for (const l of this.later) l.t -= dt; const due = this.later.filter(l => l.t <= 0); if (due.length) { this.later = this.later.filter(l => l.t > 0); for (const l of due) { if(l.generation===generation && this.actionValid(l.action)) { const prev=this.runningAction; this.runningAction=l.action; try {l.f();} finally {this.runningAction=prev;} } if(this.instance!==generation)return; } }
    if (this.P.champ==='warrior' && !p.dead && !(p.shield>0)) p.guardMeter=Math.min(100,(p.guardMeter??100)+20*dt);
    for (const k in p.sip) p.sip[k] = Math.min(1, p.sip[k] + dt); if (!p.dead) Res.tickResource(this, dt);
    for (const k in p.cd) p.cd[k] = Math.max(0, p.cd[k] - dt); if (p.dead && p.back > 0 && (p.back -= dt) <= 0 && this.core?.life > 0) { p.dead = 0; [p.x, p.z] = this.g.near(this.W.start[0], this.W.start[1]); this.recalc(true); p.inv = 2; p.flask = p.flask.map(v => Math.max(v, 1)); this.input.go = null; this.fx.ring(p.x, p.z, 3, .6, ICE); } for (const k of ['hurt', 'shield', 'inv', 'noT', 'noes', 'cdU']) p[k] = Math.max(0, (p[k] || 0) - dt); if (!p.dead) { p.mana = Math.min(s.maxMana, p.mana + s.manaR * dt); p.life = Math.min(s.maxLife, p.life + s.lifeR * dt); if (!p.noes) p.es = Math.min(s.maxEs, p.es + s.maxEs * .22 * dt); for (const i of [0, 1]) if (p.fT[i] > 0) { p.fT[i] -= dt; const v = dt / 2.2 * .55; if (i) p.mana = Math.min(s.maxMana, p.mana + s.maxMana * v * 1.3); else p.life = Math.min(s.maxLife, p.life + s.maxLife * v); } this.resolveSkill(); this.walk(dt); if(this.instance!==generation)return; this.orbit(dt); this.auto(dt); }
    if (p.cast) {
      const c=p.cast;
      c.t+=dt;
      if(!c.fired && c.t>=c.d*CAST_RELEASE){
        c.fired=true;
        this.castPhase(c,'active');
        this.fire(c.id,c.a,c.castId);
      } else if(c.phase==='active')this.castPhase(c,'recovery');
      if(c.t>=c.d){p.cast=null;this.castPhase(c,'finished');}
    }
    if ((this.pfT -= dt) <= 0) { this.pfT = .22; g.field(p.x, p.z, this.wave ? 60 : 34, this.pf); }
    this.think(dt); if (this.team.length) this.allies(dt); this.fly(dt); this.ground(dt); if (this.wave) this.waves(dt); for (const t of this.texts) t.l -= dt; this.texts = this.texts.filter(t => t.l > 0); this.pull(dt);
  }
  // anything lying close flies to the player and is picked up
  pull(dt) { const p = this.p; for (const l of [...this.loot]) { l.t += dt; if (p.dead || l.t < .45) continue; const d = hyp(p.x - l.x, p.z - l.z); if (!l.fly && d > PICK) continue; l.fly = (l.fly || 5) + 40 * dt; const v = l.fly * dt; if (d <= v + .5) this.take(l); else { l.x += (p.x - l.x) / d * v; l.z += (p.z - l.z) / d * v; } } }
  walk(dt) {
    const p = this.p, i = this.input, g = this.g; let dx = i.dx, dz = i.dz; p.move = 0; const slow = p.slow > 0 ? .6 : 1; p.slow = Math.max(0, (p.slow || 0) - dt);
    if (p.cast) return; if (dx || dz) { i.go = null; i.want = null; } else if (i.go) { const q = i.go; if (q.auto && (!this.P.auto || !this.safeApproach(q))) { i.go = i.want = null; return; } const d = hyp(q.x - p.x, q.z - p.z); if (d < (q.near || .18)) { i.go = null; if (i.want) { const w = i.want; i.want = null; w(); } return; }
      if (g.sight(p.x, p.z, q.x, q.z, 0, .4)) { dx = (q.x - p.x) / d; dz = (q.z - p.z) / d; } else { if (!q.F) q.F = g.field(q.x, q.z, 500); const v = g.down(q.F, p.x, p.z); if (!v || q.F[g.i(p.x, p.z)] > 1e8) { i.go = i.want = null; return; } [dx, dz] = v; } } else return;
    const l = hyp(dx, dz) || 1, v = this.s.speed * slow * (p.shield > 0 ? 1 + (this.guard().ms || 0) : 1) * dt, x0 = p.x, z0 = p.z; dx /= l; dz /= l; g.slide(p, dx * v, dz * v); p.ang = Math.atan2(dx, dz); const mv = hyp(p.x - x0, p.z - z0); p.move = mv / dt; if (mv < v * .15) { if ((p.stuck = (p.stuck || 0) + dt) > .35) { i.go = null; i.want = null; p.stuck = 0; } } else p.stuck = 0;
  }
  play(m, clip, mix = .14) { if (m.clip === clip && clip !== 'atk') return; m.pc = m.clip; m.pt = m.ct; m.mix = 1; m.mixK = 1 / mix; m.clip = clip; m.ct = 0; }
  // the nearest champion within reach, or else the fire; asked again a few times a second
  prey(m) { if (!this.core) return this.p; if (m.tg && !m.tg.dead && this.time < m.tgT) return m.tg; m.tgT = this.time + this.random.combat.r(.3, .6); let b = 1e9, t = this.core; if (this.wave?.late > 30 && !m.boss) return m.tg = t;      // stragglers stop trading shots from afar and walk to the fire
    for (const q of [this.p, ...this.team]) if (!q.dead) { const d = hyp(q.x - m.x, q.z - m.z), pull = q.champ === 'warrior' && q.lv ? q.lv >= 3 ? 9 : 7 : q.C?.melee || q === this.p && this.hero.melee ? 5.5 : 3.6; if (d < pull && d < b && this.g.sight(m.x, m.z, q.x, q.z)) { b = d; t = q; } } return m.tg = t; }
  think(dt) {
    const g = this.g, H = new Map(), key = (x, z) => (x >> 1) * 999 + (z >> 1), live = this.mobs; for (const m of live) if (!m.dead && m.awake) { const k = key(m.x, m.z); (H.get(k) || H.set(k, []).get(k)).push(m); }
    const busy = new Map(), tokens = t => busy.get(t) || busy.set(t, { melee: 0, ranged: 0 }).get(t); for (const m of live) if (!m.dead && m.st === 'atk' && !m.boss && m.rar < 2) tokens(m.tg || this.p)[MOBS[m.k].shot ? 'ranged' : 'melee']++;
    for (const m of live) {
      m.mix = Math.max(0, m.mix - dt * (m.mixK || 7)); m.flash = Math.max(0, m.flash - dt); if (m.dead) { m.dead += dt; m.ct = Math.min(1, m.dead / .7); continue; }
      if (m.dot > 0) { const d = Math.min(m.dot, (m.dot * .7 + m.max * .004) * dt); m.dot -= d; m.dt2 = (m.dt2 || 0) + d; if ((m.dtT = (m.dtT || 0) + dt) > .5 || m.dot === 0) { const v = m.dt2; m.dt2 = m.dtT = 0; this.fx.burst(m.x, .8, m.z, 3, 1.4, .4, .3, m.hot ? [1.4, .5, .1] : [.9, .08, .06]); this.sap(m, v, m.hot ? '#ffb15c' : '#ff9a9a'); if (m.dead) continue; } }
      if (m.practice) {
        m.chill-=dt;
        m.frz=Math.max(0,m.frz-dt);
        continue;
      }
      const p = this.prey(m), big = p === this.core ? p.r : 0, dp = hyp(p.x - m.x, p.z - m.z) - big; if (!m.awake) { m.ct += dt * .45; if (dp < (m.boss ? 12 : 10.5) && !p.dead && g.sight(m.x, m.z, p.x, p.z)) { m.awake = true; if (m.pack) this.wake(m.pack); if (m.boss) { this.bossSeen = true; play('roar'); this.ui?.big(m.name, this.z.d); this.fx.quake(.8); } } continue; }
      if (m.brokenUntil>this.time) continue;
      if (m.frz > 0) { m.frz -= dt; continue; } m.chill -= dt; m.fb = Math.max(m.fb > 0 ? 0 : m.fb, m.fb - dt * .06 * Math.sign(m.fb)); if (m.fb < 0) m.fb = Math.min(0, m.fb + dt * .25); const sl = m.chill > 0 ? 1 - Math.max(m.chK, m.flood > this.time ? .4 : 0) : 1, d = dt * sl; if (m.regen) m.hp = Math.min(m.max, m.hp + m.max * m.regen * dt); m.cd -= d; m.t += d;
      if (m.boss) this.phases(m); if (m.dead) continue; if (m.role === 'mender') this.mend(m, d);
      const B = MOBS[m.k], tx = p.x, tz = p.z, dd = dp, rng = m.rng * (B.shot ? 1 : Math.max(1, m.s / B.s)) + m.r * .3;
      if (m.st === 'atk') { m.ct = m.at / m.ad; m.at += d; if (!m.hitd && m.ct >= .45) { m.hitd = true; this.strike(m, rng); } if (m.at >= m.ad) { m.st = 'chase'; m.cd = m.atk * this.random.combat.r(.35, .75); } continue; }
      if (m.st === 'leap') { m.lt += d / .42; const q = Math.min(1, m.lt); m.x = m.l0[0] + (m.l1[0] - m.l0[0]) * q; m.z = m.l0[1] + (m.l1[1] - m.l0[1]) * q; m.y = Math.sin(q * Math.PI) * 1.5; if (q >= 1) { m.st = 'chase'; m.y = 0; if (hyp(p.x - m.x, p.z - m.z) < 1.5 + big && this.clearHit(m.x,m.z,p)) this.harm(p, m.dmg * 1.2, 0, m); m.cd = .5; } continue; }
      if (p.dead) { this.play(m, 'idle'); m.ct += d * .4; continue; } const see = B.shot || dd < 6 ? g.sight(m.x, m.z, tx, tz) : true; m.see = see;
      if (dd < rng && see) { m.ang = turn(m.ang, Math.atan2(tx - m.x, tz - m.z), d * 9); const T = tokens(p), lane = B.shot ? 'ranged' : 'melee', free = m.boss || m.rar > 1 || big || T[lane] < En.TOKENS[lane]; if (m.cd <= 0 && free) { if (m.boss && this.bossMove(m, dp)) continue; if (m.role === 'captain') { this.aimed(m, p); continue; } if (!m.boss && m.rar < 2) T[lane]++; m.st = 'atk'; m.at = 0; m.ad = Math.max(.5, m.atk * .72); m.hitd = false; this.play(m, 'atk', .1); if (B.slam) m.sl = [m.x + Math.sin(m.ang) * 1.4 * m.s / 1.5, m.z + Math.cos(m.ang) * 1.4 * m.s / 1.5]; if (B.slam) this.tele(...(m.sl || [m.x, m.z]), B.slam * m.s / B.s, m.ad * .45 / sl, m.dmg, 0, undefined, this.action(m)); } else { this.play(m, 'idle'); m.ct += d * .5; if (B.shot && dp < 4) this.step(m, m.x - p.x, m.z - p.z, m.sp * .8 * d); } continue; }
      if (m.boss && m.cd <= 0 && this.bossMove(m, dp)) continue; if (B.leap && !big && dp < 6 && dp > 3 && m.cd <= 0 && this.random.combat() < d * 1.6 && see) { const q = hyp(p.x - m.x, p.z - m.z), e = g.near(p.x - (p.x - m.x) / q * .7, p.z - (p.z - m.z) / q * .7); if (g.sight(m.x, m.z, ...e, 0)) { m.st = 'leap'; m.lt = 0; m.l0 = [m.x, m.z]; m.l1 = e; m.ang = Math.atan2(p.x - m.x, p.z - m.z); this.play(m, 'atk', .08); m.ct = .3; continue; } }
      let v; if (g.sight(m.x, m.z, tx, tz, 0, .43)) v = [(tx - m.x) / (hyp(tx - m.x, tz - m.z) || 1), (tz - m.z) / (hyp(tx - m.x, tz - m.z) || 1)]; else v = g.down(p === this.p ? this.pf : this.cf || this.pf, m.x, m.z); if (!v) { this.play(m, 'idle'); m.ct += d * .4; if (this.wave) v = [(tx - m.x) / dd, (tz - m.z) / dd]; else continue; }
      let px = 0, pz = 0; const kx = m.x >> 1, kz = m.z >> 1; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of H.get((kx + a) * 999 + kz + b) || []) if (q !== m) { const X = m.x - q.x, Z = m.z - q.z, l = hyp(X, Z), w = m.r + q.r + .12; if (l < w && l > .001) { const c = q.r < m.r * .7 ? .2 : 1; px += X / l * (w - l) / w * c; pz += Z / l * (w - l) / w * c; } } this.play(m, 'run'); m.ct += d * m.sp * .40 / Math.sqrt(m.s / 1.25); this.step(m, v[0] + px * 2, v[1] + pz * 2, m.sp * d * (this.core && dp > 13 ? 1.6 : 1)); m.ang = turn(m.ang, Math.atan2(v[0] + px, v[1] + pz), d * 8);
    }
    if (live.some(m => m.dead > (m.gone ? .02 : 9))) this.mobs = live.filter(m => !(m.dead > (m.gone ? .02 : 9))); if (this.mobs.length > 330) { const i = this.mobs.findIndex(m => m.dead); if (i >= 0) this.mobs.splice(i, 1); }
  }
  step(m, x, z, v) { const l = hyp(x, z) || 1; this.g.slide(m, x / l * v, z / l * v, Math.min(.42, m.r * .8)); }
  strike(m, rng) {
    const p = m.tg || this.p, big = p === this.core ? p.r : 0, B = MOBS[m.k]; if (B.slam) { play('slam'); this.fx.quake(.4); const q = m.sl || [m.x, m.z]; m.sl = null; this.fx.burst(q[0], .1, q[1], 14, 4, .5, .4, [.35, .28, .22], 6); return; }
    if (B.shot) { play('shot'); const n = m.boss ? 9 : B.fan || 1, a = Math.atan2(p.x - m.x, p.z - m.z); for (let i = 0; i < n; i++) this.shoot(m.x + Math.sin(m.ang) * .5, m.z + Math.cos(m.ang) * .5, a + (i - (n - 1) / 2) * .24, B.shot, { foe: 1, kind: B.elem ? 'soul' : 'arrow', s: B.elem ? .8 : 1, dmg: m.dmg, elem: B.elem, l: 2.2, r: B.elem ? .36 : .28, src: m }); return; }
    const d = hyp(p.x - m.x, p.z - m.z) - big, a = Math.abs(ang(Math.atan2(p.x - m.x, p.z - m.z) - m.ang)); if (d < rng + .45 && a < 1.1 && this.clearHit(m.x,m.z,p)) this.harm(p, m.dmg * this.random.combat.r(.85, 1.15), B.elem, m);
  }
  aimed(m, p) {      // the captain draws the line first, then the arrows land along it
    const action = this.action(m), a = Math.atan2(p.x - m.x, p.z - m.z), R = En.ROLES.captain; m.st = 'atk'; m.at = 0; m.ad = R.aim + .3; m.hitd = true; m.ang = a; this.play(m, 'atk', .1);
    for (let i = 1; i < 9; i++) { const x = m.x + Math.sin(a) * i * 1.25, z = m.z + Math.cos(a) * i * 1.25; if (this.g.at(x, z) === 1) break; this.tele(x, z, .65, R.aim, m.dmg * 1.3, 0, i === 1 ? () => play('shot') : undefined, action); }
  }
  mend(m, d) {
    const R = En.ROLES.mender; if ((m.roleT -= d) > 0) return; m.roleT = R.every; let t = null; for (const q of this.mobs) if (q !== m && !q.dead && !q.boss && q.hp < q.max * .85 && (q.mended || 0) < R.max && hyp(q.x - m.x, q.z - m.z) < R.r && (!t || q.hp / q.max < t.hp / t.max)) t = q; if (!t) return;
    t.mended = (t.mended || 0) + 1; t.hp = Math.min(t.max, t.hp + t.max * R.heal); this.fx.ring(t.x, t.z, 1.4, .5, [.3, 1.3, .5]); this.say(t.x, 1.7 * t.s, t.z, 'Hồi máu', '#7dffa0', .9);
  }
  // ---- bosses change how they fight as their life falls ----
  phases(m) {
    if (m.bond && (m.bondUntil <= this.time || !m.bond.some(q => this.liveTarget(q)))) { const broke = m.bondUntil > this.time; for (const q of m.bond) if (q.anchor && this.liveTarget(q)) { this.interrupt(q); q.dead = .001; q.gone = 1; q.st = 'dead'; } m.bond = null; if (broke) this.open(m, 3); }
    const n = En.phaseOf(m.k, m.hp / m.max); if (n <= (m.phase || 0) || m.st === 'leap') return; m.phase = (m.phase || 0) + 1; this.interrupt(m); m.st = 'chase'; m.cd = 1.4; m.y = 0; m.sl = null; m.bi = 0; play('roar'); this.fx.ring(m.x, m.z, 4, .8, [1.5, .5, .15]);
    const near = (k, count, r, o) => Array.from({ length: count }, (_, i) => { const a = m.ang + Math.PI / 2 + i * TAU / count, [x, z] = this.g.near(m.x + Math.sin(a) * r, m.z + Math.cos(a) * r), q = this.spawn(k, x, z, { source: 'summon', ...o }); q.awake = true; this.fx.burst(x, .3, z, 16, 3, .6, .4, [1.2, .3, .1]); return q; });
    if (m.k === 'king' && m.phase === 1) { m.bond = near('warrior', 2, 4, { hp: 3, name: 'Cận Vệ' }); m.bondUntil = this.time + 12; this.ui?.big('Cận Vệ che cho Vua', 'Hạ cận vệ để phá liên kết.'); }
    else if (m.k === 'wraith' && m.phase === 1) { m.bond = near('wraith', 2, 5.5, { hp: 3, dmg: .5, name: 'Neo Sương' }); for (const q of m.bond) { q.sp = 0; q.anchor = 1; } m.bondUntil = this.time + 15; this.ui?.big('Hai Neo Sương', 'Phá một neo rồi tới neo kia, hoặc né cho tới khi chúng tan.'); }
    else if (m.k === 'brute') { near('ghoul', 2, 4, {}); this.ui?.big('Kẻ Đào Mộ nổi giận', 'Sau địa chấn nó hở lưng.'); } else this.ui?.big(m.name + ' dồn sức', 'Nó đánh nhanh hơn và hở sau mỗi đòn lớn.');
  }
  open(m, t) { if (!this.liveTarget(m)) return; m.openUntil = this.time + t; this.fx.ring(m.x, m.z, 1.8 * Math.sqrt(m.s), t, [1.5, 1.1, .3], 3); this.say(m.x, 2.2 * m.s, m.z, 'Hở!', '#ffd885', 1.2, 1); }
  bossMove(m, dp) {     // each boss alternates a few telegraphed attacks
    const action=this.action(m), later=(t,f)=>this.after(t,f,action), tele=(x,z,r,t,dmg,elem=0,then)=>this.tele(x,z,r,t,dmg,elem,then,action); m.bi = (m.bi || 0) + 1; const p = m.tg || this.p, low = m.hp < m.max * .5, k = m.k, pw = m.dmg; if (m.phase && (k === 'king' ? m.bi % 4 === 2 : m.bi % 3 === 0)) later(m.k === 'wraith' ? 2 : 2.2, () => this.open(m, 2)); if (k === 'brute' && m.phase && m.bi % 3 === 0) for (let i = 1; i < 8; i++) { const a = Math.atan2(p.x - m.x, p.z - m.z), x = m.x + Math.sin(a) * i * 1.7, z = m.z + Math.cos(a) * i * 1.7; if (this.g.at(x, z) === 1) break; tele(x, z, 1, 1.1, pw * .9); } const act = (t, d) => { if (m.k === 'king' && m.phase === 2) { t *= .85; d *= .7; } m.st = 'atk'; m.at = 0; m.ad = t; m.hitd = true; m.ang = Math.atan2(p.x - m.x, p.z - m.z); this.play(m, 'atk', .1); m.cd = d; };
    if (k === 'king') { const w = m.bi % 4; if (w === 1 && dp < 5) return false; if (w === 2) { act(1.3, 1); for (let l = -1; l <= 1; l++) for (let i = 1; i < 8; i++) { const a = m.ang + l * .42, x = m.x + Math.sin(a) * i * 1.8, z = m.z + Math.cos(a) * i * 1.8; if (this.g.at(x, z) === 1) break; later(i * .09, () => tele(x, z, 1.1, .75, pw * .9, 1, () => { for (let j = 0; j < 4; j++) this.fx.spike(x + this.random.cosmetic.r(-.5, .5), z + this.random.cosmetic.r(-.5, .5), this.random.cosmetic.r(.8, 1.7), .3, this.random.cosmetic.r(0, 6), .3); })); } return true; } if (w === 3) { act(1.4, 1); play('roar'); const room = Math.max(0, 6 - this.mobs.filter(q => !q.dead && q.rewardSource === 'summon').length); for (let i = 0; i < Math.min(room, low ? 6 : 4); i++) { const [x, z] = this.g.near(m.x + this.random.combat.r(-5, 5), m.z + this.random.combat.r(-5, 5)); tele(x,z,1.2,.8,0,0,() => { if (!m.dead) { const q = this.spawn(this.random.combat() < .7 ? 'warrior' : 'archer', x, z,{source:'summon'}); q.awake = true; this.fx.burst(x, .3, z, 16, 3, .6, .4, [1.2, .3, .1]); } }); } return true; } if (w === 0 && dp > 4) { act(1.0, .8); const x = p.x, z = p.z; tele(x, z, 3, 1.0, pw * 1.5, 0, () => { play('slam'); this.fx.quake(.8); if (this.g.free(x, z, .6)) { m.x = x; m.z = z; } this.fx.burst(x, .2, z, 40, 7, .6, .5, [1.2, .4, .15], 5); }); return true; } return false; }
    if (k === 'brute') { if (m.bi % 3 === 0) {
      const count=low?7:4;
      act(1.2,1);
      this.say(m.x,2*m.s,m.z,'Địa chấn ×'+count,'#ff855b',1,1.1);
      for (let i=0;i<count;i++) { const a = this.random.combat.r(0, TAU), d = i ? this.random.combat.r(1, 5) : 0, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; later(i * .16, () => tele(x, z, 1.7, 1, pw, 0, () => { play('slam'); this.fx.quake(.3); this.fx.burst(x, .2, z, 18, 4, .6, .4, [.4, .3, .2], 7); })); } return true; } if (dp > 5 && dp < 13) { act(1.0, .6); const x = p.x, z = p.z; tele(x, z, 2.4, .95, pw * 1.3, 0, () => { if (this.g.free(x, z, .5)) { m.x = x; m.z = z; } play('slam'); this.fx.quake(.8); this.fx.burst(x, .2, z, 30, 6, .6, .5, [.4, .3, .2], 7); }); return true; } return false; }
    if (k === 'wraith') { const w = m.bi % 3; if (w === 0) { act(1.3, .7); play('storm'); const n = low ? 26 : 18; for (let r = 0; r < (low ? 3 : 2); r++) later(.45 + r * .4, () => { if (m.dead) return; for (let i = 0; i < n; i++) this.shoot(m.x, m.z, i / n * TAU + r * .12, 5, { foe: 1, kind: 'soul', dmg: pw * .8, elem: 1, l: 3, r: .34, src: m }); }); return true; } if (w === 1) { act(1.1, .6); for (let i = 0; i < (low ? 9 : 6); i++) later(i * .22, () => { const x = p.x + this.random.combat.r(-1, 1), z = p.z + this.random.combat.r(-1, 1); tele(x, z, 1.7, .85, pw * 1.1, 1, () => { for (let j = 0; j < 6; j++) this.fx.spike(x + this.random.cosmetic.r(-1, 1), z + this.random.cosmetic.r(-1, 1), this.random.cosmetic.r(1, 2), .3, this.random.cosmetic.r(0, 6), .3); play('spikes'); }); }); return true; } }
    return false;
  }
  fly(dt) {
    const p = this.p, g = this.g, fx = this.fx; for (const s of this.shots) {
      if(s.l<=0)continue;
      const move=Math.min(dt,s.l); s.l-=dt; if(s.home)this.steer(s,move);
      const x0=s.x,z0=s.z,X=x0+s.vx*move,Z=z0+s.vz*move, wall=wallTime(g,x0,z0,X,Z);
      const place=t=>{s.x=x0+(X-x0)*t;s.z=z0+(Z-z0)*t;};
      const end=()=>{place(Math.min(1,wall));};
      end(); let stopped=false;
      const stopAtWall=()=>{
        if(wall===Infinity || stopped)return;
        if(s.home && !s.bump) {
          // Back off slightly to remain outside the blocked cell, then redirect once.
          place(Math.max(0,wall-1e-6)); s.bump=1;s.age=Math.max(s.age,1);
          const a=Math.atan2(s.tg.x-s.x,s.tg.z-s.z);s.vx=Math.sin(a)*14;s.vz=Math.cos(a)*14;
        } else {s.l=0;s.wall=1;}
      };
      if (s.foe) { const c = s.kind === 'soul' ? [.15, .5, 1] : [1, .25, .08]; const found=impacts([p,...this.team,...(this.core?[this.core]:[])].filter(q=>!q.dead),x0,z0,X,Z,s.r,q=>q===this.core?q.r:.3,wall)[0]; if(found) {place(found.t);this.harm(found.target,s.dmg,s.elem,s.src);s.l=0;stopped=true;fx.burst(s.x,.95,s.z,8,2,.3,.25,c);} stopAtWall(); if (this.random.cosmetic() < dt * 30) fx.p(s.x, .95, s.z, 0, .1, 0, .35, .28, ...c, .7); }
      else {
        const c = s.c || GLOW, K = s.kind; 
        if (!s.ghost) for (const {target:m,t} of impacts(this.mobs.filter(m=>!m.dead&&!s.seen.has(m)),x0,z0,X,Z,s.r,m=>m.r,wall)) { if(m.dead||s.seen.has(m))continue; place(t);
          s.seen.add(m); s.home = 0; if (s.own) this.lash(s.own, m, s.dmg); else { this.hit(m, s.id, s.mul || 1); if (!s.boom) this.splash(m, this.hero.form === 'orbs' ? 0 : this.s.touch / 100 * (s.mul || 1), 1.5); }
          if (s.boom) { fx.ring(s.x, s.z, s.boom * 1.15, .3, c); fx.burst(s.x, .9, s.z, 14, 4, .4, .6, c); if (s.own) { for (const q of [...this.mobs]) if (q !== m && !q.dead && hyp(q.x - m.x, q.z - m.z) < s.boom + q.r) this.sap(q, s.dmg * .5); } else this.splash(m, this.hero.splash + this.s.touch / 100, s.boom); }
          if (s.chain > 0) { const q = this.mobs.filter(e => !e.dead && !s.seen.has(e) && hyp(e.x - s.x, e.z - s.z) < 7).sort((a, b) => hyp(a.x - s.x, a.z - s.z) - hyp(b.x - s.x, b.z - s.z))[0]; if (q) { s.chain--; const a = Math.atan2(q.x - s.x, q.z - s.z), v = hyp(s.vx, s.vz); s.vx = Math.sin(a) * v; s.vz = Math.cos(a) * v; s.l = Math.max(s.l, K === 'dart' ? .35 : .6); stopped=true; break; } } if ((s.pierce??0)<=0) { s.l = 0; stopped=true; break; } s.pierce--; }
        if(!stopped)end(); stopAtWall();
        if (K === 'fire') { for (let i = 0; i < 4; i++) fx.p(x0 + (s.x - x0) * i / 4, (s.y ?? .95) + this.random.cosmetic.r(-.1, .1), z0 + (s.z - z0) * i / 4, this.random.cosmetic.r(-.3, .3), this.random.cosmetic.r(0, .6), this.random.cosmetic.r(-.3, .3), this.random.cosmetic.r(.2, .45), .5, 1.4, this.random.cosmetic.r(.4, .8), .12, .6); } else if (K === 'wave') { if (this.random.cosmetic() < dt * 60) fx.p(s.x + this.random.cosmetic.r(-.6, .6), .8, s.z + this.random.cosmetic.r(-.6, .6), 0, .3, 0, .3, .25, ...c, .7); } else if (K === 'dart') { for (let i = 0; i < 2; i++) fx.p(x0 + (s.x - x0) * i / 2, s.y ?? .95, z0 + (s.z - z0) * i / 2, 0, 0, 0, .2, .16, ...c, .5); } else for (let i = 0; i < 3; i++) fx.p(x0 + (s.x - x0) * i / 3, s.y ?? .95, z0 + (s.z - z0) * i / 3, this.random.cosmetic.r(-.12, .12), this.random.cosmetic.r(-.05, .15), this.random.cosmetic.r(-.12, .12), .34, .24, ...(K === 'ice' ? [.18, .65, 1.2] : c), .55);
        if (s.wall && !s.ghost) K === 'ice' ? fx.shard(s.x, .9, s.z, 4, 2.5, .7) : fx.burst(s.x, .9, s.z, 6, 2.5, .3, .3, c); }
    } this.shots = this.shots.filter(s => s.l > 0);
  }
  ground(dt) {
    const p = this.p, fx = this.fx; for (const a of this.areas) { if(a.cancelled || !this.actionValid(a.action)) { this.cancelTele(a); continue; } a.l -= dt; if (a.k === 'tele') {
        if (a.l>0) {
          if (a.visual) fx.syncRing?.(a.visual,a.visualToken,a.l);
          continue;
        }
        if (a.visual) fx.cancelRing?.(a.visual,a.visualToken);
        if (a.dmg>0) this.blast(a.x,a.z,a.r,a.dmg,a.elem);
        fx.ring(a.x,a.z,a.r*1.1,.3,RED,3);
        a.then?.();
        continue;
      }
      a.t += dt; const F = this.hero.form, c = GLOW; if (a.fo) { if (p.dead) {a.l=0;continue;} a.x = p.x; a.z = p.z; if ((a.v = (a.v || 0) - dt) <= 0) { a.v = F === 'slash' ? .13 : .06; if (F === 'slash') fx.slash(a.x, a.z, this.random.cosmetic.r(0, TAU), a.r * this.random.cosmetic.r(.85, 1.1), c, .28, 2.2); else { const q = this.random.cosmetic.r(0, TAU), r = a.r * Math.sqrt(this.random.cosmetic()); fx.ring(a.x + Math.cos(q) * r, a.z + Math.sin(q) * r, .8, .2, c, 0, .8); fx.burst(a.x + Math.cos(q) * r, .8, a.z + Math.sin(q) * r, 5, 3, .25, .4, c); } } }
      else if (this.random.cosmetic() < dt * (F === 'fire' ? 13 : 34)) { const q = this.random.cosmetic.r(0, TAU), r = Math.sqrt(this.random.cosmetic()) * a.r, x = a.x + Math.cos(q) * r, z = a.z + Math.sin(q) * r; if (F === 'orbs') { fx.p(x + 1, 6, z, -2.2, -13, 0, .42, .5, .3, .9, 1.5, .9); this.afterFx(.42, () => { fx.shard(x, .1, z, 2, 2, .6); fx.ring(x, z, .9, .22, ICE, 3); }); } else if (F === 'fire') { for (let i = 0; i < 9; i++) fx.p(x + 2 + i * .22, 6.4 + i * .55, z, -4.6, -14, 0, .43 + i * .035, 1.1 - i * .09, 1.5, .65 - i * .04, .14, .9); this.afterFx(.43, () => { fx.ring(x, z, 1.5, .35, c); fx.burst(x, .2, z, 16, 5, .5, .6, c); fx.burst(x, .1, z, 6, 4, .6, .4, [.35, .26, .2], 7); fx.quake(.1); }); } else { for (let i = 0; i < 4; i++) fx.p(x + .8, 6 + i * .28, z, -2, -15, 0, .39 + i * .02, .22, ...c, .9); this.afterFx(.4, () => fx.ring(x, z, .6, .2, c, 3)); } }
      if (a.t > D.STORM_TICK) { a.t -= D.STORM_TICK; for (const m of [...this.mobs]) if (!m.dead && hyp(m.x - a.x, m.z - a.z) < a.r + m.r && this.clearHit(a.x,a.z,m)) this.hit(m, a.id); } } this.areas = this.areas.filter(a => a.l > 0);
    if (!p.dead && this.s.k_zero) for (const m of this.mobs) if (!m.dead && hyp(m.x - p.x, m.z - p.z) < 5) { m.chill = Math.max(m.chill, .5); m.chK = Math.max(m.chK || 0, .3); }
    if (!p.dead && p.shield > 0) { const G = this.guard(); if (this.P.champ === 'ice') { for (const m of this.mobs) if (!m.dead && hyp(m.x - p.x, m.z - p.z) < 3) { m.chill = 1; m.chK = Math.max(m.chK || 0, .4); m.cold = true; } } else if (G.burn && (this.bt = (this.bt || 0) - dt) <= 0) { this.bt = .5; fx.ring(p.x, p.z, 3, .4, GLOW); for (const m of [...this.mobs]) if (!m.dead && hyp(m.x - p.x, m.z - p.z) < 3 + m.r) this.hit(m, 'basic', G.burn); } }
  }
  // the endless field: wave after wave comes out of nowhere around the hero and hunts them down
  around(near, far) {      // a walkable place at that distance from the hero, one that can be walked from
    const p = this.p, g = this.g; for (let i = 0; i < 40; i++) { const a = this.random.encounter.r(0, TAU), d = this.random.encounter.r(near, far), x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (g.free(x, z, .5) && this.pf[g.i(x, z)] < 60) return [x, z]; } return g.near(p.x + this.random.encounter.r(-8, 8), p.z + this.random.encounter.r(-8, 8));
  }
  waves(dt) {
    if (this.wave.def) { this.siege(dt); return; } const w = this.wave, p = this.p, puff = (x, z) => this.fx.burst(x, .8, z, 10, 2.5, .6, .4, [.8, .25, 1.4]); if (p.dead) return;
    if (w.q.length && this.mobs.filter(m => !m.dead).length < 90) { w.st -= dt; while (w.st <= 0 && w.q.length) { w.st += w.gap; const o = w.q.shift(), [x, z] = this.around(13, 19), m = this.spawn(o.k, x, z, { ...o, wave: 1 }); m.sp *= 1 + Math.min(.35, w.n * .015); if (o.boss) { this.boss = m; play('roar'); this.ui?.big(m.name, 'Trùm đợt ' + w.n); } puff(x, z); } }
    for (const m of this.mobs) if (!m.dead && m.st !== 'leap' && hyp(m.x - p.x, m.z - p.z) > 30) { [m.x, m.z] = this.around(15, 20); puff(m.x, m.z); }      // nobody is left behind
    if (w.on && !w.q.length && !this.mobs.some(m => !m.dead)) { w.on = false; w.t = 6; this.boss = null; if (w.n > this.P.best) { this.P.best = w.n; if (w.n % 5 === 0) this.points(2, `trụ được ${w.n} đợt`); } for (let i = 0; i < (w.n % 5 ? 2 : 5); i++) this.drop(this.random.loot() < .25 ? D.rollGem(this.R) : this.rollGear(this.lv, 80 + w.n * 12, w.n % 5 ? -1 : i ? -1 : 2), p.x, p.z,this.rewardTag('wave-clear')); this.xp(D.need(this.P.lv) * .06); p.life = Math.min(this.s.maxLife, p.life + this.s.maxLife * .3); this.ui?.big('Qua đợt ' + w.n, 'Hồi 30% máu. Đợt sau tới trong 6 giây.'); this.milestone(); this.save?.(); }
    if (!w.on && !this.waiting(dt) && (w.t -= dt) <= 0) { this.collect(); w.on = true; w.n++; this.lv = this.zoneLv(this.z) + (w.n >> 1); w.st = 0; w.gap = Math.max(.12, .62 - w.n * .03); w.q = En.endlessWave(w.n, this.z.mobs, this.random.encounter, PRE, shuffled).q; this.ui?.big('Đợt ' + w.n, `${w.q.length} quái đang đuổi theo bạn.`); play('gate'); }
  }
  // ---- things on the ground, bag ----
  take(l) { const P = this.P, it = l.it; if (!this.loot.includes(l)) return true; this.loot = this.loot.filter(q => q !== l); play('pick'); if (it.t === 'cur') { P.cur[it.k]++; this.ui?.dirty(); this.save?.(); return true; } const e = D.put(P, it); if (Object.values(P.eq).includes(e)) this.recalc(); this.ui?.dirty(); if (P.filt && this.junk(P.filt).includes(e)) { this.scrap(e); return true; } if (!this.quiet) this.ui?.got(it, e); this.save?.(); return true; }
  equip(it, sl) { const P = this.P; if(!it||it.t!=='gear'||!P.bag.includes(it))return false; const t = sl || (it.slot === 'ring1' && P.eq.ring1 && !P.eq.ring2 ? 'ring2' : it.slot); if (!D.EQ.includes(t)||D.slotOf(t) !== it.slot) return false; const old = P.eq[t]; P.bag = P.bag.filter(q => q !== it); P.eq[t] = it; if (old) D.put(P, old); this.recalc(); play('pick'); this.save?.(); return true; }
  unequip(sl) { const P = this.P; if(!D.EQ.includes(sl))return false; const it = P.eq[sl]; if (!it) return false; P.eq[sl] = null; D.put(P, it); this.recalc(); play('pick'); this.save?.(); return true; }
  // spare copies of an item are spent to raise its level; the level belongs to the kind, so every copy shares it
  levelUp(it, quiet) { const P = this.P; if(!it||!D.owned(P).includes(it))return false; if (!D.ready(P, it)) { if (!quiet) { this.ui?.warn(D.upOf(P, it) >= D.MAXUP ? 'Đã đạt cấp cao nhất' : `Cần thêm ${D.cost(P, it) - D.spare(it)} bản nữa`); play('no'); } return false; } it.c -= D.cost(P, it); P.up[D.key(it)] = D.upOf(P, it) + 1; if (!quiet) { this.recalc(); play('up'); this.save?.(); } return true; }
  levelAll() { let n = 0; for (const it of D.owned(this.P)) while (this.levelUp(it, true)) n++; if (n) { this.recalc(); play('up'); this.save?.(); } return n; }
  craft(k, it) {      // returns the item to show next, or null
    const P = this.P; if (!Object.hasOwn(D.CUR,k)||!Number.isSafeInteger(P.cur[k])||P.cur[k]<1||!it||it.t!=='gear'||!D.owned(P).includes(it))return null; if (k === 'shift' && it.rar > 1 || k === 'rise' && it.rar !== 1 || k === 'chaos' && it.rar !== 2) { this.ui?.warn({ shift: 'Chỉ dùng cho đồ thường hoặc phép', rise: 'Chỉ dùng cho đồ phép', chaos: 'Chỉ dùng cho đồ hiếm' }[k]); play('no'); return null; }
    P.cur[k]--; const rar = k === 'shift' ? 1 : 2; let q = it; if (rar === it.rar) D.rollMods(it, this.R); else {      // a new rarity is a new kind: one copy leaves the stack
      if (it.c > 1) { it.c--; q = { ...it, id: D.newId(), c: 1, imp: { ...it.imp }, mods: it.mods.map(m => [...m]) }; } else P.bag = P.bag.filter(e => e !== it); q.rar = rar; D.rollMods(q, this.R, k === 'rise');
      if (Object.values(P.eq).includes(q)) { const e = P.bag.find(e => D.key(e) === D.key(q)); if (e) { P.bag = P.bag.filter(x => x !== e); D.merge(q, e); } } else q = D.put(P, q); } play('rare'); this.recalc(); this.save?.(); return q; }
  reforge(it, i) {
    const P = this.P; if (!it || it.t !== 'gear' || it.rar !== 2 || !D.owned(P).includes(it) || !Number.isInteger(i) || !it.mods[i]) return null;
    const c = D.reforgeCost(it); if (!(P.cur.chaos >= c.chaos) || !(P.ess >= c.ess)) { this.ui?.warn(P.cur.chaos >= c.chaos ? 'Chưa đủ Tinh Hoa' : 'Cần một Đá Hỗn Mang'); play('no'); return null; }
    const line = D.reforge(it, i, this.R); if (!line) { this.ui?.warn('Không còn dòng nào khác cho món này'); play('no'); return null; }
    P.cur.chaos -= c.chaos; P.ess -= c.ess; play('rare'); this.recalc(); this.save?.(); return line;
  }
  favourite(it) { if (!it || it.t !== 'gear') return false; const P = this.P, k = D.key(it), L = P.fav ||= []; P.fav = L.includes(k) ? L.filter(q => q !== k) : [...L, k]; this.ui?.dirty(); this.save?.(); return P.fav.includes(k); }
  // What clearing the bag would take: never worn kinds, never marked ones, never anything above the chosen rarity.
  junk(top) { const P = this.P, worn = new Set(Object.values(P.eq).filter(Boolean).map(D.key)), fav = new Set(P.fav || []); return P.bag.filter(it => it.t === 'gear' && it.rar < top && !worn.has(D.key(it)) && !fav.has(D.key(it))); }
  scrapJunk(top) { const L = this.junk(top); let n = 0; for (const it of L) { const c = it.c || 1; if (this.scrap(it)) n += c; } return n; }
  scrap(it, n = it?.c || 1) { const P = this.P; if(!it||!D.owned(P).includes(it)||!Number.isSafeInteger(n)||n<1||n>(it.c||1)-(Object.values(P.eq).includes(it)?1:0))return false; it.c = (it.c || 1) - n; if (it.c < 1) P.bag = P.bag.filter(q => q !== it); while (n-- > 0) if (it.t === 'gear' && it.rar > 1) P.cur[this.random.loot() < .5 ? 'rise' : 'chaos']++; else if (it.t === 'gem' || it.rar || this.random.loot() < .3) P.cur.shift++; play('drop'); this.recalc(); this.save?.(); return true; }
  socket(id, i, gem) { const P = this.P, g = P.gems[id]; if (!g || !Number.isInteger(i) || i < 0 || i >= D.socketCount(P, id)) { this.ui?.warn('Lỗ ngọc chưa mở'); play('no'); return; } if (gem && (gem.t !== 'gem' || !D.SUP[gem.k] || !P.bag.includes(gem))) { this.ui?.warn('Ngọc không có trong túi'); play('no'); return; } const old = g.sup[i]; if (gem) { if (!D.fits(gem.k, id, this.P.champ) || g.sup.some((q, j) => q && j !== i && q.k === gem.k)) { this.ui?.warn(D.fits(gem.k, id, this.P.champ) ? 'Kỹ năng này đã có ngọc đó' : 'Ngọc không hợp kỹ năng này'); play('no'); return; } if (gem.c > 1) { gem.c--; gem = { ...gem, id: D.newId(), c: 1 }; } else P.bag = P.bag.filter(q => q !== gem); } if (old) D.put(P, old); g.sup[i] = gem || null; this.recalc(); play('pick'); this.save?.(); }
}
const ang2 = a => ang(a), ang = a => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; }, turn = (a, b, k) => a + clamp(ang(b - a), -k, k);
Object.assign(Game.prototype, siegeMethods);
