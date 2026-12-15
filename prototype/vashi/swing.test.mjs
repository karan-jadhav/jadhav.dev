import { test } from "node:test";
import assert from "node:assert/strict";
import { places, spawn } from "./district.mjs";
import { buildingAt, canWalk, inVashi } from "./world.mjs";
import { chase, fly, roofHeight, streetLevel, swingStart, takeOff, walkRoof } from "./swing.mjs";

test("the opening waits for a grip and the first line ends on a generated parapet", () => {
  const p = swingStart();
  const initial = structuredClone(p);
  fly(p, 0, 0, false, 5);
  assert.deepEqual(p, initial);
  const { hook } = p.air.line;
  assert.ok(!inVashi(p.x, p.z));
  const building = buildingAt(hook.x, hook.z);
  assert.equal(building.height + 0.3, hook.y);
  assert.ok(
    [building.left, building.right].includes(hook.x) || [building.bottom, building.top].includes(hook.z),
  );
  fly(p, 0, 0, true, 0.5);
  assert.ok(p.y < initial.y);
  assert.deepEqual(p.air.line.hook, initial.air.line.hook);
});

test("steering changes the path through the district in both directions", () => {
  const left = fly(swingStart(), -1, 0, true, 0.95);
  const right = fly(swingStart(), 1, 0, true, 0.95);
  assert.ok(right.z - left.z > 20);
  assert.ok(right.facing - left.facing > Math.PI / 2);
  assert.equal(chase(left, 1, true).roll, 0);
  assert.ok(chase(right, 1, false).roll * chase(left, 1, false).roll < 0);
});

test("the line takes in slack, loads through the dip and carries momentum up the other side", () => {
  const p = swingStart();
  const length = p.air.line.length;
  fly(p, 0, 0, true, 0.4);
  assert.ok(p.air.line.length < length);
  assert.equal(p.air.line.tension, 0);
  const descending = p.air.vy;
  fly(p, 0, 0, true, 1.2);
  const { hook, length: radius, tension } = p.air.line;
  assert.ok(tension > 0 && p.air.vy > descending);
  assert.ok(Math.abs(Math.hypot(hook.x - p.x, hook.y - p.y - 1.3, hook.z - p.z) - radius) < 1e-6);
  const low = p.y,
    peakSpeed = p.speed;
  fly(p, 0, 0, true, 0.4);
  assert.ok(p.y > low && p.air.vy > 0 && p.speed < peakSpeed);
});

test("releasing follows the tangent with gravity alone and allows a new catch", () => {
  const p = fly(swingStart(), 0, 0, true, 2);
  assert.ok(p.air.line.rising);
  const {
    x,
    y,
    z,
    speed,
    air: { vx, vy, vz },
  } = p;
  const dt = 0.3;
  fly(p, 0, 0, false, dt);
  assert.ok(!p.air.line);
  assert.ok(Math.abs(p.speed - speed) < 1e-6);
  assert.ok(Math.abs(p.x - x - vx * dt) < 1e-6 && Math.abs(p.z - z - vz * dt) < 1e-6);
  assert.ok(Math.abs(p.y - (y + vy * dt - 0.5 * 21 * dt ** 2)) < 1e-6);
  assert.ok(Math.abs(p.air.vy - (vy - 21 * dt)) < 1e-6);
  fly(p, 0, 0, true, 0.55);
  assert.ok(p.air.line);
  const early = fly(swingStart(), 0, 0, true, 0.3);
  const descent = early.air.vy;
  fly(early, 0, 0, false, 1 / 120);
  assert.ok(early.air.vy < descent && early.speed > 25);
  const ground = fly(early, 0, 0, false, 3);
  assert.ok(!ground.air && ground.y === undefined && canWalk(ground.x, ground.z));
  takeOff(ground);
  assert.ok(ground.air.vy > 0);
});

test("holding chains across buildings even with long frames", () => {
  const p = swingStart();
  const hooks = new Set();
  for (let i = 0; i < 120; i++) {
    fly(p, 0, 0, true, 0.1);
    if (p.air.line) hooks.add(p.air.line.hook);
    assert.ok(p.y >= roofHeight(p.x, p.z));
  }
  assert.ok(hooks.size >= 3);
  assert.ok(p.x < swingStart().x - 400);
  const q = swingStart();
  for (let i = 0; i < 720; i++) fly(q, 0, 0, true, 1 / 60);
  assert.ok(Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) < 0.01);
});

test("launching from every landmark keeps both the player and camera clear of buildings", () => {
  for (const place of places) {
    let p = spawn(place);
    takeOff(p);
    assert.ok(p.air.line, place.name);
    for (let i = 0; i < 180; i++) {
      p = fly(p, 0, 1, true, 0.1);
      const {
        eye: [x, y, z],
      } = chase(p, 1.5, false);
      assert.ok(Number.isFinite(p.x + p.y + p.z + p.speed), place.name);
      assert.ok(y >= roofHeight(x, z) && p.y >= roofHeight(p.x, p.z), place.name);
    }
    const street = streetLevel(p);
    assert.ok(canWalk(street.x, street.z));
    assert.ok(!street.air && street.y === undefined);
  }
});

test("a roof landing allows walking, a new launch or stepping off the edge", () => {
  const p = spawn({ point: [-240, -63], aim: [-240, -35] });
  p.y = 54;
  takeOff(p);
  p.air.vy = -7;
  fly(p, 0, 0, false, 0.5);
  assert.equal(p.y, 52);
  assert.ok(!p.air);
  const leave = structuredClone(p);
  const street = streetLevel(structuredClone(p));
  assert.ok(canWalk(street.x, street.z));
  takeOff(leave);
  fly(leave, 0, 0, true, 0.1);
  assert.ok(leave.y > 52);
  for (let i = 0; i < 20 && !p.air; i++) walkRoof(p, 1, 0, true, 0.1);
  assert.ok(p.air);
  fly(p, 0, 0, false, 0.2);
  assert.ok(p.y < 52);
});

test("diving and pumping change the next arc without changing free-flight speed on release", () => {
  const p = fly(swingStart(), 0, 0, true, 0.5);
  const coast = fly(structuredClone(p), 0, 0, false, 0.4);
  const dive = fly(structuredClone(p), 0, 1, false, 0.4);
  assert.ok(dive.y < coast.y && dive.air.vy < coast.air.vy);
  const pump = fly(structuredClone(p), 0, 1, true, 0.6);
  const neutral = fly(p, 0, 0, true, 0.6);
  assert.ok(pump.speed > neutral.speed);
});

test("a continuous swing crosses from the skyline into Vashi and can leave the old map", () => {
  const p = swingStart();
  for (let i = 0; i < 160; i++) fly(p, 0, 0, true, 0.1);
  assert.ok(inVashi(p.x, p.z));
  const q = spawn(places[1]);
  takeOff(q);
  for (let i = 0; i < 250; i++) fly(q, 0, 0, true, 0.1);
  assert.ok(!inVashi(q.x, q.z));
});

test("the inside corner by Assam Bhavan can be cleared without getting stuck", () => {
  const p = spawn({ point: [-161, 246], aim: [-158, 246.3] });
  takeOff(p);
  p.air.vy = 0;
  for (let i = 0; i < 70; i++) fly(p, 0, 0, true, 0.1);
  assert.ok(Math.hypot(p.x + 161, p.z - 246) > 30);
});
