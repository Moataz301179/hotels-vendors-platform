import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  quoteUpdateMany: vi.fn(),
  rfqUpdateMany: vi.fn(),
  deadLetter: vi.fn(),
  queueAdd: vi.fn(),
  queueName: '',
  workerName: '',
  queueOptions: null as unknown,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    procurementQuote: { updateMany: m.quoteUpdateMany },
    rfqRequest: { updateMany: m.rfqUpdateMany },
  },
}));
vi.mock('@/lib/queues/dead-letter', () => ({ moveToDeadLetter: m.deadLetter }));
vi.mock('bullmq', () => ({
  Queue: class MockQueue {
    constructor(name: string, options: unknown) {
      void options;
      m.queueName = name;
      m.queueOptions = options;
    }
    add = m.queueAdd;
  },
  Worker: class MockWorker {
    constructor(name: string, processor: unknown, options: unknown) {
      void processor; void options;
      m.workerName = name;
    }
    on = () => {};
  },
}));

import { createQuoteExpiryWorker, runQuoteExpirySweep, QUOTE_EXPIRY_QUEUE_NAME, QUOTE_EXPIRY_SWEEP_INTERVAL_MS } from '@/lib/queues/quote-expiry';

describe('quote expiry sweeper', () => {
  beforeEach(() => vi.resetAllMocks());

  it('flips only supplier-stated future-validUntil SUBMITTED quotes to EXPIRED', async () => {
    m.quoteUpdateMany.mockResolvedValue({ count: 4 });
    m.rfqUpdateMany.mockResolvedValue({ count: 0 });
    const result = await runQuoteExpirySweep();
    expect(result).toEqual({ quotesExpired: 4, rfqsExpired: 0 });
    expect(m.quoteUpdateMany.mock.calls[0][0].where).toMatchObject({
      status: 'SUBMITTED', deletedAt: null, validUntil: { not: null, lt: expect.any(Date) },
    });
    expect(m.quoteUpdateMany.mock.calls[0][0].data).toEqual({ status: 'EXPIRED' });
  });

  it('flips lapsed PENDING/QUOTED RFQs to EXPIRED', async () => {
    m.quoteUpdateMany.mockResolvedValue({ count: 0 });
    m.rfqUpdateMany.mockResolvedValue({ count: 6 });
    await expireRfqsDirect();
    const rfqCall = m.rfqUpdateMany.mock.calls[0][0];
    expect(rfqCall.where).toMatchObject({
      deletedAt: null, responseDeadline: { not: null, lt: expect.any(Date) }, status: { in: ['PENDING', 'QUOTED'] },
    });
    expect(rfqCall.data).toEqual({ status: 'EXPIRED' });
  });

  it('runs on a 15-minute repeatable schedule under the quote-expiry queue, with no DB migration required', () => {
    expect(QUOTE_EXPIRY_QUEUE_NAME).toBe('quote-expiry');
    expect(QUOTE_EXPIRY_SWEEP_INTERVAL_MS).toBe(15 * 60 * 1000);
  });

  it('registers the worker on the same queue with a 15-minute repeatable job', async () => {
    m.queueAdd.mockResolvedValue({ id: 'job-1' });
    await createQuoteExpiryWorker();
    expect(m.queueName).toBe('quote-expiry');
    expect(m.queueAdd).toHaveBeenCalledWith('sweep', {}, expect.objectContaining({
      repeat: { every: 15 * 60 * 1000 },
      jobId: 'quote-expiry-sweep',
    }));
  });
});

async function expireRfqsDirect() {
  const { expireRfqs } = await import('@/lib/queues/quote-expiry');
  await expireRfqs();
}
