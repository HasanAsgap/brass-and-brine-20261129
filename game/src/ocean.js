// The swell — a continuous multi-harmonic wave field. It lifts and pitches
// hulls and paints the sea, but it NEVER twists a heading or overrides the
// rudder: the sea has a look of its own, not a will of its own.
export function sampleWave(x, z, t) {
  return (
    0.55 * Math.sin(x * 0.011 + t * 0.9) * Math.cos(z * 0.008 - t * 0.7) +
    0.30 * Math.sin((x + z) * 0.021 - t * 1.3) +
    0.15 * Math.sin(x * 0.043 + z * 0.031 + t * 1.9)
  );
}

// Wave height in world units at a point, scaled by local swell (storm west).
export function swellAt(x, z, t, storm = 1) {
  return sampleWave(x, z, t) * storm;
}

// How rough the sea is at a point: 1.0 calm centre/south, up to 1.9 in the
// Iron Eddy storm reach west, 1.2 among the eastern shoals.
export function swellFactor(x, z) {
  if (x < -1000) return 1.9;
  if (x > 1000) return 1.2;
  return 1.0;
}

// Sea palette by distance from the camera (0 = far at the horizon, 1 = near).
export function seaColor(f) {
  // deep petrol-indigo troughs -> emerald-cerulean mid-swell -> sunlit jade
  const stops = [
    [0.0, [23, 60, 77]],
    [0.45, [23, 88, 108]],
    [0.8, [31, 120, 122]],
    [1.0, [64, 158, 130]],
  ];
  for (let i = 0; i < stops.length - 1; i++) {
    const [f0, c0] = stops[i];
    const [f1, c1] = stops[i + 1];
    if (f >= f0 && f <= f1) {
      const t = (f - f0) / (f1 - f0);
      const c = c0.map((v, k) => Math.round(v + (c1[k] - v) * t));
      return `rgb(${c[0]},${c[1]},${c[2]})`;
    }
  }
  return 'rgb(64,158,130)';
}
