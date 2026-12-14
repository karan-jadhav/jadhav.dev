import type { ReactNode } from "react";

export function PageIntro({
  title,
  children,
  eyebrow,
}: {
  title: ReactNode;
  children: ReactNode;
  eyebrow?: string;
}) {
  return (
    <header className="page-intro">
      <div className="shell">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        <p>{children}</p>
      </div>
    </header>
  );
}
