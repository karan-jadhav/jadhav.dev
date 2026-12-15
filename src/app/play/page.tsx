import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Metadata } from "next";
import { District } from "./District";
import "../../../prototype/vashi/style.css";

export const metadata: Metadata = {
  title: "Vashi District",
  description:
    "Walk through Vashi or swing between rooftops around the station, Raghuleela Mall and Vishwaroop IT Park.",
  alternates: { canonical: "/play" },
  robots: { index: false },
};

export default async function Play() {
  const scene = await readFile(join(process.cwd(), "prototype/vashi/scene.html"), "utf8");
  return <District scene={scene} />;
}
