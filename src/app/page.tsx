import { SiteHeader } from "@/components/SiteHeader";
import { allPosts } from "contentlayer/generated";
import type { Metadata } from "next";
import Link from "next/link";
import { ViewTransition } from "react";

export const dynamic = "force-static";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

const profileJsonLd = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  "@id": "https://jadhav.dev/#profile",
  url: "https://jadhav.dev",
  name: "Karan Jadhav | Backend Engineer",
  description:
    "Backend engineer with 5+ years building production Python services, distributed geospatial data platforms, and high-performance APIs on AWS.",
  inLanguage: "en",
  mainEntity: {
    "@type": "Person",
    "@id": "https://jadhav.dev/#person",
    name: "Karan Jadhav",
    url: "https://jadhav.dev",
    email: "mailto:karan@jadhav.dev",
    jobTitle: "Backend Engineer",
    homeLocation: {
      "@type": "Place",
      name: "Navi Mumbai, India",
    },
    sameAs: [
      "https://github.com/karan-jadhav",
      "https://www.linkedin.com/in/jadhav-karan/",
      "https://x.com/IamKaranJadhav",
    ],
    knowsAbout: [
      "Python",
      "Backend engineering",
      "Distributed systems",
      "PostgreSQL",
      "Geospatial data",
      "Amazon Web Services",
    ],
  },
};

const expertise = [
  {
    title: "Backend engineering",
    description:
      "Designing clear, tested APIs and services that remain understandable as the product grows.",
    tools: "Python · Django · FastAPI · Rust · Axum",
  },
  {
    title: "Data systems",
    description:
      "Making large geospatial and analytical datasets practical to ingest, index, query, and maintain.",
    tools: "PostgreSQL · PostGIS · Redis · DuckDB · SQL",
  },
  {
    title: "Distributed processing",
    description:
      "Building queues and worker pipelines with deliberate retry, scheduling, and failure-recovery behavior.",
    tools: "AWS SQS · Dask · workers · job orchestration",
  },
  {
    title: "Production ownership",
    description:
      "Taking work from an ambiguous requirement through delivery, observability, incident investigation, and support.",
    tools: "AWS · Docker · Kubernetes · CI/CD · CloudWatch",
  },
];

const selectedWork = [
  {
    title: "Climate risk platform",
    context: "Backend architecture · product infrastructure",
    description:
      "Owned backend architecture and data infrastructure for a climate-risk product used by enterprise customers across 10+ countries, from technical design through rollout and production support.",
  },
  {
    title: "Global building footprints",
    context: "2.3B+ records · 1.8 TB PostGIS",
    description:
      "Built ingestion, validation, indexing, and query workflows that balanced large batch workloads with low-latency spatial access.",
  },
  {
    title: "NASA precipitation pipeline",
    context: "Half-hourly source data · near-real-time delivery",
    description:
      "Built and operated GPM IMERG ingestion with a 10-minute availability buffer and Amazon S3 delivery for risk monitoring and alerts.",
  },
  {
    title: "RediServe",
    context: "Rust · Axum · Tokio · Redis",
    description:
      "Built an asynchronous HTTP API around Redis to explore connection pooling, low-latency request handling, and explicit backend resource management.",
  },
];

export default function Home() {
  const featuredPosts = allPosts
    .filter((post) => post.published && !post.noindex)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 3);

  return (
    <div className="profile-site">
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: safe
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(profileJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <SiteHeader />

      <main className="profile-layout">
        <aside className="profile-identity" aria-label="Karan Jadhav profile">
          <div>
            <p className="profile-identity__role">Backend engineer</p>
            <h1>Karan Jadhav</h1>
            <p className="profile-identity__focus">
              Geospatial data, distributed systems, and production
              infrastructure.
            </p>
          </div>

          <dl className="profile-facts">
            <div>
              <dt>Based in</dt>
              <dd>Navi Mumbai, India</dd>
            </div>
            <div>
              <dt>Experience</dt>
              <dd>5+ years</dd>
            </div>
            <div>
              <dt>Previously</dt>
              <dd>Intensel Ltd</dd>
            </div>
          </dl>

          <nav className="profile-links" aria-label="Profiles and contact">
            <a href="mailto:karan@jadhav.dev">Email</a>
            <a
              href="https://github.com/karan-jadhav"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
            </a>
            <a
              href="https://www.linkedin.com/in/jadhav-karan/"
              target="_blank"
              rel="noopener noreferrer"
            >
              LinkedIn
            </a>
            <a
              href="/Karan_Jadhav_Resume.pdf"
              target="_blank"
              rel="noopener noreferrer"
            >
              Resume
            </a>
          </nav>
        </aside>

        <div className="profile-content">
          <section className="profile-intro" id="about" aria-labelledby="about-heading">
            <p className="profile-section-label">About</p>
            <h2 id="about-heading">
              I build the systems behind data-heavy products.
            </h2>
            <div className="profile-prose">
              <p>
                Most of my work lives behind the interface: APIs, queues,
                databases, and pipelines that need to keep working after the
                demo is over.
              </p>
              <p>
                I spent five years at{" "}
                <a
                  href="https://intensel.net"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Intensel
                </a>{" "}
                building backend and data infrastructure for climate-risk
                products. I worked across architecture, delivery, production
                support, code review, mentoring, and the investigations that
                begin with “why is this suddenly slow?”
              </p>
              <p>
                These days I&apos;m writing benchmark-driven notes and
                continuing to explore databases, vector search, and practical
                systems work.
              </p>
            </div>
          </section>

          <section className="profile-section" aria-labelledby="expertise-heading">
            <header className="profile-section__header">
              <p className="profile-section-label">Expertise</p>
              <h2 id="expertise-heading">What I do</h2>
            </header>
            <div className="expertise-list">
              {expertise.map((item) => (
                <article key={item.title}>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                  <span>{item.tools}</span>
                </article>
              ))}
            </div>
          </section>

          <section
            className="profile-section"
            id="work"
            aria-labelledby="work-heading"
          >
            <header className="profile-section__header">
              <p className="profile-section-label">Selected work</p>
              <h2 id="work-heading">A few systems I&apos;ve worked on</h2>
            </header>
            <div className="work-list">
              {selectedWork.map((project, index) => (
                <article key={project.title}>
                  <span className="work-list__index">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3>{project.title}</h3>
                    <p>{project.description}</p>
                    <span className="work-list__context">{project.context}</span>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="profile-section" aria-labelledby="experience-heading">
            <header className="profile-section__header">
              <p className="profile-section-label">Experience</p>
              <h2 id="experience-heading">Where I&apos;ve worked</h2>
            </header>
            <article className="experience-entry">
              <div className="experience-entry__heading">
                <div>
                  <h3>Intensel Ltd</h3>
                  <p>Software Engineer · Backend &amp; Data Infrastructure</p>
                </div>
                <time>Mar 2021 — May 2026</time>
              </div>
              <p>
                I owned backend architecture and data infrastructure across
                APIs, distributed workers, queues, databases, and deployments.
                The role grew from implementation into technical design,
                production ownership, code review, and mentoring engineers.
              </p>
            </article>
            <p className="profile-education">
              Bachelor of Computer Science · University of Mumbai · 2020
            </p>
          </section>

          <section
            className="profile-section"
            id="writing"
            aria-labelledby="writing-heading"
          >
            <header className="profile-section__header profile-section__header--linked">
              <div>
                <p className="profile-section-label">Writing</p>
                <h2 id="writing-heading">Recent notes</h2>
              </div>
              <Link href="/blog">View all</Link>
            </header>
            <div className="profile-notes">
              {featuredPosts.map((post) => (
                <article key={post.slug}>
                  <Link href={post.url}>
                    <time dateTime={post.date}>
                      {new Date(post.date).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "2-digit",
                      })}
                    </time>
                    <div>
                      <ViewTransition
                        name={`blog-title-${post.slug.replaceAll("/", "-")}`}
                      >
                        <h3>{post.title}</h3>
                      </ViewTransition>
                      <p>{post.description}</p>
                    </div>
                    <span>{post.readingTime} min</span>
                  </Link>
                </article>
              ))}
            </div>
          </section>

          <section className="profile-contact" aria-labelledby="contact-heading">
            <p className="profile-section-label">Contact</p>
            <h2 id="contact-heading">Have a hard backend or data problem?</h2>
            <p>
              I&apos;m always happy to compare notes. Reach me at{" "}
              <a href="mailto:karan@jadhav.dev">karan@jadhav.dev</a>.
            </p>
          </section>

          <footer className="profile-footer">
            <span>Karan Jadhav</span>
            <span>Navi Mumbai, India</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
