// Right hand in its contact pose, with the index finger extending toward the glass.
export const fingertip = [-0.098, 0.198, 0.129];

// Independent meshes so the paws can stay put while the cat wakes up.
export const props = { body: 33, tail: 34, head: 35, eyes: 36, lids: 37, touch: 38, ears: 39, pupils: 40 };

export function buildDeskProps({ C, ball, tr, line, tube, bake, skin, skinEdge }) {
  const fur = C(0x29283e),
    ink = C(0x131029, 2),
    socks = C(0xffead0),
    pink = C(0xff9391, 2);
  const cream = C(0xffefc7, 2),
    gold = C(0xffcb47, 2);

  // A little tuxedo cat draped over the top bezel.
  ball(0.22, 0.11, -0.05, 0.358, 0.156, 0.166, fur, 20, 10, 0.08);
  ball(0.04, 0.095, 0.036, 0.138, 0.114, 0.106, socks);
  for (const s of [-1, 1]) {
    const x = 0.03 + s * 0.134;
    ball(x, 0.06, 0.087, 0.067, 0.084, 0.095, fur);
    ball(x, 0.018, 0.141, 0.062, 0.049, 0.06, socks);
    for (const dx of [-0.015, 0.015]) line([x + dx, -0.009, 0.191], [x + dx, 0.014, 0.2], 0.003, fur);
  }
  bake(props.body);

  const curl = [
    [0, 0, 0],
    [0.14, 0.03, 0.02],
    [0.24, 0.01, 0.06],
    [0.31, -0.07, 0.1],
    [0.33, -0.19, 0.12],
    [0.36, -0.26, 0.14],
    [0.43, -0.29, 0.15],
    [0.5, -0.26, 0.17],
    [0.52, -0.2, 0.16],
  ];
  for (let i = 1; i < curl.length; i++) {
    const r = 0.051 - 0.002 * i,
      col = i > 6 ? socks : fur;
    line(curl[i - 1], curl[i], r, col, 10);
    ball(...curl[i], r, r, r, col, 10, 6);
  }
  bake(props.tail);

  for (const s of [-1, 1]) {
    const a = [s * 0.211, 0.052, 0.056],
      b = [s * 0.067, 0.137, 0.086],
      c = [s * 0.202, 0.266, -0.013],
      d = [s * 0.143, 0.053, -0.095];
    tr(a, b, c, fur);
    tr(a, d, c, fur);
    tr(b, c, d, fur);
    tr([s * 0.188, 0.11, 0.064], [s * 0.114, 0.15, 0.076], [s * 0.19, 0.23, 0.011], C(0xcb736e));
  }
  bake(props.ears);
  ball(0, 0, 0, 0.228, 0.174, 0.162, fur, 20, 12);
  for (const s of [-1, 1]) {
    ball(0.035 * s, -0.047, 0.149, 0.048, 0.033, 0.021, socks);
    for (let i = -1; i <= 1; i++)
      tube(
        [s * 0.082, -0.043, 0.15],
        [s * (0.26 - 0.03 * Math.abs(i)), -0.047 + 0.039 * i, 0.173],
        0.004,
        0.001,
        cream,
        5,
      );
  }
  tr([-0.026, -0.02, 0.172], [0.026, -0.02, 0.172], [0, -0.046, 0.175], pink);
  bake(props.head);
  for (const s of [-1, 1]) {
    ball(s * 0.092, 0.024, 0.148, 0.052, 0.057, 0.02, gold, 16);
  }
  bake(props.eyes);
  for (const s of [-1, 1]) {
    ball(s * 0.092 - 0.007, 0.023, 0.164, 0.024, 0.046, 0.009, ink);
    ball(s * 0.092 + 0.004, 0.045, 0.173, 0.009, 0.01, 0.005, cream, 8, 5);
  }
  bake(props.pupils);
  for (const s of [-1, 1]) {
    for (let j = -2; j < 2; j++) {
      const p = (i) => [0.092 * s + 0.022 * i, 0.009 + 0.004 * i * i, 0.16 - 0.007 * i * s];
      line(p(j), p(j + 1), 0.007, cream);
    }
  }
  bake(props.lids);

  // The close-up needs rounded joints and the bent fingers behind the index.
  ball(0, 0.055, 0, 0.091, 0.091, 0.055, skin, 16, 10);
  function finger(joints) {
    for (let i = 0; i < joints.length; i++) {
      const [x, y, z, r] = joints[i];
      const p = [x, y, z];
      if (i) tube(joints[i - 1].slice(0, 3), p, joints[i - 1][3], r, skin, 12, false);
      ball(x, y, z, r, r, r, skin, 12, 8);
    }
  }
  finger([
    [-0.059, 0.1, 0, 0.032],
    [-0.074, 0.163, 0.039, 0.029],
    [-0.087, 0.194, 0.086, 0.026],
    [...fingertip, 0.024],
  ]);
  for (let i = 0; i < 3; i++) {
    const x = -0.011 + i * 0.045,
      y = 0.124 - 0.012 * i,
      r = 0.026 - 0.002 * i;
    finger([
      [x, y - 0.024, 0, r + 0.005],
      [x, y, 0.046, r],
      [x, y - 0.031, 0.084, r],
      [x - 0.003, y - 0.078, 0.068, r - 0.004],
    ]);
  }
  finger([
    [-0.047, 0.025, 0.023, 0.047],
    [-0.086, 0.049, 0.057, 0.032],
    [-0.068, 0.073, 0.092, 0.029],
    [-0.036, 0.069, 0.103, 0.023],
  ]);
  ball(-0.039, 0.07, 0.123, 0.015, 0.012, 0.005, skinEdge, 10, 5);
  bake(props.touch);
}

// Draw the fracture once per contact. Branch lengths, broken rings and chips
// share a seed so the same cracks stay on the glass after a resize.
export function fracture(ctx, width, height, x, y) {
  let seed = 824;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const unit = Math.min(width, height) / 650;
  const point = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
  ctx.save();
  ctx.translate(width * x, height * y);
  ctx.scale(unit, unit);
  const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 112);
  light.addColorStop(0, "rgba(255,248,229,.95)");
  light.addColorStop(0.085, "rgba(255,162,113,.65)");
  light.addColorStop(0.31, "rgba(255,70,47,.29)");
  light.addColorStop(1, "rgba(174,18,26,0)");
  ctx.fillStyle = light;
  ctx.fillRect(-112, -112, 224, 224);
  function edge(a, b, weight, opacity) {
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.globalAlpha = opacity;
    ctx.lineWidth = weight + 1.3;
    ctx.strokeStyle = "rgba(7,7,17,.69)";
    ctx.stroke();
    ctx.lineWidth = weight;
    ctx.strokeStyle = "#ffe5d9";
    ctx.stroke();
  }
  const rays = [];
  for (let i = 0; i < 16; i++) {
    let a = ((i + 0.72 * random()) * Math.PI) / 8;
    let r = 4;
    const ray = [point(a, r)];
    const size = i % 3 === 0 ? 0.33 : 0.55 + random() * 0.75;
    for (let j = 1; j <= 15; j++) {
      const last = ray.at(-1);
      r += (3 + j * j * 0.68) * (0.45 + random()) * size;
      a += (random() - 0.5) * 0.16;
      const p = point(a, r);
      ray.push(p);
      const fade = 1 - j / 17;
      edge(last, p, 0.71 + fade * 1.17, fade * (0.64 + random() * 0.46));
      if (j > 4 && random() < 0.32) {
        const split = a + (random() - 0.5) * 1.4;
        let start = last;
        for (let k = 1; k <= 4; k++) {
          const offset = point(split + 0.13 * random(), (2 + j) * k * 1.44);
          const end = [last[0] + offset[0], last[1] + offset[1]];
          edge(start, end, 0.74, fade * (0.76 - 0.12 * k));
          start = end;
        }
      }
    }
    rays.push(ray);
  }
  for (const [i, ray] of rays.entries()) {
    const next = rays[(i + 1) % rays.length];
    for (let j = 1; j <= 9; j++) {
      if (random() > 1 - j / 10) continue;
      const a = ray[j],
        b = next[j + (random() < 0.5 ? 0 : 1)];
      ctx.beginPath();
      ctx.moveTo(...a);
      ctx.lineTo(...b);
      ctx.lineTo(...ray[j - 1]);
      ctx.closePath();
      ctx.globalAlpha = 0.34 * random();
      ctx.fillStyle = random() < 0.52 ? "#fff2da" : "#799ac2";
      ctx.fill();
      edge(a, b, 0.84, 0.36 + 0.43 * random());
    }
  }
  // A few bright flecks catch the light along the broken edges.
  for (let j = 0; j < 110; j++) {
    const angle = random() * Math.PI * 2;
    const r = 5 + 170 * random() ** 2;
    const [u, v] = point(angle, r);
    const size = (0.5 + random() * 2) * (1 - r / 205);
    ctx.fillStyle = j % 3 === 0 ? "#e6f8ff" : "#ffcca1";
    ctx.globalAlpha = 0.28 + 0.54 * random();
    ctx.beginPath();
    ctx.moveTo(u + size, v - size);
    ctx.lineTo(u - size, v);
    ctx.lineTo(u, v + size);
    ctx.fill();
  }
  ctx.restore();
}
