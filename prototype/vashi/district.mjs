import map from "../../public/vashi-map.json" with { type: "json" };

import { shops, station, inMedian, elevation, entry, entryPoint, entryBlocked } from "./streets.mjs";

// Plan coordinates are metres east and north of 19.065° N, 72.999° E.
// Use the same outlines for the roofs, picking, collision and mini-map.
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const paths = map.paths;
export const limits = [-470, -400, 343, 332];
export const places = [
  {
    name: "Vashi Station",
    id: 151768155,
    slug: "station",
    point: station.point(78, 43),
    aim: station.point(46),
    pin: [-25, -205],
  },
  {
    name: "Vishwaroop IT Park",
    id: 354844148,
    slug: "vishwaroop",
    point: entryPoint(entry.rail / 2, 12),
    approach: { width: 0.236, tilt: 0.109, offset: 1.24 },
    aim: entryPoint(entry.rail / 2, -12),
    pin: [-262, -79],
  },
  {
    name: "Raghuleela Mall",
    id: 1013444752,
    slug: "raghuleela",
    point: shops.point(39, 35),
    aim: shops.point(80),
    pin: [-210, -137],
  },
  {
    name: "Inorbit Mall",
    id: 353826897,
    slug: "inorbit",
    point: [139, 180],
    aim: [186, 134],
    pin: [237, 46],
  },
  {
    name: "Four Points",
    id: 1013444755,
    slug: "four-points",
    point: [106, 188],
    aim: [72, 150],
    pin: [73, 146],
  },
];
export const polygons = map.polygons.map(([kind, id, name, levels, ring, triangles]) => {
  const xs = ring.map((p) => p[0]),
    zs = ring.map((p) => p[1]);
  const left = Math.min(...xs),
    right = Math.max(...xs),
    bottom = Math.min(...zs),
    top = Math.max(...zs);
  const floors = levels || (id === 1013444752 ? 6 : id === 1013444755 ? 10 : 3 + (id % 7));
  const height = kind === "building" ? floors * 3.25 : 0;
  return {
    kind,
    id,
    name,
    ring,
    triangles,
    height,
    left,
    right,
    top,
    bottom,
    x: (left + right) / 2,
    z: (top + bottom) / 2,
  };
});
const solids = polygons.filter((b) => b.kind === "building" || b.kind === "water" || b.kind === "wetland");
export function contains(b, x, z) {
  if (x < b.left || x > b.right || z < b.bottom || z > b.top) return false;
  let inside = false;
  for (let i = 0, j = b.ring.length - 1; i < b.ring.length; j = i++) {
    const [a, y] = b.ring[i],
      [c, w] = b.ring[j];
    if (y > z !== w > z && x < ((c - a) * (z - y)) / (w - y) + a) inside = !inside;
  }
  return inside;
}
export function roofAt(x, z) {
  return solids.find((b) => contains(b, x, z));
}
export function nearest(x, z) {
  let best = places[0],
    distance = Infinity;
  for (const place of places) {
    const d = Math.hypot(place.point[0] - x, place.point[1] - z);
    if (d < distance) {
      best = place;
      distance = d;
    }
  }
  return { place: best, distance };
}
export function streetClear(x, z, solid = roofAt) {
  return !solid(x, z) && !inMedian(x, z) && !entryBlocked(x, z);
}
export function walkable(x, z) {
  return x >= limits[0] && x <= limits[2] && z >= limits[1] && z <= limits[3] && streetClear(x, z);
}
export function spawn(place = places[0]) {
  const [x, z] = place.point;
  const yaw = Math.atan2(place.aim[0] - x, place.aim[1] - z);
  return { x, z, yaw, facing: yaw, speed: 0, stride: 0, approach: place.approach };
}
export function move(p, forward, side, running, dt, allowed = walkable) {
  const { yaw } = p;
  const speed = (running ? 11 : 4.7) / Math.max(1, Math.hypot(forward, side));
  const dx = (Math.sin(yaw) * forward + Math.cos(yaw) * side) * speed * dt;
  const dz = (Math.cos(yaw) * forward - Math.sin(yaw) * side) * speed * dt;
  // Small substeps let a diagonal walk slide along an angled façade.
  const steps = Math.ceil(Math.hypot(dx, dz) / 0.22);
  const x = p.x,
    z = p.z;
  for (let i = 0; i < steps; i++) {
    const a = p.x + dx / steps,
      b = p.z + dz / steps;
    if (allowed(a, b)) {
      p.x = a;
      p.z = b;
    } else if (allowed(a, p.z)) p.x = a;
    else if (allowed(p.x, b)) p.z = b;
  }
  const dist = Math.hypot(p.x - x, p.z - z);
  p.speed = dist / Math.max(0.001, dt);
  if (dist > 0.0001) {
    const angle = Math.atan2(dx, dz) - p.facing;
    p.facing += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-18 * dt));
    p.stride += dist * (running ? 1.45 : 2.17);
  }
}
export function streetCamera(p, pitch, distance, solid = roofAt) {
  const sin = Math.sin(p.yaw),
    cos = Math.cos(p.yaw);
  // Start the office walk over one shoulder so the steps remain visible.
  // Settle into the ordinary chase camera by the time we reach the corner.
  const t = clamp(1 - p.stride / 22, 0, 1);
  const blend = t * t * (3 - 2 * t);
  const shift = ((p.approach?.offset ?? 0) * blend) / Math.max(distance, 0.001);
  let back = 0;
  while (back < distance) {
    const d = Math.min(back + 0.2, distance);
    const x = p.x + (cos * shift - sin) * d,
      z = p.z - (cos + sin * shift) * d;
    if (solid(x, z) || entryBlocked(x, z, true)) break;
    back = d;
  }
  const y = 1.41 + back * 0.12 + elevation(p.x, p.z);
  const offset = shift * back;
  return {
    eye: [p.x - sin * back + cos * offset, y, p.z - cos * back - sin * offset],
    yaw: p.yaw,
    pitch: pitch + (p.approach?.tilt ?? 0) * blend,
    widen: (p.approach?.width ?? 0) * blend,
    roll: 0,
    back,
  };
}
