import { dividers, shops, station, entry } from "./streets.mjs";
import { paths, polygons } from "./district.mjs";
export const width = (kind) =>
  ({
    steps: 2,
    path: 2,
    footway: 2,
    service: 5,
    tertiary: 7,
    secondary: 8,
    primary: 9,
    motorway: 12,
    rail: 4,
  })[kind] ?? 5.8;

// Keep the two mapped traffic directions distinct. The wider curb lane
// by the mall is occupied by the auto queue and angled two-wheelers.
function streetPaint(g) {
  const rect = (x, z, w, d, color) => {
    g.fillStyle = color;
    g.fillRect(x, z, w, d);
  };
  g.save();
  g.transform(...station.transform);
  rect(-32, 0.1, 156, 48.5, "#b49b8c");
  rect(81, 21, 69, 28, "#b49b8c");
  rect(34, 10, 22, 13, "#657255");
  rect(4, 48, 66, 5, "#b49b8c");
  g.restore();
  for (const { axis, center, runs } of dividers) {
    g.save();
    g.transform(...axis.transform);
    const start = runs[0][0] - 5,
      end = runs.at(-1)[1] + 4;
    const half = axis === shops ? 11.5 : 9.5;
    const road = "#52495a";
    rect(start, center - half, end - start, 2 * half, road);
    for (const sign of [-1, 1]) {
      rect(start, center + sign * (half - 0.64), end - start, 0.19, "#b5a390");
      for (let u = start; u < end - 4; u += 7.4) {
        for (const d of [4.34, 7.59]) rect(u, center + sign * d, 3.1, 0.24, "#d0c4ad");
      }
    }
    for (const [a, b] of runs) rect(a, center - 1.19, b - a, 2.38, "#384536");
    if (axis === shops) {
      rect(-0.5, 0, 127, 11.49, "#ba9986");
      rect(0, 4.69, 126, 1.24, "#855f58");
      const { corner, rail, width, back, end, start } = entry;
      rect(corner - 1, 0, 24, 11.5, "#ad9586");
      rect(corner, end, width, start - end, "#c8ae96");
      rect(corner + rail, back, width - rail, start - back, "#e1be96");
      rect(corner + width - 0.86, back, 0.79, start - back, "#ad5543");
      for (let v = back; v < start - 0.7; v += 1.44) rect(corner + width - 1.45, v, 0.64, 0.68, "#ad5543");
      rect(corner, back, 0.71, start - back, "#855a4f");
      rect(corner + width, back, 2.6, 4 - back, "#51644a");
      rect(6, 35, 42, 9, "#aa9288");
      for (let i = 0; i < 10; i++) rect(51 + 0.68 * i, 13, 0.36, 20, "#bdb0a2");
      for (let i = 0; i < 11; i++) rect(114.5 + 0.64 * i, 13, 0.34, 20, "#bdb0a2");
    }
    g.restore();
  }
}

// Paint the ground plan once. Streets, markers and 3D buildings use the
// same projected coordinates, including the curves in the railway.
export function ground() {
  const pavement = document.createElement("canvas");
  pavement.width = pavement.height = 3072;
  const g = pavement.getContext("2d");
  g.scale(3072 / 1440, 3072 / 1440);
  g.translate(720, 720);
  function line(points) {
    g.beginPath();
    for (const [x, z] of points) g.lineTo(x, z);
  }
  g.fillStyle = "#aa827f";
  g.fillRect(-720, -720, 1440, 1440);
  g.fillStyle = "#b69690";
  line([
    [-180, -201],
    [-150, -148],
    [-74, -47],
    [12, -87],
    [71, -91],
    [98, -136],
    [-30, -216],
  ]);
  g.fill();
  for (const b of polygons) {
    if (b.kind === "building") continue;
    g.fillStyle = { wetland: "#414657", green: "#576458", parking: "#766577", water: "#394660" }[b.kind];
    line(b.ring);
    g.fill();
  }
  g.lineJoin = "round";
  g.lineCap = "round";
  for (let layer = 0; layer < 3; layer++)
    for (const [type, , points] of paths) {
      let w = width(type);
      if (type === "rail" || (layer === 2 && w < 5.7)) continue;
      line(points);
      g.strokeStyle = ["#cdab96", w < 3 ? "#dac2ac" : "#514760", "#b99b8d"][layer];
      g.lineWidth = [w + 2.6, w, 0.23][layer];
      g.setLineDash(layer === 2 ? [2.85, 4.1] : []);
      g.stroke();
    }
  g.setLineDash([]);
  for (const [type, , points] of paths) {
    if (type !== "rail") continue;
    line(points);
    g.strokeStyle = "#57404e";
    g.lineWidth = 4.4;
    g.stroke();
    g.strokeStyle = "#372839";
    g.lineWidth = 3.5;
    g.setLineDash([0.36, 0.65]);
    g.stroke();
    g.setLineDash([]);
    g.strokeStyle = "#c39178";
    g.lineWidth = 2;
    g.stroke();
    g.strokeStyle = "#4d3443";
    g.lineWidth = 1.4;
    g.stroke();
  }
  streetPaint(g);
  // One compound path prevents overlapping shadows from accumulating.
  g.fillStyle = "rgba(44,27,70,.37)";
  g.beginPath();
  for (const { ring, height } of polygons) {
    if (!height) continue;
    for (let i = 0; i < ring.length; i++) {
      const [x, z] = ring[i],
        [u, v] = ring[(i + 1) % ring.length];
      const a = height * 0.87,
        b = -height * 0.28;
      if ((u - x) * b - (v - z) * a >= 0) continue;
      g.moveTo(x, z);
      g.lineTo(u, v);
      g.lineTo(u + a, v + b);
      g.lineTo(x + a, z + b);
      g.closePath();
    }
  }
  g.fill();
  return { pavement, g };
}
