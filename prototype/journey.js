import { trainFrame, trainEnd, trainStop } from "./manifest.mjs";
import { trainAudio } from "./train-audio.mjs";
import { createTrainFilm } from "./train-film.js";
export function createJourney({ root, skyline, leave, muted, setMuted, embedded, signal }) {
  const el = (selector) => root.querySelector(selector);
  const panel = el("#journey"),
    canvas = el("#film");
  // The site and the standalone film use different names for the same fonts.
  const bodyFont = getComputedStyle(panel).fontFamily;
  const titleFont = getComputedStyle(el("#rail-title h2")).fontFamily;
  const paint = createTrainFilm(canvas, skyline, bodyFont, titleFont);
  const title = el("#rail-title"),
    play = el("#play-train"),
    motion = el("#train-motion"),
    volume = el("#train-sound");
  const home = el('.profile-nav [data-section="home"]'),
    slot = el("#station-slot");
  const prompt = el("#home-prompt"),
    options = el(".train-options");
  const back = el("#train-back"),
    replay = el("#replay-train"),
    exit = el("#leave-train");
  const speaker = el("#speaker"),
    sentence = el("#sentence");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let base = 0,
    since = 0,
    built = false,
    paused = false,
    poster = false,
    lastFrame,
    request,
    opener;
  const now = () => base + (since ? (performance.now() - since) / 1000 : 0);
  const audio = trainAudio(now, embedded, signal);
  volume.hidden = !audio.available;
  const focus = (button) => button.focus({ preventScroll: true });
  function freeze() {
    base = Math.min(now(), built ? trainEnd : trainStop);
    since = 0;
    audio.stop();
    cancelAnimationFrame(request);
  }
  function draw() {
    const frame = trainFrame(now(), built, reduced.matches);
    const { scene, caption, ended, waiting } = frame;
    if (waiting || ended) freeze();
    if (lastFrame?.scene !== scene) panel.dataset.scene = scene;
    if (lastFrame?.caption !== caption) {
      speaker.textContent = speaker.dataset.name = caption?.speaker ?? "";
      sentence.textContent = caption?.text ?? "";
    }
    el("#train-time").hidden = scene !== "desk";
    title.hidden = !poster;
    motion.hidden = poster || waiting || ended;
    options.hidden = !frame.replay;
    prompt.hidden = !waiting;
    slot.hidden = scene !== "map" || built;
    home.disabled = !waiting;
    paint(frame, poster, reduced.matches, audio.mouth(caption, frame.time));
    if (waiting && !lastFrame?.waiting) focus(home);
    if (
      ended &&
      !lastFrame?.ended &&
      (document.activeElement === document.body || document.activeElement === motion)
    )
      focus(back);
    lastFrame = frame;
    if (since) request = requestAnimationFrame(draw);
  }
  function sync() {
    if (panel.hidden) return;
    freeze();
    const silent = muted();
    volume.setAttribute("aria-pressed", String(!silent));
    volume.title = silent ? "Enable sound" : "Mute sound";
    motion.title = paused ? "Resume story" : "Pause story";
    motion.setAttribute("aria-label", motion.title);
    motion.querySelector("path").setAttribute("d", paused ? "M6 4l9 6-9 6Z" : "M6 4v12m8-12v12");
    if (!paused && !document.hidden && !poster && base < (built ? trainEnd : trainStop)) {
      since = performance.now();
      if (!silent) audio.play(base, built);
    }
    draw();
  }
  function start() {
    freeze();
    base = 0;
    built = paused = poster = false;
    sync();
    focus(motion);
  }
  function arrive(e) {
    // Borrow the portfolio's real Home button without changing the active section.
    e.stopImmediatePropagation();
    if (!lastFrame?.waiting) return;
    built = true;
    paused = false;
    sync();
    focus(motion);
  }
  function key(e) {
    if (panel.hidden || e.altKey || e.metaKey || e.ctrlKey || e.repeat) return;
    if (e.key === "Escape") leave();
    if (e.key === "Enter" && lastFrame?.waiting && (e.target === document.body || e.target === panel)) {
      e.preventDefault();
      home.click();
    }
  }
  play.onclick = replay.onclick = start;
  exit.onclick = back.onclick = leave;
  motion.onclick = () => {
    paused = !paused;
    sync();
  };
  volume.onclick = () => {
    setMuted(!muted());
    sync();
  };
  document.addEventListener("visibilitychange", sync, { signal });
  signal.addEventListener("abort", () => cancelAnimationFrame(request));
  const refresh = () => {
    if (!signal.aborted && !panel.hidden) {
      cancelAnimationFrame(request);
      draw();
    }
  };
  window.addEventListener("resize", () => requestAnimationFrame(refresh), { signal });
  reduced.addEventListener("change", sync, { signal });
  return {
    open(direct = false) {
      opener = document.activeElement;
      if (opener === document.body) opener = el("#go-train");
      panel.hidden = false;
      el("#city").inert = true;
      slot.append(home);
      home.setAttribute("aria-describedby", "home-prompt");
      home.addEventListener("click", arrive, true);
      document.addEventListener("keydown", key, { signal });
      poster = direct;
      base = 0;
      built = paused = false;
      // Capture the waterfront before starting the first line on a slow GPU.
      paint(trainFrame(0, false, reduced.matches), poster, reduced.matches);
      sync();
      // Redraw the poster once the fonts used by the first frame have settled.
      document.fonts.ready.then(refresh);
      if (direct) focus(play);
      else focus(motion);
    },
    close() {
      freeze();
      panel.hidden = true;
      el("#city").inert = false;
      home.removeEventListener("click", arrive, true);
      home.removeAttribute("aria-describedby");
      home.disabled = false;
      el(".profile-nav").prepend(home);
      document.removeEventListener("keydown", key);
      lastFrame = null;
      requestAnimationFrame(() => {
        if (panel.hidden && opener?.getClientRects().length) focus(opener);
      });
    },
  };
}
