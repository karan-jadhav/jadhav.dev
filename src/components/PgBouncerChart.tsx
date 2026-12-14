"use client";

import { useState } from "react";
import type { pgBouncerRuns } from "@/lib/pgbouncer.mjs";

export type BenchmarkRuns = ReturnType<typeof pgBouncerRuns>;

const metrics = {
  qps: "Queries/sec",
  cpu: "PostgreSQL CPU",
  p99: "p99 latency",
};

export function PgBouncerChart({ runs }: { runs: BenchmarkRuns }) {
  const [metric, setMetric] = useState<keyof typeof metrics>("qps");
  const maximum = Math.max(...runs.map((run) => Number(run[metric])));

  return (
    <figure className="benchmark">
      <figcaption>
        <strong>Scaling PgBouncer</strong>
        <span>256 clients · 128 connections</span>
      </figcaption>
      <div className="metrics" role="group" aria-label="Choose a measurement">
        {(Object.keys(metrics) as (keyof typeof metrics)[]).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={metric === key}
            onClick={() => setMetric(key)}
          >
            {metrics[key]}
          </button>
        ))}
      </div>
      <div aria-live="polite" aria-atomic="true">
        <div className="chart-label">
          <span>Processes</span>
          <span>{metrics[metric]}</span>
        </div>
        {runs.map((run) => (
          <div key={run.processes} className="bar-row">
            <span>{run.processes}</span>
            <div className="rail" aria-hidden="true">
              <i
                style={{ width: `${(100 * Number(run[metric])) / maximum}%` }}
              />
            </div>
            <strong>
              {metric === "qps"
                ? run.qps.toLocaleString("en-US")
                : metric === "cpu"
                  ? `${run.cpu}%`
                  : `${run.p99} ms`}
            </strong>
          </div>
        ))}
      </div>
      <a className="jump" href="#results-with-256-clients">
        See full results <span>↓</span>
      </a>
    </figure>
  );
}
