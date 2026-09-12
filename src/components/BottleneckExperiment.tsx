"use client";

import { useState } from "react";

// Published medians, 256 clients, fixed 128-connection pool. See the linked note.
const measurements = [
  {
    processes: 1,
    qps: 45122,
    cpu: 22,
    p99: "8.19",
    explanation:
      "PgBouncer fills one CPU core while PostgreSQL uses 22% of its host CPU.",
  },
  {
    processes: 2,
    qps: 80788,
    cpu: 44,
    p99: "4.57",
    explanation:
      "Both PgBouncer processes fill a core. PostgreSQL CPU rises to 44%.",
  },
  {
    processes: 4,
    qps: 153369,
    cpu: 87,
    p99: "2.76",
    explanation:
      "All four PgBouncer cores are busy. PostgreSQL reaches 87% CPU.",
  },
  {
    processes: 8,
    qps: 209779,
    cpu: 97,
    p99: "2.36",
    explanation:
      "PostgreSQL reaches 97% CPU. The eight PgBouncer processes use 6.27 cores in total.",
  },
];

export function BottleneckExperiment() {
  const [selected, setSelected] = useState(0);
  const result = measurements[selected];
  return (
    <div className="bottleneck">
      <div className="experiment-top">
        <span className="eyebrow">PgBouncer benchmark</span>
        <span className="experiment-live">
          <i /> Recorded results
        </span>
      </div>
      <div className="experiment-readout" aria-live="polite" aria-atomic="true">
        <strong>{new Intl.NumberFormat("en-US").format(result.qps)}</strong>
        <span>queries / second</span>
        <span className="sr-only">
          PostgreSQL CPU: {result.cpu} percent. {result.processes} PgBouncer
          processes.
        </span>
      </div>
      <div className="experiment-flow" aria-hidden="true">
        <div className="flow-source">
          <span>256</span>
          <small>clients</small>
        </div>
        <div className="flow-wire" />
        <div className="flow-pool">
          {Array.from({ length: 8 }, (_, i) => (
            <span key={i} className={i < result.processes ? "is-active" : ""} />
          ))}
        </div>
        <div className="flow-wire" />
        <div className={`flow-database ${selected === 3 ? "is-full" : ""}`}>
          <span>{result.cpu}%</span>
          <small>database CPU</small>
        </div>
      </div>
      <div className="experiment-selector">
        <span>PgBouncer processes</span>
        <div role="group" aria-label="Number of PgBouncer processes">
          {measurements.map((item, i) => (
            <button
              type="button"
              key={item.processes}
              aria-pressed={selected === i}
              onClick={() => setSelected(i)}
            >
              {item.processes}
            </button>
          ))}
        </div>
      </div>
      <p className="experiment-explanation" aria-live="polite">
        {result.explanation}
      </p>
      <div className="experiment-footnote">
        <span>128 database connections in every run.</span>
        <span>p99 {result.p99} ms</span>
      </div>
    </div>
  );
}
