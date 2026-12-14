import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import { spawnSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { buffer } from "node:stream/consumers";
import { trainLines } from "../prototype/manifest.mjs";

const directory = new URL("../public/sounds/journey/", import.meta.url);
const clips = process.argv.slice(2);
if (clips.some((id) => !trainLines.some((line) => line.id === id))) throw Error("Unknown line");
if (!process.env.ELEVENLABS_API_KEY || spawnSync("ffmpeg", ["-version"]).status !== 0) {
  throw Error("Set ELEVENLABS_API_KEY and install ffmpeg first.");
}
const client = new ElevenLabsClient();
await mkdir(directory, { recursive: true });
for (const { id, speaker, direction, spoken } of trainLines) {
  if (clips.length && !clips.includes(id)) continue;
  const pa = speaker === "Announcement";
  try {
    const stream = await client.textToSpeech.convert(
      speaker === "Codex" ? "N2lVS1w4EtoT3dr4eOWO" : "nM1EZ8Mv8CpDqWxj9KSm",
      {
        text: "[" + direction + "] " + spoken,
        modelId: "eleven_v4",
        voiceSettings: { stability: 0.5, similarityBoost: 0.75 },
        outputFormat: "mp3_44100_128",
      },
      { maxRetries: 0 },
    );
    const trim = "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.04";
    const filter = [
      "highpass=f=80",
      trim,
      "areverse",
      trim,
      "areverse",
      pa ? "highpass=f=310,lowpass=f=3500,aecho=0.9:0.9:108:0.29" : "lowpass=f=9200",
      "acompressor=threshold=0.08:ratio=2:attack=8:release=110",
      "loudnorm=I=-17:TP=-2.5:LRA=7,aresample=44100",
    ].join(",");
    const mix = spawnSync(
      "ffmpeg",
      ["-v", "error", "-i", "pipe:0", "-af", filter, "-ac", "1", "-b:a", "96k", "-f", "mp3", "pipe:1"],
      { input: await buffer(stream) },
    );
    if (mix.status !== 0 || !mix.stdout.length) throw Error("Mix failed");
    await writeFile(new URL(id + ".mp3", directory), mix.stdout);
    console.log(id, (mix.stdout.length / 12000).toFixed(2));
  } catch (error) {
    console.error("Could not generate", id, error.statusCode ?? error.name);
    process.exitCode = 1;
    break;
  }
}
