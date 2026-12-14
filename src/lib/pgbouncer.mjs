export const pgBouncerSlug = "pgbouncer-multicore-limit/pgbouncer-from-45k-to-210k-queries-per-second";

/** @param {string} note Published MDX, including the 256-client table. */
export function pgBouncerRuns(note) {
  const results = note.split("## Results with 256 clients")[1]?.split("## ")[0] ?? "";
  const runs = [
    ...results.matchAll(/^\| (\d+) \| ([\d,]+) \| [^|]+ \| ([\d.]+) ms \| [^|]+ \| (\d+)% \|/gm),
  ].map(([, processes, qps, p99, cpu]) => ({
    processes: Number(processes),
    qps: Number(qps.replaceAll(",", "")),
    p99,
    cpu: Number(cpu),
  }));
  if (runs.map((run) => run.processes).join() !== "1,2,4,8")
    throw Error("Check the process counts in the PgBouncer article.");
  return runs;
}
