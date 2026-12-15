import { test } from "node:test";
import assert from "node:assert/strict";
import { places, move, spawn, streetCamera } from "./district.mjs";
import { tile, nearby, buildingAt, canWalk, size, core } from "./world.mjs";
import { frustum } from "./draw.js";
import { skyline } from "./skyline.js";

test("the central district retains its landmarks and has no generated buildings", () => {
  for (const place of places) {
    assert.equal(tile(Math.floor(place.pin[0] / size), Math.floor(place.pin[1] / size)), undefined);
    assert.equal(buildingAt(...place.pin).id, place.id);
    assert.ok(canWalk(...place.point));
  }
  let count = 0;
  nearby(0, 0, 300, () => count++);
  assert.equal(count, 0);
});

test("regenerating an evicted block reproduces the same street and roof geometry", () => {
  for (const [i, j] of [
    [-13, 7],
    [14, -3],
    [156431, 51413],
    [-110299, -67201],
  ]) {
    const first = tile(i, j);
    const next = tile(i + 16, j);
    assert.notDeepEqual(
      first.towers.map((t) => t.height),
      next.towers.map((t) => t.height),
    );
    const again = tile(i, j);
    assert.notStrictEqual(again, first);
    assert.deepEqual(again, first);
    for (const b of again.towers) {
      assert.equal(buildingAt(b.x, b.z), b);
      assert.ok(!canWalk(b.x, b.z));
      assert.ok(
        b.left > again.x + 10 &&
          b.right < again.x + size - 10 &&
          b.bottom > again.z + 10 &&
          b.top < again.z + size - 10,
      );
      assert.ok(
        !again.towers.some(
          (t) => t !== b && t.left < b.right && t.right > b.left && t.bottom < b.top && t.top > b.bottom,
        ),
      );
    }
  }
});

test("walking crosses the former boundary and stops at procedural facades", () => {
  const p = spawn({ point: [core[2] - 0.1, 0], aim: [core[2], 0] });
  move(p, 1, 0, true, 2, canWalk);
  assert.ok(p.x > core[2]);
  const b = tile(-40, 11).towers[0];
  const q = spawn({ point: [b.left - 5, b.z], aim: [b.x, b.z] });
  move(q, 1, 0, true, 1, canWalk);
  assert.ok(q.x < b.left && q.x > b.left - 0.25);
  q.yaw += Math.PI;
  const { eye, back } = streetCamera(q, 0, 5.6, buildingAt);
  assert.ok(back < 1 && canWalk(eye[0], eye[2]));
});

test("the renderer reuses buffers over repeated trips and builds in local coordinates", () => {
  let uploads = 0,
    updates = 0;
  const draw = skyline({
    visible: () => true,
    upload() {
      uploads++;
      return {};
    },
    update(buffer, m) {
      updates++;
      assert.ok(m.data.length > 0);
      for (let i = 0; i < m.data.length; i += 12)
        assert.ok(Math.abs(m.data[i]) <= size + 1 && Math.abs(m.data[i + 2]) <= size + 1);
    },
    draw() {},
  });
  const render = (i) => draw({ eye: [i * size, 220, 0], yaw: 0, center: [i * size, 0] }, 0);
  render(100000);
  const count = updates;
  render(100000);
  assert.equal(updates, count);
  for (let k = 1; k <= 3; k++) render(100000 + k * 16);
  assert.equal(uploads, count);
  assert.ok(uploads > 0 && uploads <= 256);
});

test("the camera skips off-screen blocks but retains one that crosses the edge", () => {
  const seen = frustum([0, 0, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0], 1, 0.5);
  assert.ok(!seen(0, 0, -80, 8, 10, 5));
  assert.ok(!seen(100, 0, 50, 5, 10, 5));
  assert.ok(!seen(0, 70, 50, 10, 10, 10));
  assert.ok(seen(56, 0, 50, 10, 10, 5));
  assert.ok(seen(0, 30, 50, 10, 10, 5));
});
