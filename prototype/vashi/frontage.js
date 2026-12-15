// The mall and office share the same recessed storefronts. The upper
// storeys and the service decks break at the join between the two wings.
const stone = 0xece5d8,
  shadow = 0x2c293b,
  silver = 0xc3ccd0,
  blue = 0x5298ac;
export function retail(wall, office) {
  const { length: w, bar, panel } = wall;
  const count = office ? 5 : 10;
  const bay = w / count;
  panel(w / 2, 6.28, w, 12.56, 0.04, 0x928485, 7);
  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) * bay;
    if (!office && i === 9) {
      // A poster set into the striped pier at the join.
      bar(u, 6.6, bay * 0.75, 10.5, 0.09, 0.14, shadow);
      panel(u, 6.6, bay * 0.68, 10.1, 0.24, 0x43617f, 8);
      panel(u, 3, 5, 1, 0.28, shadow, 16);
      continue;
    }
    // The final bay is a broad teal fascia above a closed roller shutter.
    if (office && i === count - 1) {
      bar(u, 4.35, bay, 8.7, 0.1, 0.55, stone);
      bar(u, 10.5, bay * 0.66, 3.71, 0.1, 0.19, 0xc0a786);
      for (const side of [-1, 1]) bar(u + side * bay * 0.35, 10.5, 0.31, 3.71, 0.13, 0.72, stone);
      panel(u, 2.48, bay * 0.69, 4.05, 0.68, 0x6e6970, 9);
      panel(u, 2.2, bay * 0.69, 0.39, 0.72, shadow);
      bar(u, 6.46, bay * 0.72, 4.2, 0.5, 0.45, 0x25d1bb);
      for (let k = -1; k < 2; k++) panel(u + 1.475 * k, 6.46, 0.022, 4.18, 0.96, 0x269c97);
      continue;
    }
    const width = bay - 1.57;
    const accent = office && i > 2 ? 0x3fcab6 : stone;
    for (const s of [-1, 1]) {
      bar(u + (s * (bay - 0.87)) / 2, 6.39, 0.35, 12.6, 0.06, 0.86, stone);
      bar(u + (s * (bay - 1.45)) / 2, 6.25, 0.36, 12.3, 0.06, 0.56, 0x686575);
      bar(u + (s * (bay - 1.88)) / 2, 6.11, 0.18, 12, 0.06, 0.68, silver);
    }
    bar(u, 12.58, bay - 0.54, 0.34, 0.06, 0.86, stone);
    bar(u, 12.07, width, 0.42, 0.07, 0.56, shadow);
    panel(u, 8.02, width, 7.76, 0.17, 0x465776, 6);
    for (let j = -2; j <= 2; j++) panel(u + (j * width) / 5, 8.1, 0.052, 7.7, 0.23, shadow);
    for (const y of [4.57, 8.22]) {
      bar(u, y, width, 0.58, 0.19, 0.55, accent);
      panel(u, y - 0.34, width, 0.14, 0.31, shadow);
    }
    const shutter = office ? i === 3 : [1, 4, 6, 8].includes(i);
    const redTrim = office ? i === 2 : i === 7;
    const cafe = !office && i === 3;
    const trim = redTrim ? 0xc03639 : cafe ? 0x553c38 : i === 1 ? 0x354366 : accent;
    panel(u, 2.36, width, 3.83, 0.35, shutter ? 0x929ba2 : 0x433b48, shutter ? 9 : 6);
    if (!shutter) {
      for (const s of [-1, 1]) {
        bar(u + s * (width / 2 - 0.35), 2.41, 0.5, 3.8, 0.42, 0.59, trim);
        panel(u + s * 1.16, 2.2, 0.12, 3.2, 0.49, 0xb79e8e);
        panel(u + s * 2.1, 2.24, 1.2, 2.45, 0.51, cafe ? 0xf9bb66 : 0xa26b5f);
        if ((i + s) % 3) panel(u + s * 2.1, 2.24, 1.02, 2.23, 0.52, i % 2 ? 0x98464c : 0x36495e, 8);
        else panel(u + s * 2.1, 2.24, 1.03, 2.23, 0.52, 0x614750, 6);
      }
      bar(u, 4.15, width, 0.91, 0.29, 1.14, trim);
      panel(u, 3.73, width - 0.23, 0.066, 1.45, 0xffd18a, 3);
      const sign = office ? [23, 0, 0][i] : [0, 0, 23, 13, 0, 25, 0, 11, 0][i];
      if (sign) panel(u, 4.18, sign === 13 ? 2.6 : 4.95, 0.71, 1.46, shadow, sign);
    }
    if (office && i >= 2) continue;
    // Low planter boxes leave openings for the steps at each doorway.
    const end = u + bay * 0.44;
    bar(end, 0.83, 2.15, 0.6, 4.36, 1.2, 0x885d52);
    bar(end, 1.15, 2.28, 0.11, 4.31, 1.3, 0xc59a77);
    for (let k = -1; k <= 1; k++)
      bar(end + 0.61 * k, 1.35, 0.67, 0.48 + 0.16 * (k === 0), 4.43, 0.98, k ? 0x436450 : 0x758447);
  }
  if (office) {
    panel(w / 2, 14.3, w, 3.6, 0.1, shadow);
    for (let i = 0; i <= 12; i++) bar(0.28 + ((w - 0.56) * i) / 12, 14.25, 0.26, 2.6, 0.11, 2, stone);
    for (const y of [12.98, 15.87]) {
      bar(w / 2, y, w, 0.76, 0.05, 2.5, 0x784058);
      for (let u = 0.5; u < w; u += 0.95) panel(u, y, 0.39, 0.32, 2.57, silver);
    }
    for (const y of [13.56, 13.93, 14.3]) bar(w / 2, y, w, 0.053, 1.97, 0.24, silver);
    bar(w / 2, 17.21, w, 1.99, 0, 1.13, silver);
  } else {
    panel(w / 2, 14.31, w, 3.31, 0.12, stone);
    for (let i = 0; i < count; i++)
      if (i !== 5) {
        const u = (i + 0.5) * bay;
        panel(u, 14.24, bay - 1.56, 2.92, 0.13, shadow);
        bar(u, 13.48, bay - 1.65, 1.34, 0.18, 0.23, 0x3f485e);
        bar(u, 15.92, bay, 0.45, 0.13, 0.65, stone);
      }
    panel(w / 2, 17.86, w, 3.64, 0.22, blue, 6);
    bar(w / 2, 19.75, w, 0.19, 0.08, 0.64, silver);
  }
}
// Alternating stone bands turn the corner above the inset pedestrian lobby.
function officeSide({ bar, panel }) {
  const length = 30;
  panel(length / 2, 9.42, length, 10.52, 0.17, 0xd8c5b5, 7);
  for (let i = 0; i < 6; i++) {
    const u = 2.5 + i * 5;
    panel(u, 2.39, 5, 4.78, 0.16, 0x4f383c);
    panel(u, 2.19, 4.45, 3.2, 0.18, 0x685056, 6);
    for (const k of [-1, 0, 1]) panel(u + k * 1.14, 2.19, 0.071, 3.2, 0.21, 0xb99478);
    bar(u, 4.41, 5, 0.48, 0.22, 1.62, 0x763c37, true);
    panel(u, 4.21, 4.8, 0.057, 1.86, 0xffcd86, 3);
    for (const s of [-1, 1]) {
      bar(u + s * 0.18, 1.64, 0.048, 0.71, 0.23, 0.094, 0xdbbea0);
      panel(u + s * 1.71, 2.1, 0.98, 0.065, 0.24, 0xe4ae73);
    }
    bar(i * 5 + 0.18, 2.34, 0.36, 4.64, 0.12, 0.35, 0x835243);
    bar(u, 13.26, 5, 0.63, 0.18, 1.46, 0x754659, true);
  }
}
export function tower(wall, h, edge) {
  const openSide = edge === 2,
    front = edge === 3,
    sideEntry = edge === 4;
  if (sideEntry) officeSide(wall);
  if (front) retail(wall, true);
  const { length: w, bar, panel } = wall;
  const base = front ? 18.2 : 0;
  panel(w / 2, (h + base) / 2, w, h - base, 0.06, blue, 6);
  const bays = Math.max(3, Math.round(w / 10));
  const bay = w / bays;
  for (let i = 0; i < bays; i++) {
    const u = (i + 0.5) * bay;
    if (openSide || (front && i === 2)) panel(u, 29.8, bay - 0.33, openSide ? 22 : 9.3, 0.17, shadow);
    const sill = sideEntry && i * bay < 30 ? 14.65 : base;
    bar(i * bay + 0.25, (sill + 39.7) / 2, 0.57, 39.7 - sill, 0.08, 1.02, stone);
  }
  for (let y = 20.25; y < 40; y += 3.25) {
    if (front && y > 25 && y < 34) {
      bar(bay, y, bay * 2, 0.92, 0.08, 0.98, stone);
      bar(w - bay / 2, y, bay, 0.92, 0.08, 0.98, stone);
    } else bar(w / 2, y, w, 0.92, 0.08, 1.02, stone);
    panel(w / 2, y - 0.58, w, 0.2, 0.12, shadow);
  }
  bar(w / 2, (h + 39.85) / 2, w, h - 39.85, 0, 0.41, blue);
  panel(w / 2, (h + 39.85) / 2, w, h - 39.85, 0.43, blue, 6);
  if (front || openSide) {
    panel(w * 0.57, h - 5.2, 6.8, 5.2, 0.45, silver);
    panel(w * 0.57, h - 5.2, 6.31, 4.91, 0.46, 0x161e30);
    panel(w * 0.57, h - 7.35, 6.22, 0.59, 0.47, 0x394056);
  }
  bar(w / 2, h, w, 0.26, 0, 0.66, silver);
}

export function stationFront(wall, h) {
  const { length: w, bar, panel } = wall;
  panel(w / 2, h / 2, w, h, 0.05, 0xf6f0db);
  // Lower concourse between the tall numbered stair towers. Repeating
  // horizontal slits continue across the Infotech Park wing to the east.
  bar(18, 15.45, 36, 30.9, -9, 9.29, stone, true);
  for (let i = 0; i < 6; i++) panel(18, 7.22 + 3.61 * i, 32.5, 0.93, 0.33, 0x2a2834);
  panel(18, 28.5, 32, 1.94, 0.38, stone, 14);
  panel(18, 24.06, 15.6, 1.28, 0.38, stone, 15);
  for (const y of [10.6, 16.46]) panel(58, y, 33.1, 1.35, 0.29, shadow);
  for (const [u, number] of [
    [37, 21],
    [w - 1.2, 24],
  ]) {
    bar(u, 19.5, 7.2, 39, -9.7, 11.3, stone, true);
    bar(u, 19.5, 5.92, 39, -0.02, 2.28, 0xfff4e2);
    for (let i = 1; i < 11; i++)
      for (const k of [-1, 1]) panel(u + k * 2.24, 3.15 * i, 0.28, 0.83, 2.32, 0x4f4d54);
    panel(u, 36.55, 3.05, 2.39, 2.35, shadow);
    panel(u, 36.55, 2.62, 1.95, 2.37, shadow, number);
  }
  for (const [u, width] of [
    [17.5, 31],
    [57.6, 24.6],
  ]) {
    panel(u, 2.74, width, 5.48, 0.39, 0x201c2e);
    for (let x = u - width / 2 + 0.55; x < u + width / 2; x += 5.71) {
      bar(x, 2.65, 0.88, 5.3, 0.43, 1.49, 0x92746b);
      bar(x, 1.2, 0.93, 2.4, 0.43, 1.52, 0x683f39);
      panel(x + 2.35, 4.16, 2.11, 0.096, 0.52, 0xffdc91, 3);
    }
    bar(u, 5.42, width + 1, 0.39, 0.45, 2.44, stone);
  }
  panel(57.7, 8.04, 26.1, 1.9, 0.46, stone, 10);
  panel(57.7, 6.37, 15.9, 1.51, 0.47, stone, 15);
  for (const x of [43.05, 72.15]) {
    for (let y = 0.38; y < 5.35; y += 0.51)
      bar(x, y, 4.12, 0.48, 0.1, 1.46, Math.round(2 * y) % 2 ? 0x476044 : 0x768142);
  }
}

export function hotel(wall, h) {
  const { length: w, bar, panel } = wall;
  panel(w / 2, h / 2, w, h, 0.06, 0xc08a69);
  for (let y = 13; y < h; y += 3.25) {
    bar(w / 2, y, w, 0.7, 0.07, 0.82, 0xf1bf99);
    for (let u = 2.35; u < w - 1; u += 4.65) panel(u, y + 1.62, 3.92, 1.86, 0.19, blue, 6);
  }
  bar(w / 2, 9.45, w, 4.68, 0.08, 1.26, 0x273865);
  panel(w / 2, 9.45, w, 4.64, 1.37, 0x284576, 6);
  panel(w * 0.35, 9.5, 14.8, 1.98, 1.39, shadow, 19);
  panel(w * 0.32, 3.19, w * 0.55, 6.38, 0.23, shadow);
  for (let u = 4; u < w * 0.6; u += 6) bar(u, 3.1, 1.22, 6.2, 0.24, 4.4, 0x726971);
  bar(w * 0.32, 6.38, w * 0.59, 0.52, 0, 5, stone);
}

export function mallRoad(wall, h) {
  const { length: w, bar, panel } = wall;
  panel(w / 2, h / 2, w, h, 0.065, 0x66657a);
  for (let y = 4; y < h; y += 3.6) bar(w / 2, y, w, 0.14, 0.08, 0.26, 0x988e98);
  for (let i = 0; i < 2; i++) {
    const u = w * (i ? 0.76 : 0.25);
    bar(u, 13, w * 0.459, 12, 0.1, 0.55, shadow);
    panel(u, 13, w * 0.45, 11.7, 0.68, i ? 0xa74846 : 0x473863, 8);
    panel(u, 9.1, w * 0.36, 1.88, 0.71, shadow, i ? 23 : 16);
  }
  bar(w * 0.75, 21.56, w * 0.48, 4.85, 0, 0.69, 0x192d60);
  panel(w * 0.75, 21.56, w * 0.39, 3.28, 0.73, shadow, 17);
}
