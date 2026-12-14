import Link from "next/link";
import { PageIntro } from "@/components/PageIntro";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PageTransition } from "@/components/PageTransition";
import { personalPageMetadata, site, formatDate } from "@/lib/site";

export const metadata = personalPageMetadata(
  "Now",
  "I've joined Morningstar's Index Technology team. An update on work and my recent software experiments, September 2026.",
  "/now",
);

export default function NowPage() {
  return (
    <>
      <SiteHeader />
      <PageTransition>
        <main id="main" className="personal-page now-page">
          <PageIntro
            title={
              <>
                What I&apos;m up to <em>now.</em>
              </>
            }
          >
            A September update from Navi Mumbai.
          </PageIntro>
          <div className="shell personal-page-body">
            <div className="personal-prose">
              <div className="now-date">
                <span className="status-dot" />
                <span>
                  Updated{" "}
                  <time dateTime={site.nowUpdated}>
                    {formatDate(site.nowUpdated, true)}
                  </time>
                </span>
              </div>
              <h2>Starting at Morningstar</h2>
              <p>
                I&apos;ve joined Morningstar as a Senior Software Engineer on
                the Index Technology team. After five years at Intensel,
                I&apos;m getting to know a new team and a new set of systems.
              </p>
              <h2>Recent experiments</h2>
              <p>
                I&apos;ve been testing PostgreSQL performance and working with
                large datasets in Python. The results left me with a few things
                to think about.
              </p>
              <ul className="now-topics">
                <li>
                  When does adding more processes help, and when does it just
                  move the bottleneck?
                </li>
                <li>
                  How much memory does a program need before it can do anything
                  useful?
                </li>
                <li>
                  What happens to search latency when a vector index grows from
                  10 million records to 100 million?
                </li>
              </ul>
              <p>
                You can read the results in the{" "}
                <Link href="/blog">notebook</Link> and find the code in the{" "}
                <Link href="/workshop">workshop</Link>.
              </p>
              <h2>Working on this site</h2>
              <p>
                I&apos;m changing this site to feel more personal. Dark
                backgrounds, my writing, and a few things to play with.
              </p>
              <p>
                The drawing in the workshop generates a new set of lines each
                time you change it. If you like one, you can download it as an
                SVG.
              </p>
              <Link href="/workshop#drawing" className="text-link">
                Try the drawing ↗
              </Link>
            </div>
            <aside className="personal-aside">
              <p className="eyebrow">About this page</p>
              <p>
                This is what I&apos;m doing at the time of writing. I&apos;ll
                update it when things change.
              </p>
              <p>Last written in September 2026.</p>
              <div className="aside-links">
                <Link href="/about">The longer introduction ↗</Link>
                <a href={`mailto:${site.email}`}>
                  What&apos;s happening with you? ↗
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
