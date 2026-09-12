import type { Metadata } from "next";

export const site = {
  name: "Karan Jadhav",
  url: "https://jadhav.dev",
  description:
    "I'm Karan, a software engineer in Navi Mumbai. I write about my software experiments here, with occasional personal updates.",
  email: "karan@jadhav.dev",
  github: "https://github.com/karan-jadhav",
  linkedin: "https://www.linkedin.com/in/jadhav-karan/",
  twitter: "@IamKaranJadhav",
  location: "Navi Mumbai, India",
  nowUpdated: "2026-09-11",
};

export function formatDate(date: string, full = false) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: full ? "long" : "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(date));
}

export function postKind(tags: string[]) {
  if (tags.includes("pgbouncer")) return "Connections & bottlenecks";
  if (tags.includes("vector-search")) return "Search & scale";
  if (tags.includes("json")) return "Python & memory";
  return "Databases & performance";
}

export const experiments = [
  {
    number: "01",
    title: "Where's the bottleneck?",
    description:
      "One PgBouncer process used a full CPU core while Postgres sat at 22%. I added more processes to see how far it would scale.",
    repo: "pgbouncer-multicore-limit",
    url: "/blog/pgbouncer-multicore-limit/pgbouncer-from-45k-to-210k-queries-per-second",
    detail: "PgBouncer · PostgreSQL",
    visual: "pool",
  },
  {
    number: "02",
    title: "Loading a million rows into Postgres",
    description:
      "I loaded the same CSV five ways. Typed COPY took 3.91 seconds; a text-only staging table took 1.29.",
    repo: "postgres-1m-ingestion-benchmark",
    url: "/blog/postgres-copy-ingest/1m-rows-into-postgres-in-1-29-seconds",
    detail: "PostgreSQL · Data ingestion",
    visual: "rows",
  },
  {
    number: "03",
    title: "TurboVec at 100 million vectors",
    description:
      "The 4-bit index fit in 37.4 GB with 91.4% recall@10. Median search time was 5.67 seconds.",
    repo: "turbovec-100m-experiment",
    url: "/blog/turbovec-rag-vectors/turbovec-on-100m-rag-vectors",
    detail: "Vector search · Compression",
    visual: "vectors",
  },
  {
    number: "04",
    title: "Reading large JSON files in Python",
    description:
      "Loading the whole array used gigabytes of memory. Reading one JSONL record at a time kept peak RSS around 25 MB.",
    repo: "json-ingestion-notes",
    url: "/blog/large-json-python/parser-speed-is-not-the-whole-problem",
    detail: "Python · JSON",
    visual: "json",
  },
];

export function personalPageMetadata(
  title: string,
  description: string,
  path: string,
): Metadata {
  const image = `/api/og?type=${path.slice(1)}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "en_US",
      url: path,
      siteName: site.name,
      title: `${title} | ${site.name}`,
      description,
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: `${title}, by ${site.name}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      creator: site.twitter,
      title: `${title} | ${site.name}`,
      description,
      images: [{ url: image, alt: `${title}, by ${site.name}` }],
    },
  };
}
