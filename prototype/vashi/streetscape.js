import { facade } from "./buildings.js";
import { shops, station, northRoad, hotelRoad, dividers, steps, entry } from "./streets.mjs";
const iron = 0x413c4b,
  steel = 0xaea6aa,
  white = 0xf4e2c8,
  yellow = 0xf2ac3d;
const wallAlong = (m, axis) => facade(m, axis.point(0), axis.point(axis.length));

function curb(wall, a, b, v, d = 0.34) {
  wall.bar((a + b) / 2, 0.114, b - a, 0.23, v, d, 0x252331, true);
  for (let u = a; u <= b - 1; u += 2) {
    wall.panel(u + 0.5, 0.116, 1, 0.231, v + d + 0.013, yellow);
    wall.panel(u + 0.5, 0.116, 1, 0.231, v - 0.013, yellow);
    wall.bar(u + 0.5, 0.235, 1, 0.016, v, d, yellow);
  }
}
function cart(m) {
  const { box, tube, q } = m;
  for (const s of [-1, 1]) {
    tube([s * 0.55, 0.32, -0.081], [s * 0.55, 0.32, 0.081], 0.32, 0.32, iron, 10);
    box(s * 0.55, 0.63, 0, 0.08, 0.69, 0.08, yellow);
  }
  box(0, 0.89, 0, 1.54, 0.55, 0.84, 0xd16d31);
  box(0, 1.2, 0, 1.68, 0.098, 0.93, white);
  tube([0, 1.1, 0], [0, 2.88, 0], 0.044, 0.023, steel);
  for (let j = 0; j < 12; j++) {
    const tip = (i, y) => [1.39 * Math.sin((i * Math.PI) / 6), y, 1.39 * Math.cos((i * Math.PI) / 6)];
    const c = [0xed5943, 0xf6c159, 0x528d8e, white][j % 4];
    q([0, 2.86, 0], tip(j, 2.32), tip(j + 1, 2.32), [0, 2.86, 0], c);
    q(tip(j, 2.32), tip(j, 2.19), tip(j + 1, 2.19), tip(j + 1, 2.32), c);
  }
}
function light(m) {
  m.tube([0, 0, 0], [0, 8.68, 0], 0.115, 0.066, iron);
  for (const s of [-1, 1]) {
    m.tube([0, 8.29, 0], [s * 0.81, 8.72, 0], 0.044, 0.034, iron);
    m.tube([s * 0.81, 8.72, 0], [s * 1.4, 8.49, 0], 0.043, 0.031, iron);
    m.tube([s * 1.4, 8.54, 0], [s * 1.4, 8.28, 0], 0.06, 0.29, iron);
    m.box(s * 1.4, 8.19, 0, 0.34, 0.23, 0.34, 0xffd590, 3);
  }
}
function busStop(m) {
  for (const x of [-5, 0, 5]) {
    m.box(x, 1.67, 0, 0.13, 3.34, 0.13, iron);
    m.tube([x, 2.36, 0], [x, 3.24, 1.61], 0.052, 0.052, steel);
  }
  m.box(0, 1.88, 0, 10.1, 1.79, 0.09, 0x78939b);
  m.box(0, 0.54, 0.58, 8.5, 0.14, 0.6, steel);
  m.box(0, 3.4, 0.32, 10.83, 0.25, 3.85, 0x4a7195);
  for (let i = -8; i <= 8; i++) m.box(i * 0.64, 3.55, 0.29, 0.07, 0.12, 3.89, 0x799baa);
  facade(m, [5.3, 2.27], [-5.3, 2.27]).panel(5.3, 3.25, 9.6, 0.69, 0.03, 0x2d345a, 18);
}
function stationRoof(m, wall) {
  const { at, bar } = wall;
  for (let u = 0; u < 12; u++) {
    const x = 84 + u * 3.5;
    const y = 5.8 + Math.sin((u * Math.PI) / 4) * 1.15;
    const end = 5.8 + Math.sin(((u + 1) * Math.PI) / 4) * 1.15;
    // Wavy metal canopy over the western pickup lane.
    const beam = (o, c) =>
      m.q(at(x, y - o, 0), at(x + 3.5, end - o, 0), at(x + 3.5, end - o, 17), at(x, y - o, 17), c);
    beam(0, 0x516779);
    beam(0.16, 0x364055);
    if (u % 4 === 0) bar(x, 2.94, 0.24, 5.88, 14, 0.25, steel, true);
    m.tube(at(x, y - 0.17, 17), at(x + 3.5, end - 0.17, 17), 0.11, 0.11, white);
    m.tube(at(x, y - 0.17, 17), at(x + 1.75, 4.24, 17), 0.059, 0.059, steel);
    m.tube(at(x + 1.75, 4.24, 17), at(x + 3.5, end - 0.17, 17), 0.059, 0.059, steel);
  }
}

// The steps and the long inclined path meet beside the tower. Keep the
// passage open down the middle, with the tree and vendor on the far side.
function officeApproach(m, frontage) {
  const { corner, rail, width, landing, start, rampEnd, back, end } = entry;
  const at = (x, y, v) => frontage.at(corner + x, y, v);
  const bar = (x, y, w, h, v, d, c) => frontage.bar(corner + x, y, w, h, v, d, c, true);
  const tube = (a, b, r, c = steel) => m.tube(at(...a), at(...b), r, r, c);
  function paving(left, right, v1, v2, y1, y2) {
    m.q(at(left, y1, v1), at(right, y1, v1), at(right, y2, v2), at(left, y2, v2), 0, 4);
  }
  // Three stone risers, a raised path and the ramp alongside it.
  for (const [i, [v, h]] of steps.entries()) {
    frontage.panel(corner + rail / 2, h - 0.09, rail, 0.18, v, 0xae9f94);
    frontage.panel(corner + rail / 2, h - 0.024, rail, 0.048, v + 0.01, 0xeed9be);
    paving(0, rail, steps[i + 1]?.[0] ?? 0, v, h, h);
  }
  paving(0, rail, back, 0, landing, landing);
  paving(rail, width, back, rampEnd, landing, landing);
  paving(rail, width, rampEnd, start, landing, 0.007);
  paving(0, width, end, back, 0.007, landing);
  bar(rail, 0.295, 0.16, 0.59, rampEnd, start - rampEnd, 0xb26d51);
  for (let i = 0; i <= 6; i++) {
    const v = rampEnd + ((start - rampEnd) * i) / 6;
    tube([rail, 0.54, v], [rail, 1.57, v], 0.044);
  }
  for (const h of [0.86, 1.18, 1.56]) tube([rail, h, rampEnd], [rail, h, start], h > 1.4 ? 0.055 : 0.029);
  // Stone cheek wall, narrow pole light and steel rail left of the steps.
  bar(-2.06, 1.38, 2.65, 1.67, 4.88, 0.56, 0x72534d);
  bar(-1.31, 1.18, 0.91, 0.43, 5.45, 0.04, 0x5a413e);
  bar(-2.06, 2.25, 2.74, 0.09, 4.84, 0.64, 0xb98a6e);
  bar(-2.06, 0.71, 2.74, 0.32, 4.84, 0.64, 0x483639);
  for (let i = 0; i < 3; i++) bar(-2.91 + i * 0.39, 1.68, 0.31, 0.45, 5.45, 0.03, i ? 0x977861 : 0xd2b899);
  tube([-3.12, 0.54, 4.48], [-3.12, 5.64, 4.48], 0.065);
  tube([-3.12, 5.56, 4.48], [-3.12, 5.84, 5.34], 0.059);
  m.ball(...at(-3.12, 5.83, 5.36), 0.45, 0.093, 0.34, 0x83514a, 9, 4);
  frontage.panel(corner - 3.12, 5.75, 0.52, 0.076, 5.53, 0xffce8b, 3);
  for (let x = -3.8; x >= -15; x -= 1.4) tube([x, 0.54, 5.27], [x, 1.51, 5.27], 0.037);
  for (const h of [0.92, 1.49]) tube([-15, h, 5.27], [-3.48, h, 5.27], 0.034);

  // Low boundary wall and the open metal frame along the planted edge.
  bar(width, 0.62, 0.27, 1.24, back, 5.66 - back, 0x80594b);
  for (let v = 5.55; v > back; v -= 2.34) {
    bar(width, 2.39, 0.118, 2.98, v, 0.11, iron);
    for (const h of [1.28, 3.54, 3.86]) bar(width, h, 0.123, 0.087, v - 2.34, 2.42, iron);
    for (let j = 0; j < 5; j++) {
      const y = 1.19 + ((j * 7 + Math.round(v * 4) + 100) % 5) * 0.13;
      m.ball(
        ...at(width + 0.52, y + 0.63, v - j * 0.46),
        0.66,
        0.88,
        0.64,
        j % 2 ? 0x476444 : 0x6b7940,
        6,
        4,
      );
    }
  }
  bar(10.47, 1.67, 6.23, 3.34, 3.6, 0.47, 0xd9cfb6);
  bar(18, 1.58, 8.6, 3.16, 3.55, 0.27, 0x302e3a);
  for (let i = 0; i < 27; i++) bar(13.81 + i * 0.312, 1.83, 0.079, 3.66, 3.86, 0.12, iron);
  for (const h of [0.54, 2.92, 3.38]) bar(18, h, 8.6, 0.09, 3.92, 0.12, iron);
  for (const x of [8.95, 13.46, 22]) bar(x, 1.91, 0.49, 3.82, 3.45, 0.74, 0xdfceb2);
  bar(9.69, 0.49, 4.72, 0.98, 4.25, 1.4, 0x745245);
  bar(9.69, 1.01, 4.86, 0.11, 4.17, 1.56, 0xb57e5d);
  for (let i = 0; i < 9; i++) {
    const x = 7.67 + i * 0.51;
    m.tube(at(x, 1.05, 5.01), at(x, 1.39, 5.01), 0.17, 0.245, i % 2 ? 0x9f5743 : 0x594244, 8);
    m.ball(...at(x, 1.46, 5.01), 0.3, 0.32 + 0.12 * (i % 3), 0.29, i % 2 ? 0x44774d : 0x72944a, 7, 4);
  }
  // Branches reach over the opening without obstructing the walkway.
  const fork = at(9.84, 4.55, 4.54);
  m.tube(at(10.19, 1, 4.53), fork, 0.55, 0.34, 0x463236, 9);
  for (let i = 0; i < 9; i++) {
    const angle = i * 2.4,
      reach = 3.34 + (i % 3),
      y = 6.1 + (i % 4) * 1.15;
    const x = 9.84 + reach * Math.cos(angle),
      v = 4.54 + reach * Math.sin(angle);
    const mid = at((x + 9.84) * 0.5, y - 1.56, (v + 4.54) * 0.5);
    m.tube(fork, mid, 0.22, 0.12, 0x4a3839);
    m.tube(mid, at(x, y, v), 0.125, 0.045, 0x513a39);
    for (let j = 0; j < 6; j++) {
      const a = j * 2.4 + i,
        dx = Math.sin(a),
        dz = Math.cos(a);
      const leaf = at(x + dx * 1.78, y + j * 0.45, v + dz * 1.53);
      m.tube(mid, leaf, 0.064, 0.023, 0x4a3332, 5);
      m.ball(...leaf, 1.37, 0.89, 1.4, [0x365e4a, 0x62783f, 0x324f47][(i + j) % 3], 7, 4);
      for (let k = -1; k <= 1; k++) {
        m.ball(
          ...at(x + dx * 2.7 + k * dz * 0.89, y + j * 0.45 + k * 0.49, v + dz * 2.62 - k * dx * 0.8),
          0.69,
          0.61,
          0.72,
          [0x517946, 0x2d5c44, 0x7a903b][(i + j + k + 3) % 3],
          5,
          3,
        );
      }
    }
  }
}

export function streetscape(m, { make, place, trees, pole, cars, auto, bus, scooters, walkers, rnd }) {
  function along(axis) {
    return (b, u, v, turn = 0, r = 1) => place(b, ...axis.point(u, v), axis.yaw + turn, r);
  }
  const shop = along(shops),
    plaza = along(station),
    hotel = along(hotelRoad);
  const frontage = wallAlong(m, shops),
    concourse = wallAlong(m, station);
  const stand = make(cart),
    lamp = make(light),
    shelter = make(busStop);
  const hedge = make((m) => {
    for (let i = -1; i < 2; i++)
      m.ball(i * 0.32, 0.66, 0.67 * i, 0.68, 0.53, 0.88, i ? 0x537441 : 0x667b3e, 6, 3);
  });
  const bollard = make((m) => {
    m.box(0, 0.51, 0, 0.099, 1.02, 0.099, steel);
    m.box(0, 0.76, 0, 0.11, 0.21, 0.11, 0xf0ce71);
  });
  for (const { axis, center, runs } of dividers) {
    const put = along(axis),
      wall = wallAlong(m, axis);
    for (const [a, b] of runs) {
      curb(wall, a, b, center - 1.08, 2.16);
      wall.bar((a + b) / 2, 0.41, b - a - 0.39, 0.45, center - 0.78, 1.56, 0x3d603b, true);
      for (let u = a + 1.1; u < b; u += 1.82) put(hedge, u, center, 0, 0.81);
      for (let u = a + 4; u < b; u += 18) {
        put(pole, u, center, Math.PI / 2, 0.32);
        if (u + 8 < b) put(trees[u % 3 ? 0 : 1], u + 8, center, rnd() * 6, 3.81);
      }
    }
  }
  curb(frontage, 0, entry.corner - 1.1, 11.16);
  curb(frontage, entry.corner + entry.width, entry.corner + 22, 11.16);
  officeApproach(m, frontage);
  for (const [depth, h] of steps)
    frontage.bar(shops.length / 2, h - 0.09, shops.length, 0.18, 0, depth, 0xa48b7d, true);
  for (const u of [4, 18, 32, 46, 60, 73, 88, 101, 110]) {
    for (const [d, y] of [
      [5.3, 1.51],
      [6.66, 0.96],
    ]) {
      m.tube(frontage.at(u, y - 0.96, d), frontage.at(u, y, d), 0.047, 0.047, steel);
    }
    m.tube(frontage.at(u, 1.51, 5.3), frontage.at(u, 0.96, 6.66), 0.052, 0.052, steel);
  }
  for (const u of [7, 20, 23.8, 27.4, 42, 48, 60, 68, 72, 88, 92, 111, 115, 119]) {
    shop(auto, u, 12.83, (rnd() - 0.5) * 0.28, 1.45);
  }
  shop(auto, entry.corner - 2.07, 12.22, 0.47, 1.48);
  for (const u of [11, 32, 55, 75, 95, 103]) {
    for (let i = 0; i < 4; i++) shop(scooters[i % 3], u + i * 1.12, 12.78, 1.1 + rnd() * 0.31, 0.83);
  }
  for (const u of [16, 37.6, 81.5, 100.7]) shop(cars[u === 16 ? 2 : 0], u, 13.1, 0, 2);
  for (const u of [1, 12, 38, 71, 147, 165, 181, 196, 213, 232, 242]) {
    shop(trees[0], u, 9.81, u, 4);
    if (u < 126) shop(pole, u + 3, 10.69, Math.PI / 2, 0.38);
  }
  for (const u of [8, 34, 61, 89, 116]) {
    const p = frontage.at(u, 3.12, 9);
    m.tube(frontage.at(u, 0, 9), p, 0.053, 0.048, iron);
    m.tube(p, frontage.at(u, 3.12, 9.18), 0.5, 0.5, u % 2 ? 0xd8613e : 0x436a9d, 12);
    frontage.panel(u, 3.12, 0.68, 0.125, 9.21, white);
  }
  shop(stand, entry.corner + 14.98, 6.72, 1.42, 1.67);
  shop(scooters[2], entry.corner + 8.53, 10.33, 2.84, 1);
  shop(scooters[0], entry.corner + 19.86, 10.37, 1.15, 1);
  shop(trees[0], entry.corner + 16.96, 2.92, 1.47, 4);
  shop(trees[0], entry.corner + 10.8, -10, 0.8, 3.7);
  shop(trees[1], entry.corner + 11.4, -20, 2.4, 2.9);
  shop(walkers[2], entry.corner + 12.5, 6.2, 1.06, 0.51);
  shop(walkers[0], entry.corner + 11.38, 6.83, 2.25, 0.5);
  shop(walkers[3], entry.corner - 3.96, 7.46, 1.8, 0.52);
  shop(stand, 2.7, 8.1, 1.42, 1.67);
  for (let i = 0; i < 57; i++) shop(walkers[i % 5], 1 + rnd() * 119, 6.85 + rnd() * 4, rnd() * 6, 0.53);

  // Across the road the bus loop wraps around a planted island.
  shop(shelter, 21, 39, 0.5 * Math.PI, 4.2);
  shop(shelter, 62, 39.7, -0.5 * Math.PI, 4.2);
  for (const [u, v, dir] of [
    [18, 44, 0],
    [34, 49, 1.57],
    [9, 67, 1.57],
    [9, 84, 1.57],
    [49, 72, -1.57],
    [61, 44, 0],
  ])
    shop(bus, u, v, dir, 4.81);
  for (let i = 0; i < 13; i++) shop(walkers[i % 5], 53 + rnd() * 25, 35.2 + rnd() * 3, rnd() * 6, 0.52);
  for (let i = 0; i < 6; i++) shop(scooters[i % 3], 5 + i * 1.08, 36, 0.91, 0.92);
  for (let u = 39; u < 242; u += 8.73) {
    if (Math.abs(u - 126) < 10 || Math.abs(u - 39) < 10 || Math.abs(u - 211) < 5) continue;
    shop(trees[u % 3 < 0.9 ? 1 : 0], u, 37.1, rnd() * 6, 4);
    if (u > 82) shop(cars[Math.floor(rnd() * 4)], u + 1.61, 33, -1.15, 1.76);
  }
  // Shaded pedestrian spine between the station parking courts. Keep
  // the side paths and driveways open where the mapped gardens break.
  for (const [a, b] of [
    [6, 53],
    [68, 82],
    [97, 143],
    [160, 172],
    [187, 234],
  ]) {
    for (const side of [116, 136]) {
      frontage.bar((a + b) / 2, 0.23, b - a, 0.46, side, 0.35, 0xbbab97, true);
      for (let i = a + 2; i < b; i += 7.4)
        shop(trees[i % 3 === 0 ? 1 : 0], i, side + (side === 116 ? 2 : -1), rnd() * 6, 3.8);
    }
    for (let i = a + 3; i < b; i += 17.6) {
      shop(lamp, i, 114, 0, 0.4);
      shop(lamp, i, 138, 0, 0.4);
      shop(walkers[Math.floor(rnd() * 5)], i + 1, 111, rnd() * 6, 0.51);
    }
  }
  const put = along(northRoad);
  for (let u = 9; u < 230; u += 9.97) {
    put(trees[0], u, -7.49, rnd() * 6, 4);
    put(trees[0], u, 17.5, rnd() * 6, 4);
    if (u % 5 < 3) put(cars[Math.floor(rnd() * 4)], u, -3.23, 0.26, 2);
  }

  // The forecourt stays open, with bollards separating it from the bus lane.
  stationRoof(m, concourse);
  for (let i = 0; i < 48; i++) {
    if (i === 21 || i === 22) continue;
    plaza(bollard, 65 + i * 1.58, 47.51, 0, 0.15);
  }
  for (const u of [35, 54, 88, 111, 139]) plaza(lamp, u, 46.2, 1.57, 0.46);
  for (const u of [13, 37, 86]) plaza(lamp, u, 12.5, 1.57, 0.51);
  for (const u of [45, 71, 91, 124]) plaza(stand, u, 6.98, 1.51, 1.55);
  for (let i = 0; i < 7; i++) plaza(auto, 89 + i * 4.99, 20.8, 0.34, 1.46);
  for (let i = 0; i < 71; i++) {
    const u = 4 + rnd() * 126,
      v = 4 + rnd() * 39;
    if ((u > 33 && u < 56 && v > 10 && v < 24) || (u > 83 && v < 23) || Math.hypot(u - 78, v - 43) < 6)
      continue;
    plaza(walkers[i % 5], u, v, rnd() * 6, 0.53);
  }
  for (let i = 0; i < 29; i++) plaza(walkers[i % 5], 46 + rnd() * 23, 1.96 + rnd() * 5.37, rnd() * 6, 0.54);
  for (let i = 0; i < 10; i++) plaza(walkers[i % 5], 119 + rnd() * 17, 41 + rnd() * 6, rnd() * 6, 0.54);
  plaza(stand, 132, 43, 1.62, 1.45);
  plaza(trees[0], 36, 17, 2, 4);
  plaza(trees[1], 29, 13, 0.45, 2.2);
  plaza(trees[0], 15, 11, 4, 3.8);
  plaza(trees[0], 49, 14, 4, 4);
  for (let u = 34; u < 55; u += 1.41) plaza(hedge, u, 21.5, 1.57, 0.84);
  concourse.bar(44.5, 0.31, 22, 0.62, 22, 0.38, white, true);

  // Hotel drop-off and Inorbit's long roadside fence.
  const edge = wallAlong(m, hotelRoad);
  curb(edge, -65, 108, -6.2);
  for (const u of [1, 12, 34, 46, 59, 73, 92, 105, 120]) hotel(trees[0], u, -8.6, 1.52, 3);
  for (let u = 56; u <= 114; u += 6.4) hotel(cars[u > 94 ? 2 : 0], u, -4.36, 0, 1.96);
  for (let i = 0; i < 7; i++) hotel(scooters[i % 3], 48 + i * 1.09, -4.13, 1.4, 0.9);
  hotel(stand, 70, -8, 0.79, 1.67);
  for (let i = 0; i < 15; i++) hotel(walkers[i % 5], 49 + rnd() * 51, -7 - rnd() * 3.4, rnd() * 6, 0.54);
  for (const [a, b] of [
    [-61, -9],
    [0, 7],
  ]) {
    edge.bar((a + b) / 2, 0.34, b - a, 0.68, -10, 0.23, 0x82797b, true);
    edge.bar((a + b) / 2, 1.29, b - a, 0.11, -10, 0.23, white, true);
    for (let i = a; i < b; i += 0.48) edge.bar(i, 0.95, 0.11, 0.96, -10, 0.16, white, true);
    for (let i = a; i < b; i += 1.9) hotel(hedge, i, -11.14, 1.57, 0.86);
    for (let i = a; i < b; i += 8.34) hotel(trees[0], i, -14.6, rnd() * 6, 3.6);
  }
}
