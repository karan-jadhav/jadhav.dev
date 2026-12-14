import { allPosts } from "contentlayer/generated";
import type { Metadata } from "next";
import Link from "next/link";
import { AuthorLink } from "@/components/AuthorLink";
import { PageTransition } from "@/components/PageTransition";
import { WritingArchive } from "@/components/WritingArchive";
import { personalPageMetadata, site } from "@/lib/site";
import "./notebook.css";

export const dynamic = "force-static";
const description =
  "Karan Jadhav's notes on PostgreSQL, Python, and vector search, with benchmark results and code.";
export const metadata: Metadata = personalPageMetadata(
  "The notebook",
  description,
  "/blog",
);

export default function BlogPage() {
  const posts = allPosts
    .filter((post) => post.published && !post.noindex)
    .sort((a, b) => +new Date(b.date) - +new Date(a.date));
  const blogJsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": "https://jadhav.dev/blog#blog",
    url: "https://jadhav.dev/blog",
    name: "The notebook | Karan Jadhav",
    description,
    inLanguage: "en",
    isPartOf: { "@id": "https://jadhav.dev/#website" },
    author: {
      "@type": "Person",
      "@id": "https://jadhav.dev/#person",
      name: "Karan Jadhav",
      url: "https://jadhav.dev",
    },
    blogPost: posts.map((post) => ({
      "@type": "BlogPosting",
      headline: post.title,
      url: `https://jadhav.dev${post.url}`,
      datePublished: post.date,
      dateModified: post.updated ?? post.date,
    })),
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(blogJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <PageTransition>
        <div className="notebook">
          <header className="top">
            <nav aria-label="Primary navigation">
              <AuthorLink />
              <div className="elsewhere">
                <Link href="/about">About</Link>
                <Link href="/workshop" className="workshop">
                  Workshop
                </Link>
                <a href={site.github} target="_blank" rel="noreferrer">
                  GitHub <span aria-hidden="true">↗</span>
                </a>
              </div>
            </nav>
          </header>
          <main id="main">
            <header className="cover">
              <svg
                className="horizon"
                viewBox="0 0 1480 330"
                aria-hidden="true"
              >
                <use href="/article-creek.svg#skyline" />
                <use href="/article-creek.svg#train" className="train" />
                <use href="/article-creek.svg#shore" />
              </svg>
              <div className="wrap">
                <h1>
                  My <em>notebook.</em>
                </h1>
                <p>Benchmarks I’ve run and the code to try them yourself.</p>
              </div>
            </header>
            <div className="wrap">
              <WritingArchive
                posts={posts.map((post) => ({
                  slug: post.slug,
                  title: post.title,
                  description: post.description,
                  excerpt: post.excerpt,
                  illustration: post.illustration,
                  date: post.date,
                  tags: post.tags,
                  url: post.url,
                  readingTime: post.readingTime,
                }))}
              />
            </div>
          </main>
          <footer className="wrap notebook-footer">
            <AuthorLink />
            <a href={`mailto:${site.email}`}>{site.email} ↗</a>
          </footer>
        </div>
      </PageTransition>
    </>
  );
}
