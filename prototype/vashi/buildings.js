import { lineFrame } from "./streets.mjs";
import { retail, tower, stationFront, hotel, mallRoad } from "./frontage.js";
const cream = 0xe6c8ae,
  metal = 0x403450,
  slab = 0xb1a1ac,
  light = 0xffd488;

// A local frame along each surveyed wall. Positive depth projects outwards.
export function facade(m, a, b) {
  const {
    length,
    transform: [x, z],
  } = lineFrame(a, b);
  const at = (u, h, v = 0) => [a[0] + u * x + v * z, h, a[1] + u * z - v * x];
  function panel(u, y, w, h, v, color, kind = 0) {
    m.q(
      at(u - w / 2, y - h / 2, v),
      at(u + w / 2, y - h / 2, v),
      at(u + w / 2, y + h / 2, v),
      at(u - w / 2, y + h / 2, v),
      color,
      kind,
    );
  }
  function bar(u, y, w, h, v, d, c, closed = false) {
    if (closed) panel(u, y, w, h, v, c);
    panel(u, y, w, h, v + d, c);
    for (const dir of [-1, 1]) {
      const edge = u + (w / 2) * dir,
        top = y + (h / 2) * dir;
      m.q(
        at(edge, y - h / 2, v),
        at(edge, y + h / 2, v),
        at(edge, y + h / 2, v + d),
        at(edge, y - h / 2, v + d),
        c,
      );
      m.q(
        at(u - w / 2, top, v),
        at(u + w / 2, top, v),
        at(u + w / 2, top, v + d),
        at(u - w / 2, top, v + d),
        c,
      );
    }
  }
  return { length, at, panel, bar };
}
function mast(m, x, y, z) {
  for (const k of [-1, 1]) m.tube([x + 0.84 * k, y, z], [x, y + 12, z], 0.11, 0.055, metal);
  for (let i = 1; i < 8; i++) m.box(x, y + 1.4 * i, z, 1.95 - i * 0.22, 0.11, 0.14, 0xc2685b);
  m.box(x, y + 6.7, z, 0.14, 13.4, 0.14, metal);
  m.box(x, y + 13.5, z, 0.31, 0.35, 0.31, 0xff7148, 3);
}
function courtyardEntrance(wall) {
  const { length: w, bar, panel } = wall;
  const mid = w / 2;
  panel(mid, 3.1, w, 6.2, 0.15, metal, 6);
  for (let i = 0; i < 8; i++) bar(((i + 0.5) * w) / 8, 3.1, 0.51, 6.2, 0.21, 2.8, cream);
  bar(mid, 6.3, w, 0.61, 0.09, 4, cream);
  panel(mid, 6.07, w, 0.081, 4.14, light, 3);
  panel(mid, 10.5, w * 0.69, 4, 0.72, metal, 17);
}
export function build(m, b, detail) {
  const { id, ring, height: h, triangles } = b;
  const station = id === 151768155,
    office = id === 354844148,
    mall = id === 1013444752 || id === 353826897;
  const tint = station
    ? cream
    : office
      ? 0x7f9ebd
      : mall
        ? 0xc6c3da
        : [0xd4a399, 0x9384a4, 0xdab4a3, 0xdac5b0, 0xae9db2][id % 5];
  const top = ring.map(([x, z]) => [x, h, z]);
  for (let i = 0; i < triangles.length; i += 3) {
    const a = top[triangles[i]],
      c = top[triangles[i + 1]],
      d = top[triangles[i + 2]];
    m.q(a, c, d, d, station ? 0xafa0ab : 0x937f90);
  }
  for (let i = 0; i < ring.length; i++) {
    const wall = facade(m, ring[i], ring[(i + 1) % ring.length]);
    const { length: w, panel, bar } = wall,
      mid = w / 2;
    panel(
      mid,
      h / 2,
      w,
      h,
      0,
      tint,
      office ? 6 : station || id === 1013444752 ? 0 : mall || id % 3 === 0 ? 1 : 2,
    );
    if (!detail) continue;
    if (office) {
      tower(wall, h, i);
      continue;
    }
    if (id === 1013444752) {
      if (i === 0) retail(wall, false);
      else {
        panel(mid, 6.5, w, 13, 0.05, slab, 7);
        panel(mid, 17.8, w, 3.4, 0.13, 0x5ba6bb, 6);
        for (let u = 6; u < w - 5; u += 12) panel(u, 7.8, 9.75, 8.7, 0.11, metal, 6);
      }
      continue;
    }
    if (station && i === 26) {
      stationFront(wall, h);
      continue;
    }
    if (id === 1013444755 && w > 35) {
      hotel(wall, h);
      continue;
    }
    if (id === 353826897 && i === 7) {
      mallRoad(wall, h);
      continue;
    }
    bar(mid, h, w, 0.58, 0, 0.37, station ? cream : slab);
    if (w < 4) continue;
    if (station || mall || id === 1013444755 || id % 4 === 0) {
      for (let y = 3.25; y < h - 0.2; y += station ? 3.25 : 6.5)
        bar(mid, y, w, station ? 0.89 : 0.43, 0, station ? 0.6 : 0.24, tint);
      for (let u = 0.35; u < w; u += station ? 10 : 12) bar(u, h * 0.5, 0.55, h, 0, 0.42, tint);
    }
    if (id === 353826897 && (i === 15 || i === 10)) courtyardEntrance(wall);
    else if (station && w > 18) for (let y = 6; y < h; y += 4) panel(mid, y, w - 3, 1, 0.65, metal);
    else if (w > 18 && id % 2 === 0) {
      panel(mid, 1.86, w - 0.4, 3.6, 0.09, 0x393855, 1);
      bar(mid, 3.93, w, 0.27, 0, 1.4, 0xb77761);
    }
  }
  if (!detail) return;
  if (station) {
    // Narrow skylights and the plant rooms above the platforms.
    for (let j = -3; j <= 3; j++) {
      for (const k of [-1, 1]) {
        const u = -23 + j * 25 - 11 * k,
          v = -191 + j * 11 + 24 * k;
        const strip = facade(m, [u - 9, v - 4], [u + 9, v + 4]);
        strip.bar(9, h + 0.46, 19, 0.84, 0, 5, metal);
        for (let i = 0; i < 8; i++) strip.bar(1.4 + i * 2.29, h + 0.98, 2.07, 0.19, 0.19, 4.59, 0x566891);
      }
      const u = -23 + j * 25,
        v = -191 + j * 11;
      m.box(u, h + 1.71, v, 14, 3.4, 19, 0xaf9aa4);
      m.box(u, h + 3.5, v, 15, 0.32, 20, cream);
      if (j % 2 === 0) mast(m, u, h + 3.7, v);
    }
  } else if (office) {
    m.box(-256, h + 2, -76, 22, 4, 11, metal);
    mast(m, -251, h + 4, -76);
    for (let i = 0; i < 7; i++) m.box(-283 + i * 6, h + 0.96, -83 + i * 2.4, 4, 2, 4, cream);
  } else {
    const a = top[triangles[0]],
      c = top[triangles[1]],
      d = top[triangles[2]];
    const xx = (a[0] + c[0] + d[0]) / 3,
      zz = (a[2] + c[2] + d[2]) / 3;
    m.box(xx, h + 1.1, zz, 4.6, 2.2, 4, slab);
    m.box(xx, h + 2.36, zz, 5, 0.32, 4.6, metal);
    if (id % 3 === 0) mast(m, xx, h + 2, zz);
  }
}
