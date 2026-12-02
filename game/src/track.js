// Sunset Coast Grand Prix — the coast circuit.
// Samples the TRACK_POINTS control loop into a smooth closed centreline,
// then answers: how far is a point from the racing line, which sample is
// nearest, and how sharp is the corner ahead (for the AI's braking).
import { HALF_WIDTH, TRACK_POINTS } from './config.js';

const SAMPLES_PER_SEGMENT = 36;

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export function buildTrack() {
  const pts = TRACK_POINTS;
  const n = pts.length;
  const samples = [];
  for (let i = 0; i < n; i += 1) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    for (let k = 0; k < SAMPLES_PER_SEGMENT; k += 1) {
      samples.push(catmullRom(p0, p1, p2, p3, k / SAMPLES_PER_SEGMENT));
    }
  }
  const count = samples.length;
  // Heading and curvature at every sample, for steering and AI braking.
  const heading = new Float64Array(count);
  const curve = new Float64Array(count);
  for (let i = 0; i < count; i += 1) {
    const a = samples[(i - 1 + count) % count];
    const b = samples[(i + 1) % count];
    heading[i] = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const h0 = Math.atan2(samples[i][1] - a[1], samples[i][0] - a[0]);
    const h1 = Math.atan2(b[1] - samples[i][1], b[0] - samples[i][0]);
    let dh = h1 - h0;
    while (dh > Math.PI) dh -= 2 * Math.PI;
    while (dh < -Math.PI) dh += 2 * Math.PI;
    curve[i] = Math.abs(dh);
  }
  return { samples, heading, curve, count };
}

// Nearest centreline sample to (x, y). The hint keeps the search local:
// a car moves a few samples a frame, so scan a window around its last one.
export function nearestSample(track, x, y, hint) {
  const { samples, count } = track;
  let best = hint;
  let bestD = Infinity;
  const span = 48;
  for (let k = -span; k <= span; k += 1) {
    const i = (hint + k + count) % count;
    const dx = samples[i][0] - x;
    const dy = samples[i][1] - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  if (bestD > HALF_WIDTH * HALF_WIDTH * 4) {
    // Far off the line (a reset, a staged shot): scan the whole loop.
    for (let i = 0; i < count; i += 1) {
      const dx = samples[i][0] - x;
      const dy = samples[i][1] - y;
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
  }
  return { index: best, dist: Math.sqrt(bestD) };
}

export function pointAt(track, index, lateral) {
  const i = ((index % track.count) + track.count) % track.count;
  const p = track.samples[i];
  const h = track.heading[i];
  const nx = -Math.sin(h);
  const ny = Math.cos(h);
  return [p[0] + nx * lateral, p[1] + ny * lateral];
}

// Sharpest corner in the next `ahead` samples: 0 is a straight.
export function cornerAhead(track, index, ahead) {
  let worst = 0;
  for (let k = 0; k < ahead; k += 1) {
    const c = track.curve[(index + k) % track.count];
    if (c > worst) worst = c;
  }
  return worst;
}
