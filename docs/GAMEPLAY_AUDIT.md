# Vĩnh Hàn — Gameplay, Balance & Production Audit

**Ngày:** 25/12/2026 · **Baseline:** `main` @ `968fc3e8d368fc8593de573957568b061212232d`  
**Phạm vi:** gameplay, champions, combat, progression, loot, economy, UX, kỹ thuật và roadmap top-tier.  
**Loại thay đổi:** tài liệu audit; không thay đổi luật chơi, save, assets hoặc deployment.

> Kết luận: Vĩnh Hàn đã có nền tảng ARPG 3D solo khá hoàn chỉnh, với một điểm khác biệt tiềm năng là hệ thống năm champion tham gia thủ thành. Nhưng game hiện ưu tiên tăng số vô hạn hơn chiều sâu quyết định. Điều cần làm trước tiên không phải thêm class hoặc nhân damage, mà là đảm bảo combat đúng luật, xây class identity, tạo mục tiêu endgame có ý nghĩa, và đo hiệu năng/cân bằng bằng kiểm thử đáng tin cậy.

## 1. Executive summary

| Hạng mục | Điểm đánh giá thiết kế /10 | Nhận xét |
|---|---:|---|
| Core loop | 7 | Đánh, nhặt, nâng, mở vùng, quay lại rõ ràng |
| Combat & skill expression | 5 | Telegraph, kiting, CC tốt; auto-basic và damage stacking chi phối |
| Champion diversity | 5 | 5 model, vũ khí và hiệu ứng; dùng chung phần lớn cây và 6 skill archetype |
| Progression | 6 | Nhiều nguồn tăng sức mạnh nhưng dễ thành vòng lặp farm số |
| Loot & crafting | 5 | Stack tiện, ít rác; mất quyết định thay thế đồ và trade-off |
| Boss/endgame | 5 | 3 boss, 2 mode wave; thiếu thử thách ngang và mục tiêu build |
| UX/accessibility | 6 | Có HUD, map, touch, pause; cần xác thực trên thiết bị thật |
| Reliability & testing | 4 | Có script test/sim; thiếu test gates và save validation |
| Production readiness | 4 | Static web deploy đơn giản; chưa có pipeline, versioned data, telemetry |
| **Tổng bình quân** | **5.2** | Prototype/vertical slice tiềm năng, chưa đủ chứng cứ production top-tier |

Điểm là rubric định tính từ code, không phải số liệu người chơi hay benchmark ngành. 10/10 giả định combat đọc được, build đa dạng, ổn định cross-platform, progression đo được và quy trình phát hành đáng tin cậy.

**Ưu tiên đầu tư:** (1) tính đúng gameplay + save; (2) combat feel và class identity; (3) build/loot có trade-off; (4) boss + siege chiến thuật; (5) performance, onboarding và QA. Không có lý do chuyển ngay sang MMO hoặc thêm PvP trước khi core PvE ổn định.

## 2. Game hiện có gì?

### 2.1 Gameplay loop

1. Chọn một trong năm champion tại Trại Tro Tàn. Mỗi class có save riêng.
2. Mở bản đồ, chọn khu phù hợp. Tấn công thường tự động mặc định, hoặc điều khiển tay.
3. Né đòn, sử dụng kỹ năng, bình hồi phục, nhặt đồ bán kính 3.2 m.
4. Mỗi kill cho XP, thuộc tính vĩnh viễn theo loại quái và Tinh Hoa. Loot bổ sung trang bị, ngọc, đá.
5. Đầu tư điểm vào cây kỹ năng, mua stat board, ghép bản sao và craft. Có thể hoàn điểm cây kỹ năng.
6. Hạ boss mở vùng tiếp theo/lên world tier; quay lại trại hồi phục hoặc chơi wave.
7. Chơi Đồng Vô Tận hoặc Thành Tro Tàn để lập kỷ lục, kiếm tài nguyên và điểm kỹ năng.

**Điều khiển:** WASD/phím mũi tên và click-to-move; chuột trái basic, chuột phải/Q/E/R/Space gán skill; 1/2 bình máu/mana, T auto, F nhặt mục tiêu gần, I túi, K/P cây, C stats, M map, H trợ giúp, G gọi wave sớm khi thủ thành. Touch có joystick, nút skill, pinch zoom. Mở panel tạm dừng mô phỏng. Nguồn: [main.js](../game/main.js#L52-L78), [ui.js](../game/ui.js), [index.html](../game/index.html).

### 2.2 World & modes

| Vùng | Mở khóa | Level quái tier 1 | Cơ chế |
|---|---|---:|---|
| Trại Tro Tàn | Mặc định | 0 | Hồi đầy HP/mana/khiên, chọn class, map |
| Nghĩa Địa Sương | Mặc định | 1 | Outdoor, pack, chest, Kẻ Đào Mộ |
| Hầm Mộ Vua Cốt | Hạ Kẻ Đào Mộ | 5 | Dungeon, phòng/hành lang, Vua Hài Cốt |
| Đồng Băng Nứt | Hạ Vua Hài Cốt | 10 | Outdoor, Bà Chúa Sương |
| Đồng Vô Tận | Hạ Kẻ Đào Mộ | max(2, level player) | Sinh tồn, quái đuổi mọi phía |
| Thành Tro Tàn | Mặc định | max(1, level player) | Bảo vệ lửa cùng 4 đồng đội AI |

Ở tier từ 2 trở đi, với `at = tier hiển thị - 1`, level ba vùng lần lượt bằng `6at + 6/8/10`. Hạ Bà Chúa Sương tại tier cao nhất tự mở tier mới. Map gốc tạo lại ngẫu nhiên mỗi lượt vào (camp seed cố định); save không lưu trạng thái instance. Lưu mức cao nhất cho từng mode, không lưu run đang chơi. [data.js](../game/data.js#L84-L100), [game.js](../game/game.js#L24-L33), [ui.js](../game/ui.js#L136).

### 2.3 Boss và enemy behavior

| Quái | HP gốc | Damage gốc | Tốc độ | XP gốc | Vai trò |
|---|---:|---:|---:|---:|---|
| Lính Cốt | 30 | 8 | 2.5 | 10 | Cận chiến, Sức Mạnh |
| Xạ Thủ Cốt | 20 | 7 | 2.3 | 11 | Bắn xa, Nhanh Nhẹn |
| Quỷ Ăn Xác | 20 | 6 | 4.3 | 9 | Leap áp sát, Thể Chất |
| Oan Hồn | 34 | 10 | 2.6 | 16 | Projectile phép, Trí Tuệ |
| Kẻ Nghiền Xương | 120 | 19 | 1.9 | 38 | Slam AoE, Cứng Cỏi |
| Vua Hài Cốt | 900 | 22 | 2.5 | 55 | Boss, chia cộng thuộc tính |

Stats gốc chưa nhân level/rarity. Rarity quái thường/phép/hiếm: HP x1/2/4.4, damage x1/1.18/1.42, XP x1/2.5/7; boss XP x16, HP riêng encounter. Elite có 6 modifier: nhanh, khổng lồ, hung bạo, bọc thép (40% mitigation), nổ xác và hồi 2.5% HP/s. Pack roll 58% thường, 26% phép, 16% hiếm tại cấp pack (pack hiếm chỉ con đầu hiếm). Boss:

- **Kẻ Đào Mộ:** brute HP 5.5x, damage 1.1x; vòng slam, nhảy áp sát.
- **Vua Hài Cốt:** king HP 1.5x; gai theo dải, summon, slam; thêm summon khi HP dưới 50%.
- **Bà Chúa Sương:** wraith HP 26x, damage 1.25x; fan projectile, vòng phép/đợt tấn công tăng ở nửa máu.

Tính chất boss đã khác nhau nhưng chưa đủ phase độc lập, objective, arena mechanic, animation timing nhất quán. [data.js](../game/data.js#L75-L90), [game.js](../game/game.js#L181-L211).

## 3. Champion & class balance

Các giá trị dưới đây là fresh level 1, không gear, không passive/board, đã tính base bonus. DPS là estimator của hàm D.dps (không phải measured DPS).

| Champion | HP | Mana | Speed m/s | Basic dmg | Cast s | Range m | Crit | DPS estimator |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Pháp Sư Băng | 68 | 52 | 5.30 | 7.5 | .62 | 9.5 | 5% | 12.40 |
| Pháp Sư Lửa | 64 | 56 | 5.20 | 7.4 | .80 | 9.5 | 5% | 12.80 |
| Cung Thủ | 64 | 46 | 5.93 | 6.4 | .52 | 11 | 11% | 14.93 |
| Chiến Sĩ | 97.52 | 40 | 5.30 | 11.5 | .74 | 2.7 | 5% | 15.93 |
| Đấu Sĩ | 88.20 | 42 | 5.80 | 8.2 | .48 | 2.3 | 5% | 17.51 |

Nguồn: [champs.js](../game/champs.js), [data.js](../game/data.js#L166-L178), tính Node. Damage dice ±12%, crit mặc định x1.5. Tướng cận chiến DPS lý thuyết cao để bù thời gian áp sát; estimator không biết thời gian di chuyển, miss, AoE, knockback hoặc né boss. Không thể xếp tier list winner từ bảng này.

### 3.1 Skill matrix hiện tại

| Slot archetype | Ice | Fire | Archer | Warrior | Brawler |
|---|---|---|---|---|---|
| basic | Tia Sương | Cầu Lửa | Bắn Tên | Chém | Liên Quyền |
| nova | Vòng Sương | Vòng Lửa | Vòng Tiễn | Xoáy Kiếm | Đấm Đất |
| spikes | Gai Băng | Rồng Lửa | Tên Xuyên Phá | Địa Chấn | Quyền Phong |
| storm | Bão Tuyết | Mưa Thiên Thạch | Mưa Tên | Lốc Kiếm | Cuồng Phong Quyền |
| blink | Dịch Chuyển | Hoả Bộ | Lộn Nhào | Xung Phong | Nhảy Bổ |
| shield | Khiên Băng | Áo Lửa | Thân Pháp | Khiên Thủ | Cuồng Nộ |

- Ice: quỹ đạo orb, homing, slow cơ bản 30%, freeze; có contact damage, phù hợp kite/control.
- Fire: hit lan 50%, DoT 35% hit trước modifier, tích ngưỡng kích nổ; shield giảm 35% dmg và gây damage.
- Archer: 15% DoT, slow 10%, crit base +6%, range 11, shield giảm 35% và +25% tốc độ; dễ kite hơn.
- Warrior: 6% life bonus, +24 armour, +9% giảm damage, sunder 12%, nova hai hit; guard 60%.
- Brawler: +12 armour, 5% DR/life bonus, leech 0.7% max HP mỗi basic hit (có điều chỉnh multiplier), guard 30% và +35% nhịp basic.
- Thuộc tính sở trường: INT hai mage, DEX archer, END warrior, STR brawler; bonus hiệu quả 35%.
- Basic miễn mana, có thể đánh khi chạy; active chiếm cast animation; cooldown bắt đầu lúc cast. Ice shield mặc định giảm 45% damage; nova ice 11 mana, CD 1.6s, spikes 9 mana CD .9s, storm 22 mana CD 5s, blink 9 mana CD 2.6s, shield 20 mana CD 9s (class có override). [data.js](../game/data.js#L18-L32), [game.js](../game/game.js#L38-L48), [game.js](../game/game.js#L73-L167).

### 3.2 Vấn đề thiết kế

Cả 5 class cùng tree, gem, item rule, hầu hết perk. Skill đổi tên và FX nhưng nhiều lựa chọn mechanically giống nhau. Mọi class đều có Basic/Nova/Line/Storm/Mobility/Guard, cùng tăng số projectile ở rank 5/10/15/20. Build cuối game dễ hội tụ một pattern: basic nhiều hit + crit + tốc độ + damage + sustain. Ice có identity rõ nhất (orb orbit/homing), cận chiến chịu rủi ro khoảng cách mà chưa có cơ chế parry, combo hoặc position reward đủ sâu. Storm có thể mặc định mạnh vì uptime và AoE; không có mana economy riêng từng class.

### 3.3 Đề xuất class riêng (chưa có trong game)

| Class | Resource + gameplay signature | Hai hướng build khởi đầu | Trade-off |
|---|---|---|---|
| Ice | Frost mark, 1–5 orb có tích năng lượng; shatter đúng lúc | Glacial sniper / Blizzard control | Nổ mạnh tiêu hao mark; boss CC giảm dần |
| Fire | Heat buildup, vent, ignite interaction | Pyromancer AoE / Combustion single-target | Overheat khóa burst ngắn, không tự gây chết |
| Archer | Aim/Focus khi ít di chuyển; precision shot | Longbow crit / Ricochet trap | Burst cần cửa sổ aim; mobile trợ ngắm |
| Warrior | Guard meter, block/parry, retaliation | Bulwark / Cleave berserker | Guard giảm mobility; damage buff khi phản đòn |
| Brawler | Combo meter trên hit, finisher, stagger | Fist combo / Sustain breaker | Rời melee lâu mất combo; finishing move tiêu meter |

Giữ 6 slot điều khiển, thêm 2 biến thể cho mỗi active trước khi mở class thứ 6. Cây chung chỉ chứa core stats/utility, mỗi class có 8–12 node riêng và 2 mastery mutually exclusive. Không cần bắt người chơi chơi lại từ đầu để thử biến thể; respec miễn phí tại camp, preview có số liệu thật. Tách SkillDefinition, DamageEvent, StatusEffect, resource policy khỏi tên/skin.

## 4. Công thức stats & growth

### 4.1 Combat model

Với L = character level, r = skill rank, g = bonus skill level, K = base coefficient:
- Effective skill level = max(1, round(.75L) + r - 1 + g).
- G(l,k) = 1 + k·max(0,l-1).
- Skill raw damage = (K·G(skillLevel,.12)^1.5 + flat·skill-specific coefficient)·(1 + dmg/100)·more.
- more cơ bản = 1 + .06(r-1), nhân keystone/gem. Basic flat scale theo cast gốc/.62; storm hoặc multi-hit skill flat x.5.
- Cast = baseCast/(1+CS/100) trước local modifier; CD = baseCD·perkCD/(1+CDR/100). CDR thực chất cooldown recovery rate, không phải giảm cooldown trực tiếp. +100% recovery = CD/2.
- AOE radius nhân căn bậc hai của area multiplier. Effective projectile = orbs + rounded global proj + bproj + keystone; orb từ rank 1/5/10/15/20 = 1/2/3/4/5 rồi thêm passive/unique.
- Crit = 5 + s.crit trước gem, crit multiplier = 150 + s.cm.
- DPS UI = expected hit · (1+estimated DoT) · (storm ? 3 : effective hits/max(cast,cd)). Attack power = total basic DPS + .35 × sum active DPS đã học. Không phải rotation DPS.
- Incoming: DR trước; vật lý dùng armour/(armour+12·hit), tối đa 80%; phép dùng resistance; sau đó guard multiplier. ES hấp thụ trước HP. Ví dụ 240 armour giảm 50% hit 20, chỉ 16.7% hit 100 (trước guard và DR).

Life = (baseLife + growthLife·(L-1) + flat life) · (1+lifeP/100), nhân .5 nếu k_shell. Mana tương tự; ES = base flat · (1+esP/100) nhân 2 nếu shell. Regen HP = .8 + lr + .004 maxHP. Mana regen = (3.6+.035 maxMana)(1+mr/100). ES hồi 22% max/s sau 2.6s không bị hit. Bình mỗi loại 3 charge; hồi 55% HP hoặc 71.5% mana trong 2.2s (xấp xỉ tick); kill hồi charge tùy rarity. Lv-up, camp, vào siege hồi đầy. Chết ngoài siege mất tối đa 6% XP cần để lên level, không mất level. [data.js](../game/data.js#L165-L180), [game.js](../game/game.js#L54-L86), [game.js](../game/game.js#L155-L169).

### 4.2 Soft cap

Sau knee, hàm tiến về cap: cap-(cap-knee)·exp((knee-value)/(cap-knee)).

| Stat | Knee | Cap asymptotic |
|---|---:|---:|
| Cast speed bonus | 120% | 320% |
| Crit bonus | 55% | 95% (+5 base, gem cộng sau) |
| Crit multiplier bonus | 150% | 450% (+150 base) |
| AoE | 60% | 180% |
| Cooldown recovery | 50% | 200% |
| Move speed | 40% | 80% |
| Resistance | 50% | 75% |
| Damage reduction | 20% | 45% |
| Magic find | 200% | 600% |
| Global additional projectiles | 3 | 6 |

Cap chỉ áp dụng tại D.stats trước perk/gem; crit hiển thị có thể vượt 100% và projectile tổng không giới hạn ở 6. Cần mô tả đúng các bước và clamp xác suất cuối. Phòng thủ, damage, life, flat, rank tiếp tục tăng; crit/AS/res gần cap từ mid/endgame làm giảm giá trị affix.

### 4.3 Thuộc tính từ kill & stat board

| Thuộc tính | Hiệu quả từ v điểm |
|---|---|
| STR | dmg bonus = 2.2·v^.58 |
| VIT | life = 2.4·v^.7 |
| DEX | CS = 60v/(v+700); crit =15v/(v+700) |
| INT | mana = v^.6; ES =1.8·v^.7 |
| END | armour =4v^.7; res =35v/(v+400) |

Gain mỗi kill = [1,2,5,20] theo rarity × G(mobLevel,.1) × (1+soul/100). King không có thuộc tính riêng: phân nửa giá trị này cho cả 5. Tinh Hoa mỗi kill = 5×[1,3,10,60]×G(mobLevel,.1)^1.5×(1+soul/200). Đây là progression vĩnh viễn, không bị mất khi chết.

| Board node | Giá rank đầu | Hiệu ứng tại rank r (trước soft cap) |
|---|---:|---|
| Uy Lực | 6 | +5r% dmg |
| Tốc Đánh | 9 | +100r/(r+60)% CS |
| Chí Mạng | 9 | +40r/(r+50)% crit |
| Đòn Hiểm | 8 | +4r% crit multiplier |
| Sinh Mệnh | 6 | +8r HP, +r% HP |
| Giáp Trụ | 6 | +8r armour, +2r% armour |
| Khiên Phép | 7 | +6r ES, +1.5r% ES |
| Kháng Phép | 8 | +40r/(r+40)% res |
| Hồi Phục | 7 | +.6r HP/s, +.5r HP/kill |
| Năng Lượng | 5 | +5r mana, +3r% mana regen |
| Gặt Hồn | 12 | +200r/(r+80)% soul |
| May Mắn | 9 | +150r/(r+60)% MF |

Chi phí bước tiếp theo = round(baseCost·(1+r)^1.5). Cây 56 node, 3 nhánh; 6 active vô hạn, passive max 1–10. Rank active chi phí 1+floor(currentRank/10), rank mới >10 cần level 2r-10. Passive rank mới >5 cần level 2r-2. Passive max≥8 tăng thêm 10% theo mỗi 5 rank. 2 điểm/level; 2 lần đầu boss vùng mỗi tier; 2 mỗi 5 record wave ở từng mode. Branch threshold theo hàng: 0/0/4/8/14/22/32 rank đã mua (không phải điểm thực chi). [data.js](../game/data.js#L103-L164).

**Hệ quả:** reward kinh nghiệm có penalty khi đè level quái, nhưng essence/soul không có cùng cơ chế. Gặt Hồn + MF tăng feedback loop. Tốc đánh và crit gần trần khiến stat board late game thiên về damage/life/armour/es. Cần đo reward/min theo cả tier và mode; không nerf solo người chơi chỉ vì họ thích farm. Đặt mục tiêu tier cao có lợi nhưng tier thấp vẫn khả thi, phần thưởng phụ cho challenge hoàn thành lần đầu.

### 4.4 Monster curve và độ khó

HP multiplier = G(l,.1)^2.9 × [1+170l³/(l³+75³)] × [1+1.5(l-1)/(l+9)]. Damage = 1.22G(l,.12)^2.25. XP = G(l,.1)^1.5. XP cần lên cấp = round(18·(50l/(l+6)+.15l)·G(l,.1)^1.5). XP kill giảm 12% mỗi cấp vượt gap 3, tối đa 90%.

| Level | HP multiplier | Damage multiplier | XP cần lên cấp |
|---:|---:|---:|---:|
| 1 | 1.00 | 1.22 | 131 |
| 5 | 3.98 | 2.95 | 700 |
| 10 | 15.43 | 6.34 | 1,544 |
| 50 | 15,393.62 | 93.53 | 13,451 |
| 100 | 290,464.06 | 383.42 | 40,271 |
| 300 | 8,641,838.73 | 4,089.21 | 290,689 |
| 600 | 63,267,961.76 | 18,933.40 | 1,193,406 |

Nhân số rất lớn. Từ l1 tới l100 HP tăng ~290 nghìn lần, damage ~314 lần. Công thức polynomial không bảo đảm không có wall; đó chỉ là dạng hàm. Siege còn dùng exponential wave HP riêng. Skill, gear, stats nhiều lớp nhân set tốc độ tăng sức mạnh; không nhất thiết cùng bậc ở mọi build/mode.

## 5. Loot, inventory, crafting & economy

- 9 slot equipment (2 nhẫn), 8 nhóm base với 3 base type mỗi nhóm (24 base), 18 affix, 7 unique, 10 support gem.
- Rarity gear: thường không affix, phép 1–2, hiếm 4–6 (tối đa 3 prefix/3 suffix; giới hạn slot có thể ít hơn). Unique có bộ dòng riêng. Base tier theo floor(ilvl/7), chặn 2, 35% lùi một tier.
- Xác suất theo một roll: với K=1+MF/100, unique nếu q < .01K, rare nếu q < .10K, magic nếu q < .42K, còn lại normal. Đây là ngưỡng tích lũy, không phải bốn probability độc lập.
- Gear roll trung bình mỗi kill thường/phép/hiếm/boss: .11/.28/1.9/4. Tỷ lệ gem 1.8/6/35/100%, currency 3/10/60/100%; boss có thêm 1 gear forced (35% unique, còn lại rare) và gem. MF cộng rarity bonus [0,40,160,350] + world tier bonus tối đa 400.
- Stack key theo base+rarity, unique theo tên, gem theo loại. Roll mới ghép max ilvl, implicit và affix cùng tên; bổ sung affix nếu còn slot. Upgrade dùng bản dư: cost gear normal/magic/rare/unique = 3/3/2/1 + level hiện tại; gem 2+level. Positive numerical gear modifier x(1+.1level), gem cho +5% more damage/level. Upgrade share theo key, không phải từng instance.
- Đá Biến Hoá: normal→magic hoặc reroll magic. Đá Thăng Hoa: magic→rare giữ dòng cũ rồi thêm dòng. Đá Hỗn Mang: reroll rare. Phân giải đổi đá, item cùng loại không tốn inventory slot mới.
- Đề cử gear giả lập attack power trước/sau, kể cả rank mua được từ bản dư; không đánh giá defense hoặc utility. Không có gold shop chung (gold là currency trong siege). Inventory không giới hạn loại từ UI, không phải economy online. [data.js](../game/data.js#L34-L73), [data.js](../game/data.js#L180-L188), [game.js](../game/game.js#L67-L71), [game.js](../game/game.js#L279-L291).

**Hạn chế:** stack theo loại biến loot thành sưu tập tăng trưởng tuyến tính, mất cảm giác món đồ đặc biệt; affix max-mix khiến item dần thành Frankenstein roll; rare đủ chỗ sẽ khóa affix mới chưa có trừ reroll. MF ngưỡng magic vượt 1 khi MF>138.1%, normal mất; rare threshold vượt 1 ở MF>900%, khả thi khi cộng bonus elite/tier. Khó đọc vì không thấy xác suất/chi phí cơ hội. Capped attack speed/crit khiến recommendation chỉ nhìn damage dễ bỏ item defense quan trọng.

**Hướng nâng cấp:** giữ stack cho crafting materials và duplicate salvage; gear có instance ID + affix pool + level/quality; cho 1 bookmark giữ stack legacy như relic nếu muốn bảo toàn save. Drop ít nhưng đáng xem: affix có tier, filter theo build, compare damage/defense/sustain, tooltip "vì sao"; reroll một affix, khoá một dòng giá cao, craft target từ boss token; unique cho đổi cơ chế thay vì chỉ +stat. Hệ thống 6–8 unique tương tác mới/class là mốc dài hạn, khởi đầu 2/class. Tránh 5 currency cùng chức năng. Thí nghiệm pity cho target drop có thể đặt 8–12 encounter, minh bạch. Migration dry-run, không mất bản sao/token của người chơi.

## 6. Endless & Siege — cơ hội khác biệt

### 6.1 Đồng Vô Tận
Warm-up 4s, nghỉ 6s; n quái = min(110,8+4wave), spawn gap max(.12,.62-.03wave), spawn nếu live <90; boss mỗi 5 wave (brute/king xen kẽ). Level mỗi wave = max(2,player level)+floor(wave/2). Clear hồi 30% HP, +6% XP level, 2 drop (5 nếu boss wave). Record mỗi bội 5 nhận 2 điểm. Quái xa hơn 30m bị teleport gần để không kẹt run. [game.js](../game/game.js#L233-L243).

### 6.2 Thành Tro Tàn
Bốn champion AI đứng các pad, người chơi đặt vị trí lại và nâng cấp từng đồng đội bằng gold. Bắt đầu 60g; core HP = 8·mobDmg(level lúc vào)·170. Ally max HP = (player HP+ES)·(allyBaseHP/62)·1.3·(1+.25(rank-1)), ally pow = basic DPS player·.30·1.32^(rank-1)·(1+.5 min(1, ownSaveLevel/max(10,playerLevel))). Giảm damage nhận riêng warrior .45, brawler .6; ally gục hồi sinh 10s, player 6s. Nâng ally cost round(45·1.42^(rank-1)), hồi đầy; core cost 60 base cùng curve, chữa 30% nhưng không tăng max HP. Clear thêm 25+6wave gold, hồi core 4%, player 40%, XP 5%, gear/gem. Wave 1–2 một cổng, 3–5 hai, từ 6 ba; n=min(100,10+3wave). Level max(1,player level)+floor(.6wave); enemy HP thêm **1.07^(wave-1)**. Wave 30 HP x7.11, 100 x810.9 gần đúng ngoài polynomial. Mode kết thúc khi lửa tắt. Gọi wave sớm thưởng round(3·time còn lại). [game.js](../game/game.js#L245-L277).

**Điểm mạnh:** solo ARPG kết hợp chiến thuật đội hình, tài khoản luyện nhiều class có lợi. Đây là hướng nhận diện đáng đầu tư hơn một endless arena clone. **Điểm yếu:** ally rate dựa vào DPS của player, không dựa vào build thật của ally. Nâng hero DPS gián tiếp nâng cả đội. Core HP khóa khi vào trong khi wave level theo lv mới; exponential HP và rarity tăng liên tục (endless rare chance đạt 100% ở wave245, siege wave247; không phải vô hạn cân bằng). Đặt pad và mua stat chưa tạo vai trò chiến thuật đủ rõ.

**Đề xuất siege 2.0:** 3 lane rõ, map preview và forecast composition; class role/stance (hold, focus elite, protect core, kite), kỹ năng đội có cooldown; core upgrade tách Repair và Fortify, mỗi nhánh giá riêng; draft 1 trong 3 boon sau mỗi 5 wave, modifier rõ trước lúc chọn; enemy telegraph lane/breach/healer/splitter; season challenge seed, record theo class/difficulty/seed, reward cosmetics/target crafting. Design wave 1–20 có kết thúc và milestone, Endless Siege tùy chọn. Không yêu cầu chơi online.

## 7. Findings — lỗi và rủi ro theo độ ưu tiên

P0 = mất dữ liệu/crash rộng; P1 = sai luật, nguy cơ phá run hoặc tiến trình; P2 = chất lượng/balance; P3 = maintainability. **Xác nhận** là probe chạy hoặc logic trực tiếp; **cần test** là giả thuyết runtime chưa playtest.

| ID | Mức | Bằng chứng / tác động | Khuyến nghị + test chấp nhận |
|---|---|---|---|
| A01 | P1 | [game.js:63](../game/game.js#L63), [data.js:175](../game/data.js#L175), [ui.js:122](../game/ui.js#L122). Xác nhận bằng probe: basic rank 5 gắn deadly vào socket 3, reset tree về 1 vẫn giữ gem và crit 17%. UI khóa socket 3 nhưng stats vẫn nhận. | Trả gem vượt slot limit vào bag, validate socket count trong domain và migration. Test 2→3→2, tổng copy bảo toàn. |
| A02 | P1 | [data.js:178](../game/data.js#L178), [game.js:90](../game/game.js#L90), [game.js:161](../game/game.js#L161). Echo gem giảm dmg 30% và thêm lượt nhưng estimator không tính lượt. Probe ice basic 12.40→8.68 DPS UI trong khi hai hit kỳ vọng bằng 17.36 nếu cùng trúng. Storm bỏ qua duration/CD/echo. Unique u_echo áp dụng fire() active, auto basic không áp dụng. | DamageEvent/rotation calculator, tách burst vs sustained vs AoE; test single dummy và gem/unique với seed. |
| A03 | P1 | [game.js:72](../game/game.js#L72), [data.js:125](../game/data.js#L125), [ui.js:136](../game/ui.js#L136). Xác nhận probe bỏ qua từ at=3 done.crypt=0: thắng ghi done=4, cấp 2 điểm nhưng earned tăng 8. Sau lần clear tier cao không thể nhận điểm tier thấp. | Lưu ledger tier cụ thể hoặc cấp catch-up theo số tier; migration quyết định rõ. Test out-of-order + respec + earned invariant. |
| A04 | P1 | [main.js:27,105-106,116](../game/main.js#L105-L116). Save chỉ JSON/localStorage; ghi thất bại trả false nhưng caller bỏ qua, nested schema không validate. Future-version bị discard; vào game rồi lưu có nguy cơ ghi đè dữ liệu không đọc được. | Versioned schema, backup 2 thế hệ, báo lỗi quota, export/import file, incompatible save read-only/recovery. Test invalid JSON, missing nested fields, unknown version, quota. |
| A05 | P1 | [game.js:245-251,272](../game/game.js#L245-L272). Siege core max lock ở lúc vào, ally DPS theo player và exponential HP. Khó diễn giải độ khó theo build, khả năng snowball/brick khi level up trong run. | Cố định reference level khi bắt đầu run; curve wave theo budget; đo damage/HP per stage; có mốc extract. |
| A06 | P1 | [game.js:25-26,158-160](../game/game.js#L24-L30). enter xóa mob nhưng không xóa focus/hand/input.want; nếu focus cũ còn awake và range hợp lệ, auto có thể ưu tiên đối tượng thuộc instance cũ. | Reset transient state atomically; validate target membership bằng entity ID/generation. Test chuyển map khi focus/click pending. |
| A07 | P1 | [game.js:186](../game/game.js#L186). DoT accumulate dt2 nhưng chỉ flush khi dot>0 và dtT>.5. Khi dot hết giữa chu kỳ, phần damage dư có thể không bao giờ áp dụng. | Test exact expected dot integral, flush cuối effect, bảo toàn damage. |
| A08 | P1 | [game.js:192,207-209,225-226](../game/game.js#L192-L226). Telegraphed area tồn tại độc lập với mob; freeze hủy attack state nhưng vùng slam có thể vẫn nổ. Projectile hit dùng điểm cuối bước và sau wall check vẫn xét hit. Blink chỉ kiểm destination. | Quy định rõ persistent hazard vs interruptible, bind cast ID, swept segment collision, test wall/interrupt/leap. Cho phép blink qua tường nếu là design, nhưng charge cần đường hợp lệ. |
| A09 | P2 | [game.js:57-59,207](../game/game.js#L54-L59). Quái boss summon king có XP x.3 nhưng vẫn full essence/soul/loot; có thể farm summon thay vì kết liễu boss. Low-tier kill XP penalty không áp các phần thưởng khác. | Reward tags summon/normal/challenge, compare reward/min, cap hoặc giảm repeated summon payout. |
| A10 | P2 | [data.js:57-59,183-188](../game/data.js#L53-L61). Probe merge chỉ chọn Math.max, kể cả negative affix. Điều này ưu tiên penalty ít hơn dù ilvl mới cao; crafting reroll có thể mất dòng mà stack upgrade coi là progression. Recommendation bỏ qua survivability, không biết skill có slot hay rotation thực. | Quy định curse/penalty rõ, item compare Pareto; test stack conservation, ring slot, craft/equip. |
| A11 | P2 | [game.js:150-152,213-223](../game/game.js#L150-L153). Homing sample nhiều candidate trajectory cho từng ice shot, projectile loop quét mọi mobs; auto, AoE, loot, labels cũng scan. Spatial hash hiện dùng separation chứ chưa dùng chung combat. | Shared spatial index, broad-phase + swept tests, pool arrays, profile p95 tick theo wave 20/50. |
| A12 | P2 | [main.js:17-28,117-125](../game/main.js#L117-L125). Tick phụ thuộc frame, dt clamp .05 làm thời gian mô phỏng chậm tại <20fps, tăng chất lượng không có hysteresis nâng lại; full composer chạy khi UI pause. Boot fetch CDN và nhiều asset, không retry chi tiết. | Fixed timestep 30/60Hz + max catch-up, interpolation; adaptive budget, pause render khi phù hợp, error/loading per asset, self-host pinned dependencies. |
| A13 | P2 | [data.js:154-160,176](../game/data.js#L154-L160). D.use mutate global SKILLS/TREE/CH/gear names; stats(P) chọn C từ save nhưng skillStats dùng global CH. Dễ sai khi compare 2 champion hoặc chạy parallel sim trong một process. | Immutable data per champion, passed context. Test order-independence ice/fire/ice và concurrent simulation. |
| A14 | P2 | [game.js:30,242,273](../game/game.js#L237-L242). RNG seed D.rng trộn với Math.random, random comparator sort không uniform shuffle; pool endless chọn R.pick hai lần. Không tái hiện encounter đầy đủ; rarity chance không clamp. | Seeded streams world/combat/loot cosmetic riêng, Fisher-Yates, deterministic replay, probability guard. |
| A15 | P2 | [sim.mjs](../sim.mjs), [click.mjs](../click.mjs), [bot.mjs](../bot.mjs). Script check log FAIL/ERR/RUN nhưng không assert exit nonzero; bot catch và log. Không workflow CI/package lock trong tree. Sim chạy số không chơi combat, không mở active gems khi tăng rank, boss đại diện wraith ở mọi khu, mô phỏng drop không trùng live; không đủ khẳng định game balance. | Test runner assert + CI + deterministic fixture, baseline seeds; pin dependencies/browser. |
| A16 | P2 | [main.js:125](../game/main.js#L125), [ui.js:91-94](../game/ui.js#L91-L94). window.game, dbg, god accessible; save có thể chỉnh, innerHTML từ item text/names chưa có trust boundary. Solo không coi cheat local là lỗi bảo mật server, nhưng không thể dùng save client làm leaderboard đáng tin. | Schema + escape/textContent, debug build flag; nếu cạnh tranh thì server-verified run, server-authoritative economy. Không thu thập save cá nhân tùy tiện. |
| A17 | P3 | [game.js:283](../game/game.js#L283). Thông báo tham chiếu D.MAXUP không có export, trong khi upgrade không giới hạn. Code game/data dài và mỗi hàm dồn một dòng khó review. | Xóa dead check hoặc định nghĩa rõ cap; split modules khi có test, format/lint. |

Không phát hiện P0 đã tái hiện trong phạm vi này; A04 là rủi ro mất dữ liệu cần test ưu tiên cao. Không tuyên bố không còn bug. Chưa audit license/assets nguồn Blender từng dòng, chưa security pentest, chưa xác nhận WebGL thực tế.

## 8. Numerical audit thực thi

Chạy `node sim.mjs 100 <champion>` cho từng class (seed 7 mặc định, Node v24.24.0). Mỗi hàng snapshot Đồng Băng Nứt **trước** lượt giết của vùng đó. Kết quả seconds = HP/(0.6×estimated basic DPS). Boss estimate dùng một wraith HP 26x; hits = (HP+ES)/(physical reference hit sau armour/DR), không tính regen, magic, avoidance, telegraph. Đây là projection, không phải clear time quan sát.

| Class | TTK mob tier 1 (grave) | TTK tier 10 frost | TTK tier 50 frost | TTK tier 100 frost | Boss ước lượng tier 100 | Hits sống tier 100 | Level snapshot cuối |
|---|---:|---:|---:|---:|---:|---:|---:|
| Ice | 4.03s | 1.03s | .67s | .72s | 21s | 31.8 | 494 |
| Fire | 3.91s | .91s | .49s | .48s | 14s | 31.7 | 493 |
| Archer | 3.35s | .78s | .51s | .54s | 16s | 28.4 | 494 |
| Warrior | 3.14s | .85s | .75s | .79s | 23s | 33.8 | 493 |
| Brawler | 2.86s | .70s | .63s | .63s | 19s | 29.6 | 490 |

Snapshot cuối mỗi class đã có 26,714 kills; mob level 604. Sau tier 100 snapshot, số kill và level còn thay đổi trong loop sau khi in. Fire estimator nhanh hơn Warrior ~39% tại snapshot cuối; không kết luận fire thắng gameplay thực. Từ tier 1 grave đến tier 100 frost TTK giảm ở cả 5 class. Crit, AS, res đều tiến sát cap. Boss late game ước lượng chỉ 14–23 giây; ordinary mob dưới 1s. Cần giữ power fantasy nhưng thêm elite/boss mechanics thay vì chỉ tăng số. Level thấp nhất và level cao nhất không phản ánh direct class balance; sim gear progression không hoàn toàn giống live.

**Độ tin cậy:** 5/5 sim chạy hết 100 tier, không lỗi process. `node --check` cho game/*.js và root *.mjs thành công. Các probe cô lập Game (stub World/sound, không chạy WebGL) tái hiện A01, A03, A10, và probe data.js tái hiện A02; tính stats level 1 và curve. Không chạy browser check/bot/FPS vì checkout Git trực tiếp lỗi chứng chỉ; connector chỉ cung cấp source text, không tải đủ GLB/asset + CDN runtime. Không bỏ qua TLS để clone. Browser/UI, cảm giác chơi và các rủi ro runtime chưa được xác nhận. Không có telemetry thật.

### Kế hoạch simulation tiếp theo
- Tạo test harness không Three.js, fixed tick và seed injectable. Model movement downtime, projectile collision, area overlap, mana cycle, CC resistance, potion, incoming damage, loot pickup. Cùng seed và build budget cho 5 class.
- 30 seed × 5 class × 4 build × tier 1/5/10/25/50/100; báo median, p10/p90, failure rate, DPS, EHP, XP/essence/gear per minute. Boss TTK phải gồm phase invulnerability/di chuyển.
- Tối ưu economy theo metric: reward/min, progression/hour, number of meaningful item decisions, respec cost và build diversity. Không dùng attack power đơn lẻ làm score tối ưu.
- Giữ simulator cũ làm snapshot quick smoke, thêm runtime benchmark/test suite mới; không đổi balance mọi hệ thống cùng lúc.

## 9. Định hướng top-tier

### 9.1 Combat feel trước content
- Input buffer 120–180ms thử nghiệm, cancel window rõ, hitbox đồng bộ animation marker, skill target preview, aim assist cho touch, damage feedback theo priority. Tách damage timing khỏi VFX.
- Ice: orb vòng nhiều mặt phẳng có trail, casting anticipation, 5 orb hợp lực thành burst/shatter; mỗi orb hiển thị charge. Cảm giác pháp sư mạnh nhờ silhouette, quỹ đạo, impact, âm thanh và freeze break, không chỉ bloom.
- Fire/archer/melee: follow-through, hit-stop 35–70ms tùy hit (không làm input delay), camera impulse có slider/off, distinct silhouette/hit audio.
- Foe telegraph ưu tiên đỏ/shape riêng, boss bar có phase markers, cảnh báo khi đòn ngoài screen. Reduce particles, damage number aggregation, contrast, giảm flash cho accessibility.
- Boss resistance CC diminishing returns và stagger meter: 3 lần stun giảm hiệu lực; đạt break tạo cửa sổ 3–5s. Quy tắc cụ thể cần prototype, không hard-code ngay.
- Defense khác nhau: dodge invulnerability có timing, block directional, ES/regen, leech; active defense nên có lợi hơn đứng im tank. Kiểm tra monster/player collision, ranged hit and kite.

### 9.2 Horizontal progression và combat sandbox
Thiết kế campaign 3 act, giữ 3 vùng hiện có làm act nền. Mỗi act thêm 2 side encounter độc đáo (ambush, rescue relic, shrine corruption), boss có 2–3 phase và telegraph rõ. Endgame map modifier theo budget: elite thêm projectile, vùng băng trơn, mana tax… preview reward từ đầu; cho reroll một modifier bằng tài nguyên, tránh tổ hợp bất khả thi. Target farming theo region/boss; knowledge codex giải thích nguồn loot. Build thử tại training dummy trong camp: DPS single target/3 targets, damage taken, buff uptime, simulator 15/30s, reset. Mục tiêu ngắn 5–15 phút + dài 30–60 phút không buộc daily login. 

### 9.3 UI/UX desktop và mobile
- Desktop: HUD tối giản, action bar giữa, health/mana đối xứng; boss telegraph không bị tooltip che. Map và loot filter tách, skill details có compare trước/sau, build summary và saved loadouts.
- Mobile: thumb zones thuận tay trái/phải, joystick dynamic, auto/basic toggle rõ, 2 hàng skill khi portrait, landscape được kiểm riêng; safe-area, min touch target 44 CSS px, hold tooltip, no hover-only affordance. Settings remap, controller sau touch ổn.
- Onboarding dưới 5 phút: di chuyển + auto/manual → né telegraph → nhặt/đeo đồ → tăng điểm → đánh miniboss. Gợi ý nâng theo objective thay vì mở hàng loạt panel. Có quest journal ngắn.
- HUD: damage/life/ES/element phân biệt màu + icon; compare item offense/defense, tooltip số base/final và nguồn bonus. Giảm jargon, số lớn có full precision khi inspect.
- Cài đặt: text size, contrast, reduced motion, reduced flash, shake, audio volume, colorblind palettes. Touch portrait/landscape, keyboard-only, screen reader panel labels/focus/escape. Không tuyên bố hiện tại đã đạt accessibility.

### 9.4 Production architecture

Hiện tại static Cloudflare Workers assets, Three.js CDN import map, GLB và mesh JSON từ Blender, browser localStorage, UI DOM và canvas. Đây là lựa chọn hợp lý cho solo. 5 GLB cộng ~14.6 MB chưa nén transport; mob/prop JSON ~2.37 MB. Mob instancing, animation baked texture, adaptive quality, procedural zones đã có và nên giữ. Không chuyển engine chỉ vì code khó bảo trì.

Đề xuất cấu trúc dần:
```
game/
  core/       # deterministic tick, entity IDs, event queue, seeded RNG
  combat/     # damage, hitbox, cast/state machine, status, targeting
  content/    # immutable champion/skills/mobs/items/wave definitions
  progress/   # skill tree, stat board, economy, rewards
  persistence/# schema, migrations, backups
  render/     # Three.js rendering, quality, VFX, animation
  ui/         # input, HUD, mobile, panels
tests/        # unit, integration, e2e, fixtures, perf
tools/        # sim, balance report, asset budgets
```
Tách theo strangler refactor: giữ API facade Game và data.js, chuyển từng subsystem với characterization tests. TypeScript hoặc JSDoc+checkJs incremental; validate runtime data schema. Dùng fixed-step sub-system, interpolation render; event-driven recompute stats cuối tick thay vì mỗi kill; stable entity IDs cho telegraph/target/cast. Spatial hash dùng cho targeting/projectile/area; projectile VFX pool; limit VFX theo quality tier. Asset compress GLB Draco/Meshopt và KTX2 nếu benchmark chứng minh win; chia lazy-loaded champion/zone, preload hero được chọn. Offline caching versioned, rollback static release.
  
**Nếu muốn online sau này:** server authoritative gameplay cho leaderboard/co-op, session và run seed/version, action validation, snapshot/replay, rate limit và rollback; không tin localStorage. Cloudflare Workers + Durable Objects là option cần proof-of-concept latency/tick cost, không là cam kết kiến trúc. Co-op 2–4 player thử sau solo combat; PvP/marketplace hoãn vì balance, moderation và economy security. Không cần online để đạt top-tier solo.

## 10. Roadmap có acceptance criteria

Ước lượng solo developer full-time; chưa chốt ngày release, có thể x2 nếu phải tạo nhiều asset/animation thủ công. Các target bên dưới là giả thuyết thiết kế/QA, không phải metric hiện tại.

| Phase | Thời lượng | Deliverable | Gate để qua |
|---|---|---|---|
| 0 — Correctness | 1–2 tuần | A01–A04, focus/DoT tests, deterministic harness, CI, save recovery | Unit tests pass, corrupt save không bị ghi đè, echo/dot/socket/points invariants |
| 1 — Combat vertical slice | 2–4 tuần | Ice và Warrior làm chuẩn ranged/melee; animation markers, hitbox, aim, training dummy | 30 seed replay giống nhau; damage/crit/dot calculator lệch <5% với combat dummy controlled; no ghost target |
| 2 — Balance & loot | 3–5 tuần | 5 class identity, 2 mastery/class, gear compare, economy budgets, migration | Mỗi class 2 viable build; target single/pack median TTK trong band ở cùng budget; không mất item/migration |
| 3 — Endgame signature | 3–5 tuần | Siege lane/stance, wave milestones, 3 boss phases, map challenges | 20 wave first clear có kết thúc; seed reproducible; không tăng HP mù quáng; reward/min có trade-off |
| 4 — Polish & beta | 3–5 tuần | Responsive UX, tutorial, asset budgets, quality presets, accessibility, analytics opt-in | 0 blocker, 0 crash trong smoke matrix 30 phút, 5 champion, 6 zones, save roundtrip |
| 5 — Release/Live ops | liên tục | Versioned patch, patch notes, feedback, weekly seeded challenge | CI green; canary+rollback, metric dashboard và regression budget |

### 10.1 Target metrics (đề xuất)
- Onboarding: thời gian đến kill đầu <30s; đến equip đầu <3 phút; đến lần build decision đầu <5 phút; ≥80% test user hoàn thành tutorial (n≥20, ghi số mẫu).
- Combat: mob thường 1–3s đầu game, .5–2s late normal pack; elite 5–12s; boss 45–90s với phase mechanic (candidate, tuning theo fixture). Same-budget class baseline median boss TTK trong ±15% quanh median toàn class, đánh giá cả AoE/control/survival.
- Progression: không có mandatory grind wall; 70–90% người test tìm được ít nhất 1 meaningful upgrade trong 15 phút đầu. Normal/elite/boss reward/min không có exploit phổ biến cao hơn reference >2x khi bỏ qua risk.
- Performance: desktop 60fps p95 frame ≤20ms; mobile mid-tier 30fps p95 ≤40ms; simulation p95 ≤8ms tại 100 live mob (đo trên device list), no freeze >250ms ngoài load. Initial playable <5s tại 20Mbps (đo cold cache), assets hero/zone tải theo nhu cầu.
- Reliability: 100% migration fixtures preserve invariants; no unhandled rejection, no failed test exit 0; 30-minute swarm soak, 10 map transitions không tăng heap/GPU resource liên tục. Save backup và export/import roundtrip.
- Retention chỉ đo khi có cohort thật: D1/D7, time-to-boss, retry, session completion; không đặt claim top-tier market share từ test nội bộ.

### 10.2 Backlog đầu tiên có thể triển khai ngay

| Ticket | Scope | Effort | Dependency |
|---|---|---|---|
| VH-01 | Socket invariant, reset/migration | S | characterization test |
| VH-02 | Damage estimator, Echo/DoT/unique behavior | M | headless harness |
| VH-03 | World tier point ledger | M | migration schema |
| VH-04 | Save schema/backup/export/quota handling | M | fixture set |
| VH-05 | Target & telegraph entity lifecycle | M | core event/tick tests |
| VH-06 | CI pinned tools, asserts, sim CSV | M | none |
| VH-07 | Training dummy + damage breakdown | M | VH-02 |
| VH-08 | Ice orb & melee vertical slice | L | VH-05/07 |
| VH-09 | Economy worksheet + Monte Carlo | M | VH-02/06 |
| VH-10 | Siege fixed reference level + role stance | L | VH-05/09 |
| VH-11 | Mobile input/layout + perf instrumentation | L | VH-08 |
| VH-12 | Class mastery/loot identity beta | XL | VH-08/09 |

S ~1–2 ngày, M ~3–5, L ~1–2 tuần, XL nhiều sprint; estimates không phải cam kết. Không rewrite toàn bộ repo một lần và không thêm nội dung số lượng lớn khi correctness chưa ổn.

## 11. Verification checklist cho PR sau audit

- Unit: damage pipeline, armour zero/large hit, crit clamp, projectile/gem cap, echo, dot tail, proc, stat board cost, tier-point ledger, XP gain, item/coin conservation, save v1–v6 + future version.
- Integration: class switch không leak config; boss phase interrupt; map travel pending action cleanup; endless 5/10/20/50; siege ally revive/repair/breach, no orphan projectiles; equipment + respec; save roundtrip.
- Browser matrix: desktop 1280×720, 1920×1080; iOS Safari 390×844; Android Chrome 360×800; landscape 844×390; resize, touch, pinch, keyboard remap, background resume; low GPU/WebGL blocked and CDN fail.
- CI release: lint/check, node tests, sim all classes seeded, Playwright asserts & trace, static asset existence, deployment staging, migration backup, smoke production.
- Từng thay đổi balance phải lưu curves trước/sau và giải thích giả thuyết. Mọi KPI cần công bố thiết bị, seed, sample count.

## 12. Kết luận

**Định vị đề xuất:** một ARPG web 3D cô đọng, lấy combat dễ tiếp cận nhưng có mastery sâu, kết hợp progression theo build và thủ thành năm champion. Ice mage là visual flagship, siege là endgame identity. Ưu tiên trở thành game solo PvE xuất sắc trước khi mở rộng online, nhiều class hoặc content vô hạn. 

Tài liệu này phản ánh baseline và các đề xuất, không phải thông báo đã sửa bug. Những điểm cần playtest được đánh dấu rõ. Bước tiếp theo hợp lý là Phase 0, sau đó làm một vertical slice Ice/Warrior thật tốt thay vì cùng lúc mở rộng cả năm champion.

**Nguồn trong repo:** [README](../README.md), [data.js](../game/data.js), [champs.js](../game/champs.js), [game.js](../game/game.js), [world.js](../game/world.js), [main.js](../game/main.js), [ui.js](../game/ui.js), [index.html](../game/index.html), [mesh.js](../game/mesh.js), [fx.js](../game/fx.js), [package.json](../package.json), [sim.mjs](../sim.mjs), [click.mjs](../click.mjs), [bot.mjs](../bot.mjs), [wrangler.jsonc](../wrangler.jsonc).
