"use client";

import { useMDXComponent } from "next-contentlayer2/hooks";
import Image from "next/image";
import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import { PgBouncerChart, type BenchmarkRuns } from "./PgBouncerChart";
import { useCopy } from "./useCopy";

function CodeBlock(
  props: React.ComponentProps<"pre"> & { "data-language"?: string },
) {
  const pre = useRef<HTMLPreElement>(null);
  const { copy, status } = useCopy();
  return (
    <>
      <div className="code-tools">
        <span>{props["data-language"]?.toUpperCase()}</span>
        <button
          type="button"
          onClick={() => copy(pre.current?.textContent ?? "")}
          aria-live="polite"
        >
          {status === "copied"
            ? "Copied"
            : status === "failed"
              ? "Select code to copy"
              : "Copy code"}
        </button>
      </div>
      <pre {...props} ref={pre} />
    </>
  );
}

function ArticleTable(props: React.ComponentProps<"table">) {
  const container = useRef<HTMLDivElement>(null);
  const table = useRef<HTMLTableElement>(null);
  const [label, setLabel] = useState<string>();
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    const area = container.current;
    const data = table.current;
    if (!area || !data) return;
    const headers = Array.from(data.tHead?.rows[0]?.cells ?? []);
    const description = headers.map((cell) => cell.textContent).join(", ");
    const update = () => {
      setAtEnd(area.scrollLeft + area.clientWidth >= area.scrollWidth - 1);
    };
    const observer = new ResizeObserver(() => {
      setLabel(
        area.scrollWidth > area.clientWidth + 1 ? description : undefined,
      );
      update();
    });
    observer.observe(area);
    observer.observe(data);
    area.addEventListener("scroll", update, { passive: true });
    return () => {
      area.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);

  function scrollColumns() {
    const area = container.current;
    const headers = table.current?.tHead?.rows[0]?.cells;
    if (!area || !headers?.length) return;
    const first = headers[0];
    const fixed =
      getComputedStyle(first).position === "sticky" ? first.offsetWidth : 0;
    const bounds = area.getBoundingClientRect();
    const next = Array.from(headers).find(
      (cell) => cell.getBoundingClientRect().right > bounds.right + 1,
    );
    const step = next
      ? next.getBoundingClientRect().left - bounds.left - fixed - 1
      : 0;
    const distance = step > 2 ? step : area.clientWidth - fixed;
    area.scrollTo({
      left: atEnd ? 0 : area.scrollLeft + distance,
    });
  }

  return (
    <>
      {label && (
        <div className="table-more">
          <button type="button" onClick={scrollColumns}>
            {atEnd ? (
              <>
                <span>←</span> First columns
              </>
            ) : (
              <>
                More columns <span>→</span>
              </>
            )}
          </button>
        </div>
      )}
      <div
        ref={container}
        className="article-table-wrap"
        role={label ? "region" : undefined}
        aria-label={label}
        tabIndex={label ? 0 : undefined}
      >
        <table ref={table} {...props} />
      </div>
    </>
  );
}

const components = {
  PgBouncerChart,
  h2: (props: React.ComponentProps<"h2">) => <h2 tabIndex={-1} {...props} />,
  pre: CodeBlock,
  code: ({ children, ...props }: React.ComponentProps<"code">) => (
    <code {...props}>
      {typeof children === "string" && children.includes("_")
        ? children.split("_").map((part, i) => (
            <Fragment key={i}>
              {i > 0 && (
                <>
                  _<wbr />
                </>
              )}
              {part}
            </Fragment>
          ))
        : children}
    </code>
  ),
  table: ArticleTable,
  th: (props: React.ComponentProps<"th">) => <th scope="col" {...props} />,
  a: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => {
    const isExternal =
      href?.startsWith("http://") || href?.startsWith("https://");

    if (isExternal) {
      return (
        <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
          {children}
          <span aria-hidden="true"> ↗</span>
        </a>
      );
    }

    return (
      <Link href={href || "#"} {...props}>
        {children}
      </Link>
    );
  },
  Image: ({
    src,
    alt,
    width,
    height,
    ...props
  }: React.ComponentProps<typeof Image>) => (
    <Image
      src={src}
      alt={alt || ""}
      width={width || 800}
      height={height || 400}
      {...props}
    />
  ),
  Figure: ({
    caption,
    src,
    alt,
    width,
    height,
    ...props
  }: React.ComponentProps<typeof Image> & { caption: React.ReactNode }) => (
    <figure>
      <Image
        src={src}
        alt={alt || ""}
        width={width || 800}
        height={height || 400}
        {...props}
      />
      <figcaption>{caption}</figcaption>
    </figure>
  ),
  Callout: ({
    children,
    type = "info",
  }: {
    children: React.ReactNode;
    type?: "info" | "warning" | "error";
  }) => (
    <div className={`article-callout article-callout--${type}`}>{children}</div>
  ),
};

interface MdxProps {
  code: string;
  runs?: BenchmarkRuns;
}

export function Mdx({ code, runs }: MdxProps) {
  const Component = useMDXComponent(code);

  // eslint-disable-next-line react-hooks/static-components -- MDX code is compiled into a component by the content pipeline.
  return <Component components={components} runs={runs} />;
}
