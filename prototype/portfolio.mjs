import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { pgBouncerRuns, pgBouncerSlug } from "../src/lib/pgbouncer.mjs";

// Trusted local templates, shared by the Next homepage and portable edition.
export async function portfolio() {
  const read = (file) => readFile(join(process.cwd(), "prototype", file), "utf8");
  // Keep the desk experiment in step with the published 256-client results.
  const note = await read(`../content/posts/${pgBouncerSlug}.mdx`);
  const runs = pgBouncerRuns(note);
  const html = (await read("index.html"))
    .replace("<!-- Profile -->", await read("profile.html"))
    .replace("<!-- Journey -->", await read("journey.html"));

  const styles = (await Promise.all(["world.css", "journey.css", "profile.css"].map(read))).join("\n");
  const full = await read("full.css");
  const scene = html.match(/<main>([\s\S]*?)<\/main>/)?.[1];
  if (!scene) throw Error("Missing portfolio scene");
  return { runs, html, scene, styles, full };
}
