# G0 — Foundation acceptance

Status **scoped checks passed**. PR #18 merged at 100d614, CI [52005903037](https://github.com/quyenanh198/Vinh-han/actions/runs/52005903037) passed real model/prop checks, domain, five 10-tier simulations, save and desktop/mobile Chromium smokes.

## Evidence

- F-01/F-03. Run `npm run --silent benchmark` for the [JSON baseline](baseline.json). 5 fresh champions × 2 loadouts × 300 basic casts. Seed 42, 60 Hz. Compare total damage for equal casts with flight and final DoT drained. Maximum absolute difference 0.992% with an enforced <5% limit. Wall-clock DPS, active skill throughput and other builds are outside that bound. See conditions in JSON for EHP, mana drill, duel times and deaths. All five level-one characters lost the stationary, unequipped, no-flask boss duel. No balance change inferred.
- F-02/04/05/07/09. See socket, point, lifecycle, seeded replay and reward fixtures in tests/socket.test.mjs. PR #18 verified the existing suite, including 30 repeated diagnostic runs. Live frame parity belongs to T-01.
- F-06. In-memory before/after reports for valid legacy profiles cover inventory copies, upgrades, XP, records and currencies. Import confirmation includes key deltas. Synthetic v5–6, historical repo shapes v1–4. No player archives. Chromium now explicitly reimports downloaded bytes after a different profile and verifies payload equality. Existing quota/retry, future, corrupt and backup cases remain.
- F-08. Locked CI install, required packed assets, strict domain, simulation and browser checks. Reviewed click and bot runners. Added missing page error handling for v2–4 and line scenarios. Broad click/bot/fps are exploratory, unrun here. Timing assumptions, synthetic profiles, direct game mutations and random AI mean those checks cannot establish balance or hardware performance. Mobile emulation only. Branch protection remains owner-managed.

PR #19 passed both jobs in [52006496328](https://github.com/quyenanh198/Vinh-han/actions/runs/52006496328) and merged at 364f57a. Keep device playtesting, wider seed sweeps and production deployment separate from this gate.
