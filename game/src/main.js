// Sunset Coast Grand Prix — game loop and race state.
// Modes: title → howto → countdown → racing → finished. The loop runs on
// requestAnimationFrame with a fixed-step accumulator so the race plays the
// same on any display. A ?shot= scene freezes the race for screenshots.
import { CONFIG } from './config.js';
import { TRACK, gridSlot, trackPointAt } from './track.js';
import { makeCar, stepCar, crossFinishLine, separateCars } from './physics.js';
import { driveRival, rubberBandFactor } from './ai.js';
import { createInput, playerDrive } from './input.js';
import { createAudio } from './audio.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CONFIG.canvasWidth;
canvas.height = CONFIG.canvasHeight;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 7);

const BUTTONS = {
  start: { x: 440, y: 520, w: 400, h: 64 },
  howto: { x: 440, y: 600, w: 400, h: 64 },
  back: { x: 440, y: 620, w: 400, h: 64 },
  restart: { x: 490, y: 560, w: 300, h: 56 },
};

const input = createInput(canvas);
const audio = createAudio();

function buildRace() {
  const drivers = [CONFIG.player, ...CONFIG.rivals];
  const slots = [
    gridSlot(0, 0), gridSlot(0, 1),
    gridSlot(1, 0), gridSlot(1, 1),
  ];
  const cars = drivers.map((d, i) => makeCar(d, slots[i]));
  return {
    mode: 'title',
    hover: null,
    cars,
    positions: [0, 1, 2, 3],
    raceTime: 0,
    countdownT: 0,
    countdownStep: 0,
    countdownBeeped: -1,
    marks: [],
    dust: [],
    camera: { x: cars[0].x, y: cars[0].y },
    shotReady: false,
    muted: false,
    startedAt: 0,
  };
}

let race = buildRace();

function startCountdown() {
  race.mode = 'countdown';
  race.countdownT = 0;
  race.countdownStep = 0;
  race.countdownBeeped = -1;
  race.raceTime = 0;
  for (const car of race.cars) {
    car.speed = 0;
    car.lap = 1;
    car.crossings = 0;
    car.lapStart = 0;
    car.lastLap = 0;
    car.bestLap = 0;
    car.lapTimes = [];
    car.finished = false;
    car.finishTime = 0;
  }
  audio.ensure();
}

function restartRace() {
  const fresh = buildRace();
  race.cars = fresh.cars;
  race.positions = fresh.positions;
  race.marks = [];
  race.dust = [];
  race.camera = { x: fresh.cars[0].x, y: fresh.cars[0].y };
  startCountdown();
}

// Rank cars by race progress (lap-aware): progress grows every lap.
function updatePositions() {
  race.positions = race.cars
    .map((car, i) => ({ i, score: car.progress }))
    .sort((a, b) => b.score - a.score)
    .map((e) => e.i);
}

// A car crossing the start/finish line: the first crossing starts its lap
// clock (the grid parks behind the line); later ones close laps.
function checkLineCrossing(car, prevProgress) {
  const total = TRACK.totalLength;
  const before = Math.floor(prevProgress / total);
  const after = Math.floor(car.progress / total);
  if (after <= before) return;
  car.crossings = (car.crossings || 0) + 1;
  if (car.crossings === 1) {
    car.lapStart = race.raceTime;
    return;
  }
  const done = crossFinishLine(car, race.raceTime, CONFIG.totalLaps);
  if (done && car === race.cars[0]) {
    race.mode = 'finished';
    audio.finishJingle();
  }
}

function spawnDriftEffects(car, dt) {
  if (car.drift < 0.3) return;
  const hx = Math.cos(car.heading);
  const hy = Math.sin(car.heading);
  const bx = car.x - hx * 20;
  const by = car.y - hy * 20;
  const px = -hy;
  const py = hx;
  for (const side of [-1, 1]) {
    const wx = bx + px * side * 11;
    const wy = by + py * side * 11;
    const prev = race.marks[race.marks.length - 1];
    if (prev && Math.hypot(wx - prev.x2, wy - prev.y2) < 6) continue;
    race.marks.push({ x1: wx, y1: wy, x2: wx - hx * 8, y2: wy - hy * 8, alpha: 1 });
  }
  if (race.marks.length > 500) race.marks.splice(0, race.marks.length - 500);
  race.dust.push({
    x: bx + (Math.random() - 0.5) * 20,
    y: by + (Math.random() - 0.5) * 20,
    life: 0.7, maxLife: 0.7, size: 7 + Math.random() * 8,
  });
  if (race.dust.length > 120) race.dust.shift();
  void dt;
}

function update(dt) {
  // Title / how-to: mouse hover + clicks only.
  if (race.mode === 'title' || race.mode === 'howto') {
    const m = input.mouse;
    let hover = null;
    if (race.mode === 'title') {
      if (inside(m, BUTTONS.start)) hover = 'start';
      else if (inside(m, BUTTONS.howto)) hover = 'howto';
    } else if (inside(m, BUTTONS.back)) hover = 'back';
    race.hover = hover;
    const click = input.consumeClick();
    if (click) {
      audio.ensure();
      if (race.mode === 'title' && inside(click, BUTTONS.start)) restartRace();
      else if (race.mode === 'title' && inside(click, BUTTONS.howto)) race.mode = 'howto';
      else if (race.mode === 'howto' && inside(click, BUTTONS.back)) race.mode = 'title';
    }
    if (input.consumeEnter() && race.mode === 'title') restartRace();
    if (input.consumeRestart()) restartRace();
    if (input.consumeMute()) toggleMute();
    return;
  }

  if (race.mode === 'countdown') {
    race.countdownT += dt;
    const step = Math.min(3, Math.floor(race.countdownT / CONFIG.countdownStep));
    race.countdownStep = step;
    if (step !== race.countdownBeeped) {
      audio.countdownBeep(step >= 3);
      race.countdownBeeped = step;
    }
    if (race.countdownT >= CONFIG.countdownStep * 4) {
      race.mode = 'racing';
      race.raceTime = 0;
      for (const car of race.cars) car.lapStart = 0;
    }
    if (input.consumeRestart()) restartRace();
    if (input.consumeMute()) toggleMute();
    return;
  }

  if (race.mode === 'finished') {
    audio.update(0, 0);
    const m = input.mouse;
    race.hover = inside(m, BUTTONS.restart) ? 'restart' : null;
    const click = input.consumeClick();
    if ((click && inside(click, BUTTONS.restart)) || input.consumeRestart()) restartRace();
    if (input.consumeMute()) toggleMute();
    return;
  }

  // Racing.
  race.raceTime += dt;
  const player = race.cars[0];
  const prevProgress = player.progress;
  stepCar(player, playerDrive(input), dt);
  checkLineCrossing(player, prevProgress);

  const leaderProgress = Math.max(...race.cars.map((c) => c.progress));
  for (let i = 1; i < race.cars.length; i++) {
    const car = race.cars[i];
    const driver = CONFIG.rivals[i - 1];
    const prev = car.progress;
    const band = rubberBandFactor(car, leaderProgress, TRACK.totalLength);
    const savedTop = car.topSpeed;
    car.topSpeed = savedTop * band;
    stepCar(car, driveRival(car, driver, dt), dt);
    car.topSpeed = savedTop;
    checkLineCrossing(car, prev);
  }
  separateCars(race.cars);
  updatePositions();

  // Drift visuals: tyre marks, dust, tail-out yaw.
  for (const car of race.cars) {
    car.driftVisual = car.drift * 0.3 * -Math.sign(car.steer || 1);
    if (car === player || Math.abs(car.speed) > 200) spawnDriftEffects(car, dt);
  }
  for (const mark of race.marks) mark.alpha = Math.max(0, mark.alpha - dt * 0.12);
  race.marks = race.marks.filter((m) => m.alpha > 0.05);
  for (const p of race.dust) p.life -= dt;
  race.dust = race.dust.filter((p) => p.life > 0);

  // Camera follows the player, looking a little ahead of its motion.
  const lookX = Math.cos(player.heading) * player.speed * 0.22;
  const lookY = Math.sin(player.heading) * player.speed * 0.22;
  race.camera.x += (player.x + lookX - race.camera.x) * Math.min(1, dt * 5);
  race.camera.y += (player.y + lookY - race.camera.y) * Math.min(1, dt * 5);

  audio.update(player.speed, player.drift);
  if (input.consumeRestart()) restartRace();
  if (input.consumeMute()) toggleMute();
}

function inside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w
    && point.y >= rect.y && point.y <= rect.y + rect.h;
}

function toggleMute() {
  race.muted = !race.muted;
  audio.setMuted(race.muted);
}

// Fixed-step loop: 120 Hz steps, capped so a slow frame never spirals.
let last = performance.now();
let accumulator = 0;
function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!race.shotReady) {
    accumulator += elapsed;
    const step = 1 / 120;
    let guard = 0;
    while (accumulator >= step && guard < 12) {
      update(step);
      accumulator -= step;
      guard++;
    }
  }
  render(ctx, race, BUTTONS);
  if (shotName && !race.shotReady) {
    // Staged scenes render once, fully frozen.
    applyShot(race, shotName, seed);
    render(ctx, race, BUTTONS);
    document.title = 'shot-ready';
  }
  requestAnimationFrame(frame);
}

// Debug handle for the local playtest: live race state, read-only-ish.
window.__race = {
  get mode() { return race.mode; },
  get lap() { return race.cars[0].lap; },
  get speed() { return race.cars[0].speed; },
  get kmh() { return Math.round(Math.abs(race.cars[0].speed) * CONFIG.kmhFactor); },
  get position() { return race.positions.indexOf(0) + 1; },
  get raceTime() { return race.raceTime; },
  get cars() { return race.cars; },
  get positions() { return race.positions; },
  get muted() { return race.muted; },
  start() { restartRace(); },
  get totalLength() { return TRACK.totalLength; },
  // Move the player's car to a distance along the loop (debug/playtest).
  placeAt(progress, lateral = 0) {
    const car = race.cars[0];
    const p = trackPointAt(progress);
    const nx = Math.cos(p.heading + Math.PI / 2);
    const ny = Math.sin(p.heading + Math.PI / 2);
    car.x = p.x + nx * lateral;
    car.y = p.y + ny * lateral;
    car.heading = p.heading;
    car.progress = progress;
    car.trackIndex = p.index;
  },
  _race: race,
};

requestAnimationFrame(frame);
