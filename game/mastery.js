// Two masteries for every champion. Pick one, raise its nodes with mastery points; the last node changes how the class plays.
const node = (id, n, i, m, max = 3) => Object.freeze({ id, n, i, m: Object.freeze(m), max });
const way = (id, n, d, nodes, cap) => Object.freeze({ id, n, d, nodes: Object.freeze(nodes), cap: Object.freeze(cap) });
export const MASTERY = Object.freeze({
  ice: [
    way('i_lance', 'Băng Tiễn', 'Một mục tiêu, phá băng thật đau', [node('sig', 'Lõi Nhọn', 'pierce', { sig: 20 }), node('dmg', 'Tia Tụ', 'blade', { dmg: 10 }), node('crit', 'Điểm Nứt', 'eye', { crit: 3, cm: 10 }), node('mana', 'Hơi Lạnh', 'drop', { mr: 15 })], { id: 'i_spear', n: 'Một Nhát', d: 'Phá băng gây thêm 60% sát thương lên mục tiêu chính, không lan sang quái khác.' }),
    way('i_age', 'Kỷ Băng Hà', 'Phá băng lan cả đám', [node('sig', 'Mảnh Vỡ', 'burst', { sig: 15 }), node('aoe', 'Biển Băng', 'wide', { aoe: 6 }), node('frz', 'Rét Buốt', 'flake', { frz: 12, chill: 6 }), node('es', 'Vỏ Băng', 'gem', { es: 12, esP: 6 })], { id: 'i_spread', n: 'Băng Truyền', d: 'Phá băng gây sát thương lan gấp đôi và đặt 2 dấu băng lên quái đứng gần.' }),
  ],
  fire: [
    way('f_hill', 'Hoả Sơn', 'Lửa lan từ con này sang con khác', [node('sig', 'Dung Nham', 'burst', { sig: 15 }), node('aoe', 'Miệng Núi', 'wide', { aoe: 6 }), node('burn', 'Cháy Dai', 'flame', { chill: 12 }), node('life', 'Da Than', 'heart', { lifeP: 5 })], { id: 'f_volcano', n: 'Dây Lửa', d: 'Vòng Lửa làm nổ quái nào thì quái đứng gần nhận 2 tầng cháy.' }),
    way('f_star', 'Thiên Hoả', 'Dồn nhiệt cho một đòn lớn', [node('sig', 'Tâm Lửa', 'flame', { sig: 20 }), node('dmg', 'Nung Đỏ', 'blade', { dmg: 10 }), node('cdr', 'Bùng Lại', 'clock', { cdr: 6 }), node('mana', 'Lò Hơi', 'drop', { mr: 15 })], { id: 'f_sky', n: 'Lửa Trời', d: 'Mỗi tầng cháy nổ mạnh thêm 50%, chiêu sinh ít nhiệt hơn 25%.' }),
  ],
  archer: [
    way('a_sharp', 'Thần Xạ', 'Đứng yên, ngắm kỹ, bắn một phát', [node('sig', 'Nín Thở', 'eye', { sig: 20 }), node('crit', 'Mắt Ưng', 'eye', { crit: 3, cm: 10 }), node('dmg', 'Dây Cứng', 'bow', { dmg: 10 }), node('pierce', 'Mũi Thép', 'pierce', { pierce: 1 }, 1)], { id: 'a_true', n: 'Bách Phát', d: 'Tên Xuyên Phá bắn khi đủ 100 tập trung luôn chí mạng.' }),
    way('a_rain', 'Liên Tiễn', 'Mưa tên giữ chân cả đám', [node('dur', 'Mưa Dài', 'clock', { dur: 8 }), node('aoe', 'Tán Rộng', 'wide', { aoe: 6 }), node('cs', 'Tay Nhanh', 'wind', { cs: 5 }), node('ms', 'Chân Nhẹ', 'feet', { ms: 3 })], { id: 'a_flood', n: 'Mưa Không Dứt', d: 'Mưa Tên làm quái chậm 40% và mỗi nhịp trúng cho 2 tập trung.' }),
  ],
  warrior: [
    way('k_wall', 'Thiết Vệ', 'Đứng vững, đỡ mọi đòn', [node('armour', 'Áo Dày', 'body', { armour: 20, armourP: 6 }), node('life', 'Thân Sắt', 'heart', { lifeP: 5 }), node('dr', 'Trụ Vững', 'shield', { dr: 2 }), node('lr', 'Liền Thương', 'leaf', { lr: 1.5 })], { id: 'k_guard', n: 'Bức Tường', d: 'Đỡ chuẩn không tốn thủ lực và hồi 8% máu.' }),
    way('k_blade', 'Liên Trảm', 'Đỡ rồi phản công', [node('sig', 'Lưỡi Báo Thù', 'blade', { sig: 20 }), node('dmg', 'Chém Sâu', 'blade', { dmg: 10 }), node('cs', 'Tay Kiếm', 'wind', { cs: 5 }), node('aoe', 'Vòng Kiếm', 'whirl', { aoe: 6 })], { id: 'k_wide', n: 'Phản Công Rộng', d: 'Đòn phản công văng 60% sát thương sang mọi quái cách 2,5 mét.' }),
  ],
  brawler: [
    way('b_fist', 'Quyền Bá', 'Gom đủ chuỗi rồi dứt điểm', [node('sig', 'Dồn Lực', 'fist', { sig: 20 }), node('dmg', 'Nắm Sắt', 'blade', { dmg: 10 }), node('crit', 'Huyệt Đạo', 'eye', { crit: 3, cm: 10 }), node('aoe', 'Chấn Địa', 'wide', { aoe: 6 })], { id: 'w_break', n: 'Phá Quyền', d: 'Đấm Đất khi đủ 5 chuỗi đòn gây thêm 40% sát thương.' }),
    way('b_blood', 'Huyết Quyền', 'Càng đánh càng khoẻ', [node('life', 'Máu Nóng', 'heart', { lifeP: 5 }), node('lok', 'Khát Đòn', 'leaf', { lok: 4, lr: 1 }), node('cs', 'Liên Hồi', 'wind', { cs: 5 }), node('armour', 'Gân Đồng', 'body', { armour: 14, armourP: 5 })], { id: 'w_blood', n: 'Uống Máu', d: 'Đấm Đất hồi máu gấp ba cho mỗi chuỗi đòn.' }),
  ],
});
export const CAP_NEEDS = 8, MAST_FROM = 10, MAST_MAX = 13;
export const mastPoints = lv => lv < MAST_FROM ? 0 : Math.min(MAST_MAX, 1 + Math.floor((lv - MAST_FROM) / 5));
export const freshMast = () => ({ pick: null, rank: {} });
export const waysOf = champ => MASTERY[champ] || MASTERY.ice;
export const wayOf = P => waysOf(P.champ).find(w => w.id === P.mast?.pick) || null;
export const mastSpent = P => Object.values(P.mast?.rank || {}).reduce((n, r) => n + r, 0);
export const mastLeft = P => mastPoints(P.lv) - mastSpent(P);
export function mastBlock(P, id) {      // why this node cannot be raised, or ''
  const w = wayOf(P); if (!w) return 'Chọn một chuyên môn trước';
  const r = P.mast.rank[id] || 0, n = w.nodes.find(q => q.id === id);
  if (id !== 'cap' && !n) return 'Không thuộc chuyên môn này';
  if (r >= (n ? n.max : 1)) return 'Đã đạt bậc cao nhất';
  if (id === 'cap' && mastSpent(P) < CAP_NEEDS) return `Cần đặt ${CAP_NEEDS} điểm vào các nút trên`;
  return mastLeft(P) > 0 ? '' : P.lv < MAST_FROM ? `Mở ở cấp ${MAST_FROM}` : 'Hết điểm chuyên môn';
}
export function mastStats(P, add) {
  const w = wayOf(P); if (!w) return;
  for (const n of w.nodes) { const r = P.mast.rank[n.id] || 0; if (r) add(Object.fromEntries(Object.entries(n.m).map(([k, v]) => [k, v * r]))); }
}
export const capstoneOf = P => { const w = wayOf(P); return w && P.mast.rank.cap ? w.cap.id : ''; };
export function validMast(mast, champ, lv) {
  if (mast === undefined) return true;
  if (!mast || typeof mast !== 'object' || !mast.rank || typeof mast.rank !== 'object') return false;
  const w = waysOf(champ).find(q => q.id === mast.pick);
  if (!w) return mast.pick === null && !Object.keys(mast.rank).length;
  let n = 0; for (const [id, r] of Object.entries(mast.rank)) { const q = w.nodes.find(k => k.id === id); if (!q && id !== 'cap' || !Number.isSafeInteger(r) || r < 0 || r > (q ? q.max : 1)) return false; n += r; }
  return n <= mastPoints(lv) && (!mast.rank.cap || n - 1 >= CAP_NEEDS);
}
