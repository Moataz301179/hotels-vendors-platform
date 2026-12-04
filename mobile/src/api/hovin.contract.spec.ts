import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createHovinClient, HovinApiError } from './hovin';

const ORIGIN = 'https://staging.example.com';
const FORBIDDEN_BODY_KEYS = [
  'tenantId',
  'role',
  'platformRole',
  'hotelId',
  'supplierId',
  'status',
  'etaCleared',
];

type FetchCall = [string, RequestInit | undefined];

beforeEach(() => {
  process.env.EXPO_PUBLIC_HOVIN_API_ORIGIN = ORIGIN;
});

afterEach(() => {
  delete process.env.EXPO_PUBLIC_HOVIN_API_ORIGIN;
  vi.unstubAllGlobals();
});

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function stubFetch(body: unknown = {}, status = 200) {
  const fetchReply = vi.fn(async (_input: string | URL | Request, _init?: RequestInit) => jsonResponse(body, status));
  vi.stubGlobal('fetch', fetchReply);
  return fetchReply;
}

function expectNoForbiddenBodyFields(calls: FetchCall[]) {
  for (const [, init] of calls) {
    if (!init?.body) continue;
    const body = JSON.parse(String(init.body)) as Record<string, unknown>;
    for (const key of FORBIDDEN_BODY_KEYS) expect(body).not.toHaveProperty(key);
  }
}

/** Origin failures are thrown during client construction, before `home()`. */
async function homeError(override?: string) {
  try {
    const client = createHovinClient(async () => 'dev-token', override);
    await client.home();
    return null;
  } catch (caught: unknown) {
    return caught;
  }
}

describe('HOVIN mobile client contract', () => {
  it('uses the exact v2 GET paths for mobile reads', async () => {
    const fetchReply = stubFetch({ ok: true });
    const client = createHovinClient(async () => 'clerk-token');

    await client.home();
    await client.session();
    await client.orders();
    await client.notifications();

    const calls = fetchReply.mock.calls as FetchCall[];
    expect(calls.map(([url]) => url)).toEqual([
      `${ORIGIN}/api/v2/mobile/home`,
      `${ORIGIN}/api/v2/mobile/session`,
      `${ORIGIN}/api/v2/mobile/orders`,
      `${ORIGIN}/api/v2/notifications`,
    ]);
    for (const [, init] of calls) expect(init?.method).toBeUndefined();
    expectNoForbiddenBodyFields(calls);
  });

  it('sends idempotency keys without client-supplied ownership or workflow fields', async () => {
    const fetchReply = stubFetch({ rfq: { id: 'rfq-1' } });
    const client = createHovinClient(async () => 'clerk-token');

    await client.createRfq('product-1', 2, 'rfq-key');
    await client.submitReceipt({
      orderId: 'order-1',
      lines: [{ orderItemId: 'line-1', receivedQuantity: 2, acceptedQuantity: 2 }],
    }, 'receipt-key');

    const calls = fetchReply.mock.calls as FetchCall[];
    expect(calls).toHaveLength(2);
    expect(new Headers(calls[0][1]?.headers).get('x-idempotency-key')).toBe('rfq-key');
    expect(new Headers(calls[1][1]?.headers).get('x-idempotency-key')).toBe('receipt-key');
    expectNoForbiddenBodyFields(calls);
  });

  it('throws a session error before fetch when the token is unavailable', async () => {
    const fetchReply = stubFetch();
    const error = await createHovinClient(async () => null).home().catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(HovinApiError);
    expect(error).toMatchObject({ status: 401, code: 'SESSION_TOKEN_UNAVAILABLE' });
    expect(fetchReply).not.toHaveBeenCalled();
  });

  it('maps an error code from a non-2xx response', async () => {
    stubFetch({ error: 'SOME_CODE' }, 409);
    const error = await createHovinClient(async () => 'clerk-token').orders().catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(HovinApiError);
    expect(error).toMatchObject({ status: 409, code: 'SOME_CODE' });
  });

  it('requests workspace-mode assistant answers and rejects public-llm scope', async () => {
    const fetchReply = stubFetch({
      text: 'Two orders were observed.',
      conversationId: 'conversation-1',
      toolsUsed: [],
      evidence: [],
    });
    const client = createHovinClient(async () => 'clerk-token');
    const answer = await client.askAssistant('What orders can you verify?', 'conversation-1');

    expect(answer.conversationId).toBe('conversation-1');
    const calls = fetchReply.mock.calls as FetchCall[];
    expect(calls[0][0]).toBe(`${ORIGIN}/api/v2/assistant`);
    expect(JSON.parse(String(calls[0][1]?.body))).toMatchObject({ mode: 'workspace' });
    expectNoForbiddenBodyFields(calls);

    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({ text: 'Public help', scope: 'public-llm', toolsUsed: [] })));
    const error = await client.askAssistant('What is on this account?').catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(HovinApiError);
    expect(error).toMatchObject({ status: 401, code: 'ASSISTANT_ACCOUNT_NOT_RESOLVED' });
  });

  it('uses an explicit origin override instead of the env origin for dev sessions', async () => {
    const fetchReply = stubFetch({ ok: true });
    const client = createHovinClient(async () => 'dev-token', 'https://review.example.com');

    await client.home();

    const calls = fetchReply.mock.calls as FetchCall[];
    expect(calls[0][0]).toBe('https://review.example.com/api/v2/mobile/home');
    expect(new Headers(calls[0][1]?.headers).get('Authorization')).toBe('Bearer dev-token');
    expectNoForbiddenBodyFields(calls);
  });

  it('allows a private LAN override and uses it for uploads as well', async () => {
    const fetchReply = stubFetch({ id: 'file-1' });
    const client = createHovinClient(async () => 'dev-token', 'http://192.168.1.20:3000');

    await client.session();
    await client.uploadReceiptPhoto({ uri: 'file://receipt.jpg', name: 'receipt.jpg', type: 'image/jpeg' });

    const calls = fetchReply.mock.calls as FetchCall[];
    expect(calls[0][0]).toBe('http://192.168.1.20:3000/api/v2/mobile/session');
    expect(String(calls[1][0])).toBe('http://192.168.1.20:3000/api/v2/evidence/files');
  });

  it('rejects unsafe overrides before any request is sent', async () => {
    const fetchReply = stubFetch();

    for (const [override, code] of [
      ['http://hotelsvendors.com', 'DEV_ORIGIN_INSECURE'],
      ['not-a-url', 'DEV_ORIGIN_INVALID'],
    ] as const) {
      const error = await homeError(override);
      expect(error).toMatchObject({ status: 0, code });
    }
    expect(fetchReply).not.toHaveBeenCalled();
  });

  it('keeps the strict env-only origin gate when no override is supplied', async () => {
    process.env.EXPO_PUBLIC_HOVIN_API_ORIGIN = 'http://hotelsvendors.com';
    const fetchReply = stubFetch();

    const error = await homeError();

    expect(error).toMatchObject({ status: 0, code: 'HOVIN_API_ORIGIN_INSECURE' });
    expect(fetchReply).not.toHaveBeenCalled();
    process.env.EXPO_PUBLIC_HOVIN_API_ORIGIN = ORIGIN;
  });
});
