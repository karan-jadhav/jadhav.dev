import { build } from "esbuild";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const here = (path) => new URL(path, import.meta.url);
const read = (path, format = "utf8") => readFile(here(path), format);
const { outputFiles } = await build({
  stdin: {
    contents: 'import {play} from "./game.js";play(document.querySelector("main"));',
    resolveDir: fileURLToPath(here(".")),
  },
  bundle: true,
  write: false,
  format: "iife",
  target: "es2022",
});
let fonts = "";
for (const [family, name, style] of [
  ["Display", "InstrumentSerif-Regular", "normal"],
  ["Display", "InstrumentSerif-Italic", "italic"],
  ["Body", "DMSans-Variable", "normal"],
]) {
  fonts += `@font-face{font-family:${family};font-style:${style};src:url(data:font/woff2;base64,${await read("../../public/fonts/" + name + ".woff2", "base64")})}`;
}
const markup = (await read("scene.html"))
  .replace("/#explore", "karan-jadhav.html#explore")
  .replace("/vashi-map.json", "#data");
const styles = await read("style.css");
await mkdir(here("../../build"), { recursive: true });
for (const inline of [false, true]) {
  const content = inline
    ? markup.replace(/<a .*?<\/a\s*>/s, '<span class="exit">Sector 30A</span>')
    : markup;
  const page = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Explore Vashi</title><meta name="viewport" content="width=device-width, initial-scale=1"><style>
 /* ${await read("../../public/fonts/InstrumentSerif-LICENSE.txt")} ${await read("../../public/fonts/DMSans-LICENSE.txt")} */
 ${fonts}
 html,body,main{margin:0;padding:0}
 .district{--font-body:Body;--font-display:Display}
 ${styles}
 main .district{height:${inline ? "clamp(510px,82vw,730px);border-radius:var(--radius,12px)" : "100dvh"}}
 </style></head><body><main>${content}</main><script>${outputFiles[0].text}</script></body></html>`;
  await writeFile(here("../../build/vashi" + (inline ? ".inline" : "") + ".html"), page);
}
