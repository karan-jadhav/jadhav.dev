import type { Metadata } from "next";
import Link from "next/link";
import { Portfolio } from "@/components/Portfolio";
import { site } from "@/lib/site";
import { profilePageJsonLd, websiteJsonLd } from "@/lib/structured-data";
import { portfolio } from "../../prototype/portfolio.mjs";

export const dynamic = "force-static";
export const metadata: Metadata = {
  title: { absolute: "Karan Jadhav · Senior Software Engineer in Navi Mumbai" },
  alternates: { canonical: "/" },
};

const homeJsonLd = {
  "@context": "https://schema.org",
  "@graph": [websiteJsonLd, profilePageJsonLd("/", site.description)],
};

export default async function Home() {
  const { scene, runs, styles, full } = await portfolio();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(homeJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <style>{`
        ${full}
        ${styles}
        body::after{display:none}
        .world:not([data-section]){background:url(/portfolio-dusk.webp) center / cover}
        .world:not([data-section]) :is(.actions,.profile-nav){visibility:hidden}
        .portfolio-fallback{position:absolute;bottom:5%;left:0;right:0;justify-content:center;flex-wrap:wrap;color:#fff3dc;gap:clamp(12px,4vw,30px);font-weight:600}
        .portfolio-fallback a{padding-block:12px}
        .portfolio-fallback a:hover{color:var(--gold)}
        #main:has(.world[data-section]) ~ .portfolio-fallback{display:none}
      `}</style>
      <Portfolio scene={scene.replaceAll(site.url + "/", "/")} runs={runs} />
      <nav className="portfolio-fallback" aria-label="Portfolio">
        <Link href="/about" prefetch={false}>
          About
        </Link>
        <Link href="/blog" prefetch={false}>
          Notebook
        </Link>
        <Link href="/workshop" prefetch={false}>
          Workshop
        </Link>
        <Link href="/now" prefetch={false}>
          Now
        </Link>
      </nav>
    </>
  );
}
