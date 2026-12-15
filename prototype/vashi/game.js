import data from "../../public/vashi-map.json" with { type: "json" };
import { renderer } from "./draw.js";
import { city } from "./vashi.js";
import { walker } from "./karan.js";
import { buildingAt, canWalk, size, nearby, mapped, inVashi } from "./world.mjs";
import { swingStart, takeOff, chase, fly, streetLevel, walkRoof } from "./swing.mjs";
import { clamp, move, nearest, places, polygons, spawn, streetCamera } from "./district.mjs";

export function play(root) {
  const $ = (s) => root.querySelector(s);
  const arena = $(".district"),
    canvas = $(".city"),
    pins = $(".pins"),
    mini = $(".mini"),
    grip = $(".grip"),
    stats = $(".stats"),
    stick = $(".joystick");
  const link = $(".extract");
  if (location.protocol === "file:" || link.getAttribute("href") === "#data") {
    link.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }));
  }
  const controller = new AbortController(),
    { signal } = controller;
  const listen = (el, type, fn, options) => el.addEventListener(type, fn, { signal, ...options });
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const keys = new Set(),
    coarse = matchMedia("(pointer:coarse)").matches;
  const mapLayer = document.createElement("canvas");
  mapLayer.style.cssText = "width:100%;height:100%;position:absolute;inset:0;pointer-events:none";
  pins.append(mapLayer);
  const g = mapLayer.getContext("2d");
  let view,
    terrain,
    player,
    frame,
    last,
    clock = 0,
    walking = false,
    cam,
    landing,
    orbit,
    chosen,
    p = spawn(),
    pitch = 0.058;
  let drag = null,
    joy = null,
    gripId = null,
    side = 0,
    forward = 0,
    touched = coarse,
    dirty = true,
    remind = 0;
  let quality = Math.min(1.7, devicePixelRatio);
  const labels = places.map((place) => {
    const b = document.createElement("button");
    b.textContent = place.name;
    b.title = "Walk near " + place.name;
    pins.append(b);
    listen(b, "click", () => walk(place));
    return { b, place, building: polygons.find((b) => b.id === place.id) };
  });
  function ui() {
    arena.dataset.mode = walking ? "walk" : "map";
    $(".zoom").hidden = pins.hidden = $(".modes").hidden = walking;
    $(".return").hidden = grip.hidden = !walking;
    mini.hidden = !walking || touched;
    stick.hidden = !walking || !touched;
    stats.hidden = !walking || !p.air || !!p.air.ready;
    if (!walking) {
      $("h1").textContent = "Vashi";
      $(".go span").textContent = chosen ? "Walk here" : "Walk from the station";
      $(".launch span").textContent = chosen ? "Swing here" : "Swing";
    }
    let hint = "Drag to orbit · Pick a landmark or tap a street";
    if (walking) {
      if (p.air)
        hint = touched
          ? "Hold Swing · Steer with the joystick · Let go to fly"
          : "Hold Space to swing · A / D to steer · Release to fly";
      else
        hint = touched
          ? "Joystick to walk · Drag to look · Hold Swing to launch"
          : "WASD to walk · Shift to run · Drag to look · Hold Space to swing";
    }
    if (p.air && !p.air.ready)
      hint = touched
        ? "Push forward to build speed · Release on the way up"
        : "W to build speed · Release on the way up · W in free fall to dive";
    $(".hint").textContent = hint;
    remind = performance.now() + 5500;
    dirty = true;
  }
  function clear() {
    keys.clear();
    gripId = drag = joy = null;
    showGrip();
    side = forward = 0;
    stick.firstElementChild.style.transform = "";
  }
  function reset() {
    p = spawn();
    landing = null;
    chosen = false;
    walking = false;
    clear();
    orbit = { x: -27, z: -32, yaw: 2.865, angle: 0.66, radius: 493 };
    ui();
  }
  function map() {
    landing = null;
    if (p.y !== undefined) p = streetLevel(p);
    walking = false;
    chosen = true;
    clear();
    orbit.x = p.x;
    orbit.z = p.z;
    orbit.angle = 0.84;
    orbit.radius = 355;
    ui();
  }
  function walk(place) {
    if (place) p = spawn(place);
    landing = null;
    clear();
    walking = true;
    pitch = 0.058;
    ui();
    canvas.focus({ preventScroll: true });
  }
  function startSwing(here = false) {
    if (!here) p = swingStart();
    else {
      takeOff(p);
      p.air.ready = true;
    }
    walk();
  }
  const holding = () => keys.has("Space") || keys.has("Enter") || gripId !== null;
  function showGrip() {
    grip.setAttribute("aria-pressed", String(holding()));
    grip.querySelector("span").textContent = holding() ? "Release" : "Swing";
    dirty = true;
  }
  function grab() {
    landing = null;
    if (!walking) {
      if (chosen) takeOff(p);
      else p = swingStart();
      walking = true;
      canvas.focus({ preventScroll: true });
    }
    if (!p.air) takeOff(p);
    p.air.ready = false;
    showGrip();
    ui();
  }
  function zoom(by) {
    orbit.radius = clamp(orbit.radius * by, 100, 692);
    dirty = true;
  }
  function keyDown(e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.code === "Space" || (e.code === "Enter" && e.target === grip)) {
      if (e.target.closest?.("a,button") && e.target !== grip) return;
      e.preventDefault();
      if (!e.repeat) {
        keys.add(e.code);
        grab();
      }
      return;
    }
    if (e.code.startsWith("Arrow")) e.preventDefault();
    if (e.repeat) return;
    if (e.code !== "Enter") keys.add(e.code);
    if (e.code === "KeyR") reset();
    if (e.code === "KeyM" || (e.code === "Escape" && walking)) {
      if (walking) map();
      else walk();
    }
    if (!walking && e.target === canvas && e.code === "Enter") walk();
    dirty = true;
  }
  function choose(x, y) {
    const w = arena.clientWidth,
      h = arena.clientHeight;
    const a = ((x - w / 2) * cam.fov * 2) / h,
      b = ((h / 2 - y) * cam.fov * 2) / h;
    const horizontal = Math.cos(cam.pitch) - b * Math.sin(cam.pitch);
    const vertical = Math.sin(cam.pitch) + b * Math.cos(cam.pitch);
    if (vertical >= -0.001) return;
    const distance = -cam.eye[1] / vertical;
    const dx = (Math.sin(cam.yaw) * horizontal + Math.cos(cam.yaw) * a) * distance;
    const dz = (Math.cos(cam.yaw) * horizontal - Math.sin(cam.yaw) * a) * distance;
    // Stop at the nearest visible rooftop and put the walker on its near pavement.
    let end = 200;
    for (let i = 1; i <= 200; i++) {
      const x = cam.eye[0] + (dx * i) / 200,
        z = cam.eye[2] + (dz * i) / 200;
      const roof = buildingAt(x, z);
      if (roof && roof.height >= cam.eye[1] * (1 - i / 200)) {
        const match = places.find((s) => s.id === roof.id);
        if (match) {
          walk(match);
          return;
        }
        end = i;
        break;
      }
    }
    for (let i = end; i > 0; i--) {
      const x = cam.eye[0] + (dx * i) / 200,
        z = cam.eye[2] + (dz * i) / 200;
      if (canWalk(x, z)) {
        p = spawn({ point: [x, z], aim: [x + Math.sin(cam.yaw), z + Math.cos(cam.yaw)] });
        chosen = true;
        ui();
        return;
      }
    }
  }
  function startAtLandmark() {
    if (location.hash === "#swing") return startSwing();
    const start = places.find((place) => place.slug === location.hash.slice(1));
    if (start) walk(start);
  }
  listen(window, "hashchange", startAtLandmark);
  listen(window, "keydown", keyDown);
  listen(window, "keyup", (e) => {
    keys.delete(e.code);
    if (e.code === "Space" || e.code === "Enter") showGrip();
  });
  listen(window, "blur", clear);
  listen(window, "resize", () => {
    dirty = true;
  });
  listen(document, "visibilitychange", () => {
    clear();
    last = 0;
    dirty = true;
  });
  listen($(".go"), "click", () => walk());
  listen($(".launch"), "click", () => startSwing(chosen));
  listen(
    arena,
    "pointerdown",
    (e) => {
      if (e.pointerType === "touch" && !touched) {
        touched = true;
        ui();
      }
    },
    { capture: true },
  );
  listen(grip, "pointerdown", (e) => {
    if (gripId !== null || e.button !== 0) return;
    e.preventDefault();
    gripId = e.pointerId;
    grip.setPointerCapture(gripId);
    grab();
  });
  listen(grip, "lostpointercapture", (e) => {
    if (gripId === e.pointerId) {
      gripId = null;
      showGrip();
    }
  });
  listen(grip, "contextmenu", (e) => e.preventDefault());
  listen($(".return"), "click", map);
  listen(mini, "click", map);
  listen($(".reset"), "click", reset);
  listen($(".zoom button"), "click", () => zoom(0.76));
  listen($(".zoom button+button"), "click", () => zoom(1 / 0.76));
  listen(
    canvas,
    "wheel",
    (e) => {
      if (!walking) {
        e.preventDefault();
        zoom(Math.exp(e.deltaY * 0.0011));
      }
    },
    { passive: false },
  );
  listen(canvas, "pointerdown", (e) => {
    if (drag || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
    };
  });
  listen(canvas, "pointermove", (e) => {
    if (e.pointerId !== drag?.id) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 4) drag.moved = true;
    if (walking) {
      if (p.air) p.air.aim = clamp(p.air.aim - dx * 0.007, -Math.PI, Math.PI);
      else p.yaw -= dx * 0.007;
      if (p.y === undefined) pitch = clamp(pitch + dy * 0.004, -0.73, 0.56);
    } else {
      orbit.yaw -= dx * 0.007;
      orbit.angle = clamp(orbit.angle + dy * 0.004, 0.39, 1.44);
    }
    drag.x = e.clientX;
    drag.y = e.clientY;
    dirty = true;
  });
  listen(canvas, "pointerup", (e) => {
    if (drag?.id !== e.pointerId) return;
    const bounds = arena.getBoundingClientRect();
    if (!walking && !drag.moved) choose(e.clientX - bounds.left, e.clientY - bounds.top);
    drag = null;
  });
  listen(canvas, "lostpointercapture", (e) => {
    if (e.pointerId === drag?.id) drag = null;
  });
  function joystick(e) {
    if (joy !== e.pointerId) return;
    const box = stick.getBoundingClientRect();
    const x = e.clientX - box.left - box.width / 2,
      z = e.clientY - box.top - box.height / 2;
    const r = Math.max(34, Math.hypot(x, z));
    side = x / r;
    forward = -z / r;
    stick.firstElementChild.style.transform = `translate(${side * 33}px,${-forward * 33}px)`;
    dirty = true;
  }
  listen(stick, "pointerdown", (e) => {
    joy = e.pointerId;
    stick.setPointerCapture(joy);
    joystick(e);
  });
  listen(stick, "pointermove", joystick);
  listen(stick, "lostpointercapture", (e) => {
    if (joy === e.pointerId) {
      joy = null;
      side = forward = 0;
      stick.firstElementChild.style.transform = "";
    }
  });
  // Fixed north-up mini-map. The pointer rotates with the camera.
  function radar() {
    const g = mini.firstElementChild.getContext("2d");
    g.fillStyle = "#231d36";
    g.fillRect(0, 0, 336, 336);
    g.save();
    g.translate(0, 336);
    g.scale(1, -1);
    g.drawImage(
      terrain.plan,
      1536 + (p.x * 3072) / 1440 - 275,
      1536 + (p.z * 3072) / 1440 - 275,
      550,
      550,
      0,
      0,
      336,
      336,
    );
    g.save();
    g.translate(168, 168);
    g.scale(1.304, 1.304);
    g.translate(-p.x, -p.z);
    nearby(p.x, p.z, 132, (cell) => {
      g.fillStyle = "#524759";
      g.fillRect(cell.x, cell.z, size, size);
      g.fillStyle = "#998284";
      g.fillRect(cell.x + 10, cell.z + 10, size - 20, size - 20);
      if (cell.park) {
        g.fillStyle = "#516b60";
        g.fillRect(cell.x + cell.park.x, cell.z + cell.park.z, cell.park.w, cell.park.d);
      }
      g.fillStyle = "#ebcdb1";
      for (const b of cell.towers) g.fillRect(b.left, b.bottom, b.right - b.left, b.top - b.bottom);
    });
    for (const b of mapped) {
      if (!b.height || b.left > p.x + 130 || b.right < p.x - 130 || b.bottom > p.z + 130 || b.top < p.z - 130)
        continue;
      g.fillStyle = b.name ? "#ffbe72" : "#e9c7ad";
      g.beginPath();
      for (const q of b.ring) g.lineTo(...q);
      g.fill();
    }
    const hook = p.air?.line?.hook;
    if (hook) {
      g.beginPath();
      g.moveTo(p.x, p.z);
      g.lineTo(hook.x, hook.z);
      g.strokeStyle = "#ffad22";
      g.lineWidth = 2;
      g.stroke();
      g.beginPath();
      g.arc(hook.x, hook.z, 5, 0, Math.PI * 2);
      g.fillStyle = "#ffac19";
      g.fill();
      g.strokeStyle = "#35233c";
      g.stroke();
    }
    g.restore();
    g.restore();
    g.save();
    g.translate(168, 168);
    g.rotate(p.yaw + Math.PI);
    g.fillStyle = "#fff9d2";
    g.strokeStyle = "#251931";
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(0, 19);
    g.lineTo(14, -13);
    g.lineTo(0, -7);
    g.lineTo(-14, -13);
    g.closePath();
    g.fill();
    g.stroke();
    g.restore();
  }
  function markers(project, w, h) {
    const dpr = mapLayer.width / w;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    g.lineWidth = 1.5;
    function pin(x, y, color, r) {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fillStyle = color;
      g.fill();
      g.strokeStyle = "#fff4cd";
      g.stroke();
    }
    const used = [];
    for (const { b, place, building } of labels) {
      const [x, y, z] = project([place.pin[0], building.height + 3, place.pin[1]]);
      b.hidden =
        Math.hypot(place.pin[0] - orbit.x, place.pin[1] - orbit.z) > 1050 ||
        z <= 0 ||
        x < -9 ||
        x > w + 9 ||
        y < 0 ||
        y > h * 0.86;
      if (b.hidden) continue;
      const ww = b.offsetWidth,
        hh = b.offsetHeight;
      const left = clamp(x - ww * 0.5, 9, w - ww - 9);
      let top;
      for (const dy of [-43, -82, 39, 74, -120, 109]) {
        const t = y + dy - hh / 2;
        if (
          t > h * 0.18 &&
          t + hh < h * 0.774 &&
          !(left + ww > w - 60 && t + hh > h * (w > 600 ? 0.56 : 0.68) && t < h * (w > 600 ? 0.74 : 0.87)) &&
          !used.some((r) => r.l < left + ww + 4 && left < r.r + 4 && r.t < t + hh + 4 && t < r.b + 4)
        ) {
          top = t;
          break;
        }
      }
      if (top === undefined) {
        b.hidden = true;
        continue;
      }
      used.push({ l: left, r: left + ww, t: top, b: top + hh });
      b.style.transform = `translate(${left}px,${top}px)`;
      g.beginPath();
      g.moveTo(left + ww / 2, top + hh / 2);
      g.lineTo(x, y);
      g.strokeStyle = "#ffdfa3";
      g.stroke();
      pin(x, y, "#ff953a", 4);
    }
    if (chosen) {
      const [x, y, z] = project([p.x, 2, p.z]);
      if (z > 0) {
        pin(x, y, "#302138", 10);
        pin(x, y, "#fff8de", 4);
      }
    }
  }
  function draw(dt) {
    const w = arena.clientWidth,
      h = arena.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(quality, Math.sqrt(1850000 / (w * h)));
    if (canvas.width !== Math.round(w * scale) || canvas.height !== Math.round(h * scale)) {
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      mapLayer.width = Math.round(w * devicePixelRatio);
      mapLayer.height = Math.round(h * devicePixelRatio);
    }
    const a = w / h;
    if (walking) {
      if (p.y !== undefined) cam = chase(p, a, reduce);
      else {
        cam = streetCamera(p, pitch, 5.6, buildingAt);
        cam.fov = 0.565 + cam.widen + Math.max(0, 1 - a) * 0.36;
      }
      if (landing) {
        // Settle the horizon and lens after touchdown. Keep the ground
        // camera's wall clearance, especially in the side passage.
        landing.remaining = Math.max(0, landing.remaining - dt / 0.45);
        const t = landing.remaining ** 2;
        for (const k of ["pitch", "roll", "fov"]) cam[k] += (landing.cam[k] - cam[k]) * t;
        cam.eye[1] += Math.max(0, landing.cam.eye[1] - cam.eye[1]) * t;
        if (!t) landing = null;
      }
      if (!stats.hidden) {
        const speed = Math.round(3.6 * Math.hypot(p.speed, p.air.vy));
        stats.textContent = speed + " km/h  ·  " + Math.round(p.y) + " m";
      }
      const { place, distance } = nearest(p.x, p.z);
      const name = !inVashi(p.x, p.z)
        ? "Skyline · " + (Math.hypot(p.x, p.z) / 1000).toFixed(1) + " km to Vashi"
        : distance > 100
          ? "Sector 30A"
          : place.name;
      if ($("h1").textContent !== name) $("h1").textContent = name;
      if (!p.air?.ready && performance.now() > remind) $(".hint").textContent = "";
    } else {
      const { x, z, angle, yaw } = orbit;
      const local = inVashi(x, z);
      const title = local ? "Vashi" : "Skyline";
      if ($("h1").textContent !== title) $("h1").textContent = title;
      const subtitle = local ? "Navi Mumbai" : "Generated city";
      if ($(".heading span").textContent !== subtitle) $(".heading span").textContent = subtitle;
      const help = local
        ? "Drag to orbit · Pick a landmark or tap a street"
        : touched
          ? "Tap a street · Tap reset to return to Vashi"
          : "Pick a street · R to return to Vashi";
      if ($(".hint").textContent !== help) $(".hint").textContent = help;
      const reach = orbit.radius * (1 + 0.26 * Math.max(0, 1 - a));
      const r = reach * Math.cos(angle);
      const height = Math.max(reach * Math.sin(angle), local ? 62 : 182);
      cam = {
        eye: [x - r * Math.sin(yaw), height, z - r * Math.cos(yaw)],
        center: [x, z],
        pitch: -Math.atan2(height, r),
        yaw,
        roll: 0,
        fov: Math.max(0.521, 0.624 / a),
      };
    }
    const project = view.frame(cam, clock, w, h, p);
    terrain.render(cam, clock);
    if (walking) {
      if (cam.back > 0.52) player(p, clock, dt);
      if (!mini.hidden) radar();
    } else markers(project, w, h);
  }
  const down = (k) => (keys.has(k) ? 1 : 0);
  function run(t) {
    if (signal.aborted) return;
    frame = requestAnimationFrame(run);
    if (document.hidden) return;
    const dt = last ? clamp((t - last) / 1000, 0, 0.115) : 0;
    last = t;
    if (!reduce) clock += dt;
    const turn = down("ArrowRight") - down("ArrowLeft");
    const f = down("KeyW") - down("KeyS") + down("ArrowUp") - down("ArrowDown") + forward;
    const s = down("KeyD") - down("KeyA") + side;
    const idle = p.air ? p.air.ready : !p.speed;
    if (!dirty && reduce && !turn && !f && !s && idle) {
      if (walking && !p.air?.ready && t > remind) $(".hint").textContent = "";
      return;
    }
    dirty = false;
    if (walking) {
      const flying = !!p.air;
      if (flying) p = fly(p, turn + s, f, holding(), dt);
      else {
        p.yaw += turn * 2.15 * dt;
        const run = down("ShiftLeft") || down("ShiftRight") || (joy !== null && Math.hypot(f, s) > 0.91);
        if (p.y !== undefined) walkRoof(p, f, s, run, dt);
        else move(p, f, s, run, dt, canWalk);
      }
      if (flying !== !!p.air) {
        pitch = 0.058;
        landing = flying && !reduce ? { cam, remaining: 1 } : null;
        ui();
      }
    } else {
      orbit.yaw += turn * 1.43 * dt;
      const { yaw } = orbit;
      orbit.x += dt * 113 * (Math.sin(yaw) * f + Math.cos(yaw) * s);
      orbit.z += dt * 113 * (Math.cos(yaw) * f - Math.sin(yaw) * s);
    }
    if (dt > 0.042 && quality > 1) quality = Math.max(1, quality - 0.06);
    draw(dt);
  }
  try {
    view = renderer(canvas);
    terrain = city(view);
    player = walker(view);
    reset();
    startAtLandmark();
    draw(0);
    frame = requestAnimationFrame(run);
  } catch (error) {
    console.error(error);
    controller.abort();
    arena.dataset.mode = "loading";
    $(".hint").textContent = "Couldn’t open the district. Try a browser with WebGL 2 enabled.";
  }
  return () => {
    if (link.href.startsWith("blob:")) URL.revokeObjectURL(link.href);
    controller.abort();
    cancelAnimationFrame(frame);
    view?.dispose();
    pins.replaceChildren();
  };
}
