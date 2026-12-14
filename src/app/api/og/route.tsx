import { SocialCard } from "@/components/SocialCard";
import { allPosts } from "contentlayer/generated";
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const displayFont = readFile(
  join(process.cwd(), "public/fonts/InstrumentSerif-Regular.ttf"),
);

const size = { width: 1200, height: 630 };

const bodyFont = readFile(
  join(process.cwd(), "public/fonts/DMSans-Regular.ttf"),
);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");
  const slug = searchParams.get("slug");
  const post = slug ? allPosts.find((entry) => entry.slug === slug) : undefined;

  let card = {
    eyebrow: "Hello from Navi Mumbai",
    title: "Karan Jadhav",
    description:
      "I'm a software engineer in Navi Mumbai. These are my experiments and notes, with occasional personal updates.",
    labels: ["Software", "Personal notes"],
  };

  if (type === "blog") {
    card = {
      eyebrow: "Notebook",
      title: "My notebook.",
      description:
        "My PostgreSQL, Python, and vector-search experiments, with results and code.",
      labels: ["Benchmarks", "Data systems", "Performance"],
    };
  } else if (type === "about") {
    card = {
      eyebrow: "About me",
      title: "Hello, I'm Karan.",
      description:
        "I work on Morningstar’s Index Technology team in Navi Mumbai, modernizing the systems behind CRSP’s historical financial data.",
      labels: ["About", "Karan Jadhav"],
    };
  } else if (type === "now") {
    card = {
      eyebrow: "September 2026",
      title: "What I'm up to now.",
      description:
        "I've joined Morningstar's Index Technology team. I'm also working on this site and writing up my software experiments.",
      labels: ["Now", "September 2026"],
    };
  } else if (type === "workshop") {
    card = {
      eyebrow: "Code and experiments",
      title: "The workshop.",
      description:
        "The code behind my posts, plus recorded PgBouncer results you can click through.",
      labels: ["Experiments", "Code", "Notes"],
    };
  } else if (post) {
    card = {
      eyebrow: "From the notebook",
      title: post.title,
      description: post.description,
      labels: post.tags,
    };
  }

  return new ImageResponse(
    (
      <SocialCard
        eyebrow={card.eyebrow}
        title={card.title}
        description={card.description}
        labels={card.labels}
      />
    ),
    {
      ...size,
      fonts: [
        { name: "DM Sans", data: await bodyFont, style: "normal", weight: 400 },
        {
          name: "Instrument Serif",
          data: await displayFont,
          style: "normal",
          weight: 400,
        },
      ],
      headers: {
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      },
    },
  );
}
