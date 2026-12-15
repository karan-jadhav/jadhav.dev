import { clamp, move, spawn } from "./district.mjs";
import { elevation, station } from "./streets.mjs";
import { buildingAt, canWalk, mapped, nearby, size } from "./world.mjs";

// The line acts at the upper torso. World positions use the soles of the feet.
const gravity = 21,
  shoulder = 1.3;
const ease = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));
const angle = (r) => Math.atan2(Math.sin(r), Math.cos(r));

function anchors(buildings) {
  const points = [];
  for (const b of buildings) {
    b.ring.forEach(([x, z], i) => {
      const [u, v] = b.ring[(i + 1) % b.ring.length];
      const n = Math.ceil(Math.hypot(u - x, v - z) / 18);
      for (let j = 0; j < n; j++)
        points.push({ x: x + ((u - x) * j) / n, z: z + ((v - z) * j) / n, y: b.height + 0.3 });
    });
  }
  return points;
}
const mappedHooks = anchors(mapped);
for (const u of [37, station.length - 1.2]) {
  const [x, z] = station.point(u, 2.28);
  mappedHooks.push({ x, z, y: 39 });
}
const tileHooks = new WeakMap();

// The station's front towers project beyond its main roof.
export function roofHeight(x, z) {
  if (x > -77 && x < 15 && z > -172 && z < -111) {
    const [u, v] = station.project(x, z);
    if (v >= -9.7 && v < 2.3 && (Math.abs(u - 37) < 3.6 || Math.abs(u - station.length + 1.2) < 3.6))
      return 39;
    if (v >= -9 && v < 0.3 && u > 0 && u < 36) return 30.9;
  }
  return buildingAt(x, z)?.height ?? 0;
}

function visible(p, h) {
  const dx = h.x - p.x,
    dz = h.z - p.z;
  const steps = Math.ceil(Math.hypot(dx, dz) / 2);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (roofHeight(p.x + dx * t, p.z + dz * t) > (p.y + shoulder) * (1 - t) + h.y * t) return false;
  }
  return true;
}
function catchLine(p) {
  const a = p.air;
  const sx = Math.sin(a.heading),
    sz = Math.cos(a.heading);
  let best = Infinity,
    hook;
  function consider(h) {
    const dx = h.x - p.x,
      dz = h.z - p.z,
      dy = h.y - p.y - shoulder;
    if (dy < 6 || Math.abs(dx) > 160 || Math.abs(dz) > 160) return;
    const ahead = dx * sx + dz * sz,
      side = dx * sz - dz * sx;
    if (ahead < 3 || ahead > 155 || Math.abs(side) > 90) return;
    // A glancing catch by the next corner leaves room to pass the wall.
    const lead = clamp(p.speed * 1.4 + 0.36 * (p.y - 34), 23, 68);
    const score =
      Math.abs(ahead - lead) +
      Math.abs(Math.abs(side) - 16) * 1.35 +
      Math.max(0, 28 - dy) * 1.6 +
      Math.max(0, dy - 54) * 0.45 +
      (Math.sign(side) === a.hand ? 9 : 0) -
      Math.sign(side) * a.steer * 14;
    if (score < best && visible(p, h)) {
      best = score;
      hook = h;
    }
  }
  mappedHooks.forEach(consider);
  nearby(p.x, p.z, 160, (cell) => {
    if (!tileHooks.has(cell)) tileHooks.set(cell, anchors(cell.towers));
    tileHooks.get(cell).forEach(consider);
  });
  if (!hook) return;
  const dx = hook.x - p.x,
    dy = hook.y - p.y - shoulder,
    dz = hook.z - p.z;
  const length = Math.hypot(dx, dy, dz);
  a.hand = dx * sz - dz * sx > 0 ? 1 : -1;
  // Pay out briefly when catching at high outward speed. Sudden stops
  // would throw away the radial velocity in a single frame.
  const payout = Math.max(0, -(dx * a.vx + dy * a.vy + dz * a.vz) / length);
  return { hook, hand: a.hand, length, payout, age: 0, tension: 0, rising: false, reel: 0 };
}

function airborne(p, vy) {
  p.air = {
    vx: p.speed * Math.sin(p.facing),
    vz: p.speed * Math.cos(p.facing),
    vy,
    heading: p.facing,
    bank: 0,
    steer: 0,
    aim: 0,
    tilt: 0,
    retry: 0,
    hand: 0,
    load: 0,
    intro: 0,
  };
}
export function takeOff(p) {
  p.y ??= elevation(p.x, p.z);
  p.approach = undefined;
  p.speed = Math.max(p.speed, 18);
  p.facing = p.yaw;
  airborne(p, 25);
  p.air.line = catchLine(p);
}

export function swingStart() {
  // The avenue leads west to the station. Both sides belong to generated blocks.
  const p = spawn({ point: [968, -size], aim: [0, -size] });
  p.y = 68;
  p.speed = 30;
  airborne(p, -8);
  p.air.line = catchLine(p);
  p.air.reach = p.air.hand;
  p.air.ready = true;
  p.air.intro = 1;
  return p;
}

// Find dry pavement when switching to the map mid-flight or touching down
// on a divider or over the creek. Prefer the closest point to the landing.
export function streetLevel(p) {
  if (!canWalk(p.x, p.z)) {
    for (let r = 1; r < 200; r += 2) {
      for (let i = 0; i < 24; i++) {
        const angle = p.yaw + (i * Math.PI) / 12;
        const x = p.x + r * Math.sin(angle),
          z = p.z + r * Math.cos(angle);
        if (canWalk(x, z)) return spawn({ point: [x, z], aim: [x + Math.sin(p.yaw), z + Math.cos(p.yaw)] });
      }
    }
    return spawn();
  }
  p.air = undefined;
  p.y = undefined;
  p.speed = 0;
  return p;
}

// Unilateral distance constraint. Wind in slack while approaching, then
// remove only outward radial motion. The tangential velocity survives
// both the tightening of the line and letting go.
function constrain(p, a, line, thrust, dt) {
  const { hook } = line;
  const dx = hook.x - p.x,
    dy = hook.y - p.y - shoulder,
    dz = hook.z - p.z;
  const d = Math.max(0.01, Math.hypot(dx, dy, dz)),
    nx = dx / d,
    ny = dy / d,
    nz = dz / d;
  const inward = a.vx * nx + a.vy * ny + a.vz * nz;
  line.age += dt;
  if (line.age >= 0.05) {
    line.age -= 0.05;
    if (!visible(p, hook)) {
      a.line = undefined;
      return;
    }
  }
  line.payout = Math.max(0, line.payout - 95 * dt);
  const pump = clamp(1 - Math.abs(a.vy) / 22, 0, 1);
  line.reel = ease(line.reel, pump * (clamp((32 - p.speed) * 0.5, 1.2, 8) + 4 * Math.max(0, thrust)), 7, dt);
  const rate = line.reel - line.payout;
  line.length = Math.min(d, line.length - rate * dt);
  const correction = d - line.length;
  const impulse = Math.max(0, rate - inward);
  line.tension = impulse / dt;
  p.x += nx * correction;
  p.y += ny * correction;
  p.z += nz * correction;
  a.vx += nx * impulse;
  a.vy += ny * impulse;
  a.vz += nz * impulse;
  if (a.vy > 0 && line.tension > 5) line.rising = true;
  // Follow the arc into its climb before transferring to a new line.
  if (
    dy < 2 ||
    (line.rising && a.vy > Math.max(12, p.speed * 0.58)) ||
    (dx * a.vx + dz * a.vz < 0 && a.vy < 0 && line.rising) ||
    d < 6
  ) {
    a.line = undefined;
    a.retry = 0.22;
  }
}

// Deflect a glancing hit along the wall. A direct approach with the
// grip held converts incoming horizontal speed to a run up the face.
function collide(p, x, z, held, dt) {
  const a = p.air,
    dx = p.x - x,
    dz = p.z - z;
  const step = Math.hypot(dx, dz);
  if (!step) return;
  const u = p.x + (dx / step) * 1.4,
    v = p.z + (dz / step) * 1.4;
  // Falling onto a roof is a landing, not a collision with its side.
  const base = roofHeight(x, z);
  if (Math.max(base, p.y) >= Math.max(roofHeight(u, v), roofHeight(p.x, p.z))) return;
  // At an inside corner there may be no clear tangent. Run up the
  // second face instead of ricocheting between the two normals.
  if (held && a.wall > 0) {
    p.x = x;
    p.z = z;
    const carry = clamp(15 / Math.max(1, p.speed), 0.94, 1);
    a.vx *= carry;
    a.vz *= carry;
    a.vy = Math.max(a.vy, 19);
    a.line = undefined;
    a.wall = 0.24;
    a.retry = 0.15;
    return;
  }
  const b = buildingAt(u, v) ?? buildingAt(p.x, p.z);
  let tx = -dz / step,
    tz = dx / step,
    near = Infinity;
  if (b?.height) {
    for (let i = 0; i < b.ring.length; i++) {
      const [bx, bz] = b.ring[i],
        [ex, ez] = b.ring[(i + 1) % b.ring.length];
      const w = ex - bx,
        h = ez - bz;
      const t = clamp(((u - bx) * w + (v - bz) * h) / (w * w + h * h), 0, 1);
      const dist = Math.hypot(u - bx - t * w, v - bz - t * h);
      if (dist < near) {
        near = dist;
        tx = w / Math.hypot(w, h);
        tz = h / Math.hypot(w, h);
      }
    }
  }
  const along = tx * a.vx + tz * a.vz;
  const normal = Math.abs(tz * a.vx - tx * a.vz);
  p.x = x;
  p.z = z;
  a.vx = tx * along;
  a.vz = tz * along;
  if (held) {
    if (normal > 6) a.vy = Math.max(a.vy, normal * 0.68);
    a.wall = 0.24;
    if (Math.abs(along) < 14) {
      const sign = Math.sign(along) || 1;
      a.vx = tx * 14 * sign;
      a.vz = tz * 14 * sign;
    }
    const sign = Math.sign((x - (b?.x ?? u)) * tz - (z - (b?.z ?? v)) * tx) || 1;
    const away = Math.max(3.5, normal * 0.19);
    a.vx += tz * sign * away;
    a.vz -= tx * sign * away;
    a.heading = Math.atan2(a.vx, a.vz);
    a.retry = 0.19;
  }
  // Slide through the remaining substep, including at concave corners.
  if (roofHeight(x + a.vx * dt, z + a.vz * dt) <= p.y) {
    p.x += a.vx * dt;
    p.z += a.vz * dt;
  } else if (held) {
    a.vx = (-dx / step) * 18;
    a.vz = (-dz / step) * 18;
    a.heading = Math.atan2(a.vx, a.vz);
  }
  a.line = undefined;
}

function step(p, turn, thrust, held, dt) {
  const a = p.air;
  a.intro = Math.max(0, a.intro - dt * 1.4);
  a.wall = Math.max(0, (a.wall ?? 0) - dt);
  a.retry -= dt;
  if (!held) {
    a.line = undefined;
    a.retry = 0;
  } else if (!a.line && a.vy < 3 && a.retry <= 0) {
    a.line = catchLine(p);
    a.retry = 0.095;
  }
  if (a.running && a.line) {
    a.vy = 24;
    a.running = false;
  }
  const line = a.line;
  const previous = p.facing;
  const rotate = clamp(a.aim * 5, -2.1, 2.1) * dt;
  a.aim -= rotate;
  a.steer = ease(a.steer, turn, 9, dt);
  const steer = rotate + a.steer * (line ? 1.7 : 0.85) * dt;
  a.heading += steer;
  // Lean against a side pull to keep a chosen bearing through a street.
  // Fall freely along the tangent once the player lets go.
  let correction = 0;
  if (held) {
    correction = clamp(angle(a.heading - p.facing) * 4.2, -1.65, 1.65);
  } else a.heading = p.facing + steer;
  const heading = p.facing + steer + correction * dt;
  // Steering rotates the velocity rather than adding speed. In free
  // flight with no input the only acceleration is gravity.
  const drive =
    (line ? clamp((29 - p.speed) * 0.85, 0, 9) : 0) +
    (line ? Math.max(0, thrust) * 9 : 0) +
    Math.min(0, thrust) * 13;
  const speed = Math.max(0, p.speed + (drive - (line ? 2 * Math.max(0, p.speed - 49) : 0)) * dt);
  a.vx = Math.sin(heading) * speed;
  a.vz = Math.cos(heading) * speed;
  const x = p.x,
    z = p.z;
  p.x += a.vx * dt;
  p.z += a.vz * dt;
  const fall = gravity + (!held ? Math.max(0, thrust) * 23 : 0);
  p.y += (a.vy - fall * dt * 0.5) * dt;
  a.vy -= fall * dt;
  if (line) constrain(p, a, line, thrust, dt);
  collide(p, x, z, held, dt);
  p.speed = Math.hypot(a.vx, a.vz);
  if (p.speed > 0.1) p.facing += angle(Math.atan2(a.vx, a.vz) - p.facing);
  p.yaw += angle(p.facing - p.yaw) * (1 - Math.exp(-dt * 7.2));
  a.bank = ease(a.bank, clamp(((p.facing - previous) / dt) * 0.65, -1, 1), 6, dt);
  a.tilt = ease(a.tilt, clamp(Math.atan2(a.vy, p.speed) * 0.36, -0.32, 0.24), 5, dt);
  a.reach = ease(a.reach ?? 0, a.line?.hand ?? 0, 12, dt);
  a.load = ease(a.load, clamp((a.line?.tension ?? 0) / 55, 0, 1), 10, dt);
  const roof = roofHeight(p.x, p.z);
  const ground = roof || elevation(p.x, p.z);
  if (p.y <= ground) {
    p.y = ground;
    if (held) {
      // Cross a low roof or an open plaza on foot until there's an
      // anchor in reach. Holding the button cannot bounce off empty air.
      if (!a.running) {
        a.running = true;
        a.retry = 0.23;
        a.line = undefined;
      }
      a.vy = 0;
      p.speed = clamp(p.speed, 12, 19);
      p.stride += dt * p.speed * 1.12;
    } else if (roof) {
      p.air = undefined;
      p.speed = 0;
    } else return streetLevel(p);
  } else a.running = false;
  return p;
}
export function fly(p, turn, thrust, held, dt) {
  if (p.air.ready && !held) return p;
  p.air.ready = false;
  const steps = Math.ceil(dt * 120);
  for (let i = 0; i < steps && p.air; i++)
    p = step(p, clamp(turn, -1, 1), clamp(thrust, -1, 1), held, dt / steps);

  return p;
}
export function walkRoof(p, forward, side, run, dt) {
  move(p, forward, side, run, dt, (x, z) => roofHeight(x, z) <= p.y);
  if (roofHeight(p.x, p.z) < p.y) airborne(p, 0);
}

export function chase(p, aspect, reduced) {
  const a = p.air;
  const tilt = reduced ? 0 : (a?.tilt ?? 0);
  const pitch = -0.18 + tilt,
    sin = Math.sin(p.yaw),
    cos = Math.cos(p.yaw);
  const speed = reduced ? 0 : clamp((p.speed - 15) / 32, 0, 1.2);
  const intro = reduced ? 0 : (a?.intro ?? 0);
  const distance = 4.35 + speed * 1.25 - intro * (0.45 + speed * 1.25);
  const slope = Math.tan(0.319 - tilt);
  let back = 0;
  while (back < distance) {
    const d = Math.min(back + 0.2, distance);
    if (roofHeight(p.x - sin * d, p.z - cos * d) > p.y + 1 + slope * d) break;
    back = d;
  }
  return {
    eye: [p.x - sin * back, p.y + 1 + slope * back, p.z - cos * back],
    pitch,
    yaw: p.yaw,
    back,
    roll: reduced ? 0 : -(a?.bank ?? 0) * 0.115,
    fov: 0.55 + (1 - intro) * (0.015 + speed * 0.16) + Math.max(0, 1 - aspect) * 0.33,
  };
}
