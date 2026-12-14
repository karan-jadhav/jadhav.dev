// Both horizons share the scene clock. Keep the disc below the hills for
// a beat as the camera turns, then let the same light crest the new ridge.
export function daybreakFrame(seconds, reverse = false) {
  const elapsed = Math.max(0, Math.min(1, seconds / (reverse ? 1.12 : 1.42)));
  const t = reverse ? 1 - elapsed : elapsed;
  const ramp = (start, end) => {
    const x = Math.max(0, Math.min(1, (t - start) / (end - start)));
    return x * x * (3 - 2 * x);
  };
  const sunset = ramp(0, 0.38);
  const sunrise = ramp(0.38, 0.86);
  const pan = ramp(0.16, 0.87);
  const desk = ramp(0.22, 0.88);
  return {
    done: elapsed === 1,
    camera: reverse ? 1 - pan : pan,
    desk: reverse ? 1 - desk : desk,
    sky: 1 - sunset,
    sunrise,
    warmth: 4 * sunset * (1 - sunset),
    chart: ramp(0.48, 1),
    work: t >= 0.2,
    text: 1 - ramp(0, 0.19) + ramp(0.28, 0.62),
    shade: ramp(0.16, 0.59),
  };
}
