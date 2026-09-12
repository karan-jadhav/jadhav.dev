export type DrawingMode = "contours" | "currents" | "orbits";

// Deterministic paths keep the server drawing and hydrated drawing identical.
// This is an abstract coastal study, not geographic data.
export function drawingPaths(mode: DrawingMode, seed: number): string[] {
  const phase = seed * 0.73;
  return Array.from({ length: mode === "currents" ? 45 : 55 }, (_, line) => {
    const points = Array.from({ length: 181 }, (_, step) => {
      const t = step / 180;
      if (mode === "currents") {
        const x = 30 + t * 560;
        const wave = Math.sin(t * Math.PI * 2 + phase + line * 0.026);
        const swell = Math.exp(-Math.pow((t - 0.52) * 3.5, 2));
        return [
          x,
          72 +
            line * 8.2 +
            wave * swell * 83 +
            Math.sin(t * 10 + line * 0.055 + phase) * 19,
        ];
      }
      const angle = t * Math.PI * 2;
      const radius = 27 + line * 3.4;
      if (mode === "orbits") {
        const rotation = line * 0.047 + phase * 0.2;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius * 0.46;
        return [
          310 + x * Math.cos(rotation) - y * Math.sin(rotation),
          258 + x * Math.sin(rotation) + y * Math.cos(rotation),
        ];
      }
      const ripple =
        1 +
        0.15 * Math.sin(angle * 3 + phase) +
        0.085 * Math.cos(angle * 5 - phase) +
        0.035 * Math.sin(angle * 9 + line * 0.035);
      return [
        310 +
          Math.cos(angle) * radius * ripple * 1.05 +
          Math.sin(line * 0.032) * 13,
        254 +
          Math.sin(angle) * radius * ripple * 0.91 +
          Math.cos(angle * 2 + phase) * line * 0.3,
      ];
    });
    return (
      points
        .map(
          ([x, y], i) =>
            `${i === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`,
        )
        .join(" ") + (mode === "currents" ? "" : " Z")
    );
  });
}
