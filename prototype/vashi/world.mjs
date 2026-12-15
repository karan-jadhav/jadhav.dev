import { polygons, roofAt, streetClear } from "./district.mjs";

// Metres. Keep the surveyed streets and their peripheral buildings together.
// Each outside tile owns the blocks between four shared road centrelines.
export const size = 144;
export const core = [-4 * size, -3 * size, 3 * size, 3 * size];
export const inVashi = (x, z) => x >= core[0] && z >= core[1] && x < core[2] && z < core[3];
export const mapped = polygons.filter(
  (b) => b.height && b.left >= core[0] && b.bottom >= core[1] && b.right <= core[2] && b.top <= core[3],
);

const footprints = new Set(mapped);
function randomFor(i, j) {
  let seed = Math.imul(i, 0x27d4eb2d) ^ Math.imul(j, 0x165667b1) ^ 0x19ab7c;
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let n = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    n ^= n + Math.imul(n ^ (n >>> 7), 61 | n);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}

function generate(i, j) {
  const x = i * size,
    z = j * size;
  const rand = randomFor(i, j);
  const towers = [];
  // Neighbourhoods share a skyline and a material palette. Offset the
  // secondary lanes and leave the odd lot open for a small park.
  const district = randomFor(Math.floor(i / 3), Math.floor(j / 3));
  const height = 54 + district() * 42,
    palette = Math.floor(district() * 4);
  const split = 60 + rand() * 24;
  let park;
  const openLot = rand() < 0.3 ? Math.floor(rand() * 4) : -1;
  for (let row = 0; row < 2; row++) {
    const low = row ? split + 8 : 14,
      high = row ? size - 14 : split - 8;
    const columns = rand() < 0.32 ? 3 : 2;
    const width = (size - 16) / columns;
    for (let col = 0; col < columns; col++) {
      if (col < 2 && openLot === row * 2 + col) {
        park = { x: 14 + width * col, z: low + 1, w: width - 12, d: high - low - 2 };
        continue;
      }
      const left = x + 15 + width * col + rand() * 6;
      const right = x + 1 + width * (col + 1) - rand() * 6;
      const bottom = z + low + rand() * 7,
        top = z + high - rand() * 7;
      const floors = Math.round((height * (0.59 + rand() * 0.84) + (rand() < 0.08 ? 34 : 0)) / 3.25);
      towers.push({
        left,
        right,
        top,
        bottom,
        x: (left + right) / 2,
        z: (bottom + top) / 2,
        height: floors * 3.25,
        ring: [
          [left, bottom],
          [right, bottom],
          [right, top],
          [left, top],
        ],
        style: Math.floor(rand() * 5),
        tint: (palette + Math.floor(rand() * 3)) % 6,
      });
    }
  }
  return { i, j, x, z, towers, park, split };
}

// A fixed-size spatial cache, independent of the distance travelled. A
// collision lookup can generate a tile before it has any GPU resources.
export const capacity = 16 * 16;
const cells = new Array(capacity);
export function tile(i, j) {
  if (inVashi(i * size, j * size)) return;
  const slot = (i & 15) + 16 * (j & 15);
  const cell = cells[slot];
  if (cell && cell.i === i && cell.j === j) return cell;
  const next = generate(i, j);
  next.slot = slot;
  cells[slot] = next;
  return next;
}
export function nearby(x, z, radius, visit) {
  for (let i = Math.floor((x - radius) / size); i <= Math.floor((x + radius) / size); i++)
    for (let j = Math.floor((z - radius) / size); j <= Math.floor((z + radius) / size); j++) {
      const cell = tile(i, j);
      if (cell) visit(cell);
    }
}
export function buildingAt(x, z) {
  const cell = tile(Math.floor(x / size), Math.floor(z / size));
  if (!cell) {
    const roof = roofAt(x, z);
    return roof?.height && !footprints.has(roof) ? undefined : roof;
  }
  for (const b of cell.towers) if (x >= b.left && x <= b.right && z >= b.bottom && z <= b.top) return b;
}
export function canWalk(x, z) {
  return inVashi(x, z) ? streetClear(x, z, buildingAt) : !buildingAt(x, z);
}
