import { test } from "node:test";
import assert from "node:assert/strict";
import { daybreakFrame } from "./daybreak.mjs";

for (const reverse of [false, true]) {
  test(reverse ? "returning from Work" : "entering Work", () => {
    const start = daybreakFrame(0, reverse);
    const end = daybreakFrame(10, reverse);
    for (const key of ["camera", "desk"]) {
      assert.equal(start[key], 0);
      assert.equal(end[key], 1);
    }
    assert.equal(start.done, false);
    assert.equal(end.done, true);
    assert.equal(start.work, reverse);
    assert.equal(end.work, !reverse);
    assert.equal(start.text, 1);
    assert.equal(end.text, 1);
    assert.equal(start.sky, Number(!reverse));
    assert.equal(end.sky, Number(reverse));
    assert.equal(start.sunrise, Number(reverse));
    assert.equal(end.sunrise, Number(!reverse));
    let prev = start;
    for (let i = 1; i <= 150; i++) {
      const frame = daybreakFrame(i / 100, reverse);
      assert.ok(frame.camera >= prev.camera && frame.desk >= prev.desk);
      assert.equal(frame.sky * frame.sunrise, 0, "only one sun can be visible");
      if (prev.work !== frame.work) assert.equal(frame.text, 0, "swap copy at the fade minimum");
      prev = frame;
    }
  });
}
