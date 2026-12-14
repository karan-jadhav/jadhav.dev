import { site } from "@/lib/site";
import { AuthorLink } from "./AuthorLink";

export function SiteFooter() {
  return (
    <footer className="site-footer shell">
      <AuthorLink />
      <nav aria-label="Elsewhere">
        <a href={site.github} target="_blank" rel="noreferrer">
          GitHub ↗
        </a>
        <a href={site.linkedin} target="_blank" rel="noreferrer">
          LinkedIn ↗
        </a>
        <a href={`mailto:${site.email}`}>Email ↗</a>
      </nav>
    </footer>
  );
}
