"use client";

import Link from "next/link";
import { useNotebookOrigin } from "./NotebookOrigin";
import { createContext, useContext, useState, type ReactNode } from "react";

type ReturnPoint = {
  query: string;
  tag: string;
  searchOpen: boolean;
  scrollY: number;
  slug: string;
};

const NotebookContext = createContext<{
  saved: ReturnPoint | null;
  remember: (point: ReturnPoint) => void;
} | null>(null);

export function NotebookProvider({ children }: { children: ReactNode }) {
  const [saved, remember] = useState<ReturnPoint | null>(null);
  return (
    <NotebookContext value={{ saved, remember }}>{children}</NotebookContext>
  );
}

export function useNotebook() {
  const context = useContext(NotebookContext);
  if (!context) throw new Error("The notebook requires its blog layout.");
  return context;
}

export function NotebookLink({ children }: { children: ReactNode }) {
  const { saved } = useNotebook();
  // Leave scrolling to WritingArchive when there is a position to restore.
  return (
    <Link href="/blog" transitionTypes={["nav-back"]} scroll={!saved}>
      {children}
    </Link>
  );
}

export function ArticleNotebookLink() {
  const { origin } = useNotebookOrigin();
  if (!origin) return <NotebookLink>Notebook</NotebookLink>;
  return (
    <Link
      href={`/${origin.bookmark}`}
      transitionTypes={origin.animated ? ["page-turn"] : []}
    >
      {origin.bookmark === "#desk-notebook" ? "← Desk" : "← Notebook"}
    </Link>
  );
}
