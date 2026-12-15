import { mesh } from "./draw.js";
import { capacity, nearby, size } from "./world.mjs";

const concrete = [0xc7aa96, 0xa89ba6, 0xd88668, 0xb8b8bd, 0xe2c8a8, 0x94778d];
const glass = [0x466583, 0x755585, 0x426479, 0x645379, 0x38616c, 0x58486b];
const dusk = 0x352f46,
  cream = 0xffd490;

// Build in local metres. The block can travel through the renderer at any
// world coordinate without losing the detail in the kerbs and windows.
function block(cell, level) {
  const m = mesh(),
    { box } = m;
  const paint = (x, z, w, d, y, tint, kind = 0) =>
    m.q([x, y, z], [x + w, y, z], [x + w, y, z + d], [x, y, z + d], tint, kind);
  paint(0, 0, size, size, 0, 0x50445b);
  paint(10, 10, size - 20, size - 20, 0.03, 0xae8d87);
  paint(10, cell.split - 5, size - 20, 10, 0.05, 0x6c5862);
  if (level > 0) {
    for (const side of [0, size]) {
      const dir = side ? -1 : 1;
      for (const stripe of [0.18, 9.1]) {
        const v = side + dir * stripe;
        paint(v, 12, 0.19, 120, 0.06, 0xdab172);
        paint(12, v, 120, 0.19, 0.06, 0xdab172);
      }
      for (let i = 16; i < 132; i += 8) {
        paint(side + dir * 4.6, i, 0.17, 3.3, 0.07, 0xc1ac9f);
        paint(i, side + dir * 4.6, 3.3, 0.17, 0.07, 0xc1ac9f);
      }
      for (let i = 1; i < 9; i += 1.6) {
        const u = side + dir * i;
        for (const v of [11, 129]) {
          paint(u, v, 0.73, 4, 0.09, 0xd9c4b5);
          paint(v, u, 4, 0.73, 0.09, 0xd9c4b5);
        }
      }
    }
    if (cell.park) paint(cell.park.x, cell.park.z, cell.park.w, cell.park.d, 0.086, 0x486052);
  }
  for (const b of cell.towers) {
    const x = b.x - cell.x,
      z = b.z - cell.z,
      w = b.right - b.left,
      d = b.top - b.bottom,
      h = b.height;
    const stone = concrete[b.tint],
      rim = glass[b.tint];
    const office = b.style % 2 === 0;
    box(x, h / 2, z, w, h, d, office ? rim : stone, office ? (b.style === 2 ? 6 : 1) : 2);
    if (!level) continue;
    box(x, h - 0.34, z, w + 0.84, 0.65, d + 0.84, stone);
    box(x, 2.65, z, w + 0.35, 5.3, d + 0.35, dusk, 6);
    box(x, 5.32, z, w + 1.48, 0.45, d + 1.48, stone);
    // Each architectural family has its own silhouette and spacing.
    if (office) {
      const n = b.style === 4 ? 4 : 1;
      for (let k = 0; k <= n; k++) {
        const u = k / n - 0.5;
        box(x + u * (w - 1.75), h / 2, z, 0.86, h, d + 0.52, stone);
        box(x, h / 2, z + u * (d - 1.75), w + 0.52, h, 0.86, stone);
      }
      box(x, h + 0.17, z, w - 0.7, 0.32, d - 0.7, rim);
      if (b.style === 4) box(x, h - 2.5, z, w + 0.6, 0.24, d + 0.6, cream, 3);
    } else {
      for (let y = 9.75; y < h - 2; y += b.style === 1 ? 6.5 : 13)
        box(x, y, z, w + 1.04, 0.56, d + 1.04, stone);
      box(x, h * 0.5, z, 3.4, h, d + 1.16, rim, 6);
    }
    // Lift cores, water tanks and parapet lights break up distant rooflines.
    const capX = x + w * 0.17,
      capZ = z - d * 0.17;
    box(capX, h + 1.34, capZ, w * 0.3, 2.68, d * 0.24, rim);
    box(capX, h + 2.7, capZ, w * 0.3 + 0.6, 0.27, d * 0.24 + 0.6, stone);
    if (b.style === 0 || b.style === 4) {
      const mast = 7 + b.tint * 1.9;
      box(capX, h + 2.8 + mast * 0.5, capZ, 0.24, mast, 0.24, dusk);
      box(capX, h + 2.8 + mast, capZ, 0.57, 0.46, 0.57, 0xff7546, 3);
    } else {
      for (let k = -1; k <= 1; k++)
        m.tube([x + k * 3.7, h, z + 5], [x + k * 3.7, h + 2.4, z + 5], 1.53, 1.48, dusk, 8);
    }
    if (level === 2) {
      box(x, 4.75, z, w + 1.07, 0.2, d + 1.07, cream, 3);
      for (let k = -1; k <= 1; k++) {
        box(x + w * k * 0.285, 2.6, z, 0.38, 5.2, d + 0.7, stone);
        box(x, 2.6, z + d * k * 0.285, w + 0.7, 5.2, 0.38, stone);
      }
      if (b.style === 3 || b.style === 0) {
        for (const side of [-1, 1]) {
          const u = x + side * (w / 2 + 0.07);
          m.q([u, 7, z - 4], [u, 7, z + 4], [u, 18, z + 4], [u, 18, z - 4], b.style ? 0x495f84 : 0xe8704f, 8);
        }
      }
    }
  }
  return m;
}

// Recycle buffers as cells leave the view. Each coordinate modulo 16 has
// a single slot and the widest visible neighbourhood is 15 cells across.
export function skyline(view) {
  const slots = new Array(capacity);
  return function render(cam, time, place, assets) {
    const [ex, , ez] = cam.eye;
    const aerial = cam.back === undefined;
    const x = cam.center?.[0] ?? ex,
      z = cam.center?.[1] ?? ez;
    const cells = [];
    nearby(x, z, aerial ? 975 : 610, (cell) => {
      const dx = cell.x + size / 2 - x,
        dz = cell.z + size / 2 - z;
      const distance = Math.hypot(dx, dz);
      if (!aerial && distance > 675) return;
      const half = size * 0.5 + 6;
      if (!view.visible(x + dx, 94, z + dz, half, 94, half)) return;
      cells.push({ cell, distance, depth: Math.hypot(cell.x + size / 2 - ex, cell.z + size / 2 - ez) });
    });
    // Front to back lets the depth buffer reject hidden windows early.
    cells.sort((a, b) => a.depth - b.depth);
    for (const { cell, distance } of cells) {
      const level = distance < 228 && !aerial ? 2 : distance < (aerial ? 475 : 388) ? 1 : 0;
      const item = (slots[cell.slot] ??= { buffer: view.upload() });
      if (item.cell !== cell || item.level !== level) {
        view.update(item.buffer, block(cell, level));
        item.cell = cell;
        item.level = level;
      }
      view.draw(item.buffer, cell.x, 0, cell.z);
      if (level !== 2) continue;
      const { cars, trees, pole } = assets;
      for (const k of [-1, 1]) {
        const edge = k > 0 ? 11 : size - 11;
        for (let i = 0; i < 4; i++) {
          const u = 23 + 32 * i;
          place(pole, cell.x + u, cell.z + edge, k > 0 ? Math.PI : 0);
          place(trees[i % 2], cell.x + edge, cell.z + u, i);
          place(trees[0], cell.x + u + 6, cell.z + edge, i);
          // A periodic lane pattern keeps traffic continuous across seams.
          const offset = ((((i * size) / 4 + time * 10 * k) % size) + size) % size;
          place(cars[i], cell.x + offset, cell.z + (k > 0 ? 3 : size - 3), (k * Math.PI) / 2);
          place(cars[3 - i], cell.x + (k > 0 ? size - 6 : 6), cell.z + offset, k > 0 ? 0 : Math.PI);
        }
      }
      if (cell.park)
        for (let i = 0; i < 12; i++)
          place(
            trees[i % 2],
            cell.x + cell.park.x + (((i % 4) + 0.5) * cell.park.w) / 4,
            cell.z + cell.park.z + ((Math.floor(i / 4) + 0.5) * cell.park.d) / 3,
            i,
          );
    }
  };
}
