import { elevation } from "./streets.mjs";
import { buildPortrait } from "../portrait.js";
import { mesh, add, mul, unit, cross, sub } from "./draw.js";

const skin = 0xb77352,
  pants = 0x25233a,
  boot = 0x2d2948,
  gold = 0xffaf27,
  orange = 0xf7721a,
  white = 0xffe8c9;
const head = () => {
  const m = mesh();
  buildPortrait({ ...m, C: (c) => c, plus: add, mul, unit, cross, skin });
  // The desk model looks down -Z. Face along the local walking direction.
  for (let i = 0; i < m.data.length; i += 12) {
    for (const j of [i, i + 3]) {
      const [x, y, z] = m.data.slice(j, j + 3),
        scale = j === i ? 0.000753 : 1;
      m.data[j] = -x * scale;
      m.data[j + 1] = y * scale;
      m.data[j + 2] = -z * scale;
    }
  }
  return m;
};
export function walker(view) {
  const face = view.upload(head()),
    body = view.upload();
  let pace = 0,
    landing = 0,
    lastAir;
  const arms = [null, null];
  const mix = (a, b, t) => add(mul(a, 1 - t), mul(b, t));
  return function pose(p, t, dt) {
    const m = mesh(),
      { ball, tube, box, ovalRows } = m;
    const air = p.air?.running ? undefined : p.air,
      line = air?.line;
    const cos = Math.cos(p.facing),
      sin = Math.sin(p.facing);
    if (air) pace = 0;
    else pace += (Math.min(1, p.speed / 4.7) - pace) * (1 - Math.exp(-dt * 15));
    const jog = Math.min(1, p.speed / 11);
    const dive = air ? Math.max(-1, Math.min(1, -air.vy / 24)) : 0;
    const load = air?.load ?? 0,
      reach = air?.reach ?? 0;
    if (!air && lastAir) landing = Math.min(1, Math.max(0, -lastAir.vy / 25));
    lastAir = air;
    landing *= Math.exp(-dt * 8);
    // Hang under the loaded arm, lead with the feet on the upswing,
    // then open the chest on release. Compress through the landing.
    const lean = air ? 0.47 + dive * 0.43 - load * 0.53 : 0.084 + jog * 0.21 + landing * 0.48,
      turn = air ? air.bank * 0.49 + reach * 0.27 : 0.07 * Math.sin(p.stride) * pace;
    const bounce = 0.011 * Math.sin(t * 2.3);
    const flex = (x, y, z) => [
      x + turn * y,
      y * Math.cos(lean) - z * Math.sin(lean) + bounce,
      z * Math.cos(lean) + y * Math.sin(lean),
    ];
    const shoulder = flex(0, 0.46, 0),
      neck = flex(0, 0.54, 0),
      skull = add(neck, [0.023, 0.159, 0.04]);
    function limb(a, b, r, tint) {
      tube(a, b, r, r * 0.82, tint, 9);
      ball(...a, r, r, r, tint, 9, 5);
    }
    ball(0, -0.017, 0, 0.182, 0.115, 0.129, pants);
    ovalRows(
      [
        [-0.095, 0.231, 0.175, 0],
        [0.055, 0.219, 0.16, 0.023],
        [0.25, 0.225, 0.17, shoulder[2] * 0.52, shoulder[0] * 0.5],
        [shoulder[1] - 0.02, 0.276, 0.154, shoulder[2], shoulder[0]],
        [shoulder[1] + 0.06, 0.136, 0.125, shoulder[2], shoulder[0]],
      ],
      gold,
    );
    ball(...neck, 0.122, 0.14, 0.136, skin);
    const pack = flex(0, 0.237, -0.16);
    ball(...pack, 0.19, 0.238, 0.103, 0x1f1f35, 12, 8);
    box(pack[0], pack[1] - 0.077, pack[2] - 0.091, 0.267, 0.14, 0.056, 0x39354c);
    box(pack[0], pack[1] - 0.017, pack[2] - 0.127, 0.251, 0.015, 0.012, orange);
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4;
      tube(
        add(pack, [0, 0.081, -0.114]),
        add(pack, [0.056 * Math.cos(a), 0.081 + 0.056 * Math.sin(a), -0.114]),
        0.007,
        0.003,
        white,
        4,
      );
    }

    const y = (p.y ?? elevation(p.x, p.z)) + 0.854 - landing * 0.19 + 0.027 * pace * Math.sin(p.stride) ** 2;
    for (const k of [-1, 1]) {
      const phase = p.stride + (k < 0 ? Math.PI : 0);
      const step = Math.cos(phase) * pace,
        lift = Math.max(0, Math.sin(phase)) * pace;
      const hip = [k * 0.112, 0, 0];
      const kick = k * reach,
        tuck = (air?.wall ?? 0) * 2.5;
      const thigh = 0.16 + 0.66 * kick - 0.53 * dive + load * 0.43 + tuck;
      const shin = thigh - 0.88 - 0.46 * kick - 0.47 * tuck;
      const knee = air
        ? add(hip, mul(unit([k * 0.23 - turn * 0.46, -Math.cos(thigh), Math.sin(thigh)]), 0.382))
        : [
            k * 0.119,
            -0.36 + 0.11 * lift + landing * 0.105,
            0.093 + step * 0.161 + 0.12 * lift + landing * 0.18,
          ];
      const foot = air
        ? add(knee, mul(unit([k * 0.19 - turn * 0.46, -Math.cos(shin), Math.sin(shin)]), 0.39))
        : [
            k * 0.125,
            -0.747 + lift * (0.138 + 0.1 * jog) - 0.027 * pace * Math.sin(phase) ** 2 + landing * 0.19,
            step * (0.303 + 0.13 * jog),
          ];
      limb(hip, knee, 0.104, pants);
      limb(knee, foot, 0.096, 0x30304a);
      tube(foot, add(foot, [0, 0.09, 0]), 0.081, 0.089, white, 8);
      ball(...add(foot, [0, -0.022, 0.063]), 0.098, 0.072, 0.168, boot);
      box(foot[0], foot[1] - 0.081, foot[2] + 0.053, 0.173, 0.041, 0.302, white);
      box(foot[0], foot[1] - 0.019, foot[2] - 0.092, 0.136, 0.052, 0.039, orange);
      const arm = add(shoulder, [k * 0.226, -0.016, 0]);
      let elbow, wrist;
      const index = k > 0 ? 1 : 0;
      if (air) {
        let end;
        let direction = unit([
          k * (1.1 - load * 0.46),
          -0.13 + k * air.bank * 0.38 - 0.31 * load,
          -0.24 - 0.63 * load - 0.38 * dive,
        ]);
        if (line?.hand === k) {
          const dx = line.hook.x - p.x,
            dz = line.hook.z - p.z;
          end = [dx * cos - dz * sin, line.hook.y - y, dz * cos + dx * sin];
          direction = unit(sub(end, arm));
        }
        // Interpolate arm direction across handovers, keeping bone lengths fixed.
        if (arms[index] && !air.ready) direction = unit(mix(arms[index], direction, 1 - Math.exp(-dt * 19)));
        arms[index] = direction;
        const bend = end ? 0.23 - 0.17 * load : 0.36;
        const toward = mul(direction, 0.29);
        const flexion = mul(unit(cross(direction, [0, 0, k])), 0.29 * bend);
        elbow = add(arm, mul(unit(add(toward, flexion)), 0.29));
        wrist = add(elbow, mul(unit(sub(toward, flexion)), 0.272));
        if (end) {
          const span = Math.hypot(...end);
          const color = line.rising ? 0xfffbdf : 0xffe588;
          let start = wrist;
          // The incoming line unfurls, then pulls straight under tension.
          for (let j = 1; j <= 10; j++) {
            const t = j / 10;
            const point = mix(wrist, end, t);
            point[1] -= 4 * t * (1 - t) * Math.min(1.35, span * 0.022) * (1 - load);
            const radius = 0.013 + (span * 0.00175 - 0.013) * t;
            tube(start, point, 0.013 + (span * 0.00175 - 0.013) * (t - 0.1), radius, color, 5, 3);
            start = point;
          }
          const r = span * 0.009;
          for (const axis of [
            [0, r * 2, 0],
            [r * 2, 0, 0],
          ]) {
            tube(sub(end, axis), end, 0.01, r * 0.49, color, 5, 3);
            tube(end, add(end, axis), r * 0.49, 0.01, color, 5, 3);
          }
        }
      } else {
        arms[index] = null;
        elbow = add(arm, [k * 0.053, -0.269, -0.049 - step * 0.168]);
        wrist = add(elbow, [k * 0.023, -0.223 + jog * 0.12, 0.117 - step * 0.175 + 0.115 * jog]);
      }
      limb(arm, elbow, 0.116, gold);
      limb(elbow, wrist, 0.097, orange);
      const mid = add(wrist, mul(sub(elbow, wrist), 0.32));
      tube(wrist, mid, 0.077, 0.088, boot, 8);
      tube(mid, add(mid, mul(sub(elbow, wrist), 0.116)), 0.089, 0.092, white, 8);
      ball(...wrist, 0.078, 0.094, 0.077, boot);
      tube(flex(k * 0.155, 0.445, -0.088), add(pack, [k * 0.131, 0, 0]), 0.042, 0.03, pants);
    }
    // Folded collar and hood.
    ball(...add(neck, [0, -0.016, -0.033]), 0.212, 0.074, 0.187, orange, 12, 6);
    if (air) {
      // The free end trails the turn as well as the vertical velocity.
      const side = -0.82 - reach * 0.25;
      let previous;
      for (let i = 0; i <= 18; i++) {
        const f = i / 18;
        const wave = Math.sin(f * 8 - t * 8);
        const a = add(neck, [
          side * (0.117 + f * 0.56) + air.bank * f * f * 0.86,
          f * (0.09 + wave * 0.145 + dive * 0.49) - 0.041,
          -0.14 - f * 1.42,
        ]);
        const b = add(a, [0, 0.106 - 0.02 * f, 0.041 * wave]);
        if (previous) m.q(...previous, b, a, i === 16 ? 0xffcf66 : 0xf0371c, 3);
        previous = [a, b];
      }
    }
    view.update(body, m);
    view.draw(body, p.x, y, p.z, p.facing);
    view.draw(
      face,
      p.x + skull[0] * cos + skull[2] * sin,
      y + skull[1],
      p.z + skull[2] * cos - skull[0] * sin,
      p.facing,
    );
  };
}
