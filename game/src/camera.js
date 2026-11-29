// The horizon camera — a 2.5D perspective. The lens sits low behind the
// ship, elevated about 32 degrees, the horizon painted across the top 22%
// of the frame, the sea falling away toward the viewer. Distant ships shrink
// toward the horizon; near water fills the bottom of the frame.
export const VIEW_W = 1280;
export const VIEW_H = 800;
export const HORIZON_Y = 176; // 22% of 800
export const NEAR = 120; // world units at the bottom edge
export const FOCAL = 620; // perspective focal length

export class Camera {
  constructor() {
    this.x = 0;
    this.z = 0;
    this.heading = 0;
    this.shake = 0;
    this.sway = 0;
  }

  // Chase the player: sit behind her, look along her heading, the ship
  // herself a little left of centre so the sea ahead opens to the right.
  follow(ship, t, dt) {
    const lookOffset = 55;
    const fx = Math.sin(ship.heading);
    const fz = -Math.cos(ship.heading);
    const rx = Math.cos(ship.heading);
    const rz = Math.sin(ship.heading);
    const lookX = ship.x + rx * lookOffset;
    const lookZ = ship.z + rz * lookOffset;
    const dist = 165;
    const tx = lookX - fx * dist;
    const tz = lookZ - fz * dist;
    const k = 1 - Math.pow(0.001, dt);
    this.x += (tx - this.x) * k;
    this.z += (tz - this.z) * k;
    this.heading = ship.heading;
    this.sway = Math.sin(t * 0.3) * 0.02;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 2.2);
  }

  set(x, z, heading) {
    this.x = x;
    this.z = z;
    this.heading = heading;
  }

  // World point -> screen. Returns {x, y, scale, fwd, visible}.
  project(wx, wz) {
    const h = this.heading + this.sway;
    const dx = wx - this.x;
    const dz = wz - this.z;
    const fwd = dx * Math.sin(h) + dz * -Math.cos(h);
    const right = dx * Math.cos(h) + dz * Math.sin(h);
    if (fwd < NEAR * 0.45) return { x: 0, y: 0, scale: 0, fwd, visible: false };
    const scale = FOCAL / fwd;
    const shx = this.shake > 0 ? (Math.sin(this.shake * 91) * this.shake * 9) : 0;
    const shy = this.shake > 0 ? (Math.cos(this.shake * 113) * this.shake * 7) : 0;
    const sx = VIEW_W / 2 + right * scale + shx;
    const sy = HORIZON_Y + (VIEW_H - HORIZON_Y) * (NEAR / fwd) + shy;
    return { x: sx, y: sy, scale, fwd, visible: true };
  }

  scaleAt(fwd) {
    return FOCAL / Math.max(fwd, NEAR * 0.45);
  }

  // Screen point -> the world point on the sea under it (for mouse aiming).
  unproject(sx, sy) {
    const f = clamp01((sy - HORIZON_Y) / (VIEW_H - HORIZON_Y));
    const fwd = f <= 0.001 ? 4000 : NEAR / f;
    const right = (sx - VIEW_W / 2) / this.scaleAt(fwd);
    const h = this.heading + this.sway;
    const dx = right * Math.cos(h) + fwd * Math.sin(h);
    const dz = right * Math.sin(h) + fwd * -Math.cos(h);
    return { x: this.x + dx, z: this.z + dz, fwd };
  }
}

function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
