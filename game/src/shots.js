// Sunset Coast Grand Prix — deterministic screenshot staging.
// ?shot=cover|play|end|title (plus &seed=) places the game in a fixed,
// fully scripted scene so every capture is byte-identical across runs:
// fixed car positions, fixed lap and times, no animation phase, and the
// page title set to "shot-ready" once the frame is drawn.
import { CONFIG } from './config.js';
import { trackPointAt, TRACK } from './track.js';

function placeCarAtProgress(car, progress, lateral, speed) {
  const p = trackPointAt(progress);
  const nx = Math.cos(p.heading + Math.PI / 2);
  const ny = Math.sin(p.heading + Math.PI / 2);
  car.x = p.x + nx * lateral;
  car.y = p.y + ny * lateral;
  car.heading = p.heading;
  car.speed = speed;
  car.progress = progress;
  car.trackIndex = p.index;
  car.offTrack = Math.abs(lateral) > CONFIG.trackWidth / 2;
}

export function applyShot(race, shot, seed) {
  // Deterministic pseudo-randomness for any staged jitter.
  let s = (seed * 2654435761) >>> 0;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const total = TRACK.totalLength;
  if (shot === 'cover') {
    // Mid-race on the long straight, lap 2, field bunched, player 2nd.
    race.mode = 'racing';
    race.raceTime = 74.32;
    const cars = race.cars;
    placeCarAtProgress(cars[1], total * 0.30 + 260, -20, 470); // Mira leads
    placeCarAtProgress(cars[0], total * 0.30 + 150, 24, 485); // player close
    placeCarAtProgress(cars[2], total * 0.30 + 40, -28, 460);
    placeCarAtProgress(cars[3], total * 0.30 - 60, 18, 450);
    cars[0].lap = 2; cars[1].lap = 2; cars[2].lap = 2; cars[3].lap = 2;
    cars[0].bestLap = 36.41; cars[0].lastLap = 37.02;
    cars[0].lapStart = 74.32 - 12.4;
    // Player tucked behind Mira: the draft is working (SLIPSTREAM in HUD).
    cars[0].slipstream = true;
    // Fixed gulls over the straight, in camera view.
    race.gulls = [
      { x: cars[0].x - 220, y: cars[0].y - 190, speed: 50, dir: 1, phase: 0.4 },
      { x: cars[0].x + 330, y: cars[0].y - 260, speed: 45, dir: -1, phase: 1.7 },
      { x: cars[0].x + 90, y: cars[0].y + 230, speed: 55, dir: 1, phase: 2.9 },
    ];
    // Tyre marks + dust from the hairpin just taken.
    for (let i = 0; i < 26; i++) {
      const p = trackPointAt(total * 0.30 + 150 - i * 14);
      race.marks.push({
        x1: p.x + 10, y1: p.y - 8, x2: p.x - 2, y2: p.y - 8, alpha: 0.8 - i * 0.02,
      });
    }
    for (let i = 0; i < 8; i++) {
      race.dust.push({ x: cars[0].x - 30 + rnd() * 40, y: cars[0].y - 20 + rnd() * 40, life: 0.5, maxLife: 1, size: 8 + rnd() * 8 });
    }
    race.camera.x = cars[0].x + 260;
    race.camera.y = cars[0].y;
    race.positions = [1, 0, 2, 3]; // Mira leads, player 2nd, Basko 3rd, Luna 4th.
  } else if (shot === 'play') {
    // Drifting through the hairpin, lap 1, player 3rd, tyre marks behind.
    race.mode = 'racing';
    race.raceTime = 31.87;
    const cars = race.cars;
    const hairpin = total * 0.44;
    placeCarAtProgress(cars[1], hairpin + 210, -16, 330);
    placeCarAtProgress(cars[2], hairpin + 120, 22, 320);
    placeCarAtProgress(cars[0], hairpin + 30, -24, 345); // player drifting
    placeCarAtProgress(cars[3], hairpin - 90, 10, 300);
    cars[0].drift = 0.9;
    cars[0].driftVisual = -0.22;
    cars.forEach((c) => { c.lap = 1; });
    cars[0].bestLap = 0; cars[0].lastLap = 0;
    cars[0].lapStart = 0;
    // Fixed gulls over the hairpin, near the lighthouse.
    race.gulls = [
      { x: cars[0].x - 260, y: cars[0].y - 150, speed: 50, dir: 1, phase: 0.9 },
      { x: cars[0].x + 300, y: cars[0].y - 210, speed: 45, dir: -1, phase: 2.2 },
      { x: cars[0].x + 60, y: cars[0].y + 260, speed: 55, dir: 1, phase: 3.6 },
    ];
    for (let i = 0; i < 34; i++) {
      const p = trackPointAt(hairpin + 30 - i * 12);
      race.marks.push({
        x1: p.x + 12, y1: p.y + 6, x2: p.x, y2: p.y + 6, alpha: 0.9 - i * 0.02,
      });
    }
    for (let i = 0; i < 12; i++) {
      race.dust.push({ x: cars[0].x - 40 + rnd() * 60, y: cars[0].y - 30 + rnd() * 60, life: 0.6, maxLife: 1, size: 9 + rnd() * 9 });
    }
    race.camera.x = cars[0].x + 180;
    race.camera.y = cars[0].y - 40;
    race.positions = [1, 2, 0, 3]; // Mira, Basko, player 3rd, Luna 4th.
  } else if (shot === 'end') {
    // Finished: player won, results panel over the finish straight.
    race.mode = 'finished';
    race.raceTime = 112.48;
    const cars = race.cars;
    const line = total * 0.02;
    placeCarAtProgress(cars[0], line + 320, -10, 0);
    placeCarAtProgress(cars[1], line + 120, 26, 0);
    placeCarAtProgress(cars[2], line - 40, -22, 0);
    placeCarAtProgress(cars[3], line - 180, 14, 0);
    cars.forEach((c, i) => {
      c.lap = CONFIG.totalLaps + 1;
      c.finished = true;
      c.finishTime = [112.48, 113.96, 115.21, 117.03][i];
      c.bestLap = [36.12, 36.88, 37.44, 38.02][i];
      c.lastLap = [36.41, 37.10, 37.62, 38.44][i];
    });
    race.camera.x = cars[0].x + 200;
    race.camera.y = cars[0].y;
    race.positions = [0, 1, 2, 3]; // Player won, then Mira, Basko, Luna.
    // Fixed gulls over the finish straight (behind the results panel).
    race.gulls = [
      { x: cars[0].x - 300, y: cars[0].y - 240, speed: 50, dir: 1, phase: 1.1 },
      { x: cars[0].x + 380, y: cars[0].y - 180, speed: 45, dir: -1, phase: 2.6 },
    ];
  } else if (shot === 'title') {
    race.mode = 'title';
    race.gulls = [];
  }
  race.shotReady = true;
}
