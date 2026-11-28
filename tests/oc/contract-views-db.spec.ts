import { describe, expect, it } from 'vitest';
import { PrismaClient } from '@prisma/client';

const dbUrl = process.env.OC_TEST_DATABASE_URL;
const describeDb = dbUrl ? describe : describe.skip;

describeDb('OC contract DB views', () => {
  it('has v_contract_orders/receipts/invoice_matches views', async () => {
    const prisma = new PrismaClient({ datasources: { db: { url: dbUrl! } } });
    await prisma.$connect();
    try {
      const rows = await prisma.$queryRawUnsafe<Array<{ table_name: string }>>(
        `SELECT table_name FROM information_schema.views WHERE table_schema='public' AND table_name IN ('v_contract_orders','v_contract_receipts','v_contract_invoice_matches') ORDER BY table_name`
      );
      expect(rows.map(r => r.table_name)).toEqual(['v_contract_invoice_matches','v_contract_orders','v_contract_receipts']);
    } finally {
      await prisma.$disconnect();
    }
  });
});
