import { SiteHeader } from "@/components/SiteHeader";
import { allPosts } from "contentlayer/generated";
import { compareDesc } from "date-fns";
import type { Metadata } from "next";
import Link from "next/link";
import { ViewTransition } from "react";

export const dynamic = "force-static";

const description =
  "Notes from building and benchmarking backend and data systems.";

export const metadata: Metadata = {
  title: "Backend Engineering Blog",
  description,
  alternates: {
    canonical: "/blog",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/blog",
    siteName: "Karan Jadhav",
    title: "Backend Engineering Blog | Karan Jadhav",
    description,
    images: [
      {
        url: "/api/og?type=blog",
        width: 1200,
        height: 630,
        alt: "Karan Jadhav's backend engineering blog",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    creator: "@IamKaranJadhav",
    title: "Backend Engineering Blog | Karan Jadhav",
    description,
    images: [
      {
        url: "/api/og?type=blog",
        alt: "Karan Jadhav's backend engineering blog",
      },
    ],
  },
};

export default function BlogPage() {
  const posts = allPosts
    .filter((post) => post.published && !post.noindex)
    .sort((a, b) => compareDesc(new Date(a.date), new Date(b.date)));
  const blogJsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": "https://jadhav.dev/blog#blog",
    url: "https://jadhav.dev/blog",
    name: "Backend Engineering Blog | Karan Jadhav",
    description,
    inLanguage: "en",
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
    <div className="writing-site">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(blogJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <SiteHeader />

      <main className="writing-index">
        <header className="writing-index__intro">
          <div>
            <h1>Technical notes</h1>
          </div>
          <div className="writing-index__summary">
            <p>{description}</p>
            <span>
              {posts.length} published {posts.length === 1 ? "note" : "notes"}
            </span>
          </div>
        </header>

        <section className="writing-archive" aria-labelledby="archive-heading">
          <h2 id="archive-heading" className="sr-only">
            All notes
          </h2>
          {posts.length === 0 ? (
            <p className="writing-empty">No notes published yet.</p>
          ) : (
            posts.map((post) => (
              <article key={post.slug}>
                <Link href={post.url}>
                  <time dateTime={post.date}>
                    {new Date(post.date).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "short",
                      day: "2-digit",
                    })}
                  </time>
                  <div className="writing-archive__content">
                    <ViewTransition
                      name={`blog-title-${post.slug.replaceAll("/", "-")}`}
                    >
                      <h2>{post.title}</h2>
                    </ViewTransition>
                    <ViewTransition
                      name={`blog-description-${post.slug.replaceAll("/", "-")}`}
                      share="text-morph"
                      default="none"
                    >
                      <p>{post.description}</p>
                    </ViewTransition>
                    {post.tags && post.tags.length > 0 && (
                      <ul aria-label="Tags">
                        {post.tags.map((tag) => (
                          <li key={tag}>{tag}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <span>{post.readingTime} min</span>
                </Link>
              </article>
            ))
          )}
        </section>

        <footer className="writing-footer">
          <p>
            Written by <Link href="/">Karan Jadhav</Link>. Questions and
            corrections are welcome at{" "}
            <a href="mailto:karan@jadhav.dev">karan@jadhav.dev</a>.
          </p>
          <Link href="/">Back to profile</Link>
        </footer>
      </main>
    </div>
  );
}
