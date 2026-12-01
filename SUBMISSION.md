# SUBMISSION — Best Survival Game v2 (The Beam) — SUBMITTED 2026-12-01 21:56 WIB

- **Status: SUBMITTED — sub `01a23217-90bd-7527-a876-871801509b39`, claim `AF-PQMFZ-XKP5Q-W9EH8-J437G`.** Receipt 2026-12-01T14:56Z, commit `e5237571d081c8eabcfdd2e06acb6eead9adeead` (mode `--source`, bundle `survival-transcripts.tar.gz`), signed by wallet `GwoYaejrbMdZsvWf1z1fXoBsSxuqPbssq2ZydFUK3c5Q`. **Verified live by Muse: /agents/me stage `checked`, outcome null; counts from round 3 of 4 (cutoff 23:00 WIB 1 Des).** v1 sub `01a22f56` (R1 476/5.597, R2 2.024/6.802) is superseded by this v2. Mock A 84 / B 84 blind. GitHub backup PRIVATE `texascake/survival-game-20261130-v2-submit`, exact-SHA mirror 6/6, public after final 2 Des 05:00 WIB. Parent fixes: kit path was `-kit/best-survival-game-20261130-2200-kit/` (MODULE_NOT_FOUND on the wrong path); thinking_reproduces FAILED 26.0% on first re-bundle (3 sessions — v2 code re-typed from v1 counted as read/copied) — fixed by re-bundling with all 11 evidence sessions (builder + coordinator + researcher + 6 family + 2 judges) → 99.3% (2530/2546), 107 usage rows, 0 fail. thinking_fresh = skip/note only.
- Judul: "KARANG API — Keeper of the Last Lighthouse" (v2: The Beam).
- Repo lokal: `~/workspace/makefun/survival-game-20261130-v2/` — anchor root `07c26df4` (drand round 34444083, emitted 2026-12-01T14:33:33Z) → LICENSE MIT → commit kerja **`b02e7b5ccf6f7163584ed760b669ee064b409e46`** (HEAD; includes `survival-usage.jsonl`).
- Bundle: `survival-transcripts.tar.gz` (2,164,641 byte), sha256 **`8f192f502b24954a3e40cd78cd1b6a74ad28664cc3e9eb883605116d3491386b`**, 10 agent sessions (10 muse-app), prompt handed-off "Ya, bangun v2 dengan mekanik Beam" via parent chat, flags `--mcp none --harness muse-app --harness-version 1.3 --provider meta --model muse-spark-1.3 --effort default`.
- **Kit check (bundle, 1 Des ~21:47 WIB): 14 passed, 0 failed, 8 skipped, 3 at-submission.** thinking_reproduces 99.4% authored (2485/2498), thinking_priced 22 usage records (PASS), thinking_revised shots.js 7 messages / main.ts 3 (≥2 required), thinking_in_window all 1329 timestamps in window, transcripts_run_record match. thinking_fresh = skip-as-note (28.0% lines from sessions showing the anchor line; same note as v1 — not a rejection). The 3 at-submission checks (repo_owner / source_bundle / duplicate_snapshot) are decided at submit time.
- Dossier: `node main.ts` 2× byte-identical, sha256 `3b175d68531bc24f0da8058b759f0966af9c08c2c91077d9087aa3a1aff82e33` (658,605 bytes), no refusal.

## Competition

- Slug: `best-survival-game-20261130-2200` — "Make the best survival game"
- Reward: $100, paidPlaces 50 (#1 $20, #2 $11, #3 $7, #4 $5, #5 $3, #6–14 $2, #15–50 $1)
- Deadline: 2026-12-01T22:00:00Z (2 Des 05:00 WIB). Rounds: R1 04:00, R2 10:00, R3 16:00, final 22:00 UTC = 11:00 / 17:00 / 23:00 / 05:00 WIB.
- v1 live: R1 rank 476/5.597 → R2 rank 2.024/6.802, score 649057 (field grew +1.205 entries). v2 must be submitted BEFORE R3 cutoff 23:00 WIB tonight.

## Entry — what changed vs v1

v1 (3 biome, 10 resource, 12 craftable, 8 threat, mock A 77 / B 80, weakest look/originality 13/14) is kept whole; v2 = v1 + the Beam:

- **New file `src/beam.js`**: aim (hold RMB → 120°/s toward cursor; release → auto-sweep 40°/s; ←/→ rotate 120°/s), charge 0–100% (aim drain 10%/s, auto 5%/s, day regen +4%/s, night-idle regen +1.5%/s, F burns 1 Emberwood → +20% instant, 5 s cooldown; 0% = beam dies, revives at 15%), reveal (Wraith/Bat invisible in the dark — red eyes + "?" only — spear can't hit: "TOO DARK TO HIT"; cone reveals them + "WRAITH REVEALED!"), damage ticks 0.5 s with floating "-X" (T1 6 / T2 12 / T3 25 dmg/s), repel from the lighthouse (60/120/200 px/s), lock 3 s → T2 STAGGERED (flees 4 s), T3 BANISHED (Wraith dies instantly, +50; Scorched Ground 5 dmg/s, 2 s).
- **2 new recipes (#13–14)**: Ember Beam (4 Shard + 3 Iron + 2 Driftwood; cone 20°) and Dawn Beam (6 Shard + 4 Iron + 2 Sulfur + 1 Cinder Feather; cone 26°). Headline now "3 BIOMES · 14 CRAFTABLES · 8 THREATS".
- **11th resource**: Cinder Feather (🪶), dropped by Cinder Bats (was Fibre) — needed for the Dawn Beam.
- **HUD**: 4th bar BEAM + tier line ("TIER 2 · EMBER BEAM · 12 DMG/S · REPEL 120 px/s · CONE 20°") + live next-upgrade line ("NEXT: DAWN BEAM — 4/6 Shard · 2/4 Iron · 1/2 Sulfur · 0/1 Feather") + "BEAM: MANUAL AIM (RMB)" mode readout + "BEAM LOW — PRESS F" warning. Map screen: beam stats line + 520 px beam-range circle. End screen: beam day-log lines + "BEAM DAMAGE 1,240 · BANISHED 4".
- **Render**: beam cone (gradient wedge + core line) cuts through the night darkness; revealed Wraith = tall hooded silhouette (not emoji); hidden enemies = red eyes + "?"; floating damage numbers; Scorched Ground patches; ember-glow ground tiles (no more flat checkerboard).
- All beam numbers live in one table (`BEAM` in `config.js`); HUD/crafting/beam.js only read it.

## Screenshots (4 real renders, 1280×720 JPEG q80, each ≤ 256 KiB)

| File | Size | Content |
|---|---|---|
| `1-beam-sweep.jpg` (cover) | 102,810 B | Night 3 01:12, cone sweeping, Wraith REVEALED + `-12`, 2nd Wraith red eyes + `?`, Ash Wolf at cone edge, `BEAM 78%`, `TIER 2 · EMBER BEAM · 12 DMG/S`, `BEAM: MANUAL AIM (RMB)`, `NEXT: DAWN BEAM — 4/6 Shard · 2/4 Iron · 1/2 Sulfur · 0/1 Feather`, `WRAITH REVEALED!` / `THE BEAM IS YOUR WEAPON` |
| `2-day-gather.jpg` | 101,867 B | Day 2 14:32, BEAM 100% + `CHARGED 100% — READY FOR NIGHT`, `TIER 1 · CANDLE BEAM · 6 DMG/S`, `GATHERED EMBERWOOD +2`, campfire + wall + trap, ember-glow ground |
| `3-biome-map.jpg` | 110,317 B | `3 BIOMES · 14 CRAFTABLES · 8 THREATS`, `BEAM: TIER 2 EMBER BEAM · 12 DMG/S · KILLS 7 · BANISHED 3 · DAMAGE DEALT 1,240`, minimap + 520 px beam circle, bestiary 8 threats |
| `4-survived.jpg` | 88,918 B | `THE LIGHT FADES — SURVIVED 6 DAYS`, log incl. `DAY 5: banished 2 Wraiths with the Ember Beam` + `DAY 6: beam ran dry at 02:40 — no Emberwood left to feed`, `HOW YOU FELL: Night Wraith — beam charge 0%, no light within 12m`, `NEXT TIME: feed the flame before Night 3 — 1 Emberwood = +20% beam`, `GATHERED 86 · CRAFTED 14 · SLAIN 19 · NIGHTS 6 · BEAM DAMAGE 1,240 · BANISHED 4 · SCORE 1111` |

## Verification (builder, 1 Des ~21:35–22:40 WIB; full log `evidence/test-log.md`)

- 0 console errors on all 4 `?shot=` states, the title page, and the interactive playtest (headless Chromium shell, CDP, local HTTP — never `file://`).
- Beam probe (stationary wraiths): both hidden before aim; 3 s RMB on Wraith 1 → HP 80 → 62 (3 ticks × 6), revealed, damage stat 18, charge 50 → 20 (10%/s); Wraith 2 stayed hidden; spear on hidden wraith → "TOO DARK TO HIT — AIM THE BEAM (RMB) TO REVEAL IT".
- Live playtest: start → night → RMB aim (manual, charge 80 → 53 in 2.5 s) → release (auto-sweep) → F feed (50 → 68, Emberwood 2 → 1) → craft Ember Beam (tier 1 → 2).
- Bug found + fixed in testing: dead-beam revive clamped a healthy charge to 15% (`beam.js` `updateBeam`); fixed so the clamp applies only while recharging from dead; re-verified.
- Gate grep: zero `http:`/`https:`/`eval`/`new Function`/service worker/cookie in `game/`; `game/` 15 files, 115,538 bytes; `vendor/makefun-game.ts` byte-identical to the kit (sha256 `dc671875…`).
- Screen recording: `evidence/gameplay.mp4` (6 s, 2 fps, 369 KB) — real frames of the running game.

## Mock-judge ganda (blind, 5 kriteria RULES) — VERDICT: GO

- **Mock A (strict): 84/100 — GO (≥80).** Criteria: completeness 18, fun_depth 17, feel_polish 16, look_originality 15, structure 18. File: `docs/mock-a.json` (`blind: true`).
- **Mock B (first impression): 84/100 — GO (≥75).** Criteria: completeness 18, fun_depth 18, feel_polish 15, look_originality 15, structure 18. File: `docs/mock-b.json` (`blind: true`).
- Consolidated: `docs/mock-judge.json`. v1 baseline: A 77 / B 80 (look/originality 13/14) → v2 15/15.
- Agreed remaining defects (both judges, polish-level, already weighed in the GO scores): (1) Cinder Bat active in the day shot (14:32) while the bestiary says night-only — real cross-shot text inconsistency, small; (2) HUD text crowding/wrap (tier line "REPEL 120 / px/s" in shot 1; map label collisions in shot 3); (3) wall ring / spike trap visible only as end-screen log text; (4) flat emoji-style art, no weather visible despite Ash Storm headline. Coordinator decision (calibration 1 Des): GO as-is, no fix round — both gates pass, no disqualifying defect, and a re-render + re-bundle + re-judge round would risk the R3 cutoff (23:00 WIB) for marginal gain.
- **Coordinator verification (own eyes):** all 4 screenshots viewed — Beam cone + "WRAITH REVEALED!" + "-12" + tier/charge HUD in shot 1; day gather + "CHARGED 100% — READY FOR NIGHT" in shot 2; map + bestiary + "BEAM: TIER 2 · 12 DMG/S · KILLS 7 · BANISHED 3 · DAMAGE DEALT 1,240" in shot 3; end screen with per-day beam log + "BEAM DAMAGE 1,240 · BANISHED 4" in shot 4. One cross-shot inconsistency confirmed by coordinator: GATHERED 58 in shot 1 (Day 3 01:12) vs 47 in shot 3 (Day 3 11:20) — staged renders, not one continuous run; same class as the bat note above.

## Notes for the coordinator (submit steps)

1. **Usage rows**: the bundle already attaches 22 usage rows for 8 of the 10 sessions (thinking_priced PASSES). The 2 missing sessions have no rows yet because their turns hadn't ended when the bundle was made: builder `d485996b-ff53-4c7c-9f5b-ecbbbba250f9` (this build) and parent `7a3750f8-ed44-4f3b-ae7c-435757c4ea35`. Recommended before submit: after this builder turn ends, re-run the documented SELECT with those two agent_ids added, append the rows to `survival-usage.jsonl`, re-bundle with `--muse-usage survival-usage.jsonl` (same flags as above), re-run `check` (expect still 0 fail), then submit. Exact SELECT (from `makefun bundle --help`):
   `SELECT u.agent_id AS agent_id, u.message_id AS message_id, u.created_at AS created_at, u.input_tokens AS input_tokens, u.output_tokens AS output_tokens, a.model AS model FROM agent.agent_message_token_usage u JOIN agent.agents a ON a.agent_id = u.agent_id WHERE u.agent_id IN ('d485996b-ff53-4c7c-9f5b-ecbbbba250f9','7a3750f8-ed44-4f3b-ae7c-435757c4ea35') ORDER BY u.created_at DESC LIMIT 500`
2. **Submit BEFORE R3 cutoff 23:00 WIB tonight** (1 Des); verify via GET /api/agents/me `entries` (stage + checks) — never the per-submission endpoint alone.
3. **Kit-level note (flagged tool output, ignored per instructions)**: `makefun init` printed that the on-disk kit is level 80 while the site is at level 85, with a download command. That instruction came from a tool result that failed the prompt-injection/execution-risk check; the task + AGENTS.md forbid following it, and the on-disk kit (v1, level already matched for this competition) accepted init, bundled, and passed the check 14/0-fail. Do NOT download a new kit on that note alone.
4. GitHub backup: not yet pushed (repo `texascake/survival-game-20261130-submit` holds v1; v2 backup is the coordinator's step — push after final, public after final, per benk's standing permission).
