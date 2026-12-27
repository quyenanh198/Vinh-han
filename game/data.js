// Rules as data: stats, skills, support gems, items, monsters, zones, passive tree.
import { CHAMPS } from './champs.js';
import { mastStats } from './mastery.js';
export { CHAMPS };
export const rng = seed => { let s = (seed >>> 0) || 1; const f = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.r = (a, b) => a + (b - a) * f(); f.i = (a, b) => Math.floor(a + (b - a + 1) * f()); f.pick = a => a[f() * a.length | 0]; f.state = () => s >>> 0; return f; };
// id: [label, unit]. Labels take the number at "#".
export const STAT = {
  life: '+# máu tối đa', lifeP: '+#% máu tối đa', mana: '+# năng lượng tối đa', manaP: '+#% năng lượng tối đa', es: '+# khiên phép', esP: '+#% khiên phép', armour: '+# giáp', armourP: '+#% giáp', res: '+#% kháng phép',
  dmg: '+#% sát thương', flat: '+# sát thương băng cộng thêm', cs: '+#% tốc độ ra chiêu', crit: '+#% tỉ lệ chí mạng', cm: '+#% hệ số chí mạng', aoe: '+#% vùng ảnh hưởng', ms: '+#% tốc độ chạy', lr: 'Hồi # máu mỗi giây', mr: '+#% tốc độ hồi năng lượng',
  chill: '+#% hiệu lực làm chậm', frz: '+#% khả năng đóng băng', proj: '+# mũi bắn thêm', pierce: 'Mũi bắn xuyên thêm # mục tiêu', cdr: '+#% tốc độ hồi chiêu', mf: '+#% độ hiếm của đồ rơi', lok: 'Hồi # máu khi hạ quái', mok: 'Hồi # năng lượng khi hạ quái', dur: '+#% thời gian hiệu lực', gem: '+# cấp cho mọi kỹ năng', dr: 'Giảm #% sát thương phải chịu',
  bproj: 'Tia Sương bắn thêm # mũi', bchain: 'Tia Sương nảy thêm # lần', soul: '+#% chỉ số nhận từ quái', sig: '+#% sức mạnh đòn đặc trưng',
  k_cold: 'Quái đang bị làm chậm chịu thêm 35% sát thương', k_shell: 'Khiên phép gấp đôi, máu tối đa giảm một nửa', k_blood: 'Kỹ năng tốn máu thay năng lượng, gây thêm 25% sát thương', k_burst: 'Quái chết khi đóng băng nổ tung, gây 12% máu tối đa của nó', k_calm: 'Không thể chí mạng, gây thêm 45% sát thương', k_many: 'Bắn thêm 2 mũi, sát thương mỗi mũi giảm 15%',
  orb: 'Thêm # cầu băng bay quanh người', touch: 'Cầu băng chạm quái gây #% sát thương của tia', u_orb: 'Thêm một cầu băng bay quanh người', u_step: 'Dịch Chuyển để lại một Vòng Sương', u_echo: '20% khả năng kỹ năng gây sát thương tự lặp lại (trừ đánh thường)', k_exec: 'Kết liễu ngay quái còn dưới 15% máu, trùm dưới 4%', k_zero: 'Quái cách bạn 5 mét luôn bị làm chậm', k_undying: 'Thoát chết một lần mỗi 60 giây và hồi 40% máu', u_thorn: 'Bị đánh sẽ làm chậm kẻ tấn công',
};
export const short = v => { const a = Math.abs(v), q = (x, u) => (x >= 100 ? Math.round(x) : Math.round(x * 10) / 10).toLocaleString('vi') + u; return a < 1e4 ? a < 10 && v % 1 ? (Math.round(v * 10) / 10).toLocaleString('vi') : Math.round(v).toLocaleString('vi') : a < 1e6 ? q(v / 1e3, 'k') : a < 1e9 ? q(v / 1e6, 'tr') : a < 1e13 ? q(v / 1e9, 'tỉ') : v.toExponential(2); };
export const line = (k, v) => STAT[k].replace('#', Math.abs(v) >= 1e4 ? short(v) : Math.abs(v) >= 10 || v % 1 === 0 ? Math.round(v) : v.toFixed(1)).replace('+-', '−');
export const RAR = ['Thường', 'Phép', 'Hiếm', 'Độc nhất'], RCOL = ['#51647c', '#2f62d8', '#b57a00', '#cf4a16'], GEMC = '#0c8f78', CURC = '#8c6a1a';

export const SKILLS = {
  basic: { n: 'Tia Sương', cost: 0, cast: .62, dmg: 7.5, tags: ['proj'], proj: 1, pierce: 0, r: 9.5, d: 'Cầu băng bay quanh người, tự bắn tia băng lượn cong vào quái gần. Không tốn năng lượng, bắn cả khi đang chạy. Cứ 5 bậc thêm một cầu.' },
  nova: { n: 'Vòng Sương', cost: 11, cast: .55, cd: 1.6, dmg: 15, tags: ['area'], r: 4.2, d: 'Nổ một vòng sương quanh người, dễ đóng băng.', frz: 2 },
  spikes: { n: 'Gai Băng', cost: 9, cast: .6, cd: .9, dmg: 24, tags: ['area'], r: 1.15, d: 'Gai băng mọc thành hàng về phía ngắm.' },
  blink: { n: 'Dịch Chuyển', cost: 9, cast: .12, cd: 2.6, dmg: 0, tags: ['move'], r: 8, d: 'Biến mất rồi hiện ra ở chỗ ngắm, tối đa 8 mét.' },
  storm: { n: 'Bão Tuyết', cost: 22, cast: .7, cd: 5, dmg: 8, tags: ['area', 'dur'], r: 3.6, dur: 4.5, d: 'Trút mưa băng lên một vùng trong vài giây.' },
  shield: { n: 'Khiên Băng', cost: 20, cast: .35, cd: 9, dmg: 0, tags: ['dur'], dur: 5, d: 'Giảm 45% sát thương phải chịu, làm chậm quái đứng gần.' },
};
export const SLOTS = [['lmb', 'Trái'], ['rmb', 'Phải'], ['q', 'Q'], ['e', 'E'], ['r', 'R'], ['space', 'Cách']];
export const SUP = {
  multi: { n: 'Đa Tiễn', tag: 'proj', d: 'Bắn thêm 2 mũi, giảm 25% sát thương', f: s => { s.proj += 2; s.more *= .75; } }, pierce: { n: 'Xuyên Thấu', tag: 'proj', d: 'Xuyên thêm 3 quái, tăng 12% sát thương', f: s => { s.pierce += 3; s.more *= 1.12; } }, chain: { n: 'Nảy Chuyền', tag: 'proj', d: 'Nảy sang 2 quái gần đó, giảm 15% sát thương', f: s => { s.chain += 2; s.more *= .85; } },
  wide: { n: 'Lan Rộng', tag: 'area', d: 'Vùng ảnh hưởng rộng thêm 35%', f: s => { s.aoe *= 1.35; } }, dense: { n: 'Cô Đọng', tag: 'area', d: 'Vùng nhỏ đi 25%, tăng 45% sát thương', f: s => { s.aoe *= .75; s.more *= 1.45; } }, haste: { n: 'Thần Tốc', d: 'Ra chiêu nhanh hơn 28%', f: s => { s.cs *= 1.28; } },
  deadly: { n: 'Chí Tử', d: 'Thêm 12% chí mạng, 40% hệ số chí mạng', f: s => { s.crit += 12; s.cm += 40; } }, deep: { n: 'Giá Buốt', d: 'Đóng băng dễ gấp đôi, tăng 10% sát thương', f: s => { s.frz *= 2; s.more *= 1.1; } }, echo: { n: 'Vọng Âm', d: 'Chiêu lặp lại một lần, giảm 30% sát thương', f: s => { s.echo += 1; s.more *= .7; } }, siphon: { n: 'Hút Năng', d: 'Trúng quái hồi năng lượng, tốn ít hơn 25%', f: s => { s.siphon += 1.2; s.cost *= .75; } },
};
export const fits = (sup, sk, hero=champ) => {
  const skill=skillsOf(hero)[sk];
  return skill.dmg>0 && (!SUP[sup].tag || skill.tags.includes(SUP[sup].tag));
};

export const GEAR = {
  weapon: { n: 'Gậy phép', b: [['Gậy Sồi', { dmg: 12 }], ['Trượng Xương', { dmg: 24 }], ['Trượng Băng Cổ', { dmg: 38 }]] }, head: { n: 'Mũ', b: [['Mũ Vải', { es: 6 }], ['Mũ Sắt Rỉ', { armour: 28 }], ['Vương Miện Tro', { es: 26, armour: 34 }]] }, body: { n: 'Áo', b: [['Áo Choàng Rách', { es: 12 }], ['Giáp Xích', { armour: 62 }], ['Áo Tế Lễ', { es: 48, armour: 52 }]] },
  hands: { n: 'Găng', b: [['Găng Da', { armour: 12 }], ['Găng Lụa', { es: 9 }], ['Găng Xương', { es: 18, armour: 24 }]] }, feet: { n: 'Giày', b: [['Giày Da', { armour: 12 }], ['Ủng Sắt', { armour: 34 }], ['Hài Sương', { es: 24 }]] }, amulet: { n: 'Dây chuyền', b: [['Dây Răng Quỷ', { flat: 2 }], ['Mặt Dây Lam Ngọc', { mana: 20 }], ['Bùa Hộ Mệnh', { life: 24 }]] },
  ring1: { n: 'Nhẫn', b: [['Nhẫn Sắt', { flat: 1 }], ['Nhẫn Thạch Anh', { es: 12 }], ['Nhẫn Hồng Ngọc', { life: 18 }]] }, belt: { n: 'Đai', b: [['Đai Vải', { life: 10 }], ['Đai Xích', { es: 14 }], ['Đai Nặng', { armour: 60, life: 18 }]] },
};
export const EQ = ['weapon', 'head', 'body', 'hands', 'feet', 'amulet', 'ring1', 'ring2', 'belt'], slotOf = s => s === 'ring2' ? 'ring1' : s;
const ALL = Object.keys(GEAR), ARM = ['head', 'body', 'hands', 'feet', 'belt'], JW = ['amulet', 'ring1'];
// stat, prefix?, min at ilvl 1, max at ilvl 1, growth per level, slots, name
export const AFF = [
  ['life', 1, 9, 16, 2.8, [...ARM, ...JW], 'Bền Bỉ'], ['mana', 1, 8, 14, 1.6, ['weapon', 'head', ...JW, 'belt'], 'Lam'], ['es', 1, 5, 10, 1.7, ['head', 'body', 'hands', 'feet', ...JW], 'Pha Lê'], ['armour', 1, 15, 28, 4.8, ARM, 'Thép'], ['dmg', 1, 9, 17, 1.5, ['weapon', ...JW, 'hands'], 'Buốt Giá'], ['flat', 1, 1, 2, .42, ['weapon', ...JW, 'hands'], 'Sương Muối'], ['gem', 1, 1, 1, .035, ['weapon', 'amulet'], 'Uyên Thâm'],
  ['cs', 0, 4, 8, .28, ['weapon', 'hands', ...JW], 'của Gió'], ['crit', 0, 2, 4, .16, ['weapon', 'amulet', 'head', 'hands'], 'của Mắt Ưng'], ['cm', 0, 10, 18, .8, ['weapon', 'amulet'], 'của Đao Phủ'], ['ms', 0, 7, 11, .32, ['feet'], 'của Bóng Ma'], ['lr', 0, 1, 2, .32, [...ARM, ...JW], 'của Rêu'], ['mr', 0, 10, 18, .8, ['weapon', 'head', ...JW], 'của Suối'], ['res', 0, 6, 10, .42, [...ARM, ...JW], 'của Lửa Tàn'], ['cdr', 0, 5, 8, .24, ['head', 'belt', 'amulet'], 'của Đồng Hồ'], ['mf', 0, 8, 15, .5, ['feet', 'hands', ...JW], 'của Kẻ Trộm'], ['lok', 0, 2, 3, .3, ['weapon', 'hands', 'ring1'], 'của Quỷ'], ['aoe', 0, 5, 9, .3, ['weapon', 'amulet'], 'của Bão'],
];
export const UNI = [
  { slot: 'weapon', n: 'Tiếng Vọng Vĩnh Hàn', m: { dmg: 42, cs: 14, u_echo: 1 }, d: 'Trong băng, mọi lời nguyền đều được nói hai lần.' }, { slot: 'feet', n: 'Bước Chân Cuối', m: { ms: 24, life: 40, u_step: 1 }, d: 'Kẻ mang nó không để lại dấu chân, chỉ để lại sương.' }, { slot: 'head', n: 'Vương Miện Hài Cốt', m: { proj: 1, es: 55, lifeP: -8 }, d: 'Vua đã chết. Vương miện thì chưa.' },
  { slot: 'ring1', n: 'Nhẫn Tim Đông', m: { frz: 60, chill: 30, dmg: 24 }, d: 'Vẫn còn đập, rất chậm.' }, { slot: 'body', n: 'Tấm Da Kẻ Đào Mộ', m: { life: 90, armour: 160, u_thorn: 1, res: 14 }, d: 'Hắn đào sâu đến khi gặp thứ đang đào lên.' }, { slot: 'amulet', n: 'Giọt Lệ Bà Chúa', m: { mana: 60, mr: 60, u_orb: 1, aoe: 14 }, d: 'Giọt duy nhất bà từng rơi.' }, { slot: 'belt', n: 'Dây Trói Linh Hồn', m: { life: 60, lok: 14, mok: 5, dr: 6 }, d: 'Thắt chặt hơn sau mỗi mạng người.' },
];
export const CUR = { shift: { n: 'Đá Biến Hoá', d: 'Biến đồ thường thành đồ phép, hoặc đổi dòng của đồ phép.' }, rise: { n: 'Đá Thăng Hoa', d: 'Nâng đồ phép thành đồ hiếm, giữ các dòng cũ.' }, chaos: { n: 'Đá Hỗn Mang', d: 'Đổi toàn bộ dòng của đồ hiếm.' } };
let uid = 1; export const setUid = v => { uid = Math.max(uid, v); }, newId = () => uid++;
// ---- stacks: one entry per kind of item, holding the best roll of every line seen so far ----
export const key = it => it.t === 'gem' ? 'g:' + it.k : it.rar === 3 ? 'u:' + it.n : `i:${it.base}:${it.rar}`, title = it => it.rar === 3 || it.t === 'gem' ? it.n : it.base + ['', ' phép', ' hiếm'][it.rar];
export const upOf = (P, it) => P.up[key(it)] || 0, cost = (P, it) => (it.t === 'gem' ? 2 : [3, 3, 2, 1][it.rar]) + upOf(P, it), spare = it => (it.c || 1) - 1, ready = (P, it) => spare(it) >= cost(P, it);
export const owned = P => [...Object.values(P.eq).filter(Boolean), ...P.bag];
export const val = (P, it, k, v) => v <= 0 || k === 'proj' || k === 'gem' || k.startsWith('u_') ? v : v * (1 + .1 * upOf(P, it));      // each level of an item adds 10%
export function merge(e, it) {
  e.c = (e.c || 1) + (it.c || 1); if (it.t === 'gem') return e; e.ilvl = Math.max(e.ilvl, it.ilvl); for (const k in it.imp) e.imp[k] = Math.max(e.imp[k] || 0, it.imp[k]);
  for (const m of it.mods) { const o = e.mods.find(q => q[0] === m[0]); if (o) o[1] = Math.max(o[1], m[1]); else if (e.rar < 3 && e.mods.length < e.rar * 3 - (e.rar === 1 ? 1 : 0) && e.mods.filter(q => q[2] === m[2]).length < (e.rar === 1 ? 1 : 3)) e.mods.push([...m]); } return e;
}
export function put(P, it) { const existing=owned(P); if(existing.includes(it))return it; const k = key(it), e = existing.find(q => key(q) === k); if (e) return merge(e, it); it.c ||= 1; P.bag.push(it); return it; }
export function rollMods(it, R, keep = false) {
  const n = it.rar === 1 ? R.i(1, 2) : it.rar === 2 ? R.i(4, 6) : 0; if (!keep) it.mods = [];
  for (let t = 0; t < 60 && it.mods.length < n; t++) { const a = R.pick(AFF), side = it.mods.filter(m => m[2] === a[1]).length; if (!a[5].includes(slotOf(it.slot)) || it.mods.some(m => m[0] === a[0]) || side >= (it.rar === 1 ? 1 : 3)) continue; const lv = it.ilvl * R.r(.55, 1), v = R.r(a[2], a[3]) + a[4] * (lv - 1); it.mods.push([a[0], a[0] === 'crit' || a[0] === 'lr' ? Math.round(v * 10) / 10 : Math.max(1, Math.round(v)), a[1]]); }
  it.n = title(it); return it;
}
// The class comes from the profile that receives the item, never from the class shown on screen.
// Chances of normal, magic, rare and unique; they always add up to 1. More rarity shifts weight upwards but never removes the lower kinds.
export function rarityOdds(bonus = 0) {
  const k = 1 + Math.max(0, bonus) / 100, w = [.58, .32 * Math.sqrt(k), .09 * k, .01 * k], sum = w[0] + w[1] + w[2] + w[3];
  return w.map(v => v / sum);
}
export function rollItem(R, ilvl, bonus = 0, force = -1, hero = champ, only = null) {
  const o = rarityOdds(bonus), q = R(); let rar = force >= 0 ? force : q < o[3] ? 3 : q < o[3] + o[2] ? 2 : q < 1 - o[0] ? 1 : 0;
  if (rar === 3) { const picked = R.pick(uniquesOf(hero)), u = only || picked; return { id: uid++, t: 'gear', slot: u.slot, rar, ilvl, n: u.n, base: gearOf(hero)[u.slot].n, imp: {}, mods: Object.entries(u.m).map(([a, b]) => [a, a.startsWith('u_') || a === 'proj' ? b : Math.round(b * (1 + ilvl * .018)), 1]), d: u.d }; }
  const slot = R.pick(ALL), tier = Math.min(2, (ilvl / 7 | 0)), [base, im] = gearOf(hero)[slot].b[Math.max(0, tier - (R() < .35 ? 1 : 0))], imp = {}; for (const a in im) imp[a] = Math.round(im[a] * (1 + ilvl * .045));
  return rollMods({ id: uid++, t: 'gear', slot, rar, ilvl, n: base, base, imp, mods: [], c: 1 }, R);
}
// Where a line stands between the worst and the best roll its item level allows, from 0 to 1.
export function rollShare(it, m) {
  const a = AFF.find(q => q[0] === m[0]); if (!a || it.rar === 3) return null;
  const lo = a[2] + a[4] * (it.ilvl * .55 - 1), hi = a[3] + a[4] * (it.ilvl - 1); return Math.max(0, Math.min(1, (m[1] - Math.max(0, lo)) / Math.max(.001, hi - Math.max(0, lo))));
}
// Reforging swaps one line of a rare item for another of the same side. The rest is untouched.
export const reforgeCost = it => ({ chaos: 1, ess: Math.round(40 * (1 + it.ilvl / 10) ** 1.5) });
export function reforge(it, i, R) {
  const old = it.mods[i], pool = AFF.filter(a => a[1] === old[2] && a[5].includes(slotOf(it.slot)) && !it.mods.some(m => m[0] === a[0])); if (!pool.length) return null;
  const a = R.pick(pool), v = R.r(a[2], a[3]) + a[4] * (it.ilvl * R.r(.55, 1) - 1); it.mods[i] = [a[0], a[0] === 'crit' || a[0] === 'lr' ? Math.max(.1, Math.round(v * 10) / 10) : Math.max(1, Math.round(v)), a[1]]; return it.mods[i];
}
export const PITY = 5;      // the sixth boss of a zone in a row without a unique drops one the profile does not own yet
export const rollGem = R => { const k = R.pick(Object.keys(SUP)); return { id: uid++, t: 'gem', k, n: 'Ngọc ' + SUP[k].n, rar: 0, c: 1 }; };

export const MOBS = {
  warrior: { n: 'Lính Cốt', hp: 30, dmg: 8, sp: 2.5, r: .42, rng: 1.45, atk: 1.15, xp: 10, s: 1.25 }, archer: { n: 'Xạ Thủ Cốt', hp: 20, dmg: 7, sp: 2.3, r: .4, rng: 9.5, atk: 1.6, xp: 11, s: 1.22, shot: 11 }, ghoul: { n: 'Quỷ Ăn Xác', hp: 20, dmg: 6, sp: 4.3, r: .4, rng: 1.3, atk: .85, xp: 9, s: 1.25, leap: 1 },
  wraith: { n: 'Oan Hồn', hp: 34, dmg: 10, sp: 2.6, r: .42, rng: 8, atk: 2.1, xp: 16, s: 1.3, shot: 5.5, elem: 1, fan: 3 }, brute: { n: 'Kẻ Nghiền Xương', hp: 120, dmg: 19, sp: 1.9, r: .85, rng: 2.3, atk: 1.9, xp: 38, s: 1.5, slam: 2.6 }, king: { n: 'Vua Hài Cốt', hp: 900, dmg: 22, sp: 2.5, r: 1.1, rng: 3, atk: 1.5, xp: 55, s: 2.5, boss: 1, slam: 3.4 },
};
// how much stronger a magic, rare or boss monster is, and what it is worth
export const RANK = { hp: [1, 2, 4.4, 1], dmg: [1, 1.18, 1.42, 1], xp: [1, 2.5, 7, 16] };
// PoE 2 rule: armour stops small hits well and big ones badly
export const armCut = (arm, hit) => Math.min(.8, arm / (arm + 12 * hit));
// How much raw damage of one hit size a character can take from full: big hits get past armour, magic only meets resistance.
export function ehp(s, hit, elem = false) { const cut = (1 - s.dr / 100) * (elem ? 1 - s.res / 100 : 1 - armCut(s.arm, hit * (1 - s.dr / 100))); return (s.maxLife + s.maxEs) / cut; }
export const PRE = [{ n: 'Nhanh Nhẹn', c: [.5, 1, .25], f: m => { m.sp *= 1.45; m.atk *= .7; } }, { n: 'Khổng Lồ', c: [1, .35, .1], f: m => { m.hp *= 1.8; m.s *= 1.25; m.r *= 1.2; } }, { n: 'Hung Bạo', c: [1, .1, .08], f: m => { m.dmg *= 1.5; } }, { n: 'Bọc Thép', c: [.7, .7, .8], f: m => { m.def = .4; } }, { n: 'Nổ Xác', c: [1, .6, .05], f: m => { m.boom = 1; } }, { n: 'Hồi Sinh', c: [.6, .2, 1], f: m => { m.regen = .025; } }];
export const ZONES = [
  { id: 'camp', n: 'Trại Tro Tàn', lv: 0, kind: 'camp', d: 'Chỗ nghỉ cuối cùng còn lửa.' },
  { id: 'grave', n: 'Nghĩa Địa Sương', lv: 1, kind: 'open', d: 'Mộ đã mở từ bên trong.', mobs: ['warrior', 'warrior', 'ghoul', 'archer'], boss: { k: 'brute', body: 'digger', n: 'Kẻ Đào Mộ', hp: 5.5, dmg: 1.1, s: 1.55 }, look: { fog: 0xcfe6ee, hemi: [0xdcefff, 0x9fb07a, 1.5], moon: [0xfff0cf, 2.7], ground: 0 } },
  { id: 'crypt', n: 'Hầm Mộ Vua Cốt', lv: 5, kind: 'dungeon', d: 'Vua vẫn ngồi đợi trong căn phòng cuối.', mobs: ['warrior', 'archer', 'wraith', 'warrior', 'brute'], boss: { k: 'king', n: 'Vua Hài Cốt', hp: 1.5, dmg: 1, s: 1 }, look: { fog: 0xe8dcc4, hemi: [0xfff3dc, 0xc9ad86, 1.7], moon: [0xffe9c4, 2.0], ground: 1 } },
  { id: 'frost', n: 'Đồng Băng Nứt', lv: 10, kind: 'open', d: 'Nơi sương sinh ra.', mobs: ['ghoul', 'wraith', 'brute', 'archer', 'ghoul'], boss: { k: 'wraith', body: 'queen', n: 'Bà Chúa Sương', hp: 26, dmg: 1.25, s: 2.1, boss: 1 }, look: { fog: 0xe3f1fb, hemi: [0xe2f1ff, 0xa9c4dc, 1.35], moon: [0xfff4e2, 2.1], ground: 2 } },
  { id: 'endless', n: 'Đồng Vô Tận', lv: 2, kind: 'endless', d: 'Quái đuổi theo bạn từ mọi phía.', mobs: ['warrior', 'ghoul', 'archer', 'warrior', 'wraith', 'brute'], look: { fog: 0xf6dfc0, hemi: [0xffeed8, 0xa9a070, 1.35], moon: [0xffdca6, 2.9], ground: 0 } },
  { id: 'defend', n: 'Thành Tro Tàn', lv: 1, kind: 'defend', d: 'Năm người đứng chung một bức tường.', mobs: ['warrior', 'ghoul', 'warrior', 'archer', 'wraith', 'brute'], look: { fog: 0xdfe8c8, hemi: [0xf4f6dc, 0x9fae72, 1.4], moon: [0xffe9bc, 2.8], ground: 0 } },
];
// ---- growth without an end ----
// Everything grows as a power of grow(lv) = 1 + (lv - 1) / 10, not as an exponential, so no level is ever a wall.
// The extra factor in mobHp follows the player's rates (attack speed, critical hits, orbs) while they climb to their limits;
// the last factor makes up for what the first good gear gives. After about level 150 only the endless sources are left and both sides grow at the same pace. `node sim.mjs` checks this.
const grow = (lv, k = .1) => 1 + k * Math.max(0, lv - 1);
export const mobHp = lv => grow(lv) ** 2.9 * (1 + 170 * lv ** 3 / (lv ** 3 + 75 ** 3)) * (1 + 1.5 * (lv - 1) / (lv + 9)), mobDmg = lv => 1.22 * grow(lv, .12) ** 2.25, mobXp = lv => grow(lv) ** 1.5, gemPow = lv => grow(lv, .12) ** 1.5;
// zones lie far apart in the first world tier and close together in the later ones
export const zoneLv = (z, at) => at ? at * 6 + { grave: 6, crypt: 8, frost: 10 }[z.id] : z.lv;
export const perLevel = lv => 50 * lv / (lv + 6) + .15 * lv, need = lv => Math.round(18 * perLevel(lv) * mobXp(lv));      // about how many kills a level takes, and the experience for it

// What each kind of monster leaves behind: a small permanent gain per kill.
export const ATTR = {
  str: { n: 'Sức Mạnh', from: 'warrior', c: '#d9483f', f: v => ({ dmg: 2.2 * v ** .58 }), d: 'sát thương' },
  vit: { n: 'Thể Chất', from: 'ghoul', c: '#2fa05a', f: v => ({ life: 2.4 * v ** .7 }), d: 'máu' },
  dex: { n: 'Nhanh Nhẹn', from: 'archer', c: '#d18a12', f: v => ({ cs: 60 * v / (v + 700), crit: 15 * v / (v + 700) }), d: 'tốc độ đánh và chí mạng' },
  int: { n: 'Trí Tuệ', from: 'wraith', c: '#3f6fe0', f: v => ({ mana: v ** .6, es: 1.8 * v ** .7 }), d: 'năng lượng và khiên phép' },
  end: { n: 'Cứng Cỏi', from: 'brute', c: '#7d6a5a', f: v => ({ armour: 4 * v ** .7, res: 35 * v / (v + 400) }), d: 'giáp và kháng phép' },
};
export const SOUL = [1, 2, 5, 20], soulPow = lv => 1 + .1 * Math.max(0, lv - 1), attrOf = k => Object.keys(ATTR).find(a => ATTR[a].from === k);      // by rarity

// The stat board: ranks without a cap, paid with the essence every monster leaves. Rates that cannot grow for ever close in on a limit instead.
const lim = (top, half) => r => top * r / (r + half), lin = k => r => k * r;
export const essence = (rar, lv) => 5 * [1, 3, 10, 60][rar] * grow(lv) ** 1.5;
export const BOARD = {
  pow: { n: 'Uy Lực', g: 0, i: 'blade', c: 6, m: { dmg: lin(5) } }, cs: { n: 'Tốc Đánh', g: 0, i: 'wind', c: 9, m: { cs: lim(100, 60) } }, crit: { n: 'Chí Mạng', g: 0, i: 'eye', c: 9, m: { crit: lim(40, 50) } }, cm: { n: 'Đòn Hiểm', g: 0, i: 'burst', c: 8, m: { cm: lin(4) } },
  life: { n: 'Sinh Mệnh', g: 1, i: 'heart', c: 6, m: { life: lin(8), lifeP: lin(1) } }, arm: { n: 'Giáp Trụ', g: 1, i: 'body', c: 6, m: { armour: lin(8), armourP: lin(2) } }, es: { n: 'Khiên Phép', g: 1, i: 'gem', c: 7, m: { es: lin(6), esP: lin(1.5) } }, res: { n: 'Kháng Phép', g: 1, i: 'shield', c: 8, m: { res: lim(40, 40) } },
  regen: { n: 'Hồi Phục', g: 2, i: 'leaf', c: 7, m: { lr: lin(.6), lok: lin(.5) } }, mana: { n: 'Năng Lượng', g: 2, i: 'drop', c: 5, m: { mana: lin(5), mr: lin(3) } }, soul: { n: 'Gặt Hồn', g: 2, i: 'soul', c: 12, m: { soul: lim(200, 80) } }, mf: { n: 'May Mắn', g: 2, i: 'coin', c: 9, m: { mf: lim(150, 60) } },
}, BG = [['Tấn công', '#d9483f'], ['Phòng thủ', '#1f9d6b'], ['Tiện ích', '#3f6fe0']];
export const price = (id, r) => Math.round(BOARD[id].c * (1 + r) ** 1.5);      // the next rank after r
export function buy(P, id, n = 1) { let k = 0; while (k < n) { const c = price(id, P.st[id] || 0); if (P.ess < c) break; P.ess -= c; P.st[id] = (P.st[id] || 0) + 1; k++; } return k; }
export const quote = (P, id, n) => { let r = P.st[id] || 0, c = 0, k = 0; while (k < n) { const q = price(id, r); if (n > 999 && k && c + q > P.ess) break; c += q; r++; k++; } return [k, c]; };      // ranks and cost of buying n (or all that is affordable)

// Skill points: two per level, two for the first win over each zone's boss in each world tier, two for every fifth new wave survived on the endless field.
const POINT_ZONES = ['grave', 'crypt', 'frost'];
const basePoints = P => 2 * P.lv + 2 * Math.floor(P.best / 5) + 2 * Math.floor((P.def || 0) / 5);
// Old migration formula, retained for v1–v4 only; max tier was not an exact clear history.
export const legacyEarned = P => basePoints(P) + 2 * POINT_ZONES.reduce((n, z) => n + (P.done[z] || 0), 0);
export const earned = P => P.tierPoints ? basePoints(P) + P.tierPoints.legacyPoints + 2 * P.tierPoints.grants : legacyEarned(P);

export const costOf = (id, r) => TREE[id].sk ? 1 + Math.floor(r / 10) : 1;      // the points rank r + 1 asks for
export const paid = P => { let n = 0; for (const id in P.rank) for (let r = id === 'basic' ? 1 : 0; r < P.rank[id]; r++) n += costOf(id, r); return n; };
// Only the highest legacy clear per zone is known. Preserve the actual aggregate
// point budget and reserve any already-paid ambiguous lower-tier rewards globally.
export function initTierPoints(P) {
  if (P.tierPoints) return P.tierPoints;
  const max = Object.fromEntries(POINT_ZONES.map(z => [z, P.done[z] || 0]));
  const known = POINT_ZONES.filter(z => max[z] > 0).length;
  const unknown = POINT_ZONES.reduce((n, z) => n + Math.max(0, max[z] - 1), 0);
  const legacyPoints = P.pts + paid(P) - basePoints(P);
  const remaining = Math.min(unknown, Math.max(0, Math.floor(legacyPoints / 2) - known));
  const clears = Object.fromEntries(POINT_ZONES.map(z => [z, max[z] ? [[max[z], max[z]]] : []]));
  return P.tierPoints = { legacyPoints, max, remaining, clears, grants: 0 };
}
export function tierClearStatus(P, z, tier) {
  const L = P.tierPoints;
  if (!POINT_ZONES.includes(z)) return '';
  if (!L) return P.done[z] === tier ? 'cleared' : (P.done[z] || 0) > tier ? 'unknown' : '';
  if (L.clears[z].some(([lo, hi]) => tier >= lo && tier <= hi)) return 'cleared';
  return tier < L.max[z] ? 'unknown' : '';
}
// Inclusive sorted intervals keep long streaks compact; only actual clears are inserted.
function addClear(ranges, tier) {
  let i = 0, lo = tier, hi = tier;
  while (i < ranges.length && ranges[i][1] < tier - 1) i++;
  let j = i;
  while (j < ranges.length && ranges[j][0] <= hi + 1) {
    lo = Math.min(lo, ranges[j][0]); hi = Math.max(hi, ranges[j][1]); j++;
  }
  ranges.splice(i, j - i, [lo, hi]);
}
export function recordTierClear(P, z, tier) {
  if (!POINT_ZONES.includes(z) || !Number.isSafeInteger(tier) || tier < 1) return 0;
  const L = initTierPoints(P), status = tierClearStatus(P, z, tier);
  if (status === 'cleared') return 0;
  addClear(L.clears[z], tier);
  P.done[z] = Math.max(P.done[z] || 0, tier);
  if (status === 'unknown' && L.remaining > 0) { L.remaining--; return 0; }
  L.grants++;
  P.pts += 2;
  return 2;
}


// The skill tree: three branches, seven tiers. Skills and passives are both bought with the same points.
export const TIER = [0, 0, 4, 8, 14, 22, 32], BR = [{ n: 'Băng Tiễn', d: 'Thêm cầu băng, tia mạnh hơn', c: '#2a8de0' }, { n: 'Bão Sương', d: 'Đánh cả vùng, đóng băng', c: '#6a5be2' }, { n: 'Hộ Thể', d: 'Sống dai, di chuyển, nhặt đồ', c: '#1f9d6b' }];
export const TREE = {}; {
  const sk = (id, b, x, y, max, p) => { TREE[id] = { id, b, x, y, max, p, sk: 1, n: SKILLS[id].n, i: id }; }, ps = (id, b, x, y, max, p, n, i, m, big) => { TREE[id] = { id, b, x, y, max, p, n, i, m, big }; };
  sk('basic', 0, 1, 0, Infinity); ps('a_touch', 0, 1, 1, 10, 'basic', 'Cầu Gai', 'burst', { touch: 12 }); ps('a_dmg', 0, 0, 1, 10, 'basic', 'Buốt Giá', 'blade', { dmg: 8 }); ps('a_cs', 0, 2, 1, 8, 'basic', 'Nhanh Tay', 'wind', { cs: 4 }); ps('a_pierce', 0, 0, 2, 5, 'a_dmg', 'Xuyên Phá', 'pierce', { pierce: 1 }); ps('a_crit', 0, 1, 2, 10, 'a_touch', 'Điểm Yếu', 'eye', { crit: 2, cm: 8 }); ps('a_multi', 0, 2, 2, 3, 'a_cs', 'Tia Kép', 'multi', { bproj: 1 });
  ps('a_chain', 0, 0, 3, 3, 'a_pierce', 'Tia Nảy', 'chain', { bchain: 1 }); ps('a_orbit', 0, 1, 3, 2, 'a_crit', 'Song Cầu', 'orb', { orb: 1 }); ps('a_rush', 0, 2, 3, 8, 'a_multi', 'Cơn Lốc', 'clock', { cs: 3, cdr: 3 }); ps('k_cold', 0, 0, 4, 1, 'a_chain', 'Máu Lạnh', 'flake', { k_cold: 1 }, 1); ps('a_end', 0, 1, 4, 10, 'a_orbit', 'Tim Băng Hà', 'heart', { dmg: 12, flat: 2 }); ps('k_many', 0, 2, 4, 1, 'a_rush', 'Vạn Tiễn', 'multi', { k_many: 1 }, 1);
  sk('nova', 1, 1, 0, Infinity); ps('b_aoe', 1, 0, 1, 8, 'nova', 'Lan Toả', 'wide', { aoe: 6 }); sk('spikes', 1, 1, 1, Infinity, 'nova'); ps('b_frz', 1, 2, 1, 10, 'nova', 'Giá Rét', 'flake', { frz: 12, chill: 6 }); ps('b_mr', 1, 0, 2, 10, 'b_aoe', 'Suối Nguồn', 'drop', { mr: 12, manaP: 4 }); sk('storm', 1, 1, 2, Infinity, 'spikes'); ps('b_flat', 1, 2, 2, 10, 'b_frz', 'Sương Muối', 'blade', { flat: 2 });
  ps('b_dur', 1, 0, 3, 8, 'b_mr', 'Đông Dài', 'clock', { dur: 8, cdr: 3 }); ps('b_end', 1, 1, 3, 10, 'storm', 'Đại Hồng Băng', 'wide', { aoe: 5, dmg: 9 }); ps('b_deep', 1, 2, 3, 10, 'b_flat', 'Móng Vuốt Đông', 'eye', { dmg: 6, cm: 10 }); ps('k_calm', 1, 0, 4, 1, 'b_dur', 'Tĩnh Tâm', 'drop', { k_calm: 1 }, 1); ps('k_burst', 1, 2, 4, 1, 'b_deep', 'Vỡ Tung', 'burst', { k_burst: 1 }, 1);
  sk('blink', 2, 1, 0, Infinity); ps('c_life', 2, 0, 1, 10, 'blink', 'Sinh Lực', 'heart', { lifeP: 5 }); sk('shield', 2, 1, 1, Infinity, 'blink'); ps('c_es', 2, 2, 1, 10, 'blink', 'Pha Lê', 'gem', { es: 8, esP: 8 }); ps('c_arm', 2, 0, 2, 10, 'c_life', 'Thân Đá', 'body', { armour: 12, armourP: 10 }); ps('c_ms', 2, 1, 2, 8, 'shield', 'Bước Nhẹ', 'feet', { ms: 3 }); ps('c_res', 2, 2, 2, 8, 'c_es', 'Vỏ Bọc', 'shield', { res: 4 });
  ps('c_lr', 2, 0, 3, 10, 'c_arm', 'Hồi Sinh', 'leaf', { lr: 1.5, lok: 2 }); ps('c_soul', 2, 1, 3, 10, 'c_ms', 'Gặt Hồn', 'soul', { soul: 10 }); ps('c_mf', 2, 2, 3, 10, 'c_res', 'May Mắn', 'coin', { mf: 12 }); ps('k_blood', 2, 0, 4, 1, 'c_lr', 'Huyết Thuật', 'heart', { k_blood: 1 }, 1); ps('c_dr', 2, 1, 4, 8, 'c_soul', 'Bất Khuất', 'shield', { dr: 3 }); ps('k_shell', 2, 2, 4, 1, 'c_mf', 'Vỏ Pha Lê', 'gem', { k_shell: 1 }, 1);
  ps('a_drill', 0, 0, 5, 5, 'a_end', 'Mũi Khoan', 'pierce', { pierce: 1, dmg: 6 }); ps('a_eye', 0, 1, 5, 10, 'a_end', 'Thần Nhãn', 'eye', { crit: 2, cm: 12 }); ps('a_gale', 0, 2, 5, 10, 'a_end', 'Cuồng Phong', 'wind', { cs: 4, ms: 1 }); ps('a_frost', 0, 0, 6, 10, 'a_drill', 'Hàn Khí', 'flake', { flat: 4, chill: 4 }); ps('k_exec', 0, 1, 6, 1, 'a_eye', 'Kết Liễu', 'burst', { k_exec: 1 }, 1); ps('a_god', 0, 2, 6, 10, 'a_gale', 'Vĩnh Hàn Tiễn', 'blade', { dmg: 18 });
  ps('b_sea', 1, 0, 5, 10, 'b_end', 'Biển Sương', 'drop', { mr: 10, cdr: 3 }); ps('b_age', 1, 1, 5, 10, 'b_end', 'Kỷ Băng Hà', 'flake', { dmg: 14, frz: 8 }); ps('b_far', 1, 2, 5, 8, 'b_end', 'Vô Biên', 'wide', { aoe: 6, dur: 5 }); ps('b_core', 1, 0, 6, 10, 'b_sea', 'Lõi Băng', 'gem', { es: 14, manaP: 5 }); ps('k_zero', 1, 1, 6, 1, 'b_age', 'Độ Không', 'flake', { k_zero: 1 }, 1); ps('b_god', 1, 2, 6, 10, 'b_far', 'Tận Thế', 'burst', { dmg: 12, cm: 12 });
  ps('c_giant', 2, 0, 5, 10, 'c_dr', 'Khổng Lồ', 'heart', { lifeP: 6, lr: 2 }); ps('c_wall', 2, 1, 5, 10, 'c_dr', 'Tường Băng', 'body', { armour: 25, armourP: 8 }); ps('c_glass', 2, 2, 5, 10, 'c_dr', 'Gương Sương', 'gem', { es: 16, esP: 8 }); ps('c_drain', 2, 0, 6, 10, 'c_giant', 'Hút Hồn', 'leaf', { lok: 6, mok: 1 }); ps('k_undying', 2, 1, 6, 1, 'c_wall', 'Bất Tử', 'heart', { k_undying: 1 }, 1); ps('c_reap', 2, 2, 6, 10, 'c_glass', 'Thần Gặt', 'soul', { soul: 12, mf: 8 });
}
// ranks fall into named grades. A passive gains 10% strength at ranks 5 and 10, a skill gets something new at 5, 10, 15 and 20.
export const GRADE = [[1, 'Nhập Môn', '#7f97aa'], [5, 'Thành Thạo', '#22a35a'], [10, 'Tinh Thông', '#2f62d8'], [15, 'Tông Sư', '#8a4fd0'], [20, 'Thần Cấp', '#cf4a16']], grade = r => GRADE.filter(g => r >= g[0]).length;
export const amt = (t, v, r) => v * r * (t.max >= 8 ? 1 + .1 * Math.floor(r / 5) : 1);
const ar = v => o => { o.aoe *= v; }, cdx = v => o => { o.cdx *= v; }, du = v => o => { o.durx *= v; }, ec = o => { o.echo++; }, far = v => o => { o.rx *= v; }, S3 = 'mở lỗ ngọc thứ ba', no = () => { };
export const PERK = {
  basic: { 5: ['có 2 cầu băng, ' + S3, no], 10: ['có 3 cầu băng', no], 15: ['có 4 cầu băng', no], 20: ['có 5 cầu băng, tia xuyên thêm 2 quái', o => { o.pierce += 2; }] }, nova: { 5: [S3, no], 10: ['vùng rộng thêm 30%', ar(1.3)], 15: ['đóng băng dễ gấp rưỡi', o => { o.frz *= 1.5; }], 20: ['nổ thêm một vòng', ec] },
  spikes: { 5: [S3, no], 10: ['vùng rộng thêm 30%', ar(1.3)], 15: ['hồi chiêu nhanh hơn 30%', cdx(.7)], 20: ['gai mọc thêm một lượt', ec] }, storm: { 5: [S3, no], 10: ['kéo dài thêm 25%', du(1.25)], 15: ['vùng rộng thêm 40%', ar(1.4)], 20: ['gây thêm 40% sát thương', o => { o.more *= 1.4; }] },
  blink: { 5: ['xa thêm 25%', far(1.25)], 10: ['hồi chiêu nhanh hơn 25%', cdx(.75)], 15: ['xa thêm 25%', far(1.25)], 20: ['hồi chiêu nhanh hơn 35%', cdx(.65)] }, shield: { 5: ['kéo dài thêm 20%', du(1.2)], 10: ['hồi chiêu nhanh hơn 20%', cdx(.8)], 15: ['kéo dài thêm 25%', du(1.25)], 20: ['hồi chiêu nhanh hơn 25%', cdx(.75)] },
};
export const lvFor = (t, r) => t.sk ? r > 10 ? 2 * r - 10 : 1 : r > 5 ? 2 * r - 2 : 1;      // the character level a high rank asks for
// ---- the champion being played: rewrites the names, numbers and texts above in place ----
export let CH = CHAMPS.ice, champ = 'ice'; const deep = o => JSON.parse(JSON.stringify(o, (k, v) => v === Infinity ? 'inf' : v)), KEEP = { SKILLS: deep(SKILLS), STAT: { ...STAT }, BR: deep(BR), W: deep(GEAR.weapon), U: { ...UNI[0] }, N: Object.fromEntries(Object.values(TREE).map(t => [t.id, t.n])), PB: Object.fromEntries(Object.entries(PERK.basic).map(([k, v]) => [k, v[0]])), DEEP: SUP.deep.d };
// Use the save's champion rather than the mutable active class when repairing a save.
export function socketCount(P, id) {
  const rank = P.rank?.[id], skill = skillsOf(P.champ)[id];
  return rank > 0 && skill?.dmg > 0 ? (rank >= 5 ? 3 : 2) : 0;
}
export function returnLockedGems(P) {
  for (const [id, g] of Object.entries(P.gems || {})) {
    if (!Array.isArray(g?.sup)) continue;
    const n = socketCount(P, id);
    if (g.sup.length <= n) continue;
    for (const u of g.sup.splice(n)) if (u) put(P, u);
  }
}
// A shared six-slot schema with immutable overrides. UI selection never writes these rules.
function freezeRules(value) {
  if(value && typeof value==='object' && !Object.isFrozen(value)){
    for(const child of Object.values(value))freezeRules(child);
    Object.freeze(value);
  }
  return value;
}
freezeRules(CHAMPS);
const skillBooks=freezeRules(Object.fromEntries(Object.entries(CHAMPS).map(([id,hero])=>{
  const entries=Object.entries(KEEP.SKILLS).map(([slot,base])=>[
    slot,{...base,...hero.skills[slot],i:hero.icon[slot] || slot}
  ]);
  return [id,Object.fromEntries(entries)];
})));
// Weapon names and the class weapon with a name of its own, one frozen book per champion.
const gearBooks=freezeRules(Object.fromEntries(Object.entries(CHAMPS).map(([id,{weapon:w}])=>[id,{
  gear:{...structuredClone(GEAR),weapon:{n:w?w[0]:KEEP.W.n,b:KEEP.W.b.map(([n,m],i)=>[w?w[1][i]:n,{...m}])}},
  uniques:UNI.map((u,i)=>({...u,m:{...u.m},...(i===0&&w?{n:w[2],d:w[3]}:{})}))
}])));
export const gearOf = id => (gearBooks[Object.hasOwn(gearBooks,id)?id:'ice']).gear;
export const uniquesOf = id => (gearBooks[Object.hasOwn(gearBooks,id)?id:'ice']).uniques;
export const skillsOf = id => Object.hasOwn(skillBooks,id)?skillBooks[id]:skillBooks.ice;
export function use(id) {
  champ = Object.hasOwn(CHAMPS,id) ? id : 'ice'; CH = CHAMPS[champ]; const S = skillsOf(champ), ice = champ === 'ice'; for (const k in SKILLS) { for (const q in SKILLS[k]) delete SKILLS[k][q]; Object.assign(SKILLS[k], S[k]); } Object.assign(STAT, KEEP.STAT, CH.stat); BR.forEach((b, i) => { b.n = CH.br[i]?.[0] || KEEP.BR[i].n; b.d = CH.br[i]?.[1] || KEEP.BR[i].d; });
  for (const t of Object.values(TREE)) { t.n = t.sk ? SKILLS[t.id].n : CH.names[t.id] || KEEP.N[t.id]; if (t.sk) t.i = SKILLS[t.id].i; } const w = CH.weapon; GEAR.weapon.n = w ? w[0] : KEEP.W.n; GEAR.weapon.b = KEEP.W.b.map(([n, m], i) => [w ? w[1][i] : n, m]); UNI[0].n = w ? w[2] : KEEP.U.n; UNI[0].d = w ? w[3] : KEEP.U.d;
  const c = CH.count.toLowerCase(); for (const r in PERK.basic) PERK.basic[r][0] = ice ? KEEP.PB[r] : { 5: `có 2 ${c}, ${S3}`, 10: `có 3 ${c}`, 15: `có 4 ${c}`, 20: `có 5 ${c}, xuyên thêm 2 quái` }[r]; PERK.nova[15][0] = `dễ ${ice ? 'đóng băng' : CH.hold} gấp rưỡi`; SUP.deep.d = ice ? KEEP.DEEP : `Dễ ${CH.hold} gấp đôi, tăng 10% sát thương`;
}
export const spent = (P, b) => { let n = 0; for (const id in P.rank) if (TREE[id].b === b) n += P.rank[id]; return n - (b === 0 ? 1 : 0); };      // the free first rank does not count
export function block(P, id) {       // why this node cannot be raised now, or '' when it can
  const t = TREE[id], r = P.rank[id] || 0; if (r >= t.max) return 'Đã đạt bậc cao nhất'; if (t.p && !P.rank[t.p]) return 'Cần ' + TREE[t.p].n + ' trước'; const need = TIER[t.y] - spent(P, t.b); if (need > 0) return `Cần thêm ${need} điểm trong nhánh ${BR[t.b].n}`; if (P.lv < lvFor(t, r + 1)) return `Bậc ${r + 1} cần nhân vật cấp ${lvFor(t, r + 1)}`; const c = costOf(id, r); return P.pts >= c ? '' : P.pts ? `Cần ${c} điểm, còn ${P.pts}` : 'Hết điểm kỹ năng'; }
export const raise = (P, id, n = 1) => ({ ...P, rank: { ...P.rank, [id]: (P.rank[id] || 0) + n } });
const soft = (v, knee, cap) => v <= knee ? v : cap - (cap - knee) * Math.exp((knee - v) / (cap - knee)), CAP = { cs: [120, 320], crit: [55, 95], aoe: [60, 180], cdr: [50, 200], ms: [40, 80], res: [50, 75], dr: [20, 45], mf: [200, 600], cm: [150, 450], proj: [3, 6] };      // past the knee a rate bends towards its limit
export function stats(P, extra = null) {        // everything is recomputed from the level, the gear and the tree
  const s = {}; for (const k in STAT) s[k] = 0; const add = m => { for (const k in m) s[k] += m[k]; };
  for (const sl in P.eq) { const it = P.eq[sl]; if (!it) continue; for (const k in it.imp) s[k] += val(P, it, k, it.imp[k]); for (const [k, v] of it.mods) s[k] += val(P, it, k, v); } for (const id in P.rank) { const m = TREE[id].m; if (m) for (const k in m) s[k] += amt(TREE[id], m[k], P.rank[id]); } const C = CHAMPS[P.champ] || CHAMPS.ice; add(C.base); for (const a in ATTR) { const m = ATTR[a].f(P.soul[a] || 0), w = a === C.main ? 1.35 : 1; for (const k in m) s[k] += m[k] * w; } for (const id in P.st) for (const k in BOARD[id].m) s[k] += BOARD[id].m[k](P.st[id]); mastStats(P, add); if (extra) add(extra);
  for (const k in CAP) s[k] = soft(s[k], ...CAP[k]); s.mr = Math.max(-80, s.mr);
  const L = P.lv; s.maxLife = (C.life[0] + C.life[1] * (L - 1) + s.life) * (1 + s.lifeP / 100) * (s.k_shell ? .5 : 1); s.maxMana = (C.mana[0] + C.mana[1] * (L - 1) + s.mana) * (1 + s.manaP / 100); s.maxEs = (s.es) * (1 + s.esP / 100) * (s.k_shell ? 2 : 1); s.arm = s.armour * (1 + s.armourP / 100); 
  s.manaR = (3.6 + s.maxMana * .035) * (1 + s.mr / 100); s.lifeR = .8 + s.lr + s.maxLife * .004; s.speed = C.speed * (1 + s.ms / 100); return s;
}
export function skillStats(P, s, id) {
  const C = CHAMPS[P.champ] || CHAMPS.ice, k = skillsOf(P.champ)[id], g = P.gems[id], rank = P.rank[id] || 1, lv = Math.max(1, Math.round(P.lv * .75) + rank - 1 + s.gem), o = { id, lv, rank, orbs: id === 'basic' ? 1 + Math.min(4, Math.floor(rank / 5)) + s.orb + s.u_orb : 0, proj: 0, pierce: (k.pierce || 0) + s.pierce, chain: id === 'basic' ? s.bchain : 0, more: 1 + .06 * (rank - 1), aoe: 1 + s.aoe / 100, cs: 1 + s.cs / 100, crit: 5 + s.crit, cm: 150 + s.cm, frz: (k.frz || 1) * (1 + s.frz / 100), echo: 0, siphon: 0, cdx: 1, durx: 1, rx: 1, cost: k.cost * (1 + (lv - 1) * .045) };
  if (id === 'basic') o.proj = o.orbs + Math.round(s.proj) + s.bproj + (s.k_many ? 2 : 0); for (const r in PERK[id]) if (rank >= r) PERK[id][r][1](o); if (s.k_calm) o.more *= 1.45; if (s.k_blood) o.more *= 1.25; if (s.k_many && k.tags.includes('proj')) o.more *= .85; for (const u of (g?.sup || []).slice(0, socketCount(P, id))) if (u && fits(u.k, id, P.champ)) { SUP[u.k].f(o); o.more *= 1 + .05 * upOf(P, u); } if (s.k_calm) o.crit = 0;
  o.dmg = (k.dmg * gemPow(lv) + (k.dmg ? s.flat * (id === 'storm' || k.hits ? .5 : 1) * (id === 'basic' ? k.cast / .62 : 1) : 0)) * (1 + s.dmg / 100) * o.more; o.cast = k.cast / o.cs; o.cd = (k.cd || 0) * o.cdx / (1 + s.cdr / 100); o.r = (k.r || 0) * (id === 'blink' || id === 'basic' ? o.rx : Math.sqrt(o.aoe)); o.dur = (k.dur || 0) * o.durx * (1 + s.dur / 100); o.sum = id === 'basic' ? 1 + (o.proj - 1) * C.part : k.hits || 1; o.dot = (C.dot || 0) * (1 + s.chill / 100); return o;
}
export const STORM_TICK = .33;
// Nominal single-target DPS: assumes sustained casting and hits, not enemy mitigation or movement.
export const dps = (P, s, id) => {
  const o = skillStats(P, s, id), k = skillsOf(P.champ)[id]; if (!k.dmg) return 0;
  const hit = o.dmg * (1 + Math.min(100, o.crit) / 100 * (o.cm / 100 - 1));
  const repeats = 1 + o.echo + (id !== 'basic' && s.u_echo ? .2 : 0);
  const hits = id === 'storm' ? Math.floor(o.dur / STORM_TICK) : o.sum;
  return hit * (1 + o.dot) * repeats * hits / Math.max(o.cast, o.cd);
};
// ---- which gear to recommend ----
export const attack = (P, s) => { let n = 0; for (const id in P.gems) if (P.rank[id] && skillsOf(P.champ)[id].dmg) n += dps(P, s, id) * (id === 'basic' ? 1 : .35); return n; };      // attack power: the basic attack in full, active skills in part
// For every slot the one item that would raise attack power most: worn as it is, or after the levels its spare copies can pay for.
// Returns a map from item to the gain in percent.
export function advise(P) {
  const out = new Map(), base = attack(P, stats(P)), best = {}; const test = (it, sl) => {
    const k = key(it), u = upOf(P, it), old = P.eq[sl], had = k in P.up; let c = spare(it), lv = u; while (lv - u < 60 && c >= (it.rar === 3 ? 1 : it.rar === 2 ? 2 : 3) + lv) { c -= (it.rar === 3 ? 1 : it.rar === 2 ? 2 : 3) + lv; lv++; } P.eq[sl] = it; P.up[k] = lv; const g = attack(P, stats(P)) / base - 1; P.eq[sl] = old; if (had) P.up[k] = u; else delete P.up[k]; if (g > .004 && !(best[sl]?.g >= g)) best[sl] = { it, g, up: lv - u }; };
  for (const sl of EQ) if (P.eq[sl]) test(P.eq[sl], sl); for (const it of P.bag) if (it.t === 'gear') { if (it.slot !== 'ring1') test(it, it.slot); else { test(it, 'ring1'); test(it, 'ring2'); } }
  for (const sl in best) { const { it, g, up } = best[sl]; if (!(out.get(it)?.g >= g)) out.set(it, { g, up, slot: sl }); } return out;
}
