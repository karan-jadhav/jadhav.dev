import { shops, station, dividers, elevation } from "./streets.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { polygons, places, move, spawn, streetCamera, walkable, roofAt, limits } from "./district.mjs";

test("landmark pins are on the intended roofs and each street entrance is clear", () => {
  for (const place of places) {
    assert.equal(roofAt(...place.pin)?.id, place.id, place.name);
    assert.ok(walkable(...place.point), place.name);
    const player = spawn(place);
    assert.equal(streetCamera(player, 0, 5.6).back, 5.6);
    move(player, 1, 0, false, 0.15);
    assert.ok(player.speed > 0);
  }
});

test("the blue tower and the adjoining mall share their actual boundary", () => {
  const [, tower, mall] = places.map((place) => polygons.find((b) => b.id === place.id));
  assert.equal(tower.ring.filter(([x, z]) => mall.ring.some(([u, v]) => x === u && z === v)).length, 2);
  assert.ok(tower.height > mall.height);
});

test("concave roofs triangulate to the surveyed footprint area", () => {
  const cross = ([x, y], [u, v]) => x * v - u * y;
  for (const { id, ring, triangles, height } of polygons) {
    if (!height) continue;
    const area = Math.abs(ring.reduce((sum, p, i) => sum + cross(p, ring[(i + 1) % ring.length]), 0));
    let total = 0;
    for (let i = 0; i < triangles.length; i += 3) {
      const [a, b, c] = triangles.slice(i, i + 3).map((j) => ring[j]);
      total += Math.abs(cross(a, b) + cross(b, c) + cross(c, a));
    }
    assert.ok(Math.abs(area - total) < 0.1, String(id));
  }
});

test("walking is camera-relative, reversible and respects the district boundary", () => {
  const p = spawn();
  p.yaw = Math.PI / 2;
  const { x, z } = p;
  move(p, 1, 0, false, 1);
  assert.ok(Math.abs(p.x - x - 4.7) < 0.01);
  assert.ok(Math.abs(p.z - z) < 0.01);
  move(p, -1, 0, false, 1);
  assert.ok(Math.abs(p.x - x) < 0.01);
  move(p, 0, 1, true, 1);
  assert.ok(p.z < z - 10);
  assert.equal(walkable(limits[0] - 1, z), false);
});

test("running into the station stops at the wall even on long frames", () => {
  const p = spawn();
  for (let i = 0; i < 40; i++) {
    move(p, 1, 0, true, 0.22);
    assert.ok(walkable(p.x, p.z));
  }
  assert.ok(p.z > -155, "player did not enter the station");
});

test("a chase camera pulled up to a solid wall stays outside it", () => {
  const p = spawn();
  p.x = -33;
  p.z = -140;
  p.yaw = 0;
  const { eye, back } = streetCamera(p, 0.023, 5.6);
  assert.ok(back < 5.6);
  assert.equal(roofAt(eye[0], eye[2]), undefined);
});

test("the walk towards each landmark clears the planted dividers", () => {
  for (const place of places) {
    const p = spawn(place);
    const distance = Math.hypot(place.aim[0] - p.x, place.aim[1] - p.z) - 6;
    move(p, 1, 0, false, distance / 4.7);
    assert.ok(Math.abs(Math.hypot(p.x - place.aim[0], p.z - place.aim[1]) - 6) < 0.01, place.name);
  }
});

test("the shopfront and station plaza follow the mapped walls", () => {
  const [entrance, office, mall] = places.map((p) => polygons.find((b) => b.id === p.id));
  assert.deepEqual(station.point(0), entrance.ring[26]);
  assert.ok(Math.abs(station.project(...entrance.ring[27])[0] - station.length) < 0.001);
  assert.deepEqual(shops.point(0), mall.ring[0]);
  assert.ok(Math.abs(shops.project(...office.ring[4])[0] - shops.length) < 0.001);
  const [seam, offset] = shops.project(...mall.ring[1]);
  assert.ok(Math.abs(offset) < 0.3);
  assert.ok(Math.abs(seam - 84.5) < 0.2);
});

test("the planted strip stops walking, and the two openings stay passable", () => {
  const { center } = dividers.find((d) => d.axis === shops);
  for (const [u, clear] of [
    [40, false],
    [54, true],
    [80, false],
    [118, true],
  ]) {
    const p = spawn({ point: shops.point(u, center + 4), aim: shops.point(u, center - 4) });
    move(p, 1, 0, true, 0.73);
    const [, v] = shops.project(p.x, p.z);
    assert.equal(v < center, clear, String(u));
  }
});

test("the character and chase camera climb the three shop steps together", () => {
  const heights = [];
  const base = streetCamera(spawn(), 0.05, 5.6).eye[1];
  for (const v of [7, 6.2, 5.8, 5.4]) {
    const point = shops.point(24, v);
    const p = spawn({ point, aim: shops.point(24) });
    const h = elevation(...point);
    const camera = streetCamera(p, 0.05, 5.6);
    heights.push(h);
    assert.ok(Math.abs(camera.eye[1] - h - base) < 0.001);
  }
  assert.deepEqual(heights, [0, 0.18, 0.36, 0.54]);
});

test("walking straight from the IT Park pin climbs the corner steps and follows the side passage", () => {
  const office = places.find((place) => place.slug === "vishwaroop");
  const p = spawn(office);
  const heights = new Set();
  for (let i = 0; i < 250; i++) {
    move(p, 1, 0, false, 0.02);
    const [u, v] = shops.project(p.x, p.z);
    assert.ok(u > shops.length + 0.5 && u < shops.length + 3, "path should stay beside the tower");
    heights.add(elevation(p.x, p.z));
    if (v < -1) {
      assert.equal(elevation(p.x, p.z), 0.54);
      assert.equal(streetCamera(p, 0.058, 5.6).back, 5.6);
    }
  }
  assert.ok(shops.project(p.x, p.z)[1] < -8);
  assert.deepEqual([...heights], [0, 0.18, 0.36, 0.54]);
});

test("the ramp meets the landing and its railing separates it from the steps", () => {
  const point = (x, v) => shops.point(shops.length + x, v);
  const heights = [7, 4, 2, 0, -3].map((v) => elevation(...point(5, v)));
  assert.equal(heights[0], 0);
  assert.equal(heights.at(-1), 0.54);
  assert.ok(heights.every((y, i) => i === 0 || y > heights[i - 1]));
  assert.ok(walkable(...point(5, 2)));
  assert.ok(!walkable(...point(3.25, 2)));
  assert.ok(walkable(...point(3.25, -4)));
});

test("the office approach widens the starting shot and returns to the standard view", () => {
  const p = spawn(places.find((place) => place.slug === "vishwaroop"));
  const start = streetCamera(p, 0, 5.6);
  assert.ok(start.widen > 0 && start.pitch > 0);
  move(p, 1, 0, false, 3);
  const cam = streetCamera(p, 0, 5.6);
  assert.equal(cam.widen, 0);
  assert.equal(cam.pitch, 0);
  assert.ok(Math.abs(shops.project(cam.eye[0], cam.eye[2])[0] - shops.project(p.x, p.z)[0]) < 0.001);
  p.yaw = shops.yaw + Math.PI;
  const side = streetCamera(p, 0, 5.6);
  assert.ok(side.back < 5.6, "the planted fence should stop the camera");
});
