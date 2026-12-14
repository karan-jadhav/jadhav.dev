// The film uses the same waterfront as the portfolio, without the distant train.
export function buildCreek(gl, { C, tint, random, rand, choose }, detailed) {
  let data = [];
  function pt(a, c) {
    data.push(...a, ...c);
  }
  function tri(a, b, c, col) {
    pt(a, col);
    pt(b, col);
    pt(c, col);
  }
  function quad(a, b, c, d, col) {
    tri(a, b, c, col);
    tri(a, c, d, col);
  }
  function front(x, y, z, w, h, col) {
    quad([x - w * 0.5, y, z], [x + w * 0.5, y, z], [x + w * 0.5, y + h, z], [x - w * 0.5, y + h, z], col);
  }
  function side(x, y, z, l, h, col) {
    quad([x, y, z - l * 0.5], [x, y, z + l * 0.5], [x, y + h, z + l * 0.5], [x, y + h, z - l * 0.5], col);
  }
  function roof(x, y, z, w, l, col) {
    quad(
      [x - w * 0.5, y, z - l * 0.5],
      [x + w * 0.5, y, z - l * 0.5],
      [x + w * 0.5, y, z + l * 0.5],
      [x - w * 0.5, y, z + l * 0.5],
      col,
    );
  }
  function block(x, y, z, w, h, l, col) {
    front(x, y, z + l * 0.5, w, h, col);
    front(x, y, z - l * 0.5, w, h, tint(col, 0.68));
    side(x - w * 0.5, y, z, l, h, tint(col, 1.24));
    side(x + w * 0.5, y, z, l, h, tint(col, 0.65));
    roof(x, y + h, z, w, l, tint(col, 1.42));
    roof(x, y, z, w, l, tint(col, 0.54));
  }
  function rod(x, y, z, x2, y2, z2, w, col) {
    let a = x2 - x,
      b = y2 - y,
      t = Math.sqrt(a * a + b * b) || 1,
      dx = ((w * b) / t) * 0.5,
      dy = ((-w * a) / t) * 0.5;
    if (t < 0.00001 || (a === 0 && b === 0)) {
      dx = 0;
      dy = w / 2;
    }
    quad([x + dx, y + dy, z], [x - dx, y - dy, z], [x2 - dx, y2 - dy, z2], [x2 + dx, y2 + dy, z2], col);
  }
  function finish(kind) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
    gl.enableVertexAttribArray(1);
    const n = data.length / 7;
    data = [];
    gl.bindVertexArray(null);
    return { vao, n, kind };
  }

  const deep = C(0x15152f),
    ink = C(0x211d38),
    amber = C(0xffbe60, 1),
    white = C(0xffe5a4, 1),
    red = C(0xff5038, 3);

  const { sin, cos, PI } = Math;
  // Keep the drawing anchored in world coordinates, including in the reflection.
  const circle = (x, y, z, a, b, c, N = 12) => {
    for (let i = 0; i < N; i++) {
      const u = (i * 2 * PI) / N,
        v = ((i + 1) * 2 * PI) / N;
      tri([x, y, z], [x + a * cos(u), y + b * sin(u), z], [x + a * cos(v), y + b * sin(v), z], c);
    }
  };
  const coal = C(0x1c192f),
    shadow = C(0x211e37),
    soot = C(0x30243f),
    cream = C(0xf8dbb5),
    iron = C(0x635666);
  const pane = () => {
    let s = random();
    return s < 0.115
      ? choose([white, amber, C(0xff9e49, 1), C(0xffdc96, 1)])
      : s < 0.21
        ? choose([C(0xb1c2db, 1), C(0x6783ab, 1), C(0xdc7762, 1)])
        : s < 0.34
          ? C(0x694960, 2)
          : choose([C(0x242441), C(0x29263c), C(0x171d33), C(0x141434), C(0x473854)]);
  };
  function residence(x, z, w, h, l) {
    // Thin stair cores, plaster sunshades and a different rhythm for each stack of flats.
    const color = C(choose([0x4b3d57, 0x493752, 0x855361, 0x5f4e66, 0x4e3c58, 0x443d5f]));
    const zf = z + l / 2,
      xl = x - w / 2,
      xr = x + w / 2;
    const slim = random() < 0.47,
      decks = random() < 0.77,
      gap = rand(0.765, 0.893);
    const bright = tint(color, 1.45),
      low = tint(color, 0.55);
    block(x, 0, z, w, h, l, color);
    const step = slim ? 0.61 : 0.42,
      ax = xl + w * step;
    block(ax, 0, zf + 0.045, w * 0.107, h + 0.115, 0.23, low);
    block(ax - w * 0.054, 0, zf + 0.168, 0.043, h + 0.14, 0.033, tint(color, 1.3));
    block(x, h - 0.046, z, w + 0.19, 0.092, l + 0.19, bright);
    front(x, h + 0.046, zf + 0.027, w + 0.04, 0.138, low);
    side(xl - 0.01, h, z, l, 0.18, low);
    const service = xl + w * rand(0.25, 0.74);
    block(service, h, z + 0.23, w * rand(0.29, 0.46), rand(0.39, 0.84), l * 0.42, low);
    const tank = xl + w * rand(0.16, 0.83);
    for (let j = 0; j < 2; j++) {
      const a = tank + j * 0.42,
        y = h + 0.177;
      block(a, h, z - 0.21, 0.354, 0.49, 0.37, coal);
      front(a, y + 0.31, z - 0.012, 0.38, 0.054, soot);
      for (let n = 0; n < 3; n++) front(a, y + 0.065 + n * 0.092, z - 0.017, 0.374, 0.018, C(0x44344a));
    }
    if (h > 7) {
      let a = x + w * rand(-0.37, 0.37),
        k = rand(0.8, 1.7);
      rod(a, h, z, a, h + k, z, 0.029, coal);
      for (let j = 0; j < 3; j++)
        rod(
          a - 0.255 + j * 0.044,
          h + k * 0.64 + j * 0.131,
          z,
          a + 0.28 - j * 0.04,
          h + k * 0.67 + j * 0.131,
          z,
          0.017,
          coal,
        );
      if (h > 11) circle(a, h + k, z, 0.048, 0.041, red);
      let u = x - w * 0.32;
      rod(u, h + 0.025, zf, u - 0.085, h + 0.535, zf, 0.041, coal);
      circle(u - 0.076, h + 0.461, zf, 0.166, 0.1, soot);
      rod(u - 0.063, h + 0.459, zf, u - 0.23, h + 0.595, zf, 0.018, coal);
    }
    for (let f = 0, y = h - gap + 0.1; y > 0.18; y -= gap, f++) {
      front(ax, y + 0.038, zf + 0.169, w * 0.066, 0.28, f % 3 === 2 ? C(0xce8355, 1) : coal);
      front(ax, y + 0.142, zf + 0.174, w * 0.069, 0.024, low);
      if (!slim || f % 3 === 0) side(xl - 0.02, y - 0.066, z, l + 0.04, 0.067, bright);
      for (let k = 0; k < 3; k++) {
        let b = z + (k - 1) * l * 0.293;
        side(xl - 0.028, y + 0.09, b, l * 0.174, 0.355, pane());
        side(xl - 0.031, y + 0.075, b, l * 0.195, 0.063, low);
        if (!slim) side(xl - 0.034, y + 0.075, b + 0.068, 0.045, 0.382, low);
      }
      for (const s of [-1, 1]) {
        const length = (s < 0 ? ax - xl : xr - ax) - w * 0.074;
        const mid = ax + s * (length * 0.5 + w * 0.058);
        const ledge = (decks && (s < 0 ? slim : !slim)) || (!decks && f % 4 === 1);
        if (x === 17.9 && Math.abs(y - 10.57) < 0.87) continue;
        const curtain = tint(color, 0.45);
        front(mid, y, zf + 0.009, length * 0.944, 0.59, curtain);
        const k = length > 1.4 ? 3 : 2;
        for (let j = 0; j < k; j++) {
          const a = mid + length * ((j + 0.5) / k - 0.5) * 0.9,
            glass = pane();
          front(a, y + 0.082, zf + 0.018, (length * 0.76) / k, 0.405, glass);
          if (random() > 0.63) front(a + 0.035, y + 0.077, zf + 0.023, 0.028, 0.427, low);
          if (random() < 0.16) front(a - 0.047, y + 0.086, zf + 0.028, 0.071, 0.375, tint(glass, 0.45));
        }
        const edge = zf + (ledge ? 0.235 : 0.118);
        block(mid, y - 0.059, zf + 0.023, length + 0.028, 0.069, (edge - zf) * 2, bright);
        if (ledge) {
          front(mid, y + 0.014, edge, length, 0.103, low);
          front(mid, y + 0.176, edge, length, 0.026, bright);
          for (let a = 0; a < 6; a++)
            front(mid + length * (a / 5 - 0.5), y + 0.076, edge, 0.015, 0.114, soot);
          if (random() < 0.41) {
            const a = mid + rand(-0.15, 0.15);
            for (let k = -1; k <= 1; k++)
              front(
                a + k * 0.163,
                y + 0.015,
                edge + 0.009,
                0.136,
                rand(0.14, 0.241),
                choose([C(0xdf795f), cream, C(0x4f7b90), C(0x944e78)]),
              );
          } else if (random() < 0.48) {
            for (let a = 0; a < 6; a++)
              circle(
                mid + length * 0.36 + rand(-0.088, 0.062),
                y + rand(0.141, 0.335),
                edge - 0.011,
                0.064,
                0.092,
                shadow,
                5,
              );
          }
        } else if (random() < 0.6) {
          block(mid - length * 0.29, y + 0.012, zf + 0.129, 0.26, 0.173, 0.13, tint(color, 1.6));
          circle(mid - length * 0.29 - 0.046, y + 0.11, zf + 0.197, 0.055, 0.054, low, 7);
        }
      }
    }
    if (!slim) {
      for (let n = 0; n < 2; n++)
        front(xr - 0.066 - n * 0.065, 0.3, zf + 0.278, 0.027, h - 0.21, n ? low : bright);
    }
  }
  function coconut(x, y, z, h) {
    if (z > 0 && x < 0) x -= 0.32;
    const bend = rand(-0.17, 0.17) * h,
      night = C(0x101329),
      close = z > 0;
    for (let j = 0; j < 17; j++) {
      const t = j / 17,
        u = (j + 1) / 17;
      rod(x + bend * t * t, y + t * h, z, x + bend * u * u, y + h * u, z, h * (0.036 - 0.021 * t), night);
      if (close)
        rod(
          x + bend * t * t - 0.011 * h,
          y + t * h,
          z + 0.006,
          x + bend * t * t + 0.011 * h,
          y + t * h + 0.004 * h,
          z + 0.006,
          0.008,
          soot,
        );
    }
    const count = close ? 15 : 10;
    for (let j = 0; j < count; j++) {
      const a = j * 2.4 + 0.5,
        s = cos(a),
        L = h * rand(0.29, 0.48) * (close && x < 0 ? 0.795 : 1),
        rise = h * rand(-0.108, 0.285),
        fall = h * rand(0.183, 0.33);
      const dx = s * L,
        dz = sin(a) * L;
      const blade = (t, d, flop = 0) => [
        x + bend + dx * t - dz * d,
        y + h + rise * t - fall * t * t - flop * h,
        z + dz * t + dx * d,
      ];
      const col = C(
        choose(close ? [0x091224, 0x191334, 0x161833, 0x11132c] : [0x111328, 0x221d34, 0x261a35]),
        5,
      );
      const n = close ? 23 : 10;
      for (let i = 0; i < n; i++) {
        const t = i / n,
          u = (i + 1) / n;
        const m = Math.pow(sin(0.06 + t * 3.06), 0.6);
        const center = blade(t, 0),
          tip = blade(u, 0);
        rod(...center, ...tip, h * (0.009 - 0.006 * t), col);
        for (let f of [-1, 1]) {
          const l = rand(0.151, 0.31) * m,
            drop = (0.032 + l * 0.28) * rand(0.65, 1.17);
          const b = blade(t + 0.071, l * 0.58 * f, drop * 0.3),
            c = blade(t + 0.165 + 0.044 * m, l * f, drop);
          const d = blade(t + 0.053, l * 0.39 * f, drop * 0.23);
          quad(center, blade(u + 0.008, 0), b, d, col);
          tri(d, b, c, col);
        }
      }
    }
  }
  function passengerWindow(xx, i, j) {
    const lit = choose([C(0xffbc63, 1), C(0xffda8d, 1), C(0xffdc99, 1), C(0xf7a963, 1), C(0xec9657, 1)]);
    const door = j === 2 || j === 6 || j === 10;
    let pattern = Math.floor(random() * 7);
    if (door) {
      block(xx, 3.429, 0, 0.6, 1.195, 1.729, iron);
      front(xx, 3.486, 0.866, 0.518, 1.102, coal);
      front(xx, 3.529, 0.87, 0.457, 1.026, tint(lit, 0.82));
      front(xx, 3.548, 0.875, 0.452, 0.319, C(0x58364d));
      front(xx, 4.325, 0.876, 0.448, 0.025, soot);
      if ((i + j) % 3) {
        const a = xx + rand(-0.018, 0.076);
        front(a, 3.628, 0.883, 0.17, 0.552, soot);
        for (let f of [-1, 1]) rod(a + 0.047 * f, 3.825, 0.882, a + f * 0.063, 3.546, 0.887, 0.053, coal);
        circle(a, 4.251, 0.886, 0.069, 0.085, coal);
        rod(a, 4.119, 0.889, a - 0.097, 4.023, 0.89, 0.054, soot);
        rod(a - 0.097, 4.023, 0.89, a - 0.179, 4.36, 0.899, 0.039, soot);
        rod(a + 0.052, 4.153, 0.89, a + 0.105, 3.925, 0.89, 0.051, coal);
      }
      for (let f of [-1, 1]) {
        front(xx + f * 0.252, 3.526, 0.897, 0.027, 1.041, cream);
        front(xx + f * 0.132, 4.537, 0.897, 0.207, 0.025, white);
      }
      front(xx, 3.45, 0.893, 0.545, 0.026, cream);
      for (let k = 0; k < 3; k++) front(xx, 3.366 + k * 0.039, 0.877, 0.429, 0.018, iron);
      front(xx, 4.62, 0.887, 0.418, 0.068, soot);
      for (let k = 0; k < 14; k++) if (k % 6) front(xx - 0.17 + k * 0.026, 4.639, 0.889, 0.017, 0.025, amber);
    } else {
      front(xx, 4.01, 0.846, 0.516, 0.551, C(0x915d69));
      front(xx, 4.047, 0.854, 0.493, 0.504, coal);
      front(xx, 4.077, 0.859, 0.429, 0.428, lit);
      front(xx, 4.444, 0.864, 0.432, 0.06, tint(lit, 0.76));
      front(xx, 4.409, 0.866, 0.414, 0.028, white);
      front(xx - 0.07, 4.081, 0.865, 0.022, 0.335, tint(lit, 0.69));
      const count = [1, 0, 2, 1, 1, 2, 0][pattern];
      for (let k = 0; k < count; k++) {
        const a = xx + (count === 2 ? k * 0.197 - 0.098 : rand(-0.108, 0.102)),
          y = rand(4.226, 4.327);
        const c = k ? soot : coal;
        circle(a, y, 0.876, 0.055, 0.068, c);
        if (pattern === 2 || pattern === 3) circle(a - 0.047, y + 0.025, 0.876, 0.037, 0.035, c);
        circle(a, 4.093, 0.875, 0.094, y - 4.134, c);
        front(a, 4.108, 0.877, 0.07, y - 4.108, c);
        if (pattern === 3) rod(a + 0.05, 4.094, 0.88, a + 0.16, 4.193, 0.88, 0.03, c);
      }
      for (let k = 0; k < 2; k++) front(xx, 4.103 + 0.087 * k, 0.885, 0.442, 0.014, soot);
      front(xx, 4.008, 0.868, 0.504, 0.023, iron);
      if (i % 3 === 1 && j < 2) {
        for (let r = -2; r <= 2; r++)
          rod(
            xx + r * 0.09 - 0.051,
            4.679,
            0.878,
            xx + r * 0.09 + 0.033,
            4.828,
            0.878,
            0.055,
            C(0x932044, 4),
          );
      }
      if (j === 4 || j === 8) {
        const y = 3.784;
        circle(xx, y, 0.851, 0.124, 0.124, C(0xf9cfb2, 4), 18);
        circle(xx, y, 0.853, 0.104, 0.104, C(0xbc3049, 4), 18);
        circle(xx, y, 0.856, 0.079, 0.079, C(0xe7baa5, 4), 18);
        front(xx, y - 0.026, 0.86, 0.296, 0.055, C(0x352948));
      }
    }
  }
  function coach(x) {
    // Corrugated roof, painted rub rails, running gear and tiny plate lettering.
    for (let s of [-1, 1]) {
      const dx = x + 3.858 * s;
      front(dx, 3.512, 0.868, 0.042, 1.353, C(0x816274));
      for (let n = 0; n < 3; n++) front(dx, 3.5 + 0.53 * n, 0.88, 0.08, 0.028, coal);
    }
    for (const y of [3.513, 3.555, 3.964, 4.729, 4.82]) front(x, y, 0.852, 7.791, 0.021, C(0x876678));
    front(x, 4.883, 0.799, 7.707, 0.036, C(0xffc4a1, 4));
    for (let j = 0; j < 4; j++)
      front(x, 4.913 + 0.037 * j, 0.749 - j * 0.072, 7.61, 0.028, j % 2 ? C(0x9a8193) : C(0x705a74));
    for (let n of [-2.665, 2.665]) {
      front(x + n, 3.193, 0.762, 1.363, 0.2, coal);
      for (let f of [-1, 1]) {
        const b = x + n + 0.411 * f;
        circle(b, 3.29, 0.775, 0.137, 0.143, soot);
        circle(b, 3.29, 0.781, 0.078, 0.075, coal);
        rod(b, 3.272, 0.79, b - f * 0.386, 3.341, 0.79, 0.052, iron);
      }
    }
    for (let n of [-2, 2]) {
      let a = x + n * 1.51;
      for (let j = 0; j < 6; j++)
        front(a + j * 0.05, 3.762, 0.871, 0.026, j === 2 ? 0.068 : 0.051, C(0xe9aa94));
    }
  }
  function viaduct() {
    for (let i = -5; i < 6; i++) {
      let a = i * 6.6 + 0.52;
      for (let k = 0; k < 4; k++) front(a, 0.43 + k * 0.447, 0.939, 0.707, 0.012, shadow);
      if (i % 2 === 0) {
        for (let k = 0; k < 4; k++) {
          block(a, 5.739 + k * 0.085, -0.73, 0.135, 0.048, 0.16, coal);
        }
        rod(a, 5.234, -1.032, a + 0.72, 6.101, -1.032, 0.032, coal);
        rod(a + 0.72, 6.101, -1.032, a, 6.101, -1.032, 0.021, coal);
        block(a, 6.1, -1, 0.068, 0.399, 0.068, coal);
      }
      for (let k = 0; k < 12; k++) {
        const x = a + 0.55 * k;
        front(x, 2.734, 1.16, 0.51, 0.114, tint(soot, rand(0.93, 1.28)));
        if (k % 3 === 1) front(x, 2.876, 1.173, 0.082, 0.04, amber);
        rod(x, 2.62, 1.23, x, 2.724, 1.23, 0.025, coal);
      }
    }
    for (const y of [2.605, 2.655, 2.924, 3.03]) front(0, y, 1.224, 125, 0.032, y > 3 ? iron : coal);
  }
  function bank() {
    coconut(-11.67, 0, 6.15, 8.53);
    coconut(5.12, 0, 7.51, 6.46);
    for (const s of [-1, 1])
      for (let i = 0; i < 115; i++) {
        const x = s < 0 ? rand(-12, -7.78) : rand(-0.098, 4.4);
        const z = rand(7.74, 9.57),
          y = rand(2.1, 3.19);
        const a = rand(-0.7, 0.7);
        const leaf = C(choose([0x101029, 0x17142d, 0x231738]), 5);
        tri([x - 0.052, y - 1.8, z], [x + 0.05, y - 1.8, z], [x + a, y, z + rand(-0.4, 0.4)], leaf);
        rod(x, y - 1, z, x + a * 1.28, y - 0.09, z, 0.021, leaf);
      }
  }
  function shore() {
    // Set some windows and flowering treetops between the towers and the overhead wire.
    for (let k = 0; k < 29; k++) {
      const x = -14.8 + k * 0.979,
        z = -22.1 + rand(-0.42, 0.42);
      const h = 3.39 + 0.58 * sin(x * 0.7) + rand(-0.46, 0.67);
      let c = C(choose([0x654560, 0x3c374e, 0x503453, 0x372947]));
      block(x, 0, z, 0.995, h, 1.41, c);
      front(x, h, z + 0.717, 1.03, 0.057, soot);
      block(x - 0.045, h, z, 0.36, 0.11, 0.82, shadow);
      for (let n = 0; n < 4; n++)
        for (let j = 0; j < 3; j++)
          front(
            x - 0.373 + 0.25 * n,
            h - 0.375 - j * 0.43,
            z + 0.73,
            0.16,
            0.22,
            random() < 0.17 ? C(0xff9a54, 1) : shadow,
          );
    }
    for (let k = 0; k < 23; k++) {
      const x = -12.11 + k * 1.163,
        z = -13.7 + rand(-0.59, 0.49),
        y = 3.3 + 0.36 * sin(k * 2.1);
      for (let i = 0; i < 22; i++) {
        const dx = rand(-0.78, 0.78),
          size = rand(0.091, 0.334);
        circle(
          x + dx,
          y + rand(-0.37, 0.28) - dx * dx * 0.61,
          z + rand(-0.19, 0.13),
          size * 1.4,
          size,
          C(choose([0x251d37, 0x241932, 0x382340, 0x423049])),
          7,
        );
      }
    }
    for (let x of [-5.98, -5.25, 3.91, 5.09, 8.6, 12.2]) coconut(x, 0.74, -12, rand(3.78, 4.62));
  }

  for (let k = 0; k < 4; k++) {
    let z = -126 + 24 * k,
      last = 0;
    for (let x = -190; x < 202; x += 2.2) {
      let h =
        (Math.sin(x * 0.094 + k * 1.56) +
          Math.sin(x * 0.224 - k) * 0.46 +
          Math.sin(x * 0.052 + 1.94) * 0.54) *
          3 +
        rand(0.12, 1.27) +
        14 -
        k * 3;
      quad(
        [x, 0, z],
        [x + 2.2, 0, z],
        [x + 2.2, h, z],
        [x, last, z],
        C([0x594773, 0x554570, 0x39335d, 0x302947][k]),
      );
      last = h;
    }
  }
  const windowCol = () => {
    let k = random();
    return k < 0.18
      ? choose([amber, white, C(0xff904d, 1), C(0xfee5bc, 1)])
      : k < 0.46
        ? C(0x32283f, 2)
        : choose([C(0x25243f), C(0x282440), C(0x565070)]);
  };
  function tower(x, z, w, h, l, detail) {
    if (detailed && detail) return residence(x, z, w, h, l);
    const base = choose([0x38345c, 0x4b4365, 0x645171, 0x393956, 0x524566, 0x615074]);
    let col = C(base);
    block(x, 0, z, w, h, l, col);
    if (random() < 0.75) block(x + 0.1, h, z, w * 0.57, h * 0.046, l * 0.7, tint(col, 0.83));
    if (h > 7 && random() < 0.68) {
      let ax = x + w * 0.17;
      block(ax, h, z, 0.07, 1.5, 0.07, deep);
      front(ax, h + 1.47, z + 0.03, 0.125, 0.135, red);
      block(x - w * 0.24, h, z, w * 0.25, 0.54, l * 0.37, ink);
    }
    let z1 = z + l * 0.5 + 0.015,
      x1 = x - w * 0.5 - 0.012;
    let gap = detail ? 0.84 : 1.2,
      n = Math.max(2, Math.floor(w / 0.53)),
      m = Math.max(2, Math.floor(l / 0.58));
    for (let j = h - 0.66; j > 0.35; j -= gap) {
      if (detail && h > 4) {
        front(x, j - 0.1, z1, w + 0.07, 0.08, tint(col, 1.3));
        side(x1, j - 0.1, z, l + 0.03, 0.08, col);
      }
      for (let i = 0; i < n; i++)
        if (detail || random() < 0.25)
          front(x - w * 0.5 + ((i + 0.5) * w) / n, j, z1, (w / n) * 0.47, 0.3, windowCol());
      if (detail)
        for (let i = 0; i < m; i++)
          side(x1, j, z - l * 0.5 + ((i + 0.5) * l) / m, (l / m) * 0.53, 0.32, windowCol());
    }
    if (detail && h > 6) {
      block(x - 0.05 * w, 0, z1, w * 0.09, h + 0.1, 0.08, tint(col, 0.75));
      if (random() > 0.55) block(x - 0.22 * w, 0, z1, 0.035, h, 0.032, amber);
    }
  }
  for (let x = -74; x < 117; ) {
    let z = rand(-50, -38),
      w = rand(1.4, 4.6),
      h = rand(3, 13);
    if (x > -4 && x < 15) h *= 0.49;
    tower(x, z, w, h, rand(2, 4), false);
    x += w + rand(0.12, 0.8);
  }
  for (let x = -66; x < 98; ) {
    let w = rand(1.3, 4.2),
      z = rand(-32, -23),
      h = rand(3, 14);
    if (x > -10 && x < 11) h *= 0.35;
    tower(x, z, w, h, rand(2.2, 3.6), false);
    x += w + 0.31;
  }
  for (let [x, z, w, h, l] of [
    [-17, -11, 3, 13, 3],
    [-12, -13, 2.4, 9, 3],
    [-9.8, -16, 2, 7, 2.5],
    [10, -16, 2.6, 6, 3],
    [14, -16, 3.5, 10.5, 3],
    [17.9, -17, 3, 13.6, 3.8],
    [20.9, -13, 2.8, 10.2, 2.9],
    [23.5, -14, 2.1, 15.7, 3],
    [26, -15, 2.4, 11.2, 3],
    [29, -15, 2, 8, 3],
    [31, -16, 3.1, 10.8, 3],
  ])
    tower(x, z, w, h, l, true);
  block(0, 0, -21, 250, 0.72, 5, ink);
  for (let x = -70; x < 90; x += rand(1.2, 2.8)) {
    if (x < -7 || x > 11) tower(x, -19, 2.1, rand(0.75, 3.8), 2.6, false);
    front(x, 0.83, -17.9, 0.117, 0.096, choose([amber, amber, white]));
  }
  function palm(x, y, z, h) {
    if (detailed) return coconut(x, y, z, h);
    let bend = rand(-0.14, 0.14) * h;
    let col = C(0x101127, 5);
    for (let i = 0; i < 7; i++) {
      let t = i / 7,
        u = t + 1 / 7;
      rod(x + bend * t * t, y + t * h, z, x + bend * u * u, y + u * h, z, h * (0.036 - t * 0.018), deep);
    }
    for (let k = 0; k < 14; k++) {
      let angle = k * 2.3999,
        dx = Math.cos(angle) * h * rand(0.29, 0.44),
        dz = Math.sin(angle) * h * 0.31,
        dy = h * rand(-0.27, 0.08);
      const frond = (t, d) => [
        x + bend + dx * t - dz * d,
        y + h + Math.sin(t * Math.PI) * h * 0.095 + dy * t - Math.abs(d) * h * 0.12,
        z + dz * t + dx * d,
      ];
      for (let i = 0; i < 8; i++) {
        let t = i / 8,
          w = Math.sin(t * Math.PI) * 0.18;
        quad(frond(t, -w), frond(t, w), frond(t + 0.125, w * 0.86), frond(t + 0.125, -w * 0.86), col);
        for (let sign of [-1, 1])
          tri(frond(t, 0), frond(t + 0.114, 0), frond(t + 0.16, (w + 0.12) * sign), col);
      }
    }
  }
  for (let side of [-1, 1]) {
    const edge = side < 0 ? -6.5 : 9.5;
    block(edge + side * 40, 0, -13.9, 80, 0.89, 6, deep);
    for (let i = 0; i < 15; i++) {
      let x = edge + side * i * 1.74;
      block(x, 0.85, -10.92, 0.048, 0.52, 0.04, ink);
      front(x, 1.33, -10.84, 0.117, 0.093, amber);
      if (i % 2 === 0) palm(x, 0.87, -11.52, rand(2.2, 4.2));
    }
  }
  for (let x = -49; x < 67; x += rand(0.4, 1.2)) {
    let y = 0.61 + Math.sin(x * 0.63) * 0.13,
      z = -18.12 + rand(-0.12, 0.14);
    if (x < -7 || x > 11) {
      z = -11 + rand(0.28, 0.64);
      y = 0.87;
    }
    let h = rand(0.24, 1.03);
    for (let k = 0; k < 4; k++) {
      let v = x + rand(-0.52, 0.52);
      let col = choose([C(0x24243f), C(0x332a4c), C(0x422d49), ink]);
      let w = rand(0.17, 0.55);
      let a = [v - w, y, z],
        b = [v - w * 0.94, y + h * 0.67, z],
        c = [v + w * 0.25, y + h, z],
        d = [v + w, y + h * 0.69, z],
        e = [v + w, y, z];
      quad(a, b, c, e, col);
      tri(c, d, e, tint(col, 0.68));
      tri(b, [v, y + h * 1.16, z], c, tint(col, 1.08));
    }
  }
  for (let [x, z, h] of [
    [-5, -17.2, 3.4],
    [-4.1, -17.7, 2.5],
    [7, -17.7, 3.1],
    [7.8, -17.1, 2.7],
    [9, -17.1, 4.6],
  ])
    palm(x, 0, z, h);
  if (detailed) shore();
  const land = finish(1);
  for (let [x, z, h] of [
    [-11.72, 6.5, 8.55],
    [-12.7, 5, 6.75],
    [4.4, 7.7, 6.27],
    [5.18, 7, 5.6],
  ])
    palm(x, 0, z, h);
  if (detailed) bank();
  const fore = finish(4);
  const concrete = C(0x39354b),
    sleeper = C(0x2e293d),
    steel = C(0x584a61);
  block(0, 2.68, 0, 270, 0.3, 2.18, sleeper);
  block(0, 2.94, 0, 270, 0.12, 2.34, steel);
  for (let f of [-1, 1]) {
    block(0, 3.09, 0.5 * f, 270, 0.09, 0.075, ink);
    block(0, 3.18, 0.5 * f, 270, 0.022, 0.072, steel);
    block(0, 3.07, 1.12 * f, 270, 0.078, 0.07, ink);
  }
  for (let i = -17; i <= 17; i++) {
    let x = i * 6.6 + 0.52;
    block(x, 0.002, 0, 0.7, 2.75, 1.86, concrete);
    block(x, 2.28, 0, 1.38, 0.41, 2.03, concrete);
    block(x, 0.023, 0, 1, 0.27, 2.22, ink);
    for (let f of [-1, 1]) rod(x + f * 0.2, 1.93, 0.97, x + f * 0.95, 2.64, 0.97, 0.18, concrete);
    if (i % 2 === 0) {
      block(x, 3, -1.04, 0.088, 3.27, 0.092, ink);
      rod(x, 6.13, -1.04, x, 6.13, 0.55, 0.075, ink);
      rod(x, 5.57, -1, x, 6.12, 0.32, 0.052, ink);
      block(x, 5.67, 0, 0.05, 0.5, 0.05, ink);
      for (let j = 0; j < 5; j++) {
        let t = j / 5,
          u = t + 0.2;
        rod(
          x + t * 13.2,
          6.14 - 0.31 * Math.sin(t * Math.PI),
          0,
          x + u * 13.2,
          6.14 - 0.31 * Math.sin(u * Math.PI),
          0,
          0.021,
          ink,
        );
        rod(x + t * 13.2, 5.74, 0, x + t * 13.2, 6.14 - 0.31 * Math.sin(t * Math.PI), 0, 0.012, ink);
      }
    }
  }
  block(0, 2.74, 1.115, 236, 0.04, 0.069, ink);
  block(0, 2.81, 1.115, 236, 0.033, 0.069, ink);
  for (let x = -85; x < 94; x += 1.32) {
    block(x, 2.68, 1.12, 0.063, 0.32, 0.064, ink);
    front(x, 2.96, 1.161, 0.074, 0.059, amber);
  }
  block(0, 5.73, 0, 238, 0.023, 0.018, ink);
  for (let x = -90; x < 95; x += 0.43) {
    block(x, 3.058, 0, 0.13, 0.039, 1.67, sleeper);
  }
  if (detailed) viaduct();
  const bridge = finish(2);
  block(17.98, 10.252, -15.029, 1.086, 0.677, 0.056, deep);
  front(17.98, 10.298, -14.998, 0.974, 0.574, white);
  block(17.98, 10.225, -14.982, 1.147, 0.067, 0.106, steel);
  const doorway = finish(6);
  const carriage = C(0xbab0bb, 4),
    metal = C(0x72667d),
    stripe = C(0x8b235d, 4),
    yellow = C(0xffb52b, 4),
    glass = C(0x262945);
  for (let i = 0; i < 7; i++) {
    let x = 3.92 + i * 7.99;
    if (detailed) coach(x);
    block(x, 3.44, 0, 7.81, 1.44, 1.67, carriage);
    block(x, 3.19, 0, 7.43, 0.31, 1.29, ink);
    for (let xx of [-2.65, 2.65]) block(x + xx, 3.16, 0, 1.26, 0.33, 1.48, deep);
    block(x, 3.61, 0, 7.84, 0.33, 1.69, stripe);
    block(x, 4.66, 0, 7.83, 0.068, 1.69, stripe);
    block(x, 4.87, 0, 7.69, 0.115, 1.49, metal);
    block(x, 4.98, 0, 5.1, 0.12, 1.04, steel);
    for (let j = 0; j < 12; j++) block(x - 2.2 + j * 0.4, 5.1, 0, 0.061, 0.021, 0.86, ink);
    if (i < 6) block(x + 4, 3.53, 0, 0.29, 1.21, 1.18, deep);
    for (let j = 0; j < 13; j++) {
      let xx = x + (j - 6) * 0.565;
      if (detailed) {
        passengerWindow(xx, i, j);
        continue;
      }
      if (j === 2 || j === 6 || j === 10) {
        block(xx, 3.47, 0, 0.59, 1.16, 1.71, metal);
        front(xx, 3.58, 0.86, 0.51, 0.98, deep);
        front(xx, 3.76, 0.865, 0.41, 0.73, choose([white, amber]));
        front(xx, 3.57, 0.872, 0.028, 1.04, metal);
      } else {
        front(xx, 4.025, 0.849, 0.495, 0.532, glass);
        front(xx, 4.075, 0.855, 0.421, 0.425, choose([white, white, amber, C(0xe9934d, 1)]));
        front(xx, 4.16, 0.862, 0.42, 0.024, ink);
        if (random() > 0.45) {
          front(xx - 0.055, 4.08, 0.867, 0.127, 0.18, ink);
          front(xx - 0.05, 4.24, 0.869, 0.089, 0.09, ink);
        }
      }
    }
    if (i % 2 === 0) {
      rod(x - 0.38, 5.08, 0, x + 0.17, 5.405, 0, 0.047, ink);
      rod(x + 0.17, 5.405, 0, x - 0.22, 5.72, 0, 0.036, ink);
      block(x - 0.22, 5.68, 0, 0.081, 0.044, 0.9, ink);
    }
  }
  block(0.04, 3.42, 0, 0.23, 1.41, 1.685, yellow);
  block(-0.051, 3.47, 0, 0.06, 0.15, 1.74, deep);
  for (let f of [-1, 1]) {
    side(-0.087, 4.012, f * 0.392, 0.682, 0.56, glass);
    side(-0.092, 4.13, f * 0.392, 0.58, 0.35, C(0x584359));
    side(-0.094, 4.35, f * 0.392, 0.58, 0.071, white);
    block(-0.099, 3.816, f * 0.565, 0.05, 0.132, 0.19, white);
    block(-0.104, 3.595, f * 0.462, 0.1, 0.12, 0.16, ink);
  }
  for (let f of [-1, 1]) {
    side(-0.096, 4.09, f * 0.395, 0.604, 0.385, C(0x4b4054));
    side(-0.098, 4.358, f * 0.39, 0.578, 0.083, C(0xec9b62, 1));
    for (let j = 0; j < 4; j++) side(-0.119, 3.6 + 0.046 * j, f * 0.1, 0.201, 0.021, ink);
    block(-0.104, 3.974, f * 0.396, 0.024, 0.018, 0.642, deep);
    block(0.18, 4.79, f * 0.84, 0.16, 0.09, 0.04, amber);
  }
  block(-0.097, 3.98, 0, 0.036, 0.085, 1.595, ink);
  block(-0.109, 3.54, 0, 0.023, 0.045, 1.642, stripe);
  block(-0.107, 4.831, 0, 0.06, 0.05, 1.727, steel);
  side(-0.093, 4.615, 0, 0.91, 0.16, ink);
  side(-0.094, 4.65, 0, 0.71, 0.068, amber);
  block(-0.11, 3.41, 0, 0.28, 0.18, 0.38, ink);
  const cars = finish(3);
  if (detailed) {
    for (let i = 0; i < 11; i++) {
      const x = -4.68 + i * 0.934 + rand(-0.42, 0.35),
        z = rand(-15, -9);
      const y = 8.655 + 0.275 * Math.abs(i - 6) + rand(-0.35, 0.48);
      const w = rand(0.248, 0.403);
      for (const s of [-1, 1]) {
        const A = [x, y, z],
          B = [x + w * 0.4 * s, y + 0.047, z],
          D = [x + w * s, y - 0.034, z],
          E = [x + w * 0.34 * s, y - 0.048, z];
        pt(A, C(0x241e39, 7));
        pt(B, C(0x241e39, 7.21));
        pt(E, C(0x241e39, 7.21));
        pt(B, C(0x241e39, 7.21));
        pt(E, C(0x241e39, 7.21));
        pt(D, C(0x241e39, 7.54));
      }
    }
  } else {
    for (let i = 0; i < 8; i++) {
      let x = rand(-6, 9),
        y = rand(8.5, 11.6),
        z = rand(-12, -7);
      for (let f of [-1, 1])
        tri(
          [x, y, z],
          [x + 0.14 * f, y + 0.1, z - 0.05],
          [x + 0.34 * f, y + 0.12, z - 0.1],
          C(0x191735, 7.3),
        );
    }
  }
  const birds = finish(5);

  return { land, fore, bridge, doorway, cars, birds };
}
