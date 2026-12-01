// crafting.js — the 14 recipes: costs, what you can afford, what crafting does.
// Placeables go to building.js; gear and food apply here, instantly and visibly.
// Beam upgrades (kind 'beam') are crafted by beam.js — this file only prices them.
import { RECIPES, RESOURCES } from './config.js';

export function recipeById(id) {
  return RECIPES.find((r) => r.id === id);
}

/** True when the inventory covers the cost; returns the first missing resource. */
export function missingFor(player, recipe) {
  for (const [res, n] of Object.entries(recipe.cost)) {
    if ((player.inv[res] ?? 0) < n) return { res, need: n, have: player.inv[res] ?? 0 };
  }
  return null;
}

export function canCraft(player, recipe) {
  return missingFor(player, recipe) === null;
}

/** Human cost line for the panel: "2 Ember Shard + 1 Iron Ore". */
export function costLine(recipe) {
  return Object.entries(recipe.cost)
    .map(([res, n]) => `${n} ${RESOURCES[res].name}`)
    .join(' + ');
}

/**
 * Craft a recipe. Returns { ok, label } — the label is the big on-screen banner.
 * `place` is a callback the caller supplies for placeables (campfire/wall/trap/…).
 * Beam recipes are handled by the caller (beam.js owns the tier); this returns
 * a refusal for them so nobody crafts a tier twice through this path.
 */
export function craft(player, recipe, place) {
  if (recipe.kind === 'beam') return { ok: false, label: 'BEAM UPGRADES ARE CRAFTED AT THE LIGHTHOUSE — SEE BEAM PANEL' };
  const missing = missingFor(player, recipe);
  if (missing) {
    return { ok: false, label: `NEED ${missing.need - missing.have} MORE ${RESOURCES[missing.res].name.toUpperCase()}` };
  }
  for (const [res, n] of Object.entries(recipe.cost)) player.inv[res] -= n;
  player.crafted += 1;
  if (recipe.kind === 'gear') {
    if (recipe.id === 'axe') player.gear.axe = true;
    if (recipe.id === 'spear') player.gear.spear = true;
    if (recipe.id === 'torch') player.gear.torch = true;
    if (recipe.id === 'rod') player.gear.rod = true;
    return { ok: true, label: `CRAFTED ${recipe.name.toUpperCase()} — ${recipe.effect}` };
  }
  if (recipe.kind === 'food') {
    if (recipe.id === 'cookedfish') { player.hunger = Math.min(100, player.hunger + 40); }
    if (recipe.id === 'berrymeal') { player.hunger = Math.min(100, player.hunger + 25); player.hp = Math.min(100, player.hp + 5); }
    if (recipe.id === 'bandage') { player.hp = Math.min(100, player.hp + 30); }
    return { ok: true, label: `CRAFTED ${recipe.name.toUpperCase()} — ${recipe.effect}` };
  }
  // placeables: the world decides the spot; a failed placement refunds the cost.
  const placed = place(recipe.id);
  if (!placed) {
    for (const [res, n] of Object.entries(recipe.cost)) player.inv[res] += n;
    player.crafted -= 1;
    return { ok: false, label: 'NO ROOM TO BUILD HERE — MOVE AND TRY AGAIN' };
  }
  return { ok: true, label: `BUILT ${recipe.name.toUpperCase()} — ${recipe.effect}` };
}

/** How many of the 14 recipes the player can afford right now (owned gear / installed beam tiers excluded). */
export function affordableCount(player, beamTier = 1) {
  return RECIPES.filter((r) => {
    if (r.id === 'axe' && player.gear.axe) return false;
    if (r.id === 'spear' && player.gear.spear) return false;
    if (r.id === 'torch' && player.gear.torch) return false;
    if (r.id === 'rod' && player.gear.rod) return false;
    if (r.kind === 'beam' && r.tier <= beamTier) return false;
    if (r.kind === 'beam' && r.tier > beamTier + 1) return false;
    return canCraft(player, r);
  }).length;
}
