import { ORDER_STEP_EVENTS } from '@/lib/events/order-step-catalog';

type Db = any;

export function isAlertSweeperEnabled(env = process.env): boolean {
  return env.HV_ALERT_SWEEPER_ENABLED === 'true';
}

function windowKey(eventType: string, orderId: string, deadlineAt: Date): string {
  return `${eventType}:${orderId}:${deadlineAt.toISOString()}`;
}

function escalationLevel(overdueMinutes: number): 'L1' | 'L2' | 'L3' {
  if (overdueMinutes >= 24 * 60) return 'L3';
  if (overdueMinutes >= 60) return 'L2';
  return 'L1';
}

export async function runDeadlineSweeper(db: Db, opts?: { now?: Date; limit?: number }) {
  const now = opts?.now ?? new Date();
  const limit = opts?.limit ?? 500;
  if (!isAlertSweeperEnabled()) return { enabled: false, scanned: 0, escalationsCreated: 0, skipped: 0 };

  const stepByType = new Map(ORDER_STEP_EVENTS.filter(s => s.timeLimitMinutes != null).map(s => [s.type, s]));
  const events = await db.contractEvent.findMany({
    orderBy: { occurredAt: 'desc' },
    take: limit,
  });

  let scanned = 0;
  let escalationsCreated = 0;
  let skipped = 0;

  for (const ev of events) {
    const step = stepByType.get(ev.type);
    if (!step || step.timeLimitMinutes == null) continue;
    scanned += 1;
    const occurredAt = new Date(ev.occurredAt);
    const deadlineAt = new Date(occurredAt.getTime() + step.timeLimitMinutes * 60_000);
    if (deadlineAt.getTime() > now.getTime()) { skipped += 1; continue; }
    const overdueMinutes = Math.floor((now.getTime() - deadlineAt.getTime()) / 60_000);
    const key = windowKey(ev.type, ev.orderId, deadlineAt);
    const existing = await db.alertEscalation.findFirst({ where: { windowKey: key } });
    if (existing) { skipped += 1; continue; }
    await db.alertEscalation.create({
      data: {
        tenantId: ev.hotelOrgId,
        orderId: ev.orderId,
        eventType: ev.type,
        owner: step.owner,
        nextStep: step.nextStep,
        deadlineAt,
        detectedAt: now,
        overdueMinutes,
        escalationLevel: escalationLevel(overdueMinutes),
        windowKey: key,
        status: 'OPEN',
        metadata: { eventId: ev.eventId, trigger: step.trigger, timeLimitMinutes: step.timeLimitMinutes },
      },
    });
    escalationsCreated += 1;
  }

  return { enabled: true, scanned, escalationsCreated, skipped };
}
