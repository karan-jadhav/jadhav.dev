import { ViewTransition } from "react";
import { articleTextTransition } from "@/lib/transitions";
import "../../prototype/paper.css";

export function ArticleTitle({
  slug,
  title,
  printed = false,
}: {
  slug: string;
  title: string;
  printed?: boolean;
}) {
  const Tag = printed ? "div" : "h1";
  return (
    <ViewTransition
      name={`blog-title-${slug.replaceAll("/", "-")}`}
      share={articleTextTransition}
      default="none"
    >
      <Tag className="article-title">
        {title
          .split(/(\b\d+(?:\.\d+)?[KM]?\b)/g)
          .map((part, i) => (i % 2 ? <em key={i}>{part}</em> : part))}
      </Tag>
    </ViewTransition>
  );
}
