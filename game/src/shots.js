// shots.js — the four screenshot scenes. Each one puts the real game into a
// deterministic state (same seed, same numbers) and lets the normal render + HUD
// draw it. Nothing here edits pixels; the frames are real renders.
// v2: the cover is now the Beam shot (night, cone sweeping, Wraith revealed);
// day / map / end carry the new beam numbers (charge, tier, stats, log lines).
import { BIOMES } from './config.js';
import { placeBuilding } from './building.js';
import { showBanner, showPanel, renderCraft, renderMap, renderGameOver, pushFeed } from './hud.js';
import { sfx } from './audio.js';

function setStats(state, hp, hunger, thirst) {
  state.player.hp = hp;
  state.player.hunger = hunger;
  state.player.thirst = thirst;
}

function setInv(state, inv) {
  for (const [k, v] of Object.entries(inv)) state.player.inv[k] = v;
}

function spawnAt(state, id, dx, dy) {
  const def = { wolf: { hp: 40, dmg: 8, speed: 150, drop: 'hide', color: '#8a8f98', emoji: '\u{1F43A}', name: 'Ash Wolf' }, bat: { hp: 25, dmg: 5, speed: 210, drop: 'feather', color: '#7a4a8a', emoji: '\u{1F987}', name: 'Cinder Bat' }, crab: { hp: 120, dmg: 15, speed: 60, drop: 'iron', color: '#d84a2f', emoji: '\u{1F980}', name: 'Magma Crab' }, wraith: { hp: 80, dmg: 12, speed: 120, drop: 'shard', color: '#b9c4ff', emoji: '\u{1F47B}', name: 'Night Wraith' }, imp: { hp: 30, dmg: 6, speed: 130, drop: 'sulfur', color: '#ff6a3d', emoji: '\u{1F47A}', name: 'Ember Imp' } }[id];
  const hidden = id === 'wraith' || id === 'bat';
  const e = {
    id, name: def.name, x: state.player.x + dx, y: state.player.y + dy,
    hp: def.hp, maxHp: def.hp, dmg: def.dmg, speed: def.speed, drop: def.drop,
    color: def.color, emoji: def.emoji, hiddenInDark: hidden, revealed: !hidden,
    hitT: 0, attackCd: 0, wander: 0, bob: 0.4, beamTick: 0, staggerT: 0,
  };
  state.threats.enemies.push(e);
  return e;
}

function freezeTime(state) {
  // Screenshot scenes hold still: stop the clock so the frame never drifts.
  state.frozen = true;
}

/** Shot 1 — THE COVER: night, the Beam sweeps and a Wraith is revealed. */
function shotBeam(state) {
  state.world.day = 3;
  state.world.time = 108; // 01:12, deep night
  state.player.x = 2050; state.player.y = 900;
  setStats(state, 71, 52, 66);
  setInv(state, { emberwood: 3, driftwood: 2, stone: 1, fiber: 2, berry: 1, fish: 0, iron: 2, sulfur: 1, shard: 4, hide: 1, feather: 0 });
  state.player.gathered = 58; state.player.crafted = 9; state.player.kills = 12;
  state.player.gear.axe = true; state.player.gear.spear = true; state.player.gear.torch = true;
  // The Beam, Tier 2, 78% charge, aimed down-right at the Wraith in the cone.
  state.beam.tier = 2;
  state.beam.charge = 78;
  state.beam.on = true;
  state.beam.mode = 'manual';
  state.beam.angle = 0.5;
  state.beam.stats = { kills: 7, banished: 3, damage: 1240, score: 150 };
  state.beam.floaters = [
    { x: 2526, y: 920, text: '-12', life: 1, color: '#ffd94d' },
    { x: 2483, y: 880, text: '-12', life: 0.7, color: '#ffd94d' },
  ];
  // The Keeper's base beside the lighthouse: campfire + wall + trap.
  placeBuilding(state.buildings, 'campfire', 2050, 900, -1); // (2006, 910)
  placeBuilding(state.buildings, 'wall', 2050, 900, 1); // (2094, 910)
  placeBuilding(state.buildings, 'trap', 2050, 1000, -1); // (2006, 1010)
  // Wraith 1 INSIDE the cone: revealed, hooded silhouette, HP already falling.
  const w1 = spawnAt(state, 'wraith', 476, 54); // (2526, 954)
  w1.hp = 56; w1.revealed = true;
  // Wraith 2 OUTSIDE the cone: only red eyes + "?" in the dark, upper-left.
  const w2 = spawnAt(state, 'wraith', -150, -200); // (1900, 700)
  w2.revealed = false;
  // Ash Wolf at the cone's lower edge, being repelled.
  spawnAt(state, 'wolf', 495, 193); // (2545, 1093)
  showBanner('WRAITH REVEALED!', 'THE BEAM IS YOUR WEAPON · TIER 2 EMBER BEAM · 12 DMG/S', '#ffd94d', 60000);
  pushFeed('WRAITH REVEALED! — 12 DMG/S');
  pushFeed('BEAM: MANUAL AIM (RMB)');
  freezeTime(state);
}

/** Shot 2 — day gather in the Emberwood (v1 cover, now with the Beam bar). */
function shotDay(state) {
  state.world.day = 2;
  state.world.time = 48; // 14:32
  state.player.x = 1900; state.player.y = 1080;
  setStats(state, 82, 64, 71);
  setInv(state, { emberwood: 4, driftwood: 6, stone: 3, fiber: 5, berry: 3, fish: 0, iron: 0, sulfur: 0, shard: 0, hide: 1, feather: 0 });
  state.player.gathered = 23; state.player.crafted = 3; state.player.kills = 2;
  state.player.gear.axe = true;
  // Daylight: beam charged 100%, ready for night.
  state.beam.tier = 1;
  state.beam.charge = 100;
  state.beam.on = false;
  state.beam.mode = 'day';
  // A ready Emberwood node right beside the Keeper, one already gathered.
  const node = state.nodes.find((n) => n.res === 'emberwood' && Math.abs(n.x - 1900) < 400);
  if (node) { node.x = 1960; node.y = 1010; node.ready = true; }
  // The Keeper's base, already built: campfire + wall + trap beside the Keeper,
  // so 'something built' is visible in the world, not only in a recipe list.
  placeBuilding(state.buildings, 'campfire', 1900, 1080, -1); // (1856, 1090)
  placeBuilding(state.buildings, 'wall', 1900, 1080, 1); // (1944, 1090)
  placeBuilding(state.buildings, 'trap', 1900, 1180, -1); // (1856, 1190)
  pushFeed('Campfire lit — +2 HP/s nearby');
  spawnAt(state, 'wolf', 260, -90); // Ash Wolf closing in
  spawnAt(state, 'bat', -360, 120); // Cinder Bat, clear of the banner
  showBanner('GATHERED EMBERWOOD +2', 'EMBERWOOD · DAY 2 · 14:32 — THE WOLF SMELLS THE FIRE', '#ffd9a0', 60000);
  pushFeed('GATHERED EMBERWOOD +2');
  pushFeed('Ash Wolf spotted — 260m, closing');
  freezeTime(state);
}

/** Shot 3 — map + bestiary over the Sulfur Crater, with beam statistics. */
function shotMap(state) {
  state.world.day = 3;
  state.world.time = 30; // 11:12, bright day in the Crater
  state.player.x = 3300; state.player.y = 1000;
  setStats(state, 74, 58, 39);
  setInv(state, { emberwood: 8, driftwood: 2, stone: 4, fiber: 3, berry: 1, fish: 0, iron: 5, sulfur: 4, shard: 1, hide: 3, feather: 1 });
  state.player.gathered = 47; state.player.crafted = 9; state.player.kills = 12;
  state.player.gear.axe = true; state.player.gear.spear = true; state.player.gear.torch = true;
  state.beam.tier = 2;
  state.beam.charge = 100;
  state.beam.mode = 'day';
  state.beam.stats = { kills: 7, banished: 3, damage: 1240, score: 150 };
  spawnAt(state, 'crab', 240, -40);
  spawnAt(state, 'imp', -220, 120);
  renderMap(state);
  showPanel('map-panel');
  // The big banner would cover the map headline, so the heat warning is printed
  // into the panel's own sub-line instead (and into the event feed below).
  const sub = document.getElementById('map-sub');
  if (sub) sub.textContent += ' · SEARING HEAT −1 HP/s — DRINK OR LEAVE';
  pushFeed('SEARING HEAT −1 HP/s');
  freezeTime(state);
}

/** Shot 4 — game-over breakdown after 6 days, with the beam's own log lines. */
function shotEnd(state) {
  state.world.day = 7;
  state.world.time = 100; // night of day 6
  // Died by wraith with low supplies — hunger/thirst read low, not full,
  // so the bars agree with the cause of death.
  setStats(state, 0, 34, 28);
  setInv(state, { emberwood: 2, driftwood: 1, stone: 1, fiber: 2, berry: 0, fish: 1, iron: 0, sulfur: 1, shard: 0, hide: 1, feather: 0 });
  state.player.gathered = 86; state.player.crafted = 14; state.player.kills = 19;
  state.beam.tier = 2;
  state.beam.charge = 0;
  state.beam.mode = 'dead';
  state.beam.stats = { kills: 12, banished: 4, damage: 1240, score: 200 };
  state.dayLog = [
    'built Campfire · gathered 12 · slew 1 Wolf',
    'crafted Stone Axe + Torch · gathered 19',
    'entered the Crater · gathered 6 Iron · slew 5 Wolves',
    'built Wall ring + Spike Trap · survived an Ash Storm',
    'banished 2 Wraiths with the Ember Beam',
    'beam ran dry at 02:40 — no Emberwood left to feed',
  ];
  state.over = {
    days: 6, win: false,
    cause: 'Night Wraith — beam charge 0%, no light within 12m',
    strategy: 'wraith',
  };
  state.score = 6 * 100 + 19 * 15 + 14 * 10 + 86;
  state.screen = 'over';
  renderGameOver(state);
  freezeTime(state);
}

export function setupShot(state, name) {
  if (name === 'beam') shotBeam(state);
  else if (name === 'day') shotDay(state);
  else if (name === 'map') shotMap(state);
  else if (name === 'end') shotEnd(state);
  // Centre the camera on the player for the frame. The main loop checks
  // state.frozen and holds the world still, so the frame never drifts.
  state.cam.x = Math.max(0, Math.min(3840 - 1280, state.player.x - 640));
  state.cam.y = Math.max(0, Math.min(2160 - 720, state.player.y - 360));
}
