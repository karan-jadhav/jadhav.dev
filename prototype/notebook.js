import { followsArticle, pageFrame, paper, returnDuration, turnDuration } from "./page-turn.mjs";

export function bindNotebook({ root, signal, reader, instant, print }) {
  const title = root.closest("main").querySelector(".paper-title");
  let turn, frame, timer;

  function reset(restoreFocus = false) {
    const link = turn?.link;
    clearTimeout(timer);
    turn = frame = null;
    root.inert = false;
    root.classList.remove("turning", "returning", "revealing");
    title.style.opacity = 0;
    reader.select(null);
    if (restoreFocus) link?.focus({ preventScroll: true });
  }

  function openArticle() {
    if (!turn || turn.sent) return;
    turn.sent = true;
    clearTimeout(timer);
    // Restore the right stop on Back, even if the visitor entered via Home.
    if (!reader.push) return location.assign(turn.link.href);
    history.replaceState(history.state, "", turn.bookmark);
    reader.push({ url: turn.link.pathname, bookmark: turn.bookmark, animated: !!frame });
    // A stalled client navigation must leave the original links usable.
    timer = setTimeout(reset, 6500);
  }

  // Both directions use the same sheet, image and projection. On arrival
  // wait for the first real animation frame before starting the clock.
  function animate(entry, reverse) {
    clearTimeout(timer);
    turn = { ...entry, reverse, sent: false, start: reverse ? null : performance.now() };
    reader.select(entry.post);
    root.classList.add("turning");
    root.classList.toggle("returning", reverse);
    root.inert = true;
    // Slow or suspended WebGL must never strand a reader on the desk.
    timer = reverse
      ? setTimeout(() => reset(true), returnDuration + 1500)
      : setTimeout(openArticle, turnDuration + 300);
    print();
    if (entry.post.illustration) {
      const image = new Image();
      const current = turn;
      image.onload = () => {
        if (!signal.aborted && current === turn && !turn.sent) print(image);
      };
      image.src = entry.post.illustration;
    }
  }

  for (const link of root.querySelectorAll('#writing a, [data-page="notebook"] a')) {
    const post = reader.posts.find((item) => item.url === link.pathname);
    if (!post || (reader.push && link.origin !== location.origin)) continue;
    const bookmark = link.closest("#writing") ? "#desk-notebook" : "#notebook";
    const entry = { link, post, bookmark };
    if (post.url === reader.returnUrl && bookmark === location.hash && !instant()) {
      animate(entry, true);
    }
    const warm = () => reader.prefetch?.(post.url);
    link.addEventListener("pointerenter", warm, { signal });
    link.addEventListener("focus", warm, { signal });
    link.addEventListener(
      "click",
      (event) => {
        if (!followsArticle(event)) return;
        event.preventDefault();
        if (turn) return;
        if (instant()) {
          turn = { ...entry };
          return openArticle();
        }
        warm();
        animate(entry, false);
      },
      { signal },
    );
  }
  document.addEventListener(
    "keydown",
    (event) => {
      if (!turn || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "Escape" && !turn.sent) reset(true);
      event.stopPropagation();
    },
    { signal, capture: true },
  );
  window.addEventListener(
    "pageshow",
    (event) => {
      // The portable edition may resume with the original canvas intact.
      if (!event.persisted || !turn) return;
      if (turn.sent && frame && !instant()) animate(turn, true);
      else reset();
    },
    { signal },
  );
  window.addEventListener(
    "popstate",
    () => {
      if (turn) reset();
    },
    { signal },
  );
  signal.addEventListener("abort", () => clearTimeout(timer));

  return {
    get frame() {
      return frame;
    },
    tick(now, aspect) {
      if (!turn || turn.sent) return;
      if (now > 0) turn.start ??= now;
      const elapsed = turn.start === null ? 0 : Math.max(0, now - turn.start);
      frame = pageFrame(elapsed, aspect, turn.reverse);
      if (turn.reverse) {
        if (frame.done || instant()) reset(true);
        else if (elapsed >= returnDuration - 180) root.classList.add("revealing");
      } else if (frame.done || instant()) openArticle();
    },
    placeTitle(project) {
      title.style.opacity = frame.ink;
      if (!frame.ink || !title.offsetHeight) return;
      // Project the margins of the printed heading and let the type take its
      // final reading size as the paper edges pass out of the frame.
      const { x, y, z, width, height } = paper;
      const [left, top] = project([x + width * 0.094, y, z + height * 0.2]);
      const [right] = project([x + width * 0.906, y, z + height * 0.2]);
      const w = root.clientWidth,
        h = root.clientHeight;
      const fit = Math.min(
        ((right - left) * w) / title.offsetWidth,
        ((right - left) * w * 0.65) / title.offsetHeight,
      );
      const mix = (a, b) => a + (b - a) * frame.settle;
      const dx = mix(left * w, (w - title.offsetWidth) / 2);
      const dy = mix(top * h, w <= 600 ? 100 : 71 + Math.min(85, Math.max(45, w * 0.068)));
      title.style.transform = `translate3d(${dx}px,${dy}px,0) scale(${mix(fit, 1)})`;
    },
  };
}
