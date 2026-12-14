"use client";

import {
  useDeferredValue,
  useLayoutEffect,
  useRef,
  useState,
  ViewTransition,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Search, X } from "lucide-react";
import type { Post } from "contentlayer/generated";
import { formatDate } from "@/lib/site";
import { articleTextTransition } from "@/lib/transitions";
import { useNotebook } from "./NotebookState";

type ArchivePost = Pick<
  Post,
  | "slug"
  | "title"
  | "description"
  | "excerpt"
  | "illustration"
  | "date"
  | "tags"
  | "url"
  | "readingTime"
>;

const filters = [
  { label: "All", tag: "" },
  { label: "Databases", tag: "postgresql" },
  { label: "Python", tag: "python" },
  { label: "Vector search", tag: "vector-search" },
];

function topic(tags: string[]) {
  if (tags.includes("vector-search")) return "Vector search";
  if (tags.includes("postgresql")) return "PostgreSQL";
  if (tags.includes("python")) return "Python";
  return tags[0]?.replaceAll("-", " ");
}

export function WritingArchive({ posts }: { posts: ArchivePost[] }) {
  const { saved, remember } = useNotebook();
  const [query, setQuery] = useState(saved?.query ?? "");
  const [tag, setTag] = useState(saved?.tag ?? "");
  const [expanded, setExpanded] = useState(saved?.searchOpen ?? false);
  const searchOpen = expanded || query.length > 0;
  const searchInput = useRef<HTMLInputElement>(null);
  const searchButton = useRef<HTMLButtonElement>(null);
  const [returnPoint] = useState(saved);
  const returnLink = useRef<HTMLAnchorElement>(null);

  useLayoutEffect(() => {
    if (!returnPoint) return;
    returnLink.current?.focus({ preventScroll: true });
    window.scrollTo({ top: returnPoint.scrollY, behavior: "instant" });
  }, [returnPoint]);

  function toggleSearch() {
    if (searchOpen) {
      setQuery("");
      searchButton.current?.focus();
    } else {
      requestAnimationFrame(() => searchInput.current?.focus());
    }
    setExpanded(!searchOpen);
  }

  const term = useDeferredValue(query.trim().toLowerCase());
  const deferredTag = useDeferredValue(tag);
  const visible = posts.filter(
    (post) =>
      (!deferredTag || post.tags.includes(deferredTag)) &&
      [
        post.title,
        post.description,
        post.excerpt,
        topic(post.tags),
        ...post.tags,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term),
  );

  return (
    <>
      <div className={searchOpen ? "archive-tools expanded" : "archive-tools"}>
        <div
          className="filters"
          role="group"
          aria-label="Filter writing by topic"
        >
          {filters.map((filter) => (
            <button
              key={filter.label}
              type="button"
              aria-pressed={tag === filter.tag}
              onClick={() => setTag(filter.tag)}
            >
              {filter.label}
            </button>
          ))}
        </div>
        <button
          className="small-search"
          type="button"
          aria-expanded={searchOpen}
          aria-controls="notebook-search"
          aria-label={searchOpen ? "Close search" : "Search notes"}
          onClick={toggleSearch}
          ref={searchButton}
        >
          {searchOpen ? (
            <X aria-hidden="true" />
          ) : (
            <Search aria-hidden="true" />
          )}
        </button>
        <label className="finder" id="notebook-search">
          <Search size={18} aria-hidden="true" />
          <span className="sr-only">Search the notebook</span>
          <input
            ref={searchInput}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape" && searchOpen) toggleSearch();
            }}
            placeholder="Search notes"
          />
        </label>
      </div>
      <p className="sr-only" aria-live="polite">
        {visible.length} {visible.length === 1 ? "note" : "notes"}
        {term || deferredTag ? " found" : " in the notebook"}
      </p>
      <section aria-label="Articles">
        {visible.map((post) => {
          const subject = topic(post.tags);
          return (
            <ViewTransition
              key={post.slug}
              update="auto"
              enter="fade-in"
              exit="fade-out"
              default="none"
            >
              <article className="entry">
                <Link
                  href={post.url}
                  transitionTypes={["nav-forward"]}
                  ref={post.slug === returnPoint?.slug ? returnLink : undefined}
                  onNavigate={() =>
                    remember({
                      query,
                      tag,
                      searchOpen,
                      scrollY: window.scrollY,
                      slug: post.slug,
                    })
                  }
                >
                  <div className="illustration">
                    <Image
                      src={post.illustration ?? "/notebook/desk.svg"}
                      width={264}
                      height={168}
                      alt=""
                      unoptimized
                    />
                  </div>
                  <div>
                    <div className="info">
                      {subject && <b>{subject}</b>}
                      <time dateTime={post.date}>{formatDate(post.date)}</time>
                      <span>{post.readingTime} min</span>
                    </div>
                    <ViewTransition
                      name={`blog-title-${post.slug.replaceAll("/", "-")}`}
                      share={articleTextTransition}
                      default="none"
                    >
                      <h2>{post.title}</h2>
                    </ViewTransition>
                    <p>{post.excerpt ?? post.description}</p>
                  </div>
                  <ArrowUpRight className="open" size={21} aria-hidden="true" />
                </Link>
              </article>
            </ViewTransition>
          );
        })}
        {visible.length === 0 && (
          <ViewTransition enter="fade-in" exit="fade-out" default="none">
            <div className="no-results">
              <h2>No notes match.</h2>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setTag("");
                  searchInput.current?.focus();
                }}
              >
                Show all notes
              </button>
            </div>
          </ViewTransition>
        )}
      </section>
    </>
  );
}
