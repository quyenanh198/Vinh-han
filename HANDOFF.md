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
- Verification: five reproduced failures before fix; final 14/14 domain tests pass including actual cast scheduling, Storm ticks, both DoT tail fixtures and high-chill mark. All JS syntax checks pass; all five 10-tier numerical simulation smoke runs complete. Remote PR checks to be confirmed before merge. Browser/WebGL tests and actual combat benchmark not run.
- Decisions/risks: estimator is nominal sustained single-target damage, excludes mana starvation, target motion, mitigation, chains/splash, conditional effects and frame-boundary tick differences. Existing siege ally power uses basic DPS and gear recommendations use attack score, so their outputs may increase with Echo; reevaluate balance at G2/G3. Do not treat estimates as measured combat output. No save format change or deployment.

## Next checkpoint (highest priority)

1. Confirm checkpoint 02 PR CI and merge if pending; verify main SHA. F-03 done for nominal DPS and DoT tail; broader combat metrics remain G1/G2.
2. F-04/A03: design tier point ledger/catch-up policy after reviewing earned/paid, bossDown and save migration. Preserve existing earned/spent budget; avoid inventing historical clears. Test out-of-order tiers and respec.
3. F-06/A04: versioned save validation and recovery, backups, future-version handling, export/import. Add fixtures v1–v6 and fault-injection tests before changing save writes.
4. F-05/A06/A08: world lifecycle focus/cast/pending callbacks and telegraph ownership; F-07 deterministic RNG/replay and F-09 reward source tags.
5. F-08 remaining: verify actual GitHub Actions, add lockfile/pinned browser integration when dependency access permits; existing click/bot scripts log failures without nonzero exit, correct that before relying on them. No browser claims until tested.
6. G0 gate only after all required correctness/save checks pass; then G1 Ice/Warrior combat slice. See roadmap for later gates.

## Open constraints

- Do not use localStorage as authoritative online leaderboard data.
- Keep dependencies/assets and existing static Cloudflare deployment unless a measured constraint requires change.
- User requested automatic continuation via active goal, handoff per checkpoint and commits/pushes. No restart of goal or premature completion; future turns should resume from repository, not stale chat or scratch.
