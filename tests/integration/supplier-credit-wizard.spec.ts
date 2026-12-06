import { describe, it, expect, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';

/**
 * Drives the supplier credit-line flow through the real route handlers against
 * the scratch database and reads the rows back. Nothing here inspects the
 * component tree: every assertion is a row, a byte count or a response body.
 */

const session = vi.hoisted(() => ({ id: '', email: '' }));

vi.mock('@clerk/nextjs/server', () => ({
  auth: async () => ({ userId: session.id }),
  currentUser: async () => ({
    primaryEmailAddressId: 'primary',
    primaryPhoneNumberId: null,
    emailAddresses: [{ id: 'primary', emailAddress: session.email, verification: { status: 'verified' } }],
    phoneNumbers: [],
    firstName: 'Scratch',
    lastName: 'Supplier',
    unsafeMetadata: { platformRole: 'SUPPLIER' },
  }),
}));

// The durable notification row is what this test asserts; the email queue needs
// Redis and is not part of the flow under test.
vi.mock('@/lib/notifications/queue', () => ({ addEmailJob: vi.fn(async () => ({ id: 'test-job' })) }));

// The handoff module is marked server-only; the route handlers under test are
// server code, so the browser-only guard is stubbed for the test process.
vi.mock('server-only', () => ({}));

import { prisma } from '@/lib/prisma';
import { POST as onboard } from '@/app/api/v2/onboarding/route';
import { POST as createCheck, PATCH as transition } from '@/app/api/v2/funding/readiness/route';
import { POST as uploadEvidence, GET as readEvidence } from '@/app/api/v2/register/supplier/screenshot/route';
import { GET as creditQueue, POST as recordBalance } from '@/app/api/v2/admin/supplier-credit/route';
import { GET as supplierCreditLine } from '@/app/api/v2/supplier/credit-line/route';

const url = new URL(process.env.DATABASE_URL || 'http://invalid');
if (
  process.env.HV_RUN_DB_INTEGRATION !== '1' ||
  !['127.0.0.1', 'localhost'].includes(url.hostname) ||
  !url.pathname.includes('scratch')
) {
  throw Error('Local scratch database required');
}

const json = (body: unknown, method = 'POST') =>
  new Request('http://localhost/api/test', {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

// 1x1 PNG, the smallest honest image the upload route will accept.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

function uploadRequest(readinessId: string, bytes: Buffer, type = 'image/png', name = 'approval.png') {
  const form = new FormData();
  form.append('readinessId', readinessId);
  form.append('file', new File([new Uint8Array(bytes)], name, { type }));
  return new Request('http://localhost/api/test', { method: 'POST', body: form });
}

describe('supplier credit-line wizard writes real records (scratch database, simulated Clerk identity)', () => {
  it('registers the supplier, records four taps and consent, hands off, stores the screenshot, notifies review, and shows the recorded balance', async () => {
    const suffix = randomUUID();

    // ── An admin tenant exists on the platform (staff review) ────────────────
    const adminTenant = await prisma.tenant.create({ data: { name: 'Platform review', slug: `admin-tenant-${suffix}`, type: 'HOTEL_GROUP' } });
    const adminRole = await prisma.role.create({ data: { tenantId: adminTenant.id, name: 'ADMIN_USER', isGlobal: false } });
    const admin = await prisma.user.create({
      data: {
        tenantId: adminTenant.id,
        roleId: adminRole.id,
        email: `admin-${suffix}@example.test`,
        name: 'Scratch reviewer',
        platformRole: 'ADMIN',
        clerkUserId: `admin-${suffix}`,
        status: 'ACTIVE',
      },
    });

    // ── The supplier arrives from the wizard with a fresh Clerk identity ─────
    const supplierTenant = await prisma.tenant.create({ data: { name: 'Scratch supplier workspace', slug: `supplier-${suffix}`, type: 'SUPPLIER' } });
    const supplierRole = await prisma.role.create({ data: { tenantId: supplierTenant.id, name: 'SUPPLIER_USER', isGlobal: false } });
    const supplierUser = await prisma.user.create({
      data: {
        tenantId: supplierTenant.id,
        roleId: supplierRole.id,
        email: `supplier-${suffix}@example.test`,
        name: 'Scratch supplier',
        platformRole: 'SUPPLIER',
        clerkUserId: `supplier-${suffix}`,
        status: 'PENDING_VERIFICATION',
      },
    });
    session.id = supplierUser.clerkUserId!;
    session.email = supplierUser.email;

    // ── Screen 2 and 4: company, tax ID, city, governorate, mobile ───────────
    const taxId = `tax-${suffix}`;
    const registered = await onboard(
      json({ name: 'Scratch Trading', taxId, city: 'Cairo', governorate: 'Cairo', phone: '+201000000001' }),
    );
    expect(registered.status).toBe(201);
    const supplierRow = await prisma.supplier.findFirstOrThrow({ where: { tenantId: supplierTenant.id, deletedAt: null } });
    expect(supplierRow.taxId).toBe(taxId);
    expect(supplierRow.phone).toBe('+201000000001');
    const tenantRow = await prisma.tenant.findUniqueOrThrow({ where: { id: supplierTenant.id } });
    expect(tenantRow.taxId).toBe(taxId);
    expect(tenantRow.verificationStatus).toBe('PENDING');

    // ── Screen 5: the four taps, recorded as the member's own answers ────────
    const created = await createCheck(
      json({
        route: 'SALES_FINANCING',
        answers: { egyptianBusiness: true, etaEnrolled: true, etaTenureSixMonths: true, etaSalesFiveMillion: true },
      }),
    );
    expect(created.status).toBe(201);
    const createdBody = (await created.json()) as { check: { id: string; verdict: string }; gates: Array<{ id: string; met: boolean }> };
    expect(createdBody.check.verdict).toBe('READY_TO_APPLY');
    expect(createdBody.gates.every((gate) => gate.met)).toBe(true);
    const checkRow = await prisma.funderReadinessCheck.findUniqueOrThrow({ where: { id: createdBody.check.id } });
    expect(checkRow.egyptianBusiness).toBe(true);
    expect(checkRow.etaEnrolled).toBe(true);
    expect(checkRow.etaTenureSixMonths).toBe(true);
    expect(checkRow.etaSalesFiveMillion).toBe(true);
    // A tap is never turned into a date or a figure the member did not give.
    expect(checkRow.etaFirstInvoiceAt).toBeNull();
    expect(checkRow.etaSalesT12M).toBeNull();

    // Handoff is refused before consent.
    const earlyHandoff = await transition(json({ id: createdBody.check.id, action: 'HANDOFF' }, 'PATCH'));
    expect(earlyHandoff.status).toBe(409);

    // ── Consent, then the server releases the funder name and the code ──────
    const consented = await transition(json({ id: createdBody.check.id, action: 'CONSENT' }, 'PATCH'));
    expect(consented.status).toBe(200);
    const consentRow = await prisma.consentRecord.findFirstOrThrow({ where: { userId: supplierUser.id, consentType: 'FUNDER_REFERRAL_DATA_SHARING' } });
    expect(consentRow.status).toBe('GRANTED');

    const handed = await transition(json({ id: createdBody.check.id, action: 'HANDOFF' }, 'PATCH'));
    expect(handed.status).toBe(200);
    const handoffBody = (await handed.json()) as { handoff: { name: string; referralCode: string; destination: string; handoffToken: string } };
    expect(handoffBody.handoff.name).toBeTruthy();
    expect(handoffBody.handoff.referralCode).toBeTruthy();
    expect(handoffBody.handoff.destination).toMatch(/^https:\/\//);
    // The credential is never part of the destination the member's browser opens.
    expect(handoffBody.handoff.destination).not.toContain(handoffBody.handoff.referralCode);
    expect((await prisma.funderReadinessCheck.findUniqueOrThrow({ where: { id: createdBody.check.id } })).status).toBe('HANDED_OFF');

    // ── Confirmation without evidence is refused ────────────────────────────
    const premature = await transition(json({ id: createdBody.check.id, action: 'MEMBER_CONFIRMED_APP' }, 'PATCH'));
    expect(premature.status).toBe(409);

    // ── Screen 6: the screenshot, stored and readable only in this tenant ───
    const uploaded = await uploadEvidence(uploadRequest(createdBody.check.id, PNG));
    expect(uploaded.status).toBe(201);
    const uploadBody = (await uploaded.json()) as { documentId: string; byteSize: number };
    expect(uploadBody.byteSize).toBe(PNG.length);

    const documentRow = await prisma.document.findFirstOrThrow({ where: { entityType: 'FUNDER_READINESS', entityId: createdBody.check.id } });
    expect(documentRow.tenantId).toBe(supplierTenant.id);
    expect(documentRow.fileUrl).toContain(uploadBody.documentId);
    const evidenceRow = await prisma.funderEvidenceFile.findFirstOrThrow({ where: { documentId: uploadBody.documentId } });
    expect(evidenceRow.sha256).toHaveLength(64);
    // The bytes are on disk under the private root, addressed by the row, and
    // the row's path carries the owning tenant.
    expect(evidenceRow.storagePath).toContain(supplierTenant.id);
    expect(readFileSync(evidenceRow.storagePath).equals(PNG)).toBe(true);

    const readBack = await readEvidence(new Request(`http://localhost/api/test?documentId=${uploadBody.documentId}`));
    expect(readBack.status).toBe(200);
    expect(readBack.headers.get('content-type')).toBe('image/png');
    expect(Buffer.from(await readBack.arrayBuffer()).equals(PNG)).toBe(true);

    // Another workspace cannot fetch this evidence by guessing its id.
    const strangerTenant = await prisma.tenant.create({ data: { name: 'Scratch other workspace', slug: `stranger-${suffix}`, type: 'SUPPLIER' } });
    const strangerRole = await prisma.role.create({ data: { tenantId: strangerTenant.id, name: 'SUPPLIER_USER', isGlobal: false } });
    const stranger = await prisma.user.create({
      data: {
        tenantId: strangerTenant.id,
        roleId: strangerRole.id,
        email: `stranger-${suffix}@example.test`,
        name: 'Scratch stranger',
        platformRole: 'SUPPLIER',
        clerkUserId: `stranger-${suffix}`,
        status: 'PENDING_VERIFICATION',
      },
    });
    const supplierClerk = { id: supplierUser.clerkUserId!, email: supplierUser.email };
    session.id = stranger.clerkUserId!;
    session.email = stranger.email;
    const stolen = await readEvidence(new Request(`http://localhost/api/test?documentId=${uploadBody.documentId}`));
    expect(stolen.status).toBe(404);
    session.id = supplierClerk.id;
    session.email = supplierClerk.email;

    // A non-image is refused, and so is a declared type that does not match the bytes.
    const notAnImage = await uploadEvidence(uploadRequest(createdBody.check.id, Buffer.from('not an image at all')));
    expect(notAnImage.status).toBe(400);
    const mismatched = await uploadEvidence(uploadRequest(createdBody.check.id, PNG, 'image/jpeg', 'approval.jpg'));
    expect(mismatched.status).toBe(400);

    // ── Submit: the member confirms, and platform review is notified ────────
    const confirmed = await transition(json({ id: createdBody.check.id, action: 'MEMBER_CONFIRMED_APP' }, 'PATCH'));
    expect(confirmed.status).toBe(200);
    const confirmedRow = await prisma.funderReadinessCheck.findUniqueOrThrow({ where: { id: createdBody.check.id } });
    expect(confirmedRow.status).toBe('MEMBER_CONFIRMED_APP');
    expect(confirmedRow.memberConfirmedAt).not.toBeNull();
    // Notification rows carry no entity columns; the admin row is identified by
    // its recipient, type and subject, and its body names the evidence file.
    const adminNotification = await prisma.notification.findFirst({
      where: { userId: admin.id, type: 'OLIV_STATUS', subject: 'Credit-line screenshot waiting for a balance' },
    });
    expect(adminNotification).not.toBeNull();
    expect(adminNotification?.channel).toBe('IN_APP');
    expect(adminNotification?.tenantId).toBe(adminTenant.id);
    expect(adminNotification?.body).toContain(uploadBody.fileName);


    // ── The operator opens the queue and records the balance ────────────────
    session.id = admin.clerkUserId!;
    session.email = admin.email;
    const queue = await creditQueue();
    expect(queue.status).toBe(200);
    const queueBody = (await queue.json()) as { referrals: Array<{ id: string; document: { id: string } | null; supplier: { taxId: string } | null }> };
    const queueRow = queueBody.referrals.find((row) => row.id === createdBody.check.id);
    expect(queueRow).toBeTruthy();
    expect(queueRow?.document?.id).toBe(uploadBody.documentId);
    expect(queueRow?.supplier?.taxId).toBe(taxId);

    // A supplier cannot record a balance.
    session.id = supplierUser.clerkUserId!;
    session.email = supplierUser.email;
    const forbidden = await recordBalance(
      json({ readinessId: createdBody.check.id, availableEgp: 750000, note: 'Scratch attempt by the supplier.' }),
    );
    expect(forbidden.status).toBe(403);

    session.id = admin.clerkUserId!;
    session.email = admin.email;
    const recorded = await recordBalance(
      json({
        readinessId: createdBody.check.id,
        availableEgp: 750000,
        creditLimitEgp: 1000000,
        facilityReference: `oliv-${suffix}`,
        note: 'Approval screen shows 750,000 available of a 1,000,000 limit.',
      }),
    );
    expect(recorded.status).toBe(200);

    const facilityRow = await prisma.olivCreditFacility.findFirstOrThrow({ where: { tenantId: supplierTenant.id, deletedAt: null } });
    expect(facilityRow.olivFacilityId).toBe(`oliv-${suffix}`);
    expect(Number(facilityRow.availableEgp)).toBe(750000);
    expect(Number(facilityRow.creditLimitEgp)).toBe(1000000);
    expect(Number(facilityRow.utilizedEgp)).toBe(250000);
    const afterRecord = await prisma.funderReadinessCheck.findUniqueOrThrow({ where: { id: createdBody.check.id } });
    expect(afterRecord.status).toBe('RESULT_RECORDED');
    expect(afterRecord.resultStatus).toBe('ACCEPTED');
    expect(afterRecord.verifiedOnboardingAt).not.toBeNull();
    const supplierNotification = await prisma.notification.findFirst({
      where: { userId: supplierUser.id, type: 'OLIV_STATUS', subject: 'Your credit line balance is on your account' },
    });
    expect(supplierNotification).not.toBeNull();
    expect(supplierNotification?.tenantId).toBe(supplierTenant.id);
    expect(supplierNotification?.channel).toBe('IN_APP');
    expect(supplierNotification?.body).toContain('750,000');

    // ── The supplier card reads the same figure back ────────────────────────
    session.id = supplierUser.clerkUserId!;
    session.email = supplierUser.email;
    const card = await supplierCreditLine();
    expect(card.status).toBe(200);
    const cardBody = (await card.json()) as {
      facility: { availableEgp: string; creditLimitEgp: string } | null;
      readiness: { status: string } | null;
      evidence: { fileName: string } | null;
      evidenceClass: string;
    };
    expect(cardBody.facility?.availableEgp).toBe('750000');
    expect(cardBody.facility?.creditLimitEgp).toBe('1000000');
    expect(cardBody.readiness?.status).toBe('RESULT_RECORDED');
    expect(cardBody.evidence?.fileName).toBeTruthy();
    expect(cardBody.evidenceClass).toBe('STAFF_RECORDED');

    // ── A "no" on a tap is a real answer: it is not ready, and nothing is sent
    const otherSuffix = randomUUID();
    const otherTenant = await prisma.tenant.create({ data: { name: 'Scratch second workspace', slug: `supplier-b-${otherSuffix}`, type: 'SUPPLIER' } });
    const otherRole = await prisma.role.create({ data: { tenantId: otherTenant.id, name: 'SUPPLIER_USER', isGlobal: false } });
    const otherUser = await prisma.user.create({
      data: {
        tenantId: otherTenant.id,
        roleId: otherRole.id,
        email: `supplier-b-${otherSuffix}@example.test`,
        name: 'Scratch second supplier',
        platformRole: 'SUPPLIER',
        clerkUserId: `supplier-b-${otherSuffix}`,
        status: 'PENDING_VERIFICATION',
      },
    });
    session.id = otherUser.clerkUserId!;
    session.email = otherUser.email;
    const notReady = await createCheck(
      json({
        route: 'SALES_FINANCING',
        answers: { egyptianBusiness: true, etaEnrolled: true, etaTenureSixMonths: false, etaSalesFiveMillion: true },
      }),
    );
    expect(notReady.status).toBe(201);
    const notReadyBody = (await notReady.json()) as { check: { id: string; verdict: string } };
    expect(notReadyBody.check.verdict).toBe('NOT_YET');
    await transition(json({ id: notReadyBody.check.id, action: 'CONSENT' }, 'PATCH'));
    const refusedHandoff = await transition(json({ id: notReadyBody.check.id, action: 'HANDOFF' }, 'PATCH'));
    expect(refusedHandoff.status).toBe(409);
    const notReadyRow = await prisma.funderReadinessCheck.findUniqueOrThrow({ where: { id: notReadyBody.check.id } });
    expect(notReadyRow.status).toBe('CONSENTED');
    expect(notReadyRow.etaTenureSixMonths).toBe(false);
  }, 120_000);
});
