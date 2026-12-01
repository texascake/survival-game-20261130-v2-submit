// render.js — everything on the canvas: ground, biomes, nodes, buildings, creatures,
// the Keeper, ash particles, the Beam cone, and the night itself (darkness with
// holes of light). v2: the Beam cone cuts a wedge of light through the night,
// hidden Wraiths/Bats show only red eyes until revealed, a revealed Wraith is
// a tall hooded silhouette (not an emoji), and floating "-12" damage numbers
// rise over beam victims. Scorched Ground patches glow under Tier 3.
import { BEAM, LIGHTHOUSE, TILE, VIEW_H, VIEW_W, WORLD_COLS, WORLD_ROWS } from './config.js';
import { biomeAtTile, darknessAt, phaseAt } from './world.js';
import { lightRadius } from './building.js';
import { inCone, tierDef } from './beam.js';

let darkCanvas = null;

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
  return `rgb(${r},${g},${b})`;
}

export function drawWorld(ctx, state) {
  const { world, cam, player, nodes, threats, buildings, particles, beam } = state;
  const enemies = threats.enemies;
  const t = world.time;
  const dark = darknessAt(t);
  const phase = phaseAt(t);
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);

  // --- ground tiles (v2: hot speckle tiles glow like embers, so the ground
  // is no longer a flat checkerboard) ---
  const c0 = Math.max(0, Math.floor(cam.x / TILE) - 1);
  const c1 = Math.min(WORLD_COLS - 1, Math.floor((cam.x + VIEW_W) / TILE) + 1);
  const r0 = Math.max(0, Math.floor(cam.y / TILE) - 1);
  const r1 = Math.min(WORLD_ROWS - 1, Math.floor((cam.y + VIEW_H) / TILE) + 1);
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const biome = biomeAtTile(c);
      const sp = world.speckle[r * WORLD_COLS + c];
      const base = sp < 0.5 ? biome.ground : biome.ground2;
      ctx.fillStyle = shade(base, 0.9 + sp * 0.25);
      ctx.fillRect(c * TILE - cam.x, r * TILE - cam.y, TILE + 1, TILE + 1);
      // Ash stain on pale tiles, ember glow on the hottest ones.
      if (sp > 0.93) {
        ctx.fillStyle = 'rgba(255,110,30,0.5)';
        ctx.beginPath(); ctx.arc(c * TILE - cam.x + 20, r * TILE - cam.y + 20, 3, 0, 7); ctx.fill();
      } else if (sp > 0.86) {
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.beginPath(); ctx.arc(c * TILE - cam.x + 14, r * TILE - cam.y + 24, 7, 0, 7); ctx.fill();
      }
      // Biome border: a glowing seam where zones meet.
      if (c === 32 || c === 64) {
        ctx.fillStyle = c === 32 ? 'rgba(255,122,47,0.25)' : 'rgba(255,90,31,0.35)';
        ctx.fillRect(c * TILE - cam.x, r * TILE - cam.y, 3, TILE + 1);
      }
    }
  }

  // --- decor: rocks, dead trees, lava cracks, shells ---
  for (const d of world.decor) {
    const sx = d.x - cam.x, sy = d.y - cam.y;
    if (sx < -60 || sx > VIEW_W + 60 || sy < -60 || sy > VIEW_H + 60) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(d.rot);
    ctx.scale(d.s, d.s);
    if (d.kind === 'tree') {
      ctx.strokeStyle = '#2a1d12'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -14); ctx.stroke();
      ctx.strokeStyle = '#ff7a2f'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(-9, -24); ctx.moveTo(0, -10); ctx.lineTo(9, -22); ctx.stroke();
      ctx.fillStyle = '#ffb347';
      ctx.beginPath(); ctx.arc(-9, -24, 2.5, 0, 7); ctx.arc(9, -22, 2.5, 0, 7); ctx.fill();
    } else if (d.kind === 'crack') {
      ctx.strokeStyle = '#ff5a1f'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-4, -6); ctx.lineTo(4, 2); ctx.lineTo(12, -4); ctx.stroke();
      ctx.fillStyle = 'rgba(255,120,40,0.5)';
      ctx.beginPath(); ctx.arc(0, 0, 3, 0, 7); ctx.fill();
    } else if (d.kind === 'shell') {
      ctx.fillStyle = '#cbb89a';
      ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.fill();
      ctx.strokeStyle = '#8a7a5a'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(0, 0, 3, 0, 7); ctx.stroke();
    } else {
      ctx.fillStyle = '#5a564e';
      ctx.beginPath(); ctx.arc(0, 0, 7, 0, 7); ctx.fill();
      ctx.fillStyle = '#6e6a60';
      ctx.beginPath(); ctx.arc(-2, -2, 4, 0, 7); ctx.fill();
    }
    ctx.restore();
  }

  // --- Scorched Ground (Tier 3): glowing patches the beam left behind ---
  if (beam) {
    for (const s of beam.scorched) {
      const sx = s.x - cam.x, sy = s.y - cam.y;
      if (sx < -40 || sx > VIEW_W + 40 || sy < -40 || sy > VIEW_H + 40) continue;
      ctx.fillStyle = `rgba(255,90,20,${0.35 * (s.t / BEAM.scorchLife)})`;
      ctx.beginPath(); ctx.arc(sx, sy, 30, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,180,60,0.7)';
      ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('SCORCHED', sx, sy + 3);
    }
  }

  // --- the Last Lighthouse: fixed landmark, pale stone + lamp + beam ---
  const lx = LIGHTHOUSE.x - cam.x, ly = LIGHTHOUSE.y - cam.y;
  if (lx > -140 && lx < VIEW_W + 140 && ly > -170 && ly < VIEW_H + 170) {
    ctx.fillStyle = '#cfc8b8';
    ctx.fillRect(lx - 16, ly - 78, 32, 78);
    ctx.fillStyle = '#8a3a2a';
    ctx.fillRect(lx - 16, ly - 58, 32, 12);
    ctx.fillRect(lx - 16, ly - 26, 32, 12);
    ctx.fillStyle = '#3a3230';
    ctx.fillRect(lx - 20, ly - 90, 40, 12);
    ctx.fillStyle = 'rgba(255,217,77,0.25)';
    ctx.beginPath(); ctx.arc(lx, ly - 80, 26, 0, 7); ctx.fill();
    ctx.fillStyle = beam && beam.on ? '#fff2a8' : '#ffd94d';
    ctx.beginPath(); ctx.arc(lx, ly - 80, 10, 0, 7); ctx.fill();
    ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText('THE LAST LIGHTHOUSE', lx, ly + 18);
  }

  // --- gather nodes ---
  for (const n of nodes) {
    const sx = n.x - cam.x, sy = n.y - cam.y;
    if (sx < -40 || sx > VIEW_W + 40 || sy < -40 || sy > VIEW_H + 40) continue;
    if (!n.ready) continue;
    const bob = Math.sin(n.bob) * 2;
    ctx.font = '26px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(n.emoji, sx, sy + bob);
    // Ready-to-gather ring when the player is close.
    const d = Math.hypot(n.x - player.x, n.y - player.y);
    if (d < 90) {
      ctx.strokeStyle = 'rgba(255,220,120,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(sx, sy + bob, 24 + Math.sin(n.bob * 2) * 2, 0, 7); ctx.stroke();
    }
  }

  // --- buildings ---
  for (const b of buildings) {
    const sx = b.x - cam.x, sy = b.y - cam.y;
    if (sx < -80 || sx > VIEW_W + 80 || sy < -80 || sy > VIEW_H + 80) continue;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (b.type === 'campfire') {
      const fl = 1 + Math.sin(state.elapsed * 9 + b.x) * 0.15;
      ctx.fillStyle = 'rgba(255,120,30,0.25)';
      ctx.beginPath(); ctx.arc(sx, sy, 34 * fl, 0, 7); ctx.fill();
      ctx.font = '34px serif'; ctx.fillText('\u{1F525}', sx, sy);
      ctx.fillStyle = '#8a7a5a';
      ctx.fillRect(sx - 16, sy + 12, 32, 5);
    } else if (b.type === 'wall') {
      ctx.fillStyle = '#7a5a34';
      ctx.fillRect(sx - 20, sy - 14, 40, 28);
      ctx.fillStyle = '#9a7a4a';
      ctx.fillRect(sx - 20, sy - 14, 40, 6);
      ctx.strokeStyle = '#5a4023'; ctx.lineWidth = 2;
      ctx.strokeRect(sx - 20, sy - 14, 40, 28);
    } else if (b.type === 'trap') {
      ctx.fillStyle = '#3a3a3a';
      ctx.fillRect(sx - 16, sy - 10, 32, 20);
      ctx.fillStyle = '#d8d8d8';
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath(); ctx.moveTo(sx + k * 10 - 4, sy + 8); ctx.lineTo(sx + k * 10, sy - 10); ctx.lineTo(sx + k * 10 + 4, sy + 8); ctx.fill();
      }
    } else if (b.type === 'raincatcher') {
      ctx.font = '30px serif'; ctx.fillText('\u{1FAA3}', sx, sy);
      ctx.fillStyle = '#6fb7ff';
      ctx.fillRect(sx - 12, sy + 8, 24, 4);
    } else if (b.type === 'lantern') {
      const fl = 1 + Math.sin(state.elapsed * 5 + b.y) * 0.1;
      ctx.fillStyle = 'rgba(255,180,60,0.22)';
      ctx.beginPath(); ctx.arc(sx, sy, 46 * fl, 0, 7); ctx.fill();
      ctx.font = '32px serif'; ctx.fillText('\u{1F3EE}', sx, sy);
    }
  }

  // --- enemies (v2: hidden ones show only red eyes + "?" in the dark) ---
  for (const e of enemies) {
    const sx = e.x - cam.x, sy = e.y - cam.y;
    if (sx < -60 || sx > VIEW_W + 60 || sy < -60 || sy > VIEW_H + 60) continue;
    const bob = Math.sin(e.bob) * 3;
    const hidden = e.hiddenInDark && !e.revealed && phase !== 'day';
    if (hidden) {
      // Only two red eyes in the dark, and a small "?" — the Beam reveals it.
      ctx.fillStyle = '#ff2a1a';
      ctx.beginPath(); ctx.arc(sx - 6, sy + bob, 3.5, 0, 7); ctx.arc(sx + 6, sy + bob, 3.5, 0, 7); ctx.fill();
      ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255,217,160,0.75)';
      ctx.fillText('?', sx, sy - 22 + bob);
      continue;
    }
    // Shadow + body.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(sx, sy + 14, 16, 6, 0, 0, 7); ctx.fill();
    if (e.id === 'wraith') {
      // Revealed Wraith: a tall hooded silhouette, not an emoji.
      const h = e.hitT > 0 ? '#ffffff' : '#2a2a3a';
      ctx.fillStyle = h;
      ctx.beginPath();
      ctx.moveTo(sx - 15, sy + 16);
      ctx.lineTo(sx - 9, sy - 22);
      ctx.quadraticCurveTo(sx, sy - 34, sx + 9, sy - 22);
      ctx.lineTo(sx + 15, sy + 16);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#0d0d18';
      ctx.beginPath(); ctx.arc(sx, sy - 20, 9, 0, 7); ctx.fill();
      ctx.fillStyle = '#ff2a1a';
      ctx.beginPath(); ctx.arc(sx - 3.5, sy - 21, 2, 0, 7); ctx.arc(sx + 3.5, sy - 21, 2, 0, 7); ctx.fill();
      ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#b9c4ff';
      ctx.fillText('WRAITH', sx, sy - 40 + bob);
    } else {
      const big = e.id === 'wolf';
      ctx.fillStyle = e.hitT > 0 ? '#ffffff' : e.color;
      ctx.beginPath(); ctx.arc(sx, sy + bob, e.id === 'crab' ? 20 : big ? 19 : 15, 0, 7); ctx.fill();
      ctx.font = e.id === 'crab' ? '26px serif' : big ? '30px serif' : '24px serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(e.emoji, sx, sy + bob);
      // HP bar + name.
      const w = 44;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(sx - w / 2, sy - 30 + bob, w, 5);
      ctx.fillStyle = e.hp / e.maxHp > 0.5 ? '#7fbf5a' : '#e5484d';
      ctx.fillRect(sx - w / 2, sy - 30 + bob, w * Math.max(0, e.hp / e.maxHp), 5);
      ctx.font = 'bold 11px sans-serif';
      ctx.fillStyle = '#ffd9a0';
      ctx.fillText(e.name.toUpperCase(), sx, sy - 38 + bob);
    }
    if (e.id === 'wraith') {
      // HP bar + name for the silhouette too.
      const w = 44;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(sx - w / 2, sy - 30 + bob, w, 5);
      ctx.fillStyle = e.hp / e.maxHp > 0.5 ? '#7fbf5a' : '#e5484d';
      ctx.fillRect(sx - w / 2, sy - 30 + bob, w * Math.max(0, e.hp / e.maxHp), 5);
    }
    // STAGGERED tag over a fleeing enemy.
    if (e.staggerT > 0) {
      ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#a8e6a1';
      ctx.fillText('STAGGERED', sx, sy - 50 + bob);
    }
  }

  // --- the Keeper ---
  const px = player.x - cam.x, py = player.y - cam.y;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(px, py + 16, 15, 6, 0, 0, 7); ctx.fill();
  ctx.fillStyle = player.hurtT > 0 ? '#ff8a7a' : '#e8c88a';
  ctx.beginPath(); ctx.arc(px, py, 15, 0, 7); ctx.fill();
  ctx.fillStyle = '#5a3a1a';
  ctx.beginPath(); ctx.arc(px, py - 4, 15, Math.PI, 0); ctx.fill(); // hood
  ctx.font = '20px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(player.gear.torch ? '\u{1F525}' : '\u{1F9D1}', px, py + 1);
  // Aim + weapon swing.
  if (player.attackCd > 0.2) {
    ctx.strokeStyle = 'rgba(255,220,140,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(px, py, 34, state.aimAngle - 0.9, state.aimAngle + 0.9);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffd9a0';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('KEEPER', px, py - 28);

  // --- ash particles ---
  ctx.fillStyle = 'rgba(220,210,200,0.5)';
  for (const p of particles) {
    const sx = p.x - cam.x, sy = p.y - cam.y;
    if (sx < -10 || sx > VIEW_W + 10 || sy < -10 || sy > VIEW_H + 10) continue;
    ctx.fillRect(sx, sy, p.s, p.s);
  }

  // --- the Beam cone (v2): a wedge of light from the lighthouse lamp ---
  const beamOn = beam && beam.on && phase !== 'day';
  if (beamOn) {
    const tier = tierDef(beam);
    const half = tier.cone * Math.PI / 180;
    const bx = LIGHTHOUSE.x - cam.x, by = LIGHTHOUSE.y - 80 - cam.y;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(bx, by, 0, bx, by, BEAM.length);
    g.addColorStop(0, 'rgba(255,240,170,0.55)');
    g.addColorStop(0.6, 'rgba(255,210,90,0.22)');
    g.addColorStop(1, 'rgba(255,210,90,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.arc(bx, by, BEAM.length, beam.angle - half, beam.angle + half);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    // Bright core line down the middle of the cone.
    ctx.strokeStyle = 'rgba(255,244,180,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(beam.angle) * BEAM.length, by + Math.sin(beam.angle) * BEAM.length);
    ctx.stroke();
  }

  // --- night: darkness with holes of light ---
  if (dark > 0.02) {
    if (!darkCanvas) darkCanvas = document.createElement('canvas');
    darkCanvas.width = VIEW_W; darkCanvas.height = VIEW_H;
    const dctx = darkCanvas.getContext('2d');
    dctx.clearRect(0, 0, VIEW_W, VIEW_H);
    dctx.fillStyle = `rgba(6,8,20,${0.66 * dark})`;
    dctx.fillRect(0, 0, VIEW_W, VIEW_H);
    dctx.globalCompositeOperation = 'destination-out';
    const cut = (x, y, r, a) => {
      const g = dctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(0,0,0,${a})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      dctx.fillStyle = g;
      dctx.beginPath(); dctx.arc(x, y, r, 0, 7); dctx.fill();
    };
    const pr = lightRadius(buildings, player);
    cut(px, py, pr, 0.95);
    for (const b of buildings) {
      if (b.light > 0) cut(b.x - cam.x, b.y - cam.y, b.light, 0.9);
    }
    // The Beam cone cuts a wedge out of the night.
    if (beamOn) {
      const tier = tierDef(beam);
      const half = tier.cone * Math.PI / 180;
      const bx = LIGHTHOUSE.x - cam.x, by = LIGHTHOUSE.y - 80 - cam.y;
      const g = dctx.createRadialGradient(bx, by, 0, bx, by, BEAM.length);
      g.addColorStop(0, 'rgba(0,0,0,0.98)');
      g.addColorStop(0.7, 'rgba(0,0,0,0.85)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      dctx.fillStyle = g;
      dctx.beginPath();
      dctx.moveTo(bx, by);
      dctx.arc(bx, by, BEAM.length, beam.angle - half, beam.angle + half);
      dctx.closePath(); dctx.fill();
    }
    dctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(darkCanvas, 0, 0);
    // Storm murk.
    if (world.storm.active) {
      ctx.fillStyle = 'rgba(120,110,100,0.25)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }

  // --- floating beam damage numbers ("-12", "+50") ---
  if (beam) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const f of beam.floaters) {
      const sx = f.x - cam.x, sy = f.y - cam.y;
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      ctx.font = 'bold 20px sans-serif';
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, sx, sy);
      ctx.globalAlpha = 1;
    }
  }

  // --- dusk tint ---
  if (phase === 'dusk') {
    ctx.fillStyle = 'rgba(255,90,30,0.08)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}
