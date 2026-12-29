export type MobileIdentity = {
  id: string;
  name: string | null;
  email: string | null;
  platformRole: string;
  tenantId: string;
};

export type ReceivingHandoff = {
  orderId: string;
  orderNumber: string;
  status: 'IN_TRANSIT' | 'PARTIALLY_DELIVERED';
  estimatedDelivery: string | null;
  lineCount: number;
  remainingQuantity: number;
  receiptContextPath: string;
};

export type ReceiptLine = {
  id: string;
  quantity: number;
  receivedQuantity: number;
  remainingQuantity: number;
  product: { id: string; name: string; sku: string | null; unitOfMeasure: string | null };
  requiresTemperature?: boolean;
  temperatureRequirement?: string | null;
};

export type ReceiptContext = {
  order: {
    id: string;
    orderNumber: string;
    status: string;
    estimatedDelivery: string | null;
    canRecordReceipt: boolean;
    items: ReceiptLine[];
  };
  receiptEndpoint: '/api/v2/grn';
};

export type ReceiptSubmission = {
  orderId: string;
  lines: Array<{
    orderItemId: string;
    receivedQuantity: number;
    acceptedQuantity: number;
    rejectionReason?: string | null;
    conditionNotes?: string | null;
    batchNumber?: string | null;
    expiryDate?: string | null;
    temperatureC?: number | null;
  }>;
  evidenceUrls?: string[];
  evidenceFileIds?: string[];
  ambientTemperatureC?: number | null;
  receivedLatitude?: number | null;
  receivedLongitude?: number | null;
  receivedLocationAccuracyM?: number | null;
  receivedLocationAt?: string | null;
};

export type CountableProduct = {
  id: string;
  name: string;
  sku: string | null;
  unitOfMeasure: string | null;
};

export type PhoneAccount = {
  id: string;
  name: string | null;
  email: string | null;
  platformRole: string;
  role: string;
  tenantId: string;
};

export type PhonePlan = {
  workspace: "hotel" | "supplier" | "carrier-code" | "admin" | "desk";
  title: string;
  summary: string;
  deskPath: string;
  capabilities: string[];
  withheld: string[];
};

export type PhoneProposal = {
  action: "receive" | "confirm-code" | "respond" | "compare" | "track" | "request" | "desk" | "wait";
  targetId: string | null;
  evidence: Array<{ key: string; value: string }>;
  authority: "server";
};

export type PhoneTask = {
  id: string;
  module: "receive" | "quotes" | "tracking" | "respond" | "fulfill" | "code";
  title: string;
  detail: string;
  status: string;
  targetId: string;
  amount?: number;
  lines?: number;
};

export type ReorderSuggestion = {
  productId: string;
  name: string;
  sku: string;
  unit: string;
  image: string | null;
  quantity: number;
  confidence: "HIGH" | "MEDIUM";
  basis: string;
};

/** Administrator network state — the same read model the web desk uses. */
export type AdminMonitor = {
  generatedAt: string;
  hotels: { total: number };
  /** Catalogue of record + supplier register (same source as /api/v1/public-counts). */
  registry: {
    products: number;
    suppliers: number;
    suppliersWithCatalogue: number;
    areas: number;
    furniture: number;
    tableware: number;
    foodAndBeverage: number;
    produceSharePercent: number;
    readAt: string;
  };
  suppliers: { total: number; verified: number; pending: number; suspended: number };
  catalog: { pendingReview: number; active: number };
  orders: { total: number; last24h: number; delivered: number };
  approvals: { waiting: number };
  requests: { open: number; quoted: number };
  returns: { open: number };
  errors: { etaRetrying: number; etaFailed: number };
  accounts: { active: number; pending: number; suspended: number };
  activity: { last24h: number; auditSeries?: number[]; orderSeries?: number[] };
};

/** One record the autonomy policy has already decided, or escalated with reasons. */
export type AdminCandidate = {
  entity: "PRODUCT" | "RETURN";
  id: string;
  label: string;
  supplier: string | null;
  image: string | null;
  createdAt: string;
  detail: string;
  decision: { action: "PUBLISH" | "APPROVE_RETURN" | "ESCALATE"; reasons: string[] };
};

export type AdminAutonomy = {
  policy: { autoReturnCreditLimitEgp: number; autoReturnMaxUnits: number };
  candidates: AdminCandidate[];
  totals: { automatic: number; exceptions: number; published: number; credited: number };
};

export type PhoneHome = {
  plan: PhonePlan;
  account: PhoneAccount;
  permissions: string[];
  proposal: PhoneProposal;
  tasks: PhoneTask[];
  unread: number;
};

export type PhoneOrderItem = {
  id: string;
  quantity: number;
  receivedQuantity: number;
  product: { id: string; name: string; sku: string | null; unitOfMeasure: string | null };
};

export type PhoneOrder = {
  id: string;
  orderNumber: string;
  status: string;
  estimatedDelivery?: string | null;
  paymentGuaranteed?: boolean;
  paymentGuaranteeReference?: string | null;
  invoiceIssued?: boolean;
  supplierName?: string | null;
  assignmentStatus?: string | null;
  items: PhoneOrderItem[];
};

export type PhoneCheckpoint = {
  key: "assigned" | "accepted" | "picked-up" | "in-transit" | "delivered";
  at: string | null;
  state: "done" | "current" | "waiting";
};

export type PhoneOrderDetail = {
  orderId: string;
  orderNumber: string;
  status: string;
  referredFrom: "carrier-portal";
  estimatedDelivery: string | null;
  assignmentStatus: string | null;
  originHub: string | null;
  destinationHub: string | null;
  checkpoints: PhoneCheckpoint[];
  deliveryCode: { available: false; reason: string } | { available: true; code: string; confirmedAt: string | null; orderNumber: string };
};

export type CatalogProduct = {
  id: string;
  name: string;
  description: string | null;
  category: string;
  unitOfMeasure: string;
  images?: string[];
};

export type AnonymousQuote = {
  id: string;
  reference: string;
  quantity: number;
  unitPrice: number | string;
  currency: string;
  deliveryFee: number | string;
  taxAmount: number | string;
  leadTimeDays: number | null;
  rfq: { id: string; product: { name: string } | null };
  cost?: { totalCost: number | null; totalCostState: "KNOWN" | "INCOMPLETE" };
};

export type SupplierRequest = {
  id: string;
  itemName: string | null;
  requestedQty: number;
  status: string;
  product?: { name: string; unitOfMeasure: string } | null;
};

export type BuyerRequest = {
  id: string;
  itemName: string | null;
  productName: string | null;
  unitOfMeasure: string | null;
  requestedQty: number;
  status: string;
  matchingStatus: string;
  createdAt: string;
};

export type PhoneNotification = {
  id: string;
  type: string;
  subject: string | null;
  body: string | null;
  /** Durable deep-link target written by the notification service; null on older rows. */
  targetType?: string | null;
  targetId?: string | null;
  readAt: string | null;
  createdAt: string;
};

export type AssistantReply = {
  text: string;
  conversationId: string;
  toolsUsed: string[];
  evidence: Array<{ tool: string; source: "prisma"; scope: string; observedAt: string }>;
  provider?: string | null;
  model?: string | null;
};

export type SupplierStockUpdate = {
  sku: string;
  supplierSku: string;
  barcode?: string | null;
  quantity: number;
  unitOfMeasure: string;
  location: string;
  creditPrice: number;
  cashPrice: number;
  remarks?: string | null;
};


export class HovinApiError extends Error {
  constructor(public readonly status: number, public readonly code: string) {
    super(code);
  }
}

export type OriginConfigState =
  | { ok: true; origin: string }
  | { ok: false; code: 'HOVIN_API_ORIGIN_NOT_CONFIGURED' | 'HOVIN_API_ORIGIN_INVALID' | 'HOVIN_API_ORIGIN_INSECURE'; message: string };

function isPrivateHost(hostname: string) {
  return /^(localhost|127\.0\.0\.1|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(hostname);
}

/**
 * Fail closed. There is deliberately no default host: a missing or invalid
 * EXPO_PUBLIC_HOVIN_API_ORIGIN must stop requests rather than silently reach
 * production. Only HTTPS origins are accepted, except an explicit local
 * development origin while running under the development bundler.
 */
export function resolveOrigin(): OriginConfigState {
  const isDev = typeof __DEV__ !== 'undefined' && __DEV__;
  const candidate = process.env.EXPO_PUBLIC_HOVIN_API_ORIGIN?.trim();
  if (!candidate) {
    return {
      ok: false,
      code: 'HOVIN_API_ORIGIN_NOT_CONFIGURED',
      message:
        'This build has no authorized API origin. Set EXPO_PUBLIC_HOVIN_API_ORIGIN before testing; the app will not fall back to any default host.',
    };
  }
  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return {
      ok: false,
      code: 'HOVIN_API_ORIGIN_INVALID',
      message: 'EXPO_PUBLIC_HOVIN_API_ORIGIN is not a valid URL. Requests are stopped.',
    };
  }
  if (url.protocol === 'https:') return { ok: true, origin: url.origin };
  if (isDev && url.protocol === 'http:' && isPrivateHost(url.hostname)) {
    return { ok: true, origin: url.origin };
  }
  return {
    ok: false,
    code: 'HOVIN_API_ORIGIN_INSECURE',
    message: 'The authorized API origin must be HTTPS outside a local development build. Requests are stopped.',
  };
}

async function parseResponse<T>(response: Response): Promise<T> {
  const body = await response.json().catch(() => null) as { error?: unknown } | null;
  if (!response.ok) {
    throw new HovinApiError(response.status, typeof body?.error === 'string' ? body.error : 'REQUEST_FAILED');
  }
  return body as T;
}

export function createHovinClient(getToken: () => Promise<string | null>) {
  // Resolve once so a misconfigured build fails before any request is sent.
  const origin = resolveOrigin();
  if (!origin.ok) throw new HovinApiError(0, origin.code);
  const apiOrigin = origin.origin;

  async function request<T>(path: string, init: RequestInit = {}) {
    const token = await getToken();
    if (!token) throw new HovinApiError(401, 'SESSION_TOKEN_UNAVAILABLE');
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${token}`);
    headers.set('Accept', 'application/json');
    // A field device on a weak network must fail honestly instead of hanging
    // the receiving screen forever. The timeout surfaces as status 0, which
    // callers treat as a retryable transport failure and queue.
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      return await parseResponse<T>(await fetch(`${apiOrigin}${path}`, { ...init, headers, signal: controller.signal }));
    } catch (error) {
      if (error instanceof HovinApiError) throw error;
      if (controller.signal.aborted) throw new HovinApiError(0, 'REQUEST_TIMEOUT');
      throw new HovinApiError(0, 'NETWORK_UNAVAILABLE');
    } finally {
      clearTimeout(timeout);
    }
  }

  return {
    identity: () => request<{ user: MobileIdentity }>('/api/v2/me'),
    /** Apple 5.1.1(v): an account created in the app must be deletable in the app. */
    deleteAccount: () => request<{ deleted: true }>('/api/v2/me', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirm: 'DELETE' }),
    }),
    handoffs: () => request<{ handoffs: ReceivingHandoff[] }>('/api/v2/mobile/receipts'),
    receiptContext: (orderId: string) => request<ReceiptContext>(`/api/v2/mobile/receipts/${encodeURIComponent(orderId)}`),
    submitReceipt: (payload: ReceiptSubmission, idempotencyKey: string) => request<{ grn: { id: string; grnNumber: string; status: string }; idempotent?: boolean }>('/api/v2/grn', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-idempotency-key': idempotencyKey, 'x-hovin-client': 'mobile' },
      body: JSON.stringify({ ...payload, evidenceUrls: payload.evidenceUrls ?? [] }),
    }),
    resolveBarcode: (barcode: string) => request<{ product: CountableProduct; barcode: string; captureRule: 'EXPLICIT_HUMAN_QUANTITY_REQUIRED' }>(`/api/v2/inventory/counts?barcode=${encodeURIComponent(barcode)}`),
    fundingTask: () => request<{ checks: Array<{ id: string; route: string; verdict: string; status: string; statusLabel: string; handedOffAt: string | null; memberConfirmedAt: string | null; resultStatus: string | null; resultNote: string | null; updatedAt: string }>; credential: { verifiedOnboardings: number; required: number; nextAction: string }; checklistVersion: string; decisionBoundary: string }>('/api/v2/funding/readiness'),
    fundingConsent: (id: string) => request<{ ok: boolean; status: string; statusLabel: string }>('/api/v2/funding/readiness', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, action: 'CONSENT' }) }),
    fundingHandoff: (id: string) => request<{ handoff: { name: string; destination: string; appStoreUrl: string | null; playStoreUrl: string | null; route: string; handoffToken: string; credentialGateSatisfied: boolean; verifiedOnboardings: number }; status: string; statusLabel: string; notice: string }>('/api/v2/funding/readiness', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, action: 'HANDOFF' }) }),
    fundingMemberConfirmed: (id: string, memberReference?: string) => request<{ ok: boolean; status: string; statusLabel: string }>('/api/v2/funding/readiness', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, action: 'MEMBER_CONFIRMED_APP', memberReference }) }),
    submitPhysicalCount: (payload: { productId: string; clientSubmissionId: string; observedQuantity: number; barcode?: string; capturedAt: string }) => request<{ count: { id: string; status: 'PENDING_REVIEW' | 'ACCEPTED' | 'REJECTED'; observedQuantity: number; capturedAt: string }; message: string }>('/api/v2/inventory/counts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
    session: () => request<{ plan: PhonePlan; account: PhoneAccount; permissions: string[] }>('/api/v2/mobile/session'),
    home: () => request<PhoneHome>('/api/v2/mobile/home'),
    askAssistant: async (question: string, conversationId?: string) => {
      const reply = await request<AssistantReply & { scope?: string }>('/api/v2/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, mode: "workspace", ...(conversationId ? { conversationId } : {}) }),
      });
      // An invalid or unmapped Clerk session can reach the endpoint's public
      // assistant path. Never present that answer as tenant-grounded guidance.
      if (reply.scope === 'public-llm' || !reply.conversationId || typeof reply.text !== 'string') {
        throw new HovinApiError(401, 'ASSISTANT_ACCOUNT_NOT_RESOLVED');
      }
      return reply;
    },
    orders: () => request<{ orders: PhoneOrder[] }>('/api/v2/mobile/orders'),
    adminMonitor: () => request<AdminMonitor>('/api/v2/admin/operations?view=monitor'),
    adminAutonomy: () => request<AdminAutonomy>('/api/v2/admin/autonomy'),
    /** Mint a short-lived Clerk ticket so the web desk opens as this account. */
    webDeskLink: (path: string) => request<{ url: string; expiresInSeconds: number }>('/api/v2/mobile/web-desk-link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path }),
    }),
    order: (orderId: string) => request<{ order: PhoneOrderDetail }>(`/api/v2/mobile/orders/${encodeURIComponent(orderId)}`),
    deliveryCode: (orderId: string) => request<PhoneOrderDetail['deliveryCode']>(`/api/v2/mobile/delivery-code?orderId=${encodeURIComponent(orderId)}`),
    confirmDeliveryCode: (orderId: string, code: string) => request<{ ok: true; idempotent: boolean }>('/api/v2/mobile/delivery-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, code }),
    }),
    catalog: (query: string) => request<{ products: CatalogProduct[] }>(`/api/v2/marketplace${query ? `?q=${encodeURIComponent(query)}` : ''}`),
    reorder: () => request<{ suggestions: ReorderSuggestion[]; note: string }>("/api/v2/mobile/reorder"),
    createRfq: (productId: string, quantity: number, idempotencyKey: string) => request<{ rfq: { id: string }; idempotent?: boolean }>('/api/v2/rfq', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-idempotency-key': idempotencyKey },
      body: JSON.stringify({ productId, quantity }),
    }),
    buyerRequests: () => request<{ rfqs: BuyerRequest[] }>('/api/v2/rfq'),
    quotes: () => request<{ quotes: AnonymousQuote[] }>('/api/v2/quotes'),
    supplierRequests: () => request<{ rfqs: SupplierRequest[] }>('/api/v2/rfq'),
    submitQuote: (payload: { rfqId: string; unitPrice: number; quantity: number; deliveryFee: number; taxAmount: number; leadTimeDays?: number; notes?: string }) => request<{ quote: { id: string } }>('/api/v2/quotes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
    updateSupplierStock: (item: SupplierStockUpdate) => request<{ created: number; updated: number; rejected: number; errors: Array<{sku:string;error:string}>; items: Array<{stockId:string;sku:string;quantity:number}> }>('/api/v2/supplier/stock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source: 'MANUAL', mode: 'CONFIRM', items: [item] }),
    }),
    notifications: () => request<{ notifications: PhoneNotification[]; unread: number }>('/api/v2/notifications'),
    markNotification: (notificationId: string) => request<{ ok: true }>('/api/v2/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notificationId }),
    }),
    uploadReceiptPhoto: async (file: { uri: string; name: string; type: string }) => {
      const token = await getToken();
      if (!token) throw new HovinApiError(401, 'SESSION_TOKEN_UNAVAILABLE');
      const body = new FormData();
      body.append('file', file as unknown as Blob);
      const headers = new Headers();
      headers.set('Authorization', `Bearer ${token}`);
      headers.set('Accept', 'application/json');
      return parseResponse<{ id: string; sha256: string; contentType: string; byteSize: number; exifStripped: boolean }>(await fetch(`${apiOrigin}/api/v2/evidence/files`, {
        method: 'POST',
        headers,
        body,
      }));
    },
  };
}

const REQUEST_TIMEOUT_MS = 20_000;

export function isRetryableReceiptFailure(error: unknown) {
  // Only transport failures and server-side status classes are queued. A local
  // client error (4xx) must surface immediately rather than be silently
  // retried offline, which would hide a deterministic bug from the user.
  if (!(error instanceof HovinApiError)) return true;
  return error.status === 408 || error.status === 429 || error.status >= 500;
}
