import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="shell not-found">
        <p className="eyebrow">404</p>
        <h1>
          Can&apos;t find
          <br />
          <em>that page.</em>
        </h1>
        <p>The page may have moved, or the address might have a typo.</p>
        <Link className="text-link" href="/">
          Back to the homepage ↗
        </Link>
      </main>
      <SiteFooter />
    </>
  );
}
