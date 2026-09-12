import { allPosts } from "contentlayer/generated";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PageTransition } from "@/components/PageTransition";
import { WritingArchive } from "@/components/WritingArchive";
import { personalPageMetadata } from "@/lib/site";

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
      <SiteHeader />
      <PageTransition>
        <main id="main" className="writing-index shell">
          <header className="page-intro">
            <h1>
              The <em>notebook.</em>
            </h1>
            <p>
              Notes from my software experiments. What I tried, what happened,
              and the code to run it yourself.
            </p>
          </header>
          <WritingArchive
            posts={posts.map(
              ({ slug, title, description, date, tags, url, readingTime }) => ({
                slug,
                title,
                description,
                date,
                tags,
                url,
                readingTime,
              }),
            )}
          />
        </main>
      </PageTransition>
      <SiteFooter />
    </>
  );
}
