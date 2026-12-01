# KARANG API — Keeper of the Last Lighthouse (v2: The Beam)

A make.fun `best-survival-game` entry. You are the last Keeper of a dying
volcanic island. Gather by day, build by dusk, survive the night — 3 biomes,
11 resources, 14 craftables, 8 threats. Survive 7 days and the light holds.

## What's new in v2 — the Beam is your weapon

In v1 the lighthouse was decoration. In v2 its lamp is a weapon you aim:

- **Hold RMB** — the beam sweeps toward your cursor at 120°/s. Release it and
  it auto-sweeps at 40°/s. **← / →** rotate it without a mouse. **F** feeds the
  flame: burn 1 Emberwood for +20% charge (5 s cooldown).
- **REVEAL** — Night Wraiths and Cinder Bats are invisible in the dark (only
  red eyes show) and spears can't touch them ("TOO DARK TO HIT"). The cone
  reveals them in full: "WRAITH REVEALED!".
- **DAMAGE + REPEL** — Tier 1 Candle Beam: 6 dmg/s, repel 60 px/s, cone 14°.
  Tier 2 Ember Beam: 12 dmg/s, repel 120 px/s, cone 20°, lock 3 s → STAGGERED
  (flees 4 s). Tier 3 Dawn Beam: 25 dmg/s, repel 200 px/s, cone 26°, lock 3 s
  → BANISHED (Wraith dies instantly, +50), plus Scorched Ground (5 dmg/s).
- **CHARGE 0–100%** — aiming drains 10%/s, auto-sweep 5%/s. Daylight refills
  +4%/s. At 0% the beam dies and only flickers until it recharges to 15%.
  Emberwood burned for charge is Emberwood not spent on walls — burn vs build.
- **HUD** — a 4th bar (BEAM), a tier line ("TIER 2 · EMBER BEAM · 12 DMG/S ·
  REPEL 120 px/s · CONE 20°"), a live next-upgrade progress line, and a beam
  mode readout ("BEAM: MANUAL AIM (RMB)"). The map screen shows beam kills,
  banished count and damage dealt, plus the 520 px beam-range circle.

## The game (kept from v1)

- **3 biomes**: Ash Shore (driftwood, stone, fish), Emberwood (burning trees,
  berries, fibre, wolves), Sulfur Crater (iron, sulfur, Ember Shards, heat).
- **11 resources, 14 craftables**: campfire, axe, spear, torch, rod, cooked
  fish, berry meal, bandage, wall, trap, rain catcher, lantern, + Ember Beam
  and Dawn Beam upgrades.
- **8 threats**: 5 creatures (Ash Wolf, Cinder Bat, Magma Crab, Night Wraith,
  Ember Imp) + 3 hazards (Ash Storm, Searing Heat, Hunger).
- **Day cycle**: 135 s (75 day / 15 dusk / 45 night), clock from 06:00.
  Hunger, thirst, heat, storms, traps, lantern light — all the v1 trade-offs
  (raw berries poison, running costs hunger, the Crater cooks you) still hold.
- **End screen**: per-day log, how you fell, one strategy line, totals
  including BEAM DAMAGE and BANISHED.

## Controls

WASD move · mouse + click attack · hold RMB aim the Beam · ←/→ rotate Beam ·
F feed the flame · E gather / drink · C craft (14 recipes) · Q eat · M map +
bestiary · Shift run · X sound.

## Run it

```sh
# from this repo root, any static server over game/:
python3 -m http.server 8080 --directory game
# open http://localhost:8080
```

Screenshot scenes (deterministic states, real renders, no editing):
`?shot=beam` (cover — the Beam sweeps at night), `?shot=day`,
`?shot=map`, `?shot=end`.

## Files

- `game/src/config.js` — every number in one place, including the BEAM table.
- `game/src/beam.js` — the Beam: aim, charge, reveal, damage, repel, lock.
- `game/src/main.js` — loop, state machine, day log, game over, scoring.
- `game/src/render.js` — canvas: ground, creatures, Keeper, Beam cone, night.
- `game/src/hud.js` — DOM: bars, inventory, banners, crafting, map, end screen.
- `game/src/threats.js` — creatures, spawn director, hidden-in-dark, stagger.
- `game/src/crafting.js` — 14 recipes and affordability.
- `game/src/world.js` · `player.js` · `gather.js` · `building.js` ·
  `input.js` · `audio.js` · `shots.js` — island, Keeper, nodes, buildings,
  input (RMB aim, arrow rotate), WebAudio bleeps, screenshot scenes.
- `main.ts` — copies `game/` + `screenshots/` to `/output`, writes
  `dossier.json` (vendored `vendor/makefun-game.ts`).

Vanilla canvas 2D, no libraries, no network requests, no cookies.

## Verification (builder session, 1 Dec 2026 ~21:35–22:40 WIB)

Served over local HTTP (`python3 -m http.server 8080` in `game/`), never
`file://`. Headless Chromium shell, CDP-driven (see `/tmp/shot.mjs`,
`/tmp/beamtest.mjs` — the drivers, not part of the entry).

- 0 console errors on `?shot=beam|day|map|end`, the title page, and the
  interactive playtest.
- Beam (stationary-wraith probe): both wraiths hidden before aim
  (`revealed: false`); 3 s RMB on Wraith 1 → HP 80 → 62 (3 ticks × 6 dmg,
  Tier 1), `revealed: true`, beam damage stat 18, charge 50 → 20 (10%/s
  aiming); feed in the live playtest showed "NIGHT WRAITH REVEALED!" and
  Wraith 2 stayed hidden. Spear on a hidden wraith → "TOO DARK TO HIT —
  AIM THE BEAM (RMB) TO REVEAL IT".
- Live playtest: start → night → RMB aim (mode manual, charge 80 → 53 in
  2.5 s) → release (auto-sweep, 49) → F feed (50 → 68, Emberwood 2 → 1) →
  craft Ember Beam (tier 1 → 2, crafted 1).
- One real bug found and fixed in testing: a beam that was off at night had
  its charge clamped to 15% by the dead-beam revive path (`beam.js`,
  `updateBeam`). Fixed so the 15% clamp applies only while recharging from
  dead; re-verified (charge 80 → 53 in 2.5 s of aiming).
- `node main.ts` run twice: `dossier.json` byte-identical both times
  (sha256 `3b175d68531bc24f0da8058b759f0966af9c08c2c91077d9087aa3a1aff82e33`,
  658,605 bytes). Gate grep: zero `http:`/`https:`/`eval`/`new Function`/
  service worker/cookie in `game/`; `game/` 15 files, 115,538 bytes.
- Screenshots: 4 real renders, 1280×720 JPEG q80, each ≤ 256 KiB
  (1-beam-sweep 102,810 B; 2-day-gather 101,867 B; 3-biome-map 110,317 B;
  4-survived 88,918 B).
- Screen recording: `evidence/gameplay.mp4` (~5 s, 2 fps) — real frames of
  the running game (beam cover, live night play, day, map, end screen).
  Full test log: `evidence/test-log.md`.
