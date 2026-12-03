// Sunset Coast Grand Prix — all drawing.
// Canvas 2D, camera follows the player's car. The world is a sunset coast:
// grass, a sandy beach and the sea along the east edge, with the asphalt
// loop on top. HUD stays in screen space, off the road.
import { CONFIG } from './config.js';
import { TRACK, finishLineEnds, trackPointAt } from './track.js';

const W = CONFIG.canvasWidth;
const H = CONFIG.canvasHeight;

// Lighthouse at the hairpin: 150 px off the road toward the middle of the
// loop, so it sits on the grass inside the circuit, never on the asphalt.
const LIGHTHOUSE = (() => {
  const p = trackPointAt(TRACK.totalLength * 0.44);
  const dx = CONFIG.worldWidth / 2 - p.x;
  const dy = CONFIG.worldHeight / 2 - p.y;
  const d = Math.hypot(dx, dy) || 1;
  return { x: p.x + (dx / d) * 150, y: p.y + (dy / d) * 150 };
})();

// Palm trees planted off the road, fixed spots so every render agrees.
const PALMS = [
  [420, 700], [700, 900], [1050, 1250], [1500, 1250], [1900, 1250],
  [2280, 900], [2100, 1250], [600, 1400], [1600, 700], [900, 950],
  [1250, 950], [1750, 950], [2350, 1250], [500, 1100], [2050, 700],
];

function fmtTime(seconds) {
  if (!seconds || !isFinite(seconds)) return '--:--.--';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

function ordinal(n) {
  return n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`;
}

// ---- world ----

function drawBackground(ctx, cam, t) {
  // Sky-tinted grass across the whole visible area.
  ctx.fillStyle = CONFIG.grass;
  ctx.fillRect(cam.x - W / 2 - 40, cam.y - H / 2 - 40, W + 80, H + 80);
  // Sea along the east edge, with a sand beach between it and the road.
  ctx.fillStyle = CONFIG.sand;
  ctx.fillRect(2500, 0, 140, CONFIG.worldHeight);
  ctx.fillStyle = CONFIG.sea;
  ctx.fillRect(2640, 0, 400, CONFIG.worldHeight);
  // Waves roll slowly down the sea; the offset follows race time, so a
  // frozen screenshot stays identical while live play moves.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 3;
  const off = (t * 18) % 260;
  for (let y = -140 + off; y < CONFIG.worldHeight + 140; y += 260) {
    ctx.beginPath();
    ctx.arc(2700, y, 42, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  // Lighthouse at the hairpin, beam sweeping with race time.
  drawLighthouse(ctx, t);
  // Palm trees.
  for (const [x, y] of PALMS) {
    ctx.fillStyle = '#6b4a2b';
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3f8f3a';
    ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#57a84e';
    ctx.beginPath(); ctx.arc(x - 5, y - 5, 9, 0, Math.PI * 2); ctx.fill();
  }
}

function drawLighthouse(ctx, t) {
  const lx = LIGHTHOUSE.x;
  const ly = LIGHTHOUSE.y;
  // Rocks at the base.
  ctx.fillStyle = '#8a8f96';
  ctx.beginPath(); ctx.arc(lx - 18, ly + 20, 10, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(lx + 20, ly + 22, 12, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(lx + 4, ly + 26, 9, 0, Math.PI * 2); ctx.fill();
  // Rotating beam, sweeping with race time.
  const angle = t * 0.9;
  ctx.save();
  ctx.translate(lx, ly - 34);
  ctx.rotate(angle);
  ctx.fillStyle = 'rgba(255,240,150,0.20)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(260, -26);
  ctx.lineTo(260, 26);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Tower: white with red bands, dark cap, bright lamp.
  ctx.fillStyle = '#f8f4e8';
  ctx.fillRect(lx - 9, ly - 34, 18, 52);
  ctx.fillStyle = '#e8442e';
  ctx.fillRect(lx - 9, ly - 22, 18, 10);
  ctx.fillRect(lx - 9, ly - 2, 18, 10);
  ctx.fillStyle = '#1d2733';
  ctx.fillRect(lx - 11, ly - 40, 22, 8);
  ctx.fillStyle = '#ffe98a';
  ctx.beginPath(); ctx.arc(lx, ly - 36, 6, 0, Math.PI * 2); ctx.fill();
}

// Seagulls crossing the sky: small white "v" shapes, wings flapping with
// race time, bobbing gently as they cross.
function drawGulls(ctx, race) {
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (const g of race.gulls) {
    const bob = Math.sin(race.raceTime * 1.8 + g.phase) * 6;
    const flap = Math.sin(race.raceTime * 6 + g.phase) * 4;
    const x = g.x;
    const y = g.y + bob;
    ctx.beginPath();
    ctx.moveTo(x - 11, y - flap);
    ctx.quadraticCurveTo(x - 5, y - 6 - flap, x, y);
    ctx.quadraticCurveTo(x + 5, y - 6 - flap, x + 11, y - flap);
    ctx.stroke();
  }
}

function traceTrack(ctx) {
  const pts = TRACK.points;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
}

function drawTrack(ctx) {
  // Pale edge, then asphalt, then a dashed centre line.
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  traceTrack(ctx);
  ctx.strokeStyle = CONFIG.asphaltEdge;
  ctx.lineWidth = CONFIG.trackWidth + 16;
  ctx.stroke();
  traceTrack(ctx);
  ctx.strokeStyle = CONFIG.asphalt;
  ctx.lineWidth = CONFIG.trackWidth;
  ctx.stroke();
  traceTrack(ctx);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 4;
  ctx.setLineDash([34, 30]);
  ctx.stroke();
  ctx.setLineDash([]);
  // "SUNSET COAST" painted on the long straight.
  ctx.save();
  ctx.translate(1150, 1540);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('S U N S E T   C O A S T', 0, 0);
  ctx.restore();
  drawFinishLine(ctx);
}

function drawFinishLine(ctx) {
  const f = finishLineEnds();
  const rows = 2;
  const cols = 8;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const t = (c + 0.5) / cols;
      const x = f.ax + (f.bx - f.ax) * t;
      const y = f.ay + (f.by - f.ay) * t;
      const along = r === 0 ? 10 : -10;
      const hx = Math.cos(f.heading);
      const hy = Math.sin(f.heading);
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111111' : '#ffffff';
      ctx.fillRect(x - 8 + hx * along, y - 8 + hy * along, 16, 16);
    }
  }
}

function drawMarks(ctx, marks) {
  ctx.strokeStyle = '#1c1c1c';
  ctx.lineCap = 'round';
  for (const m of marks) {
    ctx.globalAlpha = m.alpha * 0.55;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(m.x1, m.y1);
    ctx.lineTo(m.x2, m.y2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawDust(ctx, dust) {
  for (const p of dust) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife) * 0.45;
    ctx.fillStyle = '#e8d9b0';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// One car, top-down. Silhouettes differ: dart (pointed nose), boxy
// (square shoulders), sleek (long rounded nose).
function drawCar(ctx, car, isPlayer) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.heading + (car.driftVisual || 0));
  const L = 46;
  const Wd = 24;
  // Wheels.
  ctx.fillStyle = '#151515';
  ctx.fillRect(-L / 2 + 4, -Wd / 2 - 4, 12, 7);
  ctx.fillRect(-L / 2 + 4, Wd / 2 - 3, 12, 7);
  ctx.fillRect(L / 2 - 16, -Wd / 2 - 4, 12, 7);
  ctx.fillRect(L / 2 - 16, Wd / 2 - 3, 12, 7);
  // Body by silhouette.
  ctx.fillStyle = car.colour;
  ctx.beginPath();
  if (car.body === 'dart') {
    ctx.moveTo(L / 2 + 4, 0);
    ctx.lineTo(L / 2 - 12, -Wd / 2);
    ctx.lineTo(-L / 2, -Wd / 2);
    ctx.lineTo(-L / 2, Wd / 2);
    ctx.lineTo(L / 2 - 12, Wd / 2);
  } else if (car.body === 'boxy') {
    ctx.moveTo(L / 2, -Wd / 2 + 4);
    ctx.lineTo(L / 2, Wd / 2 - 4);
    ctx.lineTo(-L / 2, Wd / 2);
    ctx.lineTo(-L / 2, -Wd / 2);
  } else {
    ctx.moveTo(L / 2 + 2, -6);
    ctx.quadraticCurveTo(L / 2 - 6, -Wd / 2, -L / 2 + 8, -Wd / 2);
    ctx.lineTo(-L / 2, Wd / 2);
    ctx.quadraticCurveTo(L / 2 - 6, Wd / 2, L / 2 + 2, 6);
  }
  ctx.closePath();
  ctx.fill();
  // Cabin + stripe.
  ctx.fillStyle = '#1d2733';
  ctx.fillRect(-8, -9, 16, 18);
  ctx.fillStyle = car.dark;
  ctx.fillRect(-L / 2 + 2, -3, L - 8, 6);
  // Headlights.
  ctx.fillStyle = '#fff8c0';
  ctx.fillRect(L / 2 - 2, -Wd / 2 + 3, 3, 5);
  ctx.fillRect(L / 2 - 2, Wd / 2 - 8, 3, 5);
  if (isPlayer) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.stroke();
    // Slipstream: a green ring says the draft is working.
    if (car.slipstream) {
      ctx.strokeStyle = '#7dff6a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 40, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
  // Name tag above the car, on a dark pill so it reads over any ground.
  const label = car.name;
  ctx.font = 'bold 13px sans-serif';
  const labelW = ctx.measureText(label).width + 12;
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(car.x - labelW / 2, car.y - 56, labelW, 18);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(label, car.x, car.y - 42);
  ctx.textAlign = 'left';
}

// Ghost of the player's best lap: a translucent white silhouette at the
// spot the ghost was at this far into the lap.
function drawGhostCar(ctx, race) {
  const ghost = race.ghost;
  if (!ghost || race.mode !== 'racing') return;
  const p = race.cars[0];
  if (p.lapStart <= 0 || p.finished) return;
  const t = race.raceTime - p.lapStart;
  let best = null;
  let bestDt = Infinity;
  for (const s of ghost) {
    const dt = Math.abs(s.t - t);
    if (dt < bestDt) { bestDt = dt; best = s; }
  }
  if (!best || bestDt > 0.5) return;
  ctx.save();
  ctx.globalAlpha = 0.32;
  ctx.translate(best.x, best.y);
  ctx.rotate(best.heading);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(27, 0);
  ctx.lineTo(15, -12);
  ctx.lineTo(-23, -12);
  ctx.lineTo(-23, 12);
  ctx.lineTo(15, 12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.font = 'bold 11px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.textAlign = 'center';
  ctx.fillText('GHOST', best.x, best.y - 34);
  ctx.textAlign = 'left';
}

// ---- HUD (screen space) ----

function drawHud(ctx, race) {
  const p = race.cars[0];
  ctx.fillStyle = 'rgba(10,14,22,0.82)';
  ctx.fillRect(0, 0, W, 78);
  ctx.fillStyle = '#ffb347';
  ctx.fillRect(0, 78, W, 4);
  // Lap.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LAP', 24, 30);
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText(`${Math.min(p.lap, CONFIG.totalLaps)}/${CONFIG.totalLaps}`, 24, 66);
  // Position.
  const pos = race.positions.indexOf(0) + 1;
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = '#9fb4c8';
  ctx.fillText('POSITION', 210, 30);
  ctx.font = 'bold 40px sans-serif';
  ctx.fillStyle = pos === 1 ? '#ffd94d' : '#ffffff';
  ctx.fillText(ordinal(pos), 210, 66);
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = '#9fb4c8';
  ctx.fillText('of 4', 300, 66);
  // Times.
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = '#9fb4c8';
  ctx.fillText('BEST LAP', 430, 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(fmtTime(p.bestLap), 430, 62);
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = '#9fb4c8';
  ctx.fillText('LAST LAP', 580, 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(fmtTime(p.lastLap), 580, 62);
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = '#9fb4c8';
  ctx.fillText('RACE TIME', 730, 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(fmtTime(race.raceTime), 730, 62);
  // Speed, big on the right.
  const kmh = Math.round(Math.abs(p.speed) * CONFIG.kmhFactor);
  ctx.textAlign = 'right';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${kmh}`, 1150, 62);
  ctx.font = 'bold 18px sans-serif';
  ctx.fillStyle = '#9fb4c8';
  ctx.fillText('km/h', 1240, 62);
  ctx.textAlign = 'left';
  // Standings panel, left edge under the bar.
  ctx.fillStyle = 'rgba(10,14,22,0.72)';
  ctx.fillRect(16, 100, 190, 118);
  ctx.font = 'bold 14px sans-serif';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('STANDINGS', 28, 122);
  race.positions.forEach((carIdx, rank) => {
    const car = race.cars[carIdx];
    const y = 146 + rank * 22;
    ctx.fillStyle = car.colour;
    ctx.fillRect(28, y - 11, 14, 14);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`${rank + 1}. ${car.name}`, 50, y + 2);
  });
  // Off-track warning.
  if (p.offTrack && race.mode === 'racing') {
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = '#ff5a3c';
    ctx.fillText('OFF TRACK — SLOW!', W / 2, 140);
    ctx.textAlign = 'left';
  }
  // Final lap banner.
  if (p.lap === CONFIG.totalLaps && race.mode === 'racing' && !p.finished) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillStyle = '#ffd94d';
    ctx.fillText('FINAL LAP', W / 2, 140);
    ctx.textAlign = 'left';
  }
  // Slipstream: the draft is working, free speed.
  if (p.slipstream && race.mode === 'racing' && !p.finished) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillStyle = '#7dff6a';
    ctx.fillText('SLIPSTREAM!', W / 2, 176);
    ctx.textAlign = 'left';
  }
  // Photo finish: the slow-mo beat before the results screen.
  if (race.photoFinish && race.mode === 'racing') {
    ctx.textAlign = 'center';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillStyle = '#ffd94d';
    ctx.fillText('PHOTO FINISH!', W / 2, 230);
    ctx.textAlign = 'left';
  }
  drawMinimap(ctx, race);
}

function drawMinimap(ctx, race) {
  const mw = 230;
  const mh = 160;
  const ox = W - mw - 16;
  const oy = H - mh - 16;
  ctx.fillStyle = 'rgba(10,14,22,0.72)';
  ctx.fillRect(ox - 8, oy - 8, mw + 16, mh + 16);
  const sx = mw / CONFIG.worldWidth;
  const sy = mh / CONFIG.worldHeight;
  ctx.strokeStyle = '#f4f1e6';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  TRACK.points.forEach((pt, i) => {
    const x = ox + pt.x * sx;
    const y = oy + pt.y * sy;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.stroke();
  for (const car of race.cars) {
    ctx.fillStyle = car.colour;
    ctx.beginPath();
    ctx.arc(ox + car.x * sx, oy + car.y * sy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function drawCountdown(ctx, race) {
  const cx = W / 2;
  const cy = 190;
  const lit = race.countdownStep; // 0,1,2 = lights on; 3 = GO
  for (let i = 0; i < 3; i++) {
    const x = cx + (i - 1) * 72;
    ctx.beginPath();
    ctx.arc(x, cy, 26, 0, Math.PI * 2);
    ctx.fillStyle = i < lit ? '#ff3b30' : '#3a3f46';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillStyle = lit >= 3 ? '#7dff6a' : '#ffffff';
  ctx.fillText(lit >= 3 ? 'GO!' : `${3 - lit}`, cx, cy + 90);
  ctx.textAlign = 'left';
}

// ---- screens ----

function drawButton(ctx, rect, label, hovered) {
  ctx.fillStyle = hovered ? '#ffb347' : '#ff8c2e';
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
  ctx.fillStyle = '#1a1206';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function drawTitle(ctx, race, buttons) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#ff7e3d');
  grad.addColorStop(0.55, '#c94b6d');
  grad.addColorStop(1, '#3a2b5c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // The circuit, drawn small as the title art.
  ctx.save();
  ctx.translate(W / 2, 330);
  ctx.scale(0.19, 0.19);
  ctx.translate(-1350, -950);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  traceTrack(ctx);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = CONFIG.trackWidth + 16;
  ctx.stroke();
  traceTrack(ctx);
  ctx.strokeStyle = CONFIG.asphalt;
  ctx.lineWidth = CONFIG.trackWidth;
  ctx.stroke();
  ctx.restore();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('SUNSET COAST', W / 2, 120);
  ctx.font = 'bold 64px sans-serif';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('GRAND PRIX', W / 2, 190);
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = '#ffe9c9';
  ctx.fillText('3 laps · 4 cars · one coastal circuit — brake early, win late', W / 2, 470);
  drawButton(ctx, buttons.start, 'START RACE', race.hover === 'start');
  drawButton(ctx, buttons.howto, 'HOW TO PLAY', race.hover === 'howto');
  ctx.textAlign = 'center';
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#ffe9c9';
  ctx.fillText('Arrows / WASD drive · Down brake & reverse · R restart · M mute', W / 2, 700);
  ctx.fillText('Beat Mira, Basko and Luna around the Sunset Coast loop.', W / 2, 732);
  ctx.textAlign = 'left';
}

function drawHowTo(ctx, race, buttons) {
  ctx.fillStyle = 'rgba(20,16,40,0.96)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText('HOW TO PLAY', W / 2, 110);
  ctx.fillStyle = '#ffffff';
  ctx.font = '22px sans-serif';
  const lines = [
    'Drive with Arrow keys or WASD. Up accelerates, Down brakes (and reverses).',
    'Steer with Left / Right. Steering bites less at top speed — slow down first.',
    'Corners reward braking early: carry too much speed and you slide onto the grass,',
    'where grip falls away and the clock runs against you.',
    'Drift hard through a corner to leave tyre marks and dust — but it costs speed.',
    'Tuck in right behind a rival to catch their slipstream: free speed, green ring.',
    'Set a best lap and a ghost of it races beside you on the next lap.',
    '3 laps around the Sunset Coast loop. Cross the chequered line to finish.',
    'First across the line wins. A close finish plays out in slow motion.',
    'R restarts the race, M mutes the engine.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, W / 2, 190 + i * 42));
  drawButton(ctx, buttons.back, 'BACK', race.hover === 'back');
  ctx.textAlign = 'left';
}

function drawResults(ctx, race, buttons) {
  ctx.fillStyle = 'rgba(8,10,18,0.72)';
  ctx.fillRect(0, 0, W, H);
  const panel = { x: 340, y: 110, w: 600, h: 540 };
  ctx.fillStyle = '#141a26';
  ctx.fillRect(panel.x, panel.y, panel.w, panel.h);
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 4;
  ctx.strokeRect(panel.x, panel.y, panel.w, panel.h);
  const p = race.cars[0];
  const pos = race.positions.indexOf(0) + 1;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText(pos === 1 ? 'YOU WIN!' : 'RACE OVER', W / 2, panel.y + 62);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(`You finished ${ordinal(pos)} of 4`, W / 2, panel.y + 122);
  ctx.font = '24px sans-serif';
  ctx.fillText(`Total time  ${fmtTime(p.finishTime || race.raceTime)}`, W / 2, panel.y + 182);
  ctx.fillText(`Best lap  ${fmtTime(p.bestLap)}`, W / 2, panel.y + 222);
  ctx.fillText(`Last lap  ${fmtTime(p.lastLap)}`, W / 2, panel.y + 262);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#9fb4c8';
  ctx.fillText('FINAL STANDINGS', W / 2, panel.y + 310);
  race.positions.forEach((carIdx, rank) => {
    const car = race.cars[carIdx];
    ctx.fillStyle = '#ffffff';
    ctx.font = '22px sans-serif';
    const time = car.finishTime ? fmtTime(car.finishTime) : 'racing…';
    ctx.fillText(`${rank + 1}. ${car.name} — ${time}`, W / 2, panel.y + 344 + rank * 30);
  });
  drawButton(ctx, buttons.restart, 'RACE AGAIN', race.hover === 'restart');
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#9fb4c8';
  ctx.fillText('or press R', W / 2, panel.y + 532);
  ctx.textAlign = 'left';
}

// ---- main render entry ----

export function render(ctx, race, buttons) {
  ctx.clearRect(0, 0, W, H);
  if (race.mode === 'title') {
    drawTitle(ctx, race, buttons);
    return;
  }
  if (race.mode === 'howto') {
    drawHowTo(ctx, race, buttons);
    return;
  }
  // World view with a camera on the player.
  const cam = race.camera;
  ctx.save();
  ctx.translate(W / 2 - cam.x, H / 2 - cam.y);
  drawBackground(ctx, cam, race.raceTime);
  drawTrack(ctx);
  drawMarks(ctx, race.marks);
  drawDust(ctx, race.dust);
  drawGulls(ctx, race);
  drawGhostCar(ctx, race);
  for (const car of race.cars) drawCar(ctx, car, car === race.cars[0]);
  ctx.restore();
  drawHud(ctx, race);
  if (race.mode === 'countdown') drawCountdown(ctx, race);
  if (race.mode === 'finished') drawResults(ctx, race, buttons);
}

export { fmtTime, ordinal };
