import { Mdx } from "@/components/mdx-components";
import { PageTransition } from "@/components/PageTransition";
import { AuthorLink } from "@/components/AuthorLink";
import { NotebookLink } from "@/components/NotebookState";
import { ReadingTools } from "@/components/ReadingTools";
import { allPosts } from "contentlayer/generated";
import { pgBouncerRuns, pgBouncerSlug } from "@/lib/pgbouncer.mjs";
import { site } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { articleTextTransition } from "@/lib/transitions";

import "./article.css";

const topics: Record<string, string> = {
  postgresql: "PostgreSQL",
  rag: "RAG",
  mdx: "MDX",
  python: "Python",
};

const articleDate = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});

export const dynamic = "force-static";

interface PostPageProps {
  params: Promise<{
    slug: string[];
  }>;
}

async function getPostFromParams(params: PostPageProps["params"]) {
  const resolvedParams = await params;
  const slug = resolvedParams.slug?.join("/");
  const post = allPosts.find((post) => post.slug === slug);

  if (!post || !post.published) {
    return null;
  }

  return post;
}

export async function generateMetadata({
  params,
}: PostPageProps): Promise<Metadata> {
  const post = await getPostFromParams(params);

  if (!post) {
    return {};
  }

  const title = post.seoTitle ?? post.title;
  const url = `https://jadhav.dev${post.url}`;
  const socialImage = `/api/og?slug=${encodeURIComponent(post.slug)}`;
  const publishedTime = new Date(post.date).toISOString();
  const modifiedTime = new Date(post.updated ?? post.date).toISOString();

  return {
    title,
    description: post.description,
    alternates: {
      canonical: post.url,
    },
    openGraph: {
      type: "article",
      locale: "en_US",
      url,
      siteName: "Karan Jadhav",
      title: `${title} | Karan Jadhav`,
      description: post.description,
      publishedTime,
      modifiedTime,
      authors: ["Karan Jadhav"],
      tags: post.tags,
      images: [
        {
          url: socialImage,
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      creator: "@IamKaranJadhav",
      title: `${title} | Karan Jadhav`,
      description: post.description,
      images: [
        {
          url: socialImage,
          alt: post.title,
        },
      ],
    },
    ...(post.noindex
      ? {
          robots: {
            index: false,
            follow: true,
            googleBot: {
              index: false,
              follow: true,
            },
          },
        }
      : {}),
  };
}

export async function generateStaticParams() {
  return allPosts.map((post) => ({
    slug: post.slug.split("/"),
  }));
}

export default async function PostPage({ params }: PostPageProps) {
  const post = await getPostFromParams(params);

  if (!post) {
    notFound();
  }

  const postUrl = `https://jadhav.dev${post.url}`;
  const modifiedDate = post.updated ?? post.date;
  const topic = post.tags[0];
  const relatedPosts = allPosts
    .filter(
      (candidate) =>
        candidate.published &&
        !candidate.noindex &&
        candidate.slug !== post.slug,
    )
    .map((candidate) => ({
      post: candidate,
      sharedTags: candidate.tags.filter((tag) => post.tags.includes(tag))
        .length,
    }))
    .filter(({ sharedTags }) => sharedTags > 0)
    .sort(
      (a, b) =>
        b.sharedTags - a.sharedTags ||
        new Date(b.post.date).getTime() - new Date(a.post.date).getTime(),
    )
    .slice(0, 3)
    .map(({ post: relatedPost }) => relatedPost);
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": `${postUrl}#article`,
        url: postUrl,
        mainEntityOfPage: postUrl,
        headline: post.title,
        description: post.description,
        image: `https://jadhav.dev/api/og?slug=${encodeURIComponent(post.slug)}`,
        datePublished: post.date,
        dateModified: modifiedDate,
        inLanguage: "en",
        author: {
          "@type": "Person",
          "@id": "https://jadhav.dev/#person",
          name: "Karan Jadhav",
          url: "https://jadhav.dev",
        },
        isPartOf: {
          "@type": "Blog",
          "@id": "https://jadhav.dev/blog#blog",
          name: "The notebook | Karan Jadhav",
        },
        keywords: post.tags,
        articleSection: post.tags,
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${postUrl}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: "https://jadhav.dev",
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Blog",
            item: "https://jadhav.dev/blog",
          },
          {
            "@type": "ListItem",
            position: 3,
            name: post.title,
            item: postUrl,
          },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: safe
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(articleJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <PageTransition key={post.slug}>
        <ReadingTools url={postUrl}>
          <main id="main">
            <article>
              <header className="intro" id="opening" tabIndex={-1}>
                <div className="column">
                  <ViewTransition
                    name={`blog-title-${post.slug.replaceAll("/", "-")}`}
                    share={articleTextTransition}
                    default="none"
                  >
                    <h1>
                      {post.title
                        .split(/(\b\d+(?:\.\d+)?[KM]?\b)/g)
                        .map((part, i) =>
                          i % 2 ? <em key={i}>{part}</em> : part,
                        )}
                    </h1>
                  </ViewTransition>
                  <div className="meta">
                    <time dateTime={post.date}>
                      <strong>{articleDate.format(new Date(post.date))}</strong>
                    </time>
                    {post.updated && post.updated !== post.date && (
                      <time dateTime={post.updated}>
                        Updated {articleDate.format(new Date(post.updated))}
                      </time>
                    )}
                    <span>{post.readingTime} min read</span>
                    {topic && (
                      <span className="topic">{topics[topic] ?? topic}</span>
                    )}
                  </div>
                </div>
                <div className="landscape" aria-hidden="true" />
              </header>

              <div className="column reading-column">
                <div className="article-body">
                  <Mdx
                    code={post.body.code}
                    runs={
                      post.slug === pgBouncerSlug
                        ? pgBouncerRuns(post.body.raw)
                        : undefined
                    }
                  />
                </div>
                <nav className="end" aria-label="Article navigation">
                  <NotebookLink>← All writing</NotebookLink>
                  <a href="#opening">Back to top ↑</a>
                </nav>
                {relatedPosts.length > 0 && (
                  <aside
                    className="article-related"
                    aria-labelledby="related-heading"
                  >
                    <h2 id="related-heading">Related notes</h2>
                    <ul>
                      {relatedPosts.map((relatedPost) => (
                        <li key={relatedPost.slug}>
                          <Link href={relatedPost.url}>
                            <span>{relatedPost.title}</span>
                            <span>{relatedPost.readingTime} min →</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </aside>
                )}

                <footer className="contact">
                  <AuthorLink />
                  <a href={`mailto:${site.email}`}>{site.email} ↗</a>
                </footer>
              </div>
            </article>
          </main>
        </ReadingTools>
      </PageTransition>
    </>
  );
}
