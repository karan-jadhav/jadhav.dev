"use client";

import { useEffect, useRef } from "react";

type Run = { processes: number; qps: number; p99: string; cpu: number };

export function Portfolio({ scene, runs }: { scene: string; runs: Run[] }) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const lifetime = new AbortController();
    const { signal } = lifetime;
    const host = root.current;
    const world = host?.querySelector<HTMLElement>(".world");
    if (!host || !world) return;
    void import("../../prototype/world.js")
      .then(({ mountPortfolio }) => {
        if (!signal.aborted) mountPortfolio(world, runs, signal);
      })
      .catch((error) => {
        if (signal.aborted) return;
        lifetime.abort();
        // A renderer failure can leave a half-initialized scene. Restore the
        // same static template and links that were served with the page.
        host.innerHTML = scene;
        console.error("Could not start the interactive portfolio", error);
      });
    return () => lifetime.abort();
  }, [scene, runs]);
  return (
    <main id="main" ref={root} dangerouslySetInnerHTML={{ __html: scene }} />
  );
}
