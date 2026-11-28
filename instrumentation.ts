export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  if (process.env.NODE_ENV === 'production') return;
  if (process.env.HV_ALERT_SWEEPER_ENABLED !== 'true') return;
  try {
    const { prisma } = await import('@/lib/prisma');
    const { startDeadlineSweeperScheduler } = await import('@/lib/alerts/sweeper-scheduler');
    startDeadlineSweeperScheduler(prisma, { intervalMs: 20 * 60 * 1000 });
  } catch (e) {
    console.warn('[OC] deadline sweeper scheduler not started', e);
  }
}
