import { test } from "node:test";
import assert from "node:assert/strict";
import { pageFrame, paper, returnDuration, turnDuration, followsArticle } from "./page-turn.mjs";

test("the pen clears the notebook and the sheet passes the spine before the title appears", () => {
  let previous = pageFrame(0, 1);
  assert.equal(previous.approach + previous.lift + previous.ink + previous.zoom, 0);
  for (let ms = 0; ms < turnDuration; ms += 8) {
    const frame = pageFrame(ms, 1);
    for (const key of ["approach", "lift", "pen", "ink", "settle", "zoom"]) {
      assert.ok(frame[key] >= previous[key] && frame[key] <= 1);
    }
    if (frame.lift > 0.1) assert.equal(frame.pen, 1);
    if (frame.ink) {
      assert.equal(frame.approach, 1);
      assert.ok(frame.lift > 0.5);
    }
    assert.equal(frame.done, false);
    previous = frame;
  }
  assert.equal(pageFrame(turnDuration, 1).done, true);
});

test("the complete spread fits at the turn and the right page alone fills the final shot", () => {
  for (const aspect of [0.42, 0.65, 1, 1.45, 1.78, 2.4]) {
    const bounds = (t) => {
      const [x, y, z, yaw, pitch, f] = pageFrame(turnDuration * t, aspect).camera;
      assert.equal(pitch, -Math.PI / 2);
      assert.equal(yaw, 0);
      const half = (y - paper.y) * f;
      return { left: x - half * aspect, right: x + half * aspect, top: z - half, bottom: z + half };
    };
    const open = bounds(0.55);
    assert.ok(open.left < paper.x - paper.width && open.right > paper.x + paper.width);
    assert.ok(open.top < paper.z && open.bottom > paper.z + paper.height);
    const end = bounds(1);
    assert.ok(end.left > paper.x && end.right < paper.x + paper.width);
    assert.ok(end.top > paper.z && end.bottom < paper.z + paper.height);
    assert.deepEqual(end, bounds(2));
  }
});

test("only unmodified primary clicks and keyboard activations turn the page", () => {
  assert.equal(followsArticle({ button: 0 }), true);
  for (const key of ["metaKey", "altKey", "ctrlKey", "shiftKey", "defaultPrevented"]) {
    assert.equal(followsArticle({ button: 0, [key]: true }), false);
  }
  for (const button of [1, 2]) assert.equal(followsArticle({ button }), false);
});

test("the return follows the same lens, ink, pen and curl backwards at every aspect ratio", () => {
  for (const aspect of [0.46, 1.3, 2.35]) {
    for (let i = 0; i <= 64; i++) {
      const t = i / 64;
      const { done: arrived, ...returning } = pageFrame(t * returnDuration, aspect, true);
      const { done: opened, ...opening } = pageFrame((1 - t) * turnDuration, aspect);
      assert.deepEqual(returning, opening);
      assert.equal(arrived, i === 64);
      assert.equal(opened, i === 0);
    }
    assert.deepEqual(pageFrame(returnDuration + 500, aspect, true), pageFrame(returnDuration, aspect, true));
  }
});
