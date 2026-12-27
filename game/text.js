// Words shown to the player, by key and by language. New screens take their text from here so that a second language is one more table.
export const LANG = { vi: {
  'coach.move': 'Kéo cần trái hoặc bấm xuống đất để đi. Trên máy tính dùng được phím W A S D.',
  'coach.map': 'Tới bia đá xanh, mở bản đồ rồi vào Nghĩa Địa Sương.',
  'coach.fight': 'Đòn thường tự đánh quái gần nhất. Hạ 5 quái đầu tiên.',
  'coach.dodge': 'Vòng đỏ trên đất là chỗ sắp trúng đòn. Bước ra ngoài trước khi vòng đầy.',
  'coach.skill': 'Bạn có điểm kỹ năng. Mở Kỹ năng và học một chiêu.',
  'coach.sig': 'Đánh cho đầy {res}, rồi dùng chiêu để tung đòn mạnh hơn.',
  'coach.wear': 'Mở Túi đồ và mặc món có viền vàng.',
  'coach.boss': 'Đi theo đường mòn tới cuối vùng và hạ trùm.',
  'coach.skip': 'Bỏ hướng dẫn',
  'cap.roar': 'Tiếng gầm của trùm', 'cap.gate': 'Cổng mở', 'cap.level': 'Lên cấp hoặc mạnh lên', 'cap.rare': 'Đồ hiếm rơi', 'cap.ouch': 'Bạn trúng đòn', 'cap.no': 'Chưa dùng được', 'cap.slam': 'Đất rung', 'cap.shot': 'Tên bay tới',
  'set.motion': 'Chuyển động', 'set.motion.auto': 'Theo máy', 'set.motion.less': 'Giảm', 'set.motion.full': 'Đầy đủ',
  'set.contrast': 'Viền cảnh báo đậm', 'set.captions': 'Hiện chữ thay âm thanh', 'set.big': 'Chữ lớn', 'set.volume': 'Âm lượng', 'set.coach': 'Xem lại hướng dẫn',
  'term.stagger': 'Choáng|Đánh đủ nhiều thì trùm đứng yên 3 giây. Sau đó trùm khó bị choáng trong 12 giây.',
  'term.open': 'Hở|Sau đòn lớn trùm hở trong vài giây và nhận thêm 30% sát thương.',
  'term.mark': 'Dấu băng|Mỗi đòn thường của phù thuỷ băng đặt một dấu. Đủ 5 dấu, Vòng Sương phá băng.',
  'term.heat': 'Nhiệt|Chiêu lửa sinh nhiệt. Từ 70 chiêu mạnh hơn, đủ 100 thì phải chờ nguội xuống 40. Lướt và khiên làm nguội.',
  'term.focus': 'Tập trung|Cung thủ đứng yên thì tăng, chạy thì giảm. Tên Xuyên Phá dùng hết để bắn mạnh hơn.',
  'term.guard': 'Thủ lực|Chiến binh dùng khi đỡ đòn. Đỡ đúng lúc tốn ít hơn và cho một đòn phản công.',
  'term.combo': 'Chuỗi đòn|Võ sĩ đánh trúng thì tăng tới 5, ngừng 4 giây thì mất. Đấm Đất dùng hết để dứt điểm.',
  'term.ess': 'Tinh Hoa|Rơi từ quái, dùng để nâng bảng Chỉ số và đúc lại dòng của đồ hiếm.',
  'term.tier': 'Bậc thế giới|Hạ Bà Chúa Sương để mở bậc sau. Quái mạnh hơn, đồ và chỉ số cũng cao hơn.',
  'term.boon': 'Ơn|Chọn một sau đợt 5, 10 và 15. Hết lượt chơi thì ơn mất.',
} };
let lang = 'vi';
export const setLang = l => { if (LANG[l]) lang = l; };
export function t(key, vars = {}) { const s = LANG[lang][key] ?? LANG.vi[key] ?? key; return s.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m); }
export const terms = () => Object.keys(LANG.vi).filter(k => k.startsWith('term.')).map(k => t(k).split('|'));
