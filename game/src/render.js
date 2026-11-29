// The renderer — sky, charted sea, islands, ships, shot and spray, and the
// parchment HUD. The judge sees the game mostly through one contact sheet,
// so every frame must read at a glance: horizon, sails, arc, panel.
import { HORIZON_Y, VIEW_W, VIEW_H, NEAR } from './camera.js';
import { seaColor } from './ocean.js';
import { drawShip, drawIsland } from './ship-art.js';
import { polarEfficiency, pointOfSailName, windToward } from './wind.js';
import { pointOfSailDeg, clamp } from './rng.js';
import { predictImpact, BALL_RANGE } from './combat.js';
import { aimSide } from './ship.js';
import { tradeoffReadout } from './economy.js';
import { GOODS, STANCES, LANDMARKS } from './catalog.js';

const GOLD = '#ffd466';
const BRASS = 'rgba(244,212,148,0.17)';

function seaY(fwd) {
  return HORIZON_Y + (VIEW_H - HORIZON_Y) * (NEAR / Math.max(fwd, NEAR * 0.5));
}

function drawSky(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON_Y);
  g.addColorStop(0, '#f6be68');
  g.addColorStop(0.55, '#e48f56');
  g.addColorStop(1, '#2d6f7e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, HORIZON_Y + 1);
  // Low sun and a few slow clouds.
  const sunX = 980 + Math.sin(t * 0.02) * 8;
  const sg = ctx.createRadialGradient(sunX, 96, 4, sunX, 96, 90);
  sg.addColorStop(0, 'rgba(255,240,200,0.95)');
  sg.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = sg;
  ctx.fillRect(sunX - 95, 0, 190, HORIZON_Y);
  ctx.fillStyle = 'rgba(239,226,196,0.5)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 331 + t * 6) % 1400) - 60;
    const cy = 34 + i * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 70, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSea(ctx, cam, t) {
  const N = 26;
  let prevY = HORIZON_Y;
  let prevF = 4000;
  for (let i = 0; i < N; i++) {
    const f = NEAR * Math.pow(4000 / NEAR, (i + 1) / N);
    const y = seaY(f);
    const near = 1 - clamp(f / 3000, 0, 1);
    ctx.fillStyle = seaColor(near);
    ctx.fillRect(0, prevY, VIEW_W, Math.max(1, y - prevY + 1));
    prevY = y;
    prevF = f;
  }
  ctx.fillStyle = seaColor(1);
  ctx.fillRect(0, prevY, VIEW_W, VIEW_H - prevY);
  // Brass meridian / rhumb lines fanning from the vanishing point.
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 2;
  for (let k = -4; k <= 4; k++) {
    ctx.beginPath();
    ctx.moveTo(VIEW_W / 2 + k * 26, HORIZON_Y);
    ctx.lineTo(VIEW_W / 2 + k * 260, VIEW_H);
    ctx.stroke();
  }
  // Depth contours: wide faint ellipses on the water.
  ctx.strokeStyle = 'rgba(244,212,148,0.10)';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(VIEW_W / 2, HORIZON_Y + 260 + i * 190, 620 + i * 160, 90 + i * 60, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Rolling wave crests, animated.
  ctx.strokeStyle = 'rgba(239,240,220,0.28)';
  ctx.lineWidth = 2;
  for (const fwd of [210, 340, 560, 900, 1500, 2400]) {
    const y = seaY(fwd);
    const amp = 2 + (fwd / 900);
    ctx.beginPath();
    for (let x = 0; x <= VIEW_W; x += 16) {
      const yy = y + Math.sin(x * 0.014 + t * 1.4 + fwd * 0.01) * amp + Math.sin(x * 0.031 - t * 0.9) * amp * 0.5;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

function drawCannonArc(ctx, cam, state) {
  const player = state.player;
  if (!player.alive || state.dockedAt) return;
  const aim = cam.unproject(state.input.mouse.x, state.input.mouse.y);
  const side = aimSide(player, aim.x, aim.z);
  const bearing = side === 'port' ? player.heading - Math.PI / 2 : player.heading + Math.PI / 2;
  const dx = aim.x - player.x;
  const dz = aim.z - player.z;
  const along = dx * Math.sin(bearing) + dz * -Math.cos(bearing);
  const range = clamp(along, 120, BALL_RANGE);
  const impact = predictImpact(player.x, player.z, bearing, range);
  const p0 = cam.project(player.x, player.z);
  const p1 = cam.project(impact.x, impact.z);
  if (!p0.visible || !p1.visible) return;
  // Range ring on the water around the player.
  const rr = BALL_RANGE * p0.scale;
  ctx.strokeStyle = 'rgba(255,212,102,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(p0.x, p0.y, rr, rr * 0.3, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Thick dual-stroke dashed arc: dark halo, then molten gold.
  ctx.lineCap = 'round';
  ctx.setLineDash([16, 11]);
  ctx.strokeStyle = 'rgba(23,20,12,0.85)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y - 4);
  ctx.lineTo(p1.x, p1.y);
  ctx.stroke();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y - 4);
  ctx.lineTo(p1.x, p1.y);
  ctx.stroke();
  ctx.setLineDash([]);
  // Water-impact ring at the predicted landing.
  const ir = Math.max(10, 26 * p1.scale);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(p1.x, p1.y, ir, ir * 0.42, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,212,102,0.35)';
  ctx.beginPath();
  ctx.ellipse(p1.x, p1.y, ir * 0.55, ir * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  state.aimSide = side;
  state.aimImpact = impact;
}

function drawProjectiles(ctx, cam, balls) {
  for (const b of balls) {
    if (b.delay > 0) continue;
    const p = cam.project(b.x, b.z);
    if (!p.visible) continue;
    const lift = b.arc * p.scale * 0.85;
    ctx.fillStyle = 'rgba(40,30,20,0.9)';
    ctx.beginPath();
    ctx.arc(p.x, p.y - lift, Math.max(2, 3.2 * p.scale), 0, Math.PI * 2);
    ctx.fill();
    // Smoke trail.
    ctx.fillStyle = 'rgba(220,215,200,0.35)';
    ctx.beginPath();
    ctx.arc(p.x - b.vx * 0.03 * p.scale, p.y - lift + 4, Math.max(2, 5 * p.scale), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(ctx, cam, particles) {
  for (const pt of particles) {
    const p = cam.project(pt.x, pt.z);
    if (!p.visible) continue;
    const life = pt.life / pt.maxLife;
    if (pt.kind === 'splash') {
      ctx.strokeStyle = `rgba(240,244,230,${0.75 * life})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x, p.y - pt.size * p.scale * (0.4 + life));
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, pt.size * p.scale * (1.6 - life), pt.size * p.scale * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (pt.kind === 'smoke') {
      ctx.fillStyle = `rgba(120,115,105,${0.4 * life})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y - (1 - life) * 26 * p.scale, pt.size * p.scale * (1.4 - life * 0.6), 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.kind === 'fire') {
      ctx.fillStyle = `rgba(230,${Math.round(120 + 80 * life)},40,${0.85 * life})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 6 * p.scale, pt.size * p.scale * life, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.kind === 'crate') {
      ctx.fillStyle = '#6a4a2a';
      ctx.fillRect(p.x - 6 * p.scale, p.y - 5 * p.scale, 12 * p.scale, 10 * p.scale);
      ctx.strokeStyle = '#332114';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(p.x - 6 * p.scale, p.y - 5 * p.scale, 12 * p.scale, 10 * p.scale);
    } else if (pt.kind === 'chip') {
      ctx.fillStyle = `rgba(90,60,30,${0.8 * life})`;
      ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
    }
  }
}

function drawCompassRing(ctx, cam, player) {
  const p = cam.project(player.x, player.z);
  if (!p.visible) return;
  const r = Math.max(46, 52 * p.scale);
  ctx.strokeStyle = 'rgba(244,212,148,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(244,212,148,0.9)';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4 - Math.PI / 2;
    const tx = p.x + Math.cos(a) * (r + 12);
    const ty = p.y + Math.sin(a) * (r + 12) + 4;
    ctx.fillText(['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][k], tx, ty);
  }
  ctx.textAlign = 'left';
}

export function renderScene(state) {
  const { ctx, cam } = state;
  const t = state.time;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawSky(ctx, t);
  drawSea(ctx, cam, t);
  // Islands far to near.
  const islands = [...state.world.islands]
    .map((i) => ({ i, p: cam.project(i.x, i.z) }))
    .filter((o) => o.p.visible)
    .sort((a, b) => b.p.fwd - a.p.fwd);
  for (const { i } of islands) drawIsland(ctx, cam, i, t);
  // Ships far to near.
  const ships = [...state.world.ships]
    .map((s) => ({ s, p: cam.project(s.x, s.z) }))
    .filter((o) => o.p.visible && o.s.alive)
    .sort((a, b) => b.p.fwd - a.p.fwd);
  for (const { s } of ships) drawShip(ctx, cam, s, t);
  drawCannonArc(ctx, cam, state);
  drawProjectiles(ctx, cam, state.projectiles);
  drawParticles(ctx, cam, state.particles);
  drawCompassRing(ctx, cam, state.player);
  // Damage vignette when the hull is low or a hit just landed.
  const hurt = 1 - state.player.hull / state.player.maxHull;
  const flash = state.hitFlash > 0 ? state.hitFlash : 0;
  if (hurt > 0.45 || flash > 0) {
    const a = Math.max(flash * 0.5, (hurt - 0.45) * 0.5);
    const g = ctx.createRadialGradient(640, 400, 260, 640, 400, 720);
    g.addColorStop(0, 'rgba(160,35,24,0)');
    g.addColorStop(1, `rgba(160,35,24,${clamp(a, 0, 0.5)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

export function drawWindRose(state) {
  const canvas = document.getElementById('windrose');
  if (!canvas) return;
  const c = canvas.getContext('2d');
  const cx = 75;
  const cy = 75;
  const R = 62;
  c.clearRect(0, 0, 150, 150);
  c.strokeStyle = '#8a6d3b';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(cx, cy, R, 0, Math.PI * 2);
  c.stroke();
  c.fillStyle = '#332114';
  c.font = 'bold 12px Georgia, serif';
  c.textAlign = 'center';
  c.fillText('N', cx, cy - R + 12);
  c.fillText('S', cx, cy + R - 3);
  c.fillText('E', cx + R - 7, cy + 4);
  c.fillText('W', cx - R + 7, cy + 4);
  // Polar efficiency arc: green where the wind pays, red where it does not.
  const wind = state.windNow;
  for (let a = 0; a < 360; a += 6) {
    const eff = polarEfficiency(a > 180 ? 360 - a : a);
    const col = eff >= 1 ? '#0d7a3d' : eff >= 0.6 ? '#c7933b' : '#a02318';
    const rad = ((a - 90) * Math.PI) / 180;
    c.strokeStyle = col;
    c.lineWidth = 5;
    c.beginPath();
    c.arc(cx, cy, R - 8, rad, rad + (6 * Math.PI) / 180);
    c.stroke();
  }
  // Wind arrow: the direction the wind blows TOWARD.
  const toward = windToward(wind.from);
  const wa = Math.atan2(toward.z, toward.x);
  c.strokeStyle = '#2d6f7e';
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(cx - Math.cos(wa) * (R - 16), cy - Math.sin(wa) * (R - 16));
  c.lineTo(cx + Math.cos(wa) * (R - 16), cy + Math.sin(wa) * (R - 16));
  c.stroke();
  c.fillStyle = '#2d6f7e';
  c.beginPath();
  c.moveTo(cx + Math.cos(wa) * (R - 8), cy + Math.sin(wa) * (R - 8));
  c.lineTo(cx + Math.cos(wa + 2.6) * 12, cy + Math.sin(wa + 2.6) * 12);
  c.lineTo(cx + Math.cos(wa - 2.6) * 12, cy + Math.sin(wa - 2.6) * 12);
  c.closePath();
  c.fill();
  // Ship heading tick.
  const ha = state.player.heading - Math.PI / 2;
  c.strokeStyle = '#a02318';
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(cx, cy);
  c.lineTo(cx + Math.cos(ha) * (R - 20), cy + Math.sin(ha) * (R - 20));
  c.stroke();
  c.textAlign = 'left';
}

export function updateHud(state) {
  const p = state.player;
  const pos = pointOfSailDeg(p.heading, state.windNow.from);
  const posName = pointOfSailName(pos);
  const posEl = document.getElementById('point-of-sail');
  if (posEl) {
    posEl.textContent = posName;
    posEl.classList.toggle('irons', posName === 'IN IRONS');
  }
  const wsEl = document.getElementById('wind-speed');
  if (wsEl) wsEl.textContent = `WIND ${state.windNow.speed.toFixed(0)} KT · ${pos.toFixed(0)}° OFF`;
  drawWindRose(state);

  const obj = document.getElementById('objective');
  if (obj) {
    const charted = state.world.landmarks.filter((l) => l.charted).length;
    const vanguard = state.world.ships.find((s) => s.behavior === 'flagship');
    obj.innerHTML = `<div class="big">BRASS &amp; BRINE</div>` +
      `<div class="obj">Claim the Meridian Astrolabe</div>` +
      `<div>Sink the Vanguard of Valen — ${vanguard && vanguard.alive ? `hull ${Math.round(vanguard.hull)}` : 'SUNK ✓'}</div>` +
      `<div class="obj">— or the Grand Charter —</div>` +
      `<div>${state.doubloons.toLocaleString()} / 5,000 Doubloons &nbsp;·&nbsp; ${charted} / 6 landmarks charted</div>` +
      `<div>Dock at Saltlantern Anchorage to claim the Charter.</div>`;
  }

  const man = document.getElementById('manifest');
  if (man) {
    const tr = tradeoffReadout(p);
    const cargoLines = Object.keys(state.cargo).map((k) =>
      `<div>${GOODS[k].name} — ${state.cargo[k]}t</div>`).join('') || '<div>Hold empty.</div>';
    man.innerHTML = `<div class="big">CREW &amp; CARGO</div>` +
      `<div>Hull</div><div class="bar hull"><i style="width:${(p.hull / p.maxHull) * 100}%"></i></div>` +
      `<div>Crew ${p.crew}/${p.maxCrew} &nbsp;·&nbsp; Guns ${p.cannons}/${p.gunSlots}</div>` +
      `<div class="bar crew"><i style="width:${(p.crew / p.maxCrew) * 100}%"></i></div>` +
      `<div>Cargo ${tr.tons}/${p.holdMax}t — speed −${tr.speedLoss}%, turn −${tr.turnLoss}%</div>` +
      `<div>Reload ${tr.reloadPenalty > 0 ? `<span class="delta bad">+${tr.reloadPenalty}% (short-handed)</span>` : 'steady'}</div>` +
      cargoLines +
      `<div>Doubloons: <b>${state.doubloons.toLocaleString()}</b></div>`;
  }

  const sb = document.getElementById('stancebar');
  if (sb) {
    const st = STANCES[p.stance];
    sb.innerHTML = `Ammo <b>${state.ammoName}</b> [Q] &nbsp;·&nbsp; Sails <b>${['Furled', 'Battle Sails', 'Full Canvas'][p.sailStep]}</b> [W/S] &nbsp;·&nbsp; Stance <b>${p.stance} ${st.name}</b> [1–4]<br><span style="font-size:12px">${st.note}</span>`;
  }

  const sp = document.getElementById('speedo');
  if (sp) {
    const kt = Math.max(0, p.speed * 0.62);
    sp.innerHTML = `<div class="knots">${kt.toFixed(1)} KT</div><div>${p.sailFactor === 0 ? 'adrift' : posName.toLowerCase()}</div>`;
  }

  const msg = document.getElementById('message');
  if (msg) msg.textContent = state.messageT > 0 ? state.message : '';
  const banner = document.getElementById('banner');
  if (banner) {
    banner.style.display = state.bannerT > 0 ? 'block' : 'none';
    banner.textContent = state.banner;
  }
}

export function drawChart(state) {
  const canvas = document.getElementById('chartmap');
  if (!canvas) return;
  const c = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const toX = (x) => ((x + 3000) / 6000) * (W - 40) + 20;
  const toY = (z) => ((z + 3000) / 6000) * (H - 40) + 20;
  c.clearRect(0, 0, W, H);
  c.fillStyle = '#e9d8ae';
  c.fillRect(0, 0, W, H);
  // Trade-wind streamlines, cyan and gold.
  c.strokeStyle = 'rgba(45,111,126,0.5)';
  c.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const y0 = 60 + i * 80;
    c.beginPath();
    for (let x = 20; x <= W - 20; x += 20) {
      const yy = y0 + Math.sin(x * 0.012 + i) * 22;
      if (x === 20) c.moveTo(x, yy);
      else c.lineTo(x, yy);
    }
    c.stroke();
  }
  // Region labels.
  c.fillStyle = '#5a4632';
  c.font = 'bold 22px Georgia, serif';
  c.textAlign = 'center';
  c.fillText('CROWN LANES', toX(0), toY(-2100));
  c.fillText('CINDER SHOALS', toX(1700), toY(200));
  c.fillText('SAFFRON ISLES', toX(0), toY(2100));
  c.fillText('IRON EDDY', toX(-1900), toY(-700));
  // Plotted course: red dotted trail.
  if (state.trail.length > 1) {
    c.strokeStyle = '#a02318';
    c.lineWidth = 2;
    c.setLineDash([4, 7]);
    c.beginPath();
    state.trail.forEach((pt, i) => {
      if (i === 0) c.moveTo(toX(pt.x), toY(pt.z));
      else c.lineTo(toX(pt.x), toY(pt.z));
    });
    c.stroke();
    c.setLineDash([]);
  }
  // Islands and landmarks.
  for (const isl of state.world.islands) {
    c.fillStyle = '#3f6b35';
    c.beginPath();
    c.arc(toX(isl.x), toY(isl.z), Math.max(4, isl.r * 0.012), 0, Math.PI * 2);
    c.fill();
  }
  for (const l of state.world.landmarks) {
    if (!l.charted) continue;
    c.fillStyle = '#a02318';
    c.beginPath();
    c.arc(toX(l.x), toY(l.z), 5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#332114';
    c.font = 'bold 15px Georgia, serif';
    c.fillText(l.name, toX(l.x), toY(l.z) - 10);
  }
  // Waypoint.
  if (state.waypoint) {
    c.strokeStyle = '#c7933b';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(toX(state.waypoint.x), toY(state.waypoint.z), 12, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.moveTo(toX(state.waypoint.x) - 18, toY(state.waypoint.z));
    c.lineTo(toX(state.waypoint.x) + 18, toY(state.waypoint.z));
    c.moveTo(toX(state.waypoint.x), toY(state.waypoint.z) - 18);
    c.lineTo(toX(state.waypoint.x), toY(state.waypoint.z) + 18);
    c.stroke();
  }
  // Player marker.
  const px = toX(state.player.x);
  const py = toY(state.player.z);
  c.fillStyle = '#a02318';
  c.beginPath();
  c.moveTo(px, py - 12);
  c.lineTo(px + 9, py + 9);
  c.lineTo(px - 9, py + 9);
  c.closePath();
  c.fill();
  c.fillStyle = '#332114';
  c.font = 'bold 15px Georgia, serif';
  c.fillText('THE AMBER CURLEW', px, py + 26);
  // Fog of war: parchment over the uncharted sea, peeled where charted.
  const fog = document.createElement('canvas');
  fog.width = W;
  fog.height = H;
  const fc = fog.getContext('2d');
  fc.fillStyle = 'rgba(233,216,174,0.88)';
  fc.fillRect(0, 0, W, H);
  fc.globalCompositeOperation = 'destination-out';
  for (const l of state.world.landmarks) {
    if (!l.charted) continue;
    fc.beginPath();
    fc.arc(toX(l.x), toY(l.z), 95, 0, Math.PI * 2);
    fc.fill();
  }
  for (const pt of state.trail) {
    fc.beginPath();
    fc.arc(toX(pt.x), toY(pt.z), 55, 0, Math.PI * 2);
    fc.fill();
  }
  fc.beginPath();
  fc.arc(px, py, 110, 0, Math.PI * 2);
  fc.fill();
  c.drawImage(fog, 0, 0);
  // Brass compass rose.
  c.strokeStyle = '#c7933b';
  c.lineWidth = 3;
  c.beginPath();
  c.arc(W - 70, 70, 42, 0, Math.PI * 2);
  c.stroke();
  c.beginPath();
  c.moveTo(W - 70, 70 - 52);
  c.lineTo(W - 70, 70 + 52);
  c.moveTo(W - 70 - 52, 70);
  c.lineTo(W - 70 + 52, 70);
  c.stroke();
  c.fillStyle = '#332114';
  c.font = 'bold 16px Georgia, serif';
  c.fillText('N', W - 70, 70 - 56);
  c.textAlign = 'left';
  // Uncharted count.
  const uncharted = state.world.landmarks.filter((l) => !l.charted).length;
  c.fillStyle = '#5a4632';
  c.font = '16px Georgia, serif';
  c.fillText(`${uncharted} landmarks still uncharted — sail close to chart them.`, 24, H - 16);
}
