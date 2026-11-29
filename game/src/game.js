// Brass & Brine — the game itself. Boots the Reach, runs the loop, and owns
// the ledger, the chart and the end screens. Loads straight onto the live
// ocean: no menu, no splash, the ship already under sail.
import { mulberry32, hashSeed, clamp, deg2rad, pointOfSailDeg } from './rng.js';
import { buildWorld, nearestPort, nearestWreck, collideIslands, updateCharting, chartedCount } from './archipelago.js';
import { makeWind, windAt } from './wind.js';
import { createShip, updateShip, setSailStep, damageShip } from './ship.js';
import { createControls } from './controls.js';
import { fireVolley, updateProjectiles, BALL_RANGE } from './combat.js';
import { updateEnemy } from './ai.js';
import { AudioEngine } from './audio.js';
import { Camera } from './camera.js';
import { renderScene, updateHud, drawChart } from './render.js';
import { applyScenario } from './scenarios.js';
import { AMMO, GOODS, PORT_MARKETS } from './catalog.js';
import { buyGood, sellGood, repairShip, repairCost, hireCrew, buyCannon, upgradeHold, priceOf, cargoTons } from './economy.js';

const canvas = document.getElementById('sea');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shot = params.get('shot') || 'play';
const seed = parseInt(params.get('seed') || '7', 10);
const rng = mulberry32(hashSeed(`brass-and-brine:${seed}`));

const world = buildWorld(rng);
const player = createShip('brigantine', 'free', {
  id: 'amber-curlew', name: 'The Amber Curlew', x: 0, z: 400, heading: deg2rad(0),
  crew: 16, cannons: 8, cargoTons: 18, holdMax: 24,
});

const enemies = [
  createShip('xebec', 'corsair', { id: 'corsair-ember', name: 'Ember', x: 1500, z: 500, heading: deg2rad(220), behavior: 'raider', crew: 14, cannons: 6 }),
  createShip('xebec', 'corsair', { id: 'corsair-ash', name: 'Ash', x: 1700, z: -200, heading: deg2rad(160), behavior: 'raider', crew: 14, cannons: 6 }),
  createShip('sloop', 'crown', { id: 'sloop-meridian', name: 'Meridian', x: -400, z: -1500, heading: deg2rad(90), behavior: 'patrol', crew: 12, cannons: 6 }),
  createShip('sloop', 'crown', { id: 'sloop-valiant', name: 'Valiant', x: 400, z: -1200, heading: deg2rad(270), behavior: 'patrol', crew: 12, cannons: 6 }),
  createShip('galleon', 'crown', { id: 'vanguard', name: 'Vanguard of Valen', x: -2000, z: -600, heading: deg2rad(120), behavior: 'flagship', crew: 34, cannons: 12, hull: 260 }),
  createShip('fluyt', 'guild', { id: 'fluyt-saffron', name: 'Saffron Dawn', x: -800, z: 1600, heading: deg2rad(90), behavior: 'trader', crew: 12, cannons: 4 }),
  createShip('fluyt', 'guild', { id: 'fluyt-veridian', name: 'Veridian Star', x: 800, z: 1400, heading: deg2rad(270), behavior: 'trader', crew: 12, cannons: 4 }),
];

const state = {
  time: 0,
  rng,
  world,
  wind: makeWind(),
  windNow: { from: deg2rad(247.5), speed: 12 },
  player,
  cargo: { saffron: 8, indigo: 6, rum: 4 },
  doubloons: 1240,
  bounty: 0,
  projectiles: [],
  particles: [],
  trail: [{ x: 0, z: 400 }],
  trailT: 0,
  waypoint: null,
  dockedAt: null,
  ledgerOpen: false,
  chartOpen: false,
  ammo: 'round',
  ammoName: AMMO.round.name,
  message: '',
  messageT: 0,
  banner: '',
  bannerT: 0,
  hitFlash: 0,
  ended: false,
  freeSail: false,
  autoVolleyAt: null,
  autoFired: false,
  aimShip: null,
  aimSide: 'starboard',
  aimImpact: null,
  cam: new Camera(),
  ctx,
  input: createControls(canvas),
  audio: new AudioEngine(),
  sunkCount: 0,
  hudT: 0,
  chartT: 0,
};

world.player = player;
world.playerCargo = state.cargo;
world.spendTimber = (n) => {
  state.cargo.timber = Math.max(0, (state.cargo.timber || 0) - n);
  if (state.cargo.timber <= 0) delete state.cargo.timber;
  player.cargoTons = cargoTons(state.cargo);
};
world.ships = [player, ...enemies];
world.projectiles = state.projectiles;
world.time = 0;
world.bounty = 0;
world.onSunk = (ship) => {
  if (ship.id === 'vanguard') {
    state.sunkCount++;
    showBanner('THE VANGUARD IS SUNK');
    showMessage('The Meridian Astrolabe is yours — the Crown will not forget this.', 6);
    state.audio.fanfare();
    return;
  }
  if (ship.id === player.id) return;
  state.sunkCount++;
  const reward = ship.behavior === 'raider' ? 120 : ship.behavior === 'patrol' ? 150 : 0;
  if (reward > 0) {
    state.doubloons += reward;
    showMessage(`${ship.name} sunk — prize ${reward} Doubloons.`, 4);
  }
  if (ship.behavior === 'trader') {
    state.bounty += 1;
    showMessage('You fired on a Guild trader. The Crown has marked you.', 5);
  }
};
world.onVolley = (ship, side, ammoId, n) => {
  if (ship === player) state.audio.boom();
  else if (Math.hypot(ship.x - player.x, ship.z - player.z) < 1200) state.audio.boom();
};

function showMessage(text, secs = 4) {
  state.message = text;
  state.messageT = secs;
}
function showBanner(text, secs = 2.5) {
  state.banner = text;
  state.bannerT = secs;
}

function addParticle(p) {
  state.particles.push({ life: p.life || 1.2, maxLife: p.life || 1.2, ...p });
}

// ---- Ledger ---------------------------------------------------------------
const ledgerEl = document.getElementById('ledger');
function buildLedger(port) {
  document.getElementById('ledger-title').textContent = `PORT LEDGER — ${port.name.toUpperCase()}`;
  document.getElementById('ledger-sub').innerHTML =
    `<div>Doubloons: <b>${state.doubloons.toLocaleString()}</b> &nbsp;·&nbsp; Hold ${cargoTons(state.cargo)}/${player.holdMax}t &nbsp;·&nbsp; Hull ${Math.round(player.hull)}/${player.maxHull} &nbsp;·&nbsp; Crew ${player.crew}/${player.maxCrew} &nbsp;·&nbsp; Guns ${player.cannons}/${player.gunSlots}</div>`;
  let rows = `<h3>Trade — buy low, sell dear</h3><table class="trade"><tr><th>Good</th><th>Buy</th><th>Sell</th><th>Hold</th><th></th></tr>`;
  for (const id of Object.keys(GOODS)) {
    const g = GOODS[id];
    rows += `<tr><td>${g.name}</td><td>${priceOf(port, id, 'buy')} ⌀</td><td>${priceOf(port, id, 'sell')} ⌀</td><td>${state.cargo[id] || 0}t</td>` +
      `<td><button data-act="buy:${id}">Buy 1t</button><button data-act="sell:${id}" ${(state.cargo[id] || 0) < 1 ? 'disabled' : ''}>Sell 1t</button></td></tr>`;
  }
  rows += '</table>';
  document.getElementById('ledger-trade').innerHTML = rows;
  const yard = document.getElementById('ledger-yard');
  yard.innerHTML = `<h3>Shipyard</h3>` +
    `<div>Repair hull — ${repairCost(player)} ⌀ <button data-act="repair" ${repairCost(player) <= 0 || state.doubloons < repairCost(player) ? 'disabled' : ''}>Repair</button></div>` +
    `<div>Hire a hand — 20 ⌀ <button data-act="hire" ${player.crew >= player.maxCrew || state.doubloons < 20 ? 'disabled' : ''}>Hire</button></div>` +
    `<div>Mount a gun — 150 ⌀ <button data-act="gun" ${player.cannons >= player.gunSlots || state.doubloons < 150 ? 'disabled' : ''}>Mount</button></div>` +
    `<div>Enlarge the hold to 36t — 800 ⌀ <button data-act="hold" ${player.holdMax >= 36 || state.doubloons < 800 ? 'disabled' : ''}>Enlarge</button></div>`;
}
ledgerEl.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn || !state.dockedAt) return;
  const [act, arg] = btn.dataset.act.split(':');
  let r = null;
  if (act === 'buy') r = buyGood(state, state.dockedAt, arg, 1);
  else if (act === 'sell') r = sellGood(state, state.dockedAt, arg, 1);
  else if (act === 'repair') r = repairShip(state, player);
  else if (act === 'hire') r = hireCrew(state, player, 1);
  else if (act === 'gun') r = buyCannon(state, player, 1);
  else if (act === 'hold') r = upgradeHold(state, player);
  if (r) {
    showMessage(r.why, 3);
    if (r.ok) state.audio.coin();
    buildLedger(state.dockedAt);
  }
});
document.getElementById('ledger-close').addEventListener('click', castOff);

function dock(port) {
  state.dockedAt = port;
  state.ledgerOpen = true;
  player.speed = 0;
  setSailStep(player, 0);
  ledgerEl.hidden = false;
  buildLedger(port);
  state.audio.click();
  showMessage(`Docked at ${port.name}.`, 3);
}
function castOff() {
  state.dockedAt = null;
  state.ledgerOpen = false;
  ledgerEl.hidden = true;
  setSailStep(player, 2);
  player.speed = 2;
  showMessage('Cast off — the Reach is yours.', 3);
}

// ---- Chart ----------------------------------------------------------------
const chartEl = document.getElementById('chart');
document.getElementById('chartmap').addEventListener('click', (e) => {
  const rect = e.target.getBoundingClientRect();
  const mx = (e.clientX - rect.left) * (1100 / rect.width);
  const my = (e.clientY - rect.top) * (620 / rect.height);
  state.waypoint = { x: ((mx - 20) / (1100 - 40)) * 6000 - 3000, z: ((my - 20) / (620 - 40)) * 6000 - 3000 };
  showMessage('Waypoint set — brass compass marked.', 2);
  drawChart(state);
});
function toggleChart() {
  state.chartOpen = !state.chartOpen;
  chartEl.hidden = !state.chartOpen;
  if (state.chartOpen) drawChart(state);
  state.audio.click();
}

// ---- End screens ----------------------------------------------------------
const endEl = document.getElementById('endscreen');
function showEnd(title, body, allowKeep) {
  document.getElementById('end-title').textContent = title;
  document.getElementById('end-body').innerHTML = body;
  document.getElementById('end-keep').style.display = allowKeep ? '' : 'none';
  endEl.hidden = false;
  state.ended = true;
}
document.getElementById('end-again').addEventListener('click', () => location.reload());
document.getElementById('end-keep').addEventListener('click', () => {
  endEl.hidden = true;
  state.freeSail = true;
});

function statsHtml() {
  const charted = chartedCount(world);
  return `<div>Doubloons: <span class="stat">${state.doubloons.toLocaleString()}</span> &nbsp;·&nbsp; Landmarks charted: <span class="stat">${charted} / 10</span> &nbsp;·&nbsp; Ships sunk: <span class="stat">${state.sunkCount}</span> &nbsp;·&nbsp; Time at sea: <span class="stat">${Math.floor(state.time / 60)}:${String(Math.floor(state.time % 60)).padStart(2, '0')}</span></div>`;
}

function checkEnd() {
  if (state.ended) return;
  const vanguard = enemies.find((s) => s.id === 'vanguard');
  if (vanguard && !vanguard.alive) {
    showEnd('THE MERIDIAN ASTROLABE IS YOURS',
      `<p>Three broadsides and a boarding axe later, the Vanguard of Valen strikes her colours. The Astrolabe — brass, bright, and humming with the Reach itself — is yours.</p>${statsHtml()}`,
      true);
    state.audio.fanfare();
    return;
  }
  if (state.doubloons >= 5000 && chartedCount(world) >= 6 && state.dockedAt && state.dockedAt.id === 'saltlantern') {
    showEnd('THE GRAND CHARTER IS SEALED',
      `<p>Five thousand Doubloons in the strongbox and six landmarks inked onto your own chart. The harbormaster of Saltlantern Anchorage stamps the Charter in brass wax. The Sundial Reach is yours to sail, Captain.</p>${statsHtml()}`,
      true);
    state.audio.fanfare();
    return;
  }
  if (!player.alive) {
    showEnd('SHIP\u2019S LOG — LOST AT SEA',
      `<p>The Amber Curlew goes down with her colours flying. The Reach keeps its own ledger, and today it is written in salt water.</p>${statsHtml()}`,
      false);
  }
}

// ---- Input ----------------------------------------------------------------
function handleInput(dt) {
  const input = state.input;
  if (input.anyGesture) state.audio.ensure();
  if (input.consume('mute')) {
    state.audio.setMuted(!state.audio.muted);
    showMessage(state.audio.muted ? 'Sound stowed.' : 'Sound on.', 2);
  }
  if (input.consume('chart')) { toggleChart(); return; }
  if (state.chartOpen) return;
  if (input.consume('dock')) {
    if (state.dockedAt) { castOff(); return; }
    const port = nearestPort(world, player.x, player.z);
    if (port) { dock(port); return; }
    const wreck = nearestWreck(world, player.x, player.z);
    if (wreck) {
      wreck.salvaged = true;
      state.cargo[wreck.salvage] = (state.cargo[wreck.salvage] || 0) + 3;
      player.cargoTons = cargoTons(state.cargo);
      showMessage(`Salvaged 3t ${GOODS[wreck.salvage].name} from the ${wreck.name}.`, 4);
      state.audio.coin();
      return;
    }
    showMessage('No port or wreck in reach — sail closer.', 2);
    return;
  }
  if (state.ledgerOpen) return;
  // Helm.
  player.rudder = (input.held('starboard') ? 1 : 0) - (input.held('port') ? 1 : 0);
  if (input.consume('sailUp')) setSailStep(player, player.sailStep + 1);
  if (input.consume('sailDown')) setSailStep(player, player.sailStep - 1);
  if (input.consume('ammo')) {
    const order = ['round', 'chain', 'grape'];
    state.ammo = order[(order.indexOf(state.ammo) + 1) % order.length];
    state.ammoName = AMMO[state.ammo].name;
    showMessage(`${AMMO[state.ammo].name} loaded — ${AMMO[state.ammo].note}.`, 2);
  }
  for (const n of [1, 2, 3, 4]) {
    if (input.consume(`stance${n}`)) {
      player.stance = n;
      showMessage(`Crew stance: ${['', 'Hands Aloft', 'Balanced', 'Run Out Guns', 'Patch & Pump'][n]}.`, 2);
    }
  }
  if (input.consume('jettison')) {
    const best = Object.keys(state.cargo).sort((a, b) => (GOODS[b].base - GOODS[a].base))[0];
    if (best && state.cargo[best] >= 2) {
      state.cargo[best] -= 2;
      if (state.cargo[best] <= 0) delete state.cargo[best];
      player.cargoTons = cargoTons(state.cargo);
      addParticle({ x: player.x - 30, z: player.z + 20, kind: 'crate', life: 6, size: 10 });
      addParticle({ x: player.x + 25, z: player.z - 15, kind: 'crate', life: 6, size: 10 });
      showMessage(`Jettisoned 2t ${GOODS[best].name} — she answers the helm again.`, 3);
    } else {
      showMessage('Nothing worth jettisoning.', 2);
    }
  }
  // Fire: click or Space, toward the mouse.
  if (input.consumeClick() || input.consume('fire')) {
    const aim = state.cam.unproject(input.mouse.x, input.mouse.y);
    const side = player.faction === 'free'
      ? (Math.sin(Math.atan2(aim.x - player.x, -(aim.z - player.z)) - player.heading) >= 0 ? 'starboard' : 'port')
      : 'starboard';
    const balls = fireVolley(player, side, state.ammo, world, state.time);
    if (balls.length > 0) state.projectiles.push(...balls);
  }
}

// ---- Tick -----------------------------------------------------------------
function tick(dt) {
  state.time += dt;
  world.time = state.time;
  state.windNow = windAt(state.wind, player.x, player.z, state.time);
  state.audio.setWindLevel(pointOfSailDeg(player.heading, state.windNow.from) > 65 ? 1 : 0.5);

  handleInput(dt);

  if (!state.dockedAt && player.alive) {
    updateShip(player, world, state.windNow, dt, state.time);
    const next = collideIslands(world, player, player.x, player.z);
    player.x = next.x;
    player.z = next.z;
  } else if (state.dockedAt) {
    player.speed = 0;
  }
  for (const e of enemies) {
    if (!e.alive) continue;
    updateEnemy(e, world, dt);
    updateShip(e, world, state.windNow, dt, state.time);
    const next = collideIslands(world, e, e.x, e.z);
    e.x = next.x;
    e.z = next.z;
    if (e.hull < e.maxHull * 0.5 && Math.random() < dt * 0.7) {
      addParticle({ x: e.x, z: e.z, kind: 'smoke', life: 1.6, size: 12 });
    }
  }

  // Scenario auto-volley: the cover and the duel open with guns already out.
  if (state.autoVolleyAt !== null && !state.autoFired && state.time >= state.autoVolleyAt && state.aimShip) {
    state.autoFired = true;
    const side = Math.sin(Math.atan2(state.aimShip.x - player.x, -(state.aimShip.z - player.z)) - player.heading) >= 0 ? 'starboard' : 'port';
    const balls = fireVolley(player, side, 'round', world, state.time);
    state.projectiles.push(...balls);
  }

  const events = updateProjectiles(state.projectiles, world, dt);
  for (const ev of events) {
    if (ev.type === 'splash') {
      addParticle({ x: ev.x, z: ev.z, kind: 'splash', life: 1.1, size: 12 });
      if (Math.hypot(ev.x - player.x, ev.z - player.z) < 900) state.audio.splash();
    } else if (ev.type === 'hit') {
      addParticle({ x: ev.x, z: ev.z, kind: 'chip', life: 0.7, size: 6 });
      addParticle({ x: ev.x, z: ev.z, kind: 'smoke', life: 1.4, size: 12 });
      state.audio.hit();
      if (ev.ship === player) state.hitFlash = 1;
      if (ev.ship.faction === 'guild' && ev.from === player.id) {
        state.bounty += 1;
        world.bounty = state.bounty;
        showMessage('You fired on a Guild trader. The Crown has marked you.', 4);
      }
    }
  }

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.life -= dt;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }

  const fresh = updateCharting(world, player.x, player.z);
  for (const l of fresh) showMessage(`Charted: ${l.name} (${chartedCount(world)}/10 landmarks).`, 4);

  state.trailT += dt;
  if (state.trailT > 1.5) {
    state.trailT = 0;
    const lastPt = state.trail[state.trail.length - 1];
    if (Math.hypot(player.x - lastPt.x, player.z - lastPt.z) > 40) {
      state.trail.push({ x: player.x, z: player.z });
      if (state.trail.length > 240) state.trail.shift();
    }
  }

  state.cam.follow(player, state.time, dt);
  if (state.hitFlash > 0) state.hitFlash = Math.max(0, state.hitFlash - dt * 1.4);
  if (state.messageT > 0) state.messageT -= dt;
  if (state.bannerT > 0) state.bannerT -= dt;

  renderScene(state);
  state.hudT += dt;
  if (state.hudT > 0.1) { state.hudT = 0; updateHud(state); }
  if (state.chartOpen) {
    state.chartT += dt;
    if (state.chartT > 0.4) { state.chartT = 0; drawChart(state); }
  }
  checkEnd();
}

// ---- Boot -----------------------------------------------------------------
applyScenario(state, shot);
if (state.ledgerOpen && state.dockedAt) {
  ledgerEl.hidden = false;
  buildLedger(state.dockedAt);
}
if (state.chartOpen) {
  chartEl.hidden = false;
  drawChart(state);
}
state.cam.set(player.x - Math.sin(player.heading) * 165, player.z + Math.cos(player.heading) * 165, player.heading);
showMessage('The Amber Curlew clears Saltlantern Anchorage — the Reach is yours, Captain.', 5);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  tick(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test/debug handle (also used by the Node smoke test).
window.__brass = { state, tick, version: 'brass-and-brine-1.0' };
export { state, tick };
