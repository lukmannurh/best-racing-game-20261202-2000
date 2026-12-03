// Sunset Coast Grand Prix — the circuit.
// A closed loop built from a Catmull-Rom spline through hand-placed control
// points: a long bottom straight, a fast right-hand sweep, a tight hairpin,
// an S-curve section, then a run back down the left side. The spline is
// sampled into a dense polyline; every car measures its race progress as
// distance along that polyline, so lap counting and positions are exact.
import { CONFIG } from './config.js';

// Control points of the coastal loop, in world pixels.
const CONTROL_POINTS = [
  { x: 350, y: 1520 },
  { x: 1150, y: 1540 },
  { x: 1980, y: 1520 },
  { x: 2380, y: 1420 },
  { x: 2480, y: 1080 },
  { x: 2420, y: 720 },
  { x: 2140, y: 470 },
  { x: 1830, y: 500 },
  { x: 1560, y: 360 },
  { x: 1230, y: 590 },
  { x: 930, y: 380 },
  { x: 620, y: 620 },
  { x: 380, y: 900 },
  { x: 310, y: 1220 },
];

const SAMPLES_PER_SEGMENT = 48;

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

// Sample the closed spline into points with cumulative distance.
function sampleLoop() {
  const n = CONTROL_POINTS.length;
  const points = [];
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL_POINTS[(i - 1 + n) % n];
    const p1 = CONTROL_POINTS[i];
    const p2 = CONTROL_POINTS[(i + 1) % n];
    const p3 = CONTROL_POINTS[(i + 2) % n];
    for (let s = 0; s < SAMPLES_PER_SEGMENT; s++) {
      points.push(catmullRom(p0, p1, p2, p3, s / SAMPLES_PER_SEGMENT));
    }
  }
  let total = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    a.dist = total;
    total += Math.hypot(dx, dy);
  }
  return { points, total };
}

const { points, total } = sampleLoop();

// Turn of the road at each sample, for corner-speed decisions.
function buildCurvature() {
  const curve = new Float32Array(points.length);
  for (let i = 0; i < points.length; i++) {
    const a = points[(i - 6 + points.length) % points.length];
    const b = points[(i + 6) % points.length];
    const h1 = Math.atan2(points[i].y - a.y, points[i].x - a.x);
    const h2 = Math.atan2(b.y - points[i].y, b.x - points[i].x);
    let d = h2 - h1;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    curve[i] = Math.abs(d);
  }
  return curve;
}

const curvature = buildCurvature();

export const TRACK = {
  points,
  totalLength: total,
  width: CONFIG.trackWidth,
  // The start/finish line sits on the long bottom straight.
  startIndex: 24,
};

// Distance along the loop of the chequered line itself. Laps are counted
// at this line, not at distance 0: the grid parks behind the line, so the
// first line crossing starts the lap clock and each later one closes a lap.
export const LINE_DIST = points[TRACK.startIndex].dist;

function pointAt(distance) {
  const d = ((distance % total) + total) % total;
  let lo = 0;
  let hi = points.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (points[mid].dist <= d) lo = mid; else hi = mid - 1;
  }
  const a = points[lo];
  const b = points[(lo + 1) % points.length];
  const segLen = (b.dist - a.dist + total) % total || 1;
  const t = Math.min(1, (d - a.dist) / segLen);
  const heading = Math.atan2(b.y - a.y, b.x - a.x);
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    heading,
    index: lo,
    dist: d,
  };
}

// Nearest sample to a world position. Searches a window around the last
// known index (cars move a little per frame), with a full scan fallback.
export function nearestOnTrack(x, y, hintIndex) {
  const n = points.length;
  let best = hintIndex ?? 0;
  let bestDist = Infinity;
  const scan = (from, to) => {
    for (let i = from; i < to; i++) {
      const idx = ((i % n) + n) % n;
      const p = points[idx];
      const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
      if (d < bestDist) { bestDist = d; best = idx; }
    }
  };
  if (hintIndex === undefined) {
    scan(0, n);
  } else {
    scan(hintIndex - 60, hintIndex + 60);
    if (bestDist > (CONFIG.trackWidth * 2.2) ** 2) scan(0, n);
  }
  const p = points[best];
  const dist = Math.sqrt(bestDist);
  const q = points[(best + 1) % n];
  const heading = Math.atan2(q.y - p.y, q.x - p.x);
  return { index: best, distance: dist, distAlong: p.dist, heading, onTrack: dist <= CONFIG.trackWidth / 2 };
}

export function trackPointAt(distance) {
  return pointAt(distance);
}

// Sharpest bend in the next `ahead` pixels of road from a distance.
export function maxCurvatureAhead(distAlong, ahead) {
  const start = points.findIndex((p) => p.dist >= ((distAlong % total) + total) % total);
  let max = 0;
  const steps = Math.max(1, Math.round(ahead / 24));
  for (let s = 0; s < steps; s++) {
    const idx = (start + s * 3) % points.length;
    if (curvature[idx] > max) max = curvature[idx];
  }
  return max;
}

// Where the grid parks the cars: staggered rows just behind the line.
export function gridSlot(row, column) {
  const base = TRACK.startIndex;
  const behind = 90 + row * 95;
  const side = column === 0 ? -32 : 32;
  const centre = pointAt(points[base].dist - behind);
  const nx = Math.cos(centre.heading + Math.PI / 2);
  const ny = Math.sin(centre.heading + Math.PI / 2);
  return {
    x: centre.x + nx * side,
    y: centre.y + ny * side,
    heading: centre.heading,
    distAlong: centre.dist,
  };
}

export function finishLineEnds() {
  const c = pointAt(points[TRACK.startIndex].dist);
  const half = CONFIG.trackWidth / 2;
  const nx = Math.cos(c.heading + Math.PI / 2);
  const ny = Math.sin(c.heading + Math.PI / 2);
  return {
    ax: c.x - nx * half, ay: c.y - ny * half,
    bx: c.x + nx * half, by: c.y + ny * half,
    heading: c.heading,
  };
}
