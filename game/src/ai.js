// Enemy minds — raiders, patrols, the flagship and the traders. Each steers
// with the same helm the player uses, so a duel is a sailing match first
// and a gunnery match second.
import { angleDiff, clamp } from './rng.js';
import { setSailStep } from './ship.js';
import { fireVolley, BALL_RANGE } from './combat.js';

function steerToward(ship, tx, tz, dt) {
  const desired = Math.atan2(tx - ship.x, -(tz - ship.z));
  const err = angleDiff(desired, ship.heading);
  ship.rudder = clamp(err * 1.8, -1, 1);
  return Math.abs(err);
}

function fireAt(ship, target, world, ammo = 'round') {
  if (ship.reload > 0 || ship.fireCooldown > 0) return;
  const dx = target.x - ship.x;
  const dz = target.z - ship.z;
  const dist = Math.hypot(dx, dz);
  if (dist > BALL_RANGE * 0.95) return;
  const toTarget = Math.atan2(dx, -dz);
  const rel = Math.abs(angleDiff(toTarget, ship.heading));
  if (rel < 1.1 || rel > Math.PI - 1.1) return; // need a broadside bearing
  const side = Math.sin(toTarget - ship.heading) >= 0 ? 'starboard' : 'port';
  const balls = fireVolley(ship, side, ammo, world, world.time);
  world.projectiles.push(...balls);
  ship.fireCooldown = 1.2;
}

export function updateRaider(ship, world, dt) {
  const player = world.player;
  if (!player.alive) { setSailStep(ship, 1); ship.rudder = 0; return; }
  const dist = Math.hypot(player.x - ship.x, player.z - ship.z);
  if (ship.hull < ship.maxHull * 0.3) {
    // Break off and run for the shoals.
    const away = Math.atan2(ship.x - player.x, -(ship.z - player.z));
    ship.rudder = clamp(angleDiff(away, ship.heading) * 1.8, -1, 1);
    setSailStep(ship, 2);
    return;
  }
  if (dist > 520) {
    steerToward(ship, player.x, player.z, dt);
    setSailStep(ship, 2);
  } else {
    // Cross the player's stern and rake her.
    const lead = 90;
    const tx = player.x + Math.sin(player.heading) * lead;
    const tz = player.z - Math.cos(player.heading) * lead;
    steerToward(ship, tx, tz, dt);
    setSailStep(ship, 1);
  }
  fireAt(ship, player, world, 'round');
}

export function updatePatrol(ship, world, dt) {
  const player = world.player;
  const inLanes = player.z < -900;
  const hostile = player.alive && (inLanes || world.bounty > 0) && Math.hypot(player.x - ship.x, player.z - ship.z) < 1200;
  if (hostile) {
    steerToward(ship, player.x, player.z, dt);
    setSailStep(ship, 2);
    fireAt(ship, player, world, 'round');
    return;
  }
  // Waypoint patrol along the Crown Lanes.
  const wps = ship.waypoints || [{ x: -400, z: -1500 }, { x: 400, z: -1500 }, { x: 400, z: -700 }, { x: -400, z: -700 }];
  ship.wpIndex = ship.wpIndex || 0;
  const wp = wps[ship.wpIndex];
  const d = Math.hypot(wp.x - ship.x, wp.z - ship.z);
  if (d < 120) ship.wpIndex = (ship.wpIndex + 1) % wps.length;
  steerToward(ship, wp.x, wp.z, dt);
  setSailStep(ship, 1);
}

export function updateFlagship(ship, world, dt) {
  const player = world.player;
  const dist = Math.hypot(player.x - ship.x, player.z - ship.z);
  if (player.alive && dist < 1100) {
    steerToward(ship, player.x, player.z, dt);
    setSailStep(ship, 1);
    fireAt(ship, player, world, 'round');
    return;
  }
  // Slow royal circuit of the Iron Eddy.
  const wps = ship.waypoints || [{ x: -2200, z: -800 }, { x: -1600, z: 200 }, { x: -2200, z: 600 }, { x: -2600, z: -200 }];
  ship.wpIndex = ship.wpIndex || 0;
  const wp = wps[ship.wpIndex];
  const d = Math.hypot(wp.x - ship.x, wp.z - ship.z);
  if (d < 150) ship.wpIndex = (ship.wpIndex + 1) % wps.length;
  steerToward(ship, wp.x, wp.z, dt);
  setSailStep(ship, 1);
}

export function updateTrader(ship, world, dt) {
  // Saffron Guild fluyts run the southern trade route and ignore everyone.
  const wps = ship.waypoints || [{ x: -800, z: 1600 }, { x: 800, z: 1600 }, { x: 800, z: 400 }, { x: -800, z: 400 }];
  ship.wpIndex = ship.wpIndex || 0;
  const wp = wps[ship.wpIndex];
  const d = Math.hypot(wp.x - ship.x, wp.z - ship.z);
  if (d < 150) ship.wpIndex = (ship.wpIndex + 1) % wps.length;
  steerToward(ship, wp.x, wp.z, dt);
  setSailStep(ship, 1);
}

export function updateEnemy(ship, world, dt) {
  if (!ship.alive) return;
  switch (ship.behavior) {
    case 'raider': updateRaider(ship, world, dt); break;
    case 'patrol': updatePatrol(ship, world, dt); break;
    case 'flagship': updateFlagship(ship, world, dt); break;
    case 'trader': updateTrader(ship, world, dt); break;
    default: break;
  }
}
