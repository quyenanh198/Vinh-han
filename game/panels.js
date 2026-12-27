// Newer panels: masteries and saved builds, map modifiers, boons, end of a run, settings, first steps. Mixed into UI.prototype.
import * as D from './data.js';
import * as M from './mastery.js';
import * as En from './encounter.js';
import { STANCES, TEAM, RANK_MAX, FORT_MAX } from './siege.js';
import { resourceView, resourceOf } from './resource.js';
import { SLOTS as LOADS } from './loadout.js';
import { t, terms } from './text.js';
import { play } from './sfx.js';
const $ = i => document.getElementById(i), pct = v => Math.round(v * 100) + '%';
// cells of art/ui.webp: resources empty 0-4, part 5-9, full 10-14 (heat: locked), coach 16-23, portraits 24-28, roles 29-33
const CH5 = ['ice', 'fire', 'archer', 'warrior', 'brawler'], cell = i => `--x:${i % 8};--y:${i >> 3}`, art = (i, c = '') => `<span class="ai ${c}" style="${cell(i)}" aria-hidden="true"></span>`;
const ROAD = ['Tây', 'Tây bắc', 'Bắc'];
const COACH = [
  ['coach.move', (G, u) => (u.walked = (u.walked || 0) + (G.p.move > .5 ? 1 : 0)) > 60],
  ['coach.map', G => G.z.kind !== 'camp'],
  ['coach.fight', G => G.P.kills >= 5],
  ['coach.dodge', (G, u) => (u.saw ||= G.areas.some(a => a.k === 'tele' && a.dmg > 0)) && (u.sawT = (u.sawT || 0) + 1) > 240 || G.P.kills >= 25],
  ['coach.skill', G => Object.keys(G.P.gems).length > 1],
  ['coach.sig', (G, u) => { const v = resourceView(G); if (v.id === 'heat' ? v.v >= 70 : v.id === 'guard' ? G.p.shield > 0 : v.v >= v.max) u.full = 1; return !!u.full; }],
  ['coach.wear', G => Object.values(G.P.eq).some(Boolean)],
  ['coach.boss', G => !!G.P.done.grave],
];
export const COACH_END = COACH.length;
export const panelMethods = {
  // ---- masteries and builds ----
  mast() {
    const G = this.G, P = G.P, camp = G.z.kind === 'camp', W = M.waysOf(P.champ), left = M.mastLeft(P), all = M.mastPoints(P.lv), d = resourceOf(P.champ);
    $('mp').textContent = P.lv < M.MAST_FROM ? `Mở ở cấp ${M.MAST_FROM}` : `Còn ${left}/${all} điểm`;
    const node = (w, n, on) => { const r = on ? P.mast?.rank[n.id] || 0 : 0, cap = n === w.cap, id = cap ? 'cap' : n.id, max = cap ? 1 : n.max, rr = on ? P.mast?.rank[id] || 0 : 0, why = on ? M.mastBlock(P, id) : 'Chưa chọn'; const txt = cap ? n.d : Object.entries(n.m).map(([k, v]) => D.line(k, v * Math.max(1, rr))).join(', '); return `<li class="${rr ? 'got' : ''}${cap ? ' cap' : ''}">${cap ? this.ico('burst') : this.ico(n.i)}<div><b>${n.n} <small>${rr}/${max}</small></b><p>${txt}</p></div>${on ? `<button data-m="${id}" ${why ? 'disabled' : ''} title="${why}" aria-label="Nâng ${n.n}${why ? ', ' + why : ''}">▲</button>` : ''}</li>`; };
    let h = `<p>${d.n} là tài nguyên riêng của ${D.CHAMPS[P.champ].n}. Chọn một chuyên môn, có điểm mỗi 5 cấp từ cấp ${M.MAST_FROM}. ${camp ? 'Đang ở trại nên đổi được, không mất gì.' : 'Muốn đổi thì về trại.'}</p><div class="ways">`;
    for (const w of W) { const on = P.mast?.pick === w.id; h += `<section class="${on ? 'on' : ''}"><h3>${w.n}</h3><p class="dim">${w.d}</p>${on ? '<p class="up">Đang dùng</p>' : `<button data-w="${w.id}" class="pri" ${camp && P.lv >= M.MAST_FROM ? '' : 'disabled'}>Chọn ${w.n}</button>`}<ul>${[...w.nodes, w.cap].map(n => node(w, n, on)).join('')}</ul></section>`; }
    h += `</div>${P.mast?.pick ? `<p><button data-mr="1" ${camp && M.mastSpent(P) ? '' : 'disabled'}>Hoàn điểm chuyên môn</button></p>` : ''}<h3>Bộ đã lưu</h3><p class="dim">Một bộ nhớ kỹ năng, chuyên môn, phím, ngọc và đồ đang mặc. Đồ không bị nhân đôi, món đã phá sẽ được báo thiếu.</p><div class="loads">`;
    for (let i = 0; i < LOADS; i++) { const L = P.loads?.[i]; h += `<section><b>${L ? L.n : 'Ô ' + (i + 1) + ' trống'}</b><p class="dim">${L ? `${M.waysOf(P.champ).find(w => w.id === L.mast.pick)?.n || 'Chưa chọn chuyên môn'}, ${Object.values(L.eq).filter(Boolean).length} món đồ` : 'Lưu cách chơi đang dùng'}</p><div class="act"><button data-ls="${i}">${L ? 'Lưu đè' : 'Lưu'}</button><button data-lu="${i}" class="pri" ${L && camp ? '' : 'disabled'}>Dùng</button></div></section>`; }
    $('mb').innerHTML = h + '</div>';
    $('mb').onclick = e => { const b = e.target.closest('button'); if (!b) return; const q = b.dataset; if (q.w) { if (this.sure(b, 'Bấm lần nữa', !P.mast?.pick)) G.pickMastery(q.w); else return; } else if (q.m) G.raiseMastery(q.m); else if (q.mr) G.resetMastery(); else if (q.ls) { if (!this.sure(b, 'Đè bộ cũ?', !P.loads?.[+q.ls])) return; G.saveLoad(+q.ls, 'Bộ ' + (+q.ls + 1)); this.note('Đã lưu bộ ' + (+q.ls + 1)); } else if (q.lu) G.useLoad(+q.lu); this.mast(); };
  },
  sure(b, text, skip) { if (skip || b.dataset.sure) return true; const old = b.textContent; b.dataset.sure = 1; b.textContent = text; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = old; } }, 3000); return false; },
  // ---- the map: modifiers of the next trip ----
  modsBox() {
    const P = this.G.P, on = P.mods || [], open = !!P.done.grave, R = En.modReward(on); $('mods').innerHTML = open ? `<h4>Thử thách cho chuyến sau (${on.length}/${En.MODS_MAX})</h4><div class="chips">${Object.entries(En.MODS).map(([id, m]) => { const has = on.includes(id), ok = has || En.validMods([...on, id]); return `<button data-mod="${id}" aria-pressed="${has}" class="${has ? 'pri' : ''}" ${ok ? '' : 'disabled'} title="${m.d}">${m.n} <small>+${m.pts}</small></button>`; }).join('')}</div><p class="dim">${on.length ? on.map(id => En.MODS[id].d).join('. ') + `. Đổi lại: đồ rơi tốt hơn ${R.mf}%, kinh nghiệm thêm ${R.xp}%${R.gem ? ', trùm rơi thêm một viên ngọc' : ''}.` : 'Áp dụng cho ba vùng có trùm, tính từ lần vào vùng kế tiếp.'}</p>` : '';
    $('mods').onclick = e => { const id = e.target.closest('[data-mod]')?.dataset.mod; if (!id) return; const L = on.includes(id) ? on.filter(q => q !== id) : [...on, id]; if (!En.validMods(L)) return; P.mods = L; play('ui'); this.save(); this.modsBox(); };
  },
  // ---- boons and the end of a run ----
  draft(d) {
    const e = $('draft'); e.hidden = !d; document.body.classList.toggle('drafting', !!d); if (!d) return; e.innerHTML = `<h3>Chọn một ơn <small id="dt"></small></h3><div>${d.ids.map(id => { const b = En.BOONS[id], n = this.G.boons[id] || 0; return `<button data-bn="${id}"><b>${b.n}${n ? ` <small>đã có ${n}</small>` : ''}</b><span>${b.d}</span>${b.risk ? '<em>Có rủi ro</em>' : b.siege ? '<em>Cho cả đội</em>' : ''}</button>`; }).join('')}</div>`;
    e.onclick = q => { const id = q.target.closest('[data-bn]')?.dataset.bn; if (id) this.G.pickBoon(id); };
  },
  report(s) {
    const L = s.log, names = D.CHAMPS, bo = Object.entries(s.boons).map(([id, n]) => En.BOONS[id].n + (n > 1 ? ' ×' + n : '')).join(', '), top = L ? Math.max(1, ...Object.values(L.team)) : 1;
    return `<ul class="st"><li><span>Đợt</span><b>${s.wave}</b></li>${L ? `<li><span>Ngọn lửa còn</span><b>${pct(Math.max(0, s.core))}</b></li><li><span>Vàng đã dùng</span><b>${D.short(s.spent)}</b></li><li><span>Đồng đội gục</span><b>${L.falls} lần</b></li>` : ''}<li><span>Ơn đã chọn</span><b>${bo || 'Chưa có'}</b></li></ul>${L ? `<h4>Từng đường</h4><ul class="st">${L.gates.map((g, i) => `<li><span>${ROAD[i]}</span><b>hạ ${g.kills}, lọt ${pct(g.leak / Math.max(1, L.core))}</b></li>`).join('')}</ul><h4>Sát thương đồng đội</h4><ul class="bars">${Object.entries(L.team).map(([k, v]) => `<li style="--c:${names[k].col};--v:${v / top}"><span>${names[k].n}, bậc ${s.ranks[k]}</span><i></i><b>${D.short(v)}</b></li>`).join('')}</ul>` : ''}`;
  },
  // named `goalWon` because `goal` is the one-line hint under the zone name
  goalWon(s) { this.closeAll(); const e = $('won'); e.hidden = false; $('wonb').innerHTML = this.report(s); e.querySelector('h2').textContent = s.mode === 'defend' ? 'Giữ được thành!' : 'Qua đủ 20 đợt!'; $('won-home').onclick = () => { e.hidden = true; this.travel('camp'); }; $('won-on').onclick = () => { e.hidden = true; this.G.pushOn(); }; $('won-on').focus?.({ preventScroll: true }); },
  // ---- the siege: orders, fortifying, what comes next ----
  siegeInit(G) {
    const on = !!G.core; this.place = null; this.draft(null); $('won').hidden = true; document.body.classList.toggle('sg', on); $('siege').hidden = !on; if (!on) return;
    $('siege').innerHTML = `<div class="top"><strong></strong><button id="team" aria-expanded="true">Đội hình</button><button id="rush" class="pri">Gọi sớm</button></div><div class="rows"><div class="cr"><b>Ngọn lửa</b><button data-up="core"></button><button id="fort"></button><i></i></div>${G.team.map((a, i) => `<div style="--c:${a.C.col}"><button class="who" data-at="${i}">${art(24 + CH5.indexOf(a.champ))}<b></b>${art(29 + CH5.indexOf(a.champ), 'role')}</button><button data-up="${i}"></button><i></i></div>`).join('')}</div><div class="orders" hidden></div><div class="fc"></div>`;
    this.sr = [...$('siege').querySelector('.rows').children]; this.fcw = null; this.ordK = ''; this.fold(innerHeight < 560 || innerWidth < 820);
  },
  fold(v) { this.folded = v; $('siege').classList.toggle('min', v); $('team').setAttribute('aria-expanded', !v); if (v && this.place) this.placing(null); },
  siegeTap(b) {
    const G = this.G; if (b.id === 'rush') G.rush(); else if (b.id === 'team') this.fold(!this.folded); else if (b.id === 'fort') G.fortify(); else if (b.dataset.st) { if (!G.stance(this.place, b.dataset.st)) this.warn('Chờ 2 giây giữa hai lần đổi lệnh'); else { this.note(`${this.place.C.n}: ${STANCES[b.dataset.st].toLowerCase()}`); this.placing(null); } }
    else if (b.dataset.up) G.train(b.dataset.up === 'core' ? G.core : G.team[+b.dataset.up]); else if (b.dataset.at) this.placing(this.place === G.team[+b.dataset.at] ? null : G.team[+b.dataset.at]);
  },
  siege(G, set) {
    const w = G.wave, R = this.sr, C = G.core, box = $('siege'), buy = (b, c, name, full) => { set(b, 't', full || `▲ ${D.short(c)}`); if (b._l !== name + c) { b._l = name + c; b.ariaLabel = full ? `${name}: ${full}` : `${name}, tốn ${c} vàng`; b.title = b.ariaLabel; } const no = !!full || w.gold < c; if (b._no !== no) { b._no = no; b.classList.toggle('no', no); } };
    set(R[0], '--v', Math.max(0, C.life / C.max).toFixed(3)); set(R[0].firstChild, 't', `Ngọn lửa ${pct(Math.max(0, C.life / C.max))}`); buy(R[0].children[1], G.price(C), 'Thêm củi, hồi 30% lửa'); buy(R[0].children[2], G.fortPrice(), `Gia cố, thêm 15% sức chứa, đã làm ${C.fort} lần`, C.fort >= FORT_MAX ? 'Hết mức' : ''); if (!C.fort || C.fort < FORT_MAX) set(R[0].children[2], 't', `⛨ ${D.short(G.fortPrice())}`);
    G.team.forEach((a, i) => { const e = R[i + 1], T = TEAM[a.champ], next = a.lv < 3 ? ', bậc 3: ' + T.r3 : a.lv < 6 ? ', bậc 6: ' + T.r6 : ''; set(e, '--v', Math.max(0, a.life / a.max).toFixed(3)); buy(e.children[1], G.price(a), `Nâng ${a.C.n}. ${T.n}${next}`, a.lv >= RANK_MAX ? 'Tối đa' : ''); set(e.querySelector('b'), 't', a.dead ? `Trở lại sau ${Math.ceil(a.dead)}` : `${a.C.n} ${a.lv}`); const on = this.place === a; if (e._on !== on) { e._on = on; e.classList.toggle('sel', on); } });
    set(box.querySelector('strong'), 't', D.short(w.gold) + ' vàng'); $('rush').disabled = w.on || w.over || !!G.draft || !!w.goal;
    const o = box.querySelector('.orders'), key = this.place ? this.place.champ + this.place.stance : ''; if (this.ordK !== key) { this.ordK = key; o.hidden = !key; box.classList.toggle('sel', !!key); if (key) o.innerHTML = `<p>${this.place.C.n}: bấm xuống đất để đặt chỗ, hoặc chọn lệnh</p>${Object.entries(STANCES).map(([id, n]) => `<button data-st="${id}" class="${this.place.stance === id ? 'pri' : ''}">${n}</button>`).join('')}`; }
    if (this.fcw !== w.next) { this.fcw = w.next; const F = w.next ? En.forecast(w.next).filter(f => f.total) : []; box.querySelector('.fc').innerHTML = F.length ? `<b>Đợt ${w.next.n} sắp tới</b>${F.map(f => `<p><span>${ROAD[f.gate]}</span> ${f.boss ? `<em>${f.boss}</em>, ` : ''}${f.kinds.slice(0, 2).map(k => `${k.c} ${k.n}`).join(', ')}${f.elite ? `, ${f.elite} hiếm` : ''}</p>`).join('')}` : ''; }
  },
  // ---- the class resource above the deck ----
  gauge(G) {
    const v = resourceView(G), e = $('res'), txt = v.pips ? '' : Math.floor(v.v) + '', parry = G.p.riposteUntil > G.time ? 'phản công ngay' : v.id === 'guard' && G.p.shield > 0 && G.p.parryUntil > G.time && v.v >= 15 ? 'đỡ chuẩn' : v.word, key = [v.id, v.pips ? v.v : Math.round(v.v), v.state, parry].join(); if (this.gk === key) return; this.gk = key;
    e.className = v.id + ' ' + v.state; e.firstElementChild.style.cssText = cell(CH5.indexOf(G.P.champ) + (v.state === 'empty' ? 0 : v.state === 'locked' || v.state === 'ready' && v.id !== 'heat' ? 10 : 5)); e.style.setProperty('--v', v.v / v.max); $('combat-cue').textContent = `${v.n}${txt ? ' ' + txt : ` ${v.v}/${v.max}`}${parry ? ', ' + parry : ''}`; e.lastElementChild.innerHTML = v.pips ? Array.from({ length: v.max }, (_, i) => `<u class="${i < v.v ? 'on' : ''}"></u>`).join('') : '<s></s>';
  },
  bossBar(G, B) {
    if (this.bph !== B) { this.bph = B; const cuts = En.PHASES[B.k] || []; $('boss').querySelector('i').innerHTML = cuts.map(q => `<u style="left:${q * 100}%"></u>`).join(''); }
    if (B.openUntil > G.time) return 'Hở, đánh mạnh vào'; if (B.bondUntil > G.time && B.bond) return `Đang được che chở, còn ${Math.ceil(B.bondUntil - G.time)}s`; if (B.brokenUntil > G.time) return 'Choáng ' + Math.ceil(B.brokenUntil - G.time) + 's'; if (B.recoverUntil > G.time) return 'Hồi sức ' + Math.ceil(B.recoverUntil - G.time) + 's'; return 'Choáng ' + Math.floor((B.stagger || 0) * 100) + '%';
  },
  // ---- first steps ----
  coach(G) {
    const n = this.prefs.coach, e = $('coach'); if (n >= COACH.length || this.on || G.p.dead) { if (!e.hidden) e.hidden = true; return; } if ((this.ct = (this.ct || 0) + 1) % 6) return;
    if (COACH[n][1](G, this.cs ||= {})) { this.setPref('coach', n + 1); this.cn = -1; if (n + 1 >= COACH.length) this.note('Xong hướng dẫn. Xem lại trong Cách chơi.'); return; }
    e.hidden = false; if (this.cn !== n) { this.cn = n; const me = CH5.indexOf(G.P.champ); e.style.cssText = cell(n === 5 && me ? me === 1 ? 6 : 10 + me : 16 + n); e.firstElementChild.textContent = t(COACH[n][0], { res: resourceOf(G.P.champ).n }); e.querySelector('small').textContent = `${n + 1}/${COACH.length}`; }
  },
  // ---- settings and the short glossary ----
  help() {
    const p = this.prefs, tick = (k, n) => `<label><input type="checkbox" data-pf="${k}" ${p[k] ? 'checked' : ''}> ${n}</label>`;
    $('prefs').innerHTML = `<h4>Dễ nhìn, dễ nghe</h4><div class="set"><label>${t('set.motion')} <select data-pf="motion">${['auto', 'less', 'full'].map(k => `<option value="${k}" ${p.motion === k ? 'selected' : ''}>${t('set.motion.' + k)}</option>`).join('')}</select></label><label>${t('set.volume')} <input type="range" min="0" max="1" step=".05" value="${p.volume}" data-pf="volume"></label>${tick('contrast', t('set.contrast'))}${tick('captions', t('set.captions'))}${tick('big', t('set.big'))}<button data-pf="coach">${t('set.coach')}</button></div>`;
    $('prefs').onchange = e => { const k = e.target.dataset.pf; if (!k) return; this.setPref(k, e.target.type === 'checkbox' ? e.target.checked : k === 'volume' ? +e.target.value : e.target.value); };
    $('prefs').onclick = e => { if (e.target.dataset.pf === 'coach' && e.target.tagName === 'BUTTON') { this.cs = {}; this.cn = -1; this.setPref('coach', 0); this.closeAll(); } };
    if (!this.verT) { this.verT = 1; fetch('version.json').then(r => r.ok ? r.json() : null).then(v => { $('ver').textContent = v ? `Phiên bản ${v.id}, ${String(v.commit).slice(0, 7)}` : 'Bản đang phát triển'; }).catch(() => {}); }
    if (!$('codex').firstChild) $('codex').innerHTML = `<h4>Thuật ngữ</h4><dl>${terms().map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><h4>Quái có vai trò riêng</h4><dl>${Object.values(En.ROLES).map(r => `<dt>${D.MOBS[r.k].n} ${r.n}</dt><dd>${r.d}</dd>`).join('')}</dl>`;
  },
  caption(k) { const s = t('cap.' + k); if (!this.prefs.captions || s === 'cap.' + k) return; const now = performance.now(); this.capT ||= {}; if (now - (this.capT[k] || -1e9) < 2500) return; this.capT[k] = now; const e = $('caps'); e.textContent = `[${s}]`; clearTimeout(this.capE); this.capE = setTimeout(() => { e.textContent = ''; }, 2200); },
};
