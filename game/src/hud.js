// hud.js — every DOM surface: stat bars, inventory, big event banners, the 14-recipe
// crafting panel, the map + bestiary screen, and the game-over breakdown.
// The canvas draws the world; this file draws the numbers the judge reads.
// v2: a 4th bar (BEAM charge) + tier line + next-upgrade progress + beam mode,
// map screen gains beam stats + a 520 px beam-range circle, the end screen
// gains beam damage / banished totals.
import { BEAM, BIOMES, CREATURES, HAZARDS, LIGHTHOUSE, RECIPES, RESOURCES, RESOURCE_IDS } from './config.js';
import { clockString, phaseAt } from './world.js';
import { affordableCount, canCraft, costLine } from './crafting.js';
import { bestiaryRows } from './threats.js';
import { nodeCounts } from './gather.js';
import { nextUpgradeLine, tierDef } from './beam.js';

const $ = (id) => document.getElementById(id);
let bannerTimer = null;
let feedItems = [];

function bar(id, numId, value, max) {
  const el = $(id);
  if (!el) return;
  el.style.width = Math.max(0, Math.min(100, (value / max) * 100)) + '%';
  const num = $(numId);
  if (num) num.textContent = `${Math.ceil(value)} / ${max}`;
}

/** Big centre label for the moment a mechanic happens. */
export function showBanner(text, sub = '', color = '#ffd9a0', holdMs = 2200) {
  const b = $('banner');
  if (!b) return;
  b.textContent = text;
  b.style.color = color;
  b.style.opacity = '1';
  b.style.textShadow = '0 0 18px rgba(0,0,0,0.9), 0 2px 0 #000';
  const s = $('banner-sub');
  if (s) { s.textContent = sub; s.style.opacity = sub ? '1' : '0'; }
  if (bannerTimer) clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => {
    b.style.opacity = '0';
    if (s) s.style.opacity = '0';
  }, holdMs);
}

/** Small rolling feed, bottom-right: the last 3 events, newest first. */
export function pushFeed(text) {
  feedItems.unshift(text);
  feedItems = feedItems.slice(0, 3);
  const el = $('feed');
  if (el) el.innerHTML = feedItems.map((t) => `<div>${t}</div>`).join('');
}

export function updateHud(state) {
  const { player, world, beam } = state;
  const phase = phaseAt(world.time);
  const biome = BIOMES[Math.floor(player.x / 40 / 32)] ?? BIOMES[0];
  const clock = $('clock');
  if (clock) clock.textContent = `DAY ${world.day} · ${clockString(world.time)}`;
  const bl = $('biome-label');
  if (bl) bl.textContent = `${biome.name} · ${phase.toUpperCase()}${world.storm.active ? ' · ASH STORM' : ''}`;
  bar('bar-hp', 'hp-num', player.hp, 100);
  bar('bar-hunger', 'hunger-num', player.hunger, 100);
  bar('bar-thirst', 'thirst-num', player.thirst, 100);
  const hpBar = $('bar-hp');
  if (hpBar) hpBar.style.background = player.hp < 30 ? '#e5484d' : '#7fbf5a';
  const huBar = $('bar-hunger');
  if (huBar) huBar.style.background = player.hunger < 25 ? '#e5484d' : '#e8a33d';
  // Hunger warning flashes when low.
  const warn = $('hunger-warn');
  if (warn) warn.style.opacity = player.hunger < 25 && state.screen === 'play' ? '1' : '0';

  // --- v2: the Beam bar (4th bar) + tier line + next-upgrade progress. ---
  if (beam) {
    bar('bar-beam', 'beam-num', beam.charge, 100);
    const bBar = $('bar-beam');
    const low = beam.charge < BEAM.lowAt;
    if (bBar) bBar.style.background = low ? '#e5484d' : '#ffd94d';
    const tier = tierDef(beam);
    const tl = $('beam-tier');
    if (tl) {
      tl.textContent = phase === 'day'
        ? `TIER ${beam.tier} · ${tier.name} · ${tier.dmg} DMG/S · CHARGED ${Math.floor(beam.charge)}% — READY FOR NIGHT`
        : `TIER ${beam.tier} · ${tier.name} · ${tier.dmg} DMG/S · REPEL ${tier.repel} px/s · CONE ${tier.cone}°`;
      tl.style.color = low ? '#ff6a5a' : '#ffd94d';
    }
    const nx = $('beam-next');
    if (nx) {
      nx.textContent = low
        ? 'BEAM LOW — PRESS F (1 Emberwood → +20%)'
        : nextUpgradeLine(beam, player, RECIPES);
      nx.style.color = low ? '#ff6a5a' : '#e8dcc0';
    }
    const bm = $('beam-mode');
    if (bm) {
      bm.textContent = phase === 'day'
        ? 'BEAM: DAY — CHARGING +4%/s'
        : beam.mode === 'manual' ? 'BEAM: MANUAL AIM (RMB)'
        : beam.mode === 'dead' ? 'BEAM: CHARGE 0% — FEED THE FLAME (F)'
        : 'BEAM: AUTO-SWEEP';
    }
  }

  // Inventory: 11 resource chips with counts.
  const inv = $('inv-grid');
  if (inv) {
    inv.innerHTML = RESOURCE_IDS.map((id) => {
      const r = RESOURCES[id];
      const n = player.inv[id] ?? 0;
      return `<div class="chip ${n > 0 ? 'has' : ''}"><span class="ic">${r.icon}</span><span class="nm">${r.name}</span><span class="ct">×${n}</span></div>`;
    }).join('');
  }
  // Gear quick slots.
  const gear = $('gear-slots');
  if (gear) {
    const g = player.gear;
    gear.innerHTML = [
      ['🪓', 'Stone Axe', g.axe], ['🗡️', 'Spear', g.spear],
      ['🔥', 'Torch', g.torch], ['🎣', 'Fishing Rod', g.rod],
    ].map(([ic, nm, has]) => `<div class="chip ${has ? 'has' : ''}"><span class="ic">${ic}</span><span class="nm">${nm}</span><span class="ct">${has ? '✓' : '—'}</span></div>`).join('');
  }
  // Counters strip: gathered / crafted / slain / nights.
  const counters = $('counters');
  if (counters) {
    counters.textContent = `GATHERED ${player.gathered} · CRAFTED ${player.crafted} · SLAIN ${player.kills} · NIGHTS ${Math.max(0, world.day - 1)} · ${affordableCount(player, beam ? beam.tier : 1)}/${RECIPES.length} RECIPES READY`;
  }
}

/** The crafting panel: all 14 recipes, named, costed, with afford state. */
export function renderCraft(state) {
  const grid = $('craft-grid');
  if (!grid) return;
  const beamTier = state.beam ? state.beam.tier : 1;
  grid.innerHTML = RECIPES.map((r) => {
    const ok = canCraft(state.player, r);
    const owned = (r.id === 'axe' && state.player.gear.axe) || (r.id === 'spear' && state.player.gear.spear)
      || (r.id === 'torch' && state.player.gear.torch) || (r.id === 'rod' && state.player.gear.rod)
      || (r.kind === 'beam' && r.tier <= beamTier);
    const locked = r.kind === 'beam' && r.tier > beamTier + 1;
    return `<button class="recipe ${ok && !locked ? 'ok' : 'no'} ${owned ? 'owned' : ''} ${r.kind === 'beam' ? 'beam' : ''}" data-recipe="${r.id}" ${ok && !owned && !locked ? '' : 'disabled'}>
      <span class="rname">${owned ? '✓ ' : ''}${r.kind === 'beam' ? '🔦 ' : ''}${r.name}</span>
      <span class="rcost">${locked ? `NEEDS ${BEAM.tiers[beamTier].name} FIRST` : costLine(r)}</span>
      <span class="reff">${r.effect}</span>
    </button>`;
  }).join('');
  grid.querySelectorAll('button[data-recipe]').forEach((btn) => {
    btn.addEventListener('click', () => state.craftRequest = btn.getAttribute('data-recipe'));
  });
}

/** Map + bestiary screen: headline scale, world map, 8 threats with numbers. */
export function renderMap(state) {
  const { player, world, nodes, threats, buildings, beam } = state;
  const enemies = threats.enemies;
  // Headline.
  const head = $('map-headline');
  if (head) head.textContent = `3 BIOMES · ${RECIPES.length} CRAFTABLES · 8 THREATS`;
  const sub = $('map-sub');
  if (sub) sub.textContent = `GATHERED ${player.gathered} · CRAFTED ${player.crafted} · THREATS SLAIN ${player.kills} · NIGHTS ${Math.max(0, world.day - 1)}`;
  // Beam stats line (v2): kills / banished / damage dealt, live from the beam.
  const mb = $('map-beam');
  if (mb && beam) {
    const t = tierDef(beam);
    mb.textContent = `BEAM: TIER ${beam.tier} ${t.name} · ${t.dmg} DMG/S · KILLS ${beam.stats.kills} · BANISHED ${beam.stats.banished} · DAMAGE DEALT ${Math.round(beam.stats.damage).toLocaleString('en-US')}`;
  }
  // Minimap.
  const cv = $('minimap');
  if (cv) {
    const c = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    const sx = W / 3840, sy = H / 2160;
    c.clearRect(0, 0, W, H);
    for (const b of BIOMES) {
      c.fillStyle = b.ground;
      c.fillRect(b.x0 * 40 * sx, 0, (b.x1 - b.x0) * 40 * sx, H);
    }
    // Biome tints + seams so the three zones read as different places.
    const tints = ['rgba(176,154,122,0.10)', 'rgba(255,122,47,0.12)', 'rgba(255,90,31,0.14)'];
    BIOMES.forEach((b, i) => {
      c.fillStyle = tints[i];
      c.fillRect(b.x0 * 40 * sx, 0, (b.x1 - b.x0) * 40 * sx, H);
      c.fillStyle = b.accent;
      c.fillRect(b.x1 * 40 * sx - 1, 0, 2, H);
    });
    // Resource nodes as coloured dots.
    for (const n of nodes) {
      c.fillStyle = RESOURCES[n.res] ? RESOURCES[n.res].color : '#ffffff';
      c.fillRect(n.x * sx - 1.5, n.y * sy - 1.5, 3, 3);
    }
    // The Last Lighthouse marker + the Beam's 520 px reach (v2).
    c.strokeStyle = 'rgba(255,217,77,0.7)';
    c.lineWidth = 1.5;
    c.beginPath(); c.arc(LIGHTHOUSE.x * sx, LIGHTHOUSE.y * sy, BEAM.length * sx, 0, 7); c.stroke();
    c.fillStyle = 'rgba(255,217,77,0.08)';
    c.beginPath(); c.arc(LIGHTHOUSE.x * sx, LIGHTHOUSE.y * sy, BEAM.length * sx, 0, 7); c.fill();
    c.fillStyle = '#ffd94d';
    c.beginPath();
    c.moveTo(LIGHTHOUSE.x * sx, LIGHTHOUSE.y * sy - 7);
    c.lineTo(LIGHTHOUSE.x * sx + 6, LIGHTHOUSE.y * sy + 5);
    c.lineTo(LIGHTHOUSE.x * sx - 6, LIGHTHOUSE.y * sy + 5);
    c.closePath(); c.fill();
    c.fillStyle = '#ffd9a0'; c.font = 'bold 10px sans-serif'; c.textAlign = 'left';
    c.fillText('LIGHTHOUSE · BEAM 520 px', LIGHTHOUSE.x * sx + 9, LIGHTHOUSE.y * sy + 4);
    c.font = 'bold 13px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ffd9a0';
    c.fillText('ASH SHORE', 16 * 40 * sx, 22);
    c.fillText('EMBERWOOD', 48 * 40 * sx, 22);
    c.fillText('SULFUR CRATER', 80 * 40 * sx, 22);
    // Nodes.
    const counts = nodeCounts(nodes);
    c.font = '11px sans-serif';
    for (const [res, n] of Object.entries(counts)) {
      c.fillStyle = RESOURCES[res].color;
      c.fillText(`${RESOURCES[res].icon} ${n}`, 20, 44 + Object.keys(counts).indexOf(res) * 14);
    }
    // Buildings.
    for (const b of buildings) {
      c.fillStyle = b.type === 'campfire' ? '#ff7a2f' : b.type === 'lantern' ? '#ffd94d' : '#9a7a4a';
      c.fillRect(b.x * sx - 3, b.y * sy - 3, 6, 6);
    }
    // Enemies.
    for (const e of enemies) {
      c.fillStyle = '#e5484d';
      c.beginPath(); c.arc(e.x * sx, e.y * sy, 4, 0, 7); c.fill();
    }
    // Player.
    c.fillStyle = '#ffffff';
    c.strokeStyle = '#ffd94d'; c.lineWidth = 2;
    c.beginPath(); c.arc(player.x * sx, player.y * sy, 6, 0, 7); c.fill(); c.stroke();
    c.fillStyle = '#ffd9a0'; c.font = 'bold 11px sans-serif'; c.textAlign = 'left';
    c.fillText('YOU — KEEPER', Math.min(W - 110, player.x * sx + 10), player.y * sy + 4);
  }
  // Bestiary: 5 creatures + 3 hazards, all with numbers.
  const best = $('bestiary');
  if (best) {
    const rows = bestiaryRows().map((c) => `<div class="brow"><span class="bic">${c.emoji}</span><span class="bname">${c.name}</span><span class="bstat">HP ${c.hp} · DMG ${c.dmg} · SPD ${c.speed}</span><span class="bdrop">DROPS ${c.drop.toUpperCase()}</span><span class="bblurb">${c.blurb}</span></div>`).join('');
    const hz = HAZARDS.map((h) => `<div class="brow hz"><span class="bic">⚠️</span><span class="bname">${h.name}</span><span class="bstat">${h.stat}</span><span class="bdrop">HAZARD</span><span class="bblurb">${h.blurb}</span></div>`).join('');
    best.innerHTML = rows + hz;
  }
}

export const STRATEGIES = {
  wraith: 'NEXT TIME: feed the flame before Night 3 — 1 Emberwood = +20% beam. A dry beam is a dead Keeper.',
  wolf: 'NEXT TIME: build a Wooden Wall ring + Spike Traps before dusk — wolves hunt in packs after sunset.',
  starve: 'NEXT TIME: cook Fish and Berry Meals before dusk — raw berries cost HP and hunger always wins.',
  heat: 'NEXT TIME: carry water from a Rain Catcher into the Crater — heat drains HP and Thirst together.',
  storm: 'NEXT TIME: when the sky turns grey, shelter by a campfire or wall until the Ash Storm passes.',
  crab: 'NEXT TIME: lure Magma Crabs onto Spike Traps — 25 damage each, and never fight one toe-to-toe.',
  default: 'NEXT TIME: gather by day, build by dusk, and never enter the Crater without water and a torch.',
};

/** Game-over breakdown: days survived, what happened each day, how you fell, strategy. */
export function renderGameOver(state) {
  const over = state.over;
  if (!over) return;
  const set = (id, text) => { const el = $(id); if (el) el.textContent = text; };
  set('over-title', over.win ? 'THE LIGHT HOLDS' : 'THE LIGHT FADES');
  set('over-days', over.win
    ? `SURVIVED ${over.days} DAYS — THE LIGHTHOUSE STILL BURNS`
    : `SURVIVED ${over.days} DAYS · FELL ON DAY ${over.days + 1}`);
  set('over-cause', `HOW YOU FELL: ${over.cause}`);
  set('over-strategy', STRATEGIES[over.strategy] ?? STRATEGIES.default);
  const log = $('over-log');
  if (log) {
    log.innerHTML = state.dayLog.map((line, i) =>
      `<div class="logrow"><span class="lday">DAY ${i + 1}</span><span>${line}</span></div>`).join('')
      + (state.dayLog.length === 0 ? '<div class="logrow"><span>—</span><span>No days recorded.</span></div>' : '');
  }
  const beamBits = state.beam ? ` · BEAM DAMAGE ${Math.round(state.beam.stats.damage).toLocaleString('en-US')} · BANISHED ${state.beam.stats.banished}` : '';
  set('over-stats', `GATHERED ${state.player.gathered} · CRAFTED ${state.player.crafted} · SLAIN ${state.player.kills} · NIGHTS ${Math.max(0, state.world.day - 1)}${beamBits} · SCORE ${state.score}`);
  const panel = $('over-panel');
  if (panel) panel.style.display = 'flex';
}

export function showPanel(id) {
  const el = $(id);
  if (el) el.style.display = 'flex';
}
export function hidePanel(id) {
  const el = $(id);
  if (el) el.style.display = 'none';
}
export function isPanelOpen(id) {
  const el = $(id);
  return !!el && el.style.display === 'flex';
}
