# Vĩnh Hàn — Implementation handoff

## Current objective and resume protocol

Implement the scoped solo PvE core roadmap [TOP_TIER_ROADMAP.md](docs/TOP_TIER_ROADMAP.md) (G0–G5), using [GAMEPLAY_AUDIT.md](docs/GAMEPLAY_AUDIT.md) as the baseline. The goal is ongoing; optional online/MMO/marketplace, production deployment, and destructive migrations are not in the approved core scope.

At each continuation: read this file and the relevant roadmap section, fetch/verify the latest main SHA, inspect any new user changes, reproduce the next issue with a focused test, implement the narrow fix, run relevant tests and compare regressions. Update this handoff in the same commit as each checkpoint, commit/push via branch and PR, merge only verified changes with no known failing checks. Never force-push or rewrite main. Record tests not run, external blockers and the exact next task. Keep previous completed milestones below. If a checkpoint is interrupted, verify remote state before retrying.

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

## Next checkpoint (highest priority)

1. Confirm checkpoint 04 PR CI and merge if pending; verify main SHA.
2. F-06b/A04: integrate save repository into main.js load/choose/autosave. Never fall back to writable fresh if invalid/future/unavailable; provide clear blocked status and raw export, backup preview and explicit restore (preserve corrupt primary before replacing), import preview/confirm + size limit, last-known-good backup (do not overwrite on failure), and write debouncing/flush. Add testable adapter/recovery fault tests before activating writes. Keep legacy keys read-only, account for rollback divergence, validate actual browser behavior if assets available.
3. F-05/A06/A08: world lifecycle focus/cast/pending callbacks and telegraph ownership; F-07 deterministic RNG/replay and F-09 reward source tags.
4. F-08 remaining: verify actual GitHub Actions, add lockfile/pinned browser integration when dependency access permits; existing click/bot scripts log failures without nonzero exit, correct that before relying on them. No browser claims until tested.
5. G0 gate only after all required correctness/save checks pass; then G1 Ice/Warrior combat slice. See roadmap for later gates.

## Open constraints

- Do not use localStorage as authoritative online leaderboard data.
- Keep dependencies/assets and existing static Cloudflare deployment unless a measured constraint requires change.
- User requested automatic continuation via active goal, handoff per checkpoint and commits/pushes. No restart of goal or premature completion; future turns should resume from repository, not stale chat or scratch.
