// Ships — one Displacement & Manning model for every hull in the Reach.
// Cargo tonnage slows and stiffens the ship; every gun slows it a little
// more and needs a crew of one and a half to serve it; a skeleton crew
// reloads far slower. Crew stances trade speed, reload and repairs live.
import { clamp, deg2rad, pointOfSailDeg } from './rng.js';
import { SHIP_CLASSES } from './catalog.js';
import { polarEfficiency } from './wind.js';
import { swellAt, swellFactor } from './ocean.js';

let nextId = 1;

export function createShip(cls, faction, opts = {}) {
  const def = SHIP_CLASSES[cls];
  return {
    id: opts.id || `ship-${nextId++}`,
    name: opts.name || def.label,
    cls, faction,
    x: opts.x || 0, z: opts.z || 0,
    heading: opts.heading || 0,
    speed: 0,
    sailStep: opts.sailStep ?? 2, // 0 furled, 1 battle sails, 2 full canvas
    sailFactor: [0, 0.55, 1.0][opts.sailStep ?? 2],
    rudder: 0,
    hull: opts.hull ?? def.maxHull,
    maxHull: def.maxHull,
    crew: opts.crew ?? def.maxCrew,
    maxCrew: def.maxCrew,
    cannons: opts.cannons ?? Math.min(4, def.gunSlots),
    gunSlots: def.gunSlots,
    cargoTons: opts.cargoTons ?? 0,
    holdMax: opts.holdMax ?? 24,
    sailDamage: 0, // 0..1, chain shot tears canvas
    stance: 2,
    reload: 0,
    reloadBase: 3.6,
    alive: true,
    heel: 0, // recoil heel, render only
    bob: 0, pitch: 0,
    waypoint: opts.waypoint || null,
    behavior: opts.behavior || null,
    fireCooldown: 0,
    scraped: 0,
  };
}

export function displacementSpeedFactor(ship) {
  const def = SHIP_CLASSES[ship.cls];
  const tons = clamp(ship.cargoTons, 0, ship.holdMax);
  const gunDrag = 1 - 0.022 * ship.cannons;
  return Math.max(0.55, (1 - 0.0125 * tons) * gunDrag) * (1 - 0.35 * ship.sailDamage);
}

export function displacementTurnFactor(ship) {
  const tons = clamp(ship.cargoTons, 0, ship.holdMax);
  return Math.max(0.6, 1 - 0.007 * tons);
}

export function manningFactor(ship) {
  const need = ship.cannons * 1.5;
  if (ship.crew >= need) return 1;
  if (need <= 0) return 1;
  return 1 + 0.8 * (1 - ship.crew / need);
}

export function stanceFactors(ship) {
  switch (ship.stance) {
    case 1: return { speed: 1.15, turn: 1.15, reload: 1.25, repair: 0 };
    case 3: return { speed: 0.9, turn: 1.0, reload: 0.7, repair: 0 };
    case 4: return { speed: 0.8, turn: 0.9, reload: 1.15, repair: 1.5 };
    default: return { speed: 1, turn: 1, reload: 1, repair: 0 };
  }
}

export function reloadTime(ship) {
  return ship.reloadBase * manningFactor(ship) * stanceFactors(ship).reload;
}

export function maxSpeedOf(ship, wind, t) {
  const def = SHIP_CLASSES[ship.cls];
  const pos = pointOfSailDeg(ship.heading, wind.from);
  const polar = polarEfficiency(pos);
  const stance = stanceFactors(ship);
  return def.baseSpeed * ship.sailFactor * polar * displacementSpeedFactor(ship) * stance.speed;
}

// One physics tick. The swell lifts and pitches the hull but never turns it.
export function updateShip(ship, world, wind, dt, t) {
  if (!ship.alive) return;
  const def = SHIP_CLASSES[ship.cls];
  const stance = stanceFactors(ship);
  const target = maxSpeedOf(ship, wind, t);
  const accel = ship.speed < target ? 2.2 : 4.5;
  ship.speed += clamp(target - ship.speed, -accel * dt, accel * dt);
  const turnRate = def.turn * (0.45 + 0.55 * Math.min(1, Math.abs(ship.speed) / def.baseSpeed)) * displacementTurnFactor(ship) * stance.turn;
  ship.heading += ship.rudder * turnRate * dt;
  const fx = Math.sin(ship.heading);
  const fz = -Math.cos(ship.heading);
  ship.x += fx * ship.speed * dt;
  ship.z += fz * ship.speed * dt;
  // Keep inside the Reach.
  const R = 2950;
  const d = Math.hypot(ship.x, ship.z);
  if (d > R) { ship.x *= R / d; ship.z *= R / d; ship.speed *= 0.9; }
  // Swell: bob and pitch for the renderer, plus a small crest bonus.
  const swell = swellAt(ship.x, ship.z, t, swellFactor(ship.x, ship.z));
  ship.bob = swell * 2.2;
  ship.pitch = Math.sin(ship.x * 0.011 + t * 0.9) * 0.05 * swellFactor(ship.x, ship.z);
  if (swell > 0.8 && ship.sailFactor > 0) ship.speed = Math.min(ship.speed + 0.35 * dt, maxSpeedOf(ship, wind, t) * 1.08);
  ship.heel *= Math.pow(0.02, dt);
  if (ship.reload > 0) ship.reload -= dt;
  if (ship.fireCooldown > 0) ship.fireCooldown -= dt;
  // Patch & Pump repairs the hull with timber.
  if (stance.repair > 0 && ship.hull < ship.maxHull && world.player === ship) {
    const need = stance.repair * dt;
    const timber = world.playerCargo?.timber || 0;
    if (timber > 0 && world.spendTimber) {
      const used = Math.min(timber, need / 5);
      if (used > 0) { world.spendTimber(used); ship.hull = Math.min(ship.maxHull, ship.hull + used * 5); }
    }
  }
}

export function damageShip(ship, amount, kind, world) {
  if (!ship.alive) return;
  if (kind === 'chain') {
    ship.sailDamage = clamp(ship.sailDamage + amount / 60, 0, 0.8);
    ship.hull -= amount * 0.35;
  } else if (kind === 'grape') {
    ship.crew = Math.max(0, ship.crew - Math.round(amount / 4));
    ship.hull -= amount * 0.3;
  } else {
    ship.hull -= amount;
  }
  if (ship.hull <= 0) {
    ship.hull = 0;
    ship.alive = false;
    ship.speed = 0;
    if (world && world.onSunk) world.onSunk(ship);
  }
}

// Broadside geometry: the two firing bearings, port and starboard.
export function broadsideBearings(ship) {
  return { port: ship.heading - Math.PI / 2, starboard: ship.heading + Math.PI / 2 };
}

export function aimSide(ship, aimX, aimZ) {
  const dx = aimX - ship.x;
  const dz = aimZ - ship.z;
  const toAim = Math.atan2(dx, -dz);
  const rel = Math.abs(((toAim - ship.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
  // rel near PI/2: broadside; pick the side the aim point lies on.
  const cross = Math.sin(toAim - ship.heading);
  return cross >= 0 ? 'starboard' : 'port';
}

export const SAIL_STEPS = [
  { name: 'Furled', factor: 0 },
  { name: 'Battle Sails', factor: 0.55 },
  { name: 'Full Canvas', factor: 1.0 },
];

export function setSailStep(ship, step) {
  ship.sailStep = clamp(step, 0, 2);
  ship.sailFactor = SAIL_STEPS[ship.sailStep].factor;
}
