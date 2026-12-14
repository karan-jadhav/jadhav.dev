import { build } from "esbuild";
import { portfolio } from "./portfolio.mjs";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { trainLines } from "./manifest.mjs";
import { dialogue } from "./dialogue.mjs";

const here = (path) => new URL(path, import.meta.url);
const read = (path, encoding = "utf8") => readFile(here(path), encoding);
const assets = {};
// Bundle only the recordings used by this edition of the portfolio.
for (const name of [
  "locals",
  "vashi",
  "station",
  "hosting",
  "debugging",
  "wake",
  "outside",
  "memory",
  "knew",
  "twice",
  "window",
  "always",
]) {
  assets["codex/" + name] = await read("../public/sounds/codex/" + name + ".mp3", "base64");
}
for (const name of Object.keys(dialogue)) {
  assets["karan/" + name] = await read("../public/sounds/karan/" + name + ".mp3", "base64");
}
for (const { id } of trainLines)
  assets["journey/" + id] = await read("../public/sounds/journey/" + id + ".mp3", "base64");
assets["machine-awakening"] = await read("../public/sounds/machine-awakening.mp3", "base64");
const font = async (family, name, style = "normal") =>
  `@font-face{font-family:${family};src:url(data:font/woff2;base64,${await read("../public/fonts/" + name + ".woff2", "base64")}) format("woff2");font-style:${style};font-display:swap}`;
const fonts = [
  "/* " + (await read("../public/fonts/InstrumentSerif-LICENSE.txt")) + " */",
  await font("Instrument", "InstrumentSerif-Regular"),
  await font("Instrument", "InstrumentSerif-Italic", "italic"),
  "/* " + (await read("../public/fonts/DMSans-LICENSE.txt")) + " */",
  await font("DM", "DMSans-Variable"),
].join("\n");
const { html, runs, styles, full } = await portfolio();
const bundle = await build({
  stdin: {
    contents: `import {mountPortfolio} from "./world.js";
      mountPortfolio(document.querySelector(".world"), ${JSON.stringify(runs)}, new AbortController().signal, ${JSON.stringify(assets)});`,
    resolveDir: fileURLToPath(here("./")),
  },
  write: false,
  bundle: true,
  format: "iife",
  target: "es2022",
});
const scripts = bundle.outputFiles[0].text;
const portableStyles = styles.replace(
  "/portfolio-dusk.webp",
  "data:image/webp;base64," + (await read("../public/portfolio-dusk.webp", "base64")),
);
await mkdir(here("../build/"), { recursive: true });
for (const inline of [false, true]) {
  const name = "karan-jadhav" + (inline ? ".inline" : "") + ".html";
  const style = (inline ? "" : full) + fonts + portableStyles;
  const file = html
    .replace("<!-- styles -->", () => "<style>" + style + "</style>")
    .replace("<!-- scripts -->", () => "<script>" + scripts + "</script>");
  const target = here("../build/" + name);
  await writeFile(target, file);
  const story = here("../build/" + name.replace("karan-jadhav", "next-stop"));
  await writeFile(story, file.replace("<body>", "<body data-train>"));
  console.log(fileURLToPath(story));
  console.log(fileURLToPath(target));
}
