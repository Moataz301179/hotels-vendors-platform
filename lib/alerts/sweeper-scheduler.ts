import { runDeadlineSweeper, isAlertSweeperEnabled } from './deadline-sweeper';

type SchedulerState = { timer: ReturnType<typeof setInterval> | null; started: boolean };
const g = globalThis as typeof globalThis & { __ocSweeperScheduler?: SchedulerState };

export function getSweeperSchedulerState() {
  if (!g.__ocSweeperScheduler) g.__ocSweeperScheduler = { timer: null, started: false };
  return g.__ocSweeperScheduler;
}

export function stopDeadlineSweeperScheduler() {
  const s = getSweeperSchedulerState();
  if (s.timer) clearInterval(s.timer);
  s.timer = null;
  s.started = false;
}

export function startDeadlineSweeperScheduler(db: any, opts?: { intervalMs?: number; now?: () => Date }) {
  const s = getSweeperSchedulerState();
  if (s.started) return { started: false, reason: 'already_started' as const };
  if (process.env.NODE_ENV === 'production') return { started: false, reason: 'production_disabled' as const };
  if (!isAlertSweeperEnabled()) return { started: false, reason: 'flag_off' as const };
  const intervalMs = opts?.intervalMs ?? 20 * 60 * 1000;
  s.timer = setInterval(() => {
    void runDeadlineSweeper(db, { now: opts?.now?.() }).catch(() => {});
  }, intervalMs);
  if (typeof (s.timer as any).unref === 'function') (s.timer as any).unref();
  s.started = true;
  return { started: true as const, intervalMs };
}
