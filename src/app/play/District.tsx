"use client";

import { useEffect, useRef } from "react";
import { play } from "../../../prototype/vashi/game.js";

export function District({ scene }: { scene: string }) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const host = root.current;
    if (!host) return;
    return play(host);
  }, []);
  return (
    <main
      ref={root}
      id="main"
      style={{ height: "100dvh", minHeight: 320 }}
      dangerouslySetInnerHTML={{ __html: scene }}
    />
  );
}
