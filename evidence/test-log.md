# EVIDENCE — Karang Api v2 local test log

Builder session, 1 Dec 2026 ~21:35–22:40 WIB. Served over local HTTP
(`python3 -m http.server 8080` in `game/`), never `file://`. Browser:
headless Chromium shell (`chromium_headless_shell-1255`), CDP-driven
(drivers `/tmp/shot.mjs` + `/tmp/beamtest.mjs`).

## Console errors

- `?shot=beam|day|map|end` + plain title page + interactive playtest:
  **0 console lines** on every page.

## Beam verification (focused probe, stationary wraiths, `/tmp/beamtest.mjs`)

| Check | Result |
|---|---|
| Both wraiths hidden before aim | `revealed: false` / `false` — only red eyes + "?" |
| Hold RMB on Wraith 1 for 3 s (Tier 1) | HP 80 → 62 (3 ticks × 6 dmg), `revealed: true`, beam damage stat 18, charge 50 → 20 (10%/s aiming) |
| Feed text during aim | `NIGHT WRAITH REVEALED!` |
| Wraith 2 (outside cone) | stayed `revealed: false` the whole time |
| Spear attack on hidden Wraith 2 | banner `TOO DARK TO HIT — AIM THE BEAM (RMB) TO REVEAL IT` |

## Interactive playtest (CDP, real key/mouse events, `/tmp/shot.mjs playtest`)

| Action | Result |
|---|---|
| Click "LIGHT THE LAMP — PLAY" | screen `title` → `play`, beam day mode, charge 100 |
| Night (time 100), hold RMB 2.5 s | mode `manual`, charge 80 → 53, beam turned to cursor (angle −0.79) |
| Release RMB | mode `auto` (auto-sweep), charge 49 |
| F with 2 Emberwood, charge 50 | charge → 68, Emberwood 2 → 1 |
| Craft Ember Beam (4 Shard + 3 Iron + 2 Driftwood) | tier 1 → 2, crafted 1, banner `CRAFTED EMBER BEAM — 12 DMG/S · CONE 20°` |

## Screenshots (real renders from the game code, `?shot=` states)

| File | Size | Content |
|---|---|---|
| `1-beam-sweep.jpg` (cover) | 102,810 B | Night 3 01:12, cone sweeping down-right, Wraith REVEALED + `-12`, 2nd Wraith only red eyes + `?`, Ash Wolf at cone edge, `BEAM 78%`, `TIER 2 · EMBER BEAM · 12 DMG/S`, `BEAM: MANUAL AIM (RMB)`, `NEXT: DAWN BEAM — 4/6 Shard · 2/4 Iron · 1/2 Sulfur · 0/1 Feather`, `WRAITH REVEALED!` / `THE BEAM IS YOUR WEAPON` |
| `2-day-gather.jpg` | 101,867 B | Day 2 14:32 Emberwood, HUD full, BEAM 100% + `CHARGED 100% — READY FOR NIGHT`, `TIER 1 · CANDLE BEAM · 6 DMG/S`, `GATHERED EMBERWOOD +2`, Ash Wolf + Cinder Bat, campfire + wall + trap, ember-glow ground tiles |
| `3-biome-map.jpg` | 110,317 B | `3 BIOMES · 14 CRAFTABLES · 8 THREATS`, `BEAM: TIER 2 EMBER BEAM · 12 DMG/S · KILLS 7 · BANISHED 3 · DAMAGE DEALT 1,240`, minimap with 520 px beam-range circle, bestiary 8 threats (Bat drops Cinder Feather; Wraith: "Invisible in the dark — the Beam reveals it"), `SEARING HEAT −1 HP/s` |
| `4-survived.jpg` | 88,918 B | `THE LIGHT FADES — SURVIVED 6 DAYS · FELL ON DAY 7`, per-day log incl. `DAY 5: banished 2 Wraiths with the Ember Beam` and `DAY 6: beam ran dry at 02:40 — no Emberwood left to feed`, `HOW YOU FELL: Night Wraith — beam charge 0%, no light within 12m`, strategy `feed the flame before Night 3 — 1 Emberwood = +20% beam`, `GATHERED 86 · CRAFTED 14 · SLAIN 19 · NIGHTS 6 · BEAM DAMAGE 1,240 · BANISHED 4 · SCORE 1111` |

All 1280×720 JPEG q80, each ≤ 256 KiB. No post-editing.

## Bugs found by testing (fixed, re-verified)

1. **Dead-beam revive clamped a healthy charge to 15%** (`beam.js`,
   `updateBeam`): a beam that was merely off at night had its charge
   forced to `min(15, charge)` the first night frame, so it died after
   ~1.5 s of aiming. Fixed: the 15% clamp applies only while recharging
   from dead (charge < 15%). Re-verified: charge 80 → 53 in 2.5 s aiming.
2. Cover composition: first render put the revealed Wraith at the top-right
   screen edge and the Wolf half off-screen. Re-aimed the cone down-right
   (angle +0.5) and moved Wraith 1 / Wolf inside the frame; re-rendered
   and checked visually.
3. Day HUD tier line wrapped over two lines and collided with the
   next-upgrade line. Shortened the daylight tier line (drops REPEL/CONE
   while the beam is off); re-rendered and checked.

## Dossier / gates

- `MAKEFUN_OUTPUT_DIR=out node main.ts` run twice: `dossier.json`
  byte-identical both times (sha256
  `3b175d68531bc24f0da8058b759f0966af9c08c2c91077d9087aa3a1aff82e33`,
  658,605 bytes). No refusal from `buildDossier`.
- `grep -rE "https?:|eval\(|new Function|serviceWorker|document.cookie"`
  in `game/`: nothing.
- `game/`: 15 files, 115,538 bytes total, 0 symlinks; `index.html`
  13,228 bytes (cap 1 MiB). `vendor/makefun-game.ts` byte-identical to the
  kit (sha256 `dc671875…`).
- Kit CLI `check` on the bundle: see SUBMISSION.md (coordinator step
  after bundling).

## Screen recording

`evidence/gameplay.mp4` — 6 s, 2 fps, 369 KB: real frames of the running
game (beam cover, live night play, day, map, end screen). A frame sequence
rather than a 60 fps capture because the headless shell has no display to
record from; the frames still show the live game responding to input.
