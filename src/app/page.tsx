import { allPosts } from "contentlayer/generated";
import type { Metadata } from "next";
import Link from "next/link";
import { ViewTransition } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PageTransition } from "@/components/PageTransition";
import { GenerativeDrawing } from "@/components/GenerativeDrawing";
import { site, formatDate } from "@/lib/site";
import { articleTextTransition } from "@/lib/transitions";
import { profilePageJsonLd, websiteJsonLd } from "@/lib/structured-data";

export const dynamic = "force-static";
export const metadata: Metadata = { alternates: { canonical: "/" } };

const homeJsonLd = {
  "@context": "https://schema.org",
  "@graph": [websiteJsonLd, profilePageJsonLd("/", site.description)],
};

export default function Home() {
  const posts = allPosts
    .filter((post) => post.published && !post.noindex)
    .sort((a, b) => +new Date(b.date) - +new Date(a.date))
    .slice(0, 4);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(homeJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <SiteHeader />
      <PageTransition>
        <main id="main" className="home-page shell">
          <div className="home-introduction">
            <section className="home-hello" aria-labelledby="hello-heading">
              <p className="home-location">Navi Mumbai, India</p>
              <h1 id="hello-heading">
                Hey, I&apos;m <em>Karan.</em>
              </h1>
              <p>
                I write backend software. Lately I&apos;ve been spending a lot
                of time on Postgres and on figuring out why programs use so much
                memory.
              </p>
              <p>
                I keep my experiments and notes here. There&apos;s also a
                drawing you can play with, because I wanted one.
              </p>
              <p className="home-intro-links">
                <Link href="/about">A little about me</Link>
                <span aria-hidden="true">·</span>
                <a href={`mailto:${site.email}`}>Say hello</a>
              </p>
            </section>
            <div className="margin-drawing">
              <GenerativeDrawing />
            </div>
          </div>

          <div className="home-columns">
            <div className="home-notebook">
              <section
                aria-labelledby="writing-heading"
                className="home-writing"
              >
                <div className="notebook-heading">
                  <h2 id="writing-heading">Recent writing</h2>
                  <Link href="/blog">All notes ↗</Link>
                </div>
                <div className="home-entries">
                  {posts.map((post) => (
                    <article className="home-entry" key={post.slug}>
                      <time dateTime={post.date}>{formatDate(post.date)}</time>
                      <Link href={post.url} transitionTypes={["nav-forward"]}>
                        <ViewTransition
                          name={`blog-title-${post.slug.replaceAll("/", "-")}`}
                          share={articleTextTransition}
                          default="none"
                        >
                          <h3>{post.title}</h3>
                        </ViewTransition>
                      </Link>
                    </article>
                  ))}
                </div>
              </section>

              <section
                className="home-tinkering"
                aria-labelledby="tinkering-heading"
              >
                <h2 id="tinkering-heading">
                  Things I&apos;ve been tinkering with
                </h2>
                <p>
                  I tried loading{" "}
                  <Link
                    href="/blog/postgres-copy-ingest/1m-rows-into-postgres-in-1-29-seconds"
                    transitionTypes={["nav-forward"]}
                  >
                    a million rows into Postgres
                  </Link>{" "}
                  a few different ways. I also tested whether I could fit{" "}
                  <Link
                    href="/blog/turbovec-rag-vectors/turbovec-on-100m-rag-vectors"
                    transitionTypes={["nav-forward"]}
                  >
                    100 million vectors into less memory
                  </Link>
                  . In Python,{" "}
                  <Link
                    href="/blog/large-json-python/parser-speed-is-not-the-whole-problem"
                    transitionTypes={["nav-forward"]}
                  >
                    streaming the file changed memory use far more than
                    switching parsers
                  </Link>
                  .
                </p>
                <p>
                  The <Link href="/workshop">workshop</Link> has the code and a
                  PgBouncer benchmark you can click through.
                </p>
              </section>
            </div>

            <aside className="home-marginalia" aria-label="Personal updates">
              <section className="margin-update">
                <h2>Lately</h2>
                <time dateTime={site.nowUpdated}>September 2026</time>
                <p>
                  I&apos;ve joined{" "}
                  <span className="margin-emphasis">Morningstar</span> as a
                  Senior Software Engineer on the Index Technology team.
                </p>
                <p>Before this, I spent five years at Intensel.</p>
                <Link href="/now">What I&apos;m up to now ↗</Link>
              </section>
              <div className="margin-postscript">
                <span aria-hidden="true">↳</span>
                <p>I like dark mode. This site is staying that way.</p>
              </div>
            </aside>
          </div>
        </main>
      </PageTransition>
      <SiteFooter />
    </>
  );
}
