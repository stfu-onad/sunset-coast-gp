// Sunset Coast Grand Prix — canvas renderer: track, cars, HUD, screens.
// The camera follows the player; the HUD is drawn on the canvas itself so
// screenshots capture the lap counter, speed readout and finish line.
import { HALF_WIDTH, TOTAL_LAPS, VIEW_H, VIEW_W } from './config.js';
import { pointAt } from './track.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_COUNTDOWN = 'countdown';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function fmtTime(ms) {
  const total = Math.max(0, ms);
  const m = Math.floor(total / 60000);
  const s = Math.floor((total % 60000) / 1000);
  const c = Math.floor((total % 1000) / 10);
  return `${m}:${String(s).padStart(2, '0')}.${String(c).padStart(2, '0')}`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas, track, random) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;

  // Scenery is scattered once, away from the asphalt.
  const trees = [];
  const stacks = [];
  const blobs = [];
  for (let i = 0; i < 90; i += 1) {
    const x = random.range(80, 2020);
    const y = random.range(420, 2120);
    let near = false;
    for (let s = 0; s < track.count; s += 6) {
      const p = track.samples[s];
      if (Math.hypot(p[0] - x, p[1] - y) < HALF_WIDTH + 46) {
        near = true;
        break;
      }
    }
    if (near) continue;
    if (random.next() < 0.62) trees.push({ x, y, r: random.range(13, 24), shade: random.next() });
    else blobs.push({ x, y, r: random.range(30, 90) });
  }
  // Tyre stacks guard the outside of the hairpin and the final corner.
  for (const at of [72, 76, 80, 210, 214, 218, 330, 334]) {
    const p = pointAt(track, at, HALF_WIDTH + 26);
    stacks.push({ x: p[0], y: p[1] });
  }

  function drawTrack(camX, camY) {
    const pts = track.samples;
    // Grass (screen space: the whole viewport, whatever the camera sees).
    ctx.fillStyle = '#4c9a52';
    ctx.fillRect(-40, -40, VIEW_W + 80, VIEW_H + 80);
    ctx.fillStyle = 'rgba(0,0,0,0.07)';
    for (const b of blobs) {
      ctx.beginPath();
      ctx.arc(b.x - camX, b.y - camY, b.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Sand fringe along the coast (bottom edge of the world).
    ctx.fillStyle = '#e8cf9a';
    ctx.fillRect(camX - 40, 2060 - camY, VIEW_W + 80, 120);
    ctx.fillStyle = '#7ec8e3';
    ctx.fillRect(camX - 40, 2140 - camY, VIEW_W + 80, 60);
    // Curb band, then asphalt, then edge lines and centre dashes.
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x - camX, y - camY);
      else ctx.lineTo(x - camX, y - camY);
    });
    ctx.closePath();
    ctx.strokeStyle = '#c8442e';
    ctx.lineWidth = HALF_WIDTH * 2 + 16;
    ctx.stroke();
    ctx.strokeStyle = '#3b4048';
    ctx.lineWidth = HALF_WIDTH * 2;
    ctx.stroke();
    ctx.strokeStyle = '#565e6a';
    ctx.lineWidth = HALF_WIDTH * 2 - 26;
    ctx.stroke();
    // Red/white curb ticks on both edges.
    for (let i = 0; i < track.count; i += 5) {
      const even = (i / 5) % 2 === 0;
      ctx.strokeStyle = even ? '#f2f2f2' : '#d83a24';
      ctx.lineWidth = 9;
      for (const side of [-1, 1]) {
        const [x, y] = pointAt(track, i, side * (HALF_WIDTH + 6));
        const [x2, y2] = pointAt(track, i + 4, side * (HALF_WIDTH + 6));
        ctx.beginPath();
        ctx.moveTo(x - camX, y - camY);
        ctx.lineTo(x2 - camX, y2 - camY);
        ctx.stroke();
      }
    }
    // Centre dashes.
    ctx.strokeStyle = 'rgba(255,214,64,0.85)';
    ctx.lineWidth = 4;
    ctx.setLineDash([26, 34]);
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x - camX, y - camY);
      else ctx.lineTo(x - camX, y - camY);
    });
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);
    // Start / finish line: a chequered band across the track.
    const p0 = track.samples[0];
    const h = track.heading[0];
    const dx = Math.cos(h);
    const dy = Math.sin(h);
    const nx = -dy;
    const ny = dx;
    for (let r = 0; r < 2; r += 1) {
      for (let c = 0; c < 10; c += 1) {
        const off = -HALF_WIDTH + c * (HALF_WIDTH * 2 / 10);
        const along = r * 11 - 11;
        ctx.fillStyle = (r + c) % 2 === 0 ? '#111' : '#fff';
        ctx.fillRect(
          p0[0] + dx * along + nx * off - camX,
          p0[1] + dy * along + ny * off - camY,
          HALF_WIDTH * 2 / 10 + 1, 12,
        );
      }
    }
    // Tyre stacks and trees.
    for (const s of stacks) {
      ctx.fillStyle = '#22252a';
      ctx.beginPath();
      ctx.arc(s.x - camX, s.y - camY, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a3e46';
      ctx.beginPath();
      ctx.arc(s.x - camX, s.y - camY, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const t of trees) {
      ctx.fillStyle = t.shade < 0.5 ? '#2e7d32' : '#388e3c';
      ctx.beginPath();
      ctx.arc(t.x - camX, t.y - camY, t.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.arc(t.x - camX - t.r * 0.3, t.y - camY - t.r * 0.3, t.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    // Grandstand beside the start straight.
    const g = pointAt(track, 6, -(HALF_WIDTH + 70));
    ctx.save();
    ctx.translate(g[0] - camX, g[1] - camY);
    ctx.rotate(track.heading[6]);
    ctx.fillStyle = '#8d6e63';
    ctx.fillRect(-90, -26, 180, 52);
    ctx.fillStyle = '#ff7043';
    ctx.fillRect(-90, -26, 180, 10);
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 9; i += 1) ctx.fillRect(-82 + i * 20, -12, 10, 8);
    ctx.restore();
  }

  function drawCar(car, camX, camY) {
    const x = car.x - camX;
    const y = car.y - camY;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(car.angle);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(2, 3, 22, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body: nose to the right, silhouette told apart by colour.
    ctx.fillStyle = car.def.color;
    roundRect(ctx, -21, -11, 42, 22, 7);
    ctx.fill();
    ctx.fillStyle = car.def.roof;
    roundRect(ctx, -8, -9, 18, 18, 5);
    ctx.fill();
    ctx.fillStyle = 'rgba(20,30,50,0.85)';
    ctx.fillRect(6, -8, 5, 16);
    ctx.fillStyle = '#fff';
    ctx.fillRect(-19, -11, 3, 22);
    // Wheels.
    ctx.fillStyle = '#14161a';
    ctx.fillRect(-15, -14, 9, 5);
    ctx.fillRect(8, -14, 9, 5);
    ctx.fillRect(-15, 9, 9, 5);
    ctx.fillRect(8, 9, 9, 5);
    ctx.restore();
    // Name tag above the car.
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = car.def.player ? '#fff' : 'rgba(255,255,255,0.85)';
    ctx.fillText(car.def.player ? 'YOU' : car.def.name, x, y - 24);
    if (car.def.player) {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 26, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawMinimap(race, x, y, w, h) {
    ctx.save();
    ctx.fillStyle = 'rgba(10,14,20,0.72)';
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    const pts = track.samples;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const [px, py] of pts) {
      if (px < minX) minX = px;
      if (py < minY) minY = py;
      if (px > maxX) maxX = px;
      if (py > maxY) maxY = py;
    }
    const sx = (w - 16) / (maxX - minX);
    const sy = (h - 16) / (maxY - minY);
    const s = Math.min(sx, sy);
    const ox = x + 8 + ((w - 16) - (maxX - minX) * s) / 2;
    const oy = y + 8 + ((h - 16) - (maxY - minY) * s) / 2;
    ctx.strokeStyle = '#e8e8e8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    pts.forEach(([px, py], i) => {
      const mx = ox + (px - minX) * s;
      const my = oy + (py - minY) * s;
      if (i === 0) ctx.moveTo(mx, my);
      else ctx.lineTo(mx, my);
    });
    ctx.closePath();
    ctx.stroke();
    for (const car of race.cars) {
      ctx.fillStyle = car.def.color;
      ctx.beginPath();
      ctx.arc(ox + (car.x - minX) * s, oy + (car.y - minY) * s, car.def.player ? 5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
      if (car.def.player) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(8,12,20,0.72)';
    roundRect(ctx, x, y, w, h, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function drawHud(race, view) {
    const p = race.player;
    // Lap counter, top left — big enough to read at a glance.
    panel(16, 14, 210, 74);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('LAP', 32, 36);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText(`${Math.min(p.lap, TOTAL_LAPS)} / ${TOTAL_LAPS}`, 32, 70);
    // Race clock, top centre.
    panel(VIEW_W / 2 - 90, 14, 180, 46);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(fmtTime(race.time * 1000), VIEW_W / 2, 46);
    // Position, top right.
    const pos = race.playerPosition();
    panel(VIEW_W - 226, 14, 210, 74);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('POSITION', VIEW_W - 32, 36);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText(`P${pos} / ${race.cars.length}`, VIEW_W - 32, 70);
    // Speed readout, bottom left.
    const kmh = Math.round(Math.abs(p.speed) * 0.62);
    panel(16, VIEW_H - 96, 230, 82);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px system-ui, sans-serif';
    const numW = ctx.measureText(String(kmh)).width;
    ctx.fillText(String(kmh), 32, VIEW_H - 44);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText('km/h', 32 + numW + 10, VIEW_H - 44);
    // Speed bar.
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(32, VIEW_H - 30, 198, 8);
    ctx.fillStyle = p.drifting ? '#ff7043' : '#ffd23e';
    ctx.fillRect(32, VIEW_H - 30, 198 * Math.min(1, Math.abs(p.speed) / 560), 8);
    // Best lap, bottom centre-left.
    if (view.bestLapMs) {
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillText(`BEST LAP  ${fmtTime(view.bestLapMs)}`, 262, VIEW_H - 56);
    }
    if (view.muted) {
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText('MUTED (M)', 262, VIEW_H - 34);
    }
    drawMinimap(race, VIEW_W - 226, VIEW_H - 150, 210, 136);
    // Banners.
    if (view.banner) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 52px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillText(view.banner, VIEW_W / 2 + 3, 213);
      ctx.fillStyle = view.bannerColor || '#ffd23e';
      ctx.fillText(view.banner, VIEW_W / 2, 210);
    }
    if (p.wrongWay && view.screen === SCREEN_PLAY) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.fillStyle = '#ff5252';
      ctx.fillText('⚠ WRONG WAY — TURN AROUND', VIEW_W / 2, 250);
    }
    if (view.screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 54px system-ui, sans-serif';
      ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2 - 10);
      ctx.font = '20px system-ui, sans-serif';
      ctx.fillText('P to resume  •  R to reset to the track', VIEW_W / 2, VIEW_H / 2 + 30);
    }
  }

  function drawTitle(race, view) {
    ctx.fillStyle = 'rgba(8,14,24,0.62)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('M A K E . F U N   P R E S E N T S', VIEW_W / 2, 128);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 72px system-ui, sans-serif';
    ctx.fillText('SUNSET COAST', VIEW_W / 2, 210);
    ctx.fillStyle = '#ff5a3c';
    ctx.fillText('GRAND PRIX', VIEW_W / 2, 286);
    ctx.fillStyle = '#ffe9b0';
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText('Six cars. Three laps. One coastal circuit — brake late, drift the hairpin, own the coast.', VIEW_W / 2, 330);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('Press SPACE or click to start', VIEW_W / 2, 420);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('↑ / W accelerate   ↓ / S brake   ← → steer   SPACE drift   R reset   P pause   M mute', VIEW_W / 2, 462);
    if (view.bestLapMs) {
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillText(`Best lap: ${fmtTime(view.bestLapMs)}`, VIEW_W / 2, 500);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Coral (you) starts at the back of the grid — fight through all five rivals.', VIEW_W / 2, 540);
  }

  function drawOver(race, view) {
    ctx.fillStyle = 'rgba(8,14,24,0.68)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const order = race.positions();
    const pos = race.playerPosition();
    ctx.textAlign = 'center';
    ctx.fillStyle = pos === 1 ? '#ffd23e' : '#fff';
    ctx.font = 'bold 58px system-ui, sans-serif';
    ctx.fillText(pos === 1 ? '🏆 YOU WIN!' : `FINISH — P${pos}`, VIEW_W / 2, 118);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(
      pos === 1 ? 'Champion of the Sunset Coast — the coast is yours.' : 'Race complete. The coast remembers every overtake.',
      VIEW_W / 2, 152,
    );
    const x0 = VIEW_W / 2 - 260;
    ctx.textAlign = 'left';
    order.forEach((car, i) => {
      const y = 196 + i * 44;
      if (car.def.player) {
        ctx.fillStyle = 'rgba(255,210,62,0.25)';
        roundRect(ctx, x0 - 16, y - 28, 552, 40, 8);
        ctx.fill();
      }
      ctx.fillStyle = car.def.color;
      ctx.beginPath();
      ctx.arc(x0 + 8, y - 12, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText(`P${i + 1}`, x0 + 30, y);
      ctx.fillText(car.def.player ? 'YOU — Coral' : `${car.def.name} — ${car.def.driver}`, x0 + 96, y);
      ctx.textAlign = 'right';
      ctx.fillText(car.finished ? fmtTime(car.finishTime * 1000) : '—', x0 + 520, y);
      ctx.textAlign = 'left';
    });
    const best = view.bestLapMs;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(best ? `Best lap: ${fmtTime(best)}` : 'No lap recorded yet', VIEW_W / 2, 196 + order.length * 44 + 24);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('Press ENTER or R to race again', VIEW_W / 2, 196 + order.length * 44 + 62);
  }

  return {
    draw(race, view) {
      const p = race.player;
      // The camera always centres on the player, never a fixed box: a car
      // that runs wide off the track stays on screen and can steer back.
      const camX = p.x - VIEW_W / 2;
      const camY = p.y - VIEW_H / 2;
      drawTrack(camX, camY);
      // Skid marks fade with their life.
      for (const s of race.skids) {
        ctx.save();
        ctx.translate(s.x - camX, s.y - camY);
        ctx.rotate(s.angle);
        ctx.fillStyle = `rgba(20,20,24,${0.35 * (s.life / 2.2)})`;
        ctx.fillRect(-14, -13, 26, 4);
        ctx.fillRect(-14, 9, 26, 4);
        ctx.restore();
      }
      // Cars behind the player first so the player draws on top.
      const sorted = [...race.cars].sort((a, b) => (a.def.player ? 1 : 0) - (b.def.player ? 1 : 0));
      for (const car of sorted) drawCar(car, camX, camY);
      for (const pt of race.particles) {
        const a = Math.max(0, pt.life / pt.max);
        ctx.fillStyle = pt.kind === 'spark' ? `rgba(255,200,60,${a})` : pt.kind === 'dust' ? `rgba(210,180,140,${a * 0.7})` : `rgba(230,230,230,${a * 0.5})`;
        ctx.beginPath();
        ctx.arc(pt.x - camX, pt.y - camY, pt.size * (1.6 - a * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
      if (view.screen === SCREEN_TITLE) drawTitle(race, view);
      else if (view.screen === SCREEN_OVER) drawOver(race, view);
      else drawHud(race, view);
    },
  };
}
