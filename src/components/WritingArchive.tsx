"use client";

import { useDeferredValue, useState, ViewTransition } from "react";
import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";
import { NoteArt } from "./NoteArt";
import { formatDate, postKind } from "@/lib/site";
import { articleTextTransition } from "@/lib/transitions";

export type ArchivePost = {
  slug: string;
  title: string;
  description: string;
  date: string;
  tags: string[];
  url: string;
  readingTime: number;
};
const filters = [
  { label: "Everything", tag: "" },
  { label: "Databases", tag: "postgresql" },
  { label: "Python", tag: "python" },
  { label: "Vector search", tag: "vector-search" },
];

export function WritingArchive({ posts }: { posts: ArchivePost[] }) {
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState("");
  const deferredQuery = useDeferredValue(query);
  const deferredTag = useDeferredValue(tag);
  const visible = posts.filter(
    (post) =>
      (!deferredTag || post.tags.includes(deferredTag)) &&
      `${post.title} ${post.description} ${post.tags.join(" ")}`
        .toLowerCase()
        .includes(deferredQuery.trim().toLowerCase()),
  );
  return (
    <>
      <div className="archive-tools">
        <div
          className="archive-filters"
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
        <label className="archive-search">
          <Search size={15} />
          <span className="sr-only">Search the notebook</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes"
          />
        </label>
      </div>
      <p className="archive-count" aria-live="polite">
        {visible.length} {visible.length === 1 ? "note" : "notes"}
        {deferredQuery || deferredTag ? " found" : " in the notebook"}
      </p>
      <div className="writing-archive" aria-label="Articles">
        {visible.map((post) => (
          <ViewTransition
            key={post.slug}
            update="auto"
            enter="fade-in"
            exit="fade-out"
            default="none"
          >
            <article className="archive-entry">
              <Link href={post.url} transitionTypes={["nav-forward"]}>
                <time dateTime={post.date}>{formatDate(post.date)}</time>
                <div>
                  <ViewTransition
                    name={`blog-title-${post.slug.replaceAll("/", "-")}`}
                    share={articleTextTransition}
                    default="none"
                  >
                    <h2>{post.title}</h2>
                  </ViewTransition>
                  <ViewTransition
                    name={`blog-description-${post.slug.replaceAll("/", "-")}`}
                    share={articleTextTransition}
                    default="none"
                  >
                    <p>{post.description}</p>
                  </ViewTransition>
                  <div className="archive-entry-meta">
                    <span>{postKind(post.tags)}</span>
                    <span>{post.readingTime} min read</span>
                  </div>
                </div>
                <NoteArt kind={post.tags.join(" ")} />
                <ArrowUpRight size={19} />
              </Link>
            </article>
          </ViewTransition>
        ))}
        {visible.length === 0 && (
          <ViewTransition enter="fade-in" exit="fade-out" default="none">
            <div className="archive-empty">
              <h2>No matching notes.</h2>
              <p>Try another search or clear the filters.</p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setTag("");
                }}
              >
                Show all writing
              </button>
            </div>
          </ViewTransition>
        )}
      </div>
    </>
  );
}
