// Sunset Coast Grand Prix — configuration: one place for every tunable number.
// All art, names and sounds in this game are original.
export const CONFIG = {
  canvasWidth: 1280,
  canvasHeight: 800,
  totalLaps: 3,
  trackWidth: 118,
  // World size in pixels. The camera follows the player's car.
  worldWidth: 2700,
  worldHeight: 1900,
  // Speeds are in world pixels per second; displayed km/h = speed * kmhFactor.
  kmhFactor: 0.55,
  playerTopSpeed: 560,
  playerAcceleration: 300,
  playerBrake: 620,
  playerReverseSpeed: 140,
  // Steering: radians per second at full lock, scaled down at high speed.
  steerRate: 2.15,
  steerHighSpeedFactor: 0.55,
  // Off the asphalt the car is slow and wallowy.
  offTrackTopFactor: 0.42,
  offTrackDrag: 1.6,
  // Drift: steering hard above this speed lays tyre marks and dust.
  driftSpeed: 300,
  driftGripLoss: 0.55,
  // Slipstream: tucking right behind another car (close ahead, same line)
  // cuts the drag — a little free top speed, shown as SLIPSTREAM in the HUD.
  slipstreamRange: 130,
  slipstreamLateral: 48,
  slipstreamBoost: 1.07,
  // Photo finish: crossing the line with a rival this close (progress px)
  // triggers a slow-motion finish before the results screen.
  photoFinishGap: 250,
  slowmoDuration: 1.5,
  slowmoScale: 0.3,
  // Countdown seconds per light.
  countdownStep: 0.85,
  // Rivals: name, colour, silhouette, top speed, acceleration, corner skill.
  rivals: [
    { name: 'Mira', colour: '#e74c3c', dark: '#8e2318', body: 'dart', topSpeed: 545, accel: 295, skill: 0.94 },
    { name: 'Basko', colour: '#2e86ff', dark: '#123f7d', body: 'boxy', topSpeed: 552, accel: 285, skill: 0.9 },
    { name: 'Luna', colour: '#f5b301', dark: '#8a6400', body: 'sleek', topSpeed: 538, accel: 305, skill: 0.97 },
  ],
  player: { name: 'You', colour: '#18c37e', dark: '#0a6b40', body: 'dart', topSpeed: 560, accel: 300, skill: 1 },
  // Sunset palette.
  sky: '#ff9e5e',
  sand: '#f2c98a',
  grass: '#7fae56',
  sea: '#2f7fb8',
  asphalt: '#3c3f46',
  asphaltEdge: '#f4f1e6',
  curbA: '#e8442e',
  curbB: '#f8f4e8',
};
