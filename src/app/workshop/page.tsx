import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PageTransition } from "@/components/PageTransition";
import { BottleneckExperiment } from "@/components/BottleneckExperiment";
import { NoteArt } from "@/components/NoteArt";
import { personalPageMetadata, experiments, site } from "@/lib/site";

export const metadata = personalPageMetadata(
  "Workshop",
  "Code and results from Karan Jadhav's PostgreSQL, Python, and vector-search benchmarks.",
  "/workshop",
);

export default function WorkshopPage() {
  const featured = experiments[0];
  return (
    <>
      <SiteHeader />
      <PageTransition>
        <main id="main" className="shell workshop-page">
          <header className="page-intro">
            <h1>
              The <em>workshop.</em>
            </h1>
            <p>
              These are the experiments behind my posts. Each one has a GitHub
              repository if you want to run it yourself.
            </p>
          </header>
          <section
            className="workshop-feature"
            aria-labelledby="experiment-heading"
          >
            <div>
              <p className="eyebrow">Playing with PgBouncer</p>
              <h2 id="experiment-heading">{featured.title}</h2>
              <p>{featured.description}</p>
              <p>
                Switch between the recorded results for 1, 2, 4, and 8
                processes. Every run keeps the same 128-connection budget.
              </p>
              <div className="project-links">
                <Link
                  className="text-link"
                  href={featured.url}
                  transitionTypes={["nav-forward"]}
                >
                  Read the full experiment <ArrowUpRight size={15} />
                </Link>
                <a
                  href={`${site.github}/${featured.repo}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Code ↗
                </a>
              </div>
            </div>
            <BottleneckExperiment />
          </section>
          <div className="workshop-projects">
            {experiments.slice(1).map((experiment) => (
              <article className="workshop-project" key={experiment.number}>
                <NoteArt kind={experiment.visual} />
                <div className="workshop-project-body">
                  <p className="eyebrow">{experiment.detail}</p>
                  <h2>{experiment.title}</h2>
                  <p>{experiment.description}</p>
                  <div className="project-links">
                    <Link
                      className="text-link"
                      href={experiment.url}
                      transitionTypes={["nav-forward"]}
                    >
                      Read the notes <ArrowUpRight size={14} />
                    </Link>
                    <a
                      href={`${site.github}/${experiment.repo}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Code ↗
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </main>
      </PageTransition>
      <SiteFooter />
    </>
  );
}
