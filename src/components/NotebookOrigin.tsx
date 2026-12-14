"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, useState, type ReactNode } from "react";

export type NotebookOrigin = {
  url: string;
  bookmark: "#notebook" | "#desk-notebook";
  animated: boolean;
};

const Origin = createContext<{
  origin: NotebookOrigin | null;
  remember: (point: NotebookOrigin | null) => void;
} | null>(null);

// Only a trip between the portfolio and the selected article owns a page
// turn. A fresh tab, the archive and related articles take the normal route.
export function NotebookOriginProvider({ children }: { children: ReactNode }) {
  const [origin, remember] = useState<NotebookOrigin | null>(null);
  const pathname = usePathname();
  if (origin && pathname !== "/" && pathname !== origin.url) remember(null);

  return <Origin value={{ origin, remember }}>{children}</Origin>;
}

export function useNotebookOrigin() {
  const value = useContext(Origin);
  if (!value)
    throw new Error("Notebook navigation requires a portfolio layout.");
  return value;
}
