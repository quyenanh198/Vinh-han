# Vĩnh Hàn · Bàn giao sau PR #29

**Cập nhật mỹ thuật.** Chủ dự án xác nhận hàng màu A-00 là chuẩn cho animation. [Bản 2D mới](art/A-00/animation-v01/README.md) gồm 5 bảng, 20 clip, 160 ô. Các model #40–41 không phải mẫu duyệt. Giữ nguyên game và nhánh code. Xem thông số trong gói trước khi tích hợp.

**Đã dừng quy trình tự triển khai cũ theo yêu cầu chủ dự án.** Lịch tự động đã tắt. Các checkpoint 01–35 là lịch sử, kể cả những câu yêu cầu tiếp tục. Tài liệu không tự cấp quyền chạy goal, mở lịch mới hoặc triển khai production.

- [Audit hiện trạng](docs/GAMEPLAY_AUDIT.md) · [Roadmap phân việc](docs/TOP_TIER_ROADMAP.md) · [Đề bài đồ họa](docs/ART_DIRECTION.md).
- **Claude** đã làm xong phần code B-01 đến B-11, E-01 đến E-10, U-01 đến U-10 (trừ bộ trộn âm của U-06), T-03 đến T-10 (trừ T-08 tuỳ chọn), ảnh gốc C-08, và đã ghép đồ họa. Xem Checkpoint 36 đến 42.
- **ChatGPT** đã giao đồ họa A-00 đến A-08: [bản 01](art/README.md), [bản 02](art/LAYERS.md), [bản 03](art/COMBAT.md), [A-04](art/A-04/v01/README.md), [A-05](art/A-05/v02/README.md), [A-06](art/A-06/v01/README.md), [A-07](art/A-07/v01/README.md), [A-08](art/A-08/v01/README.md), [A-01 v04](art/A-01/v04/README.md), [kiểm kê](art/SOURCES.md), [đối chiếu C-08](art/C08_REVIEW.md). Đã chỉnh lại model và HUD sau #39. Xem bản so sánh ở cuối tài liệu. Còn đối chiếu hình sau sửa và A-09. Chưa có ảnh máy thật.
- [CI main 7db32cc](https://github.com/quyenanh198/Vinh-han/actions/runs/52072245759) đạt. G1 còn thiếu kiểm thử Ice và Warrior trên thiết bị thật. Không đóng G1 theo CI.
- Phạm vi solo PvE G0–G5. Giữ save, tài sản và lịch sử. Không đổi schema phá dữ liệu. Ghi người phụ trách, bằng chứng, giới hạn và bước sau khi bàn giao.

## Lịch sử triển khai

## Checkpoint 01 — Phase 0: socket invariants and headless tests (F-01 partial, F-02, F-08 initial)

- Baseline: main `4f467a5cade8e933042e94f3b64bd565473e4ab3`.
- A01 reproduced: reset from basic rank 5 to 1 kept the third gem's crit effect (17% vs 5%), and direct socket calls accepted invalid indices or threw on unknown skill.
- Added authoritative socket capacity by saved champion and learned skill/rank. Game rejects invalid slot/unknown skill/unowned gem; stats ignore locked sockets; reset, migration and version-six load return excess gems to the bag without charging or duplicating copies. UI uses the same capacity. Existing unlocked gems and ranks retained. Warrior/Brawler damaging blink remains eligible.
- Added `npm test` with Node 24 native test runner; browser-only audio/world imports are stubbed in the test, actual Game/rule code executes. First baseline records fresh life/basic orb values for all champions. Node 24 is needed for the test-only module hooks.
- Added `.github/workflows/check.yml` for syntax, domain tests and all five 10-tier numerical smoke runs; no dependency installation needed for this initial gate. PR #3 Actions completed successfully (run 51911922204); merged main 1e9f1d742f0b0d9bb531ff3ace507b33643c20b6.
- Verification: initial 5/7 tests failed at baseline; final 8/8 passed. Syntax check: all game/*.js, root *.mjs and tests/*.mjs passed. `node sim.mjs 10 <champ>` completed for all five. Browser/WebGL, full 100-tier, full save corruption and UI interaction not run. Prior clone hit a certificate error; source files were read via GitHub connector and exact blob hashes verified, no TLS bypass.
- Decisions: normalize overflow without bumping v6 or changing balance. This is a narrow recovery for known valid gem saves, not a full validation of malformed saves. No gameplay content added or production deployment.

## Checkpoint 02 — Phase 0: DPS and DoT accounting (F-03/A02/A07)

- Baseline: main `1e9f1d742f0b0d9bb531ff3ace507b33643c20b6`.
- Reproduced five failures: basic Echo displayed 70% instead of 140% of baseline DPS; active repeat/perk/unique were omitted; Storm ignored duration and cooldown; short DoT lost all damage; longer DoT lost the final partial batch.
- DPS now counts deterministic repeats plus the expected 0.2 additional cast for damaging active skills with unique Echo (boolean, not stackable). Basic/utility do not gain the unique proc; unchanged live casting. Storm uses nominal duration divided by shared .33s tick interval, rounded down, with actual cooldown/cast interval. High-chill DoT uses the same multiplier as the live champion mark. UI explicitly marks DPS as estimated.
- Final DoT batch flushes immediately at depletion; existing periodic ticks, mitigation and reward pathways remain unchanged.
- Verification: five reproduced failures before fix; final 14/14 domain tests pass including actual cast scheduling, Storm ticks, both DoT tail fixtures and high-chill mark. All JS syntax checks pass; all five 10-tier numerical simulation smoke runs complete. PR #4 Actions passed (run 51912283340); merged main f9142ce13b839511aa20c0bdb6f26275e200747a. Browser/WebGL tests and actual combat benchmark not run.
- Decisions/risks: estimator is nominal sustained single-target damage, excludes mana starvation, target motion, mitigation, chains/splash, conditional effects and frame-boundary tick differences. Existing siege ally power uses basic DPS and gear recommendations use attack score, so their outputs may increase with Echo; reevaluate balance at G2/G3. Do not treat estimates as measured combat output. No save format change or deployment.

## Checkpoint 03 — Phase 0: exact tier point ledger (F-04/A03)

- Baseline: main `f9142ce13b839511aa20c0bdb6f26275e200747a`.
- Reproduced earned-point inflation (clearing tier 4 once gave 2 actual points but added 8 to earned), skipped lower-tier rewards, and duplicate frost boss callbacks unlocking additional tiers.
- Tier clear ledger uses inclusive sorted intervals per zone, grants two points for each actual new clear, and maintains old `done` high-water values for zone unlocks only. The map distinguishes actual clears and unknown legacy history. Reward and frost unlock use the entered instance's tier; duplicate world clear callbacks are ignored. Numerical sim now uses the same ledger and throws on budget mismatch.
- Additive v6 field `tierPoints`: preserves actual pre-upgrade total (unspent + paid minus level/wave baseline) as signed legacyPoints. Only the highest cleared tier per legacy zone is known. Previously paid ambiguous rewards are reserved globally, so the first replays of unknown lower tiers consume this reserve before granting new points; higher/new tiers always earn normally. No guessed historical clears, no load-time grant or deduction. Example: old tier 4 max, only 2 boss points actually paid → tiers 1–3 each grant once on replay; if all 8 were previously paid, replays grant none. With partially paid multiple zones the reserve may attribute a prior reward to a different lower tier than actually cleared, but the aggregate budget is conserved. Existing v1–v4 migration formula retained explicitly; F-06 will handle malformed saves and version bump/validation.
- Verification: 3 reproduced failing tests plus one existing passing legacy-full fixture; final 21/21 tests pass, including out-of-order, repeat, legacy full/partial reserve, roundtrip, respec, XP/wave points, tier snapshot and duplicate frost. All JS syntax checks and 5/5 10-tier simulations pass; each sim asserts point ledger balance every zone. PR #5 Actions passed (run 51912648427); merged main 7488c512164575ce35278f19e6d18ddc93eeb. Browser UI and corrupt save cases not run.
- No user save reset or production deployment. Legacy uncertainty is surfaced on the map rather than pretending all historical tiers were cleared. Signed legacy discrepancy remains unchanged, by design.

## Checkpoint 04 — Phase 0: safe persistence repository foundation (F-06a/A04)

- Baseline: main `7488c512164575ce35278f19e6d18ddc93eeb`.
- Existing main.js load converts malformed JSON/future versions into missing profiles; choose() then creates a fresh character and immediately saves. Quota errors are swallowed. Characterized source risk; no actual player save was overwritten.
- Added DOM-independent `game/save.js` with explicit missing/legacy/ok/invalid/future/unavailable results, structural preflight before legacy migration, canonical validation (including known skills/stats, inventory IDs and counts, currencies and tier ledger integrity), limited JSON size/depth and unsafe-key/name rejection. Older migration remains the existing game migration through injected fresh/migrate functions. Current payload remains v6; v7 is an envelope with champion, revision, timestamp, serialized payload and FNV-1a checksum for accidental corruption only.
- Storage adapter writes new `vinhhan.save.v7.<champ>` keys; original `vinhhan.save[.<champ>]` keys are read-only and remain byte-identical. Last verified primary copied to `.previous` before writes. Failed backup aborts primary write; failed primary leaves old primary untouched. Invalid/future/current storage unavailable blocks writes, stale snapshot detects sequential tab conflict. No destructive migration, no automatic overwrite or downgrade.
- Verification: 31/31 domain tests; all JS syntax checks; all 5 ten-tier smoke runs. New fixtures cover synthetic v1–v6 migration, all five champion roundtrips, current gear/socket stacks, corrupt checksum/JSON, missing structure, future/wrong champion, unsafe keys/text, duplicate ID, huge rank, negative currency, invalid tier ledger, backup/primary quota exceptions, unavailable storage and stale snapshot. Historical fixtures were generated from current data with version tags, not real archived saves; prior v1–v4 migration policies (tree/essence recalculation, pre-stack copies) intentionally unchanged. Actual browser localStorage and UI recovery not run.
- **Not yet wired into main.js.** This deliberate staging prevents activating upgraded storage before the recovery/import/export UI safeguards are in place. F-06 remains partial; old live autosave still has A04 risk until next checkpoint. No production deployment. Limits: 2M UTF-16 chars (including envelope), 32 nesting levels, 100k per skill rank for bounded migration, strict schema rejects unsupported data rather than silently dropping it; true simultaneous cross-tab races are not atomic under localStorage (stale snapshot catches sequential conflicts only). Future version files must remain read-only/exportable. Real legacy save samples and browser verification still needed.

## Checkpoint 05 — Phase 0: recovery transaction and safe replacement (F-06b partial)

- Baseline: main `c4a6e956c561776c9ef412cf9c2b327716ee5509` (PR #6 Actions run 51913116384 success).
- A missing v7 primary with any previous revision is now classified as recovery, never allowed to silently save a new character over it. Future previous revision blocks writes. Explicit replacement accepts only a validated candidate matching destination champion and a matching snapshot of all four storage keys.
- Normal replacement keeps current valid primary as backup. If corrupt primary, preserve exact bytes in a quarantine key and leave backup intact; if a different quarantine already exists, block rather than overwrite it. Partial write failure returns updated retry snapshot for successful backup/quarantine operation; unchanged autosaves do not rotate backup or revision.
- Local 35/35 tests passed before executor disconnected, including missing-primary recovery, corrupt-primary restore, quota at quarantine and primary, stale preview, future version and no-op autosave. JS syntax check passed after local UI draft edits. Executor 6a8f7dda6ac0819196e01ad789e57e71 became offline, transport recovery timed out. Reconstructed the verified repository/test change via GitHub connector; exact reconstructed remote code requires PR CI before merge. Browser interaction and final local UI review not run.
- Important: live main.js/UI integration draft exists only in scratch `audit-src/game/{main.js,ui.js,index.html}` if executor survives. Do not claim it is committed or integrated. Prior draft added selected-champion status, guarded choose/save snapshot, debounced/flush autosave, export/import/restore confirmation, in-memory export and safe reset. Review before committing: old browser tests refer to old keys and mutate P directly; check actual valid saves, storage retry behavior, UI busy/cross-tab handling and size limits; match canonical current save format. If scratch unavailable, reimplement from this handoff against verified main. No production changes.
- Source persistence remains gated; A04 is not resolved in live gameplay until integration is merged and verified. All existing legacy keys remain untouched by repository.

## Checkpoint 06 — Phase 0: live save adapter and browser gate (F-06c/A04)

- Baseline: main `c6430ab47995ed2a6d3b720e24e97d31d87d6377` (PR #7 Actions run 51913724658 success).
- Recreated integration draft using connector after executor 6a8f7dda6ac0819196e01ad789e57e71 remained offline. main.js now uses validated repository for load/choose/write and preserves all legacy keys. Boot may render a temporary fresh avatar but cannot write until a successfully inspected slot is selected. Invalid/future/recovery/unavailable block Play instead of creating a writable fresh character. UI status, current/raw/legacy/backup/quarantine export, import with candidate/destination preview and confirmed replace, backup restore, in-memory export on save failure, guarded reset, save on pickup and debounced autosave/periodic/pagehide/visibility flush. Failed save blocks character switch to prevent losing in-memory progress.
- Revisited actual original v1 browser fixture in click.mjs: it has empty-object tier and unlabelled support gem; explicit migration handling for precisely this known shape, not a general malformed-save repair. Added fixture and retry-snapshot test. Adapted old browser script's storage assertions to v7; broad click suite not run yet.
- Added real-browser CI job, pinned Playwright 1.50.0 and Chromium, and tests/browser-save.mjs with nonzero-on-failure assertions. Smoke: open original historical fixture; real migration preserving original bytes; backup rotation; quota fault + retry/HUD; reload; future read-only/export; corrupt primary backup recovery + quarantine; confirmed import. Existing domain/5-class simulation job retained. No production deployment. Connector verified pushed file contents, but executor unavailable so local tests of this exact reconstructed integrated PR not run. Requires BOTH GitHub jobs successful before merge; if CDN/WebGL/browser install fails, diagnose rather than bypass gate. No claim of tested browser behavior until green.
- First remote CI (run 51914928777): domain succeeded with 37/37 tests, syntax and 5/5 10-tier simulations; browser install failed because ubuntu-latest is Ubuntu 26.04 and Playwright 1.50.0 does not support it. Pin browser runner ubuntu-24.04 and upgrade/pin Playwright 1.56.1 (initial npm audit also reported a high-severity vulnerability). Actual browser smoke skipped in first run; require rerun green before merge. No lockfile yet.
- Remaining limits: localStorage not a transactional multi-tab database, confirmation uses native dialog, a single quarantine slot intentionally blocks further corrupted-primary replacement if different bytes exist (export/manual recovery later). Historical fixture coverage still limited; actual live user saves never accessed. No automatic recovery/wipe. No migration of old binary's subsequent edits into new profile once v7 exists (legacy backup is read-only; rollback divergence explicitly requires user choice). Keep v6 payload inside v7 envelope.

## Checkpoint 07 — Phase 0: world/target/action lifecycle (F-05a/A06)

- Baseline: main `aa9c58b79143ac41443e6c4be57b185c7f20e1cd` (PR #8 merged; CI run 51915136603: domain 37/37, syntax + 5-class smoke, actual Chromium smoke passed legacy migration, backup rotation, quota/retry, reload, future guard, export, recovery and import). First Ubuntu 26.04 incompatibility resolved with Ubuntu 24.04 and Playwright 1.56.1. F-06 core save path is now integrated and browser tested; broad click suite, mobile layout and real archived saves beyond repo v1 fixture remain not run.
- A06 source risk: enter cleared mobs/areas but retained focus, hand and pending input.want; due callbacks taken from old queue could continue after another callback entered a new world; stale direct damage could award ghost kills. Added monotonic instance generation, unique runtime monster eid, current-membership and generation checks at damage/kill/target boundary, explicit player input/cast clearing on enter/death/revive, and generation-tagged delayed callbacks. Tick stops if a due callback or interaction changes instance. Player cooldowns and spent mana remain, to avoid free casts on travel. Stale manual aims no longer become ground casts. Pending interaction cleared when manual combat target or failed path supersedes it. Death is idempotent, dead players cannot queue basic.
- Main UI resets hover, held input, touch, mouse and pending travel on world leave/lobby. Travel cancels prior timer, is generation guarded, pauses simulation during fade and blocks stale callback from taking player into another world. No asset changes or save schema changes.
- Added four headless lifecycle fixtures using minimal world grid adapter (actual Game executes), and added actual browser smoke for stale target/input plus two rapid travel requests. Executor remains offline; connector authored exact remote changes, no local test executed for this checkpoint; require remote syntax/domain/5 simulations AND browser CI green before merge. Baseline issue identified from source, test reproduction on old branch not executed. No deployment.
- Deliberate limits: entity membership check is linear (small existing mob caps; measure before optimizing), still allows existing launched shots/hazards to persist inside the same world, and preserves existing status effects/cooldowns on travel. Death clears pending player cast/input but does not yet classify delayed player, enemy or ally spell callbacks; F-05b covers owner/interrupt policy, corpse explosion persistence and swept collision. G1 combat slice still pending.

## Checkpoint 08 — Phase 0: cast ownership and interruption (F-05b/A08 partial)

- Baseline: main `793e932508a31f0769ab8a47192b7bb79aadb204` (PR #9 merged; CI run 51915886010 domain 41/41, syntax, all five 10-tier simulations, Chromium save and world transition smoke passed).
- Added per-world action tokens with owner, epoch and cast ID. Interrupting a caster invalidates its pending callbacks and removes its uncommitted telegraphs (including delayed boss waves and summons) without deleting other actors' queued work. Player Echo repeats and nested delayed attacks share a cast token; death/revive/respec cannot release previously queued attacks. Ally windups cancel on ally death. Freeze/stun cancels monster attacks and resets interrupted leap state. Ring pool tokens prevent cancelling an unrelated reused visual.
- Policy decision: committed projectiles, static storms and corpse explosions persist until their normal expiry, but following storm, guard and passive player aura stop when dead. Existing spent mana/cooldowns are not refunded. No stat retuning, save schema change or deployment. Committed effect interactions and balance will be revisited in G1; this is only the ownership portion of A08, not swept collision or movement.
- Added five focused headless fixtures and actual browser checks for immediate telegraph disappearance and stale ring-token safety. Baseline source review only; executor offline, local tests not run. Require domain (expected 46 tests), five simulations, syntax and Chromium CI green before merge. Do not claim results before remote verification.

## Checkpoint 09 — Phase 0: swept projectile collision and movement policy (F-05c/A08)

- Baseline: main `9f0ed4062fbf5e5531e6d6307e1183f5568c61f4` (PR #10 merged; run 51916738938 both domain and save-browser jobs succeeded: 46 domain tests, syntax, five 10-tier simulation smokes and live browser telegraph cancellation).
- Source reproduction: endpoint-only projectile detection missed targets/solid cells between frames, selected targets by spawn order and could damage actors inside a wall; blink/charge chose a vacant endpoint without checking intervening terrain.
- Added renderer-independent segment-circle intersection and exact grid cell traversal (supercover); hard walls win ties and corner contacts, low props remain shot-passable. Friendly/hostile shots stop at first eligible target, pierce in geometric order without duplicate hits, chain redirects from actual contact and lifetime caps travel. Homing retains one wall redirect, and trajectory viability uses swept wall precedence. Trailing visuals stop at the resolved point. Fixed negative fractional Grid indices.
- Decision: mage blink may cross low scenery, but not hard walls; archer roll/warrior charge/brawler movement stop at first blocked footprint. Movement endpoint uses existing body radius and .1-unit sampling; no cooldown/mana refunds, no new invulnerability or balance changes. Hard walls are treated as restricted traversal until roadmap lock/portal semantics are implemented. Solid walls block centerline of projectile; target radius is included in hit detection, projectile radius is not swept against wall thickness. Ground AoE/splash LOS and high-density broad phase remain future combat/performance work.
- Seven new focused fixtures (intersection, corner/wall tie, reversed spawn ordering, pierce, hostile ally ordering, lifetime/chain, traversal policy). Browser regression uses actual Grid and projectile loop against solid/low cells; no production save touched. Executor offline, no local tests, source baseline tests not executed. Require both remote jobs green (expected 53 domain tests).
- First CI run 51917422830: domain success (53 tests, syntax, five simulations), browser failed on test-only dynamic import HTTP 404: gshot serves game/ as root. Correct module paths to /world.js and /collision.js; no production collision changes. Re-run both gates before merge.

## Checkpoint 10 — Phase 0: seeded gameplay streams (F-07a)

- Baseline: main `c252450ed1e6e03105fe053843300cfe7dc49ae9` (PR #11 merged; CI run 51917887679 both jobs passed after correcting test-only module paths: 53 domain tests, syntax, five simulation smokes, real browser collision/save/telegraph smoke).
- New versioned RNG stream factory based on existing Mulberry32 generator. Game accepts optional explicit uint32 seed and cosmetic seed (default randomized session seed), exposes world seed and gameplay stream states. World generation, encounter composition/spawn variation, combat proc/damage/AI/aim, loot/placement/crafting/salvage and cosmetic VFX/text are independently seeded. Main chest reward also uses loot stream; existing G.R remains loot alias. Replaced random comparator affix selection with Fisher–Yates; intended uniform permutations, not a balance retune.
- Added stream/shuffle regression and game fixture repeated 30 times with same gameplay seed and differing cosmetic seeds, comparing encounter composition, stats, damage/kills, loot contents and placement, and gameplay stream state. Existing Echo RNG mock adapted to inject combat stream instead of patching global Math.random. Local executor offline; new code not yet tested; require domain expected 55 tests, syntax, five simulations and Chromium CI green.
- Limits: session seed/state not persisted and no user-facing replay export yet. Renderer/audio may draw their own random cosmetic effects; gameplay fixture intentionally ignores global item allocation IDs and visual fields. Actual world layout determinism and fixed-tick input event replay/digest (including player/world/AI/projectiles/status/reward) still require F-07b; no cross-browser determinism or anti-cheat claims. Existing item IDs and save schema are untouched. No deploy.

## Checkpoint 11 — Phase 0: fixed-input diagnostic replay and pure world layout (F-07b)

- Baseline: main `2a5b8d9cefafd4b1b90d46abd587b64309152886` (PR #12 merged; run 51918256327 domain 55/55, five simulation smokes and live browser passed). Local executor restored; synchronized the source-only workspace from that exact main; 55/55 baseline tests passed after syncing save.js.
- Extracted existing Grid, noise and seeded layout builder into a DOM/Three-independent module. Production World.build uses the same layout/fallback path; Grid remains re-exported for compatibility. Game supports optional worldFactory dependency only for isolated fixtures. No generation algorithm or asset changes. Browser test checks actual rendered world's layout digest equals pure builder for its seed.
- Added versioned bounded diagnostic tape runner, 60Hz steps, ordered movement/cast/auto/flask/travel/revive/rush inputs; validates all event metadata before advancing, refuses live UI/save-connected Game or seed mismatch. Canonical snapshot covers normalized profile, actor identity/actions/status, layout/chests, combat/loot RNG, wave/team/core, shots/areas, gameplay callback queue and path cache digest. Explicitly tagged stochastic cosmetic-only delayed callbacks to omit from digest; inventory IDs normalized without mutating saves.
- Local verification: 59/59 domain tests pass including 30 repeated four-second runs with real crypt layout, real Game combat/loot, different cosmetic seeds and changed-input divergence; deterministic layouts across six zones for chosen seed; siege two-run wave/allies/economy fixture; malformed tape/live-save guard. All JS syntax checks and five 10-tier numerical sim smokes passed. Browser smoke not run locally (source-only workspace, assets not present); require both remote CI jobs green before merge.
- Limits: diagnostic replay is not a player-facing export, live frame scheduler or persisted replay format. Caller must initialize identical profile/world/setup; supported input subset excludes pointer/UI/crafting/chest interactions and full siege commands. Callback closures are not serialized; normalized state comparison is a diagnostic, digest is non-cryptographic. World equality tested for selected seeds, not the 1000-seed reachability target; no cross-runtime FP guarantees. Fixed live timestep and render-FPS parity remain T-01; replay never touches production saves. No production deploy.

## Checkpoint 12 — Phase 0: reward provenance and inventory conservation (F-09)

- Baseline: main `c60a3e71c48042db7481b93fe16c6f9f60846c57` (PR #13 merged; run 51919034320 domain 59/59, syntax, five simulation smokes and actual browser layout parity/save/telegraph/collision all passed).
- Four new failing domain fixtures on baseline reproduced missing summon/kill source validation, unowned item transactions and duplicate stack insertion. Source review also found equipped item could be assigned to second ring slot by stale calls; salvage accepted negative/fractional and equipped-last-copy counts; direct reward calls could emit loot before or repeatedly after death.
- Runtime reward source marks normal/wave/boss/wave-boss/summon at spawn, attaches source/zone/tier/instance and entity/wave/chest identity to ground rewards; wave/siege clear and chest drops tagged explicitly. Kill already has live-target guard; reward now requires current dead entity and claims once. Per-instance drop-ID set blocks repeated gear/gem emission even after merge, plus inventory/socket/ground identity checks. Chest callbacks require current chest membership. Existing loot pickup checks current ground membership.
- Deliberate balance change: actual king summons give the previous 30% XP only; no soul, essence, gear/gems/currency drops, on-kill heal/mana, flask charge or siege gold. Kill counts still count summoned creatures; regular/wave/boss loot tables unchanged. README documents change. Reduced summon sustain/farming is intended; measure XP/min and boss difficulty later rather than assume exploit eliminated.
- Equip requires bag ownership and eligible slot; reject stale/already-equipped aliases, crafting unknown currency and unowned items, upgrading unowned items, invalid salvage counts or consuming final equipped copy. Put is idempotent for current owned object. Valid equip/craft-split/salvage/upgrades preserve copy/currency deltas and unique IDs; no change to merging semantics or save schema. Replay digest records emitted-ID count, not globally allocated IDs.
- Local verification: 66/66 domain tests pass (7 added, including actual king summon telegraph, wave clear once, stale ground/already-merged item, equip/craft/salvage/save roundtrip and no-mutation rejected commands). All JS syntax checks and five 10-tier simulation smoke runs passed. Source-only workspace: browser not run locally; require both remote jobs before merge. No deployment.
- Limits: in-memory drop ID set grows per active world, resets on map enter; source metadata not persisted or an authoritative event log. Currency drop identity comes from guarded source and ground membership, not item IDs. No transactional rollback on storage failure beyond existing save recovery, full randomized inventory fuzz, material recipe/loot table balancing, reward-per-minute telemetry or cross-reload world-state exactly-once guarantee; B-08/E-04 handle those. No retroactive edits to existing saves. Optional source policy for future summons must use explicit tag.

## Checkpoint 13 — Phase 0: strict browser controls smoke (F-08/F-06)

- Baseline main `4e23407040b75d5dcf8173c03d47cd7bc74538ab` (PR #14 merged; main CI 51919904848 succeeded: 66 domain tests, syntax, five simulations, actual browser save smoke).
- Legacy click assertions/page errors/caught scenarios and bot exceptions/missed goals now set nonzero exit status. Server/browser cleanup runs in finally; grave-only bot mode no longer runs the full plan first. Legacy scripts remain exploratory and are not claimed passing.
- Added bounded actual Chromium test: desktop keyboard motion/release, inventory pause/equip/close, skill upgrade/save/reload; 390x844 mobile Chromium emulation joystick motion/release/cancel, auto toggle, touch skill upgrade/save/reload, horizontal viewport check. Test hero placed in a clear section of the actual camp layout; seeded fixture gear from real item generator. No production changes.
- Executor interruption prevented prior draft push; confirmed branch remained at main before rebuilding. Local test results unavailable. Require syntax/domain/sim and both browser steps green before merge; emulation is not a real mobile device test.
- Next: historical v1–6 migration fixtures, reproducible dependency lock and evidence-based G0 acceptance checklist. Full click/bot suite, real mobile devices and live fixed timestep remain unverified.

## Checkpoint 14 — Phase 0: historical save regressions (F-06)

- Baseline main `26bfdb3ea0f765af1bf2cc1f0660c9d5ac3f2961` (PR #15 merged; CI run 51971827878 both jobs succeeded: syntax, 66 domain tests, five simulation smokes, real save browser and desktop/mobile emulated controls). Executor back online, source-only workspace synced; baseline 66/66 passed locally.
- Five dedicated migration regression cases added: v2–v4 use historical repository click fixture shapes; v5–v6 are explicit synthetic examples, not archived player saves. Existing v1 historical case and synthetic v1–v6 matrix remain.
- Tests cover repeated migration determinism; preservation of profile counters, soul, currency and tier; v2 stack/equip merges; v3 removed skills/support refunds; v4 essence conversion; v5–v6 preservation; point budget; byte-identical legacy storage after v7 write; valid roundtrip and unchanged autosave. No production code changes or actual user saves touched.
- Local verification: 71/71 domain tests, all JS syntax checks, five 10-tier numerical simulation smokes passed. Browser not run locally (source-only assets absent); require both CI jobs green prior to merge. No production deploy. Actual archived saves beyond repo fixtures remain unavailable; real device testing not performed.

## Checkpoint 15 — Phase 0: reproducible browser dependencies and G0 acceptance review (F-08)

- Baseline main `a2276e7d657cb526ec684585f929de0f508dd483` (PR #16 merged; run 51987395167 domain 71/71, syntax, five simulations, both actual Chromium gates passed).
- Generated package-lock.json using npm 11.21.3 / Node 24.24.0 from the exact unchanged package.json. Local `npm ci --ignore-scripts --no-audit --no-fund` succeeded; `npx playwright --version` returned 1.56.1. Registry integrity values produced by npm, not hand-written. CI now uses npm ci rather than unlocked installation; no dependency version or game change. Local browser suite not run (source-only assets).
- Added docs/G0_ACCEPTANCE.md mapping F-01–09 to verified evidence, partial gates, and next work. G0 stays OPEN: measured dummy/baseline metrics, migration report, asset presence, residual exploratory checks remain. No production deploy; exact Node patch and real devices not verified.
- Require both CI jobs green before merge.

## Checkpoint 16 — Phase 0: asset gate (F-01/F-08)

- Baseline main `2027d1b2d49f4778a783cf68718ac863886a79c0` (PR #17 merged; CI run 51997194928 success: locked clean install, 71 domain tests, syntax, five simulations and both browser smokes).
- Added offline tools/check-assets.mjs: reads five champion file names from CHAMPS, validates GLB magic/version/chunk lengths/mesh+animation metadata; validates required monster/prop JSON mesh keys and nonempty packed fields. Required props include explicit existing generator vocabulary, direct chest variants plus actual layout sampling across six zones and three seeds. CI runs asset gate before domain tests, no asset regeneration or gameplay changes.
- Local 74/74 domain tests passed (3 new asset fixture checks) and tool syntax passed. Source-only local checkout lacks original binary/packed assets; remote main tree confirms all seven asset files present, CI must run on actual checkout before merge. This is structural coverage, not visual quality, exhaustive seed coverage or full GLTF conformance. No production deploy.
- Updated G0 acceptance, package scripts, and CI. Require actual asset gate and both CI jobs success before merge.

## Checkpoint 17 — G0 measurements, migration and browser verification

- PR #18 merged at 100d614. Run 52005903037 passed both jobs including actual packed assets.
- Added controlled basic/Echo benchmark with 10 cases, JSON baseline and independent duels. Largest equal-cast damage deviation 0.992%. Added before/after legacy reports, import confirmation summary, exported-byte reimport test and missing page error listeners. No save schema, balance or asset changes.
- Local 77/77 tests and syntax passed. See docs/G0_ACCEPTANCE.md for scope. Real assets/browser require remote CI. No production deploy.

## Checkpoint 18 — G1 input, clock and cast phases

PR #19 merged at 364f57a. Both jobs passed in [52006496328](https://github.com/quyenanh198/Vinh-han/actions/runs/52006496328), closing scoped G0. See docs/G0_ACCEPTANCE.md for evidence and limitations.

- C-01/T-01. Step simulation at 60 Hz, cap catch-up at six steps, drop backlog on pause/travel. Active skills trigger once per press with a 120 ms simulation-time buffer and aim snapshot. Basic attack stays continuous. Manual input overrides approach. Avoid active damage telegraphs while approaching.
- C-02/03 partial. Shared cast IDs and phase events, 42% release, recovery and cancellation. Costs commit at start. Block melee and several area effects through walls. No interpolation, dodge refund or full enemy AoE audit yet.
- Local node --test tests/*.test.mjs passed 87/87 including 30/60/120 simulated render rates, wall and telegraph regressions. Browser smoke adds quick press checks. Verify PR jobs before merging. No physical device claims.

## Checkpoint 19 — Ice prototype

PR #20 merged at fe8e27d, both jobs passed in run 52007011747. Batch work on combat/class-prototypes with one PR at the end per user preference. Ice basic hits refresh target marks for 4s, capped at five. Orbit brightens on last marked target. Nova consumes five for +50% direct and 25% base splash within 2.5 plus radius, blocked by walls. Local targeted test passed, including hard wall, expiry and repeated Nova. Provisional tuning. Boss stagger and physical mobile validation pending.

## Checkpoint 20 — Warrior and combat cues

Shield release opens 150 ms perfect block for one live source in a 120° frontal arc. Perfect costs 15/100, enables one +50% basic hit within 2s. Normal block costs 25 for 60% mitigation. Recharge 20/s outside shield. Source-less hazards bypass guard. HUD shows guard, riposte and Ice charge. Local 90/90 tests pass. Prototype needs touch, boss and balance validation.

## Checkpoint 21 — Camp practice

Camp → Chỉ số → Bia tập. Simulate basic attacks against one stationary target using a cloned profile and fixed seed. Report 15/30/60s DPS, opening damage, direct/secondary totals, attacks, hits and crits. Local suite 91/91 includes five classes, three seeds, repeatability and unchanged live state. Browser checks now exercise 15s report. Pending final batch CI. Does not simulate manual rotation, moving groups or real devices.

## Checkpoint 22 — Wall checks

Work started while #21 runs. Hard walls stop hostile melee, landing damage, hostile blasts, fire spread and ground storm placement. Low scenery remains passable for attacks. Targeted Grid regression passed. Branch based on #21 head, compare against merged main before opening PR.

## Checkpoint 23 — Boss break

Boss freeze and stun now build stagger. Ice shatter adds 40%, Warrior riposte adds 35%. At threshold cancel pending owned attacks and telegraphs for a 3s opening, with 12s immunity afterward. HUD shows build-up and timers. Preserve fire explosions. Local 93/93 passed, including previous telegraph cancellation and new duration/recovery boundaries. Balance and mobile readability remain provisional.

## Checkpoint 24 — Brute phase warning

Show quake count on windup. At 50% HP there are four impacts, below 50% there are seven. New test checks the boundary, one second telegraph and cancellation of visible and scheduled attacks in both phases. Local syntax and 94/94 tests passed.

## Checkpoint 25 — C-08 effect quality

PR #21 merged at add80a0. Main CI 52015807549 passed both jobs. Checkpoints 19–24 all landed in #21. Continue on combat/visual-feedback, one PR at batch end.
Help now offers auto, low, medium and high. Low skips bloom and orbit trails, caps pixel ratio at 1 and scales burst and shard counts to 35% rounded up. Reduced motion disables trails. Warnings and gameplay stay independent. Two local preset tests and syntax passed. Browser selection and reload checks pending CI. No physical hardware measurements.

## Checkpoint 26 — C-08 impact cues

Warrior displays a 120° arc using simulation facing. Color distinguishes perfect, normal and exhausted guard. Parry, riposte and Ice shatter emit distinct visual and sound effects at resolution. Reduced motion avoids guard scaling. Local syntax and 97/97 tests passed. Tests check single event emission and failed guard, not rendered frame latency or actual audio output.

## Checkpoint 27 — C-09 controlled drill

Branch combat/timing-drills builds on PR #22 at 12b0db4. See docs/G1_COMBAT_DRILL.md. Local 98/98 passed with 18 simulations across three seeds. In the controlled front-hit scenario, pressing 500/250/50 ms early results in 8.952/0/22.381 damage taken. No balance changes based on simulated timing alone.

## Checkpoint 28 — C-05 five-orb spacing

Reproduced projected overlap at zoom 11 frame 0. Five orbs now share a regular angular spacing with slight vertical motion. Trails, touch and projectile origins use the same revised path. Other orb counts unchanged. Local 99/99 passed, including projected core separation at four camera distances over 600 frames each. This is geometry only, not actual hardware FPS, hero occlusion or rendered accessibility. Browser probe checks five instances on low with no orbit trail indices.

## Checkpoint 29 — C-08/C-09 frame timing

PRs #22 and #23 are merged. Main d7117c8 passed CI 52040063302. In Cách chơi → Hiện tốc độ khung, monitor uncapped RAF intervals, average FPS, p95 frame and simulation tick milliseconds, and intervals over 250 ms. Windows independently keep the last 600 frames and ticks. Pause gaps are excluded. Changing preset or zone resets samples. No network or save writes. Local syntax and 101/101 tests passed. Browser smoke checks meter output in low mode.

## Checkpoint 30 — C-08/C-09 danger zone visibility

PR #24 merged at f553169, CI 52045206223 passed. The old 40-ring pool could overwrite a live warning. Render dt also diverged from simulation during stalls. Warnings now own their slots, render above decorative rings, follow simulation time and release before impact. Temporary overflow meshes are disposed on scene clear. If all slots are warnings, skip decorative rings. No damage or save changes.

Local syntax and 102/102 passed. A failing regression before the fix now verifies sync and release ordering. Browser smoke exercises 45 simultaneous warnings plus 60 cosmetic requests, stale tokens, slot reuse and cleanup. This checks renderer state, not pixel visibility on hardware.

## Checkpoint 31 — C-09 local performance capture

PR #25 merged at d86eb4e, main CI 52051652098 passed. Cách chơi now exports a local JSON trace and can clear meter samples independently of saves. Frame and tick histories have separate 600-sample windows. Tick cost is paired with live mob count after the step, including offscreen mobs. Crowded p95 is null without qualifying samples. See docs/G1_DEVICE_CHECK.md. Local syntax and 104/104 tests passed. Browser controls smoke exercises download, JSON parsing and reset on desktop and emulated mobile. No physical device evidence yet.

## Checkpoint 32 — C-08 active spell animation

PR #26 merged at a724823. Active Cast now samples elapsed simulation time instead of advancing a second clock. The existing 42% gameplay release triggers a single hand cue on the first rendered live frame in recovery. Successful casts clear any preceding basic swing. Damage timing, saves and assets unchanged. Local syntax and 105/105 tests passed including 30/60/120 Hz simulation. Browser controls checks repeated poses, a skipped interval and return to basic playback on the ice model. Clip timing alone does not validate authored hand contact or device readability.

## Checkpoint 33 — C-09 queued skill timing

PR #27 merged at f5b5040. The optional local FPS trace now includes queueToCastMs and summary.queueToCast. Measures accepted manual active skills from queue to start, including cooldown wait. Identity matching ignores replacements, rejects and pauses. No timestamps or request fields are exported. No gameplay timing, save or asset changes. Node 24 syntax and 107/107 tests passed locally. Chromium controls test checks one measurement per keyboard press or emulated tap.

## Checkpoint 34 — C-08 class animation coverage

PR #28 merged at 7ffa630. Extended the browser mixer probe from Ice to all five loaded models. Checks repeated release time, finite hand or fallback root position, skipped frames and resumed basic playback. Local syntax passed. This does not measure visual contact or prove device readability.

## Checkpoint 35 — G2 B-01 combat rules

Reproduced Ice calculations changing after selecting Fire. All five profiles now resolve combat rules from immutable champion and six-slot skill definitions. Game mechanics, DPS, sockets and support checks use the profile. The active UI still owns presentation labels, tints and gear names. Local Node 24 passed 109/109 including all 25 ordered class pairs and nested immutability. Save format and model files unchanged.

## Checkpoint 36 — B-01 đồ rơi theo nhân vật

Nhánh `g2/claude-engineering`, từ main a3c0b8f. Tái hiện: save Chiến Sĩ nhận Trượng Than khi màn hình đang chọn Pháp Sư Lửa. Giờ quái, trùm, rương, Đồng Vô Tận và Thủ thành đều lấy nhân vật của save. Kiểm 25 cặp, seed cố định: nội dung, chỉ số và số lần rút ngẫu nhiên giống nhau, chỉ tên vũ khí khác. Đồ đã lưu không đổi tên.

## Checkpoint 37 — B-02 đến B-08

Tài nguyên cho Lửa, Cung, Đấu Sĩ, mười chuyên môn, ba bộ lưu cho mỗi nhân vật, xác suất đồ hiếm luôn cộng đủ 1, chỉ số chịu đòn, đúc lại một dòng, giữ đồ, dọn túi. Trùm vùng thứ sáu liên tiếp không ra đồ độc nhất thì chắc chắn ra một món chưa có. Bảng luật: [CLASS_RESOURCES](docs/CLASS_RESOURCES.md). Trường mới trong save (`mast`, `loads`, `mods`, `runs`, `pity`, `filt`, `fav`) đều tuỳ chọn, số schema giữ 7. Đã thử bản main mở save mới, chơi rồi trả lại, không mất gì (`npm run rollback`).

## Checkpoint 38 — E-01 đến E-10

Kiểm 12 seed mỗi vùng: trùm, cổng, rương, bầy quái và ba đường thủ thành đều tới được. Tối đa 6 quái cận chiến và 4 quái tầm xa thường cùng ra đòn một lúc. Ba vai trò quái mới dùng model cũ. Trùm đổi giai đoạn và có lúc hở. Gục trước trùm thì đứng dậy gần đó. Thử thách bản đồ, ơn sau đợt 5, 10, 15, thắng ở đợt 20 rồi đi tiếp nếu muốn. Bot tìm ra lỗi cung thủ quái đứng xa bắn mãi làm trận kẹt vô hạn; giờ sau 30 giây quái sót đi thẳng tới lửa. Số đo: [BALANCE](docs/BALANCE.md).

**Thay đổi cân bằng cần chủ dự án biết:** đồng đội thủ thành không còn mạnh theo đồ của người chơi, vàng rơi ít hơn, đồ hiếm trở lên rơi ít hơn ở giai đoạn đầu (bậc 3 hạ quái chậm hơn khoảng 60% trong `sim.mjs`, từ bậc 40 gần như cũ).

## Checkpoint 39 — U-01 đến U-10

Vùng an toàn cho tai thỏ, nút cảm ứng tối thiểu 44 px ở nút chính, đã soát tự động chồng nút và ra ngoài màn ở 360×800, 390×844, 844×390, 820×1180, 1440×900. Có giảm chuyển động, viền cảnh báo đậm, chữ thay âm thanh, chữ lớn, âm lượng, hướng dẫn 8 bước, thuật ngữ. Chuỗi mới nằm trong `text.js`; chuỗi cũ chưa chuyển, chưa có tiếng Anh. Chưa có bộ trộn âm riêng từng nhóm.

## Checkpoint 40 — T-03 đến T-10

Đo trước: bước luật p95 1,1 ms với 220 quái, nên không thêm chỉ mục hay kho đối tượng. three.js nằm trong repo, đúng bản 0.188.0 trang đang dùng, `check:assets` so mã băm. Tải dọc 21,1 xuống 8,4 MB. Bài ngâm 20 lần đổi vùng và 45 phút thủ thành không tăng tài nguyên. Chưa làm: T-08 offline (tuỳ chọn), quay lui trên Cloudflare thật, máy thật.

## Checkpoint 41 — C-08 ảnh gốc

`node tools/art-source.mjs` chụp lại được toàn bộ. Cả năm model có xương `handR` thật, không model nào dùng điểm dự phòng. Game không có nền tối; bộ bóng dáng dùng tuyết và cát, nền tối ChatGPT tự đặt. Ảnh từ Chrome trên Mac, không phải điện thoại.

**Bước sau:** ChatGPT giao A-00 đến A-03. Claude ghép ở nhánh riêng rồi thử lại toàn bộ. Chủ dự án yêu cầu **chưa merge PR này trước khi có hình và thử xong**. G1 vẫn mở: thiếu máy.

## Checkpoint 42 — Ghép đồ họa và dựng lại model

**Đã kiểm hàng giao:** 33/33 PNG khớp mã trong `art/SOURCES.md`.

**Model mới, dựng bằng Blender theo tranh:** năm nhân vật theo A-00 (`blender/hero.py`, `champions.py`), ba trùm theo A-06 (`blender/bosses.py`), 14 cảnh vật theo A-06 (`blender/props.py`). `blender/sdf.py` tạo khối bằng hàm khoảng cách rồi trộn mềm, nên vai, khuỷu, gối liền mặt và trọng số xương đổi dần, không còn ống xuyên nhau. Màu nằm ở đỉnh, nhân vật không còn dùng ảnh. Bộ xương, ba clip và `handR` giữ nguyên. Năm file nhân vật từ 14,6 xuống khoảng 6,1 MB.

**Trùm có hình riêng:** trường `body` của quái chỉ chọn hình vẽ. `k` vẫn quyết định luật, nên sát thương, tầm, thời gian báo đòn và tốc độ không đổi. Trùm Kẻ Săn Đuổi và Kẻ Phá Thành dùng hình Kẻ Đào Mộ.

**Hình từ ChatGPT:** `tools/pack-art.py` cắt 13 lớp A-01, A-02 và 33 hình A-04, A-07, A-08 thành hai tấm WebP, tổng khoảng 300 KB. Cầu, quầng, đuôi, dấu, vết nứt, mảnh băng, bốn trạng thái khiên, icon tài nguyên, chân dung và vai trò trong Giữ thành, icon hướng dẫn. Mức Thấp và giảm chuyển động chỉ giữ lõi, dấu và vết nứt.

**Phiếu sửa C-08:** V01, V02, V03, V04, V05, V06 đã sửa, ảnh ở [art/after](art/after), bảng ở [C08_REVIEW](art/C08_REVIEW.md).

**Chưa làm:** giao diện nền xanh đậm của A-04, A-05, A-08 (mới là mẫu phẳng, chưa có lớp rời), A-09, thử trên điện thoại thật. `blender/mage.py`, `champ.py`, `finish.py`, `ref.py`, `textures.py`, `vfx.py` là bộ dựng nhân vật cũ, không còn dùng và thiếu ảnh tham chiếu `out/ref.webp` nên không chạy được; chưa xóa.

## Mỹ thuật sau #39 · Kiểm tra lại trước phát hành

[So sánh model](art/redesign/lineup.png) · Hàng trên từ 791607f, hàng dưới là bản mới. Ảnh dựng trực giao từ vị trí và màu đỉnh của GLB, ánh sáng kiểm tra chung, chưa phải ảnh game. Đây là bản chỉnh từ chính tài sản của dự án.

- Năm GLB dùng bộ xương và clip gốc. Thêm mặt cắt tinh thể và huy hiệu vào nhóm kim loại sẵn có. Bốn lớp đội mũ chuyển sang khuôn mặt tối, mắt màu. Đấu sĩ giữ nét mặt và có giáp tay viền vàng. Không thay tầm đánh, va chạm hay dữ liệu nhân vật.
- Chỉ đổi phần CSS trong game/index.html. Sảnh dùng hàng chân dung trong ui.webp. HUD, thanh tài nguyên, viền kỹ năng, bình và tiêu đề dùng men lam. Phần đọc thông số giữ nền sáng theo màu độ hiếm. Khung cao tối đa 520 px đưa thông báo về cạnh màn hình và hiện hai dòng sự kiện gần nhất.
- Đã chạy 145 test, kiểm tra tài sản, nạp 5 GLB bằng Three.js đi kèm. Đối chiếu 24 xương gồm handR và ba clip. Kiểm tra chỉ số đỉnh và tọa độ sau biến dạng tại 0%, 9%, 42%, 82% từng clip. Không thêm vật liệu hay texture tải ngoài.
- Chờ đối chiếu hình thật từ trình duyệt sau ghép. Kiểm tra vai Băng khi chạy, mũ Lửa khi cúi, tầm nhìn quanh nút di chuyển, chữ dài, mất màu khi hồi chiêu và năm cầu dưới HUD. Máy soạn không có Chromium chạy được. CI điều khiển không xác nhận thẩm mỹ hay hiệu năng điện thoại. Không deploy. Có thể khôi phục 5 GLB và phần style từ 791607f mà không cần đổi save.

## Animation nhân vật · Bản 01

Nguồn [5 model đã giao ở #40](https://github.com/quyenanh198/Vinh-han/pull/40). Chỉ thay dữ liệu hoạt họa của [Băng](game/mage.glb), [Lửa](game/fire.glb), [Cung thủ](game/archer.glb), [Chiến sĩ](game/warrior.glb), [Đấu sĩ](game/brawler.glb). Giữ hình học, màu, vật liệu, 24 xương, điểm handR và tọa độ gốc. Phục hồi bằng năm GLB từ a2ae55a. Không sửa code, save hay cấu hình.

| Clip | Thời lượng gốc | Hướng chuyển động |
|---|---|---|
| Idle | 3 s | Nhịp thở, chuyển trọng tâm, tay và vạt áo hồi nhẹ |
| Run | 2/3 s | Chạy tại chỗ, chân trụ và chân vung luân phiên. Giữ hướng kiếm, cung và khiên khi chạy |
| Cast | 1,2 s | Lấy đà, đặt khóa phát ở 0,504 s (42%), giữ ngắn rồi thu tay. Thời lượng thực trong game theo kỹ năng |
| Hit | 0,45 s | Giật thân, hạ gối và hồi về thế đứng. Clip dự phòng trong GLB, chưa nối sự kiện nhận đòn |

Băng mở hai tay từ ngực. Lửa xoay vai đẩy tay phải. Cung thủ đưa cung trái lên và kéo tay phải về sau. Chiến sĩ giơ kiếm rồi chém chéo. Đấu sĩ chuyển hông tung đấm. Không tạo thêm đạn hay sửa thời điểm sát thương. Cung dùng lưới hiện có, dây cung không có xương riêng.

**Kiểm tra bản dựng ngoài game.** Nạp bằng Three.js đi kèm. Đối chiếu byte phần hình học và khung xương, kiểm tra 20 clip, khóa đầu cuối, giá trị hữu hạn và mốc phát. Dựng thử góc trước và nghiêng. Kiểm tra đỉnh thấp nhất ở 30 mẫu/giây trên từng clip sau khi chỉnh cổ tay cầm cung. Khi pha Idle với Run trong bản xem riêng ở 60 fps có lúc đế giày thấp hơn sàn tối đa 0,036 đơn vị. Cần kiểm tra chuyển trạng thái trên nền thật. Chưa nghiệm thu điện thoại hoặc khớp hiệu ứng tại runtime.

## Pháp Sư Băng dựng bằng code three.js

`game/ice-hero.js` sinh toàn bộ nhân vật theo `art/A-00/v01/heroes.png`: hình, hoa văn, khuôn mặt, 24 xương, Idle, Run, Cast. Công cụ chung ở `game/shape.js`. Không dùng GLB, ảnh hay Blender. Tên xương và clip như cũ, mốc phát vẫn 42%. Khoảng 42.600 tam giác, 3 vật liệu, 51 KB mã nguồn. Dựng khoảng 0,4 giây trên máy thử, 1,4 đến 2 giây khi giả lập CPU chậm 4 đến 6 lần; chưa đo điện thoại thật.

Không còn khuôn mặt tối của #40 và clip Hit dự phòng của #41 cho nhân vật này. `game/mage.glb` còn trong repo nhưng game không tải nữa. Quay lại bản cũ: bỏ nhánh `id === 'ice'` trong hàm `model` của `game/main.js`.
