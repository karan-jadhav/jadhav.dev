import { paper } from "./page-turn.mjs";

// A single leaf, subdivided in both directions so the bottom corner can
// lead the top. The vertex shader bends the strips around the binding.
export function buildNotebook({ box, line, tube, C, p, q, bake, paint, gold, black, chili, bone }) {
  const { x, y, z, width, height } = paper;
  box(1.12, 0.896, 0.501, 0.53, 0.027, 0.42, chili);
  box(1.12, 0.919, 0.5, 0.516, 0.028, 0.404, bone);
  box(1.121, 0.934, 0.5, 0.005, 0.002, 0.402, C(0x64403b));
  for (const edge of [0.298, 0.702])
    for (let i = 0; i < 4; i++) box(1.12, 0.914 + i * 0.005, edge, 0.514, 0.001, 0.001, C(0xc49c72));
  bake();
  const page = (u, v, offset = 0) => [x + width * u, y + offset, z + height * v];
  const white = C(0xffffff);
  const sketch = paint(384, 608, drawNotes);
  q(page(-1.025, 1), page(-0.014, 1), page(-0.014, 0), page(-1.025, 0), white);
  bake(17, sketch);
  for (let i = 0; i < 32; i++) {
    for (let j = 0; j < 10; j++) {
      for (const [u, v] of [
        [0, 1],
        [1, 1],
        [1, 0],
        [0, 1],
        [1, 0],
        [0, 0],
      ]) {
        const s = (i + u) / 32,
          t = (j + v) / 10;
        p(page(s, t, 0.001), white, s, t);
      }
    }
  }
  bake(18, paint(768, 608, drawLeaf));

  line([1.182, 0.95, 0.413], [1.317, 0.95, 0.706], 0.013, black);
  tube([1.182, 0.95, 0.413], [1.161, 0.95, 0.367], 0.012, 0.002, gold);
  line([1.299, 0.95, 0.667], [1.302, 0.95, 0.674], 0.0135, gold);
  bake(19);

  // Allocate the illustrated page only on the first visit to a post. Reuse
  // its texture if the turn is cancelled or a different post is selected.
  let cover;
  return (art) => {
    if (!cover) {
      cover = paint(768, 1216, (ctx) => drawCover(ctx, art));
      q(page(0, 1), page(1, 1), page(1, 0), page(0, 0), white);
      bake(23, cover);
    } else {
      drawCover(cover.ctx, art);
      cover.upload();
    }
  };
}

function drawNotes(g) {
  g.fillStyle = "#ffe9be";
  g.fillRect(0, 0, 384, 608);
  g.fillStyle = "#af86644d";
  for (let y = 30; y < 608; y += 18) for (let x = 18; x < 384; x += 18) g.fillRect(x, y, 2, 2);
  g.fillStyle = "#492d43";
  g.font = "italic 32px Georgia, serif";
  g.fillText("Field notes", 38, 75);
  g.fillStyle = "#c55e45";
  g.fillRect(38, 90, 148, 3);
  // Ink lines, a miniature query plan and a benchmark plot.
  g.strokeStyle = "#57495c";
  g.lineWidth = 3;
  for (let i = 0; i < 10; i++) {
    const y = 123 + i * 24 + (i > 3 ? 165 : 0);
    g.beginPath();
    for (let x = 38; x < 262 + Math.sin(i * 4.7) * 76; x += 3) {
      g.lineTo(x, y + Math.sin(i + x * 0.52) * 3 + Math.sin(0.73 * x) * 3 + Math.sin(i + x * 0.12) * 2);
    }
    g.stroke();
  }
  g.strokeRect(40, 261, 87, 47);
  g.beginPath();
  for (let i = 0; i < 3; i++) {
    const y = 232 + i * 53;
    g.moveTo(127, 285);
    g.lineTo(191, y);
    g.lineTo(225, y);
    g.strokeRect(225, y - 17, 74, 34);
  }
  g.stroke();
  g.fillStyle = "#ce6747";
  for (let i = 0; i < 4; i++) g.fillRect(232 + i * 26, 559 - 13 * i, 18, 16 + 13 * i);
}

function drawLeaf(g) {
  g.fillStyle = "#ffe9be";
  g.fillRect(0, 0, 768, 608);
  g.fillStyle = "#af86644d";
  for (let y = 30; y < 608; y += 18) for (let x = 18; x < 768; x += 18) g.fillRect(x, y, 2, 2);
  g.fillStyle = "#492d43";
  g.font = "italic 32px Georgia, serif";
  g.fillText("Experiments", 38, 75);
  g.fillStyle = "#c55e45";
  g.fillRect(38, 90, 174, 3);
  g.fillStyle = "#3d3244";
  g.font = "20px monospace";
  g.fillText("EXPLAIN ANALYZE", 38, 154);
  g.fillText("  SELECT *", 38, 188);
  g.fillText("  FROM runs", 38, 222);
  g.fillText("  ORDER BY p99;", 38, 256);
  g.fillRect(38, 328, 2, 184);
  g.fillRect(38, 512, 306, 2);
  g.strokeStyle = "#b8523c";
  g.lineWidth = 4;
  g.beginPath();
  for (let i = 0; i < 80; i++) {
    const k = i / 80;
    g.lineTo(40 + 294 * k, 488 - 139 * (1 - Math.exp(-4 * k)) + Math.sin(i * 4.8) * 7 + Math.cos(i) * 4);
  }
  g.stroke();
  g.fillText("throughput", 195, 554);

  // Dhumketu has walked across the back of the page.
  for (const [x, y, angle] of [
    [469, 522, -0.23],
    [498, 391, 0.52],
    [615, 342, 0.88],
    [648, 213, 0.22],
    [684, 102, 0.6],
  ]) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.fillStyle = "#6d4550a8";
    g.beginPath();
    g.moveTo(-24, 9);
    g.bezierCurveTo(-7, -26, 8, -26, 24, 9);
    g.bezierCurveTo(33, 36, 7, 21, 0, 21);
    g.bezierCurveTo(-7, 21, -33, 36, -24, 9);
    g.fill();
    for (const toe of [-1.5, -0.5, 0.5, 1.5]) {
      g.beginPath();
      g.ellipse(toe * 18, -31 + toe * toe * 8, 7.5, 12, toe * 0.39, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }
}

function drawCover(g, art) {
  const sky = g.createLinearGradient(0, 0, 0, 1216);
  sky.addColorStop(0, "#141120");
  sky.addColorStop(0.42, "#342143");
  sky.addColorStop(0.72, "#75435c");
  sky.addColorStop(1, "#141020");
  g.fillStyle = sky;
  g.fillRect(0, 0, 768, 1216);
  if (art?.naturalWidth) {
    g.drawImage(art, 0, 671, 768, 489);
    const fade = g.createLinearGradient(0, 670, 0, 1160);
    fade.addColorStop(0, "#503050");
    fade.addColorStop(0.35, "#50305000");
    fade.addColorStop(0.84, "#14102000");
    fade.addColorStop(1, "#141020");
    g.fillStyle = fade;
    g.fillRect(0, 670, 768, 491);
  }
  g.fillStyle = "#ffcb85";
  g.save();
  g.translate(104, 112);
  for (let i = 0; i < 10; i++) {
    g.rotate(Math.PI / 10);
    g.fillRect(-2, -34, 4, 68);
  }
  g.restore();
  g.font = "600 24px Arial, sans-serif";
  g.letterSpacing = "5px";
  g.fillText("KARAN JADHAV", 164, 122);
  g.fillRect(72, 175, 624, 2);
  g.fillRect(72, 1144, 624, 2);
}
