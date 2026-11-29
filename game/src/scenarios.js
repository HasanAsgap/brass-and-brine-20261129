// Screenshot scenarios — deterministic setups behind ?shot=cover|ledger|
// chart|duel&seed=N. The same URL always deals the same sea, so the parent
// can capture the four real renders from a browser and the cover always
// proves all four criterion-1 elements at once.
import { deg2rad } from './rng.js';
import { createShip, setSailStep } from './ship.js';
import { updateCharting } from './archipelago.js';

function fwdVec(heading) { return { x: Math.sin(heading), z: -Math.cos(heading) }; }
function rightVec(heading) { return { x: Math.cos(heading), z: Math.sin(heading) }; }
function at(player, heading, fwd, right) {
  const f = fwdVec(heading);
  const r = rightVec(heading);
  return { x: player.x + f.x * fwd + r.x * right, z: player.z + f.z * fwd + r.z * right };
}

function stockPlayer(state) {
  const p = state.player;
  p.cargoTons = 18;
  p.cannons = 8;
  p.crew = 16;
  state.cargo = { saffron: 8, indigo: 6, rum: 4 };
  state.doubloons = 1240;
  setSailStep(p, 2);
  p.speed = 8;
}

function placeEnemies(state, vanguardPos, corsairPos) {
  const v = state.world.ships.find((s) => s.behavior === 'flagship');
  if (v && vanguardPos) { v.x = vanguardPos.x; v.z = vanguardPos.z; v.heading = deg2rad(150); }
  const c = state.world.ships.find((s) => s.behavior === 'raider');
  if (c && corsairPos) { c.x = corsairPos.x; c.z = corsairPos.z; c.heading = deg2rad(200); c.speed = 6; }
}

export function applyScenario(state, shot) {
  const p = state.player;
  stockPlayer(state);
  if (shot === 'cover') {
    // The Amber Curlew on a beam reach, lighthouse islet off the port bow,
    // the Crown Galleon towering on the horizon, a Corsair mid-right, and a
    // broadside already flying at her waterline.
    p.x = 300; p.z = 600;
    p.heading = deg2rad(340);
    state.wind.from = deg2rad(247.5);
    const f = fwdVec(p.heading);
    const r = rightVec(p.heading);
    const portBow = { x: (f.x - r.x) / Math.SQRT2, z: (f.z - r.z) / Math.SQRT2 };
    state.world.islands.push({
      id: 'isle-gulllight', name: 'Gull Light', x: p.x + portBow.x * 950, z: p.z + portBow.z * 950,
      r: 120, kind: 'port', lighthouse: true,
    });
    placeEnemies(state, at(p, p.heading, 1050, 380), at(p, p.heading, 620, 380));
    const corsair = state.world.ships.find((s) => s.behavior === 'raider');
    state.aimShip = corsair;
    state.autoVolleyAt = 0.6;
    if (corsair) {
      state.particles.push(
        { x: corsair.x - 30, z: corsair.z + 20, kind: 'splash', life: 3.5, maxLife: 3.5, size: 14 },
        { x: corsair.x, z: corsair.z, kind: 'smoke', life: 3.5, maxLife: 3.5, size: 16 },
        { x: corsair.x + 40, z: corsair.z - 10, kind: 'splash', life: 3.0, maxLife: 3.0, size: 10 },
      );
    }
  } else if (shot === 'ledger') {
    // Docked at Port Mirelle, the ledger open on the tradeoff meters.
    p.x = 0; p.z = 2040;
    p.heading = deg2rad(0);
    p.speed = 0;
    setSailStep(p, 0);
    state.wind.from = deg2rad(247.5);
    const port = state.world.ports.find((q) => q.id === 'mirelle');
    state.dockedAt = port;
    state.ledgerOpen = true;
  } else if (shot === 'chart') {
    // Mid-Reach with five landmarks charted, course plotted, fog peeling.
    p.x = 0; p.z = 0;
    p.heading = deg2rad(45);
    state.wind.from = deg2rad(247.5);
    for (const id of ['saltlantern', 'silverwake', 'veridian', 'mirelle', 'smugglers']) {
      const l = state.world.landmarks.find((q) => q.id === id);
      if (l) l.charted = true;
    }
    state.trail = [
      { x: 0, z: 1800 }, { x: -200, z: 1200 }, { x: 100, z: 600 }, { x: -100, z: 200 }, { x: 0, z: 0 },
    ];
    state.chartOpen = true;
  } else if (shot === 'duel') {
    // The western Iron Eddy: storm swell, three silhouettes, guns already out.
    p.x = -1600; p.z = -200;
    p.heading = deg2rad(345);
    state.wind.from = deg2rad(250);
    placeEnemies(state, at(p, p.heading, 1100, 250), at(p, p.heading, 650, 420));
    const corsair = state.world.ships.find((s) => s.behavior === 'raider');
    state.aimShip = corsair;
    state.autoVolleyAt = 0.6;
    if (corsair) {
      state.particles.push(
        { x: corsair.x - 20, z: corsair.z + 15, kind: 'splash', life: 3.5, maxLife: 3.5, size: 14 },
        { x: corsair.x, z: corsair.z, kind: 'smoke', life: 3.5, maxLife: 3.5, size: 16 },
      );
    }
  }
  // Chart anything already in range so the HUD numbers are honest.
  updateCharting(state.world, p.x, p.z);
}
