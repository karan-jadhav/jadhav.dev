import test from "node:test";
import assert from "node:assert/strict";
import { trainLines, trainStop } from "./manifest.mjs";
import { trainAudio } from "./train-audio.mjs";

test("only the current half plays, with no stray audio after pause, replay or exit", async (t) => {
  const scheduled = [];
  class AudioContext {
    currentTime = 0;
    async resume() {}
    async close() {}
    createGain() {
      return { connect() {}, disconnect() {} };
    }
    createBuffer(_, size, rate) {
      const samples = new Float32Array(size);
      return { duration: size / rate, getChannelData: () => samples };
    }
    async decodeAudioData(bytes) {
      return { duration: 8, id: String.fromCharCode(...new Uint8Array(bytes)) };
    }
    createBufferSource() {
      return {
        connect() {},
        disconnect() {},
        stop() {
          this.stopped = true;
        },
        start(at, offset, span) {
          scheduled.push({ source: this, at, offset, span });
        },
      };
    }
  }
  globalThis.window = { AudioContext };
  t.after(() => {
    delete globalThis.window;
  });
  const clips = Object.fromEntries(trainLines.map(({ id }) => ["journey/" + id, btoa(id)]));
  const owner = new AbortController();
  let time = 0;
  const audio = trainAudio(() => time, clips, owner.signal);
  const settle = () => new Promise((resolve) => setImmediate(resolve));
  const active = () => scheduled.filter(({ source }) => !source.stopped);
  const speaking = () => active().filter(({ source }) => source.buffer.id);
  audio.play(time, false);
  audio.stop();
  await settle();
  assert.equal(active().length, 0);
  time = 2.95;
  audio.play(time, false);
  await settle();
  assert.equal(speaking()[0].source.buffer.id, "hello");
  assert.equal(speaking()[0].offset, 2);
  assert.equal(speaking().at(-1).source.buffer.id, "help");
  for (const cue of active()) assert.ok(cue.at + cue.span <= trainStop - time + 0.001);
  time = trainStop;
  audio.play(time, true);
  await settle();
  assert.equal(speaking()[0].source.buffer.id, "home");
  assert.equal(speaking().at(-1).source.buffer.id, "see");
  time = 0;
  audio.play(time, false);
  await settle();
  assert.equal(speaking()[0].source.buffer.id, "hello");
  owner.abort();
  assert.equal(active().length, 0);
});
