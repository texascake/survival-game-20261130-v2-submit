// player.js — the Keeper: movement, health / hunger / thirst, inventory, eating.
// All drains live here so the HUD numbers and the game-over cause agree.
import { PLAYER } from './config.js';
import { biomeAtPx, phaseAt } from './world.js';

export function createPlayer(x, y) {
  return {
    x, y, vx: 0, vy: 0, face: 1, moving: false, running: false,
    hp: 100, hunger: 100, thirst: 100,
    inv: { emberwood: 0, driftwood: 0, stone: 0, fiber: 0, berry: 0, fish: 0, iron: 0, sulfur: 0, shard: 0, hide: 0, feather: 0 },
    gear: { axe: false, spear: false, torch: false, rod: false },
    attackCd: 0, gatherT: 0, hurtT: 0,
    kills: 0, gathered: 0, crafted: 0,
  };
}

export function addItem(player, id, n) {
  player.inv[id] = (player.inv[id] ?? 0) + n;
}

export function countItem(player, id) {
  return player.inv[id] ?? 0;
}

export function totalItems(player) {
  return Object.values(player.inv).reduce((a, b) => a + b, 0);
}

/** Eat the best food available: cooked meal > berry meal > raw berry (risky). */
export function eatBest(player) {
  if (player.inv.berrymeal > 0) { player.inv.berrymeal--; player.hunger = Math.min(100, player.hunger + 25); player.hp = Math.min(100, player.hp + 5); return 'ATE BERRY MEAL +25 HUNGER +5 HP'; }
  if (player.inv.cookedfish > 0) { player.inv.cookedfish--; player.hunger = Math.min(100, player.hunger + 40); return 'ATE COOKED FISH +40 HUNGER'; }
  if (player.inv.berry > 0) { player.inv.berry--; player.hunger = Math.min(100, player.hunger + 10); player.hp = Math.max(1, player.hp - 5); return 'ATE RAW BERRY +10 HUNGER −5 HP — COOK IT NEXT TIME'; }
  if (player.inv.fish > 0) { player.inv.fish--; player.hunger = Math.min(100, player.hunger + 15); return 'ATE RAW FISH +15 HUNGER'; }
  return null;
}

export function drinkWater(player) {
  player.thirst = Math.min(100, player.thirst + 30);
  return 'DRANK CLEAN WATER +30 THIRST';
}

/** Move + drains. Returns a list of drain warnings for the HUD banner. */
export function updatePlayer(player, input, dt, world, nearCampfire, inCrater) {
  const warnings = [];
  let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(dx, dy);
  player.moving = len > 0;
  player.running = player.moving && input.run && player.hunger > 5;
  const speed = player.running ? PLAYER.runSpeed : PLAYER.speed;
  if (len > 0) {
    dx /= len; dy /= len;
    player.x += dx * speed * dt;
    player.y += dy * speed * dt;
    player.face = dx !== 0 ? Math.sign(dx) : player.face;
  }
  // Stay on the island.
  player.x = Math.max(24, Math.min(3840 - 24, player.x));
  player.y = Math.max(24, Math.min(2160 - 24, player.y));
  if (player.attackCd > 0) player.attackCd -= dt;
  if (player.hurtT > 0) player.hurtT -= dt;

  // Drains: hunger always, thirst always, faster running / at night / in the Crater.
  const phase = phaseAt(world.time);
  let hungerDrain = PLAYER.hungerDrain;
  let thirstDrain = PLAYER.thirstDrain;
  if (player.running) hungerDrain += PLAYER.runHungerCost;
  if (phase === 'night') hungerDrain += PLAYER.nightHungerCost;
  if (inCrater) thirstDrain += 2; // crater heat dries you out, +2 thirst/s
  player.hunger = Math.max(0, player.hunger - hungerDrain * dt);
  player.thirst = Math.max(0, player.thirst - thirstDrain * dt);

  // Starvation eats HP; a campfire slowly heals; crater heat burns.
  if (player.hunger <= 0) {
    player.hp -= PLAYER.starveDamage * dt;
    if (!warnings.includes('starve')) warnings.push('starve');
  }
  if (inCrater && !nearCampfire) {
    player.hp -= PLAYER.heatDamage * dt;
    if (!warnings.includes('heat')) warnings.push('heat');
  }
  if (nearCampfire && player.hp < 100) player.hp = Math.min(100, player.hp + PLAYER.campfireHeal * dt);
  if (player.thirst <= 0) player.hp -= PLAYER.starveDamage * 0.5 * dt;
  return warnings;
}

/** The biome the Keeper is standing in right now. */
export function currentBiome(player) {
  return biomeAtPx(player.x);
}

export function isDead(player) {
  return player.hp <= 0;
}
