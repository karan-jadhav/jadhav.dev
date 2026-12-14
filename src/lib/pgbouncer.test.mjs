import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { pgBouncerRuns, pgBouncerSlug } from "./pgbouncer.mjs";

const note = await readFile(new URL(`../../content/posts/${pgBouncerSlug}.mdx`, import.meta.url), "utf8");

test("the desk and article chart use the 256-client results, excluding the higher load", () => {
  assert.deepEqual(pgBouncerRuns(note), [
    { processes: 1, qps: 45122, p99: "8.19", cpu: 22 },
    { processes: 2, qps: 80788, p99: "4.57", cpu: 44 },
    { processes: 4, qps: 153369, p99: "2.76", cpu: 87 },
    { processes: 8, qps: 209779, p99: "2.36", cpu: 97 },
  ]);
});

test("an incomplete table fails the build before publishing a misleading chart", () => {
  const incomplete = note.replace(/^\| 4 \| 153,369 .*$/m, "");
  assert.throws(() => pgBouncerRuns(incomplete), /process counts/);
});
