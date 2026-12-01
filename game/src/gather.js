// gather.js — gatherable nodes: what grows where, how much it yields, respawn.
// Nodes are placed per biome so the player must travel to get the good stuff.
import { PLAYER, RESOURCES } from './config.js';
import { biomeAtPx, makeRng } from './world.js';

const NODE_DEFS = [
  // Ash Shore: driftwood, stone, fishing spots.
  { res: 'driftwood', biome: 'shore', count: 26, yield: 2, respawn: 45, emoji: '\u{1FAB5}' },
  { res: 'stone', biome: 'shore', count: 18, yield: 2, respawn: 60, emoji: '\u{1FAA8}' },
  { res: 'fish', biome: 'shore', count: 8, yield: 1, respawn: 30, emoji: '\u{1F41F}', water: true },
  // Emberwood: emberwood trees, fibre bushes, berry bushes.
  { res: 'emberwood', biome: 'emberwood', count: 24, yield: 2, respawn: 50, emoji: '\u{1F525}' },
  { res: 'fiber', biome: 'emberwood', count: 18, yield: 2, respawn: 40, emoji: '\u{1F33F}' },
  { res: 'berry', biome: 'emberwood', count: 14, yield: 3, respawn: 55, emoji: '\u{1FAD0}' },
  // Sulfur Crater: iron, sulfur, ember shards — the risky haul.
  { res: 'iron', biome: 'crater', count: 16, yield: 2, respawn: 70, emoji: '\u{26CF}\uFE0F' },
  { res: 'sulfur', biome: 'crater', count: 14, yield: 2, respawn: 70, emoji: '\u{1F9EA}' },
  { res: 'shard', biome: 'crater', count: 8, yield: 1, respawn: 90, emoji: '\u{1F525}' },
];

export function createNodes(seed) {
  const rng = makeRng(seed + 77);
  const nodes = [];
  const biomeX = { shore: [80, 1240], emberwood: [1360, 2480], crater: [2640, 3760] };
  for (const def of NODE_DEFS) {
    const [x0, x1] = biomeX[def.biome];
    for (let i = 0; i < def.count; i++) {
      // Fish live at the water's edge on the far west shore, not inland.
      const x = def.res === 'fish' ? 90 + rng() * 160 : x0 + rng() * (x1 - x0);
      const y = 90 + rng() * (2160 - 180);
      nodes.push({ ...def, x, y, amount: def.yield, ready: true, timer: 0, bob: rng() * Math.PI * 2 });
    }
  }
  return nodes;
}

/** Nearest ready node within gather range, or null. */
export function nearestNode(nodes, px, py) {
  let best = null;
  let bestD = PLAYER.gatherRange;
  for (const n of nodes) {
    if (!n.ready) continue;
    const d = Math.hypot(n.x - px, n.y - py);
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}

/** Nodes on the west edge of the shore are fish: they need a rod to catch. */
export function canGather(node, player) {
  if (node.res === 'fish' && !player.gear.rod) return { ok: false, reason: 'NEED A FISHING ROD — CRAFT ONE (C)' };
  return { ok: true };
}

/** One gather tick. Returns the banner label, or null when nothing was ready. */
export function gatherNode(node, player) {
  const check = canGather(node, player);
  if (!check.ok) return check.reason;
  const amount = node.yield * (player.gear.axe && (node.res === 'emberwood' || node.res === 'driftwood') ? 2 : 1);
  player.inv[node.res] = (player.inv[node.res] ?? 0) + amount;
  player.gathered += amount;
  node.ready = false;
  node.timer = node.respawn;
  node.amount = 0;
  return `GATHERED ${RESOURCES[node.res].name.toUpperCase()} +${amount}`;
}

/** Respawn timers tick down; a node pops back ready. */
export function updateNodes(nodes, dt) {
  for (const n of nodes) {
    if (!n.ready) {
      n.timer -= dt;
      if (n.timer <= 0) { n.ready = true; n.amount = n.yield; }
    }
    n.bob += dt * 2;
  }
}

/** Count of ready nodes per resource, for the map screen. */
export function nodeCounts(nodes) {
  const counts = {};
  for (const n of nodes) if (n.ready) counts[n.res] = (counts[n.res] ?? 0) + 1;
  return counts;
}
