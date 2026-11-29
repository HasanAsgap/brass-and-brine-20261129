// The archipelago — islands, ports, landmarks, wrecks and the fog of war.
// Chart Discovery: sailing near an unmapped landmark peels back the
// parchment fog on the sea chart and counts toward the Grand Charter.
import { LANDMARKS, PORTS, WRECKS } from './catalog.js';

export function buildWorld(rng) {
  const islands = [
    { id: 'isle-lantern', name: 'Lantern Isle', x: 0, z: 0, r: 150, kind: 'port', lighthouse: true },
    { id: 'isle-mirelle', name: 'Mirelle Isle', x: 0, z: 1800, r: 170, kind: 'port', lighthouse: false },
    { id: 'isle-valen', name: 'Valen Rock', x: 0, z: -1900, r: 160, kind: 'port', lighthouse: false },
    { id: 'isle-cinder', name: 'Cinderhook Spire', x: 1900, z: 300, r: 130, kind: 'spire', lighthouse: false },
    { id: 'isle-dread', name: 'Dreadwatch Light', x: -1900, z: -400, r: 140, kind: 'port', lighthouse: true },
    { id: 'isle-veridian', name: 'Veridian Cay', x: 600, z: 1500, r: 110, kind: 'cay', lighthouse: false },
    { id: 'isle-smuggler', name: "Smuggler's Cove", x: -900, z: 1700, r: 120, kind: 'cove', lighthouse: false },
    { id: 'isle-obsidian', name: 'Obsidian Arch', x: 1500, z: 900, r: 120, kind: 'arch', lighthouse: false },
    { id: 'isle-tempest', name: 'Tempest Shelf', x: -1500, z: -1200, r: 150, kind: 'shelf', lighthouse: false },
    { id: 'isle-silver', name: 'Silverwake Strait', x: -600, z: -1400, r: 90, kind: 'strait', lighthouse: false },
    // Small scenic islets scattered so the sea is worth exploring.
    { id: 'isle-a', name: 'Gull Rock', x: 900, z: -600, r: 70, kind: 'rock', lighthouse: false },
    { id: 'isle-b', name: 'Turtle Back', x: -1100, z: 900, r: 80, kind: 'rock', lighthouse: false },
    { id: 'isle-c', name: 'Twin Palms', x: 1100, z: 1300, r: 75, kind: 'cay', lighthouse: false },
    { id: 'isle-d', name: 'Heron Reef', x: -1400, z: -1600, r: 85, kind: 'reef', lighthouse: false },
  ];
  const landmarks = LANDMARKS.map((l) => ({ ...l, charted: false }));
  const wrecks = WRECKS.map((w) => ({ ...w, salvaged: false }));
  return { islands, ports: PORTS, landmarks, wrecks, rng };
}

export function nearestPort(world, x, z, maxDist = 260) {
  let best = null;
  let bestD = maxDist;
  for (const p of world.ports) {
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < bestD) { best = p; bestD = d; }
  }
  return best;
}

export function nearestWreck(world, x, z, maxDist = 200) {
  for (const w of world.wrecks) {
    if (!w.salvaged && Math.hypot(w.x - x, w.z - z) < maxDist) return w;
  }
  return null;
}

// Circle collision against islands: slide along the coast, never snag.
export function collideIslands(world, ship, nx, nz) {
  for (const isl of world.islands) {
    const dx = nx - isl.x;
    const dz = nz - isl.z;
    const d = Math.hypot(dx, dz);
    const min = isl.r + 26;
    if (d < min && d > 0.001) {
      const push = min - d;
      nx = isl.x + (dx / d) * min;
      nz = isl.z + (dz / d) * min;
      ship.speed *= 0.985;
      ship.scraped = push;
    }
  }
  return { x: nx, z: nz };
}

// Charting: landmarks within 420 units become charted.
export function updateCharting(world, x, z) {
  const fresh = [];
  for (const l of world.landmarks) {
    if (!l.charted && Math.hypot(l.x - x, l.z - z) < 420) {
      l.charted = true;
      fresh.push(l);
    }
  }
  return fresh;
}

export function chartedCount(world) {
  return world.landmarks.filter((l) => l.charted).length;
}
