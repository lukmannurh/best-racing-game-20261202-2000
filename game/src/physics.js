// Sunset Coast Grand Prix — car handling.
// One arcade model drives the player and the rivals: accelerate, brake,
// reverse, speed-sensitive steering, and a grip penalty off the asphalt.
// Braking early into a corner pays: the car keeps its speed through the
// turn instead of sliding wide onto the grass.
import { CONFIG } from './config.js';
import { nearestOnTrack } from './track.js';

export function makeCar(driver, slot) {
  return {
    name: driver.name,
    colour: driver.colour,
    dark: driver.dark,
    body: driver.body,
    topSpeed: driver.topSpeed,
    accel: driver.accel,
    skill: driver.skill,
    x: slot.x,
    y: slot.y,
    heading: slot.heading,
    speed: 0,
    steer: 0,
    drift: 0,
    offTrack: false,
    lap: 1,
    progress: slot.distAlong,
    trackIndex: 0,
    finished: false,
    finishTime: 0,
    lapStart: 0,
    lastLap: 0,
    bestLap: 0,
    lapTimes: [],
    // Slipstream: true while tucked behind another car (set each step by
    // the race loop, read by the physics step and the HUD).
    slipstream: false,
    // Tyre marks the car leaves behind while drifting.
    marks: [],
  };
}

// Drive one physics step. `drive` is { throttle, brake, steer } with steer
// in [-1, 1]; dt is seconds. Returns nothing; the car is updated in place.
export function stepCar(car, drive, dt) {
  const slip = car.slipstream ? CONFIG.slipstreamBoost : 1;
  const top = car.topSpeed * slip * (car.offTrack ? CONFIG.offTrackTopFactor : 1);
  if (drive.throttle > 0 && car.speed < top) {
    car.speed += car.accel * drive.throttle * dt;
  }
  if (drive.brake > 0) {
    if (car.speed > 5) car.speed -= CONFIG.playerBrake * drive.brake * dt;
    else car.speed -= car.accel * 0.5 * drive.brake * dt; // reverse
  }
  // Rolling drag, heavier on the grass.
  const drag = car.offTrack ? CONFIG.offTrackDrag : 0.22;
  car.speed -= car.speed * drag * dt * 0.6;
  if (car.speed < -CONFIG.playerReverseSpeed) car.speed = -CONFIG.playerReverseSpeed;
  if (car.speed > top + 60) car.speed = top + 60;

  // Steering bites only while moving, and less at very high speed.
  const speedFactor = Math.min(1, Math.abs(car.speed) / 170);
  const highSpeed = 1 - (CONFIG.steerHighSpeedFactor * Math.min(1, Math.abs(car.speed) / car.topSpeed));
  const turn = drive.steer * CONFIG.steerRate * speedFactor * highSpeed;
  car.heading += turn * dt * Math.sign(car.speed || 1);
  car.steer = drive.steer;

  // Drift: hard steering at speed slides the tail out and costs grip.
  const wantDrift = Math.abs(drive.steer) > 0.72 && Math.abs(car.speed) > CONFIG.driftSpeed;
  car.drift = wantDrift ? Math.min(1, car.drift + dt * 4) : Math.max(0, car.drift - dt * 5);
  if (car.drift > 0.25) car.speed -= car.speed * CONFIG.driftGripLoss * car.drift * dt * 0.35;

  const slide = car.drift * 0.35 * drive.steer;
  const hx = Math.cos(car.heading);
  const hy = Math.sin(car.heading);
  const px = -hy;
  const py = hx;
  car.x += (hx * car.speed + px * slide * Math.abs(car.speed)) * dt;
  car.y += (hy * car.speed + py * slide * Math.abs(car.speed)) * dt;

  // Where am I on the circuit?
  const near = nearestOnTrack(car.x, car.y, car.trackIndex);
  car.trackIndex = near.index;
  car.offTrack = !near.onTrack;

  // Progress along the loop, handling the wrap at the start line.
  const raw = near.distAlong;
  let delta = raw - (car.progress % TRACK_TOTAL);
  if (delta < -TRACK_TOTAL / 2) delta += TRACK_TOTAL;
  if (delta > TRACK_TOTAL / 2) delta -= TRACK_TOTAL;
  if (Math.abs(delta) < 220) car.progress += delta;
  return near;
}

// Is `car` tucked in the slipstream of another car? True when a car is
// a short way ahead on the same line: progress gap inside slipstreamRange,
// close sideways, and pointed roughly the same way. Works across the
// start-line wrap because the progress gap is measured modulo the loop.
export function slipstreamAhead(car, cars) {
  for (const other of cars) {
    if (other === car) continue;
    let gap = other.progress - car.progress;
    while (gap > TRACK_TOTAL / 2) gap -= TRACK_TOTAL;
    while (gap < -TRACK_TOTAL / 2) gap += TRACK_TOTAL;
    if (gap < 10 || gap > CONFIG.slipstreamRange) continue;
    const dx = other.x - car.x;
    const dy = other.y - car.y;
    if (Math.hypot(dx, dy) > CONFIG.slipstreamRange + 20) continue;
    // Lateral offset from the car ahead's heading: must be nearly behind it.
    const hx = Math.cos(other.heading);
    const hy = Math.sin(other.heading);
    const lateral = Math.abs(-hy * dx + hx * dy);
    if (lateral > CONFIG.slipstreamLateral) continue;
    let diff = other.heading - car.heading;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    if (Math.abs(diff) > 0.5) continue;
    return true;
  }
  return false;
}

// Set after track.js loads (avoids a circular import).
import { TRACK as _track } from './track.js';
const TRACK_TOTAL = _track.totalLength;

// Record a lap crossing for a car. Returns true when the race is over.
export function crossFinishLine(car, raceTime, totalLaps) {
  const lapTime = raceTime - car.lapStart;
  car.lapTimes.push(lapTime);
  car.lastLap = lapTime;
  if (car.bestLap === 0 || lapTime < car.bestLap) car.bestLap = lapTime;
  car.lapStart = raceTime;
  car.lap += 1;
  if (car.lap > totalLaps) {
    car.finished = true;
    car.finishTime = raceTime;
    return true;
  }
  return false;
}

// Simple circle push-apart so cars cannot drive through each other.
// The speed cost is scaled by dt (frame-rate independent): a flat per-step
// factor at 120 Hz would trap a car glued behind a rival at a crawl —
// exactly where the slipstream wants it to be — so rubbing costs a little
// speed instead of all of it.
export function separateCars(cars, dt = 1 / 120) {
  const rub = Math.pow(0.8, dt);
  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i];
      const b = cars[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = 44;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
        a.speed *= rub; b.speed *= rub;
      }
    }
  }
}
