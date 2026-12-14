import { lapStart, lapLength, trainStop, trainButton } from "./manifest.mjs";
// Draw each shot in a 720-unit high gate, with the optical centre at x=0.
// The live portfolio supplies the city plate. Near scenery moves independently.
export function createTrainFilm(canvas, skyline, bodyFont, titleFont) {
  const g = canvas.getContext("2d");
  const city = document.createElement("canvas");
  const { sin, cos, PI } = Math;
  const ink = "#1b132c",
    paper = "#fff2d9",
    peach = "#ffce8d",
    skin = "#b66b4d";
  const bound = (x) => Math.max(0, Math.min(1, x));
  function ease(a, b, v) {
    const x = bound((v - a) / (b - a));
    return x * x * (3 - 2 * x);
  }
  function at(x, y, s = 1, rotation = 0) {
    g.save();
    g.translate(x, y);
    g.rotate(rotation);
    g.scale(s, s);
  }
  const pop = () => g.restore();
  function fill(color) {
    g.fillStyle = color;
    g.fill();
  }
  function stroke(color, width) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
  }
  function rect(x, y, w, h, c, r = 0, line, weight = 1) {
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    if (c) fill(c);
    if (line) stroke(line, weight);
  }
  function oval(x, y, w, h, c, angle = 0, line, weight = 1) {
    g.beginPath();
    g.ellipse(x, y, w, h, angle, 0, 2 * PI);
    if (c) fill(c);
    if (line) stroke(line, weight);
  }
  function path(d, c, line, width = 1) {
    const shape = new Path2D(d);
    if (c) {
      g.fillStyle = c;
      g.fill(shape);
    }
    if (line) {
      g.strokeStyle = line;
      g.lineWidth = width;
      g.stroke(shape);
    }
  }
  function line(x, y, X, Y, color, width = 1) {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(X, Y);
    stroke(color, width);
  }
  function ramp(gradient, colors) {
    colors.forEach((c, i) => gradient.addColorStop(i / (colors.length - 1), c));
    return gradient;
  }
  const grad = (y, b, ...colors) => ramp(g.createLinearGradient(0, y, 0, b), colors);
  const side = (x, b, ...colors) => ramp(g.createLinearGradient(x, 0, b, 0), colors);
  function glow(x, y, r, c) {
    oval(x, y, r, r, ramp(g.createRadialGradient(x, y, 0, x, y, r), [c, "#ffb67400"]));
  }
  function label(text, x, y, size, color = paper, weight = 600, family = bodyFont, align = "center") {
    g.font = `${weight} ${size}px ${family}`;
    g.fillStyle = color;
    g.textAlign = align;
    g.textBaseline = "middle";
    g.fillText(text, x, y);
  }
  let W, t, speaking, quiet;
  function photo(x, y, w, h, drift = 0) {
    rect(x, y, w, h, grad(y, y + h, "#261c50", "#b46681", "#ffbb76", "#40294c"));
    if (!city.width) return;
    const scale = Math.max(w / city.width, h / city.height) * 1.14;
    drift = Math.max(-1, Math.min(1, drift));
    const sw = city.width * scale,
      sh = city.height * scale;
    g.save();
    rect(x, y, w, h);
    g.clip();
    g.drawImage(city, x + (w - sw) / 2 + drift * w * 0.067, y + (h - sh) / 2, sw, sh);
    pop();
  }
  function plant(x, y, s) {
    at(x, y, s);
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.38;
      line(0, 0, 34 * sin(a), -38 * cos(a), "#49534e", 2);
      oval(37 * sin(a), -46 * cos(a), 6, 16, i % 2 ? "#56776c" : "#314e54", a);
      oval(31 * sin(a), -29 * cos(a), 5, 11, "#65977c", a - 0.68);
    }
    path("M-21 -4H21L16 23H-15Z", side(-21, 17, "#683441", "#d16c52", "#fdaa72"), ink, 1.4);
    rect(-23, -6, 46, 7, "#e68b62", 2);
    pop();
  }
  function hand(gesture) {
    if (gesture === "wave") {
      const fingers = [
        [-14, -23, -20, -35],
        [-5, -26, -8, -44],
        [4, -26, 6, -42],
        [13, -23, 18, -35],
        [12, -8, 27, -17],
      ];
      for (const [x, y, X, Y] of fingers) line(x, y, X, Y, ink, 11);
      oval(0, -12, 19, 22, ink);
      for (const [x, y, X, Y] of fingers) line(x, y, X, Y, "#f8a16a", 8);
      oval(0, -12, 17, 20, "#f5a06c");
      path("M-7 -6Q-1 -17 10 -13", null, "#b4533e", 1.8);
    } else if (gesture === "salute") {
      line(-5, 0, 24, -20, ink, 22);
      line(-5, 0, 24, -20, "#f69b64", 18);
      line(2, 1, 25, -16, "#c5664c", 2);
    } else {
      oval(0, -4, 15, 15, "#e28256", 0, ink, 2);
      line(1, -9, 6, -38, ink, 13);
      line(1, -9, 6, -38, "#ffac73", 9);
      for (let i = 0; i < 3; i++) oval(-9 + 8 * i, -5 + i * 2, 5, 7, "#ef9560", 0.3, "#b25944", 0.9);
    }
  }
  // Neck, head, elbows, wrists, gaze and headphone cups have separate pivots.
  function karan(x, y, s, gesture = "rest", gaze = 0, phones = 1, lookDown = 0, step = 0) {
    at(x, y, s);
    const jump = quiet ? 0 : sin(t * 3) * 1.3;
    const seated = t >= lapStart && t < 27.8;
    for (const sign of [-1, 1]) {
      const foot = sign * 32 + sign * step * 31 + (seated ? 32 : 0);
      const lift = Math.max(0, sign * step) * 15;
      if (seated) {
        line(sign * 31, 163, foot, 182, ink, 55);
        line(sign * 31, 163, foot, 182, "#514d72", 49);
      }
      line(seated ? foot : sign * 31, seated ? 182 : 160, foot, 286 - lift, ink, 52);
      line(seated ? foot : sign * 31, seated ? 182 : 165, foot, 281 - lift, "#383552", 45);
      line(sign * 33 + 12, 187, foot + 12, 276 - lift, "#515072", 4);
      rect(foot - 26, 279 - lift, 59, 28, "#211931", 11);
      rect(foot - 26, 298 - lift, 60, 9, "#efdbbb", 4);
      line(foot + 7, 287 - lift, foot + 14, 284 - lift, paper, 3);
    }
    g.translate(0, jump);
    // The cream cotton tee from the desk, in the train's amber light.
    path(
      "M-38 58L-16 45H23L45 58Q62 62 64 91L67 169Q9 186 -66 169L-64 91Q-63 67 -38 58Z",
      side(-65, 68, "#9b7982", "#e6c9aa", "#fff0c9"),
      ink,
      3,
    );
    path("M-61 82Q-52 124 -29 136L-44 161L17 172L-64 168Z", "#6c476e62");
    path("M44 121L18 124L52 120L57 149L43 147Z", "#fff3d5ab");
    path("M-20 40L-24 58Q0 91 27 58L22 37Z", "#99533f", ink, 2.7);
    path("M-28 59Q0 98 31 58", null, "#b18977", 4);
    path("M-27 60Q0 94 31 59", null, paper, 2.1);
    path("M-53 160Q0 173 54 160", null, "#b89889", 2);
    function fist(x, y) {
      oval(x, y, 15, 19, "#df8156", 0.13, ink, 2);
      oval(x - 8, y - 5, 7, 10, "#f3995c", 0.4, "#a74e3a", 1.5);
      for (let i = 0; i < 3; i++) line(x - 5 + 7 * i, y + 8, x - 4 + 7 * i, y + 13, "#9e4939", 1.25);
    }
    // Left arm waves through the glass or snaps into a salute.
    function sleeve(ax, ay, bx, by, cx, cy) {
      const ux = ax + (bx - ax) * 0.68,
        uy = ay + (by - ay) * 0.68;
      line(ax, ay, bx, by, ink, 37);
      line(bx, by, cx, cy, ink, 33);
      line(ax, ay, bx, by, "#a65741", 31);
      line(bx, by, cx, cy, "#a65741", 28);
      line(ax, ay - 3, bx, by - 3, "#df8659", 22);
      line(bx, by - 3, cx, cy - 3, "#e49362", 21);
      line(ax, ay, ux, uy, ink, 45);
      line(ax, ay, ux, uy, "#ae8c87", 39);
      line(ax, ay - 3, ux, uy - 3, "#f7deb2", 32);
      at(ux, uy, 1, Math.atan2(by - ay, bx - ax));
      rect(-5, -20, 7, 40, "#fceacb", 3, "#c4a08c", 1.3);
      pop();
    }
    if (gesture === "wave" || gesture === "up") {
      const a = gesture === "up" ? 0.25 : sin(t * 11) * 0.32;
      const hx = -96 + sin(a) * 49,
        hy = 29 - cos(a) * 21;
      sleeve(-52, 83, -89, 96, hx, hy + 11);
      at(hx, hy, 1, a);
      hand(gesture);
      pop();
    } else if (gesture !== "salute") {
      sleeve(-48, 83, -73, 124, -60, 151);
      fist(-55, 170);
    }
    if (gesture === "point") {
      const wrist = W < 735 ? -8 : 32;
      sleeve(51, 84, 96, 69, 125, wrist + 6);
      at(131, wrist, 1, W < 735 ? 1.03 : 1.22);
      hand(gesture);
      pop();
    } else if (t > 11.77 && t < 13.29) {
      const reach = ease(11.77, 12.8, t),
        lift = Math.sin(reach * PI);
      sleeve(49, 84, 76, 116, 60 + 63 * reach, 125 - 37 * lift);
      fist(68 + 63 * reach, 145 - 37 * lift);
    } else {
      sleeve(49, 84, 71, 122, 61, 151);
      fist(56, 170);
    }
    const turn = gaze * 8,
      tilt = lookDown * 0.15;
    at(turn, lookDown * 13, 1, tilt + 0.035 * sin(t * 2.3));
    // Mirror the high part, sweeping forelock and tapered jaw of the 3D portrait.
    path(
      "M-53 10Q-69 -23 -58 -47L-68 -41Q-61 -68 -32 -74L-43 -84Q-26 -76 -15 -81Q11 -104 31 -78Q58 -77 59 -46Q60 -39 71 -42Q65 -31 57 -31L52 9Z",
      "#171424",
      "#ffba6a",
      2.2,
    );
    oval(-48, 6, 11, 15, skin, -0.24, ink, 2);
    oval(48, 6, 11, 15, "#eea26a", 0.24, ink, 2);
    path(
      "M-49 -22Q-46 -62 15 -60Q44 -57 48 -27L46 11Q41 38 18 52Q0 62 -18 52Q-42 37 -46 10Z",
      side(-48, 48, "#91483d", "#cb7951", "#ffb572"),
      ink,
      2.3,
    );
    path("M-48 -28Q-27 -19 2 -29Q14 -32 26 -47L38 -38L47 -12L46 -57L-38 -58Z", "#7a3b3e59");
    path(
      "M-51 -4L-57 -39Q-51 -67 -31 -68Q-3 -72 11 -84Q29 -88 32 -69Q53 -76 58 -40L65 -42Q61 -32 54 -32L48 0L41 -31L28 -50Q26 -39 11 -31L15 -39Q-3 -24 -36 -33L-44 -19L-46 1Z",
      "#191424",
    );
    path(
      "M-57 -51Q-43 -71 -21 -71Q-32 -72 -36 -79Q-21 -72 -6 -78Q20 -99 28 -71Q14 -83 -5 -66Q-24 -53 -57 -51",
      "#35263e",
    );
    path("M-49 -38Q-18 -43 18 -64Q2 -44 -24 -42L-16 -39Z", "#43304b");
    path("M-31 -70Q4 -70 12 -86Q-7 -73 -31 -70M34 -67Q50 -67 57 -45Q45 -60 34 -67", "#785064");
    path("M-47 -1L-39 19Q-28 45 -6 46Q31 51 47 1Q46 37 16 56Q-2 64 -20 55Q-45 36 -47 -1Z", "#281a28");
    g.translate(turn * 0.5, lookDown * 4);
    const blink = !quiet && t % 3.47 > 3.34;
    const worry = gesture === "point" || t > 52 || (t > 18 && t < 31);
    for (const i of [-1, 1]) {
      at(i * 21, -17, 1, worry ? i * 0.25 : i * 0.045);
      path("M-13 1Q-8 -8 6 -5Q12 -4 14 1Q3 -2 -12 2Z", "#211523");
      pop();
      const ex = i * 21;
      if (blink) {
        path(`M${ex - 11} -2q12 6 22 0`, null, ink, 2.6);
      } else {
        at(ex, -3);
        const eye = "M-13 1Q-2 -11 13 1Q4 9 -13 1Z";
        path(eye, "#ffebd5");
        g.save();
        g.clip(new Path2D(eye));
        const pupil = gaze * 4 - i * 0.8;
        oval(pupil, lookDown * 3, 6, 6.8, "#29172a");
        oval(pupil, lookDown * 3, 4, 4.8, "#171224");
        oval(pupil + 1.7, lookDown * 3 - 1.8, 1.45, 1.45, "#fffde7");
        pop();
        path("M-13 1Q-2 -11 13 1", null, "#351c2b", 2);
        path("M-10 -6Q-1 -13 9 -7", null, "#723535", 1);
        pop();
      }
    }
    const nose = gaze * 4;
    at(nose, 0);
    path("M-1 -3L-5 11L-9 14Q0 20 8 14L3 12Z", "#b35e46");
    path("M1 1L6 13L0 15Z", "#f1a56c");
    path("M-10 15L-6 14L-3 16M5 16L8 14L10 15", null, "#67313a", 1.3);
    pop();
    path("M-25 30Q-23 23 -15 23Q-7 16 0 20Q7 16 16 23Q23 23 25 30Q17 27 8 26L0 28L-10 26Z", "#261827");
    if (speaking) {
      const open = 1.9 + speaking * 5.3;
      oval(1, 32.5, 10, open, "#261627");
      oval(1, 30, 8, 1.6, "#fff2d5");
      oval(2, 32 + open * 0.58, 5, 1.55, "#d8635f");
    } else {
      path(worry ? "M-11 33Q0 27 12 33" : "M-12 29Q0 36 14 28", null, "#622d37", 2.1);
      if (!worry) path("M-6 34Q0 37 7 33", null, "#ea9477", 1.8);
    }
    path("M-6 39L6 39L2 47L-2 47Z", "#291b27");
    pop();
    const drop = phones * 65;
    if (phones < 1) path("M-62 -1 Q-63 -87 -5 -85 Q54 -90 62 -1", null, "#615182", 8);
    if (phones > 0.25) path("M-46 63Q0 108 49 63", null, "#322749", 10);
    for (const i of [-1, 1]) {
      at((57 - 16 * phones) * i, 4 + drop, 1, i * (0.11 - 0.57 * phones));
      rect(-13, -21, 26, 42, "#221935", 11, ink, 3);
      rect(-10, -18, 21, 35, side(-10, 11, "#54769b", "#80e0f2", "#a4e8fe"), 10);
      rect(-6, -11, 12, 22, "#35334d", 7);
      for (const x of [-3, 0, 3]) line(x, -5, x, 5, "#95e7ff", 1.2);
      pop();
    }
    if (gesture === "salute") {
      sleeve(-49, 81, -106, 43, -70, -4);
      at(-69, -5);
      hand("salute");
      pop();
    }
    pop();
  }

  // A cream and plum local, with warm tungsten light behind the glass.
  function carriage(zoom, y, offset, platform = false) {
    at(offset, y, zoom, -0.024);
    const span = W / zoom + 1600;
    rect(-span, -187, span * 2, 446, grad(-187, 259, "#fae4cc", "#e7bfad", "#bc94a3", "#765579"), 12);
    rect(-span, -182, span * 2, 19, "#755274");
    rect(-span, -172, span * 2, 5, "#fbe1c4");
    rect(-span, -152, span * 2, 12, "#972652");
    rect(-span, 116, span * 2, 82, grad(118, 195, "#c7396a", "#8f1d55", "#671847"));
    rect(-span, 198, span * 2, 24, "#c9949e");
    rect(-span, 218, span * 2, 44, "#3d2a48");
    rect(-span, 226, span * 2, 4, "#765374");
    rect(-span, 260, span * 2, 140, "#19152d");
    for (let j = -Math.ceil(span / 342); j <= Math.ceil(span / 342); j++) {
      const x = 342 * j;
      if (platform && j === 0) continue;
      if (Math.abs(j) % 4 === 2) {
        at(x, 0);
        doors(0);
        pop();
        continue;
      }
      rect(x - 150, -120, 300, 232, "#613e54", 19, "#ffeac4", 3);
      rect(x - 145, -116, 290, 222, "#21182d", 15);
      g.save();
      rect(x - 137, -107, 274, 202, grad(-105, 94, "#da7057", "#ffd88c", "#ec894e"), 10);
      g.clip();
      rect(x - 138, -97, 276, 13, "#fff4c0");
      rect(x - 138, -80, 276, 6, "#a45446");
      for (let k = -2; k <= 2; k++) {
        const a = x + 54 * k;
        line(a, -78, a - 4, -50, "#85444a", 4);
        oval(a - 5, -44, 8, 9, null, 0, "#b1644d", 4);
      }
      if (!j) {
        glow(0, -27, 151, "#fffabdce");
        karan(13, -24, 0.89, t > 2.42 && t < 3.95 ? "up" : "wave", 0, 1, t > 2.42 && t < 3.95 ? -0.48 : 0);
        for (const when of [0.26, 0.55]) {
          const age = t - when;
          if (age >= 0 && age < 0.36)
            oval(
              -84,
              -38,
              16 + age * 108,
              16 + age * 108,
              null,
              0,
              "rgba(255,250,220," + (0.86 - age * 2.38) + ")",
              2.7,
            );
        }
      } else {
        for (let k = 0; k < 3; k++) {
          const xx = x + (k - 1) * 89 + 7 * cos(j * 2 + k),
            yy = 10 + sin(j * 13 + k * 7) * 17;
          const c = k % 2 ? "#643852" : "#402744";
          oval(xx, yy, 31, 39, c);
          rect(xx - 47, yy + 33, 94, 93, c, 34);
          if (k === (j > 0 ? 0 : 2)) oval(xx - 30, yy, 20, 23, c);
          if (k === 1 && j > 0) rect(xx - 30, yy - 36, 60, 93, c, 17);
        }
      }
      path("M" + (x + 69) + " -122l-87 235h38l91 -235Z", "#fff4ce1c");
      if (j) for (let a = 0; a < 3; a++) line(x - 140, 48 + a * 17, x + 140, 48 + a * 17, "#543344", 5);
      pop();
      for (let k = -1; k <= 1; k += 2)
        for (let i = -1; i <= 1; i++) oval(x + k * 161, i * 93, 2.8, 2.8, "#80546a");
      if (j) label("C R    •    1 1 0 8", x, 157, 18, "#ffe2bb");
    }
    pop();
  }
  function doors(open) {
    rect(-152, -128, 304, 365, grad(-128, 236, "#aa5a58", "#ffd893", "#f3b26b", "#735061"), 8, ink, 8);
    rect(-140, 196, 280, 37, "#372843");
    for (const d of [-1, 1]) {
      const x = d * (76 + open * 130);
      rect(x - 75, -124, 150, 350, side(x - 75, x + 75, "#8d657b", "#e9c1a7", "#9e7890"), 3, "#38223b", 4);
      rect(x - 54, -96, 108, 188, grad(-96, 92, "#ffe7a7", "#efa16d"), 7, ink, 8);
      rect(x - 74, 114, 148, 77, "#981a51");
      line(x - d * 66, -117, x - d * 66, 215, "#41304a", 5);
    }
  }
  function passenger(poster) {
    // Keep the sun and upper storeys in shot as the camera catches the train.
    photo(-W / 2, -(poster ? 134 : 97), W, 720, poster ? 0 : sin(t * 0.76));
    const shade = poster
      ? grad(0, 288, "#17102eab", "#28143800")
      : grad(0, 280, "#17102ec2", "#28143887", "#28143800");
    rect(-W / 2, 0, W, 288, shade);
    const z = poster ? 1 : ease(0.1, 2.15, t);
    const size = Math.min(poster ? 0.92 : 0.99, W / 358) * (0.42 + 0.58 * z);
    const x = poster ? 0 : (1 - z) * W * 0.33 - 13 * sin(t * 1.5);
    const y = poster ? 389 : 446 + 56 * (1 - z) + 1.1 * sin(t * 22);
    carriage(size, y, x);
    if (!poster) {
      label("Karan Jadhav", 0, 126, Math.min(W * 0.152, 102), paper, 400, titleFont);
      g.save();
      g.shadowColor = "#241332";
      g.shadowBlur = 5;
      g.shadowOffsetY = 1;
      label(
        "Senior Software Engineer at Morningstar",
        0,
        Math.min(202, 157 + W * 0.063),
        Math.min(W * 0.039, 23),
      );
      pop();
    } else label("Karan Jadhav", 0, 126, Math.min(W * 0.152, 108), paper, 400, titleFont);
  }
  function bird(x, y, i, age) {
    const flight = bound((age - 1.78 - 0.09 * i) / 1.2);
    const flap = flight ? sin(age * 32 + i) : 0;
    at(x + flight * 235, y - flight * 192 + flap * 6, 1, -0.27 * flight);
    oval(0, 0, 15, 9, "#514264");
    oval(10, -8, 7, 8, "#22233c");
    path("M13 -9L23 -7L14 -5Z", "#ffb852");
    oval(11, -10, 1.4, 1.4, peach);
    path("M-5 1L-26 3L-25 6L-4 6Z", "#251931");
    at(-2, 0, 1, flight ? flap * 1.19 + 0.51 : 0);
    path("M9 0 Q-3 -14 -25 -5L-12 4Q3 10 9 0", "#8e7891");
    line(-13, -5, -6, 2, "#473056", 3);
    pop();
    pop();
  }
  function laundry(x, y, s, age) {
    const flap = sin(age * 5);
    at(x, y, s);
    path("M-136 -10 Q-9 9 137 -13", null, "#542741", 2.6);
    at(0, -1, 1, -0.07 + 0.048 * flap);
    // The cuff and hem lag behind the pegged shoulders.
    const bend = 14 + 9 * flap,
      tip = bend + 8 * sin(age * 5 - 1);
    path(
      "M-29 0L-15 0Q0 16 15 0L30 0L55 20L40 37L29 28 Q33 57 " +
        (tip + 29) +
        " 80 q-16 -6 -31 -1t-29 2 Q" +
        (bend - 26) +
        " 51 -28 27L-41 38L-58 17Z",
      side(-45, 46, "#e28a12", "#ffdb37", "#fff175"),
      "#ac562c",
      2.1,
    );
    path("M-29 27Q-2 39 " + (tip - 22) + " 80L" + (tip - 31) + " 80Z", "#e79512");
    path("M-19 3Q0 26 18 3", null, "#fff49c", 4);
    path("M21 15Q14 32 31 54L27 30Z", "#f6ba12");
    for (let i of [-1, 1]) rect(24 * i - 3, -7, 6, 15, "#be5440", 2);
    pop();
    pop();
  }
  function apartment(x, y, s, age, showBirds = true) {
    at(x, y, s);
    rect(-165, -530, 330, 1120, side(-165, 165, "#683e5b", "#bb696b", "#f3987d"));
    rect(165, -530, 67, 1120, "#67405b");
    for (let floor = -2; floor <= 2; floor++) {
      at(0, floor * 232);
      rect(-145, -99, 290, 209, grad(-99, 109, "#462846", "#8e465b", "#f6906b"));
      rect(-125, -74, 249, 168, "#462a48");
      for (let k = 0; k < 3; k++) {
        const x = -119 + k * 81;
        rect(
          x,
          -68,
          75,
          160,
          !floor ? grad(-70, 94, "#fff5b3", "#ffbd65", "#ec7144") : k === 1 ? "#fe9360" : "#62405b",
        );
        if (!floor) path("M" + x + " -68q28 54 14 159h-14Z", "#e6804955");
      }
      if (!floor) {
        glow(0, -8, 199, "#ffd85c91");
        plant(-99, 52, 0.84);
        plant(108, 52, 1.21);
        laundry(-4, -39, 1.04, age);
      }
      rect(-161, 94, 326, 24, "#a95c65");
      rect(-161, 96, 326, 4, "#fa9e79");
      rect(-148, 48, 296, 47, "#48234438");
      for (let k = -7; k <= 7; k++) line(21 * k, 48, 21 * k, 93, "#5c3353", 4);
      rect(-152, 45, 304, 7, "#431f40");
      rect(-152, 45, 304, 2, "#ffa16e");
      if (!floor && showBirds) {
        bird(65, 36, 0, age);
        bird(106, 35, 1, age);
      }
      pop();
    }
    pop();
  }
  function compartment(pass) {
    const age = t - lapStart - pass * lapLength;
    const narrow = W < 735;
    const bob = quiet ? 0 : 1.15 * sin(t * 18);
    const frameWidth = Math.min(W * 0.94, 1150);
    const actorX = -frameWidth * (narrow ? 0.235 : 0.29);
    const actorScale = Math.min(1.68, W / 307);
    const blockScale = Math.min(1.04, W / 585);
    const slide = pass === 2 ? Math.min(age, 2.45) : age;
    const location = frameWidth * (narrow ? 0.21 : 0.13) + (1.86 - slide) * frameWidth * 0.236;
    rect(-W / 2, 0, W, 720, grad(0, 720, "#191733", "#6a5069", "#35284a"));
    at(0, 145 + bob);
    rect(-frameWidth / 2 - 20, -19, frameWidth + 40, 375, "#2a1e3d", 39, "#d89986", 4);
    rect(-frameWidth / 2 - 8, -8, frameWidth + 16, 348, "#a17079", 28, "#2d1f37", 6);
    g.save();
    rect(-frameWidth / 2, 0, frameWidth, 332, null, 25);
    g.clip();
    photo(-frameWidth / 2, 0, frameWidth, 332, (age - 2) * 0.4);
    apartment(location, 153, blockScale, age);
    rect(-frameWidth / 2, 0, frameWidth, 332, grad(0, 328, "#42153675", "#99446508", "#3b173744"));
    for (let i = 0; i < (pass === 2 ? 1 : 2); i++) {
      const dx = frameWidth * ((age - lapLength * i) * 1.5);
      rect(dx - 94, -5, 188, 350, side(dx - 94, dx + 94, "#31243e", "#58405a", "#37253d"));
    }
    pop();
    for (let i = 1; i < 3; i++)
      line(-frameWidth / 2, 235 + i * 33, frameWidth / 2, 235 + i * 33, "#4a344e", 8);
    pop();
    // The grab loops swing around their individual mountings.
    rect(-W / 2, 0, W, 75, grad(0, 75, "#29203a", "#745366", "#281d37"));
    rect(-W / 2, 66, W, 13, grad(66, 79, "#ffdfae", "#885969", "#47334a"));
    for (let i = -7; i <= 7; i++) {
      at(i * 167 + 27, 74, 1, 0.094 * sin(t * 2.7 + i * 0.32));
      rect(-10, -10, 20, 55, side(-10, 9, "#59364c", "#eeaf7d", "#b97555"), 4);
      path("M-3 42L-23 73Q-28 83 -17 83H17Q28 83 23 73L3 42Z", null, "#2f2036", 12);
      path("M-3 42L-23 73Q-28 83 -17 83H17Q28 83 23 73L3 42Z", null, "#ebae75", 7);
      pop();
    }
    rect(-W / 2, 509, W, 36, grad(509, 545, "#ffba8d", "#603955"));
    for (let i = -8; i <= 8; i++)
      rect(200 * i - 99, 532, 198, 236, grad(532, 675, "#4974aa", "#2c4079", "#181b44"), 24, "#242041", 4);
    const landing = 1 - ease(0, 0.49, age);
    const y = (narrow ? 370 : 333) + bob - (pass === 0 ? 270 * landing : 0);
    const point = pass === 2 && age > 0.78 && age < 2.99;
    karan(
      actorX,
      y,
      actorScale,
      point ? "point" : "rest",
      pass === 2 && age > 3 ? 0 : 1,
      pass === 0 ? ease(0.32, 0.87, age) : 1,
    );
  }

  function littleTrain(x, y, scale, angle = 0) {
    at(x, y, scale, angle);
    rect(-39, -15, 78, 33, "#301b3d", 8);
    rect(-39, -16, 78, 27, grad(-16, 11, "#fcf1d9", "#e6b7a8"), 5, ink, 1.8);
    rect(-39, 1, 78, 7, "#b0215d");
    for (let k = -2; k <= 2; k++) {
      rect(k * 14 - 5, -11, 10, 10, "#4a2e45", 1.8);
      rect(k * 14 - 4, -10, 8, 7, "#ffbd58", 1.5);
    }
    for (const i of [-1, 1]) oval(23 * i, 13, 4, 4, "#422644");
    pop();
  }
  function monitor(x, y, s, home) {
    at(x, y, s);
    rect(-38, 132, 76, 98, side(-38, 38, "#211934", "#604865", "#302441"));
    rect(-106, 224, 212, 10, "#231a36", 3);
    rect(-243, -170, 486, 345, side(-244, 244, "#614363", "#272037", "#946076"), 20, "#100f24", 7);
    rect(-229, -156, 458, 303, "#11162a", 11);
    rect(-228, -156, 456, 29, "#292441", 8);
    for (let i = 0; i < 3; i++) oval(-209 + i * 14, -141, 4, 4, ["#ff8967", "#ffc965", "#94dca9"][i]);
    label("jadhav.dev", 0, -141, 14, "#f2d9e4");
    g.save();
    rect(-228, -125, 456, 178);
    g.clip();
    photo(-228, -125, 456, 178);
    rect(-228, -125, 456, 74, grad(-125, -51, "#1f113ccf", "#22102900"));
    label("Karan Jadhav", 0, -86, 49, paper, 400, titleFont);
    rect(-228, 32, 456, 10, "#2d1836");
    const r = home ? -38 : 255 - (((t - 6.2) * 153) % 560);
    for (let i = 0; i < 5; i++) {
      let cx = r + 66 * i;
      if (!home && cx > 288) cx -= 560;
      littleTrain(cx, 21, 0.817);
    }
    if (home) {
      rect(-172, 12, 5, 22, ink);
      rect(-207, -10, 76, 24, peach, 3);
      label("HOME", -169, 3, 15, ink);
    }
    pop();
    rect(115, 65, 99, 30, home ? "#253344" : "#543045", 14, home ? "#98efc7" : "#ffbf75", 1.5);
    label(home ? "Home" : "↻  Loop", 164, 81, 18, home ? "#98efc7" : "#ffce85");
    rect(-209, 72, 33, 30, "#9bcff5", 8);
    label(">_", -193, 85, 19, "#29203c");
    label("Codex", -165, 88, 24, "#e6eeff", 700, bodyFont, "left");
    label("AI coding assistant", -207, 120, 20, "#b7c1e0", 500, bodyFont, "left");
    for (let i = 0; i < 12; i++) {
      const amp = speaking || t < 11.8 ? 2 : 3 + 7 * Math.abs(sin(i * 1.43 + t * 12));
      line(133 + i * 6, 119 - amp, 133 + i * 6, 119 + amp, "#9eddf4", 3);
    }
    oval(216, 160, 3, 3, "#f7c784");
    pop();
  }
  function desk(home) {
    const narrow = W < 730;
    const scale = Math.min(narrow ? 0.79 : 1.1, W / (narrow ? 514 : 876));
    const x = narrow ? 0 : scale * 141;
    const y = narrow ? 242 : 326;
    const actorX = scale * (narrow ? -127 : -239);
    const seat = narrow ? 441 : 327;
    const actorSize = Math.min(narrow ? 1.15 : 1.69, scale * 1.53);
    const vanish = home ? 0 : ease(13, 13.33, t);
    const sit = home ? 1 - ease(46.25, 46.72, t) : 0;
    rect(-W / 2, 0, W, 720, grad(0, 720, "#100f2b", "#36203f", "#793e56"));
    const windowX = narrow ? W * 0.17 : -W * 0.5;
    rect(windowX - 15, 64, W * 0.45 + 30, 417, "#231630", 4);
    photo(windowX, 77, W * 0.45, 390);
    rect(windowX, 77, W * 0.45, 390, "#260e3868");
    for (let i = 0; i < 4; i++) rect(windowX + i * W * 0.15 - 5, 69, 10, 404, "#30192e");
    for (let i = 0; i < 7; i++) rect(windowX, 76 + 15 * i, W * 0.45, 9, "#43273e");
    rect(windowX - 20, 464, W * 0.45 + 40, 20, "#573148");
    for (let k = 0; k < 2; k++) {
      for (let i = 0; i < 15; i++) {
        const h = 66 + 28 * sin(i * 38 + 0.4);
        rect(
          x + 222 + i * 26,
          217 + k * 150 - h,
          24,
          h,
          ["#68385c", "#97515a", "#4d3962", "#7c4446"][i % 4],
          2,
        );
        rect(x + 222 + i * 26, 233 + k * 150 - h, 24, 5, "#eb9d7966");
      }
      rect(x + 217, 217 + k * 150, 420, 14, "#23142d");
    }
    const top = y + 227 * scale;
    rect(-W / 2, top, W, 720 - top, grad(top, 720, "#9f5256", "#e8875d", "#663048", "#251632"));
    for (let i = 0; i < 10; i++) rect(-W / 2, top + i * i * 4, W, 2, "#4d233854");
    const bulb = x + scale * 272;
    at(bulb, top);
    line(32, 4, 79, -179, ink, 12);
    line(79, -179, -1, -254, ink, 12);
    line(40, 3, 86, -181, "#cb7461", 4);
    line(86, -181, 3, -258, "#ffc176", 4);
    oval(74, -179, 13, 13, "#452742");
    oval(74, -179, 6, 6, "#ff9b74");
    path("M-45 -197L-215 8H69L13 -223Z", grad(-225, 22, "#ffd778b3", "#ff98461a"));
    at(-11, -232, 1, -0.48);
    path("M-50 25Q-32 -51 -3 -39Q30 -43 52 25Z", side(-50, 50, "#732c49", "#de5947", "#ffad5b"), ink, 3);
    oval(0, 24, 50, 9, "#ffe293");
    oval(0, 30, 16, 11, "#fffdd1");
    glow(0, 32, 170, "#ffb244ba");
    pop();
    pop();
    monitor(x, y, scale, home);
    const spin = vanish * (t - 13.28) * 5.2;
    at(actorX, seat, actorSize);
    g.scale(0.64 + 0.36 * cos(spin * 2), 1);
    rect(-109, -49, 218, 335, grad(-38, 256, "#614169", "#2d223e", "#100e22"), 52, ink, 7);
    rect(-95, -35, 190, 314, "#362841", 45, "#99627a", 2);
    pop();
    if (vanish < 1)
      karan(
        actorX,
        seat - 100 * sit - 126 * vanish,
        actorSize * (1 - vanish),
        "rest",
        home ? (t >= trainButton ? 0.46 : t > 49.8 && t < 52 ? 1 : 0) : 1,
        home ? 1 : 0,
        home ? ease(53.56, 53.93, t) : 0.27,
      );
    if (vanish > 0) {
      glow(actorX, seat - 50, 250 * sin(vanish * PI) + 1, "#ffdc8b");
      for (let i = 0; i < 21; i++) {
        const a = i * 2.4;
        const r = (t - 13) * 197;
        line(
          actorX + r * cos(a),
          seat + r * sin(a),
          actorX + (r + 13) * cos(a),
          seat + (r + 13) * sin(a),
          "#ffd085",
          3,
        );
      }
    }
    const edge = narrow ? 562 : Math.max(513, top + 19);
    rect(-W / 2, edge, W, 300, grad(edge, edge + 231, "#a15b62", "#643351", "#1b132e"));
    rect(-W / 2, edge, W, 5, "#ffc187");
    at(actorX + 89, edge + 42, Math.min(1, W / 730), -0.02);
    path("M-128 -30H127L159 29H-159Z", "#271832", ink, 3);
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 13; i++) {
        const enter = j === 2 && i === 12;
        rect(
          (i - 6) * (18 + j) - 8,
          j * 13 - 26 + (enter && Math.abs(t - 12.92) < 0.13 ? 4 : 0),
          16,
          10,
          enter ? "#ffad62" : i % 7 === 0 ? "#da7e80" : "#b8a0af",
          2,
        );
      }
    pop();
    plant(Math.min(W * 0.41, x + 355), edge - 13, 1.4);
    at(actorX - 129, edge - 15);
    oval(-31, 15, 21, 20, null, 0, "#d3765c", 7);
    rect(-33, -12, 66, 70, "#d37858", 11);
    oval(0, -9, 33, 7, "#ffd396");
    oval(0, -8, 26, 5, ink);
    label("</>", 0, 21, 20);
    pop();
  }
  function board(x, y, s) {
    at(x, y, s);
    for (const i of [-1, 1]) rect(66 * i - 4, 0, 8, 119, "#281e39");
    rect(-98, -41, 196, 88, "#37213a", 7, ink, 4);
    rect(-94, -42, 188, 79, grad(-42, 37, "#fff39a", "#ffa434"), 5, "#64353a", 3);
    rect(-87, -35, 174, 65, null, 3, "#552336", 2);
    label("HOME", 0, 1, 44, "#3b1833", 800);
    pop();
  }
  // Arc length parametrisation keeps each coach on both curves as it brakes.
  function route(built) {
    photo(-W / 2, 0, W, 720);
    rect(-W / 2, 0, W, 720, grad(0, 720, "#211834bf", "#24163999", "#120c2bf4"));
    const z = 1 + 1.35 * (1 - ease(31.5, 32.64, t));
    at(0, 263, z);
    const width = Math.min(W * 0.86, 980),
      height = Math.min(279, width * 0.595);
    const r = height / 2,
      straight = width - height,
      arc = PI * r;
    const length = 2 * (straight + arc);
    const coat = Math.min(1.02, width / 645);
    function onTrack(d) {
      d = ((d % length) + length) % length;
      if (d < straight) return [straight / 2 - d, r, PI];
      d -= straight;
      if (d < arc) return [-straight / 2 - r * sin(d / r), r * cos(d / r), PI + d / r];
      d -= arc;
      if (d < straight) return [-straight / 2 + d, -r, 0];
      d -= straight;
      return [straight / 2 + r * sin(d / r), -r * cos(d / r), d / r];
    }
    rect(-width / 2, -r, width, height, "#211832", r, "#301d39", 32 * coat);
    g.save();
    rect(-width / 2, -r, width, height, null, r);
    g.clip();
    photo(-width / 2, -r, width, height);
    rect(-width / 2, -r, width, height, grad(-r, r, "#251638db", "#4a26455e", "#110d2899"));
    label("Karan Jadhav", 0, -r * 0.38, Math.min(73, width * 0.1), paper, 400, titleFont);
    g.save();
    rect(-r * 0.44, r * 0.12, r * 0.88, r * 0.88, null, 2);
    g.clip();
    apartment(0, r * 0.64, r / 440, 1.2, false);
    pop();
    pop();
    for (let i = 0; i < length; i += 15 * coat) {
      const [x, y, a] = onTrack(i);
      at(x, y, coat, a);
      rect(-2, -12, 4, 24, "#926765", 1);
      pop();
    }
    for (const v of [-1, 1]) {
      const k = v * 6 * coat;
      rect(-width / 2 - k, -r - k, width + k * 2, height + k * 2, null, r + k, "#ebbf97", 2.6 * coat);
    }
    const age = t - trainStop;
    const landing = ease(0, 0.58, age);
    const station = ease(0.49, 1.13, age);
    const stop = straight / 2;
    const speed = length / 6.8;
    const distance = age < 0 ? age - 1.29 : -1.29 * (1 - bound(age / 2.58)) ** 2;
    if (!built || age < 0.58) {
      g.setLineDash([2, 9]);
      line(0, r + 9, 0, 210, peach, 3);
      g.setLineDash([]);
      if (built) {
        const y = 210 + (r - 210) * landing;
        oval(0, y, 21, 21, peach);
        oval(0, y, 10, 10, null, 0, ink, 2);
      }
    }
    if (station > 0) {
      const extent = width * 0.315 * station;
      rect(-extent, r + 6, extent * 2, 28, "#ae6858", 4, ink, 3);
      rect(-extent, r + 5, extent * 2, 8, peach, 4);
    }
    for (let i = -2; i <= 2; i++) {
      const [x, y, a] = onTrack(stop + distance * speed + i * 83 * coat);
      littleTrain(x, y, coat, a + PI);
    }
    if (station > 0) {
      at(0, r + 23);
      g.scale(1, Math.max(0.001, ease(0.91, 1.38, age)));
      board(0, -57, 0.52);
      pop();
    }
    pop();
  }
  function platform() {
    photo(-W / 2, 0, W, 720);
    const s = Math.min(W / 629, 1.1);
    const x = -119 * s;
    apartment(157 * s, 135 + (1.1 - s) * 154, Math.min(0.8, s * 0.91), t - 41, false);
    const z = Math.min(W / 670, 0.87);
    const door = ease(43.06, 43.93, t);
    const step = ease(43.72, 44.98, t);
    const x0 = x + (1 - ease(42.6, 43.08, t)) * 130;
    const bottom = 541;
    carriage(z, bottom - 231 * z, x0, true);
    at(x0, bottom - 231 * z, z, -0.024);
    g.save();
    rect(-154, -133, 308, 378);
    g.clip();
    doors(door);
    pop();
    pop();
    rect(-W / 2, bottom, W, 199, grad(bottom, 720, "#cc796b", "#553453", "#24142e"));
    rect(-W / 2, bottom, W, 8, "#ffcd70");
    for (let i = -15; i <= 15; i++) {
      line(i * 88, bottom + 11, i * 122, 720, "#542e4899", 2);
      rect(i * 88, bottom + 26, 63, 8, "#ffbf69");
    }
    board(142 * s, bottom - 107 * s, 0.98 * s);
    if (door > 0.4) {
      const size = 0.68 * z + 0.41 * step;
      karan(
        x0 + 34 * step,
        bottom + step * 49 - 307 * size - 7 * Math.abs(sin(PI * 2 * step)),
        size,
        step > 0.93 ? "salute" : "rest",
        0,
        1,
        0,
        sin(step * PI * 2),
      );
    }
  }

  // Capture once at the requested resolution. Paint over the city at native
  // pixel density even when the main 3D renderer chose a lower fill rate.
  let captured = false;
  function resize() {
    const box = canvas.getBoundingClientRect();
    const ratio = Math.min(devicePixelRatio || 1, 2, 2450 / box.width);
    const w = Math.round(box.width * ratio),
      h = Math.round(box.height * ratio);
    if (canvas.width === w && canvas.height === h && captured) return;
    canvas.width = w;
    canvas.height = h;
    const plate = skyline();
    captured = !!plate;
    city.width = plate?.width ?? 0;
    city.height = plate?.height ?? 0;
    if (plate) city.getContext("2d").drawImage(plate, 0, 0);
  }
  return function draw(frame, poster, reduced, mouth) {
    resize();
    const scale = canvas.height / 720;
    W = canvas.width / scale;
    g.setTransform(scale, 0, 0, scale, canvas.width / 2, 0);
    g.lineCap = "round";
    g.lineJoin = "round";
    t = frame.pose;
    quiet = poster || reduced || frame.ended;
    speaking = !quiet && frame.caption?.speaker === "Karan" ? (mouth ?? Math.abs(sin(t * 14))) : 0;
    switch (frame.scene) {
      case "passenger":
        passenger(poster);
        break;
      case "desk":
        desk(false);
        break;
      case "compartment":
        compartment(frame.pass);
        break;
      case "shirt":
        photo(-W / 2, 0, W, 720);
        apartment(0, 330, Math.min(2.8, W / 227) * (1 + 0.042 * (t - 28)), t, false);
        break;
      case "map":
        route(frame.time >= trainStop && !frame.waiting);
        break;
      case "platform":
        platform();
        break;
      case "return":
        desk(true);
        break;
    }
    if (!quiet) {
      for (const cut of [6.2, lapStart, 31.5, 42.6, 46.25]) {
        const a = 1 - bound(Math.abs(frame.time - cut) / 0.26);
        if (a) rect(-W / 2, 0, W, 720, "rgba(255,218,154," + a * a * 0.79 + ")");
      }
    }
  };
}
