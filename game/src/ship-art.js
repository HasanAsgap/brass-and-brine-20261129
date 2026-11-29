// Ship art — five procedural silhouettes, drawn from the ship class and
// faction, never from an image file. A brigantine, a lateen xebec, a
// three-masted galleon, a bellied fluyt and a single-masted sloop are all
// told apart at a glance by hull shape and sail plan.
import { FACTIONS, SHIP_CLASSES } from './catalog.js';
import { clamp } from './rng.js';

function sailPolygon(ctx, x, yTop, yBottom, halfTop, halfBottom, color, stripe = null) {
  ctx.beginPath();
  ctx.moveTo(x - halfTop, yTop);
  ctx.lineTo(x + halfTop, yTop);
  ctx.lineTo(x + halfBottom, yBottom);
  ctx.lineTo(x - halfBottom, yBottom);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = 'rgba(51,33,20,0.55)';
  ctx.lineWidth = Math.max(1, halfBottom * 0.06);
  ctx.stroke();
  if (stripe) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = stripe;
    const bands = 3;
    for (let i = 0; i < bands; i++) {
      const yy = yTop + ((yBottom - yTop) * (i + 0.5)) / bands;
      ctx.fillRect(x - halfBottom - 2, yy - (yBottom - yTop) * 0.09, halfBottom * 2 + 4, (yBottom - yTop) * 0.18);
    }
    ctx.restore();
  }
}

// Draw one ship. cam is a Camera (project + scaleAt). t is the clock.
export function drawShip(ctx, cam, ship, t) {
  const p = cam.project(ship.x, ship.z);
  if (!p.visible) return null;
  const def = SHIP_CLASSES[ship.cls];
  const fac = FACTIONS[ship.faction] || FACTIONS.free;
  const s = p.scale;
  const len = def.length * s;
  const beam = Math.max(4, def.beam * s);
  // Screen-space forward direction.
  const ahead = cam.project(ship.x + Math.sin(ship.heading) * 20, ship.z - Math.cos(ship.heading) * 20);
  const ang = Math.atan2(ahead.y - p.y, ahead.x - p.x);
  const bobY = -ship.bob * s * 0.35;
  const cx = p.x;
  const cy = p.y + bobY;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(ang + ship.heel * 0.4 + ship.pitch * 0.3);

  // Wake: foam trailing astern, stronger with speed.
  if (ship.speed > 2) {
    const wakeLen = len * (0.5 + ship.speed * 0.06);
    ctx.strokeStyle = `rgba(239,240,220,${clamp(0.15 + ship.speed * 0.02, 0, 0.5)})`;
    ctx.lineWidth = Math.max(1.5, beam * 0.16);
    ctx.beginPath();
    ctx.moveTo(-len * 0.45, -beam * 0.45);
    ctx.lineTo(-len * 0.45 - wakeLen, -beam * 0.9);
    ctx.moveTo(-len * 0.45, beam * 0.45);
    ctx.lineTo(-len * 0.45 - wakeLen, beam * 0.9);
    ctx.stroke();
  }

  // Hull: long ellipse with a pointed bow and a stern castle.
  ctx.beginPath();
  ctx.ellipse(0, 0, len * 0.5, beam * 0.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = fac.colors.hull;
  ctx.fill();
  ctx.strokeStyle = fac.colors.trim;
  ctx.lineWidth = Math.max(1, beam * 0.1);
  ctx.stroke();
  // Deck.
  ctx.beginPath();
  ctx.ellipse(0, 0, len * 0.44, beam * 0.36, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#6a4a2a';
  ctx.fill();
  // Bow: a small beakhead triangle forward.
  ctx.beginPath();
  ctx.moveTo(len * 0.48, 0);
  ctx.lineTo(len * 0.62, -beam * 0.18);
  ctx.lineTo(len * 0.62, beam * 0.18);
  ctx.closePath();
  ctx.fillStyle = fac.colors.trim;
  ctx.fill();
  // Stern castle for the big hulls.
  if (def.masts >= 3 || ship.cls === 'galleon') {
    ctx.fillStyle = fac.colors.accent;
    ctx.fillRect(-len * 0.5, -beam * 0.34, len * 0.16, beam * 0.68);
    ctx.fillStyle = fac.colors.trim;
    ctx.fillRect(-len * 0.5, -beam * 0.4, len * 0.16, beam * 0.08);
  }
  ctx.restore();

  // Masts and sails rise straight up out of the hull (screen -y), so the
  // sails tower into the sky while the hull sits on the sea.
  const mastH = len * (ship.cls === 'galleon' ? 1.15 : 0.95);
  const mastXs = [];
  if (def.masts === 1) mastXs.push(0);
  else if (def.masts === 2) mastXs.push(-len * 0.22, len * 0.22);
  else mastXs.push(-len * 0.3, 0, len * 0.3);
  const luff = ship.sailDamage > 0.3 ? 0.85 : 1; // torn canvas sags
  for (let m = 0; m < mastXs.length; m++) {
    const mx = cx + Math.cos(ang) * mastXs[m];
    const my = cy + Math.sin(ang) * mastXs[m];
    const topY = my - mastH * luff;
    const baseY = my - beam * 0.2;
    // Mast.
    ctx.strokeStyle = '#3a2a18';
    ctx.lineWidth = Math.max(1.5, s * 1.6);
    ctx.beginPath();
    ctx.moveTo(mx, my);
    ctx.lineTo(mx, topY);
    ctx.stroke();
    // Sails by rig.
    if (def.sailKind === 'lateen') {
      ctx.beginPath();
      ctx.moveTo(mx, topY);
      ctx.lineTo(mx + len * 0.34, baseY);
      ctx.lineTo(mx - len * 0.1, baseY);
      ctx.closePath();
      ctx.fillStyle = m === 0 ? fac.colors.sail : '#2a2a2a';
      ctx.fill();
      ctx.strokeStyle = 'rgba(51,33,20,0.6)';
      ctx.lineWidth = Math.max(1, s);
      ctx.stroke();
    } else if (def.sailKind === 'gaff') {
      sailPolygon(ctx, mx, topY + mastH * 0.12, baseY, len * 0.1, len * 0.2, fac.colors.sail);
    } else if (def.sailKind === 'striped') {
      sailPolygon(ctx, mx, topY + mastH * 0.08, baseY, len * 0.24, len * 0.3, fac.colors.sail, '#2d6f7e');
    } else {
      // Square rig: two sails per mast.
      const w1 = len * 0.26;
      const w2 = len * 0.2;
      sailPolygon(ctx, mx, topY, topY + mastH * 0.42, w1 * 0.85, w1, fac.colors.sail);
      sailPolygon(ctx, mx, topY + mastH * 0.46, baseY, w2 * 0.85, w2, fac.colors.sail);
    }
    // Player emblem: a crimson sun-compass on the mainsail.
    if (ship.faction === 'free' && m === (def.masts === 1 ? 0 : 1)) {
      const ex = mx;
      const ey = topY + mastH * 0.3;
      ctx.fillStyle = '#a02318';
      ctx.beginPath();
      ctx.arc(ex, ey, Math.max(2.5, s * 3.2), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffd466';
      ctx.lineWidth = Math.max(1, s * 0.9);
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        ctx.moveTo(ex + Math.cos(a) * s * 3.4, ey + Math.sin(a) * s * 3.4);
        ctx.lineTo(ex + Math.cos(a) * s * 5.4, ey + Math.sin(a) * s * 5.4);
      }
      ctx.stroke();
    }
    // Pennant.
    ctx.strokeStyle = fac.colors.trim;
    ctx.lineWidth = Math.max(1, s);
    ctx.beginPath();
    ctx.moveTo(mx, topY);
    ctx.lineTo(mx + len * 0.16, topY + s * 3);
    ctx.lineTo(mx, topY + s * 6);
    ctx.stroke();
  }

  // Hull bar for enemies (and the player when hurt), drawn above the sails.
  if (ship.faction !== 'free' || ship.hull < ship.maxHull) {
    const bw = Math.max(34, len * 0.62);
    const bx = cx - bw / 2;
    const by = cy - mastH - 16;
    ctx.fillStyle = 'rgba(12,32,42,0.75)';
    ctx.fillRect(bx - 2, by - 2, bw + 4, 9);
    ctx.fillStyle = '#a02318';
    ctx.fillRect(bx, by, bw, 5);
    ctx.fillStyle = '#7fc97f';
    ctx.fillRect(bx, by, bw * clamp(ship.hull / ship.maxHull, 0, 1), 5);
    if (ship.name) {
      ctx.fillStyle = '#ffe9b0';
      ctx.font = `bold ${Math.max(11, Math.round(s * 7))}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillText(ship.name, cx, by - 5);
      ctx.textAlign = 'left';
    }
  }
  return { x: cx, y: cy, scale: s, length: len };
}

// A low island mound with sand, green and (for ports) a lighthouse tower.
export function drawIsland(ctx, cam, island, t) {
  const p = cam.project(island.x, island.z);
  if (!p.visible) return;
  const s = p.scale;
  const r = island.r * s;
  if (r < 2) return;
  const y = p.y;
  // Sand rim and green mound.
  ctx.beginPath();
  ctx.ellipse(p.x, y, r, r * 0.32, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#d9c08a';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(p.x, y - r * 0.1, r * 0.72, r * 0.24, 0, 0, Math.PI * 2);
  ctx.fillStyle = island.kind === 'spire' || island.kind === 'arch' ? '#4a4038' : '#3f6b35';
  ctx.fill();
  if (island.kind === 'spire') {
    ctx.fillStyle = '#2a2320';
    ctx.beginPath();
    ctx.moveTo(p.x - r * 0.3, y - r * 0.1);
    ctx.lineTo(p.x, y - r * 1.5);
    ctx.lineTo(p.x + r * 0.3, y - r * 0.1);
    ctx.closePath();
    ctx.fill();
  } else if (island.kind === 'arch') {
    ctx.strokeStyle = '#3a3230';
    ctx.lineWidth = Math.max(2, r * 0.12);
    ctx.beginPath();
    ctx.arc(p.x, y - r * 0.1, r * 0.45, Math.PI, 0);
    ctx.stroke();
  }
  if (island.lighthouse) {
    const th = r * 1.1;
    ctx.fillStyle = '#efe2c4';
    ctx.fillRect(p.x - r * 0.07, y - r * 0.1 - th, r * 0.14, th);
    ctx.fillStyle = '#a02318';
    ctx.fillRect(p.x - r * 0.09, y - r * 0.1 - th, r * 0.18, th * 0.22);
    // Rotating light beam.
    const a = t * 0.5;
    const grad = ctx.createLinearGradient(p.x, y - r * 0.1 - th, p.x + Math.cos(a) * r * 2.4, y - r * 0.1 - th + Math.sin(a) * r * 0.4);
    grad.addColorStop(0, 'rgba(255, 233, 176, 0.5)');
    grad.addColorStop(1, 'rgba(255, 233, 176, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(p.x, y - r * 0.1 - th);
    ctx.lineTo(p.x + Math.cos(a - 0.1) * r * 2.4, y - r * 0.1 - th + Math.sin(a - 0.1) * r * 0.5);
    ctx.lineTo(p.x + Math.cos(a + 0.1) * r * 2.4, y - r * 0.1 - th + Math.sin(a + 0.1) * r * 0.5);
    ctx.closePath();
    ctx.fill();
  }
}
