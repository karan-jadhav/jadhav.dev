import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { deskKeys, deskPrompt, dialogue, dialogueFrame, karanAt } from "./dialogue.mjs";

test("the prompt follows each keystroke, then waits for Codex", () => {
  const { prompt, reply } = dialogue.locals;
  assert.equal(deskKeys.length, deskPrompt.length + 1);
  assert.equal(dialogueFrame("locals", prompt).text, "");
  for (const [i, key] of deskKeys.entries()) {
    const frame = dialogueFrame("locals", prompt + key);
    assert.equal(frame.text, deskPrompt.slice(0, i + 1));
    assert.equal(frame.typing, i < deskPrompt.length);
    assert.equal(frame.speaking, false);
  }
  const sent = prompt + deskKeys.at(-1);
  assert.ok(reply - sent > 0.9);
  assert.equal(dialogueFrame("locals", sent).thinking, true);
  assert.equal(dialogueFrame("locals", reply).thinking, false);
  assert.equal(dialogueFrame("locals", reply).speaking, true);
  assert.equal(dialogueFrame("locals", reply + 1.52).followup, false);
  assert.equal(dialogueFrame("locals", reply + 1.8).followup, true);
  assert.equal(dialogueFrame("locals", reply + 2.52).ready, false);
});

test("each turn reserves reading time and reveals actions after the recorded line", () => {
  for (const [key, { prompt, reply, length }] of Object.entries(dialogue)) {
    assert.ok(reply - prompt >= 1, key);
    assert.equal(dialogueFrame(key, prompt).showPrompt, true);
    assert.equal(dialogueFrame(key, reply - 0.01).speaking, false);
    assert.equal(dialogueFrame(key, reply).speaking, true);
    assert.equal(dialogueFrame(key, reply + length - 0.01).ready, false);
    assert.equal(dialogueFrame(key, reply + length).ready, true);
    assert.equal(dialogueFrame(key, Infinity).ready, true);
  }
  assert.equal(dialogueFrame("locals", Infinity).text, deskPrompt);
});

test("Karan finishes each recording before Codex replies", (t) => {
  if (spawnSync("ffprobe", ["-version"]).error?.code === "ENOENT") return t.skip("ffprobe unavailable");
  const duration = (name) => {
    const file = fileURLToPath(new URL(`../public/sounds/${name}.mp3`, import.meta.url));
    const result = spawnSync("ffprobe", [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "csv=p=0",
      file,
    ]);
    assert.equal(result.status, 0, name);
    const seconds = Number(result.stdout);
    assert.ok(seconds > 0, name);
    return seconds;
  };
  for (const [name, turn] of Object.entries(dialogue)) {
    const end = karanAt(name) + duration("karan/" + name);
    assert.ok(karanAt(name) >= turn.prompt, name);
    assert.ok(turn.reply - end > 0.3, name + " needs more time before Codex answers");
    if (name === "locals") assert.ok(Math.abs(end - turn.prompt - deskKeys.at(-1)) < 0.2);
  }
  assert.ok(0.86 + duration("codex/vashi") < karanAt("station"));
});
