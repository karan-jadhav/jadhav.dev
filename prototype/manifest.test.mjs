import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  trainFrame,
  trainStop,
  trainEnd,
  trainLines,
  trainButton,
  lapStart,
  lapLength,
} from "./manifest.mjs";

test("the passenger introduces himself before the desk flashback and three identical passes", () => {
  assert.equal(trainFrame(1, false).caption.id, "hello");
  assert.equal(trainFrame(7, false).scene, "desk");
  const passes = [0, 1, 2].map((i) => trainFrame(lapStart + i * lapLength + 1.9, false, true));
  assert.deepEqual(
    passes.map((f) => f.caption.id),
    ["building", "again", "station"],
  );
  assert.deepEqual(
    passes.map((f) => f.pass),
    [0, 1, 2],
  );
  for (const frame of passes) {
    assert.equal(frame.scene, "compartment");
    assert.equal(trainFrame(frame.time + 0.2, false, true).pose, frame.pose);
  }
  assert.equal(trainFrame(28, false).scene, "shirt");
  assert.equal(trainFrame(30, false).caption.id, "missing");
});

test("the clock cannot pass Home until the visitor activates the button", () => {
  for (const reduced of [true, false]) {
    const stop = trainFrame(trainStop, false, reduced);
    assert.equal(stop.time, trainStop);
    assert.equal(stop.waiting, true);
    assert.equal(stop.caption, null);
    assert.equal(stop.scene, "map");
    assert.deepEqual(trainFrame(3600, false, reduced), stop);
    assert.equal(trainFrame(trainStop, true, reduced).waiting, false);
    assert.equal(trainFrame(42, true, reduced).caption.text, "Next station… Home.");
    assert.equal(trainFrame(45, true, reduced).scene, "platform");
    assert.equal(trainFrame(47, true, reduced).scene, "return");
  }
});

test("Replay arrives after No, and the last frame stays put", () => {
  assert.equal(trainFrame(52.2, true).caption.id, "no");
  assert.equal(trainFrame(trainButton - 0.1, true).replay, false);
  assert.equal(trainFrame(trainButton, true).replay, true);
  const last = trainFrame(trainEnd, true);
  assert.equal(last.ended, true);
  assert.equal(last.caption.id, "see");
  assert.deepEqual(trainFrame(Infinity, true), last);
  assert.equal(trainFrame(0, false).replay, false);
});

test("one caption and one full recording per turn, with breathing room", (t) => {
  if (spawnSync("ffprobe", ["-version"]).error?.code === "ENOENT") return t.skip("ffprobe unavailable");
  let previous = 0;
  for (const line of trainLines) {
    assert.ok(line.start > previous, line.id);
    assert.equal(trainFrame(line.start, line.start >= trainStop).caption.id, line.id);
    assert.ok(line.end <= trainStop || line.start > trainStop);
    const file = fileURLToPath(new URL("../public/sounds/journey/" + line.id + ".mp3", import.meta.url));
    const result = spawnSync("ffprobe", [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "csv=p=0",
      file,
    ]);
    assert.equal(result.status, 0, line.id);
    const length = Number(result.stdout);
    assert.ok(length > 0 && length <= line.end - line.start, line.id + " (" + length + "s)");
    previous = line.end;
  }
});
