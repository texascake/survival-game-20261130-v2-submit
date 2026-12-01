// world.js — the island: seeded terrain, three biomes, the 135-second day, weather.
// The world is deterministic per seed, so a screenshot scene can be replayed exactly.
import { BIOMES, DAY_LENGTH, DAY_SECONDS, DUSK_SECONDS, TILE, WORLD_COLS, WORLD_ROWS } from './config.js';

/** mulberry32 — tiny deterministic RNG. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function biomeAtPx(x) {
  const col = Math.max(0, Math.min(WORLD_COLS - 1, Math.floor(x / TILE)));
  for (const b of BIOMES) if (col >= b.x0 && col < b.x1) return b;
  return BIOMES[BIOMES.length - 1];
}

export function biomeAtTile(col) {
  for (const b of BIOMES) if (col >= b.x0 && col < b.x1) return b;
  return BIOMES[BIOMES.length - 1];
}

/** Day phase from seconds-since-dawn t in [0, DAY_LENGTH). */
export function phaseAt(t) {
  if (t < DAY_SECONDS) return 'day';
  if (t < DAY_SECONDS + DUSK_SECONDS) return 'dusk';
  return 'night';
}

/** 0 = full daylight, 1 = deepest night. Dusk ramps the dark in. */
export function darknessAt(t) {
  const phase = phaseAt(t);
  if (phase === 'day') return 0;
  if (phase === 'dusk') return (t - DAY_SECONDS) / DUSK_SECONDS * 0.55;
  const nt = (t - DAY_SECONDS - DUSK_SECONDS) / (DAY_LENGTH - DAY_SECONDS - DUSK_SECONDS);
  return 0.55 + 0.45 * Math.sin(Math.min(1, nt) * Math.PI * 0.5);
}

/** Clock string: the day starts at 06:00 and the 135 s cycle maps onto 24 h. */
export const DAY_START_HOUR = 6;
export function clockString(t) {
  const minutes = DAY_START_HOUR * 60 + (t / DAY_LENGTH) * 24 * 60;
  const h = Math.floor(minutes / 60) % 24;
  const m = Math.floor(minutes % 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}

export function createWorld(seed) {
  const rng = makeRng(seed);
  // Per-tile speckle seed so the ground never looks flat: 0..1 per tile.
  const speckle = new Float32Array(WORLD_COLS * WORLD_ROWS);
  for (let i = 0; i < speckle.length; i++) speckle[i] = rng();
  // Decor: rocks, dead trees, lava cracks, shells — positions are fixed per seed.
  const decor = [];
  for (let i = 0; i < 260; i++) {
    const x = 60 + rng() * (WORLD_COLS * TILE - 120);
    const y = 60 + rng() * (WORLD_ROWS * TILE - 120);
    const biome = biomeAtPx(x);
    const kind = biome.id === 'crater' ? (rng() < 0.5 ? 'crack' : 'rock')
      : biome.id === 'emberwood' ? (rng() < 0.6 ? 'tree' : 'rock')
      : (rng() < 0.5 ? 'shell' : 'rock');
    decor.push({ x, y, kind, s: 0.7 + rng() * 0.8, rot: rng() * Math.PI * 2 });
  }
  return {
    seed,
    speckle,
    decor,
    // Ash-storm schedule: first storm on day 1 afternoon, then every ~2 days.
    storm: { active: false, until: 0, nextAt: 55 + rng() * 20 },
    time: 0, // seconds since dawn, [0, DAY_LENGTH)
    day: 1,
    elapsed: 0, // total seconds played
  };
}

/** Advance the clock; returns 'dawn' when a new day starts, else null. */
export function advanceWorld(world, dt) {
  world.time += dt;
  world.elapsed += dt;
  if (world.time >= DAY_LENGTH) {
    world.time -= DAY_LENGTH;
    world.day += 1;
    return 'dawn';
  }
  return null;
}

/** Ash storms: random, announced, and sheltering matters. Returns true on change. */
export function updateStorm(world, rng) {
  const now = world.elapsed;
  if (world.storm.active) {
    if (now >= world.storm.until) { world.storm.active = false; world.storm.nextAt = now + 90 + rng() * 120; return 'ended'; }
    return null;
  }
  if (now >= world.storm.nextAt) {
    world.storm.active = true;
    world.storm.until = now + 18 + rng() * 14;
    return 'started';
  }
  return null;
}
