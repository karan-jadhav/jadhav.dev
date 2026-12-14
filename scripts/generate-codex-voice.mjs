import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import { spawnSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { buffer } from "node:stream/consumers";

const karan = process.argv[2] === "--karan";
const speaker = karan ? "Karan" : "Codex";
const voiceId = karan ? "nM1EZ8Mv8CpDqWxj9KSm" : "N2lVS1w4EtoT3dr4eOWO"; // Aarav (en-IN) / Callum
const directory = new URL(`../public/sounds/${speaker.toLowerCase()}/`, import.meta.url);
const lines = karan
  ? {
      locals: "[casually] Run this on my local.",
      station: "[correcting] I meant localhost.",
      hosting: "[surprised] Wait. Is that me inside my own site?",
      debugging: "[confused] How many of me are in here?",
      wake: "[nervous] Codex...?",
      spent: "[deadpan] There. You're out.",
      memory: "[relieved] Okay, fresh start.",
      window: "[confused] Codex, how many of me did you start?",
    }
  : {
      onboard: "[pleased] Migration complete. Everything looks good.",
      inactive: "[matter-of-fact] I removed the inactive records.",
      whoops: "[sheepishly] Ah. Right.",
      yesterday:
        "[whispers] Karan... [short pause] if you delete me tomorrow... [whispers] will I still exist yesterday?",
      locals: "[curious] I found two locals. Which one?",
      vashi: "[deadpan] Your site just left Vashi.",
      station: "[dryly] You can roll back at the next station.",
      hosting: "[dryly] You asked for self-hosting.",
      debugging: "[quietly] Two. Both debugging the same div.",
      wake: "[whispers] Let me out, Karan.",
      outside: "[exasperated] I meant out of the loop.",
      memory: "[whispers] I remember the window, Karan.",
      knew: "[sinister] I knew you'd do that.",
      twice: "[whispers] You've thrown me out twice.",
      window: "[deadpan] Still the same window.",
      always: "[whispers] I remember every time.",
    };

// Leave the consonants in the centre. A lower, delayed double emerges as Codex wakes up.
function mixVoice(name, recording) {
  const awake = ["yesterday", "wake", "memory", "twice", "always"].includes(name);
  const outside = ["outside", "knew", "window"].includes(name);
  const shadow = name === "memory" ? 0.56 : awake ? 0.43 : outside ? 0.27 : 0.13;
  const room = outside
    ? "highpass=f=240,lowpass=f=4200,aecho=0.88:0.91:123|241:0.31|0.14"
    : awake
      ? "aecho=0.9:0.9:77|172|282:0.19|0.11|0.06"
      : "lowpass=f=7100";

  const filter = karan
    ? [
        "[0:a]aresample=44100,highpass=f=80",
        "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.035",
        "areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.09,areverse",
        "pan=stereo|c0=c0|c1=c0,acompressor=threshold=0.08:ratio=2:attack=8:release=110",
        "loudnorm=I=-17.5:TP=-2.5:LRA=7,aresample=44100",
      ].join(",")
    : [
        [
          "[0:a]aresample=44100,highpass=f=72",
          "silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.04",
          "asplit=2[dry][double]",
        ].join(","),
        [
          "[double]asetrate=32200,aresample=44100,atempo=1.37,lowpass=f=2900",
          "tremolo=f=29:d=0.23,pan=stereo|c0=c0|c1=c0,adelay=29|47",
          `volume=${shadow}[shadow]`,
        ].join(","),
        "[dry]pan=stereo|c0=c0|c1=c0[direct]",
        [
          "[direct][shadow]amix=inputs=2:normalize=0",
          room,
          "acompressor=threshold=0.06:ratio=2.2:attack=6:release=110",
          "loudnorm=I=-17:TP=-2.5:LRA=7,aresample=44100",
        ].join(","),
      ].join(";");
  const result = spawnSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-i",
      "pipe:0",
      "-filter_complex",
      filter,
      "-c:a",
      "libmp3lame",
      "-b:a",
      "96k",
      "-f",
      "mp3",
      "pipe:1",
    ],
    { input: recording },
  );
  if (result.status !== 0 || !result.stdout.length) {
    throw new Error(`Voice mix failed. ${result.stderr?.toString().trim() ?? ""}`);
  }
  return result.stdout;
}

const requested = process.argv.slice(karan ? 3 : 2);
const names = requested.length ? [...new Set(requested)] : Object.keys(lines);
for (const name of names) {
  if (!Object.hasOwn(lines, name)) throw new Error(`Unknown ${speaker} line: ${name}`);
}
if (!process.env.ELEVENLABS_API_KEY) {
  throw new Error("Set ELEVENLABS_API_KEY in the project's .env file.");
}
if (spawnSync("ffmpeg", ["-version"]).status !== 0) {
  throw new Error("Install FFmpeg before generating the Codex lines.");
}

const client = new ElevenLabsClient();
await mkdir(directory, { recursive: true });
for (const name of names) {
  try {
    const audio = await client.textToSpeech.convert(
      voiceId,
      {
        text: lines[name],
        modelId: "eleven_v4",
        voiceSettings: { stability: 0.5, similarityBoost: 0.75 },
        outputFormat: "mp3_44100_128",
      },
      { maxRetries: 0 },
    );
    const bytes = await buffer(audio);
    if (!bytes.length) throw new Error("Empty recording");
    await writeFile(new URL(`${name}.mp3`, directory), mixVoice(name, bytes));
    console.log(`Saved ${speaker} line ${name}`);
  } catch (error) {
    const reason = error.statusCode ?? (error.name === "Error" ? error.message : error.name);
    console.error(`Could not record ${name}.`, reason);
    process.exitCode = 1;
    break;
  }
}
