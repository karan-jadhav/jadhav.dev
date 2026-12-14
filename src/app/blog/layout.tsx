import { NotebookProvider } from "@/components/NotebookState";

// Keep archive state while moving between the notebook and its articles.
export default function BlogLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <NotebookProvider>{children}</NotebookProvider>;
}
