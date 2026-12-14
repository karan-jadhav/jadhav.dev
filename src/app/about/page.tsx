import Link from "next/link";
import { PageIntro } from "@/components/PageIntro";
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
        <main id="main" className="personal-page about-page">
          <PageIntro
            title={
              <>
                Hello, I&apos;m <em>Karan.</em>
              </>
            }
          >
            Senior Software Engineer at Morningstar · Navi Mumbai, India
          </PageIntro>
          <div className="shell personal-page-body">
            <div className="personal-prose">
              <p>
                I work on Morningstar’s Index Technology team. I’m modernizing
                the systems behind CRSP’s historical financial data, from
                backend services and data processing to cloud infrastructure.
              </p>
              <p>
                Outside work, I like to investigate slow queries and programs
                that use more memory than I expect. When one PgBouncer process
                filled a CPU core while Postgres still had capacity, I tested
                what would happen with eight. Here’s the{" "}
                <Link href="/blog/pgbouncer-multicore-limit/pgbouncer-from-45k-to-210k-queries-per-second">
                  write-up
                </Link>
                .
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
