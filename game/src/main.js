// main.js — Karang Api: game loop, state machine, day log, game over, scoring.
// The entry point the browser loads. Everything else is a module it calls.
// v2: the Beam lives in state.beam — updated every frame, fed with F, upgraded
// through the crafting panel (recipes #13–14).
import { DEFAULT_SEED, PLAYER, VIEW_H, VIEW_W } from './config.js';
import { advanceWorld, clockString, createWorld, phaseAt, updateStorm } from './world.js';
import { createPlayer, currentBiome, drinkWater, eatBest, isDead, updatePlayer } from './player.js';
import { createNodes, gatherNode, nearestNode, updateNodes } from './gather.js';
import { craft, recipeById } from './crafting.js';
import { createThreats, hazardStatus, playerAttack, updateEnemies, updateSpawns } from './threats.js';
import { countBuildings, createBuildings, lightRadius, nearCampfire, nearRainCatcher, placeBuilding, sheltered } from './building.js';
import { drawWorld } from './render.js';
import { clearPressed, createInput, wasPressed } from './input.js';
import { sfx, toggleMute, unlockAudio } from './audio.js';
import { hidePanel, isPanelOpen, pushFeed, renderCraft, renderGameOver, renderMap, showBanner, showPanel, updateHud } from './hud.js';
import { setupShot } from './shots.js';
import { createBeam, craftBeamUpgrade, feedBeam, updateBeam } from './beam.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? DEFAULT_SEED);
const shotName = params.get('shot');

export const state = {
  screen: 'title', // title | play | over
  world: createWorld(seed),
  player: createPlayer(700, 1080), // start on the Ash Shore, near the treeline
  nodes: [],
  threats: createThreats(seed),
  buildings: createBuildings(),
  beam: createBeam(),
  particles: [],
  cam: { x: 0, y: 720 },
  input: createInput(canvas),
  aimAngle: 0,
  elapsed: 0,
  dayKills: 0,
  dayGathered: 0,
  dayCrafted: 0,
  dayLog: [],
  score: 0,
  over: null,
  craftRequest: null,
  lastPhase: 'day',
  lastHungerWarn: 0,
  lastHeatWarn: 0,
  rng: Math.random,
};
state.nodes = createNodes(seed);
// A starter camp so night one is survivable: one campfire already burns.
placeBuilding(state.buildings, 'campfire', 700, 1080, 1);
state.player.x = 760; state.player.y = 1060;

function spawnParticles(n, area) {
  const rng = state.threats.rng;
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x: state.cam.x + rng() * VIEW_W,
      y: state.cam.y + rng() * VIEW_H,
      vx: -12 - rng() * 20, vy: 8 + rng() * 14, s: 1 + rng() * 2.5, life: 6 + rng() * 6,
    });
  }
  if (state.particles.length > 220) state.particles.splice(0, state.particles.length - 220);
}

function daySummary() {
  const p = state.player;
  const built = state.buildings.length;
  const parts = [];
  if (state.dayGathered > 0) parts.push(`gathered ${state.dayGathered}`);
  if (state.dayCrafted > 0) parts.push(`crafted ${state.dayCrafted}`);
  if (state.dayKills > 0) parts.push(`slew ${state.dayKills} ${state.dayKills === 1 ? 'threat' : 'threats'}`);
  if (built > 1) parts.push(`camp holds ${built} structures (${countBuildings(state.buildings, 'campfire')} fires)`);
  return parts.length ? parts.join(' · ') : 'kept the light alive';
}

function startGame() {
  state.screen = 'play';
  hidePanel('title-screen');
  unlockAudio();
  showBanner('DAY 1 — KEEP THE LIGHT ALIVE', 'WASD move · E gather · C craft · Q eat · RMB aim the Beam · F feed the flame', '#ffd9a0', 3200);
  pushFeed('The lighthouse is yours now, Keeper.');
}

function endGame(cause, strategy) {
  state.screen = 'over';
  state.score = (state.world.day - 1) * 100 + state.player.kills * 15 + state.player.crafted * 10 + state.player.gathered + state.beam.stats.score;
  state.over = {
    days: Math.max(1, state.world.day - 1),
    cause, strategy, win: false,
  };
  // Log the final, unfinished day too.
  state.dayLog.push(`fell to ${cause.toLowerCase()} — ${daySummary()}`);
  sfx.over();
  renderGameOver(state);
  showBanner('', '', '#fff', 1);
}

function winGame() {
  state.screen = 'over';
  state.score = 7 * 100 + state.player.kills * 15 + state.player.crafted * 10 + state.player.gathered + state.beam.stats.score;
  state.over = { days: 7, cause: '— the light holds, Keeper. You survived.', strategy: 'default', win: true };
  sfx.dawn();
  renderGameOver(state);
}

function handleInput(dt) {
  const input = state.input;
  const p = state.player;
  // World-space aim.
  const aimX = state.cam.x + input.mouseX;
  const aimY = state.cam.y + input.mouseY;
  state.aimAngle = Math.atan2(aimY - p.y, aimX - p.x);

  if (wasPressed(input, 'KeyC')) {
    if (isPanelOpen('craft-panel')) { hidePanel('craft-panel'); }
    else { renderCraft(state); showPanel('craft-panel'); hidePanel('map-panel'); }
    clearPressed(input);
  }
  if (wasPressed(input, 'KeyM')) {
    if (isPanelOpen('map-panel')) { hidePanel('map-panel'); }
    else { renderMap(state); showPanel('map-panel'); hidePanel('craft-panel'); }
    clearPressed(input);
  }
  if (wasPressed(input, 'KeyQ')) {
    const label = eatBest(p);
    if (label) { showBanner(label, '', '#a8e6a1'); sfx.eat(); pushFeed(label); }
    else { showBanner('NOTHING TO EAT', 'Gather berries or fish — press E near a node', '#ff9a8a'); sfx.error(); }
  }
  if (wasPressed(input, 'KeyF')) {
    const label = feedBeam(state.beam, p);
    showBanner(label, '', '#ffd94d', 1800); sfx.craft(); pushFeed(label);
  }
  if (wasPressed(input, 'KeyE')) {
    const catcher = nearRainCatcher(state.buildings, p.x, p.y);
    if (catcher) {
      showBanner(drinkWater(p), '', '#8ecfff'); sfx.eat(); pushFeed('Drank clean water.');
    } else {
      const node = nearestNode(state.nodes, p.x, p.y);
      if (node) {
        const label = gatherNode(node, p);
        state.dayGathered += 1;
        showBanner(label, '', '#ffd9a0'); sfx.gather(); pushFeed(label);
      } else {
        showBanner('NOTHING TO GATHER HERE', 'Move closer to a glowing node', '#ff9a8a');
      }
    }
  }
  if (wasPressed(input, 'KeyB')) {
    showBanner('BUILD MODE', 'Open crafting (C) and choose a placeable', '#ffd9a0', 1600);
  }
  if (wasPressed(input, 'KeyX')) {
    const m = toggleMute();
    showBanner(m ? 'SOUND OFF' : 'SOUND ON', '', '#ffd9a0', 1200);
  }
  if (input.clicked && state.screen === 'play' && !isPanelOpen('craft-panel') && !isPanelOpen('map-panel')) {
    input.clicked = false;
    const events = playerAttack(state.threats, state, aimX, aimY);
    for (const e of events) {
      if (e.type === 'hit') { showBanner(e.label, '', '#ffe08a', 900); sfx.hit(); }
      if (e.type === 'kill') { showBanner(e.label, '', '#a8e6a1'); sfx.kill(); pushFeed(e.label); }
      if (e.type === 'dark') { showBanner(e.label, '', '#b9c4ff', 2000); sfx.error(); pushFeed(e.label); }
    }
  } else {
    input.clicked = false;
  }
  // Craft requests from the panel.
  if (state.craftRequest) {
    const recipe = recipeById(state.craftRequest);
    state.craftRequest = null;
    if (recipe) {
      let res;
      if (recipe.kind === 'beam') {
        res = craftBeamUpgrade(p, state.beam, recipe);
        state.dayCrafted += res.ok ? 1 : 0;
        if (res.ok) { sfx.craft(); pushFeed(res.label); renderCraft(state); }
        else sfx.error();
      } else {
        res = craft(p, recipe, (id) => placeBuilding(state.buildings, id, p.x, p.y, p.face));
        state.dayCrafted += res.ok ? 1 : 0;
        if (res.ok) { sfx.craft(); pushFeed(res.label); renderCraft(state); }
        else sfx.error();
      }
      showBanner(res.label, '', res.ok ? '#a8e6a1' : '#ff9a8a');
    }
  }
}

function update(dt) {
  // Screenshot scenes hold the world still: the frame must not drift.
  if (state.frozen) return;
  if (state.screen !== 'play') return;
  state.elapsed += dt;
  const { world, player } = state;
  const phase = phaseAt(world.time);
  const biome = currentBiome(player);
  const inCrater = biome.id === 'crater';

  // Clock + dawn.
  const dawn = advanceWorld(world, dt);
  if (dawn === 'dawn') {
    state.dayLog.push(daySummary());
    state.dayKills = 0; state.dayGathered = 0; state.dayCrafted = 0;
    showBanner(`DAY ${world.day} — DAWN BREAKS`, `You survived the night. ${state.dayLog.length} ${state.dayLog.length === 1 ? 'day' : 'days'} behind you.`, '#ffd9a0', 3200);
    sfx.dawn();
    if (world.day > 7) { winGame(); return; }
  }
  // Phase banners.
  if (phase !== state.lastPhase) {
    if (phase === 'dusk') { showBanner('DUSK — THEY STIR', 'Wolves leave the Emberwood. The Beam wakes — hold RMB to aim it.', '#ff9a5a', 3000); sfx.night(); }
    if (phase === 'night') { showBanner('NIGHT FALLS', 'The dark belongs to the Wraiths. Stay in the light.', '#b9c4ff', 3000); sfx.night(); }
    if (phase === 'day') { showBanner('DAWN — SAFE TO GATHER', 'Daylight is for gathering. The Crater waits.', '#ffd9a0', 2200); }
    state.lastPhase = phase;
  }
  // Storms.
  const storm = updateStorm(world, state.threats.rng);
  if (storm === 'started') { showBanner('ASH STORM', 'Visibility down. Shelter by a fire or wall.', '#c9c2b8', 3000); sfx.storm(); }
  if (storm === 'ended') showBanner('THE STORM PASSES', 'The ash settles. Breathe.', '#c9c2b8', 1800);
  if (world.storm.active && !sheltered(state.buildings, player.x, player.y)) {
    player.hp -= PLAYER.stormDamage * dt; // 1 HP / 5 s unsheltered
  }

  handleInput(dt);

  // Player + world systems.
  const nearFire = nearCampfire(state.buildings, player.x, player.y);
  const warnings = updatePlayer(player, state.input, dt, world, nearFire, inCrater);
  if (warnings.includes('starve') && state.elapsed - state.lastHungerWarn > 6) {
    state.lastHungerWarn = state.elapsed;
    showBanner('HUNGER WARNING — EAT (Q)', 'Hunger 0 eats your health. Cook or gather.', '#ff6a5a', 2600);
  }
  if (warnings.includes('heat') && state.elapsed - state.lastHeatWarn > 6) {
    state.lastHeatWarn = state.elapsed;
    showBanner('SEARING HEAT −1 HP/s', 'Drink water or leave the Crater.', '#ff8a3d', 2600);
  }
  updateNodes(state.nodes, dt);
  updateSpawns(state.threats, state, dt);
  const events = updateEnemies(state.threats, state, dt);
  for (const e of events) {
    if (e.type === 'hurt') { showBanner(e.label, '', '#ff8a7a', 1400); sfx.hurt(); pushFeed(e.label); }
    if (e.type === 'trap') { showBanner(e.label, '', '#ffe08a', 1600); sfx.hit(); pushFeed(e.label); }
    if (e.type === 'kill') { showBanner(e.label, '', '#a8e6a1'); sfx.kill(); pushFeed(e.label); }
  }
  // The Beam: aim, charge, reveal, damage, repel, stagger, banish.
  const beamEvents = updateBeam(state.beam, state, dt);
  for (const e of beamEvents) {
    if (e.type === 'reveal') { showBanner(e.label, '', '#ffd94d', 2000); sfx.reveal(); pushFeed(e.label); }
    if (e.type === 'stagger') { showBanner(e.label, '', '#a8e6a1', 2000); pushFeed(e.label); }
    if (e.type === 'banish') { showBanner(e.label, '', '#a8e6a1', 2600); sfx.banish(); pushFeed(e.label); }
    if (e.type === 'low') { showBanner(e.label, '', '#ff6a5a', 2600); sfx.error(); pushFeed(e.label); }
    if (e.type === 'kill') { showBanner(e.label, '', '#a8e6a1'); sfx.kill(); pushFeed(e.label); }
  }

  // Camera follows the Keeper.
  state.cam.x = Math.max(0, Math.min(3840 - VIEW_W, player.x - VIEW_W / 2));
  state.cam.y = Math.max(0, Math.min(2160 - VIEW_H, player.y - VIEW_H / 2));

  // Ash particles drift.
  spawnParticles(2);
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt;
    if (pt.life <= 0 || pt.x < state.cam.x - 20) state.particles.splice(i, 1);
  }

  // Death: name the killer.
  if (isDead(player)) {
    const near = state.threats.enemies.length
      ? state.threats.enemies.reduce((a, b) => (Math.hypot(b.x - player.x, b.y - player.y) < Math.hypot(a.x - player.x, a.y - player.y) ? b : a))
      : null;
    let cause = 'the island itself';
    let strategy = 'default';
    if (player.hunger <= 0) { cause = 'Starvation — hunger reached 0 and ate your health'; strategy = 'starve'; }
    else if (inCrater) { cause = 'Searing Heat — the Crater cooked you without water or shade'; strategy = 'heat'; }
    else if (world.storm.active) { cause = 'Ash Storm — caught unsheltered in the burning ash'; strategy = 'storm'; }
    else if (near) {
      cause = near.id === 'wraith' && state.beam.charge <= 0
        ? 'Night Wraith — beam charge 0%, no light within 12m'
        : `${near.name} — ${near.dmg} damage a bite, no lantern light within 12m`;
      strategy = near.id === 'wraith' ? 'wraith' : near.id === 'crab' ? 'crab' : near.id === 'wolf' ? 'wolf' : 'default';
    }
    endGame(cause, strategy);
    return;
  }
  updateHud(state);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  drawWorld(ctx, state);
  requestAnimationFrame(frame);
}

// Title screen: click or Enter to begin. Shot mode skips it entirely.
document.getElementById('start-btn')?.addEventListener('click', startGame);
window.addEventListener('keydown', (e) => {
  if (state.screen === 'title' && (e.code === 'Enter' || e.code === 'Space')) startGame();
  if (state.screen === 'over' && e.code === 'Enter') location.reload();
  if (state.screen === 'over' && e.code === 'Escape') location.reload();
});

if (shotName) {
  state.screen = 'play';
  hidePanel('title-screen');
  setupShot(state, shotName);
  updateHud(state);
}
updateHud(state);
requestAnimationFrame(frame);

// Exposed for the local playtest harness and the shot driver.
window.__karangApi = { state, startGame };
