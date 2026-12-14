import Link from "next/link";
import { PageIntro } from "@/components/PageIntro";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="not-found">
        <PageIntro
          eyebrow="404"
          title={
            <>
              Page <em>not found.</em>
            </>
          }
        >
          The page may have moved, or the address might have a typo.
        </PageIntro>
        <nav className="shell" aria-label="Find your way back">
          <Link className="text-link" href="/">
            ← Back to the portfolio
          </Link>
          <Link className="text-link" href="/blog">
            Browse the notebook →
          </Link>
        </nav>
      </main>
      <SiteFooter />
    </>
  );
}
