// building.js — what the Keeper builds: campfire, wall, trap, rain catcher, lantern.
// Buildings are the "something built" the brief demands, and the light they throw
// is the night-survival mechanic.
export function createBuildings() {
  return [];
}

export const BUILD_DEFS = {
  campfire: { name: 'Campfire', light: 300, hp: 999 },
  wall: { name: 'Wooden Wall', light: 0, hp: 60 },
  trap: { name: 'Spike Trap', light: 0, hp: 999 },
  raincatcher: { name: 'Rain Catcher', light: 0, hp: 999 },
  lantern: { name: 'Ember Lantern', light: 420, hp: 999 },
};

/** Place a building just in front of the player. False when the spot is blocked. */
export function placeBuilding(buildings, type, px, py, face) {
  const x = px + face * 44;
  const y = py + 10;
  if (x < 60 || x > 3780 || y < 60 || y > 2100) return false;
  if (buildings.some((b) => Math.hypot(b.x - x, b.y - y) < 48)) return false;
  buildings.push({ type, x, y, ...BUILD_DEFS[type], born: 0 });
  return true;
}

/** Is the player close enough to a lit campfire to heal / be sheltered? */
export function nearCampfire(buildings, px, py) {
  return buildings.some((b) => b.type === 'campfire' && Math.hypot(b.x - px, b.y - py) < 150);
}

/** Nearest rain catcher in drinking range, or null. */
export function nearRainCatcher(buildings, px, py) {
  return buildings.find((b) => b.type === 'raincatcher' && Math.hypot(b.x - px, b.y - py) < 70) ?? null;
}

/** Any wall within 90 px counts as shelter from an ash storm. */
export function sheltered(buildings, px, py) {
  if (nearCampfire(buildings, px, py)) return true;
  return buildings.some((b) => (b.type === 'wall' || b.type === 'lantern') && Math.hypot(b.x - px, b.y - py) < 110);
}

/** Total light radius the player enjoys right now (torch + nearby fires). */
export function lightRadius(buildings, player) {
  let r = player.gear.torch ? 170 : 90;
  for (const b of buildings) {
    if (b.light > 0 && Math.hypot(b.x - player.x, b.y - player.y) < 500) r = Math.max(r, b.light);
  }
  return r;
}

/** How many buildings of one type stand (campfires, walls, traps…). */
export function countBuildings(buildings, type) {
  return buildings.reduce((n, b) => n + (b.type === type ? 1 : 0), 0);
}
