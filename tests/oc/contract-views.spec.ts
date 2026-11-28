import { describe, expect, it } from 'vitest';
import fs from 'node:fs';

describe('OC contract views migration', () => {
  const sql = fs.readFileSync('prisma/migrations/20261201010000_oc_contract_events/migration.sql', 'utf8');
  it('creates append-only contract_events table and idempotent eventId key', () => {
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS "contract_events"');
    expect(sql).toContain('"eventId" UUID NOT NULL');
    expect(sql).toContain('CONSTRAINT "contract_events_pkey" PRIMARY KEY ("eventId")');
  });
  it('creates the three read-only contract views', () => {
    expect(sql).toContain('CREATE OR REPLACE VIEW "v_contract_orders"');
    expect(sql).toContain('CREATE OR REPLACE VIEW "v_contract_receipts"');
    expect(sql).toContain('CREATE OR REPLACE VIEW "v_contract_invoice_matches"');
    expect(sql).toContain('orderNetPiastres');
    expect(sql).toContain('vatPiastres');
    expect(sql).toContain('grossPiastres');
  });
});
