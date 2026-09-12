import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PageTransition } from "@/components/PageTransition";
import { personalPageMetadata, site } from "@/lib/site";
import { profilePageJsonLd } from "@/lib/structured-data";

const description =
  "I'm Karan, a backend engineer in Navi Mumbai. I work at Morningstar and write about my software experiments here.";

export const metadata = personalPageMetadata("About", description, "/about");

export default function AboutPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            ...profilePageJsonLd("/about", description),
          }).replace(/</g, "\\u003c"),
        }}
      />
      <SiteHeader />
      <PageTransition>
        <main id="main" className="shell personal-page">
          <header className="page-intro">
            <h1>
              Hello, I&apos;m <em>Karan.</em>
            </h1>
            <p>A software engineer in Navi Mumbai, India.</p>
          </header>
          <div className="personal-page-body">
            <div className="personal-prose">
              <p>
                Most of my work is on backends and data processing. I like
                digging into a slow query or a program that uses more memory
                than I expected.
              </p>
              <p>
                Recently, I tested what happens when PgBouncer fills one CPU
                core while Postgres still has capacity. That turned into an
                experiment with eight processes and a{" "}
                <Link href="/blog/pgbouncer-multicore-limit/pgbouncer-from-45k-to-210k-queries-per-second">
                  write-up
                </Link>
                . I use this site to keep track of work like that.
              </p>
              <p>
                For five years, I worked at Intensel on backend and data
                infrastructure for climate-risk products, including geospatial
                data and distributed processing.
              </p>
              <p>
                I&apos;m now a Senior Software Engineer at Morningstar, on the
                Index Technology team.
              </p>
              <h2>About this site</h2>
              <p>
                I wanted somewhere to put my own experiments and explain the
                results. The posts include the setup and measurements so you can
                see what I tested.
              </p>
              <p>
                You can find the code in the{" "}
                <Link href="/workshop">workshop</Link> and the write-ups in the{" "}
                <Link href="/blog">notebook</Link>. I keep a separate{" "}
                <Link href="/now">Now page</Link> for personal updates.
              </p>
              <h2>A little background</h2>
              <div className="career-entry">
                <span>Now</span>
                <div>
                  <h3>Morningstar</h3>
                  <p>Senior Software Engineer · Index Technology</p>
                </div>
              </div>
              <div className="career-entry">
                <span>Mar 2021 to May 2026</span>
                <div>
                  <h3>Intensel</h3>
                  <p>Software Engineer · Backend &amp; Data Infrastructure</p>
                  <p>
                    Climate-risk systems, geospatial data, and production
                    infrastructure.
                  </p>
                </div>
              </div>
              <div className="career-entry">
                <span>2020</span>
                <div>
                  <h3>University of Mumbai</h3>
                  <p>Bachelor of Computer Science</p>
                </div>
              </div>
            </div>
            <aside className="personal-aside">
              <p className="eyebrow">Based in</p>
              <p>
                Navi Mumbai, India
                <br />
                19.03° N, 73.03° E
              </p>
              <p>
                Currently at Morningstar.
                <br />
                Previously at Intensel.
              </p>
              <div className="aside-links">
                <a href={`mailto:${site.email}`}>Say hello ↗</a>
                <a href={site.github} target="_blank" rel="noreferrer">
                  Find me on GitHub ↗
                </a>
                <a href={site.linkedin} target="_blank" rel="noreferrer">
                  LinkedIn ↗
                </a>
              </div>
            </aside>
          </div>
        </main>
      </PageTransition>
      <SiteFooter />
    </>
  );
}
