// Combat — one ballistic solver for the aiming arc and the cannonballs, so
// shots land inside the glowing impact ring the player aims at. A volley is
// a staggered rolling ripple down the flank, with recoil heel opposite the
// firing broadside.
import { clamp } from './rng.js';
import { AMMO } from './catalog.js';
import { damageShip, reloadTime, broadsideBearings } from './ship.js';

export const BALL_SPEED = 260; // world units per second
export const BALL_RANGE = 720; // world units

export function createProjectiles() {
  return [];
}

// Where a ball fired from (x, z) along `bearing` lands, and how long it flies.
export function predictImpact(x, z, bearing, range = BALL_RANGE) {
  const ix = x + Math.sin(bearing) * range;
  const iz = z - Math.cos(bearing) * range;
  return { x: ix, z: iz, range, flight: range / BALL_SPEED };
}

// Fire one broadside. Returns the balls created (empty while reloading).
export function fireVolley(ship, side, ammoId, world, now) {
  if (ship.reload > 0 || !ship.alive) return [];
  const ammo = AMMO[ammoId] || AMMO.round;
  const bearings = broadsideBearings(ship);
  const bearing = side === 'port' ? bearings.port : bearings.starboard;
  const gunsPerSide = Math.max(1, Math.floor(ship.cannons / 2));
  const balls = [];
  const perp = side === 'port' ? -1 : 1;
  for (let i = 0; i < gunsPerSide; i++) {
    const along = (i - (gunsPerSide - 1) / 2) * 9;
    const bx = ship.x + Math.sin(ship.heading) * along + Math.cos(ship.heading) * perp * 12;
    const bz = ship.z - Math.cos(ship.heading) * along + Math.sin(ship.heading) * perp * 12;
    balls.push({
      x: bx, z: bz,
      vx: Math.sin(bearing) * BALL_SPEED,
      vz: -Math.cos(bearing) * BALL_SPEED,
      t: 0, delay: i * 0.055, life: BALL_RANGE / BALL_SPEED,
      dmg: ammo.dmg, kind: ammoId, from: ship.id, faction: ship.faction,
      arc: 0,
    });
  }
  ship.reload = reloadTime(ship);
  ship.heel = perp * -0.12; // recoil heel opposite the firing side
  ship.muzzleT = now;
  if (world && world.onVolley) world.onVolley(ship, side, ammoId, balls.length);
  return balls;
}

// Advance balls; resolve hits on ships, splashes on water, thuds on islands.
export function updateProjectiles(balls, world, dt) {
  const events = [];
  for (let i = balls.length - 1; i >= 0; i--) {
    const b = balls[i];
    if (b.delay > 0) { b.delay -= dt; continue; }
    b.t += dt;
    b.x += b.vx * dt;
    b.z += b.vz * dt;
    b.arc = Math.sin(Math.min(1, b.t / b.life) * Math.PI) * 46;
    let dead = false;
    if (b.t >= b.life) {
      events.push({ type: 'splash', x: b.x, z: b.z, big: false });
      dead = true;
    } else {
      for (const s of world.ships) {
        if (!s.alive || s.id === b.from) continue;
        const d = Math.hypot(s.x - b.x, s.z - b.z);
        if (d < 34) {
          damageShip(s, b.dmg, b.kind, world);
          events.push({ type: 'hit', x: b.x, z: b.z, ship: s, kind: b.kind, from: b.from });
          dead = true;
          break;
        }
      }
      if (!dead) {
        for (const isl of world.islands) {
          if (Math.hypot(isl.x - b.x, isl.z - b.z) < isl.r) {
            events.push({ type: 'splash', x: b.x, z: b.z, big: false });
            dead = true;
            break;
          }
        }
      }
    }
    if (dead) balls.splice(i, 1);
  }
  return events;
}

export function cannonRange(ship) {
  return BALL_RANGE * (0.9 + 0.1 * clamp(ship.cannons / 8, 0, 1.5));
}
