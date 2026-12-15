// Along a wall or street, u measures metres along the line and v measures
// metres to its right. Use these axes for road paint, geometry and movement.
export function lineFrame(a, b) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const x = (b[0] - a[0]) / length,
    z = (b[1] - a[1]) / length;
  const point = (u, v = 0) => [a[0] + u * x + v * z, a[1] + u * z - v * x];
  const project = (east, north) => [
    (east - a[0]) * x + (north - a[1]) * z,
    (east - a[0]) * z - (north - a[1]) * x,
  ];
  return { length, point, project, yaw: Math.atan2(x, z), transform: [x, z, z, -x, ...a] };
}

// The two wings meet 84.5 m along this near-straight shopfront.
// The road continues past the corner to the parking entrances.
export const shops = lineFrame([-173.5, -149.5], [-224.1, -34.4]);
export const station = lineFrame([5.5, -125.1], [-65.9, -157.7]);
export const northRoad = lineFrame([28.6, -45.8], [-78, 184]);
export const hotelRoad = lineFrame([159, 167], [-54.4, 181.2]);
export const dividers = [
  {
    axis: shops,
    center: 22.95,
    runs: [
      [9, 50],
      [58, 113],
      [124, 205],
      [216, 248],
    ],
  },
  {
    axis: northRoad,
    center: 5,
    runs: [
      [6, 81],
      [91, 187],
      [199, 233],
    ],
  },
  {
    axis: hotelRoad,
    center: 5,
    runs: [
      [69, 112],
      [123, 172],
    ],
  },
];

export function inMedian(x, z) {
  return dividers.some(({ axis, center, runs }) => {
    const [u, v] = axis.project(x, z);
    return Math.abs(v - center) < 1.23 && runs.some(([a, b]) => u > a - 0.2 && u < b + 0.2);
  });
}

// Three shallow steps along the shops. Use the same height for the
// character and camera so shoes stay on the pavement when climbing.
export const steps = [
  [6.4, 0.18],
  [6, 0.36],
  [5.6, 0.54],
];
// The IT park approach is at the end of the retail row. Coordinates
// increase to the right from the corner, and out towards the kerb.
export const entry = {
  corner: shops.length,
  rail: 3.25,
  width: 7.2,
  landing: steps.at(-1)[1],
  start: steps[0][0],
  rampEnd: -2.6,
  back: -23,
  end: -30,
};
export const entryPoint = (x, v) => shops.point(entry.corner + x, v);

export function entryBlocked(x, z, camera = false) {
  const [u, v] = shops.project(x, z);
  const side = u - entry.corner;
  if (side < -4 || side > 24 || v > 7 || v < entry.end) return false;
  // The low rail stops at the top of the ramp so both routes meet.
  if (!camera && Math.abs(side - entry.rail) < 0.24 && v > entry.rampEnd && v < entry.start) return true;
  if (side >= 0 && side < 0.57 && v < 0.6) return true;
  if (side > -3.5 && side < -0.52 && v > 4.72 && v < 5.78) return true;
  return (
    (side > entry.width - 0.15 && side < entry.width + 0.42 && v > entry.back && v < 5.9) ||
    (side > entry.width && side < 22.45 && v > 3.25 && v < 4.33) ||
    (side > entry.width && side < 12.3 && v > 4 && v < 5.86)
  );
}

export function elevation(x, z) {
  const [u, v] = shops.project(x, z);
  if (u < 0 || u > entry.corner + entry.width || v > entry.start) return 0;
  if (u > entry.corner) {
    if (v < entry.back) return entry.landing * Math.max(0, (v - entry.end) / (entry.back - entry.end));
    if (u > entry.corner + entry.rail && v > entry.rampEnd)
      return (entry.landing * (entry.start - v)) / (entry.start - entry.rampEnd);
    if (v < 0) return entry.landing;
  }
  if (v < 0) return 0;
  for (let i = steps.length - 1; i >= 0; i--) if (v <= steps[i][0]) return steps[i][1];
  return 0;
}
