import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

const mutatingV2Routes = [
  'app/api/v2/assistant/route.ts',
  'app/api/v2/carrier/trips/[tripId]/route.ts',
  'app/api/v2/carrier/trips/route.ts',
  'app/api/v2/carrier-assignments/route.ts',
  'app/api/v2/catalog/import/route.ts',
  'app/api/v2/catalog/route.ts',
  'app/api/v2/contract-baselines/route.ts',
  'app/api/v2/disclosures/route.ts',
  'app/api/v2/discovery/runs/route.ts',
  'app/api/v2/disputes/route.ts',
  'app/api/v2/erp/outbox/process/route.ts',
  'app/api/v2/erp/outbox/route.ts',
  'app/api/v2/evidence/route.ts',
  'app/api/v2/funders/agreements/[id]/sign-off/route.ts',
  'app/api/v2/funders/agreements/signoff/route.ts',
  'app/api/v2/funders/eligibility-check/route.ts',
  'app/api/v2/funders/financing-requests/cancel/route.ts',
  'app/api/v2/funders/financing-requests/route.ts',
  'app/api/v2/funders/onboarding/sessions/route.ts',
  'app/api/v2/funding/apply/route.ts',
  'app/api/v2/funding/readiness/route.ts',
  'app/api/v2/funding/route.ts',
  'app/api/v2/ghost/[findingId]/route.ts',
  'app/api/v2/ghost/route.ts',
  'app/api/v2/grn/[grnId]/variance/route.ts',
  'app/api/v2/grn/route.ts',
  'app/api/v2/hotel/connectors/[connectorId]/route.ts',
  'app/api/v2/hotel/connectors/[connectorId]/sync/route.ts',
  'app/api/v2/hotel/connectors/route.ts',
  'app/api/v2/hotel/e-invoices/ingest/route.ts',
  'app/api/v2/hotel/excel-import/route.ts',
  'app/api/v2/hotel/manual-entry/route.ts',
  'app/api/v2/hotel/solver/route.ts',
  'app/api/v2/hovin/requisitions/route.ts',
  'app/api/v2/integrations/einvoice-connectors/route.ts',
  'app/api/v2/intelligence/scan/route.ts',
  'app/api/v2/inventory/counts/[countId]/review/route.ts',
  'app/api/v2/inventory/counts/route.ts',
  'app/api/v2/invoices/route.ts',
  'app/api/v2/logistics/providers/route.ts',
  'app/api/v2/marketplace/compare/route.ts',
  'app/api/v2/mobile/delivery-code/route.ts',
  'app/api/v2/opportunities/route.ts',
  'app/api/v2/orders/fixed-price/route.ts',
  'app/api/v2/orders/guarantee/route.ts',
  'app/api/v2/orders/route.ts',
  'app/api/v2/po-journey/[correlationId]/route.ts',
  'app/api/v2/quotes/accept/route.ts',
  'app/api/v2/quotes/checkout-preview/route.ts',
  'app/api/v2/quotes/route.ts',
  'app/api/v2/returns/[returnId]/route.ts',
  'app/api/v2/returns/route.ts',
  'app/api/v2/rfq/match/route.ts',
  'app/api/v2/rfq/route.ts',
  'app/api/v2/shipments/[shipmentId]/milestone/route.ts',
  'app/api/v2/shipments/route.ts',
  'app/api/v2/supplier/onboarding/route.ts',
  'app/api/v2/supplier/price-feed/consent/route.ts',
  'app/api/v2/supplier/stock/route.ts',
  'app/api/v2/suppliers/verification/route.ts',
];

describe('v2 mutating actions require active eligibility', () => {
  for (const route of mutatingV2Routes) {
    it(`gates ${route}`, () => {
      const src = read(route);
      expect(src).toMatch(/requireActiveEligibility|ACTIVE_ELIGIBILITY_REQUIRED/);
      expect(src).toMatch(/platformRole\s*!==\s*'ADMIN'|actor\.platformRole\s*!==\s*"ADMIN"|user\.platformRole\s*!==\s*"ADMIN"|u\.platformRole\s*!==\s*"ADMIN"/);
    });
  }
});
