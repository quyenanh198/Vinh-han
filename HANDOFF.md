# Vĩnh Hàn — Implementation handoff

## Current objective and resume protocol

Implement the scoped solo PvE core roadmap [TOP_TIER_ROADMAP.md](docs/TOP_TIER_ROADMAP.md) (G0–G5), using [GAMEPLAY_AUDIT.md](docs/GAMEPLAY_AUDIT.md) as the baseline. The goal is ongoing; optional online/MMO/marketplace, production deployment, and destructive migrations are not in the approved core scope.

At each continuation: read this file and the relevant roadmap section, fetch/verify the latest main SHA, inspect any new user changes, reproduce the next issue with a focused test, implement the narrow fix, run relevant tests and compare regressions. Update this handoff in the same commit as each checkpoint, commit/push via branch and PR, merge only verified changes with no known failing checks. Never force-push or rewrite main. Record tests not run, external blockers and the exact next task. Keep previous completed milestones below. If a checkpoint is interrupted, verify remote state before retrying.

## Checkpoint 01 — Phase 0: socket invariants and headless tests (F-01 partial, F-02, F-08 initial)

- Baseline: main `4f467a5cade8e933042e94f3b64bd565473e4ab3`.
- A01 reproduced: reset from basic rank 5 to 1 kept the third gem's crit effect (17% vs 5%), and direct socket calls accepted invalid indices or threw on unknown skill.
- Added authoritative socket capacity by saved champion and learned skill/rank. Game rejects invalid slot/unknown skill/unowned gem; stats ignore locked sockets; reset, migration and version-six load return excess gems to the bag without charging or duplicating copies. UI uses the same capacity. Existing unlocked gems and ranks retained. Warrior/Brawler damaging blink remains eligible.
- Added `npm test` with Node 24 native test runner; browser-only audio/world imports are stubbed in the test, actual Game/rule code executes. First baseline records fresh life/basic orb values for all champions. Node 24 is needed for the test-only module hooks.
- Added `.github/workflows/check.yml` for syntax, domain tests and all five 10-tier numerical smoke runs; no dependency installation needed for this initial gate. Remote Actions results must be checked if the GitHub app permits workflow publication.
- Verification: initial 5/7 tests failed at baseline; final 8/8 passed. Syntax check: all game/*.js, root *.mjs and tests/*.mjs passed. `node sim.mjs 10 <champ>` completed for all five. Browser/WebGL, full 100-tier, full save corruption and UI interaction not run. Prior clone hit a certificate error; source files were read via GitHub connector and exact blob hashes verified, no TLS bypass.
- Decisions: normalize overflow without bumping v6 or changing balance. This is a narrow recovery for known valid gem saves, not a full validation of malformed saves. No gameplay content added or production deployment.

## Next checkpoint (highest priority)

1. F-03/A02/A07: reproduce Echo DPS and DoT tail failures with real headless Game. Fix the estimator and DoT flush semantics; preserve intended cast/echo behavior and test unique echo separately. Cover storm duration/cooldown overlap as a separate verified task if needed. Do not claim exact real combat DPS from a numerical formula.
2. F-04/A03: design tier point ledger/catch-up policy after reviewing earned/paid, bossDown and save migration. Preserve existing earned/spent budget; avoid inventing historical clears. Test out-of-order tiers and respec.
3. F-06/A04: versioned save validation and recovery, backups, future-version handling, export/import. Add fixtures v1–v6 and fault-injection tests before changing save writes.
4. F-05/A06/A08: world lifecycle focus/cast/pending callbacks and telegraph ownership; F-07 deterministic RNG/replay and F-09 reward source tags.
5. F-08 remaining: verify actual GitHub Actions, add lockfile/pinned browser integration when dependency access permits; existing click/bot scripts log failures without nonzero exit, correct that before relying on them. No browser claims until tested.
6. G0 gate only after all required correctness/save checks pass; then G1 Ice/Warrior combat slice. See roadmap for later gates.

## Open constraints

- Do not use localStorage as authoritative online leaderboard data.
- Keep dependencies/assets and existing static Cloudflare deployment unless a measured constraint requires change.
- User requested automatic continuation via active goal, handoff per checkpoint and commits/pushes. No restart of goal or premature completion; future turns should resume from repository, not stale chat or scratch.
