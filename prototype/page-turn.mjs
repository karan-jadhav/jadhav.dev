// The page is attached to the spine along the desk's Z axis. The camera
// squares up before the ink appears, so we can set live type on its surface.
export const paper = { x: 1.123, y: 0.934, z: 0.299, width: 0.254, height: 0.402 };
export const turnDuration = 1740;

export const returnDuration = 1480;

export function pageFrame(elapsed, aspect, reverse = false) {
  const progress = elapsed / (reverse ? returnDuration : turnDuration);
  const t = reverse ? 1 - progress : progress;
  const ramp = (a, b) => {
    const k = Math.max(0, Math.min(1, (t - a) / (b - a)));
    return k * k * (3 - 2 * k);
  };
  const approach = ramp(0, 0.5);
  const zoom = ramp(0.59, 1);
  const lift = ramp(0.29, 0.7);
  const spread = Math.max(0.5, 0.615 / aspect);
  // First frame both pages. Finish just inside the edges of the right page,
  // keeping the heading in shot even on a tall phone or ultrawide display.
  const height = Math.min(0.376, 0.237 / aspect);
  const center = paper.z + height * 0.52;
  return {
    approach,
    zoom,
    pen: ramp(0.16, 0.36),
    lift,
    ink: ramp(0.51, 0.61),
    settle: ramp(0.73, 1),
    done: progress >= 1,
    camera: [
      paper.x + (paper.width * zoom) / 2,
      paper.y + 0.56 - 0.27 * zoom,
      0.5 + (center - 0.5) * zoom,
      0,
      -Math.PI / 2,
      (spread + (height - spread) * zoom) / (2 * (0.56 - 0.27 * zoom)),
    ],
  };
}

export function followsArticle(event) {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.shiftKey
  );
}
