// Wind — the steady WSW trade wind, the polar efficiency curve, and the
// point-of-sail names the wind rose shows. Sailing is a real system here:
// pointing into the wind nearly stops the ship, a beam reach is the fastest
// point of sail, and tacking is the only way to windward.
// Control points (point-of-sail angle in degrees, thrust multiplier).
import { clamp, deg2rad, lerp } from './rng.js';

export const POLAR_POINTS = [
  [0, 0.18], [35, 0.18], [65, 0.68], [125, 1.15], [160, 1.0], [180, 0.82],
];

export function polarEfficiency(angleDeg) {
  const a = clamp(angleDeg, 0, 180);
  for (let i = 0; i < POLAR_POINTS.length - 1; i++) {
    const [a0, e0] = POLAR_POINTS[i];
    const [a1, e1] = POLAR_POINTS[i + 1];
    if (a >= a0 && a <= a1) return lerp(e0, e1, (a - a0) / (a1 - a0));
  }
  return 0.82;
}

export function pointOfSailName(angleDeg) {
  if (angleDeg < 35) return 'IN IRONS';
  if (angleDeg < 65) return 'CLOSE-HAULED';
  if (angleDeg < 125) return 'BEAM REACH';
  if (angleDeg < 160) return 'BROAD REACH';
  return 'DEAD RUN';
}

// windFrom: the compass direction the wind comes FROM, radians, 0 = north.
export function makeWind() {
  return { from: deg2rad(247.5), speed: 12, gust: 0, gustT: 0 };
}

// Regional wind: steady WSW trade wind over the centre and south, stronger
// and gustier in the Iron Eddy west, fluky among the Cinder Shoals east.
export function windAt(wind, x, z, t) {
  let speed = wind.speed;
  let from = wind.from;
  if (x < -1000) { speed *= 1.35; from += Math.sin(t * 0.11 + z * 0.001) * 0.14; }
  else if (x > 1000) { speed *= 0.85; from += Math.sin(t * 0.07 + x * 0.002) * 0.22; }
  else if (z > 1000) { speed *= 0.9; }
  speed *= 1 + 0.12 * Math.sin(t * 0.23) * Math.sin(t * 0.061 + 1.7);
  return { from, speed };
}

// Unit vector the wind blows TOWARD.
export function windToward(from) {
  return { x: -Math.sin(from), z: Math.cos(from) };
}
