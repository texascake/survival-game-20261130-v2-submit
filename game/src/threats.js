// threats.js — 5 creatures + 3 hazards: spawn tables, chase AI, bestiary data.
// One spawn director, driven by the day phase and the biome the player stands in.
// v2: Wraiths and Cinder Bats are hiddenInDark — invisible in the dark (red eyes
// only) until the Beam reveals them; spears cannot hit a hidden enemy
// ("TOO DARK TO HIT"). STAGGERED enemies flee for 4 s instead of chasing.
import { CREATURES, CREATURE_IDS, SPAWN } from './config.js';
import { biomeAtPx, makeRng, phaseAt } from './world.js';

export function createThreats(seed) {
  return {
    enemies: [],
    rng: makeRng(seed + 913),
    timers: { wolf: 0, bat: 0, wraith: 0, crab: 0, imp: 0 },
    stormHits: 0,
  };
}

function spawnEnemy(threats, id, x, y) {
  const def = CREATURES[id];
  threats.enemies.push({
    id, name: def.name, x, y,
    hp: def.hp, maxHp: def.hp, dmg: def.dmg, speed: def.speed,
    drop: def.drop, color: def.color, emoji: def.emoji,
    hiddenInDark: !!def.hiddenInDark, revealed: !def.hiddenInDark,
    hitT: 0, attackCd: 0, wander: threats.rng() * Math.PI * 2, bob: 0,
    beamTick: 0, staggerT: 0,
  });
}

/** Pick a spawn point just off-screen, inside the given biome band. */
function offscreenPoint(cam, biomeX0, biomeX1, rng) {
  const side = rng() < 0.5 ? -1 : 1;
  const x = Math.max(40, Math.min(3800, (side < 0 ? cam.x - 60 : cam.x + 1280 + 60) + (rng() - 0.5) * 200));
  const y = Math.max(40, Math.min(2120, cam.y + rng() * 720));
  const bx = Math.max(biomeX0, Math.min(biomeX1, x));
  return { x: bx, y };
}

/** The spawn director: dusk/night bring wolves and bats, night brings wraiths,
 *  the Crater always has crabs and imps. Returns names of what spawned. */
export function updateSpawns(threats, state, dt) {
  const { player, world } = state;
  const phase = phaseAt(world.time);
  const biome = biomeAtPx(player.x);
  const spawned = [];
  const trySpawn = (key, interval, id, x0, x1) => {
    threats.timers[key] -= dt;
    if (threats.timers[key] > 0) return;
    threats.timers[key] = interval * (0.8 + threats.rng() * 0.4);
    if (threats.enemies.length >= SPAWN.maxEnemies) return;
    const p = offscreenPoint(state.cam, x0, x1, threats.rng);
    spawnEnemy(threats, id, p.x, p.y);
    spawned.push(id);
  };
  if (phase === 'dusk') trySpawn('wolf', SPAWN.wolfDusk, 'wolf', 1300, 2600);
  if (phase === 'night') {
    trySpawn('wolf', SPAWN.wolfNight, 'wolf', 1300, 2600);
    trySpawn('bat', SPAWN.batNight, 'bat', 1200, 3800);
    trySpawn('wraith', SPAWN.wraithNight, 'wraith', 1000, 3800);
  }
  if (biome.id === 'crater') {
    trySpawn('crab', SPAWN.crabCrater, 'crab', 2600, 3800);
    trySpawn('imp', SPAWN.impCrater, 'imp', 2600, 3800);
  }
  // A lone wolf sometimes patrols the Emberwood even by day.
  if (phase === 'day' && biome.id === 'emberwood' && threats.rng() < dt * 0.02) {
    trySpawn('wolf', 1, 'wolf', 1300, 2600);
  }
  return spawned;
}

/** Enemy AI: chase the Keeper, flee lantern light (wraith), bite on contact.
 *  Walls block, traps hurt, campfire light slows wraiths. Returns events. */
export function updateEnemies(threats, state, dt) {
  const { player, buildings } = state;
  const events = [];
  const lantern = buildings.find((b) => b.type === 'lantern');
  const campfires = buildings.filter((b) => b.type === 'campfire');
  for (let i = threats.enemies.length - 1; i >= 0; i--) {
    const e = threats.enemies[i];
    e.bob += dt * 6;
    if (e.hitT > 0) e.hitT -= dt;
    if (e.attackCd > 0) e.attackCd -= dt;
    if (e.staggerT > 0) e.staggerT -= dt;
    const dx = player.x - e.x;
    const dy = player.y - e.y;
    const dist = Math.hypot(dx, dy) || 1;
    // Wraiths will not enter lantern light.
    const lanternDist = lantern ? Math.hypot(player.x - lantern.x, player.y - lantern.y) : Infinity;
    const inLanternLight = lantern && lanternDist < 260;
    let speed = e.speed;
    if (e.id === 'wraith' && inLanternLight) speed = -e.speed * 0.8; // flee
    if (e.id === 'wraith' && campfires.some((c) => Math.hypot(e.x - c.x, e.y - c.y) < 200)) speed *= 0.5;
    // STAGGERED (Beam Tier 2+): run AWAY from the Keeper for 4 s.
    if (e.staggerT > 0) speed = -e.speed * 1.1;
    // Chase, but walls block the straight line: slide along them.
    let nx = (dx / dist) * speed * dt;
    let ny = (dy / dist) * speed * dt;
    if (dist > 26) {
      const blockedX = buildings.some((b) => b.type === 'wall' && Math.abs(e.x + nx - b.x) < 26 && Math.abs(e.y - b.y) < 26);
      const blockedY = buildings.some((b) => b.type === 'wall' && Math.abs(e.x - b.x) < 26 && Math.abs(e.y + ny - b.y) < 26);
      if (!blockedX) e.x += nx;
      if (!blockedY) e.y += ny;
    }
    // Spike traps: step on one, take 25, trap is spent.
    for (let j = buildings.length - 1; j >= 0; j--) {
      const b = buildings[j];
      if (b.type === 'trap' && Math.hypot(e.x - b.x, e.y - b.y) < 30) {
        e.hp -= 25;
        e.hitT = 0.25;
        buildings.splice(j, 1);
        events.push({ type: 'trap', label: `SPIKE TRAP — ${e.name.toUpperCase()} −25 HP` });
        if (e.hp <= 0) events.push(...killEnemy(threats, state, i));
        break;
      }
    }
    if (i >= threats.enemies.length || threats.enemies[i] !== e) continue;
    // Bite when close — staggered enemies never bite.
    if (dist < 30 && e.attackCd <= 0 && e.staggerT <= 0) {
      e.attackCd = 1.1;
      player.hp -= e.dmg;
      player.hurtT = 0.4;
      events.push({ type: 'hurt', label: `${e.name.toUpperCase()} BIT YOU −${e.dmg} HP` });
    }
  }
  return events;
}

/** Player attack: swing in the aim direction; hits every enemy in range + arc.
 *  A hidden enemy (Wraith/Bat in the dark, outside the Beam) cannot be hit:
 *  the swing prints "TOO DARK TO HIT" instead. */
export function playerAttack(threats, state, aimX, aimY) {
  const { player } = state;
  if (player.attackCd > 0) return [];
  player.attackCd = 0.45;
  const range = player.gear.spear ? 110 : 78;
  const dmg = 20;
  const events = [];
  const aimA = Math.atan2(aimY - player.y, aimX - player.x);
  let sawHidden = false;
  for (let i = threats.enemies.length - 1; i >= 0; i--) {
    const e = threats.enemies[i];
    const d = Math.hypot(e.x - player.x, e.y - player.y);
    if (d > range + 20) continue;
    const a = Math.atan2(e.y - player.y, e.x - player.x);
    let diff = Math.abs(a - aimA);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > 1.1 && d > 40) continue; // outside the swing arc
    if (e.hiddenInDark && !e.revealed) { sawHidden = true; continue; }
    e.hp -= dmg;
    e.hitT = 0.2;
    // Knockback.
    e.x += Math.cos(a) * 26;
    e.y += Math.sin(a) * 26;
    events.push({ type: 'hit', label: `HIT ${e.name.toUpperCase()} −${dmg} HP` });
    if (e.hp <= 0) events.push(...killEnemy(threats, state, i));
  }
  if (events.length === 0 && sawHidden) {
    events.push({ type: 'dark', label: 'TOO DARK TO HIT — AIM THE BEAM (RMB) TO REVEAL IT' });
  }
  return events;
}

function killEnemy(threats, state, index) {
  const e = threats.enemies[index];
  threats.enemies.splice(index, 1);
  state.player.kills += 1;
  state.player.inv[e.drop] = (state.player.inv[e.drop] ?? 0) + 1;
  state.dayKills = (state.dayKills ?? 0) + 1;
  return [{ type: 'kill', label: `SLEW ${e.name.toUpperCase()} — DROPPED ${e.drop.toUpperCase()} +1` }];
}

/** Bestiary rows for the map screen: name, HP, DMG, speed, drop, blurb. */
export function bestiaryRows() {
  return CREATURE_IDS.map((id) => ({ id, ...CREATURES[id] }));
}

/** Hazard pressure right now: storm drain, crater heat, starvation. */
export function hazardStatus(state) {
  const out = [];
  if (state.world.storm.active) out.push('ASH STORM');
  if (biomeAtPx(state.player.x).id === 'crater') out.push('SEARING HEAT');
  if (state.player.hunger <= 0) out.push('STARVING');
  return out;
}
