import { recording } from "./audio.mjs";
import { trainLines, trainStop, trainEnd, lapStart, lapLength, trainButton } from "./manifest.mjs";
// Recordings and foley share the same clock. Each half is scheduled only up to
// its own stop, so a slow frame or an hour at the prompt cannot leak a line.
export function trainAudio(getTime, embedded, signal) {
  const Context = window.AudioContext || window.webkitAudioContext;
  let context, voices, effects, bus;
  const active = new Set();
  const decoded = new Map();
  // A short RMS window follows the recorded syllables, including the pauses.
  function mouth(line, time) {
    const buffer = decoded.get(line?.id);
    if (!buffer) return;
    const samples = buffer.getChannelData(0);
    const start = Math.max(0, Math.floor((time - line.start) * buffer.sampleRate));
    const end = Math.min(samples.length, start + Math.floor(0.044 * buffer.sampleRate));
    if (start >= end) return 0;
    let power = 0;
    for (let i = start; i < end; i++) power += samples[i] ** 2;
    return Math.min(1, Math.max(0, Math.sqrt(power / (end - start)) - 0.008) * 7);
  }
  signal.addEventListener("abort", () => {
    stop();
    context?.close();
  });
  function stop() {
    if (!bus) return;
    for (const source of active) source.stop();
    active.clear();
    bus.disconnect();
    bus = null;
  }
  function play(from, built) {
    stop();
    if (!Context) return;
    try {
      context ??= new Context();
      context.resume().catch(stop);
      voices ??= trainLines.map(async ({ id }) => {
        try {
          const data = await recording("journey/" + id, embedded, signal);
          const voice = await context.decodeAudioData(data);
          decoded.set(id, voice);
          return voice;
        } catch {
          return null;
        }
      });
      effects ??= trainFoley(context);
      const channel = (bus = context.createGain());
      channel.connect(context.destination);
      function schedule(buffer, start, end) {
        if (!buffer || channel !== bus) return;
        const at = getTime();
        const offset = Math.max(0, at - start);
        if (at >= end || offset >= buffer.duration) return;
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.connect(channel);
        source.start(context.currentTime + Math.max(0, start - at), offset, end - start - offset);
        active.add(source);
        source.onended = () => {
          active.delete(source);
          source.disconnect();
        };
      }
      const end = built ? trainEnd : trainStop;
      schedule(effects, 0, end);
      trainLines.forEach(({ start, end: until }, i) => {
        if (start < end && until > from && start >= trainStop === built)
          voices[i].then((voice) => schedule(voice, start, until));
      });
    } catch {
      stop(); // Captions are sufficient on browsers with audio disabled.
    }
  }
  return { play, stop, mouth, available: !!Context };
}

function trainFoley(context) {
  const rate = 16000;
  const buffer = context.createBuffer(1, Math.ceil(trainEnd * rate), rate);
  const data = buffer.getChannelData(0);
  const wave = (hz, t) => Math.sin(2 * Math.PI * hz * t);
  function add(start, length, sample) {
    const offset = Math.round(rate * start);
    for (let i = 0; i < rate * length; i++) data[offset + i] += sample(i / rate);
  }
  function burst(start, length, amount, smoothing, seed = 103) {
    let low = 0;
    add(start, length, (t) => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      low += smoothing * (seed / 2147483648 - 1 - low);
      return low * amount * Math.sin((Math.PI * t) / length) ** 2;
    });
  }
  function note(at, hz, level, tail) {
    add(
      at,
      tail,
      (t) =>
        level * Math.min(1, t * 400) * Math.exp((-6 * t) / tail) * (wave(hz, t) + 0.25 * wave(2.01 * hz, t)),
    );
  }
  for (const t of [0.26, 0.55]) {
    note(t, 1180, 0.109, 0.13);
    note(t, 542, 0.14, 0.1);
    burst(t, 0.028, 0.1, 0.96);
  }
  for (const t of [12.92, trainButton]) {
    burst(t, 0.03, 0.28, 0.84);
    burst(t + 0.046, 0.035, 0.2, 0.77);
    note(t, 310, 0.14, 0.09);
  }
  for (const [start, end] of [
    [0, 6.2],
    [lapStart, trainStop],
    [trainStop, 40.54],
  ]) {
    const length = end - start;
    add(
      start,
      length,
      (t) =>
        Math.min(1, 5 * t, 4 * (length - t)) * 0.017 * (wave(82, t) + wave(83.8, t) + 0.6 * wave(164, t)),
    );
    for (let t = start; t < end - 0.31; t += 0.59 + Math.max(0, t - trainStop) * 0.25) {
      for (const shift of [0, 0.135]) {
        const at = t + shift;
        note(at, 110, 0.044, 0.18);
        burst(at, 0.105, 0.073, 0.21);
        burst(at, 0.034, 0.034, 0.95);
      }
    }
  }
  burst(13.21, 0.85, 0.32, 0.055);
  note(14.55, 119, 0.1, 0.29);
  for (let i = 0; i < 3; i++) {
    const pass = lapStart + i * lapLength;
    for (let j = 0; j < 5; j++) burst(pass + 1.78 + j * 0.14, 0.126, 0.106, 0.4, j + 501);
    if (i !== 2) burst(pass + lapLength - 0.42, 0.78, 0.39, 0.038);
  }
  note(38.57, 392, 0.12, 0.3);
  burst(38.8, 0.36, 0.15, 0.22);
  burst(39.42, 1.15, 0.089, 0.35);
  [523.25, 659.25, 783.99].forEach((hz, i) => note(40.54 + i * 0.234, hz, 0.102, 0.96));
  burst(43.03, 0.89, 0.12, 0.28);
  note(43.97, 215, 0.1, 0.17);
  return buffer;
}
