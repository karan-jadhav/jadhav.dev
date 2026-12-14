"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AuthorLink } from "./AuthorLink";

const links = [
  ["/blog", "Notebook"],
  ["/workshop", "Workshop"],
  ["/about", "About"],
  ["/now", "Now"],
];

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="site-header">
      <div className="site-header__inner">
        <AuthorLink />
        <nav className="site-nav" aria-label="Primary navigation">
          {links.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
