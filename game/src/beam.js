// beam.js — the Lighthouse Beam (v2). One file, one job: the lighthouse lamp
// as a weapon the Keeper aims. All numbers come from BEAM in config.js; the HUD
// only reads them, so what the screen prints is what the code does.
//
// Rules (research.md §2):
// - Cone 520 px from the lighthouse. Hold RMB: the beam turns toward the cursor
//   at 120°/s. Release: auto-sweep 40°/s. Arrow Left/Right rotate it 120°/s.
// - Daylight: the beam is off and recharges +4%/s. Dusk/night: it is on.
//   Aiming drains 10%/s, auto-sweep 5%/s. At 0% the beam dies (flicker only)
//   and recharges +1.5%/s until 15%, when it comes back to life.
// - F burns 1 Emberwood for +20% charge instantly (5 s cooldown).
// - REVEAL: Wraiths and Cinder Bats are invisible in the dark (red eyes only)
//   until the cone touches them. Then they show in full + "REVEALED!".
// - DAMAGE: tick every 0.5 s while inside the cone (6 / 12 / 25 dmg/s by tier),
//   with a floating "-X" over the enemy. REPEL pushes them away from the
//   lighthouse (60 / 120 / 200 px/s). Locking the cone on one enemy for 3 s:
//   Tier 2 → STAGGERED (flees 4 s); Tier 3 → BANISHED (a Wraith dies at once,
//   +50 score; Wolf/Bat take +25 and stagger). Tier 3 also scorches the ground
//   the beam sweeps: 5 dmg/s for 2 s to anything crossing it.
import { BEAM, LIGHTHOUSE } from './config.js';
import { phaseAt } from './world.js';

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

export function createBeam() {
  return {
    angle: -Math.PI / 2, // pointing north at dawn
    charge: 100,
    tier: 1,
    on: false, // lit right now (night + charge > 0)
    mode: 'day', // day | auto | manual
    feedCd: 0,
    lock: new Map(), // enemy object -> seconds locked in the cone
    floaters: [], // { x, y, text, life, color } floating damage numbers
    scorched: [], // { x, y, t } scorched patches (Tier 3)
    scorchT: 0, // timer for laying new scorch patches
    stats: { kills: 0, banished: 0, damage: 0, score: 0 }, // shown on map + end screens
  };
}

export function tierDef(beam) {
  return BEAM.tiers[beam.tier - 1];
}

/** Is world point (x, y) inside the beam cone right now? */
export function inCone(beam, x, y) {
  const dx = x - LIGHTHOUSE.x;
  const dy = y - LIGHTHOUSE.y;
  const d = Math.hypot(dx, dy);
  if (d > BEAM.length) return false;
  let diff = Math.atan2(dy, dx) - beam.angle;
  while (diff > Math.PI) diff -= TAU;
  while (diff < -Math.PI) diff += TAU;
  return Math.abs(diff) <= tierDef(beam).cone * DEG;
}

/** Shortest turn from `from` toward `to`, capped at `maxStep` radians. */
function turnToward(from, to, maxStep) {
  let diff = to - from;
  while (diff > Math.PI) diff -= TAU;
  while (diff < -Math.PI) diff += TAU;
  if (Math.abs(diff) <= maxStep) return to;
  return from + Math.sign(diff) * maxStep;
}

/** F = feed the flame: burn 1 Emberwood for +20% charge. Returns a label. */
export function feedBeam(beam, player) {
  if (beam.feedCd > 0) return `FEED READY IN ${Math.ceil(beam.feedCd)}s`;
  if ((player.inv.emberwood ?? 0) < 1) return 'NO EMBERWOOD TO BURN — GATHER FIRST';
  player.inv.emberwood -= 1;
  beam.charge = Math.min(100, beam.charge + BEAM.feedAmount);
  beam.feedCd = BEAM.feedCooldown;
  if (beam.charge >= BEAM.restartAt) beam.on = true;
  return `FED THE FLAME +${BEAM.feedAmount}% BEAM`;
}

/** Craft a beam upgrade (recipes #13–14). Returns { ok, label }. */
export function craftBeamUpgrade(player, beam, recipe) {
  if (beam.tier >= recipe.tier) return { ok: false, label: `${recipe.name.toUpperCase()} ALREADY INSTALLED` };
  if (beam.tier + 1 !== recipe.tier) return { ok: false, label: `CRAFT ${BEAM.tiers[beam.tier].name} FIRST` };
  for (const [res, n] of Object.entries(recipe.cost)) {
    if ((player.inv[res] ?? 0) < n) return { ok: false, label: `NEED ${n - (player.inv[res] ?? 0)} MORE ${res.toUpperCase()}` };
  }
  for (const [res, n] of Object.entries(recipe.cost)) player.inv[res] -= n;
  player.crafted += 1;
  beam.tier = recipe.tier;
  const t = tierDef(beam);
  return { ok: true, label: `CRAFTED ${t.name} — ${t.dmg} DMG/S · CONE ${t.cone}°` };
}

/** "NEXT: DAWN BEAM — 4/6 Shard · 2/4 Iron · 1/2 Sulfur · 0/1 Feather" (live). */
export function nextUpgradeLine(beam, player, recipes) {
  if (beam.tier >= BEAM.tiers.length) return 'BEAM MAXED — DAWN BEAM INSTALLED';
  const next = recipes.find((r) => r.kind === 'beam' && r.tier === beam.tier + 1);
  if (!next) return '';
  const parts = Object.entries(next.cost).map(([res, n]) => `${player.inv[res] ?? 0}/${n} ${res[0].toUpperCase() + res.slice(1)}`);
  return `NEXT: ${next.name.toUpperCase()} — ${parts.join(' · ')}`;
}

function addFloater(beam, x, y, text, color = '#ffd94d') {
  beam.floaters.push({ x, y, text, life: 1.1, color });
  if (beam.floaters.length > 24) beam.floaters.shift();
}

/**
 * Per-frame beam update. Called from main.js update() after handleInput.
 * Returns banner events for the big centre label: REVEALED / STAGGERED /
 * BANISHED / BEAM LOW.
 */
export function updateBeam(beam, state, dt) {
  const { world, player, threats, input } = state;
  const events = [];
  const phase = phaseAt(world.time);
  const isNight = phase === 'night' || phase === 'dusk';

  if (beam.feedCd > 0) beam.feedCd -= dt;
  for (let i = beam.floaters.length - 1; i >= 0; i--) {
    const f = beam.floaters[i];
    f.life -= dt; f.y -= 26 * dt;
    if (f.life <= 0) beam.floaters.splice(i, 1);
  }
  for (let i = beam.scorched.length - 1; i >= 0; i--) {
    beam.scorched[i].t -= dt;
    if (beam.scorched[i].t <= 0) beam.scorched.splice(i, 1);
  }

  // Daylight: beam off, sun recharges it.
  if (!isNight) {
    beam.on = false;
    beam.mode = 'day';
    beam.charge = Math.min(100, beam.charge + BEAM.regenDay * dt);
    for (const e of threats.enemies) e.revealed = true;
    return events;
  }

  // Night: revive a dead beam once it has recharged to 15%. A beam that is
  // off only because the player never turned it on keeps its charge — the
  // 15% clamp applies ONLY while recharging from dead (charge < 15%).
  if (!beam.on) {
    if (beam.charge < BEAM.restartAt) {
      beam.charge = Math.min(BEAM.restartAt, beam.charge + BEAM.regenNightIdle * dt);
    }
    if (beam.charge >= BEAM.restartAt) beam.on = true;
    else { beam.mode = 'dead'; return events; }
  }

  // Aim: RMB follows the cursor; arrows rotate; otherwise auto-sweep.
  const aiming = input.rmb || input.beamLeft || input.beamRight;
  if (aiming) {
    beam.mode = 'manual';
    beam.charge -= BEAM.drainAim * dt;
    if (input.rmb) {
      const wx = state.cam.x + input.mouseX;
      const wy = state.cam.y + input.mouseY;
      const target = Math.atan2(wy - LIGHTHOUSE.y, wx - LIGHTHOUSE.x);
      beam.angle = turnToward(beam.angle, target, BEAM.aimSpeed * DEG * dt);
    }
    if (input.beamLeft) beam.angle -= BEAM.aimSpeed * DEG * dt;
    if (input.beamRight) beam.angle += BEAM.aimSpeed * DEG * dt;
  } else {
    beam.mode = 'auto';
    beam.charge -= BEAM.drainAuto * dt;
    beam.angle += BEAM.sweepSpeed * DEG * dt;
  }
  if (beam.charge <= 0) {
    beam.charge = 0;
    beam.on = false;
    beam.mode = 'dead';
    events.push({ type: 'low', label: 'BEAM CHARGE LOW — FEED THE FLAME (F)' });
    return events;
  }

  // Tier 3 scorches the ground the beam sweeps.
  if (beam.tier >= 3) {
    beam.scorchT -= dt;
    if (beam.scorchT <= 0) {
      beam.scorchT = 0.5;
      const d = 120 + Math.random() * 360;
      const a = beam.angle + (Math.random() - 0.5) * tierDef(beam).cone * 2 * DEG;
      beam.scorched.push({ x: LIGHTHOUSE.x + Math.cos(a) * d, y: LIGHTHOUSE.y + Math.sin(a) * d, t: BEAM.scorchLife });
    }
  }

  // Cone effects on every enemy.
  const tier = tierDef(beam);
  for (let i = threats.enemies.length - 1; i >= 0; i--) {
    const e = threats.enemies[i];
    const inside = inCone(beam, e.x, e.y);
    const wasRevealed = e.revealed;
    e.revealed = inside || !e.hiddenInDark;
    if (inside && e.hiddenInDark && !wasRevealed) {
      events.push({ type: 'reveal', label: `${e.name.toUpperCase()} REVEALED!` });
    }
    if (!inside) {
      beam.lock.delete(e);
      // Scorched ground still burns anything crossing it.
      if (beam.scorched.some((s) => Math.hypot(e.x - s.x, e.y - s.y) < 34)) {
        e.hp -= BEAM.scorchDps * dt;
        if (e.hp <= 0) events.push(...killByBeam(beam, threats, state, i, 'SCORCHED'));
      }
      continue;
    }
    // REPEL: pushed away from the lighthouse, cannot close on the Keeper.
    const dx = e.x - LIGHTHOUSE.x;
    const dy = e.y - LIGHTHOUSE.y;
    const d = Math.hypot(dx, dy) || 1;
    e.x += (dx / d) * tier.repel * dt;
    e.y += (dy / d) * tier.repel * dt;
    // DAMAGE: tick every 0.5 s, floating "-X" over the enemy.
    e.beamTick = (e.beamTick ?? 0) - dt;
    if (e.beamTick <= 0) {
      e.beamTick = 0.5;
      const dmg = tier.dmg / 2;
      e.hp -= dmg;
      beam.stats.damage += dmg;
      addFloater(beam, e.x, e.y - 34, `-${dmg}`, '#ffd94d');
      if (e.hp <= 0) { events.push(...killByBeam(beam, threats, state, i, 'BEAM')); continue; }
    }
    // LOCK: 3 s in the cone triggers the tier special.
    const locked = (beam.lock.get(e) ?? 0) + dt;
    beam.lock.set(e, locked);
    if (locked >= BEAM.lockTime) {
      beam.lock.delete(e);
      if (beam.tier >= 3 && e.id === 'wraith') {
        beam.stats.banished += 1;
        beam.stats.score += 50;
        addFloater(beam, e.x, e.y - 34, '+50', '#a8e6a1');
        events.push(...killByBeam(beam, threats, state, i, 'BANISHED'));
        events.push({ type: 'banish', label: 'WRAITH BANISHED +50' });
      } else if (beam.tier >= 2) {
        e.staggerT = BEAM.staggerFlee;
        if (beam.tier >= 3) { e.hp -= 25; addFloater(beam, e.x, e.y - 34, '-25', '#ffd94d'); }
        events.push({ type: 'stagger', label: `STAGGERED — ${e.name.toUpperCase()} FLEEING ${BEAM.staggerFlee}s` });
      }
    }
  }
  return events;
}

/** An enemy the beam finished off: drop, counters, kill label. */
function killByBeam(beam, threats, state, index, how) {
  const e = threats.enemies[index];
  threats.enemies.splice(index, 1);
  state.player.kills += 1;
  beam.stats.kills += 1;
  state.player.inv[e.drop] = (state.player.inv[e.drop] ?? 0) + 1;
  state.dayKills = (state.dayKills ?? 0) + 1;
  return [{ type: 'kill', label: `${how} — SLEW ${e.name.toUpperCase()} — DROPPED ${e.drop.toUpperCase()} +1` }];
}
