// Head-local millimetres. The face points along -Z, with +X on the viewer's left.
export function buildPortrait({ C, q, ball, ovalRows, plus, mul, unit, cross, skin }) {
  const dark = C(0x15121d),
    hair = C(0x181625),
    wave = C(0x242032);
  const beard = C(0x241a25),
    shadow = C(0x8d4c3c),
    lips = C(0x9d5051);
  const turn = Math.PI * 2;

  // Horizontal sections from the chin to the crown. The last two columns
  // shape the bridge and width of the nose within the cheek surface.
  const rows = [
    [-262, 20, 23, -132],
    [-249, 76, 83, -111],
    [-220, 120, 131, -84],
    [-183, 156, 173, -54],
    [-150, 178, 199, -34],
    [-120, 192, 212, -23],
    [-105, 198, 216, -22, 16, 54],
    [-94, 201, 220, -20, 45, 65],
    [-83, 203, 222, -19, 53, 65],
    [-74, 204, 224, -18, 54, 62],
    [-60, 207, 227, -17, 44, 55],
    [-34, 210, 230, -15, 31, 47],
    [-6, 210, 229, -13, 18, 36],
    [19, 209, 225, -13, 11, 37],
    [54, 207, 231, -12, 4, 40],
    [95, 206, 227, -10],
    [155, 201, 220, -5],
    [220, 180, 197, 4],
    [273, 131, 137, 10],
    [303, 0, 0, 20],
  ];
  function section(y) {
    const i = Math.max(
      1,
      rows.findIndex((row) => row[0] >= y),
    );
    const a = rows[i - 1],
      b = rows[i];
    const t = (y - a[0]) / (b[0] - a[0]);
    const mix = (k, fallback = 0) => (a[k] ?? fallback) * (1 - t) + (b[k] ?? fallback) * t;
    return [mix(1), mix(2), mix(3), mix(4), mix(5, 45)];
  }
  function front(x, y, lift = 0) {
    const [w, d, z, ridge, width] = section(y);
    const profile = Math.sqrt(Math.max(0, 1 - (x / (w || 1)) ** 2));
    const bridge = ridge * Math.max(0, 1 - (x / width) ** 2) ** 2;
    const wing = Math.max(0, 1 - ((Math.abs(x) - 42) / 26) ** 2);
    const nose = bridge + 12 * wing * Math.max(0, 1 - ((y + 80) / 27) ** 2);
    return [x, y, z - d * profile - nose - lift];
  }
  // More facets at the centreline for the bridge, fewer across the back.
  const angles = [-180, -153, -130, -110, -90, -74, -61, -51, -42, -34, -27, -20, -15, -11, -7, -4, 0];
  angles.push(
    ...angles
      .slice(0, -1)
      .reverse()
      .map((a) => -a),
  );
  const skull = rows.map(([y, w, d, z]) =>
    angles.map((angle) => {
      const a = (angle * turn) / 360,
        x = w * Math.sin(a);
      return Math.abs(angle) <= 90 ? front(x, y) : [x, y, z - d * Math.cos(a)];
    }),
  );
  for (let j = 1; j < skull.length; j++) {
    for (let i = 1; i < angles.length; i++) {
      q(skull[j - 1][i - 1], skull[j - 1][i], skull[j][i], skull[j][i - 1], skin);
    }
  }

  // Tapered strips follow the actual curvature of the face. Each knot
  // specifies x, the two y edges and the height of the central ridge.
  function stroke(side, knots, color, lift = 4) {
    const points = knots.map(([x, top, bottom, height = 0]) => [
      front(side * x, top, lift),
      front(side * x, (top + bottom) / 2, lift + height),
      front(side * x, bottom, lift),
    ]);
    for (let i = 1; i < points.length; i++) {
      const [a, b, c] = points[i - 1],
        [d, e, f] = points[i];
      q(a, b, e, d, color);
      q(b, c, f, e, color);
    }
  }
  const eye = (hex) => C(hex, 10);
  function iris(x, y, rx, ry, lift, color) {
    const center = front(x, y, lift + 1);
    const point = (i) => front(x + rx * Math.cos((turn * i) / 16), y + ry * Math.sin((turn * i) / 16), lift);
    for (let i = 0; i < 16; i += 2) q(center, point(i), point(i + 1), point(i + 2), color);
  }
  for (const f of [-1, 1]) {
    ball(207 * f, -34, 4, 36, 69, 46, skin, 14, 10, -f * 0.15);
    ball(226 * f, -29, -16, 16, 43, 25, shadow);
    ball(223 * f, -49, -32, 11, 19, 12, skin);
    stroke(
      f,
      [
        [21, -96, -97],
        [30, -91, -99],
        [41, -89, -98],
        [51, -93, -95],
      ],
      C(0x562d2a),
      6,
    );

    stroke(
      f,
      [
        [42, 5, 4],
        [62, 1, -5],
        [90, -3, -11],
        [121, 0, -7],
        [145, 10, 8],
      ],
      shadow,
      2,
    );
    stroke(
      f,
      [
        [43, 7, 6],
        [63, 19, -1],
        [83, 25, -6],
        [103, 25, -6],
        [125, 21, -2],
        [146, 11, 10],
      ],
      eye(0xe7cbbb),
      5,
    );
    const x = f * 94 + 9;
    iris(x, 11, 21, 17, 9, eye(0x281923));
    iris(x, 11, 14, 14, 12, eye(0x130f1e));
    iris(x - 7, 16, 4, 4, 15, C(0xfff7e5, 11));
    stroke(
      f,
      [
        [41, 7, 5],
        [62, 24, 18],
        [82, 31, 23],
        [108, 31, 23],
        [130, 24, 18],
        [150, 10, 9],
      ],
      eye(0x2a1924),
      12,
    );
    stroke(
      f,
      [
        [51, 35, 34],
        [73, 46, 42],
        [101, 48, 46],
        [128, 40, 39],
      ],
      shadow,
      3,
    );
    stroke(
      f,
      [
        [43, 60, 55],
        [58, 74, 56, 3],
        [88, 82, 59, 5],
        [116, 81, 60, 4],
        [144, 73, 55, 2],
        [166, 52, 51],
      ],
      C(0x15121d, 12), // Independent brow movement during the close-up.
      7,
    );

    // Keep the beard narrow on the cheeks and fuller under the jaw.
    stroke(
      f,
      [
        [135, -185, -204],
        [151, -166, -186],
        [165, -142, -165],
        [177, -113, -143],
        [188, -76, -117],
        [198, -17, -96],
        [204, 29, -67],
        [207, 62, -36],
      ],
      beard,
      5,
    );
    stroke(
      f,
      [
        [0, -143, -151],
        [21, -141, -150],
        [44, -141, -149],
        [70, -134, -138],
      ],
      C(0x5c3036),
      5,
    );
    stroke(
      f,
      [
        [0, -151, -164, 3],
        [22, -150, -162, 3],
        [44, -148, -156],
        [68, -135, -139],
      ],
      lips,
      5,
    );
    stroke(
      f,
      [
        [0, -118, -140, 4],
        [18, -108, -141, 8],
        [33, -104, -138, 9],
        [51, -111, -134, 8],
        [73, -121, -136, 6],
        [91, -122, -146, 4],
        [104, -137, -156, 1],
        [109, -156, -159],
      ],
      dark,
      9,
    );
    stroke(
      f,
      [
        [0, -176, -225],
        [9, -175, -218],
        [16, -174, -196],
        [25, -173, -176],
      ],
      beard,
      5,
    );
  }
  ovalRows(
    [
      [-278, 0, 0, -143],
      [-272, 54, 51, -114],
      [-255, 86, 87, -106],
      [-231, 127, 130, -90],
      [-210, 145, 147, -73],
      [-176, 168, 148, -54],
      [-145, 187, 138, -41],
      [-111, 197, 128, -32],
      [-82, 204, 106, -22],
      [-25, 209, 75, -8],
    ],
    beard,
    26,
  );

  // Swept hair. Each lock is a curved solid with a tapered tip. The frames
  // travel along the strand so the silhouette holds up from behind as well.
  function lock(points, color, depth = 0.76) {
    let last;
    let across = [0, 0, 1];
    for (let i = 0; i <= (points.length - 1) * 3; i++) {
      const j = Math.min(points.length - 2, Math.floor(i / 3)),
        t = i / 3 - j;
      const a = points[j - 1] || points[j],
        b = points[j],
        c = points[j + 1],
        d = points[j + 2] || c;
      const tangent = [];
      const values = b.map((v, k) => {
        const r = c[k] - a[k],
          s = 2 * a[k] - 5 * v + 4 * c[k] - d[k],
          u = 3 * (v - c[k]) + d[k] - a[k];
        tangent.push(r + 2 * s * t + 3 * u * t * t);
        return v + 0.5 * t * (r + t * (s + t * u));
      });
      const direction = unit(tangent.slice(0, 3));
      const side = unit(cross(direction, across));
      across = unit(cross(side, direction));
      const center = values.slice(0, 3),
        radius = Math.max(0, values[3]);
      const ring = Array.from({ length: 9 }, (_, k) =>
        plus(
          center,
          plus(
            mul(side, radius * Math.cos((turn * k) / 9)),
            mul(across, radius * depth * Math.sin((turn * k) / 9)),
          ),
        ),
      );
      if (last) ring.forEach((p, k) => q(last[k], last[(k + 1) % 9], ring[(k + 1) % 9], p, color));
      last = ring;
    }
  }
  for (const f of [-1, 1]) {
    lock(
      [
        [193 * f, -57, -91, 8],
        [180 * f, -112, -100, 13],
        [169 * f, -159, -105, 10],
        [138 * f, -199, -119, 0],
      ],
      beard,
    );
    lock(
      [
        [193 * f, -98, -71, 5],
        [178 * f, -157, -77, 9],
        [153 * f, -195, -100, 0],
      ],
      dark,
    );
    lock(
      [
        [126 * f, -197, -145, 7],
        [79 * f, -241, -170, 11],
        [26 * f, -274, -151, 0],
      ],
      beard,
    );
    lock(
      [
        [58 * f, -233, -196, 7],
        [36 * f, -259, -187, 11],
        [18 * f, -279, -152, 0],
      ],
      beard,
    );
  }
  // Close cut at the nape, with a higher part and a long wave over the brow.
  ovalRows(
    [
      [-153, 47, 64, 70],
      [-131, 115, 94, 79],
      [-91, 160, 125, 88],
      [-34, 196, 155, 91],
      [23, 216, 182, 84],
      [97, 231, 205, 55],
      [164, 236, 235, 18],
      [228, 218, 228, 12],
      [276, 179, 175, 18],
      [314, 110, 113, 23],
      [325, 0, 0, 18],
    ],
    hair,
    24,
  );
  for (const f of [-1, 1]) {
    lock(
      [
        [167 * f, 200, -102, 46],
        [201 * f, 125, -72, 38],
        [207 * f, 69, -55, 23],
        [196 * f, -10, -72, 4],
      ],
      dark,
      1.9,
    );
    lock(
      [
        [132 * f, 229, 100, 60],
        [199 * f, 147, 115, 46],
        [183 * f, 34, 141, 25],
        [141 * f, -79, 145, 0],
      ],
      hair,
    );
    lock(
      [
        [133 * f, 292, 39, 37],
        [193 * f, 223, 78, 51],
        [212 * f, 135, 126, 21],
        [200 * f, 82, 129, 0],
      ],
      wave,
    );
  }
  lock(
    [
      [-152, 220, -101, 40],
      [-83, 310, -63, 70],
      [13, 317, -15, 65],
      [137, 277, 58, 49],
      [232, 161, 82, 0],
    ],
    hair,
    1.7,
  );
  lock(
    [
      [-125, 232, -140, 42],
      [-52, 310, -129, 75],
      [42, 277, -110, 78],
      [163, 251, -32, 67],
      [244, 172, 15, 0],
    ],
    dark,
    1.35,
  );
  lock(
    [
      [-91, 240, -157, 35],
      [14, 253, -188, 62],
      [122, 232, -157, 71],
      [213, 196, -100, 47],
      [264, 172, -119, 0],
    ],
    hair,
    1.23,
  );
  lock(
    [
      [-102, 220, -187, 22],
      [-24, 190, -225, 46],
      [79, 179, -227, 41],
      [177, 194, -182, 34],
      [269, 160, -121, 0],
    ],
    dark,
  );
  lock(
    [
      [-110, 207, -200, 9],
      [-30, 164, -242, 17],
      [31, 146, -251, 12],
      [110, 167, -239, 0],
    ],
    wave,
    0.67,
  );
  lock(
    [
      [-74, 248, -225, 15],
      [11, 258, -246, 21],
      [113, 248, -220, 24],
      [225, 214, -161, 0],
    ],
    wave,
  );
  lock(
    [
      [23, 280, -210, 22],
      [107, 290, -189, 19],
      [174, 304, -131, 0],
    ],
    hair,
  );
  lock(
    [
      [-70, 221, -145, 43],
      [-137, 271, -139, 46],
      [-193, 220, -140, 50],
      [-213, 139, -99, 37],
      [-248, 112, -79, 0],
    ],
    dark,
    1.3,
  );
  lock(
    [
      [-105, 267, -163, 21],
      [-157, 254, -188, 22],
      [-198, 184, -162, 16],
      [-246, 145, -135, 0],
    ],
    wave,
  );
  lock(
    [
      [-125, 209, -191, 14],
      [-113, 168, -215, 8],
      [-136, 114, -200, 0],
    ],
    dark,
  );
  lock(
    [
      [65, 182, -239, 12],
      [151, 161, -227, 14],
      [214, 174, -196, 0],
    ],
    hair,
  );
  lock(
    [
      [-83, 218, -206, 18],
      [-32, 179, -248, 13],
      [26, 143, -266, 7],
      [83, 146, -247, 0],
    ],
    hair,
  );
  lock(
    [
      [-75, 217, -219, 10],
      [-62, 166, -252, 10],
      [-31, 130, -267, 0],
    ],
    hair,
  );
  lock(
    [
      [-37, 322, -174, 21],
      [25, 300, -231, 21],
      [110, 282, -223, 14],
      [185, 335, -154, 0],
    ],
    dark,
  );
  lock(
    [
      [25, 274, -195, 32],
      [132, 281, -166, 40],
      [209, 241, -114, 26],
      [263, 235, -65, 0],
    ],
    dark,
  );
  lock(
    [
      [100, 225, -193, 15],
      [189, 233, -168, 19],
      [248, 193, -151, 7],
      [270, 153, -122, 0],
    ],
    wave,
  );
  lock(
    [
      [185, 213, -147, 23],
      [229, 177, -125, 12],
      [258, 133, -116, 0],
    ],
    dark,
  );
  lock(
    [
      [-167, 212, -143, 16],
      [-199, 156, -181, 14],
      [-228, 130, -170, 11],
      [-263, 137, -145, 0],
    ],
    dark,
  );
  lock(
    [
      [183, 196, 36, 25],
      [202, 85, 100, 25],
      [190, 9, 139, 7],
      [164, -30, 158, 0],
    ],
    dark,
  );
  lock(
    [
      [34, 320, -140, 25],
      [93, 318, -157, 17],
      [138, 347, -105, 0],
    ],
    hair,
  );
  lock(
    [
      [133, 288, -137, 25],
      [210, 236, -93, 36],
      [244, 195, -44, 21],
      [276, 161, -28, 0],
    ],
    hair,
  );
  lock(
    [
      [104, 179, -201, 22],
      [191, 179, -167, 24],
      [230, 193, -158, 10],
      [263, 179, -147, 0],
    ],
    dark,
  );
  lock(
    [
      [217, 181, -98, 22],
      [227, 146, -86, 24],
      [251, 115, -76, 0],
    ],
    dark,
  );
  lock(
    [
      [145, 228, 153, 37],
      [188, 164, 141, 36],
      [209, 98, 116, 20],
      [225, 49, 96, 0],
    ],
    hair,
  );
  lock(
    [
      [137, 211, 141, 29],
      [177, 144, 152, 35],
      [181, 78, 170, 20],
      [182, 6, 170, 0],
    ],
    dark,
  );
  lock(
    [
      [115, 209, 201, 33],
      [139, 137, 193, 44],
      [150, 38, 176, 23],
      [156, -45, 155, 0],
    ],
    hair,
  );
}
