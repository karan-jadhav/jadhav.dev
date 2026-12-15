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
  let pace = 0;
  return function pose(p, t, dt) {
    const m = mesh(),
      { ball, tube, box, ovalRows } = m;
    pace += (Math.min(1, p.speed / 4.7) - pace) * (1 - Math.exp(-dt * 15));
    const jog = Math.min(1, p.speed / 11);
    const lean = 0.084 + jog * 0.21,
      turn = 0.07 * Math.sin(p.stride) * pace;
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

    for (const k of [-1, 1]) {
      const phase = p.stride + (k < 0 ? Math.PI : 0);
      const step = Math.cos(phase) * pace,
        lift = Math.max(0, Math.sin(phase)) * pace;
      const hip = [k * 0.112, 0, 0];
      const knee = [k * 0.119, -0.36 + 0.11 * lift, 0.093 + step * 0.161 + 0.12 * lift];
      const foot = [
        k * 0.125,
        -0.747 + lift * (0.138 + 0.1 * jog) - 0.027 * pace * Math.sin(phase) ** 2,
        step * (0.303 + 0.13 * jog),
      ];
      limb(hip, knee, 0.104, pants);
      limb(knee, foot, 0.096, 0x30304a);
      tube(foot, add(foot, [0, 0.09, 0]), 0.081, 0.089, white, 8);
      ball(...add(foot, [0, -0.022, 0.063]), 0.098, 0.072, 0.168, boot);
      box(foot[0], foot[1] - 0.081, foot[2] + 0.053, 0.173, 0.041, 0.302, white);
      box(foot[0], foot[1] - 0.019, foot[2] - 0.092, 0.136, 0.052, 0.039, orange);
      const arm = add(shoulder, [k * 0.226, -0.016, 0]);
      const elbow = add(arm, [k * 0.053, -0.269, -0.049 - step * 0.168]);
      const wrist = add(elbow, [k * 0.023, -0.223 + jog * 0.12, 0.117 - step * 0.175 + 0.115 * jog]);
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
    const y = elevation(p.x, p.z) + 0.854 + 0.027 * pace * Math.sin(p.stride) ** 2;
    const cos = Math.cos(p.facing),
      sin = Math.sin(p.facing);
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
