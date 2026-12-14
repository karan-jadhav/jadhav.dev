// The unpaused gesture clock drives both sides of the exchange.
const ramp = (a, b, t) => {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
const blend = (a, b, x) => a + (b - a) * x;
// The short sound cue and the glass both start at fingertip contact.
export const contactTime = 0.96;
const endTime = 3.9;
const still = { lean: 0, reach: 0, ember: 0, glass: 0, shock: 0, startle: null };
const rest = { turn: 0, nod: 0, tilt: 0, hand: 0 };

// The cat reacts to contact, not to the start of the camera move. Keep the
// paws on the bezel during the crouch, then follow a short ballistic arc.
function startledCat(hit) {
  if (hit <= 0) return null;
  const flight = Math.max(0, Math.min(1, (hit - 0.076) / 0.32));
  const land = ramp(0.37, 0.43, hit) * (1 - ramp(0.43, 0.59, hit));
  const crouch = ramp(0.01, 0.07, hit) * (1 - ramp(0.07, 0.15, hit));
  return {
    alert: ramp(0, 0.07, hit) * (1 - ramp(2.35, 2.92, hit)),
    jump: 0.5 * flight * (1 - flight),
    shift: -0.306 * ramp(0.067, 0.37, hit) * (1 - ramp(2.06, 2.84, hit)),
    squash: crouch + land,
    puff: ramp(0.055, 0.195, hit) * (1 - ramp(0.73, 1.58, hit)),
    flick:
      ramp(0.11, 0.4, hit) * (1 - ramp(0.59, 1.39, hit)) +
      0.22 * Math.sin(13 * hit) * ramp(0.4, 0.57, hit) * (1 - ramp(1.28, 2.25, hit)) +
      0.55 * ramp(1.94, 2.37, hit) * (1 - ramp(2.37, 2.91, hit)),
    glance: ramp(0.51, 0.83, hit) * (1 - ramp(1.97, 2.52, hit)),
  };
}

export function createDeskReactions() {
  let count = 0,
    tapped = -Infinity,
    from = rest;
  let dark = false,
    switched = -Infinity,
    peek = 0,
    petAt = -Infinity;

  function frame(now) {
    const t = now - tapped,
      age = now - switched;
    const pat = now - petAt;
    const purr = ramp(0, 0.28, pat) * (1 - ramp(1.1, 1.6, pat));
    const comet = pat < 2.65 ? ramp(0, 0.44, pat) : 0;
    const cat = blend(peek, +dark, dark ? ramp(0.15, 0.83, age) : ramp(0, 0.36, age));
    const surprise =
      dark && age < 2.6
        ? ramp(0.43, 0.75, age) *
          (1 - 0.55 * Math.sin(Math.PI * ramp(0.8, 1.31, age))) *
          (1 - ramp(1.94, 2.6, age))
        : 0;
    const last = count === 3;
    const hold = last ? endTime - 0.65 : 2.25;
    if (!count || t >= hold + 0.65) return { ...rest, ...still, cat, purr, comet, surprise, line: "" };

    // Interrupt the previous gesture from its current pose, even on a triple tap.
    const out = 1 - ramp(hold, hold + 0.65, t);
    const shake = count === 2 ? Math.sin(t * 14) * (1 - ramp(0.2, 1, t)) : 0;
    const lean = last ? ramp(0.1, 0.92, t) * (1 - ramp(2.88, 3.86, t)) : 0;
    const hit = t - contactTime;
    const shock = last && hit >= 0 ? (1 - ramp(0, 0.27, hit)) ** 2 : 0;
    return {
      cat,
      purr,
      comet,
      surprise: 0,
      turn: blend(from.turn, 1, ramp(0, 0.4, t)) * out + 0.16 * shake,
      tilt: blend(from.tilt, [0, 0.22, -0.14, -0.04][count], ramp(0, 0.5, t)) * out,
      nod: blend(from.nod, [0, 0.045, -0.12, -0.22][count], ramp(0, 0.28, t)) * out,
      hand: blend(from.hand, +(count > 1), ramp(0.06, 0.55, t)) * out,
      line: count === 1 && t > 0.16 && t < hold ? "Yeah?" : "",
      lean,
      shock,
      startle: last ? startledCat(hit) : null,
      reach: last ? ramp(-0.23, 0, hit) * (1 - 0.15 * ramp(0.32, 0.82, hit)) * (1 - ramp(2.2, 2.98, t)) : 0,
      ember: last ? ramp(0.36, 0.61, t) * (1 - ramp(2.85, 3.38, t)) : 0,
      glass: last && hit >= 0 ? 1 - ramp(2.52, 3.15, t) : 0,
    };
  }

  function reset() {
    count = 0;
    petAt = tapped = switched = -Infinity;
    peek = +dark;
  }
  function tap(now, instant) {
    if (count === 3 && now - tapped < endTime) {
      if (instant) reset();
      return 0;
    }
    from = frame(now);
    count = count === 3 || now - tapped > 4 ? 1 : count + 1;
    tapped = now - (instant ? 1.25 : 0);
    return count;
  }
  function lamp(on, now, instant) {
    const current = frame(now).cat;
    reset();
    peek = current;
    dark = !on;
    switched = now - (instant ? 1.45 : 0);
  }
  function pet(now, instant) {
    petAt = instant && frame(now).comet ? -Infinity : now - (instant ? 0.6 : 0);
  }
  return { tap, lamp, pet, frame, reset };
}
