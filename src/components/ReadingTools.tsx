"use client";

import { Link as LinkIcon, List } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { AuthorLink } from "./AuthorLink";
import { NotebookLink } from "./NotebookState";
import { useCopy } from "./useCopy";

type Panel = "contents" | "settings";
type Section = { id: string; title: string };

function sectionInView(headings: HTMLElement[]) {
  // Match the root scroll padding, allowing for fractional pixel rounding.
  return (
    headings.filter((h) => h.getBoundingClientRect().top <= 102).at(-1)?.id ??
    "opening"
  );
}

export function ReadingTools({
  url,
  children,
}: {
  url: string;
  children: ReactNode;
}) {
  const reader = useRef<HTMLDivElement>(null);
  const tools = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLDivElement>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [current, setCurrent] = useState("opening");
  const [size, setSize] = useState<number>();
  const [serif, setSerif] = useState(false);
  const { copy, status } = useCopy();

  useEffect(() => {
    const article = reader.current?.querySelector(".article-body");
    if (!article) return;
    const update = () => {
      if (!progress.current) return;
      const rect = article.getBoundingClientRect();
      const range = Math.max(1, rect.height - window.innerHeight + 100);
      const fraction = Math.max(0, Math.min(1, (100 - rect.top) / range));
      progress.current.style.transform = `scaleX(${fraction})`;
    };
    const observer = new ResizeObserver(update);
    observer.observe(article);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  useEffect(() => {
    if (!panel) return;
    const headings = reader.current?.querySelectorAll<HTMLElement>(
      ".article-body h2[id]",
    );
    const follow = () => {
      if (headings) setCurrent(sectionInView([...headings]));
    };
    if (panel === "contents")
      window.addEventListener("scroll", follow, { passive: true });
    function dismiss(event: Event) {
      if (!tools.current?.contains(event.target as Node)) setPanel(null);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        tools.current
          ?.querySelector<HTMLButtonElement>('button[aria-expanded="true"]')
          ?.focus();
        setPanel(null);
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("scroll", follow);
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [panel]);

  function toggle(next: Panel) {
    if (panel === next) {
      setPanel(null);
      return;
    }
    if (next === "contents" && reader.current) {
      const headings = [
        ...reader.current.querySelectorAll<HTMLElement>(".article-body h2[id]"),
      ];
      setCurrent(sectionInView(headings));
      setSections([
        { id: "opening", title: "Introduction" },
        ...headings.map((h) => ({
          id: h.id,
          title: h.innerText,
        })),
      ]);
    }
    if (next === "settings" && !size && reader.current) {
      setSize(
        parseInt(
          getComputedStyle(reader.current).getPropertyValue("--size"),
          10,
        ),
      );
    }
    setPanel(next);
  }

  return (
    <div
      className={serif ? "notepage serif" : "notepage"}
      ref={reader}
      style={size ? ({ "--size": `${size}px` } as CSSProperties) : undefined}
    >
      <div className="bar">
        <div className="toolbar">
          <nav className="brand" aria-label="Breadcrumb">
            <AuthorLink />
            <span aria-hidden="true">/</span>
            <NotebookLink>Notebook</NotebookLink>
          </nav>
          <div className="tools" ref={tools}>
            <button
              type="button"
              className="contents-button"
              aria-controls="article-contents"
              aria-expanded={panel === "contents"}
              aria-label="Contents"
              title="Contents"
              onClick={() => toggle("contents")}
            >
              <List aria-hidden="true" />
              <span>Contents</span>
            </button>
            <nav
              id="article-contents"
              aria-label="On this page"
              className="popup"
              hidden={panel !== "contents"}
            >
              <span className="caption">On this page</span>
              {sections.map(({ id, title }) => (
                <a
                  href={`#${id}`}
                  key={id}
                  aria-current={current === id ? "location" : undefined}
                  onClick={() => setPanel(null)}
                >
                  {title}
                </a>
              ))}
            </nav>
            <span className="divider" />
            <button
              type="button"
              className="type-button"
              aria-controls="reading-settings"
              aria-expanded={panel === "settings"}
              title="Reading settings"
              aria-label="Reading settings"
              onClick={() => toggle("settings")}
            >
              Aa
            </button>
            <div
              id="reading-settings"
              className="popup"
              hidden={panel !== "settings"}
            >
              <span className="caption">Reading settings</span>
              <div className="font-choices" role="group" aria-label="Body font">
                <button
                  type="button"
                  aria-pressed={!serif}
                  onClick={() => setSerif(false)}
                >
                  Sans
                </button>
                <button
                  type="button"
                  aria-pressed={serif}
                  onClick={() => setSerif(true)}
                >
                  Serif
                </button>
              </div>
              {size && (
                <div className="size-row">
                  <button
                    type="button"
                    aria-label="Decrease text size"
                    disabled={size <= 15}
                    onClick={() => setSize(size - 1)}
                  >
                    −
                  </button>
                  <output>{size} px</output>
                  <button
                    type="button"
                    aria-label="Increase text size"
                    disabled={size >= 23}
                    onClick={() => setSize(size + 1)}
                  >
                    +
                  </button>
                </div>
              )}
            </div>
            <button
              type="button"
              title="Copy article link"
              aria-label="Copy article link"
              onClick={() => {
                setPanel(null);
                void copy(url);
              }}
            >
              <LinkIcon aria-hidden="true" />
            </button>
            <span className="feedback" role="status" hidden={panel !== null}>
              {status === "copied"
                ? "Article link copied"
                : status === "failed"
                  ? "Copy the URL from your address bar"
                  : ""}
            </span>
          </div>
        </div>
        <div className="reading-progress" aria-hidden="true" ref={progress} />
      </div>
      {children}
    </div>
  );
}
