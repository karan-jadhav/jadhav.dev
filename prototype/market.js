// One illustrative series drives the monitor and the light trails above the creek.
// The points are invented. No network, client records or market feed.
export function createMarket() {
  const series = [
    11, 14, 12, 18, 17, 23, 19, 22, 16, 21, 25, 24, 28, 25, 31, 30, 35, 29, 32, 25, 24, 18, 20, 27, 26, 32,
    37, 36, 41, 39, 47, 45, 49, 41, 38, 39, 36, 42, 45, 50, 54, 51, 57, 61, 59, 63, 56, 59, 65, 63, 67, 72,
    69,
  ];
  const last = series.length - 1;
  // A pointer can scrub the trace on the physical screen. The sweep then
  // resumes from that point, including after the animation is unpaused.
  let offset = 26,
    resume = 0;
  function scrub(fraction, time) {
    offset = Math.min(last - 0.001, Math.max(0, fraction * last));
    resume = time + 1.4;
  }
  function cursor(t) {
    const i = (Math.max(0, t - resume) * 3.7 + offset) % last;
    const n = Math.floor(i);
    return { i, value: series[n] + (series[n + 1] - series[n]) * (i - n) };
  }

  function screen(g, t, compact = false) {
    const top = compact ? 395 : 88,
      bottom = compact ? 511 : 438;
    const x = (i) => 46 + (i * 932) / last,
      y = (v) => bottom - ((bottom - top) * v) / 81;
    g.save();
    g.fillStyle = "#09162a";
    g.fillRect(0, compact ? 383 : 0, 1024, compact ? 140 : 576);
    if (!compact) {
      g.fillStyle = "#1a2944";
      g.fillRect(0, 0, 1024, 71);
      g.font = "bold 35px monospace";
      g.fillStyle = "#fff3d9";
      g.fillText("Market history", 44, 46);
      g.font = "bold 29px monospace";
      g.fillStyle = "#ffc18e";
      g.fillText("DEMO", 894, 46);
      for (let j = 0; j < 5; j++) {
        g.fillStyle = "#20304a";
        g.fillRect(45, top + j * 87, 935, 2);
        g.fillRect(45 + j * 233, top, 2, 350);
      }
    }
    for (const [i, n] of series.entries()) {
      const h = (compact ? 9 : 24) + Math.abs(n - (series[i - 1] ?? n)) * (compact ? 3 : 8);
      g.fillStyle = n >= series[i - 1] ? "#215366" : "#653c4e";
      g.fillRect(x(i) - 5, bottom - h, 10, h);
    }
    g.beginPath();
    series.forEach((n, i) => g.lineTo(x(i), y(n)));
    g.lineJoin = "round";
    g.lineWidth = compact ? 5 : 7;
    g.strokeStyle = "#ffb67f";
    g.stroke();
    g.lineTo(x(last), bottom);
    g.lineTo(x(0), bottom);
    g.closePath();
    const fade = g.createLinearGradient(0, top, 0, bottom);
    fade.addColorStop(0, "#f1855f80");
    fade.addColorStop(1, "#de635000");
    g.fillStyle = fade;
    g.fill();
    const pos = cursor(t);
    g.fillStyle = "#bfffea";
    g.fillRect(x(pos.i), top, 2, bottom - top);
    g.beginPath();
    g.arc(x(pos.i), y(pos.value), compact ? 8 : 12, 0, Math.PI * 2);
    g.fill();
    if (!compact) {
      g.font = "28px monospace";
      g.fillStyle = "#b3cbe3";
      for (let i = 0; i < 5; i++) g.fillText(String(1985 + i * 10), 22 + i * 229, 477);
      const label = Math.min(860, Math.max(40, x(pos.i) - 55));
      g.fillStyle = "#a1f7de";
      g.fillRect(label, 87, 110, 42);
      g.fillStyle = "#09162a";
      g.font = "bold 31px monospace";
      g.fillText(String(Math.round(1985 + (40 * pos.i) / last)), label + 17, 118);
      const steps = ["Read", "Process", "Publish"];
      for (const [i, name] of steps.entries()) {
        const left = 72 + i * 357;
        g.font = "bold 33px monospace";
        g.fillStyle = "#a1f7de";
        g.fillText(name, left, 548);
        if (i < 2) {
          const start = left + name.length * 20 + 17;
          g.fillStyle = "#386375";
          g.fillRect(start, 536, left + 314 - start, 3);
          g.fillStyle = "#9cecd9";
          g.fillRect(start + ((t * 0.72) % 1) * (left + 303 - start), 532, 12, 11);
        }
      }
    }
    g.restore();
  }

  function skyline({ line, ball, bake, C }) {
    const point = (i, n) => {
      const dx = -2.46 + (4.64 * i) / last;
      return [-1.97 + 0.853 * dx, 1.91 + n * 0.017, -3.13 - 0.522 * dx];
    };
    const points = series.map((v, i) => point(i, v));
    for (let i = 1; i < points.length; i++) {
      line(points[i - 1], points[i], 0.009, C(0xffbf80, 2), 6);
      if (i % 5 === 0) ball(...points[i], 0.027, 0.027, 0.027, C(0xffeed1, 2), 8, 5);
      const bar = point(i, series[i] - 4);
      line(
        bar,
        point(i, series[i] - 7 - Math.abs(series[i] - series[i - 1])),
        0.016,
        C(series[i] > series[i - 1] ? 0x468184 : 0xa64f65, 2),
        5,
      );
    }
    bake(32);
    return (t) => {
      const { i, value } = cursor(t);
      return point(i, value);
    };
  }
  return { screen, skyline, scrub };
}
