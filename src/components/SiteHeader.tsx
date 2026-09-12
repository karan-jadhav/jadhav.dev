"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  ["/blog", "Writing"],
  ["/workshop", "Workshop"],
  ["/about", "About"],
  ["/now", "Now"],
];

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link
          href="/"
          className="site-header__brand"
          aria-label="Karan Jadhav, home"
          transitionTypes={["nav-back"]}
        >
          <span>
            Karan Jadhav
            <span className="header-home-mark" aria-hidden="true">
              ∗
            </span>
          </span>
        </Link>
        <nav className="site-nav" aria-label="Primary navigation">
          {links.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname.startsWith(href) ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
