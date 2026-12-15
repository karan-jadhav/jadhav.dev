import { car, cityBus, rickshaw, scooter } from "./transport.js";
import { shops, station, northRoad, hotelRoad } from "./streets.mjs";
import { streetscape } from "./streetscape.js";
import { skyline } from "./skyline.js";
import { core, mapped, inVashi } from "./world.mjs";
import { mesh } from "./draw.js";
import { polygons, paths, contains, roofAt, places } from "./district.mjs";
import { build } from "./buildings.js";
import { ground, width } from "./surface.js";

const night = 0x2d233b,
  leaves = 0x343651,
  lamp = 0xffcb73,
  steel = 0x62637a;
function tree(m, palm) {
  if (palm) {
    m.tube([0, 0, 0], [0.48, 9, 0], 0.21, 0.089, 0x644543);
    for (let j = 0; j < 14; j++) {
      const a = j * 2.4,
        x = Math.cos(a),
        z = Math.sin(a);
      const frond = (r, y, d = 0) => [0.48 + x * r + d * z, y, z * r - d * x];
      const len = 2.73 + (j % 4) * 0.4,
        drop = 1.13 + (j % 5) * 0.68;
      for (const s of [-1, 1]) {
        for (let l = 0; l < 4; l++) {
          const vertex = (i, edge) => {
            const t = i / 4;
            const w = edge * Math.sin(t * Math.PI) * 0.397;
            return frond(len * t, 9 + t * 3.38 - t * t * (drop + 2.45) - w * 0.94, s * w);
          };
          m.q(vertex(l, 0), vertex(l, 1), vertex(l + 1, 1), vertex(l + 1, 0), j % 2 ? 0x31564c : 0x233e40);
        }
      }
    }
  } else {
    m.tube([0, 0, 0], [-0.12, 3.1, 0.12], 0.259, 0.183, 0x48363b);
    for (let j = 0; j < 6; j++) {
      const a = j * 2.4,
        x = Math.sin(a),
        z = Math.cos(a);
      const h = 5.16 + (j % 3) * 0.74;
      const reach = 2.9 - 0.34 * (j % 3);
      m.tube([-0.12, 2.51 + 0.09 * j, 0.12], [x * reach, h, z * reach], 0.145, 0.052, 0x523d3b, 5);
      const palette = [0x365946, 0x647741, 0x486448];
      m.ball(reach * x, h + 0.26, reach * z, 2.18, 1.56, 2.21, palette[j % 3], 7, 4);
      m.ball(1.5 * x, h + 1.39, 1.4 * z, 2.28, 1.59, 2.16, palette[(j + 1) % 3], 6, 4);
      m.ball(4.26 * x, h + 0.21, 4.16 * z, 1.25, 0.92, 1.13, palette[(j + 2) % 3], 5, 3);
    }
  }
}
function streetLight(m) {
  m.box(0, 4, 0, 0.135, 8, 0.135, night);
  m.tube([0, 7.94, 0], [0, 8.52, 1.8], 0.09, 0.062, night);
  m.box(0, 8.5, 2, 0.5, 0.15, 1.16, night);
  m.box(0, 8.39, 2, 0.42, 0.12, 1, lamp, 3);
}
function coach(m) {
  const { box } = m;
  box(0, 2.12, 0, 3.74, 3.62, 15.45, 0xffdec6);
  box(0, 1.32, 0, 3.81, 0.77, 15.52, 0xb63374);
  box(0, 4.01, 0, 3.61, 0.33, 15.4, 0xa198ac);
  box(0, 4.34, 0, 2.49, 0.36, 8.75, steel);
  for (let j = -5; j <= 5; j++) {
    box(0, 2.61, j * 1.34, 3.8, 1.32, 1.12, night);
    box(0, 2.61, j * 1.34, 3.82, 1, 0.97, lamp, 3);
    if (Math.abs(j) === 4) box(0, 1.96, j * 1.34, 3.87, 2.92, 1.17, night);
  }
  box(0, 2, 7.8, 3.72, 3.45, 0.26, 0xffaf39);
  box(0, 2.69, 7.97, 3.18, 1.24, 0.13, night);
  for (const side of [-1, 1]) box(side * 1.2, 1.25, 8.04, 0.42, 0.39, 0.1, 0xfff7bb, 3);
}
function journey(points) {
  let length = 0;
  const segments = points.slice(1).map(([x, z], i) => {
    const [a, b] = points[i];
    const yaw = Math.atan2(x - a, z - b),
      start = length;
    length += Math.hypot(x - a, z - b);
    return { a, b, yaw, start, end: length };
  });
  return {
    length,
    position(d) {
      const k = segments.find((s) => s.end >= d);
      if (!k || d < 0) return;
      return [k.a + (d - k.start) * Math.sin(k.yaw), k.b + (d - k.start) * Math.cos(k.yaw), k.yaw];
    },
  };
}

export function city(view) {
  const { pavement, g } = ground();
  let seed = 25;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function make(fn) {
    const m = mesh();
    fn(m);
    return view.upload(m);
  }
  const blocks = [],
    things = [];
  function place(b, x, z, yaw = 0, r = 1) {
    // Leave unobstructed lines of sight from the five street entrances.
    if (
      trees.includes(b) &&
      places.some(({ aim: [a, c], point: [u, v] }) => {
        const k = ((x - u) * (a - u) + (z - v) * (c - v)) / ((a - u) ** 2 + (c - v) ** 2);
        return k > -0.12 && k < 1.05 && Math.hypot(x - u - k * (a - u), z - v - k * (c - v)) < 4 + 9 * k;
      })
    )
      return;
    if (!inVashi(x, z)) return;
    things.push({ b, x, z, yaw });
    if (r) {
      g.beginPath();
      g.ellipse(x + r * 0.44, z - r * 0.19, r * 1.14, r * 0.71, -0.21, 0, Math.PI * 2);
      g.fillStyle = "rgba(34,22,54,.37)";
      g.fill();
    }
  }
  const trees = [make((m) => tree(m, false)), make((m) => tree(m, true))],
    pole = make(streetLight);
  const cars = [0xf6ddbb, 0x313253, 0xc14b46, 0x7485a0].map((c) => make((m) => car(m, c)));
  const auto = make(rickshaw),
    bus = make(cityBus);
  const train = make(coach);
  const outer = skyline(view);
  const area = make((m) => {
    const [l, b, r, t] = core;
    m.q([l, 0, b], [r, 0, b], [r, 0, t], [l, 0, t], 0, 4);
  });
  for (const b of polygons) {
    if (b.height) {
      if (!mapped.includes(b)) continue;
      const central = Math.abs(b.x + 65) < 430 && Math.abs(b.z) < 355;
      blocks.push({ ...b, b: make((m) => build(m, b, central)) });
    } else if (b.kind === "green") {
      for (let j = 0; j < Math.min(55, ((b.right - b.left) * (b.top - b.bottom)) / 56); j++) {
        const x = b.left + rnd() * (b.right - b.left),
          z = b.bottom + rnd() * (b.top - b.bottom);
        if (contains(b, x, z) && b.id !== 1013444765) place(trees[j % 6 === 1 ? 1 : 0], x, z, 6 * rnd(), 3.6);
      }
    } else if (b.kind === "parking" && b.id !== 1039764432) {
      for (let i = -6; i <= 6; i++) {
        for (let j = -2; j <= 2; j++) {
          const x = b.x + i * 3.85 - j * 4.1,
            z = b.z + i * 1.69 + j * 9.37;
          if (contains(b, x, z) && !roofAt(x, z) && rnd() > 0.26)
            place(cars[Math.floor(rnd() * 4)], x, z, -0.411, 1.98);
        }
      }
    }
  }
  const moving = [];
  for (const [type, id, pts] of paths) {
    const rail = type === "rail";
    if (!rail && width(type) < 5.8) continue;
    const route = journey(pts);
    if (rail) {
      if (id === 643710691) moving.push({ route, train: true });
      continue;
    }
    if (route.length > 100) moving.push({ route });
    for (let d = 7; d < route.length; d += 18) {
      const [x, z, yaw] = route.position(d);
      const sign = rnd() > 0.5 ? 1 : -1,
        r = sign * (width(type) / 2 + 1.56);
      const px = x + Math.cos(yaw) * r,
        pz = z - Math.sin(yaw) * r;
      if (Math.abs(px) > 520 || Math.abs(pz) > 450 || roofAt(px, pz)) continue;
      if (
        [shops, northRoad, hotelRoad].some((axis) => {
          const [u, v] = axis.project(px, pz);
          return (
            u >= -8 &&
            u <= (axis === shops ? 252 : axis.length) &&
            Math.abs(v - (axis === shops ? 23 : 5)) < 16
          );
        })
      )
        continue;
      if (rnd() < 0.31) place(pole, px, pz, yaw - (sign * Math.PI) / 2, 0.45);
      else place(trees[rnd() > 0.55 ? 1 : 0], px, pz, 6 * rnd(), 3);
    }
  }
  const overhead = make((m) => {
    for (const [type, id, pts] of paths) {
      if (type !== "rail" || ![643710691, 490029228, 490029229, 643703941].includes(id)) continue;
      const route = journey(pts);
      let prev;
      for (let i = 0; i < route.length; i += 23) {
        const [x, z, yaw] = route.position(i);
        if (!inVashi(x, z)) {
          prev = null;
          continue;
        }
        const px = x + Math.cos(yaw) * 2.7,
          pz = z - Math.sin(yaw) * 2.7;
        m.box(px, 3.6, pz, 0.17, 7.26, 0.17, night);
        m.tube([px, 7.1, pz], [x, 7.1, z], 0.088, 0.08, night);
        if (prev) m.tube(prev, [x, 6.72, z], 0.043, 0.043, night, 4);
        prev = [x, 6.72, z];
      }
    }
  });
  const shirts = [0xffebc6, 0xdb7666, 0x437b88, 0x604767, 0xe6a04c];
  // Bake a short walk cycle once. The forecourt crowd reuses the same
  // poses and advances them by distance, even on slow frames.
  function commuter(i, phase) {
    const col = shirts[i],
      standing = phase === undefined;
    const stride = standing ? (i - 2) * 0.084 : Math.sin(phase) * 0.25;
    const person = make((m) => {
      const skin = [0xbe835f, 0x9d624d, 0xad6f54][i % 3];
      const hip = (i % 2 ? 0.79 : 0.85) - 0.38 * stride * stride,
        shoulder = hip + 0.56;
      m.ovalRows(
        [
          [hip - 0.08, 0.19, 0.135],
          [hip + 0.21, 0.166, 0.12],
          [shoulder - 0.04, 0.22, 0.141],
          [shoulder + 0.04, 0.095, 0.091],
        ],
        col,
        8,
      );
      m.ball(0, shoulder + 0.197, 0, 0.132, 0.177, 0.138, skin, 7, 5);
      m.ball(0, shoulder + 0.276, -0.018, 0.142, 0.121, 0.15, night, 7, 4);
      if (i % 2) m.ball(0, shoulder + 0.118, -0.104, 0.14, 0.21, 0.12, night, 7, 4);
      else m.box(0, shoulder - 0.22, -0.155, 0.33, 0.4, 0.177, 0x4c3a46);
      for (const s of [-1, 1]) {
        const lift = standing ? 0 : Math.max(0, s * Math.cos(phase)) * 0.108;
        const foot = [s * 0.11, 0.12 + lift, s * stride];
        const knee = [s * 0.098, hip * 0.55, foot[2] * 0.55 + lift];
        m.tube([s * 0.09, hip, 0], knee, 0.082, 0.071, leaves);
        m.tube(knee, foot, 0.071, 0.057, leaves);
        m.box(foot[0], 0.061 + lift, foot[2] + 0.047, 0.13, 0.12, 0.244, night);
        const elbow = [s * 0.239, shoulder - 0.3, -s * stride * 0.36];
        m.tube([s * 0.18, shoulder - 0.017, 0], elbow, 0.075, 0.054, col);
        m.tube(elbow, [s * 0.197, shoulder - 0.54, 0.09 - s * stride * 0.85], 0.052, 0.041, skin);
      }
    });
    person.commuter = true;
    return person;
  }
  const walkers = shirts.map((_, i) => commuter(i));
  const gait = shirts.map((_, i) => Array.from({ length: 8 }, (_, j) => commuter(i, (Math.PI * j) / 4)));
  // Commuters cross the open part of the forecourt in both directions.
  // Both ends of each route meet a cluster of people at the doors or bus stop.
  const commuters = Array.from({ length: 14 }, (_, i) => {
    const route = journey([station.point(51 + (i % 6) * 2.3, 3), station.point(89 + (i % 5) * 5, 46)]);
    return { route, speed: 1.06 + (i % 4) * 0.13, offset: (i * 0.618) % 1 };
  });
  const scooters = [0xf5ead6, 0xa33237, 0x353958].map((c) => make((m) => scooter(m, c)));
  const streets = make((m) =>
    streetscape(m, { make, place, trees, pole, cars, auto, bus, scooters, walkers, rnd }),
  );
  const far = new Map();
  for (const b of cars.concat(auto))
    far.set(
      b,
      make((m) => {
        m.box(0, 0.9, 0, 1.9, 1.1, 3.87, b === cars[0] ? 0xe2c8ab : b === cars[2] ? 0xd4694b : 0x393c59);
        m.box(0, 1.62, 0, 1.57, 0.39, 2.28, b === auto ? 0xffb636 : 0x4a4659);
      }),
    );
  far.set(
    trees[0],
    make((m) => {
      m.ball(0, 5, 0, 4, 4.7, 4, 0x384b42, 5, 3);
    }),
  );
  // A belt of low canopy on the creek side of the Harbour Line.
  const wetland = polygons.find((b) => b.kind === "wetland");
  const mangroves = make((m) => {
    for (let j = 0; j < 1600; j++) {
      const x = -688 + rnd() * 1020,
        z = -606 + rnd() * 373;
      if (!wetland || !inVashi(x, z) || !contains(wetland, x, z)) continue;
      const r = 5 + rnd() * 8;
      m.ball(x, 1.5, z, r, 2 + r * 0.33, r, [0x394349, 0x454854, 0x303e48, 0x4a514e][j % 4], 5, 3);
    }
  });
  view.surface(pavement);
  return {
    plan: pavement,
    render(cam, time) {
      const [ex, , ez] = cam.eye,
        fx = Math.sin(cam.yaw),
        fz = Math.cos(cam.yaw);
      const aerial = cam.back === undefined;
      const [cx, cz] = cam.center ?? [ex, ez];
      const radius = aerial ? 1000 : 670;
      const local =
        cx > core[0] - radius && cx < core[2] + radius && cz > core[1] - radius && cz < core[3] + radius;
      if (local) {
        view.draw(area);
        if (aerial || ez < -160) view.draw(mangroves);
        for (const b of blocks) {
          const dx = b.x - ex,
            dz = b.z - ez;
          if (
            !aerial &&
            (dx * fx + dz * fz < -Math.max(60, b.right - b.left + b.top - b.bottom) ||
              dx * dx + dz * dz > 510 * 510)
          )
            continue;
          if (view.visible(b.x, 35, b.z, (b.right - b.left) / 2 + 8, 35, (b.top - b.bottom) / 2 + 8))
            view.draw(b.b);
        }
        view.draw(overhead);
        view.draw(streets);
      }
      const range = aerial ? 1040 : 195;
      const batches = new Set();
      function draw(b, x, z, angle) {
        const dx = x - ex,
          dz = z - ez,
          r2 = dx * dx + dz * dz;
        if (r2 > range * range || (!aerial && (dx * fx + dz * fz < -6 || r2 < 3))) return;
        if (!view.visible(x, 6, z, 9, 7, 9)) return;
        if (b.commuter && (aerial || r2 > 90 * 90 || (r2 < 49 && Math.abs(dx * fz - dz * fx) < 1.33))) return;
        if (!aerial && r2 < 64 && trees.includes(b) && Math.abs(dx * fz - dz * fx) < 1.4) return;
        if (aerial || r2 > 107 * 107) b = far.get(b) ?? b;
        if (!b.instances) b.instances = [];
        b.instances.push(x, z, Math.cos(angle), Math.sin(angle));
        batches.add(b);
      }
      outer(cam, time, draw, { cars, trees, pole });
      if (local) {
        for (const { b, x, z, yaw } of things) draw(b, x, z, yaw);
        if (!aerial)
          commuters.forEach(({ route, speed, offset }, i) => {
            const d = (offset * route.length + time * speed) % route.length;
            const [x, z, yaw] = route.position(i % 2 ? d : route.length - d);
            draw(gait[i % 5][Math.floor(d * 6) % 8], x, z, yaw + (i % 2 ? 0 : Math.PI));
          });
        for (const path of moving) {
          const { length, position } = path.route;
          const count = path.train ? 7 : Math.floor(length / 49);
          for (let i = 0; i < count; i++) {
            const s = path.train
              ? ((time * 17 + 239) % (length + 125)) - i * 16
              : (i * 49 + time * 10) % length;
            const pos = position(s);
            if (pos && inVashi(pos[0], pos[1]))
              draw(path.train ? train : i % 4 === 2 ? auto : cars[i % 4], ...pos);
          }
        }
      }
      for (const b of batches) {
        view.instances(b, b.instances);
        b.instances.length = 0;
      }
    },
  };
}
