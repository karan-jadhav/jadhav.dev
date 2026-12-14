import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import { mkdir, writeFile } from "node:fs/promises";
import { buffer } from "node:stream/consumers";

const directory = new URL("../public/sounds/", import.meta.url);
const destination = new URL("machine-awakening.mp3", directory);

if (!process.env.ELEVENLABS_API_KEY) {
  throw new Error("Set ELEVENLABS_API_KEY in the project’s .env file.");
}

// Generate once during sound design. Replaying the scene only reads the MP3.
const client = new ElevenLabsClient();
await mkdir(directory, { recursive: true });
try {
  const audio = await client.textToSoundEffects.convert(
    {
      modelId: "eleven_text_to_sound_v3",
      text: "A single sci-fi horror sting. A heavy steel camera iris snaps open immediately, inches away. A massive damaged servo inhales and growls through a distorted speaker, dropping in pitch. A thin electrical whine sputters and dies in a small dark room. Close and tactile, unsettling, no speech, no music.",
      durationSeconds: 3,
      promptInfluence: 0.55,
      outputFormat: "mp3_44100_128",
    },
    { maxRetries: 0 },
  );
  const bytes = await buffer(audio);
  if (!bytes.length) throw new Error("Empty sound effect");
  await writeFile(destination, bytes);
  console.log("Saved public/sounds/machine-awakening.mp3");
} catch (error) {
  // Do not dump request headers or other credentials into the terminal.
  console.error("Could not generate the machine sound.", error.statusCode ?? error.name);
  process.exitCode = 1;
}
