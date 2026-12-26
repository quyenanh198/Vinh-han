# G0 — Foundation acceptance / nghiệm thu

Status: **OPEN** (not a release approval). Scope: solo PvE, original assets and existing static hosting; no deployment or destructive migrations. Baseline `a2276e7d657cb526ec684585f929de0f508dd483` (PR #16; PR CI run [51987395167](https://github.com/quyenanh198/Vinh-han/actions/runs/51987395167)). Domain 71/71, JS syntax, five 10-tier simulations, both Chromium smoke steps succeeded. This is evidence, not a percentage-complete estimate.

## Ticket evidence and gaps

| Ticket | Status | Test evidence / remaining work |
|---|---|---|
| F-01 | Partial | Actual Game headless fixtures for five champions, golden starter HP/orbs, syntax and five sim smokes; baseline CSV/JSON with TTK/EHP/resource/reward/death metrics still needed. Asset gate added in checkpoint 16; awaiting actual asset CI. |
| F-02 | Verified | Socket cap, locked socket stat exclusion, respec returns gems, ownership and conservation regression (PR #3; subsequent CI). |
| F-03 | Partial | Expected Echo, controlled cast repeats, periodic/tail DoT, estimated DPS corrections (PR #4). Need measured controlled dummy expected/actual damage with <5% tolerance across chosen cases, separate resource-limited measurement from nominal tooltip. |
| F-04 | Verified | Out-of-order/duplicate tiers, legacy reserve, respec, XP/wave point budget, actual entered tier; sim asserts conservation (PR #5). Legacy uncertainty intentionally retained. |
| F-05 | Verified for scoped regressions | Instance/target/cast invalidation, telegraph interrupt, committed effect policy, swept wall and movement tests (PR #9–11). Ground AoE LOS and integration with full cast state machine remain G1. |
| F-06 | Partial | v1–v4 repository fixture shapes plus v5–v6 synthetic, v7 envelope, unchanged raw legacy, quota/retry, export/import, backup/quarantine/future protection; PR #6–8, #16. Missing explicit migration report with item/upgrade/currency/XP/tier before/after; add read-only diagnostics and report coverage. Actual player archives unavailable (do not treat synthetic as real). |
| F-07 | Verified for diagnostic replay | Named RNG streams, 30 repeated real-layout fixed-tick input replays, changed-input divergence and seeded world parity (PR #12–13). Live frame-rate scheduler parity and broad seed reachability remain T-01/E-01, not claimed by G0 diagnostic. |
| F-08 | Verified lock; partial exploratory | Strict assertions, two bounded actual Chromium suites and CI (PR #15). Generated lockfile via npm 11.21.3 / Node 24.24.0, npm ci verified locally; CI switched to npm ci (PR #17, run 51997194928 green). Node 24 major pinned, exact patch not pinned. Full exploratory click/bot/fps suites and nightly browser matrix not verified; inspect legacy stale assertions and missing failures before treating them as gates. |
| F-09 | Verified for scoped regressions | Source normal/summon/wave/boss, summon reward restriction, one-time kill/wave, item/currency conservation tests (PR #14). Reward rates and transactional economy tuning remain G2/G3. |

## Gate closure checklist

- [x] Socket rank 5→1 returns excess gem; invalid socket/ownership fail safely.
- [x] Inventory and tier point conservation, stale instance input/target and interrupt regressions.
- [x] Last partial DoT damage flush and expected Echo accounting.
- [x] 30 repeated diagnostic fixed-step input runs match gameplay digest.
- [x] Historical fixture migration successful; legacy raw bytes preserved; invalid/future/quota/recovery/roundtrip tested.
- [x] Actual browser save status, recovery, import/export, desktop and emulated mobile controls.
- [ ] Controlled dummy measured damage accuracy + baseline metric export (F-01/F-03).
- [ ] Explicit before/after migration report (F-06), no destructive restore or schema change.
- [x] Locked clean install CI green (PR #17).
- [ ] Verify new actual packed-asset validation CI (checkpoint 16; local fixture tests green).
- [ ] Review residual exploratory runner false-green/stale checks; document what is not gated.
- [ ] Record final G0 review evidence from main and distinguish G1/T-01/E-01 dependencies.

No real-device FPS or cross-runtime deterministic replay claim. CI success is not production deployment. Branch protection is owner configuration, not changed here. IndexedDB is deferred until demonstrated need, as permitted by roadmap. Full 100-tier simulations, hardware measurements, and nightly browser matrix remain later verification; do not present 10-tier smoke as balance proof.

## Next execution order

1. Verify packed-asset CI (lockfile CI already green). 
2. Add measurement harness with versioned JSON/CSV output and explicit units/conditions. Controlled damage test should fail if accounting regresses.
3. Add safe migration diagnostics and fixture assertions; avoid exposing user save data to network.
4. Review gates again; close G0 only when mandatory evidence is green. Then G1 Ice/Warrior, input and fixed timestep.
