// The notebook supplies the measurements at build time. The readout and
// the physical monitor always show the same recorded run.
export function createProfile(root, redraw, runs, signal) {
  const profile = root.querySelector("#profile");
  const nav = profile.querySelector(".profile-nav");
  const tabs = [...nav.querySelectorAll("[data-section]")];
  const reader = profile.querySelector(".profile-reader");
  const pages = [...reader.querySelectorAll("[data-page]")];
  const veil = root.querySelector(".veil");
  const sunrise = reader.querySelector(".daybreak");
  const choices = [...profile.querySelectorAll(".process-choices button")];
  const result = profile.querySelector("#result");
  const clock = profile.querySelector(".local-clock");
  const localTime = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  const updateClock = () => {
    clock.textContent = localTime.format(new Date()).toLowerCase();
  };
  updateClock();
  const timer = setInterval(updateClock, 30000);
  signal.addEventListener("abort", () => clearInterval(timer));
  let index = 0;
  function selectRun(i) {
    const { qps, cpu } = runs[i];
    index = i;
    choices.forEach((button, j) => button.setAttribute("aria-pressed", String(i === j)));
    result.textContent = qps.toLocaleString("en-US") + " queries/s · " + cpu + "% Postgres CPU";
    redraw();
  }
  let selected;
  // Mark the requested stop at once. The renderer can fade the outgoing
  // page before changing the copy and its layout at the horizon crossing.
  function present(section, frame, fromCity) {
    if (section !== root.dataset.section) {
      root.dataset.section = section;
      reader.scrollTop = 0;
      pages.forEach((page) => {
        page.hidden = page.dataset.page !== section;
        if (!page.hidden) page.classList.toggle("timed", !!frame);
      });
    }
    if (frame) {
      reader.style.opacity = frame.text;
      veil.style.setProperty("--shade", fromCity ? frame.shade : 1);
      sunrise.style.setProperty("--rise", frame.sunrise);
    } else if (reader.style.opacity) {
      reader.style.removeProperty("opacity");
      veil.style.removeProperty("--shade");
      sunrise.style.removeProperty("--rise");
    }
  }
  function select(section) {
    // Keep bookmarks to the original homepage sections working.
    if (["experiments", "writing", "writing-heading", "tinkering-heading"].includes(section)) {
      section = "notebook";
    }
    if (!tabs.some((tab) => tab.dataset.section === section)) section = "home";
    selected = section;
    if (root.classList.contains("still") || !root.dataset.section) present(selected);
    const stop = tabs.findIndex((tab) => tab.dataset.section === section);
    nav.style.setProperty("--progress", stop / (tabs.length - 1));
    tabs.forEach((tab, i) => {
      tab.classList.toggle("passed", i < stop);
      if (tab.dataset.section === section) tab.setAttribute("aria-current", "page");
      else tab.removeAttribute("aria-current");
    });
    redraw();
  }
  choices.forEach((button, i) => (button.onclick = () => selectRun(i)));
  tabs.forEach((button) => (button.onclick = () => select(button.dataset.section)));
  profile.querySelector("#signature").onclick = () => select("home");
  document.addEventListener(
    "keydown",
    (event) => {
      if (!profile.getClientRects().length || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "Escape") {
        select("home");
        tabs[0].focus({ preventScroll: true });
        return;
      }
      // The canvas has its own arrow keys for looking around.
      if (event.target !== document.body && !nav.contains(event.target)) return;
      const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
      if (!step) return;
      event.preventDefault();
      const current = tabs.findIndex((tab) => tab.hasAttribute("aria-current"));
      const next = tabs[current + step];
      if (next) {
        next.focus({ preventScroll: true });
        select(next.dataset.section);
      }
    },
    { signal },
  );
  selectRun(0);
  function followBookmark() {
    if (location.hash !== "#main") select(location.hash.slice(1));
  }
  select(location.hash.slice(1));
  window.addEventListener("hashchange", followBookmark, { signal });
  function graph(g) {
    const run = runs[index];
    g.fillStyle = "#081c31";
    g.fillRect(0, 0, 1024, 576);
    g.fillStyle = "#203552";
    g.fillRect(0, 0, 1024, 77);
    for (const [i, color] of ["#fc897d", "#fdc66b", "#76debb"].entries()) {
      g.fillStyle = color;
      g.beginPath();
      g.arc(36 + 32 * i, 38, 10, 0, Math.PI * 2);
      g.fill();
    }
    g.font = "bold 34px monospace";
    g.fillStyle = "#d2eaff";
    g.fillText("PgBouncer  /  256 clients", 170, 50);
    g.font = "bold 74px monospace";
    g.fillStyle = "#94ffdb";
    g.fillText(run.qps.toLocaleString("en-US"), 58, 178);
    g.font = "36px monospace";
    g.fillStyle = "#edf3ff";
    g.fillText("queries / second", 411, 176);
    for (const [i, row] of runs.entries()) {
      const y = 227 + i * 68;
      g.fillStyle = i === index ? "#ffcd78" : "#abc4ee";
      g.font = "bold 35px monospace";
      g.fillText(row.processes + "×", 58, y + 27);
      g.fillStyle = "#1b3754";
      g.fillRect(144, y, 798, 34);
      g.fillStyle = i === index ? "#ffbf6d" : "#5489dd";
      g.fillRect(144, y, (798 * row.qps) / runs.at(-1).qps, 34);
    }
    g.fillStyle = "#d9f9ff";
    g.font = "bold 35px monospace";
    g.fillText("Postgres CPU   " + run.cpu + "%     p99   " + run.p99 + " ms", 58, 542);
  }
  function useMonitor() {
    if (selected === "notebook") selectRun((index + 1) % runs.length);
    else select("notebook");
  }
  return {
    graph,
    present,
    useMonitor,
    get run() {
      return index;
    },
    get section() {
      return selected;
    },
  };
}
