# Vĩnh Hàn — Roadmap nâng cấp từ prototype đến top-tier

**Phiên bản kế hoạch:** 1.0 · 25/12/2026  
**Baseline:** main @ `7191be892f18549e291c28a3f542372333413d61`  
**Tài liệu gốc:** [GAMEPLAY_AUDIT.md](GAMEPLAY_AUDIT.md) (audit source tại 968fc3e).  
**Phạm vi:** game design, combat, content, progression, economy, art/VFX, UI/UX, kiến trúc, QA, deployment và mở rộng tùy chọn. Đây là tài liệu thiết kế, không phải thay đổi gameplay đã được triển khai.

## 0. Quyết định chiến lược

### 0.1 Game nên trở thành gì?

Vĩnh Hàn nên là **web ARPG 3D solo PvE, có build sâu, combat thỏa mãn, progression dài hạn và thủ thành chiến thuật 5 champion**. Chủ đề băng giá/hậu tận thế, model chibi 3D, đối lập giữa phép thuật mạnh mẽ và các sinh vật dễ đọc. Điểm nhận diện: người chơi luyện từng champion độc lập; khi chơi siege, cả đội cùng bảo vệ ngọn lửa. Người chơi không cần online liên tục, không bị ép daily, không phải grind một lớp nhân vật chỉ để được phép chơi lớp khác.

Ba trụ cột:
1. **Mastery:** dễ điều khiển, khó chơi thành thục; build có cách giải quyết encounter khác nhau.
2. **Power fantasy:** mỗi bước nâng cấp phải thấy được ở animation, âm thanh, khả năng hoặc hiệu quả, không chỉ số tăng.
3. **Tactical party:** kiến thức về cả năm vai trò tạo giá trị trong siege; không phải nâng DPS player để cả team cùng mạnh vô điều kiện.

### 0.2 So sánh hướng phát triển sản phẩm

| Hướng | Pros | Cons | Quyết định |
|---|---|---|---|
| ARPG solo + siege | Giữ tài sản hiện tại, khác biệt, không cần server tick; chi phí phát hành thấp | Phải tạo đủ chiều sâu solo, khó giữ hứng thú nếu chỉ wave | **Core product** |
| ARPG solo thiên campaign | Dễ kể chuyện, trải nghiệm có đích | Tốn map, boss, quest, animation; replay thấp nếu không có endgame | Campaign ngắn, bổ trợ core |
| Roguelite run-based | Replay cao, thử build nhanh | Reset run dễ xung đột progression vĩnh viễn | Mode phụ sau core |
| Idle/auto-battle | Dễ mobile, giảm áp lực input | Giảm skill expression, khó cân bằng AFK economy | Auto basic tiện ích, không biến toàn game thành idle |
| Online co-op | Social, phối hợp class thật | Server authority, latency, sync, chi phí vận hành | R&D sau release solo |
| PvP/marketplace/MMO | Tạo đối kháng/kinh tế xã hội | Scope và security rất lớn; balance PvE/PvP khác nhau | Không nằm trong roadmap bắt buộc |

Không đưa monetization vào giai đoạn đầu. Nếu phát hành thương mại, ưu tiên bản mua một lần, cosmetic hoặc expansion nội dung; không bán damage, stat, drop rate hoặc lợi thế leaderboard. Pros: duy trì niềm tin và economy đo được. Cons: doanh thu định kỳ không chắc, cosmetic/expansion cần pipeline art.

### 0.3 Các nguyên tắc không thương lượng

- Tôn trọng save: mọi migration có backup, preview, conservation test; không reset người chơi để thuận tiện cân bằng.
- Không tăng HP quái để chữa combat nhạt. Đổi action/encounter trước, rồi tuning số.
- Không thay engine, thêm backend hoặc rewrite toàn bộ trước khi test chứng minh bottleneck.
- Cấu hình balance có phiên bản; tách feature flag, change một nhóm biến mỗi lần.
- Mobile/desktop cùng luật gameplay; khác input/UX/quality preset.
- Auto-attack là tùy chọn accessibility và tiện ích, không chặn manual skill expression.
- Mọi tính năng báo cáo có pros, cons, scope, implementation, migration, acceptance gate.
- Các số design dưới đây là candidate ban đầu cần playtest, không phải stats hiện tại hoặc cam kết release.

## 1. Lộ trình tổng và mô hình ưu tiên

### 1.1 Các release gate

| Gate | Release target | Phạm vi | Điều kiện |
|---|---|---|---|
| G0 | Foundation | Correctness, save, test, metrics | Không mất save, invariants pass, replay deterministic |
| G1 | Combat vertical slice | Ice + Warrior, training dummy, input, VFX, boss mẫu | Cả melee/ranged có quyết định, hit timing đúng, mobile chơi được |
| G2 | Build diversity | 5 champion, mastery, stats, loot, evolution | 2 build viable/class, economy ổn, migration |
| G3 | Endgame identity | Siege 2.0, boss, campaign 3 vùng, map challenge | 20 wave clear có đích, repeatable challenge, không exploit lớn |
| G4 | Beta | UX, content polish, perf, accessibility, instrumentation | Device matrix, 30 phút soak, 0 P0/P1 chưa xử |
| G5 | Release | Staged deployment, rollback, maintenance | CI, save recovery, support và versioned patch |
| G6 | Expansion | Rogue trials, extra act, optional online | Chỉ sau dữ liệu chơi thật và prototype đạt gate |

### 1.2 Effort, sequencing, phạm vi

Khung cũ 12–21 tuần là **lean core release** nếu tận dụng art/code và cắt scope. Roadmap chi tiết này mở rộng tùy chọn; bản top-tier đầy đủ 24–36 tuần solo full-time là planning range, không phải deadline. Bản beta nội bộ có thể đến sớm ở tuần 12–18; art thủ công, device testing, migration có thể kéo dài. Nếu chỉ làm part-time 15–20h/tuần, thời gian lịch có thể gần gấp đôi.

| Phase | Tuần lean | Tuần mở rộng | Trọng tâm | Không làm lúc này |
|---|---:|---:|---|---|
| 0 | 1–2 | 2–3 | Sửa luật, save, test harness | Class mới, engine mới |
| 1 | 2–4 | 4–6 | Combat slice 2 class + boss | Full campaign |
| 2 | 3–5 | 5–8 | Class, mastery, loot, economy | Online market |
| 3 | 3–5 | 5–8 | Siege, boss, challenge | MMO |
| 4 | 3–5 | 5–8 | UX, art polish, perf, beta | Content không có gate |
| 5 | liên tục | 2–3 + live ops | Release hardening | Monetization ép buộc |

Cộng khoảng 23–36 tuần cho bản mở rộng trước live ops (buffer nhỏ làm tổng 24–36). Các phase có thể overlap nếu developer có thời gian/một số asset làm ngoài, nhưng dependency gate là bắt buộc. Không commit một mega PR. P0 (save/crash) > P1 (correctness/playability) > P2 (balance/content) > P3 (nice-to-have). Effort S = 1–2 dev-day, M = 3–5, L = 6–10, XL = 11–20+; không cộng mù vì một số ticket dùng chung implementation.

## 2. PHASE 0 — Foundation: ổn định gameplay và dữ liệu

**Outcome:** game hiện tại chạy đáng tin cậy trước khi tăng scope. Audit A01–A17 là source of truth cho lỗi; không giả định tất cả đã được tái hiện.

### 2.1 Combat correctness & regressions (P1)

| Hạng mục | Thiết kế sửa | Pros | Cons / rủi ro |
|---|---|---|---|
| Socket reset | Domain tính slots theo rank; socket 3 bị khóa phải trả gem vào bag; reject thao tác vượt slot | Bỏ hidden power, save sạch | Migration gem trùng cần kiểm conservation |
| Echo / DoT | Damage event phân loại hit, echo, tick, proc; flush phần DoT cuối; calculator dùng cùng rules | Tooltip đáng tin, dễ balance | Thay đổi damage thực; cần baseline before/after |
| World tier ledger | Lưu từng clear hoặc quy tắc catch-up; khuyến nghị lưu tier clear theo interval/bitmap, trả mỗi tier một lần | Không skip/lost point, audit được | Save schema mới; tier cũ thiếu lịch sử phải suy luận bảo thủ |
| World lifecycle | Entity IDs kèm generation, hủy pending input/attack khi travel, event owner | Không ghost focus, stale event | Mỗi effect cần phân loại persistent/cancelled |
| Hitbox & wall | Segment-swept projectile, collision ground, LOS rõ cho blink/charge khác nhau | Không xuyên tường ngoài ý muốn, hit đáng tin | Chi phí CPU, cần spatial index |
| Telegraph ownership | Cast ID, phase active; trường hợp stun/death cancel theo policy; hazard độc lập ghi rõ | Đọc boss công bằng | Thay đổi encounter cũ, cần animation marker |
| RNG | Tách seeded stream world, combat, loot, cosmetic; Fisher–Yates thay random comparator | Replay, balance reproducible | Seed migration/version; cosmetic không được ảnh hưởng gameplay |
| Reward tags | Spawn source normal/summon/wave/boss; summon có reward riêng hoặc giới hạn | Ngăn farm summon, rõ economy | Người thích farm mất cách grind; báo patch |

**Chi tiết implementation:** trước khi sửa, tạo characterization fixtures từ game.js/data.js: rank reset, apply damage, award XP, level-up fill, item socket. Tạo một test domain độc lập với Three.js; adapter cũ vẫn gọi được. Với A03, nếu save cũ chỉ có done max tier, không tự phát minh các clear; lưu legacy granted points và đánh dấu trạng thái không biết, cho catch-up policy tính phần hợp lệ theo phần điểm thực tế có thể chứng minh. Không cấp bonus lặp khi load.

**Gate:** reset rank 5→1 trả đúng gem; inventory/point totals conserved; echo expected hit/damage trên dummy; last DoT damage không mất; hai instance cùng tọa độ không giữ focus cũ; telegraph interrupt test; cùng seed + cùng input events → cùng gameplay digest 30 lần trong pinned runtime.

### 2.2 Save & persistence (P0/P1)

| Phương án | Pros | Cons | Chọn |
|---|---|---|---|
| LocalStorage hiện tại + backup | Ít code, giữ compatibility | Quota nhỏ, synchronous, dễ sửa/tamper, không cloud | Dùng làm compatibility bridge |
| IndexedDB với transactions | Lưu snapshot/replay và versioned profiles tốt hơn, async | API/migration phức tạp, private mode/quota | **Đích solo** khi thật sự cần, có fallback rõ |
| Cloud account save | Cross-device, backup server | Auth, privacy, sync conflict, chi phí | Optional sau G4 |
| Server authoritative toàn bộ | Economy/leaderboard đáng tin hơn | Không offline, latency, chi phí | Chỉ cho competitive/online mode |

Save envelope đề xuất:
```json
{
  "schemaVersion": 7,
  "balanceVersion": "0.2",
  "profileId": "local-profile",
  "revision": 42,
  "savedAt": "ISO timestamp",
  "champions": {},
  "settings": {},
  "migrationLog": []
}
```
Schema tối thiểu: finite number, integer khi cần, known champion/node/gem, item ID unique, không negative currencies, rank hợp lệ, inventory capacity theo thiết kế. Giữ unknown future version read-only, đưa lựa chọn export/recover, không ghi đè. Restore backup yêu cầu preview revision/level. Backup last-known-good và previous revision, không overwrite cả hai khi save lỗi. Store checksum để phát hiện corruption, **không** coi checksum client là anti-cheat. Export/import JSON qua UI; không tải tự động file người dùng lên mạng. Import có size limit, schema validate, confirm replace/new slot. Debounced save trên reward milestone, equipment/crafting, checkpoint, pagehide best effort.

**Migration:** fixtures v1–v6, snapshot nguyên bản trước convert; migration idempotent, no duplicate reward. Mỗi migration step có report item counts/upgrade levels/XP/world record. Nếu convert thất bại, giữ source untouched, chỉ cho offline recovery. IndexedDB chỉ thêm sau đo quota và replay payload; không cần chuyển DB ngay G0.

**Gate:** 100% fixtures hợp lệ migrate không mất item/currency; invalid JSON, future version, quota, interrupted save không overwrite bản tốt; export-import round-trip hash thống nhất (trừ timestamp); user thấy status khi save thất bại.

### 2.3 CI, baseline & test harness

- Tạo `tests/unit/`, `tests/integration/`, `tests/e2e/`, `tests/fixtures/saves/`, `tools/sim/`; tách headless Game rules khỏi renderer/audio.
- Pinned Node, ad-hoc scripts click/bot/fps chuyển dần sang assertions (fail process nếu FAIL/ERR/RUN); lockfile, `npm ci`.
- GitHub Actions PR: syntax/lint/JSDoc hoặc typecheck, unit/integration, sim quick 10-tier × 5 class, build/asset existence. Full 100-tier/seeds + browser matrix theo lịch; hardware FPS đo riêng.
- Fixture controlled dummy: fixed target, no dodge/mitigation; log hit counts, expected/actual dmg, crit, resource, cooldown.
- Lưu baseline CSV/JSON: seed, class, level, world tier, gear budget, TTK normal/elite/boss, EHP, resource uptime, reward/min, death/run.
- Code coverage ưu tiên combat/progression/persistence, không ép % toàn repo bằng test vô nghĩa. Bắt regression qua API public.

**Pros:** giảm bug lọt main, tốc độ iterate tăng, đo chính xác. **Cons:** vài tuần chưa có feature mới, CI time, fixture bảo trì; mock quá sâu có thể pass giả. **Giảm rủi ro:** unit fast + ít E2E high-value, nightly nặng, test behavior thay implementation.

**Gate:** PR docs/code unrelated không làm test fail; controlled tests fail nếu cố tình vi phạm invariant; reproducible fixture; CI bảo vệ main được user cấu hình (không tự bật branch protection trong roadmap).

### 2.4 Sprint G0 — backlog

| Ticket | Việc | Effort | Dependency | Done |
|---|---|---|---|---|
| F-01 | Golden snapshots + smoke harness | M | none | Fixtures 5 champion |
| F-02 | Socket/reset, gem cap | S | F-01 | Conservation test |
| F-03 | Hit/echo/DoT estimator + proc test | M | F-01 | Controlled delta <5% (stochastic CI theo tolerance) |
| F-04 | Point ledger/catch-up migration | M | F-01/06 | Out-of-order tier test |
| F-05 | Instance/cast/target lifecycle | M | F-01 | No orphan focus/action |
| F-06 | Save envelope, backup, export | M/L | F-01 | Fault-injection fixtures |
| F-07 | RNG seeded + replay digest | M | F-01/05 | 30 repeated seeds |
| F-08 | CI + lockfile + test asserts | M | F-01 | Failure exit nonzero |
| F-09 | Reward tags + loot conservation | M | F-07 | Summon/stack tests |

Lean G0 chỉ F-01–06 và CI smoke; deep RNG/replay và reward tags hoàn thành trước G2/G3. Owner review từng PR, không thay luật chưa có test.

## 3. PHASE 1 — Combat 2.0: xây vertical slice

**Mục tiêu:** Ice mage thể hiện quyền năng, Warrior cận chiến có trọng lượng. Hai archetype này stress-test projectile, AoE, melee, cast, animation, defense. Giữ các class còn lại playable, chưa retune đồng loạt.

### 3.1 Combat modes và input

| Phương án | Pros | Cons | Quyết định |
|---|---|---|---|
| Auto-basic hiện tại | Mobile dễ, kite, hành động nhẹ | Chọn mục tiêu và nhịp đánh ít skill | Giữ mặc định optional |
| Manual-only | Skill expression, chính xác | Thao tác mỏi, mobile khó | Không bắt buộc |
| Hybrid auto/manual | Auto basic; manual target override, active/defense thủ công | State machine/input nhiều edge case | **Chọn** |

Input action model: Move(direction/target), Aim, Basic(target/auto), Cast(slot, aim), Dodge(target), Interact, Pause. Normalize keyboard/mouse/touch/controller. Input buffer candidate 120 ms cho active (tuning 80–180); ưu tiên cancel theo action, không queue vô hạn. Manual target override khi click/tap lock; auto retarget khi target dead/unreachable, không ưu tiên mob cũ. Melee auto-approach toggle; không ghi đè movement manual hoặc tự lao vào red telegraph. Ground targeting có range preview và cancel; touch tap quick cast hoặc drag aim; giữ optional "tap nearest" dành cho chơi nhẹ.

**Pros:** desktop và mobile công bằng hơn; input responsive, không cần nhiều nút mới. **Cons:** ambiguity target và cancel, tốn test ma trận. **Gate:** input chậm 1 frame/queue hợp lệ, không double-cast khi hold, target lock không xuyên instance, mobile aim sai ít hơn baseline (test user task).

### 3.2 Timing, state machine, animation và hitbox

Luồng cast: Idle/Move → Windup → Active → Recovery → Idle. Một cast có ID, start tick, resource commitment, hit markers, release/cancel window. Không dùng animation frame render làm authoritative hit time. Hướng quay snapshot tại commit hoặc tracking tùy skill; UI preview nói rõ. Default interrupt rules:
- Windup: dodge/manual cancel cho kỹ năng cho phép; trả mana theo policy (trước commit 100%, sau commit 0).
- Active: committed projectile/ground effect tồn tại nếu definition ghi persistent; spell channeled dừng nếu bị interrupt.
- Recovery: rút ngắn bởi haste, có min time không bỏ hit readability.
- Boss attack có telegraph ID; phase transition cancel nhóm event lỗi thời, hazard persistent rõ màu/shape.

Một DamageEvent gồm source, target, ability, castId, hitIndex, element, baseDamage, tags, snapshot, critPolicy, procCoefficient. Resolve theo thứ tự rõ tại mục 5. Không apply same hit hai lần. Hitbox broad-phase spatial index, narrow-phase capsule/segment/circle/arc; quét đường projectile để tránh tunneling. VFX chỉ nhận HitResolved, CastStarted/Released/Cancelled, StatusChanged.

| Cải tiến | Pros | Cons / kiểm soát |
|---|---|---|
| Animation marker đồng bộ hit | Đòn có lực, đúng hình ảnh | Animation reauthor; marker-driven tests |
| Swept collision | Không miss hit theo FPS | CPU; broad-phase/caps |
| Hit-stop 35–70ms (candidate) | Impact melee/boss rõ | Không làm mất input, không pause world multiplayer; local visual time only |
| Cancel windows | Mastery và kiểm soát | Animation exploit, cancel DPS; test damage/cost invariants |
| Cast preview | Đọc tầm/vùng, dễ touch | Screen clutter; fade low priority VFX |

### 3.3 Ice mage flagship — thiết kế animation và cơ chế orb

Giữ model mage hiện tại, quỹ đạo nhiều mặt phẳng và theme băng. Nâng từ orb dùng để bắn basic thành visualized resource. Đừng giả lập 5 orb bằng 5 hình xoay giống nhau: phân tầng chiều cao/góc nghiêng, phase lệch, orbit center spring, trail riêng, accent lúc cast.

**Frost Orb mechanic candidate**:
- Bắt đầu 1 orb, mở thêm ở level/rank milestone; giới hạn hiển thị chuẩn 5 orb. Bonus projectile từ gear/gem thể hiện dạng shard phụ hoặc cluster thay vì orb vô hạn.
- Mỗi orb có charge 0–100; basic tiêu một phần charge/tạo frost mark (cần prototype chọn một policy nhất quán). Orb hồi theo thời gian, spell mạnh tiêu tổng charge từ nhiều orb.
- Frost mark stack tối đa 5 trên mục tiêu, decay sau 4s. Khi đủ mark, shatter bằng skill finisher tạo burst AoE; boss nhận stagger thay vì full freeze.
- Two mastery: **Băng Tiễn** (chi phí thấp, precision, single-target) hoặc **Kỷ Băng Hà** (mark spread, area shatter, control); không cho một build đồng thời tối ưu mọi thứ.
- VFX channel: idle orbit nhẹ, charge glow riêng, cast gather 150–250ms → focus beam/shard → impact geometry + ice fracture; ultimate burst 5 orb formation/circle sigil rồi hồi dần.
- Camera shake, haptic (nếu support), SFX layer wind/chime/crack; âm thanh và VFX priority theo crit/boss, không xả particle liên tục. Original assets, không dựa vào distinctive asset/music có bản quyền.

| Lựa chọn | Pros | Cons |
|---|---|---|
| 5 orb vật lý homing | Thực thể nhìn thấy, power fantasy tự nhiên | Nhiều projectile và collision |
| Orb là resource, shard hit là gameplay | Có chiến thuật charge/release, dễ giới hạn render | UI learning curve, cần đồng bộ logic/VFX |
| Orb thuần decorative | Rẻ CPU, animation dễ | Thiếu liên hệ gameplay, dễ thấy "fake power" |
| Kết hợp | Đạt cả nhận diện lẫn mechanic | Cần rõ ràng orb nào gây hit, charge nào tiêu |

**Chọn kết hợp:** logic orb có charge; projectile collision riêng; decorative trail không gây damage. Phân budget cho low-quality (trail gradient đơn giản, cap particles, không mất telegraph). 2D/3D FX kit: ring mesh, shard instancing, trail ribbon, hit decal, ground frost, burst overlay, shader emissive, dissolve.

**Animation deliverables:** idle/breath, walk/run, basic cast while moving, focused cast (upper body), orb charge, nova, line, blink, storm, shield, shatter finisher, hurt, death/revive. Không cần unique animation cho mọi rank; 3 quality tiers theo mastery/charge. Acceptance: orb stable không xuyên model khi chạy/zoom; cast/tick timing ±1 simulation step; animation loop không giật; 5 orb dễ đếm ở mobile; hit và enemy telegraph không bị FX che.

### 3.4 Warrior vertical slice

- Guard meter 0–100, directional block, perfect parry window candidate 120–180ms; block tiêu stamina/guard, không vô địch liên tục. Đỡ heavy telegraph đúng lúc tạo Riposte stack; không đỡ được một số "unblockable" đã telegraph.
- Basic cleave theo arc, animation weight chuyển động thân; hit nhiều target, damage phụ có scalar. Charge cần đường đi hợp lệ, không xuyên tường tùy tiện. Shield bash tạo stagger, hold guard giảm move speed candidate 20%.
- Mastery **Thiết Vệ**: guard / taunt / shield; **Liên Trảm**: counter burst, cleave, rủi ro cao khi hết guard.
- Risk-reward: ranged class sống bằng distance, Warrior sống bằng đọc boss và timing. Guard không bắt buộc dùng liên tục để đánh thường; enemy defense không ưu đãi melee quá mức.

**Pros:** melee có skill expression riêng, cân bằng qua uptime và mitigation thay raw damage. **Cons:** directional control khó touch, parry quá mạnh có thể vô hiệu boss; cần assist và diminishing return. **Gate:** same-budget dummy damage và encounter completion, Warrior sống qua pattern bằng guard đúng, đứng im tank thì thua pattern mạnh; no damage through wall; touch parry usable.

### 3.5 Enemy readability, CC và defense

| Hệ thống | Candidate | Pros | Cons |
|---|---|---|---|
| Telegraph shapes | Circle=AoE; cone=cleave; lane=line; striped=unblockable; thời gian rõ | Dễ đọc không chỉ dựa màu | Cần tutorial và art consistency |
| CC build-up | Status meter theo damage/proc normalized, elite/boss resistance | Ice/warrior có role, tránh freeze-lock | Nhiều meter, cần HUD tối giản |
| Stagger boss | CC đổi thành stagger; break 3–5s, cooldown 12–20s candidate | Damage window chiến thuật | Build CC có thể kém boss nếu reward yếu |
| Dodge i-frame | 0.2–0.3s candidate, cooldown/charge | Né đúng lúc đáng giá | Invulnerability abuse; không auto evasion |
| Armor/ES/leech | Phân nhận hit nhỏ/lớn, regen sau delay, leech rate cap | Build defense khác nhau | Nhiều stat, cần EHP tooltip |
| Damage feedback | HP segment, floating dmg aggregate, crit/weakpoint icon | Dễ hiểu cause/effect | Overlay nặng nếu không cap |

Freeze/stun diminishing returns candidate: lần CC liên tục 1.0/0.6/0.3 duration, reset sau 6s; boss không freeze đầy đủ, nhận stagger normalized. Theo dõi status icon count tối đa và duration. Leech dựa vào actual dealt damage hoặc max HP? Chọn cap theo giây + proc coefficient, không per-projectile vô hạn. Không nerf trước khi simulate. Guard multiplier, DR, resistance phải hiển thị tổng mitigation theo kích thước hit; ES bypass chỉ dùng nếu được giải thích.

### 3.6 Training dummy & combat lab

Camp practice room: target 1/3/cluster, stationary/moving, armor/magic resistance preset, HP infinite hoặc reset. Record 15/30/60s, direct vs DoT, DPS/TTK, burst 3s, hit/miss, crit, resource, buff/guard uptime, damage taken. "Try build" chỉ sandbox, no XP/drop/save exploitation. Copy loadout share code data-only, validate schema.

**Pros:** player tự kiểm build; designer đo balance nhanh. **Cons:** người chơi tối ưu dummy rồi yếu encounter thật; UIs phức tạp. **Giảm:** thêm movement/telegraph dummy, không xếp hạng build chỉ DPS. Acceptance: 3 seeds controlled expected within tolerance; no loot, snapshot restore on exit, new class test reuse.

### 3.7 Sprint G1

| Ticket | Việc | Effort | Dependency | Acceptance |
|---|---|---|---|---|
| C-01 | Unified input + buffer + targeting | M/L | F-05 | Manual + auto desktop/touch |
| C-02 | Cast state machine/events | L | F-03/05 | Commit/recovery/cancel tests |
| C-03 | Projectile/hitbox/LOS | M/L | C-02 | Segment and wall fixture |
| C-04 | Training dummy & metrics | M | F-03/C-02 | 15/30s report |
| C-05 | Ice orbit/charge/prototype shatter | L | C-02/03 | 5 orb readable, performance |
| C-06 | Warrior guard/parry/riposte | L | C-02/03 | Timing and stamina test |
| C-07 | Telegraph/CC/stagger | M/L | C-02 | Boss sample 2 phases |
| C-08 | Animation/SFX/quality VFX kit | L/XL | C-05/06 | Visible hit timing, low preset |
| C-09 | Combat playtest/tuning | M | C-04–08 | Device feedback, gate |

Lean slice: one shared cast pipeline, one signature active/class, one boss rework. Full six skill revisions để G2; không đợi đủ animation mới test.

## 4. PHASE 2 — Champion identity & build system

### 4.1 Class framework

Một class cần 1 resource/counter, 1 signature interaction, 2 mastery, 3–5 meaningful synergy. Đừng đổi tên cùng công thức rồi gọi là class mới. Giữ 6 slot hiện tại: basic / area / line or spender / persistent / mobility / defensive. Mỗi class có definition immutable; shared tree chỉ utility/baseline; signature nodes riêng. Class-specific resource thay đổi playstyle, không nhất thiết thêm mana thứ hai nếu gây HUD clutter.

| Class | Resource | Signature | Mastery A | Mastery B | Strength / Weakness |
|---|---|---|---|---|---|
| Ice | Orb charge + frost mark | Freeze→shatter | Băng Tiễn precision | Kỷ Băng Hà area control | CC/kite mạnh; burst cần tích |
| Fire | Heat 0–100 | Ignite→combust | Hỏa Sơn spreading burn | Thiên Hỏa single burst | Pack clear tốt; quá heat mất nhịp |
| Archer | Focus 0–100 | Aim/weakpoint/rico | Thần Xạ sniper | Liên Tiễn traps | Range/mobility; ít defense |
| Warrior | Guard 0–100 | Parry→riposte | Thiết Vệ tank | Liên Trảm counter/cleave | Chống hit lớn; cần tiếp cận |
| Brawler | Combo 0–5 | Combo→finisher | Quyền Bá burst | Huyết Quyền sustain | Melee uptime/leech; dễ mất combo |

### 4.2 Skill redesign chi tiết (candidate, không phải stat live)

Không buff tất cả cùng lúc. Bảng mô tả chức năng và trade-off, multiplicative coefficients sẽ tune trong G2 với simulator. Damage "H" là một basic hit chuẩn cùng class/budget, chưa tính mitigation/crit. CD tính giây base. Mỗi skill có cast/range/target/hit tags/cost/status policy độc lập.

| Class/slot | Đề xuất | Cách chơi | Pros | Cons |
|---|---|---|---|---|
| Ice basic | Frost dart, orb charge | Ranged homing gắn mark; giữ charge | Readable, mobile friendly | Homing quá mạnh làm aim vô nghĩa |
| Ice nova | Frost nova, CD 5–7 | Detonate mark gần, 1.5–2.5H + stagger | Kết hợp kite/control | Mage phải gần mục tiêu |
| Ice line | Glacial spear | Charge (optional) xuyên tuyến, 2–3H | Precision và lineup | Miss costly |
| Ice storm | Blizzard | Persistent zone 4s, tick damage/status | Area denial | Kẻ cơ động tránh được |
| Ice move | Blink | 2 charges hoặc CD 6s, escape | Mobile friendly | Không đi xuyên vùng khóa |
| Ice guard | Crystal shell | Shield absorb có giới hạn, shatter khi hết | Defense build | Không immortal qua uptime |
| Fire basic | Ember bolt | Ignite stacks ≤5, heat/cost | Setup rõ | Burn ramp thấp burst đầu |
| Fire area | Combustion | Consume ignite gây burst, chain có proc cap | AoE payoff | Không hiệu quả nếu chưa tích |
| Fire line | Flame surge | Cone/line high damage | Position reward | Shorter range |
| Fire storm | Meteor field | Impact telegraphed, burn ground | Spectacle | Delay dễ miss |
| Fire move | Cinder dash | Reposition, vent một ít heat | Heat management | Cooldown cạnh tranh damage |
| Fire guard | Flame mantle | Damage mitigation + vent | Defensive resource | Không tự damage quá cao |
| Archer basic | Arrow | Focus gain khi aim ổn; manual weakspot | High range mastery | Tap aim skill khác desktop |
| Archer area | Ricochet volley | Bounce ưu tiên target marked | Pack clear | Chain cap bắt buộc |
| Archer line | Piercing shot | Tiêu focus, long cast, high burst | Boss skill | Risk đứng yên/LOS |
| Archer persistent | Trap field | Slow/mark trong vùng, limited trap count | Control và kite | Boss miễn trap cần stagger |
| Archer move | Roll | 2 charges hoặc CD, i-frame có giới hạn | Skillful dodge | No auto dodge |
| Archer guard | Evasive stance | Short speed/accuracy buff | Reposition | Defense thấp hơn tank |
| Warrior basic | Cleave | Cone, guard gain từ hit/block | Đòn có weight | Bị range penalty |
| Warrior area | Whirlwind | Channeled 2–3 hit, cancel cost rõ | Pack cleave | Telegraph cần nghỉ |
| Warrior line | Shield bash | Frontal stagger, guard cost | Interrupt/control | Damage thấp nếu tank |
| Warrior persistent | War banner | Zone buff/stagger resist, cooldown | Siege role | Cần aura stacking cap |
| Warrior move | Charge | Sweep path, endpoint impact | Gap closer | Không xuyên wall |
| Warrior guard | Guard/parry | Directional hold, perfect window | Defense mastery | Timing/hướng khó touch |
| Brawler basic | Fist combo | Hit tăng combo, capped rate gain | Nhịp nhanh | Miss/bỏ target mất combo |
| Brawler area | Ground slam | Spend combo AoE | Clear | Consume combo burst |
| Brawler line | Flying punch | Dash line, target stop | Chase | Overshoot nếu aim sai |
| Brawler persistent | Fist flurry | Short channel, drain meter | Multi-hit payoff | Mobility hạn chế |
| Brawler move | Leap | Landing shock + recover | Gap close | Rủi ro nhảy vào telegraph |
| Brawler guard | Flow stance | Damage reduction + capped leech | Sustain | Không tank boss vô hạn |

Heat: 0–70 hoạt động bình thường, 70–100 tăng payoff vừa phải; đạt 100 khiến skill fire spender bị khóa ngắn hoặc bắt vent (không tự sát/không hard lock basic). Focus gain khi đứng aim/move chậm, kỹ năng roll có thể duy trì một phần focus. Combo decay sau 3–5s không hit; tránh mất toàn bộ khi boss chuyển phase; có grace token. Tất cả resource có UI tối giản và thông báo ready/overheat. Pros: distinct timing và decision. Cons: cân bằng phức tạp theo auto vs manual; mobile extra meter; cần test accessibility. **Gate:** user có thể nói được mechanic class sau tutorial và chọn 2 mastery khác nhau có outcome khác nhau.

### 4.3 Skill tree & mastery

Hiện tại 56 node chung, nhiều rank infinite, cùng active pattern. So sánh:

| Model | Pros | Cons | Chọn |
|---|---|---|---|
| Giữ toàn bộ tree chung | Migration đơn giản, balance ít data | Class reskin, nodes vô nghĩa | Chỉ làm bridge |
| 5 tree hoàn toàn riêng | Class identity cao | 280+ node, QA explosion | Hoãn |
| Shared utility + class mastery | Tái sử dụng stats, mỗi class 8–12 node riêng, 2 specialization | Cần UI nhiều tab, migration | **Chọn** |

Cây mẫu:
- Common (life, armor, ES, movement, mana, mastery basics): 18–24 node hữu hạn.
- Class (8–12 node): signature generation/spending, skill variants, defense interaction.
- Mastery: unlock qua quest/challenge, chọn 1 trong 2; 4–6 node/mastery, 1 capstone.
- Infinite progression chuyển trọng tâm sang character level + board utility, không tăng tất cả active rank vô hạn. Active level cap gameplay 20–30 hoặc curve diminishing sau 20; legacy rank vượt cap đổi thành point/respec token hoặc giữ power qua normalized legacy budget (xem migration).
- Respec free tại camp, không in combat; save 2–3 loadout. Loadout lưu selection, không duplicate gear. Tooltip compare damage, resource, cooldown, defense, trade-off.
- Rare node thay đổi interaction (Frost mark spread vs burst, guard parry vs hold) thay vì +5% dmg lặp.

**Pros:** meaningful choices, không phải max mọi node; dễ build guide và future content. **Cons:** người chơi thích endless max everything có thể thấy mất power, 10 mastery cần balance. **Giảm:** preserve legacy earned budget; infinite layer cosmetic/board + capped skill specialization; respec và training dummy. Không ép wipe, loadout preview. Acceptance: 2 mastery/class, build points không cho lấy cả capstone, respec conservation, build import validation.

### 4.4 Support gems & unique interactions

Gem hiện có 10 loại. Định hướng 12–16 gem sau G2, nhóm damage, area, utility, resource, transformation. Mỗi gem phải có tag hợp lệ và trade-off. Loại bỏ "more damage miễn phí" chiếm hết slot. Ví dụ candidate:
- Multishot: +2 projectile, each 70–80% dmg; boss shotgun limit theo ability.
- Chain: +2 bounce, damage falloff 15–25% mỗi bước hoặc proc coefficient giảm.
- Pierce: xuyên thêm, không tạo nhiều hit cùng mục tiêu một đường.
- Echo: repeat x1, lower hit, delayed; resource/stack policy rõ.
- Focused Area: radius nhỏ, damage tăng.
- Lifetap: đổi mana thành HP trong giới hạn; không thể tự chết bởi payment trừ design explicit (recommend no).
- Quickcast: giảm recovery, đổi damage/cost.
- Efficient: giảm mana, giảm burst.
- Chill/Ember/Weakpoint support: boost status, không tất cả đều "more damage".
- Guard-linked: khi perfect defense, next eligible skill bonus.
- Unique gem transformation: skill đổi hình/element hoặc behavior, mỗi build 1 unique link candidate.

Socket 2 cơ bản + 1 unlock rank milestone; không mở socket 4 vô hạn trước khi test. Guard/utility skill có support whitelist riêng, không lấy dmg-only gem. **Pros:** build chemistry, itemization có mục tiêu. **Cons:** combinatorial explosion, proc loops, text dài. **Gate:** validate compatibility, loop cap, 2 build/class đủ gem, no illegal socket effect, calculator phản ánh echo/chain.

## 5. PHASE 2 — Stats, damage, progression và balance framework

### 5.1 Chọn hệ thống stats

| Hướng | Pros | Cons | Quyết định |
|---|---|---|---|
| Giữ tăng trưởng hiện tại vô hạn | Power fantasy lâu dài, ít migration | Số phình mạnh, caps hóa stat vô dụng, khó content | Giữ legacy, tái tuning dần |
| Hard level cap + reset season | Balance dễ, competitive scope rõ | Đi ngược identity và investment | Chỉ challenge leaderboard |
| Soft-capped vertical + horizontal build | Endless progress vẫn còn, item/build đáng chọn | Nhiều curve/metric, migration | **Chọn** |

Giữ life, mana, ES, armor, resistance, move speed, attack/cast speed, cooldown recovery, crit chance/multiplier, area, damage flat/increased/more, status power, sustain, MF/soul. Tách offensive/defensive/utility stat không hiển thị tất cả ở HUD. Tooltip phải có source breakdown, cap và actual effect. Không thêm 30 stat mới chỉ để loot phong phú.

**Damage pipeline candidate**:
1. Resolve ability base (skill level, weapon coefficient/flat).
2. Cộng tất cả increased damage cùng bucket; các more multiplier có category riêng.
3. Hit-specific scaling & proc coefficient; roll variance dùng RNG combat.
4. Roll crit clamp(0,100), áp crit multiplier; DoT crit policy explicit.
5. Target vulnerability/resistance/armor, damage taken multiplier.
6. Absorb ES/shield, apply HP, trigger post-hit effects với recursion cap.
7. Apply status/stagger theo actual damage normalized và proc coeff.
8. Kill event exactly once, reward source tag.

D(out) = (base + flat×coefficient) × (1+sum increased/100) × product(more) × variance × crit × hit multiplier × mitigation. "Increased" cộng, "More" nhân; không lẫn % points với multiplier. Crit expectation E[crit multiplier] = 1 + critProbability × (critMultiplier-1). Hit counts/interval/duration/uptime, miss, target count phải riêng. Storm sustained DPS = expected total damage/cast cycle (duration tick count và recast overlap policy), không dùng 3 hits/s vô điều kiện. Real rotation damage đo bằng combat lab.

| Điều chỉnh | Pros | Cons |
|---|---|---|
| Một damage pipeline | Estimator, combat, tooltip cùng luật | Refactor risk, tests bắt buộc |
| Bucket cap/normalization | Hạn chế multiplier explosion | Feel nerf nếu đang max |
| Proc coefficient | Multi-hit/AoE không farm leech/CC bất tận | Người chơi cần biết stat "per hit" |
| Tooltip EHP nhiều hit size | Armor có ý nghĩa dễ hiểu | Thêm UI, phải tách magic/physical |
| Hạ crit/AS saturation | Khôi phục giá trị build | Cần item/board retune đồng bộ |

### 5.2 Curves, tier design & XP

Hiện mobHP polynomial có factor lớn từ lv75; siege HP exponential; character/board/item nhiều nguồn nhân. Không thay toàn bộ bằng exponential khác.

Đề xuất reference curve:
- Level progression vẫn vô hạn; 1–20 onboarding (3 vùng), 20–60 build unlock, 60+ endgame mastery; milestone chỉ guideline, tuning bằng thực tế.
- World tier tăng encounter budget thay vì tất cả HP/dmg cùng tỷ lệ. Budget chia HP/attack speed/damage/elite composition/telegraph pattern; mỗi tier tăng một phần.
- Tạo reference power P(L,T,B) từ median same-budget viable build; monster baseHP = desiredTTK × referenceDPS × uptime factor; elite/boss multiplier từ encounter type. HP curve fit piecewise/polynomial với continuity, không scale realtime theo actual gear của từng player vì làm mất cảm giác upgrade.
- Level quái map có reference cố định lúc mở; endless/siege reference snapshot lúc bắt đầu run, không tự tăng theo level-up giữa wave.
- Candidate TTK normal 1–3s early, .5–2s late; elite 5–12s; boss 45–90s active time gồm 2 phase, release tune. P90 clear không vượt nhiều lần median nếu same budget.
- XP/essence reward/min tăng theo risk/tier; farm low tier vẫn được, diminishing reward nếu gap quá lớn. Summon payout thấp hoặc không loot (minions summoned for encounter, không phải normal population). Không phạt casual bằng hard restriction.

**Pros:** tuning dựa vào objective, tránh dynamic scaling punishing upgrade. **Cons:** cần reference cohorts và curves, early data thiếu; risk tạo wall nếu tune một optimized build duy nhất. **Giảm:** fixed fixtures budget low/medium/high, 30+ seeds, P10/P50/P90; không tune theo một bot script. 

### 5.3 Stat board, reward vĩnh viễn và prestige

12 board node hiện unlimited, chi phí theo power1.5; soul gain từ kill. Giữ infinite board, chuyển vài stat sang bounded rate/horizontal unlock:
- Offense: damage, cast-speed, crit, crit multiplier vẫn có soft cap; khi chạm knee, UI cảnh báo marginal gain/essence.
- Defense: life/ES/armor, res; thêm EHP score theo hit small/medium/large; split defense build không cần max hết.
- Utility: soul/MF soft-capped, mana/regen; tránh loop MF+reward infinite. Budget per-minute.
- Optional prestige: chỉ sau beta. Opt-in reset một phần run-specific board, nhận cosmetic/account badge hoặc horizontal node; **không bắt buộc reset character**, không tăng stats 10x. 
- Alternative không prestige: long-term challenge ranks, collections/cosmetics. Pros giữ investment; cons người chơi late game thiếu ritual reset. Recommend không prestige ở v1, challenge rank đủ.

| Nguồn | Quy tắc proposed | Pros | Cons |
|---|---|---|---|
| XP | Fixed map level, clear/quest bonus, gap taper | Reward challenge | Người farm low tier chậm |
| Soul | Normal/elite/boss source weights, summon policy | Duy trì identity | Grind lặp vẫn còn |
| Essence | Same reference reward/min, board price preview | Budget rõ | Tuning nhiều loop |
| Skill point | Ledger theo source unique, account separate | Không mất/dup | Migration khó |
| Account progression | Unlock cosmetics, training preset, siege roles, codex; hạn chế shared raw stats | Khuyến khích 5 class | Có thể ép chơi alt nếu quá lợi |

### 5.4 Balance simulation và test matrix

Tạo simulator mới module core, không chỉ formula extrapolation. Test axes: 5 class × 2 mastery × 2 variant × tier 1/5/10/25/50/100 × 3 budgets × 30 seeds = 10,800 scenario tối thiểu nếu mỗi combination đủ; thêm 3 encounter types làm 32,400. Chạy quick subset PR, full nightly/offline tùy chi phí. Mỗi metric báo seed/version, median/P10/P90, sample count.

| Metric | Mục tiêu ban đầu | Nếu lệch |
|---|---|---|
| Boss median TTK | Same-budget ±15% quanh class median, không áp cứng cho support | Check uptime/range/interaction trước base dmg |
| Elite/pack clear | AoE build phải có lợi rõ, precision bù ở boss | Điều chỉnh pack density/proc, không chỉ HP |
| Survival | So death/retry, EHP, mitigation skill; melee/ranged khác risk | Nerf unfair hit/telegraph trước HP |
| Mana/resource uptime | Active combo có downtime, basic không bị softlock | Điều chỉnh cost/regen hoặc resource gain |
| Reward/min | Mode lặp không low-risk exploit >2x baseline; difficulty reward rõ | Tune source weights, avoid forced mode |
| Build diversity | Ít nhất 2 viable mastery/class; win rate không suy ra từ estimator | Playtest choice diversity, tune interactions |
| Late growth | TTK không diverge theo tier; no NaN/Infinity | Curve fit and numeric guard |

Không cân bằng mọi class cùng raw DPS. Tank đóng góp survivability, stagger; archer range; fire AoE; ice control; brawler uptime. Evaluation theo encounter matrix (single boss / swarm / mixed elite / siege lane / mobility hazard). Report all, không chọn số đẹp. Balance changelog target, observed metric, interpretation, rollback. 

## 6. PHASE 2 — Loot, crafting, economy 2.0

### 6.1 Gear model: stack hay instance?

| Thiết kế | Pros | Cons |
|---|---|---|
| Current stack theo base+rarity | Inventory gọn, farming dài hạn đơn giản | Affix trộn tự động, loot mất identity |
| Mỗi item instance độc lập | Meaningful roll, trade-off, unique identity | Inventory bloat, duplicate management |
| Hybrid (gear instance + salvage/material stack) | Giữ convenience, gear có quyết định | Schema migration, UX filter |

**Chọn hybrid**, gradual: không xóa stack cũ. Stack legacy giữ dưới nhóm Relic, có thể equip và upgrade theo old rule trong migration period hoặc convert tự nguyện. Gear mới có id, baseId, ilvl, rarity, implicit, affixes, quality, upgradeTrack, acquisition provenance, bind state. Duplicate salvage thành token theo base family; không tự max-mix affix giữa hai item. Inventory grid + filter + stash (candidate 60 active gear slots và stash expand miễn phí qua campaign, **không** auto-delete); materials/gems stack. Nếu đầy, loot đi vào overflow mailbox local có giới hạn và cảnh báo; player tự chọn. Không bắt mua stash nếu không có monetization.

### 6.2 Affix system
- 4 tier affix P1–P4 cho MVP theo ilvl band; stat min/max và weight rõ, slot restrictions; 3 prefix/3 suffix rare max, group-conflict (two damage types / resource lock tùy design).
- Display roll percentile within tier, không gọi item "god roll" chỉ dựa rarity. Weapon implicit theme, armor identity (ES cloth, armor plate, regen leather) theo build.
- Offensive: increased vs flat vs crit vs speed; defensive: armor/ES/life/res/regen; utility: move/CD/resource/status.
- Rare/unique trade-offs; unique mỗi class 2 core ở launch, 1 universal defense, 1 utility (candidate 12 total new/updated). Không tăng 20 legendary chỉ đổi màu.
- Example Ice unique **Trượng Huyền Sương**: consume max orb tạo shatter ring thêm, giảm basic speed 15%; Warrior **Khiên Lời Thề**: parry perfect tăng guard recovery, giảm move 8%; Fire **Lõi Hỏa Sơn**: combustion spread ignite một lần, tăng heat gain. Các số thử, tên original.

**Pros:** loot đáng xem, target farming có lý do, economy sink hữu ích. **Cons:** duplicate RNG frustration, compare phức tạp, legacy mapping. **Giảm:** deterministic target token, pity, filter, quick compare. Gate: 1–2 meaningful item decisions / 10–15 phút đầu; updated unique có ít nhất một build synergy và drawback.

### 6.3 Crafting: có mục tiêu nhưng không bảo đảm miễn phí

| Operation | Cost/constraint đề xuất | Pros | Cons |
|---|---|---|---|
| Reroll toàn bộ | Existing chaos token, giữ base/ilvl | Dễ hiểu, reset roll xấu | RNG frustration |
| Reforge 1 affix | 1 targeted token + essence, lock other slots | Có agency | Nếu rẻ quá mọi item perfect |
| Add affix | Open slot only, rarity/affix group valid | Upgrade từng bước | UI, risk too deterministic |
| Lock affix | 1 lock tối đa, cost escalating | Bảo vệ roll tốt | Có thể biến craft thành puzzle |
| Upgrade quality | Salvage-family material, capped per ilvl band | Dùng duplicate hữu ích | Grind material nếu nhiều |
| Target unique craft | Boss token + deterministic progress ~8–12 clear candidate | Respect thời gian | Boss drop mất bất ngờ nếu guarantee quá nhanh |
| Salvage all | Loot rules + preview + undo local ngắn | Giảm inventory micromanagement | Xóa nhầm gear; locked/favorite exclude |

Không thêm gacha cash hoặc currency mua bằng tiền. Currency hiện shift/rise/chaos giữ và rename tooltip theo behavior nếu cần, thêm boss token + salvage family tối thiểu. Essence chủ yếu board, không split thêm 10 loại. Cost scaling theo quality/affix rank, recipe preview và expected odds. Mọi craft atomic transaction: validate ownership, currency, rarity, capacity; consume, create/update item, save; nếu lỗi rollback whole transaction. RNG deterministic event; test duplicate, concurrent click, negative amount. Không cho reimport save vào server if online.

### 6.4 Reward table, loot filter & source

- Reward source regular mob nhỏ; elite guaranteed material + high rare chance; boss clear target token + 1 guaranteed relevant roll; treasure room choice; siege milestones reward lane/party unique.
- Candidate normal drop chance giảm về mức 1 meaningful gear / 1–3 packs, filter auto-salvage opt-in và preview; không tune trước khi đo current loot frequency.
- Pity theo boss target track, reset khi target drop; record từng class/account policy rõ. Không làm opaque gacha.
- Uncapped MF additive threshold hiện tại thay bằng normalized rarity weights có sum=1. Candidate rarity weighting: base normal/magic/rare/unique 58/31/10/1%, MF redistributes weight with bounded saturation; elite/boss modifier riêng. Tất cả probability explicit, không threshold >100%.
- Compare panel Offense / Defense / Utility / Build Synergy: actual estimated damage, EHP small/big/element, resource stability, new interaction. "Recommended" thông báo vì sao và confidence. Compare equipped ring1/ring2, no false improvement due unequipped active.

**Pros:** ít rác, target farm tốt, MF vẫn đáng giá nhưng không xóa rarity. **Cons:** người thích loot explosion thấy ít drop, filter có thể giấu item hữu ích. **Giảm:** default highlight rare/unique, "show all" hotkey, loot log, tune item drop satisfaction.

### 6.5 Economy conservation, save migration & rollback

Bảng mapping legacy:
- Gear stack -> preserved legacy item với copies count + rank. Không tách thành N item chiếm stash.
- Upgrade level per key -> legacy progression track; nếu convert, token compensation theo total invested copy cost sum(oldBaseCost + rank), không cấp lại copies đã equip. Exact mapping tùy approval, simulate trước.
- Socketed gems -> preserve socket eligibility; locked third returned to bag. All gems/copies preserved.
- Board/skill rank vượt cap mới -> preserve normalized perk budget hoặc refund; không mất progression mà không có consent/preview.
- Current currency -> giữ theo ID, mapping deterministic version. Unique effect cũ ghi provenance.
- New save version, backup, conversion report, legacy avatar/profile recovery. Rollback binary cần hiểu save mới hoặc giữ save version cũ read-only; không downgrade bằng cách overwrite.
- Test property: total currency before + reward - spend = after; item identity unique; inventory/equip/socket no duplicate; upgrade count nonnegative; save roundtrip.
 
**Pros:** bảo toàn công sức, giảm migration risk. **Cons:** dual model tăng complexity tạm thời; exploit nếu convert hai lần. **Giảm:** conversion ledger per legacy ID, idempotent, sunset legacy sau telemetry/user feedback.

### 6.6 Sprint G2

| Ticket | Việc | Effort | Dependency | Done |
|---|---|---|---|---|
| B-01 | Immutable data per champion + shared schema | M/L | F-03 | Order independence |
| B-02 | Class resource abstraction | M | C-02/B-01 | 5 resource fixtures |
| B-03 | Fire/Archer/Brawler signature | XL | B-02/C-05/06 | New interaction + VFX |
| B-04 | Shared tree/class mastery + respec | L/XL | B-01/F-04 | 10 capstones, points preserved |
| B-05 | Gem compatibility & proc rules | M/L | F-02/B-02 | Gem matrix tests |
| B-06 | Damage/stats/curve calculator | L | C-04/F-03 | Reference metric tables |
| B-07 | Gear hybrid and affix data | XL | F-06/B-01 | Legacy fixtures, new instance tests |
| B-08 | Craft/reward/loot filter transaction | L | B-07/F-09 | Atomic, filter, pity tests |
| B-09 | Compare/loadout/training UI | L | B-04/B-06/B-07 | No duplicate gear |
| B-10 | Monte Carlo & external playtest | L | B-03–09 | Balanced budget cohorts |
| B-11 | Migration preview & rollback | M/L | B-04/B-07 | Tested legacy import |

Lean G2 giữ stack model nhưng bổ sung targeted craft + compare và 2 mastery/class, hybrid migration chỉ G2 mở rộng nếu timing cho phép. Điều này tránh đụng save/economy toàn bộ cùng lúc.

## 7. PHASE 3 — World content, boss và endgame

### 7.1 Campaign: từ procedural maps thành hành trình có ý nghĩa

Vẫn giữ ba bản đồ chính:
- Act I Nghĩa Địa Sương: học move/auto, telegraph, loot, mini elite, Kẻ Đào Mộ.
- Act II Hầm Mộ Vua Cốt: tuyến hành lang/phòng với path choice, shrine, ranged/magic enemies, Vua Hài Cốt.
- Act III Đồng Băng Nứt: icy hazards đọc được, freeze/stagger test, boss Bà Chúa Sương, unlock endgame challenge.
- Camp phát triển visual theo quest milestones, NPC hoặc interactable cho crafting/training/map/party. Lore ngắn optional, không cắt gameplay bằng dialogue dài.

| Hướng map | Pros | Cons | Quyết định |
|---|---|---|---|
| Full random procedural | Replay, ít map authoring | Layout lỗi/pathing, thiếu nhớ | Không bỏ |
| Handcrafted hoàn toàn | Landmark, pace, boss arena tốt | Nhiều art/time, replay thấp | Boss arena và tutorial |
| Modular procedural + authored POI | Mỗi run khác, mục tiêu dễ đọc | Generator constraints/test | **Chọn** |

Generator seed version, tile/room graph, spawn budgets, min path width, reachable exit/boss/chest, safe spawn 3m, no overlapping prop. Auto validate 1000 seeds/map fixture (hoặc tùy runtime budget) và fallback safe map. Không đặt elite bất ngờ ngay spawn. Side encounter (2/act mở rộng): relic defense 30–60s, corrupted shrine choice, rescue NPC/escort ngắn, ambush chest opt-in, puzzle switch nhỏ. Không buộc quay lại map để grind key ngẫu nhiên. Rewards thematic (region token). **Pros:** variety, memorable journey. **Cons:** authored POI cần art và collision, side quest pacing. Gate: 100% validated path seeds, no unreachable reward, 3 act clear không mandatory grind theo playtest.

### 7.2 Enemy roster upgrade

Core 6 enemy archetype giữ; thêm behaviors trước model mới. 
| Role | Behavior | Counterplay | Pros | Cons |
|---|---|---|---|---|
| Shield skeleton | Front block, open recovery | Flank/stagger | Melee position | Auto targeting có thể tệ |
| Archer captain | Mark lane, delayed shot | Dodge/cover | Ranged threat | Offscreen hit nếu không cảnh báo |
| Ghoul pouncer | Telegraph leap, recovery | Move/dodge | Pressure mage | Mob spam unfair |
| Wraith caster | Orb field or channel | Interrupt/leave zone | Status build reward | Visual clutter |
| Brute | Armor, slam, weak point after | Parry/dodge | Heavy melee check | Large HP sponge risk |
| Support cultist (new) | Heal/buff ally within radius | Target priority | Tactical ordering | Stall nếu heal không cap |
| Splitter (new) | On death splits limited | AoE/space | Siege variety | Enemy count/perf explosion |

Elite affixes phải có incompatibility list; không combine haste + narrow telegraph + high damage quá budget. Max simultaneous hazards; attack token system limits attackers (melee slots, ranged cooldown grouping). Boss summon reward tag từ G0. Spawn composition director budget theo roles, không random mọi thứ. Pros: fight khác dù reuse models; cons: role AI test, targeting; gate no enemy softlock, predictable telegraph, max entities/FX budget.

### 7.3 Boss rework (3 encounter)

Mỗi boss có phase logic based HP + encounter time, không random spam. Mỗi attack gồm Telegraph/Active/Recovery, min dodge time tested, weak point. Checkpoint retry ngay boss arena (no re-farm whole map) sau death; normal mode refill limited, challenge no checkpoint tùy chọn và reward. Boss health bar phase markers, short warning tutorial first time.

**Kẻ Đào Mộ (Act I)**
- Phase A 100–60%: sweep, line fissure, leap with visible circle, punish greed; 0.8–1.2s warning candidate.
- Phase B 60–0%: grave eruption zones, brief recovery exposes back/hammer; spawn 2 adds at most, no endless resource exploit.
- Counterplay: move perpendicular, parry normal sweep, don't parry striped heavy slam; Ice freeze→stagger, Brawler gap close after recovery.
- Reward: armor/guard or frost shard source, target token.
- Pros: teaches dodge and timing; cons: repeated jump annoying, melee chase downtime; prioritize short relocation and recovery.

**Vua Hài Cốt (Act II)**
- Phase A: melee combo, fan bone line, guard stance; boss room gives clear lanes.
- Phase B 65–30%: summons limited 2–4 guardians, visible link that reduces boss damage until interrupted or guardians killed; max duration so not grind wall.
- Phase C <30%: faster rotations, floor cracks preview, weak-point stagger window.
- Counterplay: burst combo, target priority, ranged LOS, warrior guard. Reward weapon/mastery token.
- Pros: phase and target decisions; cons: adds unfair for single target, immune phases extend TTK; cap add HP and no full forced immunity unless clear reason.

**Bà Chúa Sương (Act III flagship)**
- Phase A: frost orb pattern, cone beam, slow field; distinguish player blue effects vs foe teal/red striped shapes.
- Phase B 65–35%: orb anchors split arena, safe lanes, choose deactivate anchor or dodge pattern; one anchor vulnerable at a time candidate.
- Phase C <35%: 2–3 alternating patterns, shatter wave then exposed core; stagger break gives payoff, no unavoidable offscreen attack.
- Counterplay: movement and timing, charge skill around shield/anchor, not just damage. Reward ice unique/advanced map fragment.
- Pros: visual signature, meaningful arena mastery; cons: high VFX budget, color confusion, phase complexity. Use low-FX telegraph persistent guarantee and performance test.

**Boss alternatives:** procedural affix boss (high replay, unfair combinations), handcrafted phases (quality/authoring cost), pure stat boss (cheap/boring). Recommend handcrafted base with limited audited affixes for challenge. Gate: playtest 5 class 2 builds, no unavoidable attack due camera/telegraph; P50 target 45–90s candidate; restart <5s warm cache; deaths teach cause.

### 7.4 Endless mode 2.0

Current infinite wave: increasingly dense, rarity and level based on player mid-run. Proposed two playlists:
- **Survival Expedition**: wave 1–15/20 finite; checkpoint boon at wave5/10/15, extract with earned rewards or push; boss 5 waves; clear run report.
- **True Endless**: after expedition unlock, continue wave with reference level snapshot and difficulty budget; soft ramp and cap elite ratio, mix enemy roles. Infinite record preserved as separate ruleset/version. No daily requirement.
- Run modifiers optional; visible reward bonus, seed, expected time. Candidate difficulty waves 1–5 basic role, 6–10 mixed elite, 11–15 elemental pressure, 16–20 mini-boss variants.
- Intermission 6–10s, no auto spawn until player ready within safe max timer; manual early call small reward. Death ends run unless training/free revive mode. Rewards granted at clear milestone, pending loot on ground policy explained; pick-up summary at extract prevents losing meaningful loot.
- Spawn cap budget active, ranged attack cap, no teleport directly inside player; reposition far mobs only if reachable and outside vision or visible portal warning.

| Pros | Cons |
|---|---|
| Finite mode creates completion, player can plan 10–20 min | Existing players may prefer endless only |
| Boon draft creates replay and build adaptation | RNG may favor AoE, need avoid dead offers |
| Snapshot reference level removes moving difficulty | Level-up reward changes run power; intended, need cap |
| Separate records fair per ruleset | More UI and legacy record migration |

Gate: 20 wave run with clear finish, reward once even reload, infinite mode cap/probability guard, difficulty not dependent on changing L mid-wave, no stranded mob, record versioned.

## 8. PHASE 3 — Siege 2.0: game identity

### 8.1 Mode options

| Hướng | Pros | Cons | Chọn |
|---|---|---|---|
| Current AI 4 allies, raw upgrade | Rất dễ vào, ít UI | Player DPS nâng toàn đội, role mờ | Legacy mode |
| Lane-based tactical defense | Position, role, meaningful gold | Pathfinding/UI phức tạp | **Core Siege 2.0** |
| Full tower defense construction | Nhiều strategy | Lệch champion ARPG, scope art/towers | Optional later |
| Live co-op defense | Teamwork thật | Network/server/latency | Sau solo beta |

### 8.2 Map & party roles

Ba lane có gate, choke, ally pad và core; camera/map overview thấy lane threat. Enemy composition director:
- Lane A thường melee swarm, lane B ranged/support, lane C elite/breach; thay đổi theo wave forecast, không cố định counter class.
- Core có 100% HP based on reference difficulty; armor/mitigation riêng, no avoidable AoE full damage; siege enemies có target policy: nearest threatening champion trong pull radius, otherwise core. Breacher ưu tiên core nếu không bị intercept/taunt. Cần visible warning và counterplay.
- Ice Control (slow/stagger), Fire AoE (swarm), Archer Precision (support/elite), Warrior Hold (taunt/block lane), Brawler Flank/Break (leap/stagger). Player giữ class đang chơi; 4 AI chỉ dùng simplified class signature, không giả lập full 6 skill UI.
- Stance: Hold (stay near pad), Focus Elite, Protect Core, Follow Player/Patrol optional. Stance change cooldown 2s candidate, move command queue only one; avoid constantly spamming. Player UI tap ally then pad, mobile drag not required.
- Ally stats = base role template × run upgrade factors + capped trained champion bonus. Không lấy toàn bộ DPS player làm nguồn duy nhất. Character save level/gear contribution normalize to account training coefficient 0–15% candidate, tránh ép alt grind. Actual loadout snapshot nếu dùng, chỉ capped 1–2 signature perks; exclude broken legacy item until migrated.
- Ally death respawn 10s current candidate giữ; downtime có cost chiến thuật, không mua revive spam. Player respawn 6s, core continues; revive countdown clear.
- Core repair và fortify tách: Repair fixed % missing/max HP có giá tăng theo uses/wave; Fortify tăng max HP/mitigation nhỏ theo tier, lock cap. Không chặn nâng core khi full HP nếu là fortify.

| Pros | Cons |
|---|---|
| Role riêng, account roster có ý nghĩa | AI behavior/pathing, complexity |
| Capped training bonus giúp chơi 1 class vẫn clear | Alt progression ít raw benefit hơn current |
| Repair/Fortify là choice offense/defense | Giá sai dễ tạo optimal spam |
| Forecast giúp planning | Wave surprise giảm; dùng optional hidden elite warning |

### 8.3 Gold economy & upgrade draft

Không dùng real money. Gold reset đầu run. Candidate initial 60–80g, income normal/elite/boss + wave clear, branch cost budget. Prototype wave 1–5 cho ít nhất 1 choice/wave, không thể max mọi ally/core. Không tăng ally damage 1.32^rank và hp 1.07^wave thiếu reference; dùng bounded additive rank + unlock specialization.

```
Wave budget B(w) = referenceBudget * growthByStage(w)
Enemy composition cost = sum(roleCost * rarityMultiplier)
Ally rank cost candidate = 45 * (1+r)^1.35
Core repair cost candidate = 60 * (1+repairCount)^1.15
Clear gold = stageReward + riskBonus
```
Các hệ số là starting point, tune bằng siege bot & playtest. Core can receive heal on clear (4% current candidate) hoặc boon. Ally upgrade paths:
- Offense: attack/skill cooldown, diminishing after rank 5.
- Defense: HP/mitigation, revive timing capped.
- Utility: control/stance range, role signature at rank3/6.
- Global synergy: "Ice stagger makes Archer weakpoint", "Warrior guard creates safe aura for Fire" (only limited one active synergy to avoid multiplier loops).
Boon pick 1 of 3 after wave5/10/15: role enhancement, core recovery, economy, risk/reward. Prevent dead picks (no fire boon if fire not available? all party normally available; adjust for role). Draft RNG seeded, no duplicate identical offer, no cash reroll. 
            
| Upgrade mechanism | Pros | Cons | Mitigation |
|---|---|---|---|
| Raw rank | Easy onboarding | One optimal choice | Diminishing + max role rank |
| Branch specialization | Tactical response | More UI | 2 branches initially, forecast |
| Draft boon | Run variety | RNG variance | Eligible offers, one reroll earned optional |
| Gold early call | Reward confident players | Gives snowball advantage | Small fixed bonus cap; no spam exploit |
| Gear mid-run | Integrates ARPG | Pause micromanagement | Loot stored after milestones, equip at break |

### 8.4 Wave design & milestones

| Wave | Goals & threats | Gate |
|---|---|---|
| 1–2 | One lane, basic skeleton/ghoul, teach post/upgrade | No elite surprise |
| 3–5 | Two lanes, ranged, mini brute boss | One stance + repair/upgrade decision |
| 6–10 | Three lanes, mixed elites/support, breach telegraph | Forecast and target priority |
| 11–15 | Lane rotation, armored elites, boss support interaction | Synergy draft matters |
| 16–20 | Multi-lane pressure, siege boss phase, final extraction | Clear victory, reward once |
| 21+ optional | Endless with capped composition/HP curve, separate record | No forced progression |

Victory after wave20 (candidate) with score performance: clears, core HP remaining, ally deaths, optional difficulty modifier. Avoid leaderboard farm based on unlimited damage only. Time record can be separate and seed/version/difficulty-specific, no claims of anti-cheat local. Reward milestones 5/10/15/20 include materials, unlock cosmetics, target token. Run summary per lane: damage blocked, stagger, kills, leak, gold spent, core damage, largest threat. Player sees why they lost.

### 8.5 AI, pathfinding & defense balance tests

- Lane graph and grid pathfinding, enemy route cached per gate, collision separation. Entity ID, owner/cast target from G0. Ally command validate reachable pad; if blocked choose nearest walkable and signal.
- Threat selection policy with hysteresis 0.3–0.8s, avoid target switching every frame, hard cap distance. Melee ally intercept only within stance leash, retreat to pad when no target. Ranged LOS and projectile range real.
- CPU budget: path field update per dirty route/interval, not each entity; spatial query for nearest. No invisible teleports near core.
- Test 5 selected player classes, training bonus 0/max, gold allocation presets, random/seeded wave. Record damage by role, leak core, wave failure distribution. 
- Tuning goal same difficulty clear rate no roster mandatory grind (new profile can clear normal with good decisions), expert variant challenge. Challenge boss should punish poor placement rather than only raw HP.

**Gate G3 siege:** 20-wave victory finite; failure core HP zero; player/ally respawn consistent; repair/fortify atomic; no negative gold, no double upgrade on clicks; fixed reference level; no ally stale target after travel; 3 lane path tests; wave 50/100 stress no probability >100%, no NaN, entity cap.

### 8.6 Endgame maps, modifiers & optional roguelite

After Act III unlock world map challenges. Each run: choose base zone, tier, 1–3 visible modifiers and reward preview. Modifier budget points: mild +1, moderate +2, severe +3; difficulty reward bounded by combined points and synergy exclusions. Examples: armored elites +2, faster ghoul +2 (telegraph min preserved), frost ground +1, extra chest +1 with elite near, mana regen tax +2 (no basic softlock). No combinations with impossible resist/reflect to a class. Reroll one modifier with token or choose clean map.

| System | Pros | Cons |
|---|---|---|
| Curated modifier maps | Easy replay, content reuse, decision | Test combinatorial combinations |
| Procedural affix sets | Variety high | Incoherent difficulty |
| Roguelite trial (later) | Temporary crazy builds without permanent economy | New mode and resets, dev time |
| Endless records | Long-term mastery, low content cost | Leaderboard cheat, grind bias |
| Account collection challenges | Horizontal targets, low pressure | Cosmetic production |

Choose curated maps first. Trial mode later: temporary draft every few rooms, no permanent power carry (only bounded reward), 10–15 min runs, no forced season reset. If telemetry suggests few challenge players, invest in existing siege rather than more modes.

### 8.7 Sprint G3

| Ticket | Việc | Effort | Dependency | Gate |
|---|---|---|---|---|
| E-01 | Map validation/seed/POI | M/L | F-07 | Reachability fixture |
| E-02 | Threat director and enemy roles | L | C-07 | Spawn budget, no unfair combo |
| E-03 | Boss1–3 phased behavior/arena | XL | E-01/02 | 5 class clear test |
| E-04 | Endless expedition, extract, seeds | M/L | F-04/F-09 | Reward once, 20-wave |
| E-05 | Siege lane graph/AI stance | L/XL | F-05/C-02 | 3 lane path tests |
| E-06 | Ally role stats, upgrade/gold | L | E-05/B-06 | Gold/role invariants |
| E-07 | Boon/milestone/director | L | E-02/E-06 | 20 wave outcome, no dead offers |
| E-08 | Siege UI/forecast/summary | L | E-05–07 | Mobile clear, readable |
| E-09 | Map modifiers & target reward | M/L | E-01/B-08 | Compatibility & preview |
| E-10 | Siege/boss balance soak | L | E-03–09 | Full run matrix |

Lean G3: existing maps + one reworked boss pattern per zone, siege 3 lanes/roles + finite 20 wave; boon draft and map modifier sets 6–8 curated, not huge campaign. Expansion later.

## 9. PHASE 4 — Visual quality, assets, sound, UI/UX và accessibility

### 9.1 Art direction và pipeline

Vĩnh Hàn hiện có Blender scripts, GLB champions, packed mob/prop JSON, instanced rendering, particle/VFX. Có lợi thế generate asset tại repo. Chọn art style chibi dark fantasy stylized, **không** photoreal và không clone asset/game cụ thể.

| Hướng | Pros | Cons | Chọn |
|---|---|---|---|
| Giữ procedural Blender + stylized | Consistency, reproducible, lightweight | Cần artist polish silhouette | Base |
| Handcrafted high-detail model | Hero đẹp, độc đáo | Time, texture memory | Hero/boss showcase selectively |
| Particle-heavy spectacle | Power fantasy ngay | Overdraw, che telegraph/mobile FPS | Budgeted ult only |
| Minimal FX | Dễ đọc và perf | Thiếu impact | Low preset, không mất gameplay |
| Hybrid layered FX | Gameplay ring luôn rõ, cosmetic density quality tier | Shader/asset pipeline phức tạp | **Chọn** |

Asset manifest ghi path, assetId, version, author/source/license, size compressed/uncompressed, mesh triangles, texture resolution, material count, animation clips/markers. Blender source editable; export deterministic names; build command không cần hand-click. glTF validate (extensions, skeleton, animations, bounding boxes). Compression Meshopt/Draco/KTX2 benchmark theo decode time/quality; không bật tất cả nếu cold-start tệ. Reuse texture atlas/material variants, mesh LOD for enemies, instancing giữ. Keep original visual character silhouette; animation reauthor meaningful, no copyrighted assets reconstructed.

**Art deliverables priority:** Ice flagship orb VFX + ice boss, Warrior hit animation, 3 zone palettes/POIs, enemy role silhouettes, 5 class selection pose, siege gate/core/ally pad, ability icons, item rarity/category icons, loading screens (gameplay hint useful). Bảng high/medium/low budget:
- High: bloom limited, trail/ribbon, dynamic lights capped, shadow map 2048 candidate.
- Medium: fewer emitters/lights, shadow 1024, reduced postprocess.
- Low: simple gradient/trail, no costly bloom, shadows limited/blob, telegraph geometry retained.
- Reduced flash/motion option independent quality. Build per asset test; no VFX blocks enemy red warning. 
            
**Pros:** stronger visual storytelling and power fantasy. **Cons:** art effort high, inconsistent style, mobile thermal. **Gate:** 5 class silhouette recognizable in 1s in test, telegraph read under 5 orb storm, per-zone FPS benchmark; source manifest/licensing complete.

### 9.2 Sound design

Use original sound effects or authorized assets only. Categories: UI confirm/error, footstep/ambient, basic attack launch, impact (normal/crit/block/parry/freeze/shatter), active ability anticipation, boss windup/phase, loot rarity, siege alert/core danger. Add mixer buses master/music/SFX/ambience/UI (music optional, original soundtrack if created). No sound spam from every hit: voice limit and cooldown; boss warning priority and ducking. Spatial panning subtle; audio cues must have visual equivalent. 
- Pros: impact and encounter comprehension, perceived quality earlier than more meshes.
- Cons: audio fatigue, mobile autoplay restrictions, asset mixing/time.
- Gate: first user interaction unlocks audio, volume persists, mute works, boss warning audible under combat, no autoplay blocked unhandled error.
- Soundtrack optional: limited ambience loops original/authorized, not necessary G1. Music doesn't compensate combat.

### 9.3 Desktop UX

Layout proposal:
- top: zone+world tier, boss bar when boss, objective brief;
- minimap top right with waypoint/gate/camp indicators, toggle size;
- bottom: HP/ES left, mana/resource right, 6 skill bar center, 2 flask controls and auto toggle; cooldown mask/rank indicator not just color;
- left notifications: loot summary, skill point, quest objective (max 3 transient).
- Panels: inventory with equipped compare, filters and lock/favorite; tree with common/class/mastery tabs and search; stat sheet split offense/defense/utility; map with level/reward/difficulty; siege forecast + ally command. Pause behavior clearly stated in solo, boss challenge no pause only opt-in leaderboard.
- Keyboard: remap, focus trapping in modal, escape predictable, no hover-only required interaction, shortcuts discoverable.

| Hướng UI | Pros | Cons |
|---|---|---|
| HUD always dense | Expert info | Clutter and FPS DOM |
| Minimal default + advanced toggles | New player easy, expert depth | Need settings/discovery | 
| Modal full panels | Focused inventory/skill decisions | Interrupt combat, mobile space | 
| Side panels responsive | Context retained | Small display overflow |

Choose minimal HUD, optional detail panel. Show information where decisions occur: skill tooltip compare magnitude+cost, gear "why recommended", boss phases, siege target/affix. Avoid decorative badges and filler. No exact proprietary interface clone.

### 9.4 Mobile UX cross-platform

Portrait and landscape layouts tested independently. Candidate portrait:
- upper boss/objective/map compact; bottom thumb zones joystick left, action cluster right, HP/mana visible; safe areas.
- 4 primary ability buttons + second row mobility/guard/flasks; 6 slots preserved, ability priority customizable.
- auto toggle, locked target, tap/drag aim; joystick dynamic origin option; aim assist not stronger than manual perfect aim. Hold tooltip, press cancel, minimum 44 CSS px touch; avoid pinch conflicts.
- Inventory modal full width with tabs Bag/Equip/Craft; compare sheet above safe action bar; confirm destructive actions. Tree pan/zoom controls, branch list view alternative for small screens.
- Landscape: action and minimap edges, center free for telegraph. No forced rotate; layout policy for 360×800/390×844/844×390 and tablet.
- Haptics optional platform supports; no vibration if disabled. Orientation resize and cancel pointer events must not leave held input.
- Controller as P3 after mobile: movement/aim, radial skill target, focus nav, remap, no controller-only mechanics.

**Pros:** phone becomes first-class, longer player reach. **Cons:** responsive UI test time, auto/manual parity, screen clutter, thermal. **Mitigation:** input action abstraction, CSS responsive, real iOS/Android devices, test thumb fatigue. Gate: user can move/cast/dodge/loot/upgrade/map/siege with touch only; no unreachable input, safe-area, landscape support; no hover dependency.

### 9.5 Onboarding, retention và accessibility

First-session 5-minute sequence (target):
1. Spawn in camp choose class, concise role and signature, one button to enter tutorial.
2. Move/auto basic, kill 1 pack within 30s.
3. Dodge visible telegraph; failure teaches icon/shape, not punitive death loop.
4. Pick gear and compare, equip by 3 min.
5. Skill point choice/respec, show resource; first meaningful decision by 5 min.
6. Mini boss and map unlock, optional practice/lore. 
Returning players skip tutorial; re-open help from camp.

Retention without manipulative mechanics: quest objectives, mastery collection, boss target loot, challenge seed rotation, siege records, cosmetics; optional weekly challenge not expiring essential rewards. Offline no AFK punishment. Avoid streak pressure, pay-to-win, hidden odds. 
Accessibility:
- UI font size scale 100–150%, contrast check, color+shape/icon; WCAG-inspired panel contrast target 4.5:1 for normal text where practical.
- Screen reader: semantic DOM for menus/tooltips, button labels, focus/keyboard, announce save status/objective, not claim canvas fully screen-reader accessible.
- Camera shake, flash intensity, bloom, particles, motion, vibration sliders/off; reduced-motion media query; enemy telegraph always present.
- Aim assist, auto basic, remap, pause in solo (except optional competitive).
- Text language Vietnamese baseline, string IDs for future English; don't hardwire class names into formula logic.
            
**Pros:** lower barrier, wider audience, no forced grind. **Cons:** onboarding authoring/localization/QA, too much tutorial can irritate returning users. Gate: ≥80% n≥20 test users complete tutorial without staff help; median kill/equip/skill within target; accessibility checks manual + automated, no assertion game entirely accessible.

### 9.6 Visual/UI sprint

| Ticket | Việc | Effort | Dependency | Done |
|---|---|---|---|---|
| U-01 | Design tokens/HUD states | M/L | C-04 | Desktop/no overlap |
| U-02 | Touch aim/joystick/portrait/landscape | L | C-01/U-01 | Device matrix |
| U-03 | Inventory/compare/filter/craft panels | L | B-07/08/09 | Touch + keyboard |
| U-04 | Mastery & stat detail/build UI | L | B-04/06 | Respec/loadout preview |
| U-05 | Siege lane/stance forecast | L | E-05–08 | Multi-lane mobile |
| U-06 | Art kit/manifest/audio mixer | L/XL | C-08 | All quality presets |
| U-07 | Tutorial & codex | L | G1/G2 | 5-min flow |
| U-08 | Accessibility settings & test | M/L | U-01/02 | Reduced FX, focus, text |
| U-09 | Localization foundation | M | B-01 | VN strings, future EN |
| U-10 | Playtest polish fixes | L | U-01–09 | Top friction resolved |

Lean: redesign HUD and touch, keep current panels with sharp compare/error fixes, art focus Ice/Warrior/boss/siege and short tutorial. Full localization EN content post-beta if needed.

## 10. PHASE 4 — Kiến trúc kỹ thuật và performance

### 10.1 Chọn engine/stack

| Stack | Pros | Cons | Quyết định |
|---|---|---|---|
| Existing JS + Three.js + static Cloudflare | Không build phức tạp, asset pipeline hiện có, dễ phát hành | Global mutable state, ít type/contracts | Giữ engine |
| TypeScript + bundler incremental | Type safety, local package pin, chunk/code splitting | Migration tooling, build step | Add khi có test; JSDoc/checkJs trước |
| Full framework UI rewrite | Component reuse | DOM overhaul, regression, không sửa combat | Chỉ component hóa panel có lợi |
| Godot/Unity/other engine rewrite | Editor tooling, physics | Mất workflow web, asset rewrite, bundle/runtime, learning | Không recommend |
| Full ECS ngay | Data locality, simulation scalability | Complexity/boilerplate, premature rewrite | Entity IDs + subsystem first; ECS if profiling |
            
**Proposed architecture** (facade compatibility):
```
game/
  core/          tick, rng, entityRegistry, events, spatialIndex
  content/       champDefinitions, skillDefinitions, items, mobs, waves
  combat/        cast, collision, damage, status, targeting, guards
  progression/   xp, soul, board, mastery, reward, loot, crafting
  modes/         campaign, endless, siege, training
  persistence/   schema, migrations, repository, backups
  render/        actor, animation, worldMesh, vfx, quality
  ui/            input, hud, panels, mobile, accessibility
  platform/      storage, audio, assets, metrics
  game.js        old facade while migrating
  data.js        compatibility exports while migrating
tests/           unit, integration, browser, saves, perf
tools/           sim, preview, balance, asset audit
```
Dependencies: content pure data; core no DOM/Three; combat/progression/modes use core + content; render/UI consume snapshots/events, not mutate stats directly; persistence validates snapshot; platform adapters inject. No circular dependency. Stable interface:
```ts
type TickInput = { tick: number; actions: Action[] };
type Snapshot = { version: number; entities: readonly EntityState[]; player: PlayerState };
interface Simulation {
  step(input: TickInput): GameEvent[];
  snapshot(): Snapshot;
}
```
JSDoc in existing JS first; if TS adoption, module by module, npm typecheck, no ts migration mega PR. Content JSON or immutable JS schema runtime validated (finite numbers, refs, tags, ids, version). Optional editor tooling after data stable. 

**Pros:** testable, no browser dependency for rules, multi-class sim, future co-op feasibility. **Cons:** more files, adapter duplication, event-order risk. **Mitigation:** strangler pattern: baseline test, extract pure function, facade, compare output, remove old duplicate; one subsystem per PR. Do not migrate everything at once.

### 10.2 Simulation tick & determinism

Current frame(dt) clamps .05, <20fps game time slows. Proposed fixed simulation step 1/30 or 1/60 second (candidate benchmark):
- rAF accumulator += elapsed wall time clamped max .25s; while accumulator>=step and steps<maxSteps, apply input events by tick; if excess, record degraded slow-motion/catch-up policy rather than infinite spiral.
- Rendering interpolation previous/current position; animation clocks visual. Paused solo stops sim; visibilitychange clears held input and resets accumulator, no huge offline catch-up.
- Seeded RNG stream by world/encounter/combat/loot; cosmetic separate. Save run seed, ruleset version, inputs if debug/optional challenge replay. Determinism across same engine/version first, don't guarantee cross-browser float exactness without tests/quantization.
- Event queue tick+sequence, no arbitrary nested callbacks causing unsorted effects; deferred event IDs/generation, cancel by owner. Damage/kill rewards processed stable order.
- Stats recompute triggered by dirty flags after progression/recalc, not per hit/kill when possible; same tick ordering documented (level-up/HP refill semantics).

| Pros | Cons |
|---|---|
| Predictable combat/TTK, FPS independence | Fixed-step catch-up cost; old movement tuning changes |
| Replay/bugs reproducible | Need explicit RNG and saved version |
| Rendering decoupled | Interpolation/presentation lag trade-off |
| Headless benchmark | More architecture to maintain |

Gate: 30/60/120 render fps simulated input same expected ticks/results, background resume safe, no spiral at low FPS, repeated seed digest match in pinned runtime. 30Hz enough? Evaluate melee parry windows/homing accuracy; 60Hz if CPU stable. Don't require exact equality across platforms before testing.

### 10.3 CPU/GPU performance plan

Current strengths instanced crowds, baked animation texture, adaptive DPR. Potential bottlenecks O(projectiles × mobs), orbit/contact scans, homing candidate simulation, path fields and DOM/Canvas overlay. Measure before optimize.

| Workstream | Concrete plan | Pros | Cons |
|---|---|---|---|
| Spatial grid | Shared index for mob, projectiles broad-phase, AoE and targeting; update moved entities once/tick | Reduces scans | Grid update overhead small counts |
| Swept collision | Segment grid query then narrow-phase nearest hit, walls precedence | Correct hit, scalable | More math/tests |
| Homing | Cache valid launch solution, limit search candidates, turn-rate analytic approximation | Less CPU | Orbit path quality may change |
| Pathing | Field per active lane/target dirty interval, cache static map reachability | Reduces path cost | AI lag/stale route if interval too long |
| Entity & FX pooling | Reuse shots/particles/text labels; avoid frequent allocations | GC spikes reduced | Lifecycle bug and stale state risks |
| Render budget | Instancing, LOD, distance cull, cap dynamic lights/shadows, adaptive resolution hysteresis | Mobile FPS | Art quality varies |
| DOM/CSS | Dirty update HUD 10–20Hz, combat numbers aggregated, virtualize inventory | CPU smaller | UI slight latency if over-throttled |
| Asset load | Self-host pinned three, lazy champion/zone, GLB compression profiles, preload selected | Cold start faster/offline possible | Decode/PWA cache complexity |
| Worker (optional) | Move simulation to worker only after profiling single-thread | Main thread input smoother | Serialization, debugging, shared memory constraints |

Do not optimize away visible gameplay (e.g., hide red telegraph at low preset). Asset initial playable goal <5s at 20 Mbps candidate (5s bandwidth theoretical ~12.5 MB before overhead; target critical download ≤3–5 MB after compression, measure). Current 5 GLB ~14.6 MB raw plus JSON ~2.37 MB; lazy load selected hero, others when lobby preview/siege needed. Add retry/fallback for asset fail, progress based on bytes if known. Cache version manifest; offline optional PWA after stable save. 
            
**Frame budget:** desktop target 60 fps with p95 frame <=20ms (not strict every frame), mobile mid-tier target 30fps p95 <=40ms; simulation p95 <=8ms at 100 live mobs, GPU/render p95 tracked on named devices; 10 map changes no monotonic leak, 30min siege soak. Collect median/p95/p99 frame and sim, draw calls, triangle count, heap/GPU resource counts, asset time, failure reason. Use web performance APIs where supported, no claiming exact GPU memory when browser doesn't expose.
            
Quality adaptation: evaluate over 2–5s window, lower quality if p95 > budget; increase only after 10–20s stable under margin, min/max per settings, avoid oscillation. Render paused panel when dirty or low frequency. Battery/thermal mode user selectable. 
            
### 10.4 Deployment, versioning & offline

Keep static Cloudflare deployment; self-host local locked dependency in production bundle instead of CDN runtime. Build asset manifest with hashed paths + cache headers static immutable, index short cache; deployment atomic release directory or Cloudflare supported mechanism verified when implementing. Staging URL, smoke test selected hero/camp/map/save, release note, rollback to previous build. Save format must support rollback policy (avoid writing future schema until migrate confirmed, backup before upgrade). 
- Service worker/PWA optional after stable G4: offline selected assets, cache versions, update notification/reload at camp not mid-run. Pros offline/loading, cons stale cache/schema mismatch. No silent mid-run update.
- Hosting alternatives self-host server/dedicated backend later. Pros current static minimal operations; cons no cloud save/auth/server-authoritative economy. Keep platform adapter to swap storage/API, don't build server until requested/tested.
- Metrics opt-in, anonymous session identifier rotation, no raw save/item personal data, no unnecessary precise location, no PII. If only local/dev hobby, export local metrics manually.
            
**Gate:** fresh install + offline partial failure message; staging smoke passes, rollback test old save backup safe, no broken asset references, build reproducible, 5 GLB default not all block initial hero playable unless needed.

### 10.5 Technical backlog

| Ticket | Việc | Effort | Dependency | Done |
|---|---|---|---|---|
| T-01 | Fixed timestep and interpolation | M/L | F-07/C-02 | Frame parity |
| T-02 | Immutable schema/testable core extraction | L/XL | F-01/B-01 | No DOM dependency |
| T-03 | Spatial index/collision broad phase | L | C-03/T-01 | Perf compare |
| T-04 | Homing/path cache, dirty stats | M/L | T-03 | No behavior regression |
| T-05 | Object pools & disposal soak | M/L | T-01/03 | No monotonic leak |
| T-06 | Render quality/asset lazy load | L | U-06 | Cold cache + FPS |
| T-07 | Self-host deps/build/version manifest | M | F-08 | Repro build |
| T-08 | Offline PWA optional | M/L | T-07/F-06 | Offline/reload tests |
| T-09 | Device metrics opt-in / local report | M | T-01 | Named device report |
| T-10 | Staging deployment + rollback | M | T-07/F-06 | Smoke/rollback |

T-01 and T-02 begin in G0/G1 incrementally, T-03 after profiler, remaining before beta. Not all extraction required G4; stopping point is performance/reliability gate, not file count.

## 11. QA, playtest và launch gates

### 11.1 Test pyramid

| Type | Required scenarios | Pros | Cons |
|---|---|---|---|
| Unit | damage/crit/caps, armor, dot, echo, resource, point ledger, loot probability, save migrate | Fast precise | Can't see actual input/render |
| Property/fuzz | random item/craft sequences conserve, all stats finite, world reachable seed | Finds edge cases | Need good invariants |
| Integration | cast→hit→kill→loot→save; reset/switch class; boss/party runs | Real subsystem order | Medium runtime |
| Browser E2E | desktop/touch flows, orientation, modal, reload, WebGL/load fail | Real UX regression | Flaky browser/GPU if uncontrolled |
| Perf/soak | 100 live mobs, 30 min, 10 travel, cold cache | Production confidence | Device/measurement variance |
| Human playtest | beginner/expert, 5 class, accessibility, perceived control | Finds feel issues | Sample bias, time |

CI quick: unit/property subset, smoke integration, 10 tier sim x5, Playwright short deterministic flows. Nightly: 100 tier multi-seed sim, map validation, 20-wave run, 30-min soak if runtime capacity. Real device testing release candidate: desktop Chrome/Firefox/Safari where available, iOS Safari/Android Chrome physical devices and tablet; if unsupported/browser missing, disclose exact coverage. Emulation helps layout, not performance.

### 11.2 Scorecard & release criteria

| Pillar | Current evidence | Target candidate | Method |
|---|---|---|---|
| Correctness | A01–A03 probes reproduced; other risks source-based | 0 open P0/P1, test failure nonzero | CI + fixtures |
| Save safety | LocalStorage, no recovery gate | Backup restore/import/export/migration pass | Fault injection |
| Combat feel | Not measured WebGL | ≥80% testers rate input readable, boss death cause clear | n≥20 task-based + feedback |
| Build diversity | 56 shared nodes, 100-tier formula sim | 2 viable mastery/class across scenario matrix | Multi-seed sim + real combat |
| Economy | Stack, MF threshold | No persistent low-risk farm >2x reference; starter upgrade target | Reward/min audit |
| Endgame | Infinite field/siege | 20-wave finite completion, optional endless | Seeded run/record |
| UX | Responsive CSS present, not device-verified | 100% key tasks desktop/mobile; no dead input | Physical/emulated matrix |
| Performance | Not measured actual FPS here | Desktop p95≤20ms, mobile≤40ms, CPU sim p95≤8ms at 100 mobs | Device benchmarks |
| Stability | Source syntax/sim pass | No crash/error in 30min soak and 10 map transitions | Browser logs/profiler |
| First session | No cohort | ≥80% tutorial complete; first kill<30s/equip<3m/build<5m median | n≥20 actual players |

Target top-tier means these product gates and qualitative feel; cannot promise market ranking. Report cohort/sample, hardware, build version, seed. Avoid drawing conclusions when n too small/high variance. If feature increases retention but worsens crashes/accessibility, fix or rollback rather than keep solely for metric.

### 11.3 Playtest script

- 5 novice users first iteration: choose class, tutorial, one map, equip, respec, boss attempt. Observe without coaching, log confusion time.
- 5 experienced ARPG players: same gear budget build comparison, mana/CC, clear boss, item compare, 10-wave siege. Ask "lúc thua biết vì sao không?", "lựa chọn nào thực sự khác biệt?".
- Next round ≥20 mixed users; mobile and desktop at least 8 each if feasible; balanced roster representation. Record anonymous survey 1–5: input, readability, power fantasy, meaningful choice, challenge, performance. Track actual completion and failures alongside opinion.
- Retest top 3 blockers each iteration, no public claim based on first 10 users. Feedback triage severity × reproducibility × player impact. 
- Metrics D1/D7 only once sufficient returning cohort and consent/data pipeline; don't force login or daily by design. 
            
### 11.4 Risk register

| Risk | Likelihood/impact | Mitigation | Trigger/rollback |
|---|---|---|---|
| Save loss/migration bad | Med/Critical | Backups, idempotent migration, preview, fixtures | Any loss = block release |
| Core rewrite breaks behavior | High/High | Facade + characterization tests, small PR | Golden mismatch revert subsystem |
| Class identity scope creep | High/High | 2-class vertical slice, 2 mastery each | Slip >2 sprint cut variant content |
| Loot nerf alienates legacy | Med/High | Preserve legacy items, opt-in conversion, public patch | Inventory/point delta unapproved = halt |
| Siege grind exponential wall | High/High | Fixed reference and director budgets | Wave clear P90 diverges, rebalance |
| Mobile thermal/overdraw | High/High | Low preset, particle budgets, real device | p95 above budget or thermal crash |
| Boss visual confusion | Med/High | Shapes and color, telegraphs priority | Players die without warning ≥ recurrent |
| RNG/record exploit | Med/Med | Seed/version, local record label | No competitive claim until auth |
| Too many modes | High/Med | Campaign+siege core, trials later | Low participation, cut maintenance |
| Server cost/complexity | High/High if online | Optional R&D gate, budget | Latency/cost fails, remain solo |
| Art/audio sourcing | Med/High | Original/authorized asset manifest | Unclear license exclude asset |
| Test flaky | Med/Med | Seed/fixture, deterministic mocks, named hardware | Non-repro fail isolate, don't ignore |
            
## 12. PHASE 5 — Release, live operations và expansion

### 12.1 Deployment cadence
- Prototype tags (0.x) per gate, patch notes game rules + balanceVersion + save compatibility.
- Public beta opt-in if available, no hard wipe. Staging smoke first, backup, release, monitor errors, rollback ready.
- Bugfix patch small; balance patch every 2–4 weeks candidate only with sufficient data; communicate before/after and build affected, free respec for affected mastery.
- Major content quarterly/when ready rather than daily drip; small weekly seeded challenge can reuse authored modifiers, no essential reward expiration.
- Changelog list "fixed", "changed", "known issue", "save migration". Feedback issue template with version/device/seed and optional sanitized save reproduction.
            
**Pros:** predictable, sustainable solo ops, trust. **Cons:** maintenance overhead; cadence pressure. **Mitigation:** release only gates, no promised weekly content, automation smoke.

### 12.2 Expansion order & pros/cons
| Expansion | Prerequisite | Pros | Cons | Priority |
|---|---|---|---|---|
| New act/zone + 1 boss | G4 stable | More progression, new mechanics | Art and encounter QA | A |
| Roguelite Trials | Mastery/reward stable | Replay without persistent power creep | New mode maintenance | A/B |
| New champion (e.g. lightning alchemist) | 5 class balance + toolchain | Variety | 6th class multiplies balance/assets | B |
| Account collection/cosmetics | Save safe and art | Horizontal goals | Art pipeline | A/B |
| Enchant/legendary evolution | Economy data | Target chase | Power creep/complexity | B |
| Co-op 2–4 | Deterministic core, net prototype | Social | Auth/server/sync cost | C |
| PvP arena | Separate balance/auth | Competitive | Toxicity/moderation, balance, cheat | D |
| Marketplace | Authoritative economy/law/ops | Trading | Fraud, moderation, security | D, avoid |
| Guild/MMO/open world | Proven team/resources | Social scale | Massive ongoing operations | Not planned |

### 12.3 Optional online architecture decision

Do not promise online; evaluate after solo release metrics and user explicitly approves roadmap scope.
- **Cloud save** only: auth + encrypted transport + version conflict resolution, no combat authority, cheaper. Pros cross-device; cons privacy/auth/merge.
- **Asynchronous seeded leaderboard**: server generates signed run configs, verify deterministic input replay under pinned ruleset or simulate authoritative. Local records remain labeled unverified. Pros competition with less latency; cons replay tamper, server cost, version compatibility; signatures alone don't prove honest play. Do not use client hash as trust.
- **Real-time co-op**: server authority for hit/reward/state, clients predict movement and interpolate, reconciliation; tick 20–30Hz candidate after benchmark, interest management snapshots, session reconnect/host migration policy, rate limit, authoritative account wallet. Server schema cannot trust client grants/gear. 
- Cloudflare Workers + Durable Objects option room per encounter; verify tick/CPU/socket lifetime/cost via prototype (official docs/current pricing researched at implementation, not assumed here). Alternative lightweight dedicated Node/WebSocket server or managed realtime service; compare cost control, regional latency, operations, vendor lock-in. 
- Start local same-room prototype/no persistent economy; 2 players same seed boss/siege, then remote test latency/jitter/loss. Candidate p95 RTT <100–150ms for target region, reconciliation visual acceptable; if cost/user excessive or desync fails, stop online and keep solo.
- Online security: authenticate, validate ownership/actions, no trust client currencies, rate limits, secure secrets server, privacy deletion/export, moderation if chat. No public ranking with mutable saves. 
            
**Pros:** potential social identity and replay. **Cons:** order-of-magnitude operational burden compared static single-player, internet requirement, more testing/security. Decision: cloud save/asynchronous challenge before co-op if demand proven; no PvP/MMO absent dedicated team.

## 13. Implementation schedule (working plan)

Assumes solo full-time; weekly blocks illustrative, not release promise. If choose lean core, compress/remove marked expansion and keep gates.
| Sprint | Goal | Work packages | Demo / exit |
|---|---|---|---|
| W1 | Baseline reliability | F-01, F-08 quick, F-02 | Socket regression test, CI |
| W2 | Combat/point/save safety | F-03, F-04, F-06 start | Probe fixes, save fixtures |
| W3 | G0 closure | F-05/06/07/F-09 minimum | Corrupt save recover, replay |
| W4 | Input & tick | C-01, T-01 | Move/cast at 30/60fps |
| W5 | Cast/collision | C-02/03 | Hitbox demo, no ghost target |
| W6 | Ice slice | C-05, C-04 | Orb charge/shatter dummy |
| W7 | Warrior slice | C-06, C-07 | Parry/counter boss |
| W8–9 | VFX & feedback | C-08/09 | Slice G1, touch/perf check |
| W10 | Data & resource | B-01/02 | 5 configs independent |
| W11–12 | 3 remaining signatures | B-03 | Fire/Archer/Brawler mastery demo |
| W13 | Mastery/gem | B-04/05 | 10 builds, respec |
| W14 | Curves & simulator | B-06, B-10 first pass | Curve CSV and reference TTK |
| W15–16 | Loot/craft | B-07/08/11 (hybrid optional if lean) | Legacy migration demo |
| W17 | Compare/loadout/balance | B-09/10 | G2 gate |
| W18 | Map/role director | E-01/02 | Reachable modular maps |
| W19–20 | Boss phase | E-03 | 3 encounters, controlled difficulty |
| W21 | Expedition | E-04 | Finite and endless clear |
| W22–23 | Siege AI/lanes | E-05/06 | Player + 4 roles, gold |
| W24 | Boons/forecast | E-07/08 | Wave 20 win |
| W25 | Challenge map/balance | E-09/10 | G3 gate |
| W26–27 | Mobile/HUD | U-01/02/03/04 | All key tasks phone |
| W28 | Art/audio/tutorial | U-06/07 | 5-min onboarding |
| W29 | Perf CPU/GPU | T-03/04/05/06 | Device benchmarks |
| W30 | Accessibility/QA | U-08/09/10, T-09 | User testing, bug triage |
| W31–32 | Release hardening | T-07/10, save smoke; T-08 optional | G4/G5, rollback |
| W33–36 buffer | Fix failures/extra polish | Highest-impact blockers | Gate based, no calendar-only ship |

Effort overlaps and estimates may not fit all work items; especially assets, hybrid inventory and boss art can need more than a sprint each. Reduce scope if throughput lower: one mastery variant per slot, no hybrid inventory until after release, one finite siege mode, no online. Never cut save correctness/telegraph readability or core mobile input.

### 13.1 Lean release (if short on time)
1. Fix critical bugs/save + CI.
2. Ice orb flagship and Warrior defense vertical slice; other classes receive one signature resource each.
3. Shared tree + 2 mastery/class; keep stacks, targeted craft/compare; accurate DPS.
4. 3 boss improved patterns, siege lane/stance + 20-wave win, optional endless.
5. Mobile/desktop HUD, quality levels, tutorial, device/perf tests.
Leave additional variant skills, hybrid gear migration, full campaign side encounters, roguelite, controller, cloud save, co-op for expansion. Pros faster release, lower risk; cons fewer item decisions and content diversity initially. Top-tier goal still requires real quality validation.

### 13.2 First PRs (concrete, no scope creep)

1. **PR Foundation tests:** add pure domain characterization tests, seed fixtures, CI. No balance changes.
2. **PR Socket reset:** normalize slot count, return overflow gem, migration fixture; changes narrow F-02.
3. **PR Damage calculations:** separate hit/DoT/echo estimator; verify comparator and tooltip. Feature behavior change explained in patch.
4. **PR Points ledger:** tier clear reward policy and migration. No reset save.
5. **PR Save resilience:** backup, status, export/import, future version guard; staged migration.
6. **PR Lifecycle:** target/input/cast cleanup across enter, boss interrupt/telegraph rules; tests.
7. **PR Ice prototype:** behind feature flag/training arena, measure orb charge and shatter vs existing, disable if fails. 
            
Each PR: issue/design decision → test reproduction → implementation → unit/sim → browser smoke if relevant → balance diff/asset size → review → merge main after gates. User may choose a different design if trade-offs not accepted. Do not auto-merge code with failing checks or uncertain destructive migration.

## 14. Definition of Done for every feature

- Clear current problem and expected player-facing benefit.
- Pros/cons & rejected alternatives documented; feature flag/rollback if risky.
- Domain contract (input/output, state, currency/stat formulas), errors and edge cases.
- UI accessible on desktop and touch for all required actions; user sees feedback.
- Existing save compatibility; migration/backup tested if data changes.
- Automated regression plus manual test, metrics when balance/perf affected.
- No new unresolved P0/P1, no unverified major claims.
- Patch note and source documentation; no unrelated refactor in same PR.
- Deployment staged/rollback if release code; gate approved by project owner.

## 15. Final recommendation

Priority order is **reliability → combat feel → build identity and measurable balance → siege/endgame → polished mobile/desktop → online options only later**. Most valuable upgrade is not "more content": it is making existing five champions meaningfully different and making siege a tactical party mode worth replaying. Keep Three.js, original assets, static web deployment until a measured constraint warrants larger migration.

Bản roadmap chọn default solo PvE, hybrid auto/manual, shared utility + class mastery, role-based siege and optional infinite modes. Đây là quyết định thiết kế đề xuất chưa được người dùng phê duyệt từng mục. Numbers, phase timelines and gates are candidates. No source implementation, asset generation, production deploy, actual browser playtest or external benchmark has been completed in this document-only PR. Read [GAMEPLAY_AUDIT.md](GAMEPLAY_AUDIT.md) for original stats, evidence, source line links, simulator data and known limitations.
