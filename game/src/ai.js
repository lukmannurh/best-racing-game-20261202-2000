// Sunset Coast Grand Prix — rival drivers.
// Each rival chases a look-ahead point on the racing line and brakes for
// the corners it can see coming. Drivers differ in top speed, acceleration
// and corner skill, so the field spreads out and then bunches up again.
import { maxCurvatureAhead, trackPointAt } from './track.js';

// How far ahead of itself each driver aims, in pixels of road.
function lookAhead(car) {
  return 150 + Math.abs(car.speed) * 0.55;
}

// The speed a driver is willing to carry into the road ahead: sharp bends
// ahead mean braking now, not at the corner.
function cornerSpeed(car, driver) {
  const bend = maxCurvatureAhead(car.progress, lookAhead(car) + 260);
  const sharp = Math.min(1, bend / 0.55);
  const base = driver.topSpeed * (1 - 0.52 * sharp) * driver.skill;
  return Math.max(170, base);
}

export function driveRival(car, driver, dt) {
  const ahead = trackPointAt(car.progress + lookAhead(car));
  // Steer toward the look-ahead point.
  const want = Math.atan2(ahead.y - car.y, ahead.x - car.x);
  let diff = want - car.heading;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  const steer = Math.max(-1, Math.min(1, diff * 2.4));

  // Throttle unless the corner ahead (or a slow car ahead) says brake.
  const target = cornerSpeed(car, driver);
  let throttle = 0;
  let brake = 0;
  if (car.speed < target) throttle = 1;
  else if (car.speed > target + 25) brake = 1;

  // Ease off when badly off line: rivals rejoin instead of cutting corners.
  if (car.offTrack) {
    throttle = 0.55;
    brake = 0;
  }
  void dt;
  return { throttle, brake, steer };
}

// Mild rubber-banding keeps the field close for a whole race: a rival far
// behind the leader gains a little pace, one far ahead loses a little.
export function rubberBandFactor(car, leaderProgress, totalLength) {
  let gap = leaderProgress - car.progress;
  while (gap > totalLength / 2) gap -= totalLength;
  while (gap < -totalLength / 2) gap += totalLength;
  if (gap > 700) return 1.06;
  if (gap > 350) return 1.03;
  if (gap < -700) return 0.96;
  return 1;
}
