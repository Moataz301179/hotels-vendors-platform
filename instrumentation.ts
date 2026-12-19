/**
 * Next.js instrumentation hook.
 *
 * Next.js calls `register()` once per server process at startup.
 * We use this to ensure the ETA BullMQ worker is running in the standalone
 * production server (deploy/pm2/start-protected.sh) so a queued invoice is
 * never left in PENDING without a worker consuming it.
 *
 * Guarded with explicit env var so a worker process launched via a separate
 * `node` entrypoint (or a future scheduler container) can opt out without
 * code edits, and so `next build` / `next dev` can also choose to skip it.
 */

export async function register(): Promise<void> {
  if (process.env.HV_DISABLE_ETA_WORKER === "1") return;
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  try {
    const { createEtaWorker } = await import("./lib/eta/queue");

    // BullMQ workers are long-lived; we deliberately do not `await`
    // completion. The single worker instance is created per-process, and
    // Next.js does not hot-instrument twice on a normal server boot.
    void createEtaWorker();
  } catch (error) {
    // Never crash app boot for a worker startup issue; surface it loudly.
    console.error("[instrumentation] ETA worker failed to start:", error);
  }

  try {
    const { createQuoteExpiryWorker } = await import("./lib/queues/quote-expiry");

    // Same lifecycle contract as the ETA worker: started once per process,
    // never awaited, opt-out for environments without a queue broker.
    void createQuoteExpiryWorker();
  } catch (error) {
    console.error("[instrumentation] quote-expiry worker failed to start:", error);
  }
}
