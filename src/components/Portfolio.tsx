"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArticleTitle } from "./ArticleTitle";
import { useNotebookOrigin, type NotebookOrigin } from "./NotebookOrigin";

type Run = { processes: number; qps: number; p99: string; cpu: number };

type Note = { slug: string; url: string; title: string; illustration?: string };

export function Portfolio({
  scene,
  runs,
  posts,
}: {
  scene: string;
  runs: Run[];
  posts: Note[];
}) {
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const { origin, remember } = useNotebookOrigin();
  // Snapshot the arrival, so opening a new note doesn't restart the world.
  const [arrival] = useState(() => origin);
  const [selected, select] = useState<Note | null>(() =>
    arrival?.animated
      ? (posts.find((post) => post.url === arrival.url) ?? null)
      : null,
  );
  // The renderer owns this subtree for its entire lifetime, including while
  // React mounts the selected article's shared heading above the canvas.
  const stage = useMemo(
    () => <div ref={root} dangerouslySetInnerHTML={{ __html: scene }} />,
    [scene],
  );
  useLayoutEffect(() => {
    const lifetime = new AbortController();
    const { signal } = lifetime;
    const host = root.current;
    const world = host?.querySelector<HTMLElement>(".world");
    if (!host || !world) return;
    const returning =
      arrival?.animated &&
      location.hash === arrival.bookmark &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Hold the article's heading over its dark background while WebGL starts.
    // The renderer takes over at the same coordinates on its first frame.
    if (returning) host.parentElement?.setAttribute("data-returning", "");
    void import("../../prototype/world.js")
      .then(({ mountPortfolio }) => {
        if (signal.aborted) return;
        mountPortfolio(world, runs, signal, null, {
          posts,
          select,
          prefetch: (url: string) => router.prefetch(url),
          returnUrl: returning ? arrival.url : null,
          push: (point: NotebookOrigin) => {
            remember(point);
            router.push(point.url, {
              transitionTypes: point.animated ? ["page-turn"] : [],
            });
          },
        });
        host.parentElement?.removeAttribute("data-returning");
      })
      .catch((error) => {
        if (signal.aborted) return;
        lifetime.abort();
        host.parentElement?.removeAttribute("data-returning");
        // A renderer failure can leave a half-initialized scene. Restore the
        // same static template and links that were served with the page.
        host.innerHTML = scene;
        console.error("Could not start the interactive portfolio", error);
      });
    return () => lifetime.abort();
  }, [scene, runs, posts, router, arrival, remember]);
  return (
    <main id="main">
      {stage}
      <div className="paper-title" aria-hidden="true">
        {selected && <ArticleTitle {...selected} printed />}
      </div>
    </main>
  );
}
